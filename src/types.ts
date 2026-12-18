export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  title: string;
  overview: string;
  poster: string;
  backdrop: string;
  rating: number; // 0..10
  year: string;
  genreIds: number[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  photo: string | null;
}

export interface MovieDetails extends Movie {
  runtime: number;
  genres: Genre[];
  tagline: string;
  trailerKey: string | null; // YouTube key
  cast: CastMember[];
}

export interface MoviePage {
  results: Movie[];
  page: number;
  totalPages: number;
}

export interface MovieQuery {
  page: number;
  query?: string;
  genre?: number;
  sort?: 'popularity' | 'rating' | 'newest';
}

export interface Session {
  id: string; // `${movieId}_${date}_${time}`
  movieId: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  hall: number;
  price: number; // сом
}

export type SeatStatus = 'free' | 'held' | 'sold' | 'mine';

export interface SeatLock {
  status: 'held' | 'sold';
  userId: string;
  until: number; // timestamp в мс (для held)
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: 'popcorn' | 'drinks' | 'combo' | 'sweets';
}

export interface TicketItem {
  kind: 'ticket';
  key: string; // `${sessionId}:${seat}`
  sessionId: string;
  movieId: number;
  movieTitle: string;
  poster: string;
  seat: string; // "Р5-М7"
  date: string;
  time: string;
  hall: number;
  price: number;
  qty: 1;
}

export interface SnackItem {
  kind: 'snack';
  key: string; // product id
  productId: string;
  name: string;
  image: string;
  price: number;
  qty: number;
}

// Онлайн-билет: доступ к просмотру фильма на сайте на 48 часов
export interface OnlineItem {
  kind: 'online';
  key: string; // `online:${movieId}`
  movieId: number;
  movieTitle: string;
  poster: string;
  price: number;
  qty: 1;
}

export type CartItem = TicketItem | SnackItem | OnlineItem;

export interface OnlineAccess {
  movieId: number;
  movieTitle: string;
  poster: string;
  expiresAt: string;
  orderId: string | null;
}

export interface WatchProgress {
  movieId: number;
  position: number; // секунды
  duration: number;
  updatedAt: string;
}

export type OrderStatus = 'new' | 'paid' | 'done' | 'cancelled';

export interface Order {
  id: string;
  userId: string;
  customer: { name: string; phone: string; email: string };
  items: CartItem[];
  total: number;
  payment: 'card' | 'cash';
  status: OrderStatus;
  createdAt: string;
}

export interface Review {
  id: string;
  movieId: number;
  userId: string;
  userName: string;
  rating: number; // 1..5
  text: string;
  createdAt: string;
}
