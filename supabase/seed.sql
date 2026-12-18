-- CineKG: начальные данные (кинобар, демо-аккаунты, заказы для графиков)

insert into public.products (id, name, description, price, category, image) values
  ('p1', 'Попкорн солёный L', 'Классика кинотеатра, большое ведро', 290, 'popcorn', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=600'),
  ('p2', 'Попкорн карамельный M', 'Хрустящая карамель', 260, 'popcorn', 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=600'),
  ('p3', 'Кола 0.5', 'Со льдом', 120, 'drinks', 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600'),
  ('p4', 'Лимонад тархун', 'Домашний, 0.4 л', 150, 'drinks', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600'),
  ('p5', 'Комбо "Свидание"', '2 колы + большой попкорн', 490, 'combo', 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600'),
  ('p6', 'Комбо "Семья"', '4 напитка + 2 попкорна + начос', 990, 'combo', 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600'),
  ('p7', 'Начос с сыром', 'Соус чеддер', 220, 'sweets', 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=600'),
  ('p8', 'M&M''s', 'Арахис, 90 г', 140, 'sweets', 'https://images.unsplash.com/photo-1581798459219-318e76aecc7b?w=600')
on conflict (id) do nothing;

-- Демо-аккаунты: admin@cinekg.kg / admin123 и user@cinekg.kg / user123 (почта сразу подтверждена)
do $$
declare
  acc record;
  v_id uuid;
begin
  for acc in select * from (values
    ('admin@cinekg.kg', 'admin123', 'Admin', 'admin'),
    ('user@cinekg.kg', 'user123', 'Айбек', 'user')
  ) as t(email, pass, name, role) loop
    if exists (select 1 from auth.users where email = acc.email) then continue; end if;
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', acc.email,
      extensions.crypt(acc.pass, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('name', acc.name), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', acc.email, 'email_verified', true), 'email', now(), now(), now());
    update public.profiles set role = acc.role where id = v_id;
  end loop;
end $$;

-- Заказы за последние 2 недели, чтобы графики в админке не были пустыми
insert into public.orders (user_id, customer, items, total, payment, status, created_at)
select null,
  '{"name":"Demo","phone":"+996 555 000 000","email":"demo@cinekg.kg"}',
  '[]',
  (1 + (d + i) % 3) * 350 + ((d * i) % 3) * 290,
  case when i % 2 = 1 then 'cash' else 'card' end,
  'done',
  now() - make_interval(days => d, hours => i)
from generate_series(1, 13) d, generate_series(0, 3) i
where i < 1 + (d * 7) % 4
  and not exists (select 1 from public.orders where user_id is null);
