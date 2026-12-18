// Клиент Supabase: PostgreSQL + Auth (JWT) + Realtime.
// Ключ publishable — публичный по задумке: доступ к данным ограничивают правила RLS в базе
// (см. supabase/migrations/001_schema.sql).
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

if (!url || !key) {
  throw new Error('Нет VITE_SUPABASE_URL / VITE_SUPABASE_KEY в .env (см. README)');
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cinekg:auth' },
});
