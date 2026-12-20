-- CineKG: схема базы данных (Supabase / PostgreSQL)
-- Таблицы, правила доступа (RLS), серверные функции (RPC) и realtime.

-- ---------- Профили пользователей (роль admin/user) ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Профиль создаётся автоматически при регистрации
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), new.email);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Кинобар ----------
create table public.products (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  description text not null default '',
  price int not null check (price >= 0),
  image text not null default '',
  category text not null check (category in ('popcorn', 'drinks', 'combo', 'sweets')),
  created_at timestamptz not null default now()
);

-- ---------- Места в зале (бронь на 10 минут / продано) ----------
create table public.seat_locks (
  session_id text not null,
  seat text not null,
  status text not null check (status in ('held', 'sold')),
  user_id uuid references auth.users on delete set null,
  until timestamptz,
  primary key (session_id, seat)
);

-- ---------- Заказы ----------
create table public.orders (
  id text primary key default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  user_id uuid references auth.users on delete set null,
  customer jsonb not null,
  items jsonb not null default '[]',
  total int not null,
  payment text not null check (payment in ('card', 'cash')),
  status text not null default 'new' check (status in ('new', 'paid', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id);

-- ---------- Отзывы ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  movie_id int not null,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  user_name text not null,
  rating int not null check (rating between 1 and 5),
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index reviews_movie_idx on public.reviews (movie_id);

-- ---------- Онлайн-доступ к фильму (аренда на 48 часов) ----------
create table public.online_access (
  user_id uuid not null references auth.users on delete cascade,
  movie_id int not null,
  movie_title text not null default '',
  poster text not null default '',
  order_id text references public.orders on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, movie_id)
);

-- ---------- Прогресс просмотра («продолжить с того же места») ----------
create table public.watch_progress (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  movie_id int not null,
  position real not null default 0,
  duration real not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, movie_id)
);

-- ================= RLS =================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.seat_locks enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.online_access enable row level security;
alter table public.watch_progress enable row level security;

create policy "profiles: свой или админ" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "products: читать всем" on public.products for select to anon, authenticated using (true);
create policy "products: админ добавляет" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "products: админ меняет" on public.products for update to authenticated using ((select public.is_admin()));
create policy "products: админ удаляет" on public.products for delete to authenticated using ((select public.is_admin()));

-- места видят все (схема зала), менять — только через функции hold_seat / release_seat / create_order
create policy "seats: читать всем" on public.seat_locks for select to anon, authenticated using (true);

create policy "orders: свои или админ" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "orders: админ меняет статус" on public.orders for update to authenticated using ((select public.is_admin()));

create policy "reviews: читать всем" on public.reviews for select to anon, authenticated using (true);
create policy "reviews: писать от своего имени" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reviews: удалить свой или админ" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "online: только свои" on public.online_access for select to authenticated
  using (user_id = (select auth.uid()));

create policy "progress: читать свой" on public.watch_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "progress: добавить свой" on public.watch_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy "progress: обновить свой" on public.watch_progress for update to authenticated using (user_id = (select auth.uid()));

-- ================= Серверные функции =================

-- Удержать место на 10 минут. Атомарно: два человека не смогут занять одно место.
create function public.hold_seat(p_session text, p_seat text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v_until timestamptz := now() + interval '10 minutes';
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  insert into seat_locks (session_id, seat, status, user_id, until)
  values (p_session, p_seat, 'held', auth.uid(), v_until)
  on conflict (session_id, seat) do update
    set status = 'held', user_id = excluded.user_id, until = excluded.until
    where seat_locks.status = 'held' and (seat_locks.user_id = auth.uid() or seat_locks.until < now());
  if not found then raise exception 'seatTaken'; end if;
  return v_until;
end $$;

create function public.release_seat(p_session text, p_seat text) returns void
language sql security definer set search_path = public as $$
  delete from seat_locks
  where session_id = p_session and seat = p_seat and status = 'held' and user_id = auth.uid();
$$;

-- Оформление заказа: проверка брони, продажа мест, пересчёт суммы на сервере, онлайн-доступ.
create function public.create_order(p_customer jsonb, p_items jsonb, p_payment text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_items jsonb := '[]';
  v_price int;
  v_total int := 0;
  v_order orders;
  c_online_price constant int := 199;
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
        perform 1 from seat_locks
          where session_id = v_item->>'sessionId' and seat = v_item->>'seat'
            and status = 'held' and user_id = v_uid and until > now()
          for update;
        if not found then raise exception 'holdExpired'; end if;
        update seat_locks set status = 'sold', until = null
          where session_id = v_item->>'sessionId' and seat = v_item->>'seat';
        v_price := (v_item->>'price')::int;
        if v_price not between 1 and 5000 then raise exception 'unknown'; end if;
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

-- Смена роли (только админ, себе нельзя)
create function public.set_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() or p_user = auth.uid() then raise exception 'forbidden'; end if;
  if p_role not in ('user', 'admin') then raise exception 'unknown'; end if;
  update profiles set role = p_role where id = p_user;
end $$;

revoke execute on function public.hold_seat, public.release_seat, public.create_order, public.set_role from anon, public;
grant execute on function public.hold_seat, public.release_seat, public.create_order, public.set_role to authenticated;
revoke execute on function public.handle_new_user from anon, authenticated, public;

-- Realtime: изменения мест прилетают всем, кто смотрит схему зала
alter publication supabase_realtime add table public.seat_locks;

-- is_admin нужна только вошедшим пользователям (в правилах RLS)
revoke execute on function public.is_admin() from anon, public;
grant execute on function public.is_admin() to authenticated;

-- Явные права для API (RLS всё равно ограничивает строки)
grant usage on schema public to anon, authenticated;
grant select on public.products, public.seat_locks, public.reviews to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
