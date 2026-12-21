// RTK Query: единая точка доступа к данным (TMDB + наш бэкенд) с кешированием и тегами.
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import * as tmdb from '../api/tmdb';
import * as backend from '../services/backend';
import type { Genre, Hall, Movie, MovieDetails, MoviePage, MovieQuery, OnlineAccess, Order, OrderStatus, Product, PromoCode, Review, Session, SessionInput, User, WatchProgress } from '../types';

type ApiErr = { code: string };

// Обёртка: превращает исключение в ошибку RTK Query
async function run<T>(fn: () => Promise<T>): Promise<{ data: T } | { error: ApiErr }> {
  try {
    return { data: await fn() };
  } catch (e) {
    return { error: { code: (e as Error).message } };
  }
}

const userName = (getState: () => unknown) => (getState() as { auth: { user: User | null } }).auth.user?.name ?? '';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery<ApiErr>(),
  tagTypes: ['Product', 'Order', 'Review', 'User', 'Access', 'Progress', 'Session', 'Promo'],
  endpoints: (b) => ({
    // ---------- Фильмы (TMDB) ----------
    trending: b.query<Movie[], string>({ queryFn: (lang) => run(() => tmdb.fetchTrending(lang)) }),
    movies: b.query<MoviePage, MovieQuery & { lang: string }>({
      queryFn: ({ lang, ...q }) => run(() => tmdb.fetchMovies(q, lang)),
    }),
    movie: b.query<MovieDetails, { id: number; lang: string }>({
      queryFn: ({ id, lang }) => run(() => tmdb.fetchMovie(id, lang)),
    }),
    genres: b.query<Genre[], string>({ queryFn: (lang) => run(() => tmdb.fetchGenres(lang)) }),

    // ---------- Сеансы и залы ----------
    halls: b.query<Hall[], void>({ queryFn: () => run(backend.getHalls) }),
    movieSessions: b.query<Session[], number>({
      queryFn: (movieId) => run(() => backend.getMovieSessions(movieId)),
      providesTags: ['Session'],
    }),
    session: b.query<Session | null, string>({
      queryFn: (id) => run(() => backend.getSession(id)),
      providesTags: ['Session'],
    }),
    allSessions: b.query<Session[], string>({
      queryFn: (fromIso) => run(() => backend.getAllSessions(fromIso)),
      providesTags: ['Session'],
    }),
    saveSession: b.mutation<void, SessionInput>({
      queryFn: (s) => run(() => backend.saveSession(s)),
      invalidatesTags: ['Session'],
    }),
    deleteSession: b.mutation<void, string>({
      queryFn: (id) => run(() => backend.deleteSession(id)),
      invalidatesTags: ['Session'],
    }),
    generateSchedule: b.mutation<number, { movies: Movie[]; days: number }>({
      queryFn: ({ movies, days }) =>
        run(() => backend.generateSchedule(movies.map((m) => ({ id: m.id, title: m.title, poster: m.poster })), days)),
      invalidatesTags: ['Session'],
    }),

    // ---------- Кинобар ----------
    products: b.query<Product[], void>({
      queryFn: () => run(backend.getProducts),
      providesTags: ['Product'],
    }),
    saveProduct: b.mutation<Product, Omit<Product, 'id'> & { id?: string }>({
      queryFn: (p) => run(() => backend.saveProduct(p)),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: b.mutation<void, string>({
      queryFn: (id) => run(() => backend.deleteProduct(id)),
      invalidatesTags: ['Product'],
    }),

    // ---------- Заказы ----------
    myOrders: b.query<Order[], void>({
      queryFn: () => run(backend.getMyOrders),
      providesTags: ['Order'],
    }),
    allOrders: b.query<Order[], void>({
      queryFn: () => run(backend.getAllOrders),
      providesTags: ['Order'],
    }),
    createOrder: b.mutation<Order, Pick<Order, 'customer' | 'items' | 'payment'> & { promo?: string }>({
      queryFn: (data) => run(() => backend.createOrder(data)),
      invalidatesTags: ['Order', 'Access', 'Session', 'Promo'],
    }),
    refundOrder: b.mutation<Order, string>({
      queryFn: (id) => run(() => backend.refundOrder(id)),
      invalidatesTags: ['Order', 'Access', 'Session'],
    }),
    similar: b.query<Movie[], { id: number; genreIds: number[]; lang: string }>({
      queryFn: ({ lang, ...m }) => run(() => tmdb.fetchSimilar(m, lang)),
    }),
    promos: b.query<PromoCode[], void>({
      queryFn: () => run(backend.getPromos),
      providesTags: ['Promo'],
    }),
    savePromo: b.mutation<void, { promo: Omit<PromoCode, 'uses'>; isNew: boolean }>({
      queryFn: ({ promo, isNew }) => run(() => backend.savePromo(promo, isNew)),
      invalidatesTags: ['Promo'],
    }),
    deletePromo: b.mutation<void, string>({
      queryFn: (code) => run(() => backend.deletePromo(code)),
      invalidatesTags: ['Promo'],
    }),
    setOrderStatus: b.mutation<void, { id: string; status: OrderStatus }>({
      queryFn: ({ id, status }) => run(() => backend.setOrderStatus(id, status)),
      invalidatesTags: ['Order'],
    }),

    // ---------- Отзывы ----------
    reviews: b.query<Review[], number>({
      queryFn: (movieId) => run(() => backend.getReviews(movieId)),
      providesTags: (_r, _e, id) => [{ type: 'Review', id }],
    }),
    addReview: b.mutation<Review, { movieId: number; rating: number; text: string }>({
      queryFn: ({ movieId, rating, text }, { getState }) => run(() => backend.addReview(movieId, userName(getState), rating, text)),
      invalidatesTags: (_r, _e, a) => [{ type: 'Review', id: a.movieId }],
    }),
    deleteReview: b.mutation<void, { id: string; movieId: number }>({
      queryFn: ({ id }) => run(() => backend.deleteReview(id)),
      invalidatesTags: (_r, _e, a) => [{ type: 'Review', id: a.movieId }],
    }),

    // ---------- Онлайн-просмотр ----------
    myAccess: b.query<OnlineAccess[], void>({
      queryFn: () => run(backend.getMyAccess),
      providesTags: ['Access'],
    }),
    myProgress: b.query<WatchProgress[], void>({
      queryFn: () => run(backend.getMyProgress),
      providesTags: ['Progress'],
    }),
    saveProgress: b.mutation<void, { movieId: number; position: number; duration: number }>({
      queryFn: ({ movieId, position, duration }) => run(() => backend.saveProgress(movieId, position, duration)),
      invalidatesTags: ['Progress'],
    }),

    // ---------- Пользователи (админ) ----------
    users: b.query<User[], void>({
      queryFn: () => run(backend.getUsers),
      providesTags: ['User'],
    }),
    setRole: b.mutation<void, { id: string; role: User['role'] }>({
      queryFn: ({ id, role }) => run(() => backend.setRole(id, role)),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useTrendingQuery,
  useMoviesQuery,
  useMovieQuery,
  useGenresQuery,
  useHallsQuery,
  useMovieSessionsQuery,
  useSessionQuery,
  useAllSessionsQuery,
  useSaveSessionMutation,
  useDeleteSessionMutation,
  useGenerateScheduleMutation,
  useProductsQuery,
  useSaveProductMutation,
  useDeleteProductMutation,
  useMyOrdersQuery,
  useAllOrdersQuery,
  useCreateOrderMutation,
  useRefundOrderMutation,
  useSimilarQuery,
  usePromosQuery,
  useSavePromoMutation,
  useDeletePromoMutation,
  useSetOrderStatusMutation,
  useReviewsQuery,
  useAddReviewMutation,
  useDeleteReviewMutation,
  useUsersQuery,
  useSetRoleMutation,
  useMyAccessQuery,
  useMyProgressQuery,
  useSaveProgressMutation,
} = api;
