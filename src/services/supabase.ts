// Клиент Supabase: PostgreSQL + Auth (JWT) + Realtime.
// Publishable-ключ публичный по задумке (он всё равно попадает в браузер каждого посетителя):
// доступ к данным ограничивают правила RLS в базе (см. supabase/migrations/001_schema.sql).
// Значения по умолчанию нужны, чтобы деплой на Vercel работал без настройки переменных;
// для своего проекта Supabase задай VITE_SUPABASE_URL и VITE_SUPABASE_KEY в .env.
import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://kpuzgldxnlsbpmqraekr.supabase.co';
const key = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || 'sb_publishable_Tv18Ymds37lv9HOYmVRsyw_Ivs5sQGn';

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cinekg:auth' },
});
