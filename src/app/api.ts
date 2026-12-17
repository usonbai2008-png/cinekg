// RTK Query: единая точка доступа к данным (TMDB + наш бэкенд) с кешированием и тегами.
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import * as tmdb from '../api/tmdb';
import * as backend from '../services/backend';
import type { Genre, Movie, MovieDetails, MoviePage, MovieQuery, Order, OrderStatus, Product, Review, User } from '../types';

type ApiErr = { code: string };

// Обёртка: превращает исключение в ошибку RTK Query
async function run<T>(fn: () => Promise<T>): Promise<{ data: T } | { error: ApiErr }> {
  try {
    return { data: await fn() };
  } catch (e) {
    return { error: { code: (e as Error).message } };
  }
}

const tokenOf = (getState: () => unknown) => (getState() as { auth: { token: string | null } }).auth.token;

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery<ApiErr>(),
  tagTypes: ['Product', 'Order', 'Review', 'User'],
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

    // ---------- Кинобар ----------
    products: b.query<Product[], void>({
      queryFn: () => run(backend.getProducts),
      providesTags: ['Product'],
    }),
    saveProduct: b.mutation<Product, Omit<Product, 'id'> & { id?: string }>({
      queryFn: (p, { getState }) => run(() => backend.saveProduct(tokenOf(getState), p)),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: b.mutation<void, string>({
      queryFn: (id, { getState }) => run(() => backend.deleteProduct(tokenOf(getState), id)),
      invalidatesTags: ['Product'],
    }),

    // ---------- Заказы ----------
    myOrders: b.query<Order[], void>({
      queryFn: (_, { getState }) => run(() => backend.getMyOrders(tokenOf(getState))),
      providesTags: ['Order'],
    }),
    allOrders: b.query<Order[], void>({
      queryFn: (_, { getState }) => run(() => backend.getAllOrders(tokenOf(getState))),
      providesTags: ['Order'],
    }),
    createOrder: b.mutation<Order, Pick<Order, 'customer' | 'items' | 'payment'>>({
      queryFn: (data, { getState }) => run(() => backend.createOrder(tokenOf(getState), data)),
      invalidatesTags: ['Order'],
    }),
    setOrderStatus: b.mutation<void, { id: string; status: OrderStatus }>({
      queryFn: ({ id, status }, { getState }) => run(() => backend.setOrderStatus(tokenOf(getState), id, status)),
      invalidatesTags: ['Order'],
    }),

    // ---------- Отзывы ----------
    reviews: b.query<Review[], number>({
      queryFn: (movieId) => run(() => backend.getReviews(movieId)),
      providesTags: (_r, _e, id) => [{ type: 'Review', id }],
    }),
    addReview: b.mutation<Review, { movieId: number; rating: number; text: string }>({
      queryFn: ({ movieId, rating, text }, { getState }) => run(() => backend.addReview(tokenOf(getState), movieId, rating, text)),
      invalidatesTags: (_r, _e, a) => [{ type: 'Review', id: a.movieId }],
    }),
    deleteReview: b.mutation<void, { id: string; movieId: number }>({
      queryFn: ({ id }, { getState }) => run(async () => backend.deleteReview(tokenOf(getState), id)),
      invalidatesTags: (_r, _e, a) => [{ type: 'Review', id: a.movieId }],
    }),

    // ---------- Пользователи (админ) ----------
    users: b.query<User[], void>({
      queryFn: (_, { getState }) => run(() => backend.getUsers(tokenOf(getState))),
      providesTags: ['User'],
    }),
    setRole: b.mutation<void, { id: string; role: User['role'] }>({
      queryFn: ({ id, role }, { getState }) => run(async () => backend.setRole(tokenOf(getState), id, role)),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useTrendingQuery,
  useMoviesQuery,
  useMovieQuery,
  useGenresQuery,
  useProductsQuery,
  useSaveProductMutation,
  useDeleteProductMutation,
  useMyOrdersQuery,
  useAllOrdersQuery,
  useCreateOrderMutation,
  useSetOrderStatusMutation,
  useReviewsQuery,
  useAddReviewMutation,
  useDeleteReviewMutation,
  useUsersQuery,
  useSetRoleMutation,
} = api;
