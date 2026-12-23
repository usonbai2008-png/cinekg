-- CineKG: ночное продление расписания не возвращает демо-фильмы (id 9000–9099),
-- если в расписании уже есть настоящие фильмы из TMDB.
-- Запускать после 003_refunds_promo.sql (Supabase → SQL Editor).
create or replace function public.extend_schedule() returns int
language sql security definer set search_path = public as $$
  with recent as (
    select distinct on (movie_id) movie_id as id, movie_title as title, poster, duration_min as runtime, starts_at as last_start
    from sessions where starts_at > now() - interval '14 days'
    order by movie_id, starts_at desc
  )
  select public.fill_schedule(coalesce(jsonb_agg(m order by last_start desc), '[]'), 7)
  from recent m
  where m.id not between 9000 and 9099
     or not exists (select 1 from recent r where r.id not between 9000 and 9099);
$$;
