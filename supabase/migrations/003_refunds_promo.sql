-- CineKG: возврат билетов, промокоды, смена имени в профиле, уведомления админу о заказах.
-- Запускать после 002_sessions.sql (Supabase → SQL Editor → Run).

-- ---------- Возврат ----------
alter table public.orders add column if not exists cancelled_at timestamptz;

-- Отмена заказа (возврат пользователем или отмена админом) освобождает места
-- и забирает онлайн-доступ, купленный этим заказом
create or replace function public.on_order_cancelled() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    new.cancelled_at := now();
    delete from seat_locks sl
      using jsonb_array_elements(old.items) e
      where e->>'kind' = 'ticket' and sl.session_id = e->>'sessionId' and sl.seat = e->>'seat' and sl.status = 'sold';
    delete from online_access where order_id = old.id;
  end if;
  return new;
end $$;

drop trigger if exists orders_on_cancel on public.orders;
create trigger orders_on_cancel before update of status on public.orders
  for each row execute function public.on_order_cancelled();

-- Возврат своего заказа: не позже чем за 30 минут до ближайшего сеанса в заказе
-- и только если онлайн-фильм из заказа ещё не начали смотреть
create or replace function public.refund_order(p_order text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_order orders;
begin
  if auth.uid() is null then raise exception 'unauthorized'; end if;
  select * into v_order from orders where id = p_order for update;
  if not found or v_order.user_id <> auth.uid() then raise exception 'forbidden'; end if;
  if v_order.status not in ('new', 'paid') then raise exception 'refundClosed'; end if;
  if exists (
    select 1 from jsonb_array_elements(v_order.items) e
      join sessions s on s.id = e->>'sessionId'
      where e->>'kind' = 'ticket' and s.starts_at < now() + interval '30 minutes'
  ) then raise exception 'refundTooLate'; end if;
  if exists (
    select 1 from jsonb_array_elements(v_order.items) e
      join watch_progress w on w.movie_id = (e->>'movieId')::int and w.user_id = v_order.user_id
      where e->>'kind' = 'online' and w.position > 0 and w.updated_at > v_order.created_at
  ) then raise exception 'refundWatched'; end if;

  update orders set status = 'cancelled' where id = p_order returning * into v_order;
  return to_jsonb(v_order);
end $$;

revoke execute on function public.refund_order from anon, public;
revoke execute on function public.on_order_cancelled from anon, authenticated, public;

-- ---------- Промокоды ----------
create table if not exists public.promo_codes (
  code text primary key check (code = upper(code) and length(code) between 3 and 20),
  percent int not null check (percent between 1 and 90),
  active boolean not null default true,
  expires_at timestamptz,
  max_uses int check (max_uses > 0),
  uses int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.promo_codes enable row level security;
-- список кодов видит только админ; покупатель проверяет код через check_promo
create policy "promo: админ читает" on public.promo_codes for select to authenticated using ((select public.is_admin()));
create policy "promo: админ добавляет" on public.promo_codes for insert to authenticated with check ((select public.is_admin()));
create policy "promo: админ меняет" on public.promo_codes for update to authenticated using ((select public.is_admin()));
create policy "promo: админ удаляет" on public.promo_codes for delete to authenticated using ((select public.is_admin()));
grant select, insert, update, delete on public.promo_codes to authenticated;

insert into public.promo_codes (code, percent) values ('KINO10', 10), ('OKURMEN', 15), ('STUDENT20', 20)
  on conflict do nothing;

alter table public.orders add column if not exists promo text;
alter table public.orders add column if not exists discount int not null default 0;

-- Проверка кода (без раскрытия списка): возвращает процент скидки или ошибку
create or replace function public.check_promo(p_code text) returns int
language plpgsql stable security definer set search_path = public as $$
declare
  v promo_codes;
begin
  select * into v from promo_codes where code = upper(trim(p_code));
  if not found or not v.active or (v.expires_at is not null and v.expires_at < now())
     or (v.max_uses is not null and v.uses >= v.max_uses) then
    raise exception 'promoInvalid';
  end if;
  return v.percent;
end $$;

revoke execute on function public.check_promo from anon, public;

-- create_order с промокодом: скидку считает сервер, цену подделать нельзя
drop function if exists public.create_order(jsonb, jsonb, text);
create function public.create_order(p_customer jsonb, p_items jsonb, p_payment text, p_promo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_items jsonb := '[]';
  v_price int;
  v_total int := 0;
  v_discount int := 0;
  v_promo text := nullif(upper(trim(coalesce(p_promo, ''))), '');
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

  if v_promo is not null then
    v_discount := v_total * public.check_promo(v_promo) / 100;
    update promo_codes set uses = uses + 1 where code = v_promo;
  end if;

  insert into orders (user_id, customer, items, total, payment, status, promo, discount)
  values (v_uid, p_customer, v_items, v_total - v_discount, p_payment,
          case when p_payment = 'card' then 'paid' else 'new' end, v_promo, v_discount)
  returning * into v_order;

  insert into online_access (user_id, movie_id, movie_title, poster, order_id, expires_at)
  select v_uid, (e->>'movieId')::int, coalesce(e->>'movieTitle', ''), coalesce(e->>'poster', ''), v_order.id, now() + interval '48 hours'
  from jsonb_array_elements(v_items) e where e->>'kind' = 'online'
  on conflict (user_id, movie_id) do update
    set expires_at = greatest(online_access.expires_at, now()) + interval '48 hours', order_id = excluded.order_id;

  return to_jsonb(v_order);
end $$;

revoke execute on function public.create_order from anon, public;

-- ---------- Профиль: пользователь может поменять только своё имя ----------
revoke update on public.profiles from authenticated;
grant update (name) on public.profiles to authenticated;
drop policy if exists "profiles: менять своё имя" on public.profiles;
create policy "profiles: менять своё имя" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()) and length(trim(name)) between 1 and 40);

-- ---------- Realtime: админ видит новые заказы сразу ----------
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

-- Право вызывать функции — только у вошедших пользователей
grant execute on function public.create_order(jsonb, jsonb, text, text) to authenticated;
grant execute on function public.refund_order(text) to authenticated;
grant execute on function public.check_promo(text) to authenticated;
