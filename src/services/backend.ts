// Бэкенд приложения на Supabase (PostgreSQL).
// Авторизация — Supabase Auth (настоящий JWT), права — правила RLS в базе,
// критичная логика (бронь мест, оформление заказа, смена роли) — серверные функции (RPC).
// Схема: supabase/migrations/001_schema.sql, 002_sessions.sql
import type { AuthError, PostgrestError } from '@supabase/supabase-js';
import type { Hall, OnlineAccess, Order, OrderStatus, Product, PromoCode, Review, SeatLock, Session, SessionInput, User, WatchProgress } from '../types';
import { localParts, toIso } from './sessions';
import { SUPABASE_KEY, SUPABASE_URL, supabase } from './supabase';

export const ONLINE_PRICE = 199; // сом за 48 часов (то же значение в функции create_order)
export const ONLINE_HOURS = 48;

// Ошибки базы → короткий код для переводов (errors.<code>)
const KNOWN = ['sessionStarted', 'badSeat', 'sessionHasSales', 'seatTaken', 'holdExpired', 'forbidden', 'unauthorized', 'emptyCart', 'onlineCardOnly', 'productMissing', 'refundClosed', 'refundTooLate', 'refundWatched', 'promoInvalid'];
function fail(e: PostgrestError | AuthError | Error): never {
  const msg = e.message ?? '';
  const known = KNOWN.find((k) => msg.includes(k));
  if (known) throw new Error(known);
  if ((e as PostgrestError).code === '23P01' || msg.includes('sessions_no_overlap')) throw new Error('sessionOverlap');
  if (/invalid login credentials/i.test(msg)) throw new Error('badCredentials');
  if (/already registered|already exists/i.test(msg)) throw new Error('emailTaken');
  if ((e as PostgrestError).code === '23505') throw new Error('promoExists');
  if (/different from the old password/i.test(msg)) throw new Error('samePassword');
  if (/email not confirmed/i.test(msg)) throw new Error('emailNotConfirmed');
  if (/row-level security|permission denied/i.test(msg)) throw new Error('forbidden');
  if (/rate limit/i.test(msg)) throw new Error('rateLimit');
  console.error(e);
  throw new Error('unknown');
}

// ---------- Преобразование строк базы (snake_case) в типы приложения ----------
type Row = Record<string, unknown>;
const toUser = (r: Row): User => ({ id: r.id as string, name: r.name as string, email: r.email as string, role: r.role as User['role'], createdAt: r.created_at as string });
const toOrder = (r: Row): Order => ({
  id: r.id as string,
  userId: (r.user_id as string) ?? '',
  customer: r.customer as Order['customer'],
  items: r.items as Order['items'],
  total: r.total as number,
  payment: r.payment as Order['payment'],
  status: r.status as OrderStatus,
  createdAt: r.created_at as string,
  promo: (r.promo as string | null) ?? null,
  discount: (r.discount as number | undefined) ?? 0,
  cancelledAt: (r.cancelled_at as string | null) ?? null,
});
const toPromo = (r: Row): PromoCode => ({
  code: r.code as string,
  percent: r.percent as number,
  active: r.active as boolean,
  expiresAt: (r.expires_at as string | null) ?? null,
  maxUses: (r.max_uses as number | null) ?? null,
  uses: r.uses as number,
});
const toReview = (r: Row): Review => ({
  id: r.id as string,
  movieId: r.movie_id as number,
  userId: r.user_id as string,
  userName: r.user_name as string,
  rating: r.rating as number,
  text: r.text as string,
  createdAt: r.created_at as string,
});
const toAccess = (r: Row): OnlineAccess => ({
  movieId: r.movie_id as number,
  movieTitle: r.movie_title as string,
  poster: r.poster as string,
  expiresAt: r.expires_at as string,
  orderId: (r.order_id as string) ?? null,
});

async function uidOrFail() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('unauthorized');
  return id;
}

// ---------- AUTH ----------
export async function getProfile(id: string): Promise<User> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (error) fail(error);
  return toUser(data);
}

export async function register(name: string, email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
  if (error) fail(error);
  // Если в Supabase включено подтверждение почты, сессии ещё нет
  if (!data.session) throw new Error('confirmEmail');
  return { token: data.session.access_token, user: await getProfile(data.session.user.id) };
}

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) fail(error);
  return { token: data.session.access_token, user: await getProfile(data.user.id) };
}

// ---------- Вход через Google (OAuth 2.0 через Supabase Auth) ----------
export const OAUTH_NEXT_KEY = 'cinekg:oauth-next';

// Включён ли провайдер Google в настройках Supabase (публичный эндпоинт /auth/v1/settings)
export async function isGoogleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    const data = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(data.external?.google);
  } catch {
    return false;
  }
}

// Уходим на страницу Google; после входа Supabase вернёт на /login, а оттуда — на next
export async function loginWithGoogle(next: string) {
  if (!(await isGoogleEnabled())) throw new Error('googleOff');
  sessionStorage.setItem(OAUTH_NEXT_KEY, next);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/login`, queryParams: { prompt: 'select_account' } },
  });
  if (error) {
    sessionStorage.removeItem(OAUTH_NEXT_KEY);
    fail(error);
  }
}

export async function restoreSession() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  try {
    return { token: data.session.access_token, user: await getProfile(data.session.user.id) };
  } catch {
    return null;
  }
}

export async function logout() {
  await supabase.auth.signOut();
}

// ---------- Профиль ----------
export async function updateMyName(name: string): Promise<User> {
  const uid = await uidOrFail();
  const { data, error } = await supabase.from('profiles').update({ name: name.trim() }).eq('id', uid).select('*').single();
  if (error) fail(error);
  return toUser(data);
}

export async function changePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) fail(error);
}

export async function getUsers() {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toUser);
}

export async function setRole(userId: string, role: User['role']) {
  const { error } = await supabase.rpc('set_role', { p_user: userId, p_role: role });
  if (error) fail(error);
}

// ---------- PRODUCTS (кинобар) ----------
export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('id,name,description,price,image,category').order('created_at');
  if (error) fail(error);
  return data as Product[];
}

export async function saveProduct(product: Omit<Product, 'id'> & { id?: string }) {
  const { id, ...fields } = product;
  const query = id ? supabase.from('products').update(fields).eq('id', id) : supabase.from('products').insert(fields);
  const { data, error } = await query.select('id,name,description,price,image,category').single();
  if (error) fail(error);
  return data as Product;
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) fail(error);
}

// ---------- СЕАНСЫ И ЗАЛЫ ----------
const SESSION_COLS = 'id,movie_id,movie_title,poster,hall_id,starts_at,duration_min,price,halls(rows,seats_per_row)';
const toSession = (r: Row): Session => {
  const hall = r.halls as { rows: number; seats_per_row: number };
  return {
    id: r.id as string,
    movieId: r.movie_id as number,
    movieTitle: r.movie_title as string,
    poster: r.poster as string,
    hall: r.hall_id as number,
    rows: hall.rows,
    seatsPerRow: hall.seats_per_row,
    startsAt: r.starts_at as string,
    ...localParts(r.starts_at as string),
    durationMin: r.duration_min as number,
    price: r.price as number,
  };
};

export async function getHalls(): Promise<Hall[]> {
  const { data, error } = await supabase.from('halls').select('id,name,rows,seats_per_row').order('id');
  if (error) fail(error);
  return data.map((h) => ({ id: h.id, name: h.name, rows: h.rows, seatsPerRow: h.seats_per_row }));
}

// Будущие сеансы фильма (уже начавшиеся не показываем)
export async function getMovieSessions(movieId: number): Promise<Session[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_COLS)
    .eq('movie_id', movieId)
    .gt('starts_at', new Date().toISOString())
    .order('starts_at');
  if (error) fail(error);
  return (data as Row[]).map(toSession);
}

export async function getSession(id: string): Promise<Session | null> {
  const { data, error } = await supabase.from('sessions').select(SESSION_COLS).eq('id', id).maybeSingle();
  if (error) fail(error);
  return data ? toSession(data as Row) : null;
}

// Ближайший будущий сеанс для каждого из фильмов (для чат-бота)
export async function getNextSessions(movieIds: number[]): Promise<Record<number, Session>> {
  if (!movieIds.length) return {};
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_COLS)
    .in('movie_id', movieIds)
    .gt('starts_at', new Date().toISOString())
    .order('starts_at')
    .limit(300);
  if (error) fail(error);
  const res: Record<number, Session> = {};
  for (const r of data as Row[]) {
    const s = toSession(r);
    if (!res[s.movieId]) res[s.movieId] = s;
  }
  return res;
}

// Сеансы с текущего момента до конца дня (по Бишкеку)
export async function getSessionsUntil(untilIso: string): Promise<Session[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_COLS)
    .gt('starts_at', new Date().toISOString())
    .lt('starts_at', untilIso)
    .order('starts_at');
  if (error) fail(error);
  return (data as Row[]).map(toSession);
}

// Админка: сеансы начиная с указанного дня + сколько мест продано
export async function getAllSessions(fromIso: string): Promise<Session[]> {
  const [{ data, error }, { data: sold, error: soldErr }] = await Promise.all([
    supabase.from('sessions').select(SESSION_COLS).gte('starts_at', fromIso).order('starts_at').limit(1000),
    supabase.from('seat_locks').select('session_id').eq('status', 'sold'),
  ]);
  if (error) fail(error);
  if (soldErr) fail(soldErr);
  const count: Record<string, number> = {};
  sold.forEach((s) => (count[s.session_id] = (count[s.session_id] ?? 0) + 1));
  return (data as Row[]).map((r) => ({ ...toSession(r), sold: count[r.id as string] ?? 0 }));
}

export async function saveSession(s: SessionInput) {
  const fields = {
    movie_id: s.movieId,
    movie_title: s.movieTitle,
    poster: s.poster,
    hall_id: s.hall,
    starts_at: toIso(s.date, s.time),
    duration_min: s.durationMin,
    price: s.price,
  };
  const query = s.id ? supabase.from('sessions').update(fields).eq('id', s.id) : supabase.from('sessions').insert(fields);
  const { error } = await query;
  if (error) fail(error);
}

// RLS разрешает удалить только сеанс без проданных билетов
export async function deleteSession(id: string) {
  const { data, error } = await supabase.from('sessions').delete().eq('id', id).select('id');
  if (error) fail(error);
  if (!data.length) throw new Error('sessionHasSales');
}

// Заполнить расписание на несколько дней вперёд (функция generate_schedule в базе)
const isDemoMovie = (id: number) => id >= 9000 && id < 9100; // встроенные фильмы из api/mockMovies.ts
export async function generateSchedule(movies: { id: number; title: string; poster: string; runtime?: number }[], days: number) {
  // Каталог уже настоящий (TMDB) — убираем демо-сеансы, иначе они занимают все слоты.
  // Сеансы с проданными билетами база удалить не даст (RLS), они останутся.
  if (movies.length && !movies.some((m) => isDemoMovie(m.id))) {
    const { error } = await supabase.from('sessions').delete().gte('movie_id', 9000).lt('movie_id', 9100);
    if (error) fail(error);
  }
  const { data, error } = await supabase.rpc('generate_schedule', { p_movies: movies, p_days: days });
  if (error) fail(error);
  return data as number;
}

// ---------- SEATS (бронь мест) ----------
export async function getSeatLocks(sessionId: string): Promise<Record<string, SeatLock>> {
  const { data, error } = await supabase.from('seat_locks').select('seat,status,user_id,until').eq('session_id', sessionId);
  if (error) fail(error);
  const now = Date.now();
  const res: Record<string, SeatLock> = {};
  for (const r of data) {
    const until = r.until ? new Date(r.until).getTime() : 0;
    if (r.status === 'sold' || until > now) res[r.seat] = { status: r.status, userId: r.user_id ?? '', until };
  }
  return res;
}

export async function holdSeat(sessionId: string, seat: string) {
  const { error } = await supabase.rpc('hold_seat', { p_session: sessionId, p_seat: seat });
  if (error) fail(error);
}

export async function releaseSeat(sessionId: string, seat: string) {
  const { error } = await supabase.rpc('release_seat', { p_session: sessionId, p_seat: seat });
  if (error) fail(error);
}

// Realtime: колбэк срабатывает, когда кто-то занимает/освобождает место в этом сеансе
export function subscribeSeats(sessionId: string, onChange: () => void) {
  const channel = supabase
    .channel(`seats:${sessionId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'seat_locks', filter: `session_id=eq.${sessionId}` }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------- ORDERS ----------
export async function createOrder(data: Pick<Order, 'customer' | 'items' | 'payment'> & { promo?: string }) {
  // p_promo передаём только с кодом: заказ без промокода работает и на старой версии функции
  const args: Record<string, unknown> = { p_customer: data.customer, p_items: data.items, p_payment: data.payment };
  if (data.promo) args.p_promo = data.promo;
  const { data: row, error } = await supabase.rpc('create_order', args);
  if (error) fail(error);
  return toOrder(row as Row);
}

export async function getMyOrders() {
  const uid = await uidOrFail();
  const { data, error } = await supabase.from('orders').select('*').eq('user_id', uid).order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toOrder);
}

export async function getAllOrders() {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toOrder);
}

// Возврат: сервер проверяет, что до сеанса больше 30 минут, освобождает места
export async function refundOrder(id: string) {
  const { data, error } = await supabase.rpc('refund_order', { p_order: id });
  if (error) fail(error);
  return toOrder(data as Row);
}

// ---------- PROMO ----------
export async function checkPromo(code: string): Promise<number> {
  const { data, error } = await supabase.rpc('check_promo', { p_code: code });
  if (error) fail(error);
  return data as number;
}

export async function getPromos() {
  const { data, error } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toPromo);
}

export async function savePromo(p: Omit<PromoCode, 'uses'>, isNew: boolean) {
  const row = { code: p.code.trim().toUpperCase(), percent: p.percent, active: p.active, expires_at: p.expiresAt, max_uses: p.maxUses };
  const { error } = isNew ? await supabase.from('promo_codes').insert(row) : await supabase.from('promo_codes').update(row).eq('code', row.code);
  if (error) fail(error);
}

export async function deletePromo(code: string) {
  const { error } = await supabase.from('promo_codes').delete().eq('code', code);
  if (error) fail(error);
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) fail(error);
}

// ---------- REVIEWS ----------
export async function getReviews(movieId: number) {
  const { data, error } = await supabase.from('reviews').select('*').eq('movie_id', movieId).order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toReview);
}

export async function addReview(movieId: number, userName: string, rating: number, text: string) {
  const { data, error } = await supabase.from('reviews').insert({ movie_id: movieId, user_name: userName, rating, text }).select().single();
  if (error) fail(error);
  return toReview(data);
}

export async function deleteReview(id: string) {
  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) fail(error);
}

// ---------- ONLINE (просмотр на сайте) ----------
export async function getMyAccess() {
  await uidOrFail();
  const { data, error } = await supabase.from('online_access').select('*').order('created_at', { ascending: false });
  if (error) fail(error);
  return data.map(toAccess);
}

export async function getMyProgress(): Promise<WatchProgress[]> {
  await uidOrFail();
  const { data, error } = await supabase.from('watch_progress').select('*').order('updated_at', { ascending: false });
  if (error) fail(error);
  return data.map((r) => ({ movieId: r.movie_id, position: r.position, duration: r.duration, updatedAt: r.updated_at }));
}

export async function saveProgress(movieId: number, position: number, duration: number) {
  const user_id = await uidOrFail();
  const { error } = await supabase
    .from('watch_progress')
    .upsert({ user_id, movie_id: movieId, position, duration, updated_at: new Date().toISOString() });
  if (error) fail(error);
}
