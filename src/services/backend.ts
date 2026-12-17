// "Сервер" приложения: авторизация, товары кинобара, заказы, отзывы, места в зале.
import type { Order, OrderStatus, Product, Review, SeatLock, User } from '../types';
import { ApiError, read, uid, wait, write } from './db';
import { createToken, verifyToken } from './jwt';

interface StoredUser extends User {
  passwordHash: string;
}

// демо-хеш пароля (на настоящем сервере — bcrypt)
const hash = (p: string) => btoa(unescape(encodeURIComponent('salt:' + p)));

const HOLD_MINUTES = 10;

// ---------- Начальные данные ----------
const seedProducts: Product[] = [
  { id: 'p1', name: 'Попкорн солёный L', description: 'Классика кинотеатра, большое ведро', price: 290, category: 'popcorn', image: 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=600' },
  { id: 'p2', name: 'Попкорн карамельный M', description: 'Хрустящая карамель', price: 260, category: 'popcorn', image: 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=600' },
  { id: 'p3', name: 'Кола 0.5', description: 'Со льдом', price: 120, category: 'drinks', image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600' },
  { id: 'p4', name: 'Лимонад тархун', description: 'Домашний, 0.4 л', price: 150, category: 'drinks', image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600' },
  { id: 'p5', name: 'Комбо "Свидание"', description: '2 колы + большой попкорн', price: 490, category: 'combo', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600' },
  { id: 'p6', name: 'Комбо "Семья"', description: '4 напитка + 2 попкорна + начос', price: 990, category: 'combo', image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600' },
  { id: 'p7', name: 'Начос с сыром', description: 'Соус чеддер', price: 220, category: 'sweets', image: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=600' },
  { id: 'p8', name: 'M&M\'s', description: 'Арахис, 90 г', price: 140, category: 'sweets', image: 'https://images.unsplash.com/photo-1581798459219-318e76aecc7b?w=600' },
];

function seed() {
  if (!read<StoredUser[] | null>('users', null)) {
    write<StoredUser[]>('users', [
      { id: 'admin', name: 'Admin', email: 'admin@cinekg.kg', role: 'admin', createdAt: new Date().toISOString(), passwordHash: hash('admin123') },
    ]);
  }
  if (!read<Product[] | null>('products', null)) write('products', seedProducts);
  if (!read<Order[] | null>('orders', null)) write('orders', demoOrders());
}

// Немного заказов за последние дни, чтобы графики в админке не были пустыми
function demoOrders(): Order[] {
  const list: Order[] = [];
  for (let d = 13; d >= 1; d--) {
    const n = 1 + ((d * 7) % 4);
    for (let i = 0; i < n; i++) {
      const date = new Date(Date.now() - d * 86400000 - i * 3600000);
      const tickets = 1 + ((d + i) % 3);
      const total = tickets * 350 + ((d * i) % 3) * 290;
      list.push({
        id: uid(),
        userId: 'demo',
        customer: { name: 'Demo', phone: '+996 555 000 000', email: 'demo@cinekg.kg' },
        items: [],
        total,
        payment: i % 2 ? 'cash' : 'card',
        status: 'done',
        createdAt: date.toISOString(),
      });
    }
  }
  return list;
}

seed();

const strip = ({ passwordHash: _p, ...u }: StoredUser): User => u;

function requireUser(token: string | null) {
  const p = verifyToken(token);
  if (!p) throw new ApiError('unauthorized');
  return p;
}
function requireAdmin(token: string | null) {
  const p = requireUser(token);
  if (p.role !== 'admin') throw new ApiError('forbidden');
  return p;
}

// ---------- AUTH ----------
export async function register(name: string, email: string, password: string) {
  await wait();
  const users = read<StoredUser[]>('users', []);
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new ApiError('emailTaken');
  const user: StoredUser = { id: uid(), name, email, role: 'user', createdAt: new Date().toISOString(), passwordHash: hash(password) };
  write('users', [...users, user]);
  return { user: strip(user), token: createToken({ sub: user.id, role: user.role, name, email }) };
}

export async function login(email: string, password: string) {
  await wait();
  const user = read<StoredUser[]>('users', []).find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== hash(password)) throw new ApiError('badCredentials');
  return { user: strip(user), token: createToken({ sub: user.id, role: user.role, name: user.name, email: user.email }) };
}

export function me(token: string | null): User | null {
  const p = verifyToken(token);
  if (!p) return null;
  const u = read<StoredUser[]>('users', []).find((x) => x.id === p.sub);
  return u ? strip(u) : null;
}

export async function getUsers(token: string | null) {
  requireAdmin(token);
  await wait(200);
  return read<StoredUser[]>('users', []).map(strip);
}

export async function setRole(token: string | null, userId: string, role: User['role']) {
  const admin = requireAdmin(token);
  if (admin.sub === userId) throw new ApiError('forbidden');
  write('users', read<StoredUser[]>('users', []).map((u) => (u.id === userId ? { ...u, role } : u)));
}

// ---------- PRODUCTS (кинобар) ----------
export async function getProducts() {
  await wait(300);
  return read<Product[]>('products', []);
}

export async function saveProduct(token: string | null, product: Omit<Product, 'id'> & { id?: string }) {
  requireAdmin(token);
  await wait();
  const list = read<Product[]>('products', []);
  if (product.id) {
    write('products', list.map((p) => (p.id === product.id ? (product as Product) : p)));
    return product as Product;
  }
  const created = { ...product, id: uid() } as Product;
  write('products', [created, ...list]);
  return created;
}

export async function deleteProduct(token: string | null, id: string) {
  requireAdmin(token);
  await wait();
  write('products', read<Product[]>('products', []).filter((p) => p.id !== id));
}

// ---------- SEATS (бронь мест) ----------
type SeatMap = Record<string, Record<string, SeatLock>>;

function activeLocks(sessionId: string) {
  const all = read<SeatMap>('seats', {});
  const now = Date.now();
  const locks = all[sessionId] ?? {};
  return Object.fromEntries(Object.entries(locks).filter(([, l]) => l.status === 'sold' || l.until > now));
}

export function getSeatLocks(sessionId: string): Record<string, SeatLock> {
  return activeLocks(sessionId);
}

export function holdSeat(token: string | null, sessionId: string, seat: string) {
  const p = requireUser(token);
  const all = read<SeatMap>('seats', {});
  const locks = activeLocks(sessionId);
  const cur = locks[seat];
  if (cur && cur.userId !== p.sub) throw new ApiError('seatTaken');
  locks[seat] = { status: 'held', userId: p.sub, until: Date.now() + HOLD_MINUTES * 60000 };
  write('seats', { ...all, [sessionId]: locks });
  return locks[seat];
}

export function releaseSeat(token: string | null, sessionId: string, seat: string) {
  const p = verifyToken(token);
  const all = read<SeatMap>('seats', {});
  const locks = activeLocks(sessionId);
  if (locks[seat]?.status === 'held' && (!p || locks[seat].userId === p.sub)) delete locks[seat];
  write('seats', { ...all, [sessionId]: locks });
}

// ---------- ORDERS ----------
export async function createOrder(token: string | null, data: Pick<Order, 'customer' | 'items' | 'payment'>) {
  const p = requireUser(token);
  await wait(700);
  const all = read<SeatMap>('seats', {});
  // проверяем, что все места ещё наши
  for (const it of data.items) {
    if (it.kind !== 'ticket') continue;
    const lock = activeLocks(it.sessionId)[it.seat];
    if (!lock || lock.userId !== p.sub) throw new ApiError('holdExpired');
  }
  // помечаем места проданными (накапливаем изменения в `all`, чтобы не затереть соседние места)
  for (const it of data.items) {
    if (it.kind !== 'ticket') continue;
    all[it.sessionId] = { ...(all[it.sessionId] ?? {}), [it.seat]: { status: 'sold', userId: p.sub, until: 0 } };
  }
  write('seats', all);
  const order: Order = {
    id: uid().toUpperCase().slice(0, 8),
    userId: p.sub,
    ...data,
    total: data.items.reduce((s, i) => s + i.price * i.qty, 0),
    status: data.payment === 'card' ? 'paid' : 'new',
    createdAt: new Date().toISOString(),
  };
  write('orders', [order, ...read<Order[]>('orders', [])]);
  return order;
}

export async function getMyOrders(token: string | null) {
  const p = requireUser(token);
  await wait(300);
  return read<Order[]>('orders', []).filter((o) => o.userId === p.sub);
}

export async function getAllOrders(token: string | null) {
  requireAdmin(token);
  await wait(300);
  return read<Order[]>('orders', []);
}

export async function setOrderStatus(token: string | null, id: string, status: OrderStatus) {
  requireAdmin(token);
  await wait(200);
  write('orders', read<Order[]>('orders', []).map((o) => (o.id === id ? { ...o, status } : o)));
}

// ---------- REVIEWS ----------
export async function getReviews(movieId: number) {
  await wait(250);
  return read<Review[]>('reviews', []).filter((r) => r.movieId === movieId);
}

export async function addReview(token: string | null, movieId: number, rating: number, text: string) {
  const p = requireUser(token);
  await wait();
  const review: Review = { id: uid(), movieId, userId: p.sub, userName: p.name, rating, text, createdAt: new Date().toISOString() };
  write('reviews', [review, ...read<Review[]>('reviews', [])]);
  return review;
}

export async function deleteReview(token: string | null, id: string) {
  const p = requireUser(token);
  const list = read<Review[]>('reviews', []);
  const r = list.find((x) => x.id === id);
  if (!r || (r.userId !== p.sub && p.role !== 'admin')) throw new ApiError('forbidden');
  write('reviews', list.filter((x) => x.id !== id));
}
