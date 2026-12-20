-- CineKG: залы и сеансы в базе (вместо расписания, сгенерированного в коде).
-- Админ управляет сеансами; сервер не даёт поставить два сеанса в один зал на одно время,
-- сам считает цену билета и проверяет, что место существует в зале.

create extension if not exists btree_gist with schema extensions;

-- ---------- Залы ----------
create table public.halls (
  id int primary key,
  name text not null,
  rows int not null check (rows between 3 and 20),
  seats_per_row int not null check (seats_per_row between 4 and 24)
);

insert into public.halls (id, name, rows, seats_per_row) values
  (1, 'Зал 1', 8, 12),
  (2, 'Зал 2', 6, 10),
  (3, 'Зал 3', 10, 14)
on conflict (id) do nothing;

-- ---------- Сеансы ----------
create table public.sessions (
  id text primary key default gen_random_uuid()::text,
  movie_id int not null,
  movie_title text not null default '',
  poster text not null default '',
  hall_id int not null references public.halls,
  starts_at timestamptz not null,
  duration_min int not null default 120 check (duration_min between 30 and 300),
  ends_at timestamptz not null, -- начало + длительность + 15 минут на уборку зала (ставит триггер)
  price int not null check (price between 50 and 5000),
  created_at timestamptz not null default now(),
  constraint sessions_no_overlap exclude using gist (hall_id with =, tstzrange(starts_at, ends_at) with &&)
);
create index sessions_movie_idx on public.sessions (movie_id, starts_at);
create index sessions_starts_idx on public.sessions (starts_at);

create function public.sessions_set_end() returns trigger
language plpgsql set search_path = public as $$
begin
  new.ends_at := new.starts_at + make_interval(mins => new.duration_min + 15);
  return new;
end $$;

create trigger sessions_set_end before insert or update of starts_at, duration_min on public.sessions
  for each row execute function public.sessions_set_end();

-- Удалённый сеанс освобождает свои брони (заказы хранят копию билета и не страдают)
delete from public.seat_locks where true; -- старые брони ссылались на сеансы, сгенерированные в коде
alter table public.seat_locks
  add constraint seat_locks_session_fk foreign key (session_id) references public.sessions on delete cascade;

-- ================= RLS =================
alter table public.halls enable row level security;
alter table public.sessions enable row level security;

create policy "halls: читать всем" on public.halls for select to anon, authenticated using (true);

create policy "sessions: читать всем" on public.sessions for select to anon, authenticated using (true);
create policy "sessions: админ добавляет" on public.sessions for insert to authenticated with check ((select public.is_admin()));
create policy "sessions: админ меняет" on public.sessions for update to authenticated using ((select public.is_admin()));
-- удалить можно только сеанс без проданных билетов
create policy "sessions: админ удаляет без продаж" on public.sessions for delete to authenticated
  using ((select public.is_admin()) and not exists (
    select 1 from public.seat_locks l where l.session_id = sessions.id and l.status = 'sold'));

grant select on public.halls, public.sessions to anon;
grant select on public.halls to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;

-- ================= Серверные функции =================

-- Удержать место: сеанс должен существовать, ещё не начаться, а место — быть в зале.
create or replace function public.hold_seat(p_session text, p_seat text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_until timestamptz := now() + interval '10 minutes';
  v_rows int;
  v_seats int;
  v_m text[];
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  select h.rows, h.seats_per_row into v_rows, v_seats
    from sessions s join halls h on h.id = s.hall_id
    where s.id = p_session and s.starts_at > now();
  if v_rows is null then raise exception 'sessionStarted'; end if;
  v_m := regexp_match(p_seat, '^R(\d+)-S(\d+)$');
  if v_m is null or v_m[1]::int not between 1 and v_rows or v_m[2]::int not between 1 and v_seats then
    raise exception 'badSeat';
  end if;

  insert into seat_locks (session_id, seat, status, user_id, until)
  values (p_session, p_seat, 'held', auth.uid(), v_until)
  on conflict (session_id, seat) do update
    set status = 'held', user_id = excluded.user_id, until = excluded.until
    where seat_locks.status = 'held' and (seat_locks.user_id = auth.uid() or seat_locks.until < now());
  if not found then raise exception 'seatTaken'; end if;
  return v_until;
end $$;

-- Оформление заказа: цена билета теперь берётся из сеанса (+200 сом за последний, VIP-ряд).
create or replace function public.create_order(p_customer jsonb, p_items jsonb, p_payment text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_items jsonb := '[]';
  v_price int;
  v_total int := 0;
  v_order orders;
  v_sess record;
  c_online_price constant int := 199;
  c_vip_extra constant int := 200;
begin
  if v_uid is null then raise exception 'unauthorized'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'emptyCart'; end if;
  if p_payment not in ('card', 'cash') then raise exception 'unknown'; end if;
  if p_payment <> 'card' and exists (select 1 from jsonb_array_elements(p_items) e where e->>'kind' = 'online') then
    raise exception 'onlineCardOnly';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    case v_item->>'kind'
      when 'ticket' then
        select s.price, s.starts_at, s.hall_id, h.rows into v_sess
          from sessions s join halls h on h.id = s.hall_id where s.id = v_item->>'sessionId';
        if not found or v_sess.starts_at <= now() then raise exception 'sessionStarted'; end if;
        perform 1 from seat_locks
          where session_id = v_item->>'sessionId' and seat = v_item->>'seat'
            and status = 'held' and user_id = v_uid and until > now()
          for update;
        if not found then raise exception 'holdExpired'; end if;
        update seat_locks set status = 'sold', until = null
          where session_id = v_item->>'sessionId' and seat = v_item->>'seat';
        v_price := v_sess.price
          + case when (regexp_match(v_item->>'seat', '^R(\d+)-'))[1]::int = v_sess.rows then c_vip_extra else 0 end;
        v_item := jsonb_set(v_item, '{hall}', to_jsonb(v_sess.hall_id));
      when 'snack' then
        select price into v_price from products where id = v_item->>'productId';
        if v_price is null then raise exception 'productMissing'; end if;
        v_item := jsonb_set(v_item, '{qty}', to_jsonb(greatest(1, least(50, (v_item->>'qty')::int))));
      when 'online' then
        v_price := c_online_price;
        v_item := jsonb_set(v_item, '{qty}', '1');
      else
        raise exception 'unknown';
    end case;
    v_item := jsonb_set(v_item, '{price}', to_jsonb(v_price));
    v_total := v_total + v_price * (v_item->>'qty')::int;
    v_items := v_items || jsonb_build_array(v_item);
  end loop;

  insert into orders (user_id, customer, items, total, payment, status)
  values (v_uid, p_customer, v_items, v_total, p_payment, case when p_payment = 'card' then 'paid' else 'new' end)
  returning * into v_order;

  insert into online_access (user_id, movie_id, movie_title, poster, order_id, expires_at)
  select v_uid, (e->>'movieId')::int, coalesce(e->>'movieTitle', ''), coalesce(e->>'poster', ''), v_order.id, now() + interval '48 hours'
  from jsonb_array_elements(v_items) e where e->>'kind' = 'online'
  on conflict (user_id, movie_id) do update
    set expires_at = greatest(online_access.expires_at, now()) + interval '48 hours', order_id = excluded.order_id;

  return to_jsonb(v_order);
end $$;

-- Заполнение расписания: 3 зала × 5 слотов в день, фильмы по кругу.
-- Занятые слоты пропускаются (ON CONFLICT DO NOTHING срабатывает и на пересечение по времени).
-- p_movies: [{"id": 9004, "title": "...", "poster": "...", "runtime": 123}, ...]
create function public.fill_schedule(p_movies jsonb, p_days int) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_n int := jsonb_array_length(p_movies);
  v_today date := (now() at time zone 'Asia/Bishkek')::date;
  v_slots text[] := array['10:00', '13:00', '16:00', '19:00', '22:00'];
  v_movie jsonb;
  v_start timestamptz;
  v_hour int;
  v_count int := 0;
  v_added int;
begin
  if v_n = 0 then return 0; end if;
  for d in 0 .. least(p_days, 14) - 1 loop
    for h in 1 .. 3 loop
      for i in 1 .. array_length(v_slots, 1) loop
        -- залы начинают со сдвигом 0 / 30 / 60 минут, чтобы сеансы не шли одновременно
        v_start := ((v_today + d) + v_slots[i]::time + make_interval(mins => (h - 1) * 30)) at time zone 'Asia/Bishkek';
        continue when v_start <= now() + interval '30 minutes';
        v_movie := p_movies -> ((d * 3 + h * 2 + i) % v_n);
        v_hour := extract(hour from v_start at time zone 'Asia/Bishkek');
        insert into sessions (movie_id, movie_title, poster, hall_id, starts_at, duration_min, price)
        values ((v_movie->>'id')::int, coalesce(v_movie->>'title', ''), coalesce(v_movie->>'poster', ''), h, v_start,
                least(165, greatest(60, coalesce((v_movie->>'runtime')::int, 120))),
                case when v_hour < 12 then 250 when v_hour < 18 then 330 else 400 end)
        on conflict do nothing;
        get diagnostics v_added = row_count;
        v_count := v_count + v_added;
      end loop;
    end loop;
  end loop;
  return v_count;
end $$;

-- Кнопка «Заполнить расписание» в админке
create function public.generate_schedule(p_movies jsonb, p_days int default 7) returns int
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return public.fill_schedule(p_movies, p_days);
end $$;

-- Ежедневное продление: те же фильмы, что шли последние 2 недели, ещё на 7 дней вперёд
create function public.extend_schedule() returns int
language sql security definer set search_path = public as $$
  select public.fill_schedule(coalesce(jsonb_agg(m order by last_start desc), '[]'), 7)
  from (
    select distinct on (movie_id) movie_id as id, movie_title as title, poster, duration_min as runtime, starts_at as last_start
    from sessions where starts_at > now() - interval '14 days'
    order by movie_id, starts_at desc
  ) m;
$$;

revoke execute on function public.fill_schedule, public.extend_schedule, public.sessions_set_end from anon, authenticated, public;
revoke execute on function public.generate_schedule from anon, public;
grant execute on function public.generate_schedule to authenticated;

-- Каждую ночь в 00:05 по Бишкеку (18:05 UTC) расписание продлевается само
create extension if not exists pg_cron;
select cron.schedule('cinekg-extend-schedule', '5 18 * * *', 'select public.extend_schedule()');

-- Стартовое расписание на неделю для демо-фильмов
select public.fill_schedule('[
  {"id":9004,"title":"Снежный барс","runtime":123,"poster":"https://picsum.photos/seed/cinekg-p4/500/750"},
  {"id":9018,"title":"Предел","runtime":121,"poster":"https://picsum.photos/seed/cinekg-p18/500/750"},
  {"id":9008,"title":"Орбита","runtime":101,"poster":"https://picsum.photos/seed/cinekg-p8/500/750"},
  {"id":9001,"title":"Неоновый Бишкек","runtime":102,"poster":"https://picsum.photos/seed/cinekg-p1/500/750"},
  {"id":9015,"title":"Финальный аккорд","runtime":100,"poster":"https://picsum.photos/seed/cinekg-p15/500/750"},
  {"id":9006,"title":"Код Манаса","runtime":137,"poster":"https://picsum.photos/seed/cinekg-p6/500/750"},
  {"id":9014,"title":"Робот по имени Ай","runtime":143,"poster":"https://picsum.photos/seed/cinekg-p14/500/750"},
  {"id":9023,"title":"Империя теней","runtime":106,"poster":"https://picsum.photos/seed/cinekg-p23/500/750"},
  {"id":9000,"title":"Последний рейс на Иссык-Куль","runtime":95,"poster":"https://picsum.photos/seed/cinekg-p0/500/750"},
  {"id":9020,"title":"Волшебный базар","runtime":135,"poster":"https://picsum.photos/seed/cinekg-p20/500/750"}
]'::jsonb, 7);
