// Слой работы с TMDB API. Если ключа нет или запрос упал — отдаём демо-данные.
import type { Genre, Movie, MovieDetails, MoviePage, MovieQuery } from '../types';
import { mockDetails, mockGenres, mockMovies } from './mockMovies';

const KEY = import.meta.env.VITE_TMDB_KEY as string | undefined;
const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';
export const PAGE_SIZE = 12;

export const hasTmdb = Boolean(KEY);

// TMDB не знает кыргызский — для 'ky' берём русские описания
const tmdbLang = (lang: string) => (lang === 'en' ? 'en-US' : 'ru-RU');

async function tmdb<T>(path: string, lang: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const url = new URL(BASE + path);
  url.searchParams.set('api_key', KEY!);
  url.searchParams.set('language', tmdbLang(lang));
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && url.searchParams.set(k, String(v)));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

const mapMovie = (m: any): Movie => ({
  id: m.id,
  title: m.title,
  overview: m.overview,
  poster: m.poster_path ? `${IMG}/w500${m.poster_path}` : `https://picsum.photos/seed/p${m.id}/500/750`,
  backdrop: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : `https://picsum.photos/seed/b${m.id}/1600/900`,
  rating: Math.round((m.vote_average ?? 0) * 10) / 10,
  year: (m.release_date ?? '').slice(0, 4),
  genreIds: m.genre_ids ?? m.genres?.map((g: Genre) => g.id) ?? [],
});

// ---------- Демо-реализация ----------
function mockPage(q: MovieQuery): MoviePage {
  let list = [...mockMovies];
  if (q.query) list = list.filter((m) => m.title.toLowerCase().includes(q.query!.toLowerCase()));
  if (q.genre) list = list.filter((m) => m.genreIds.includes(q.genre!));
  if (q.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (q.sort === 'newest') list.sort((a, b) => b.year.localeCompare(a.year));
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const start = (q.page - 1) * PAGE_SIZE;
  return { results: list.slice(start, start + PAGE_SIZE), page: q.page, totalPages };
}

const delay = <T,>(v: T, ms = 450) => new Promise<T>((r) => setTimeout(() => r(v), ms));

// ---------- Публичное API ----------
export async function fetchTrending(lang: string): Promise<Movie[]> {
  if (!KEY) return delay([...mockMovies].sort((a, b) => b.rating - a.rating).slice(0, 10));
  try {
    const data = await tmdb<any>('/trending/movie/week', lang);
    return data.results.map(mapMovie);
  } catch {
    return mockMovies.slice(0, 10);
  }
}

export async function fetchMovies(q: MovieQuery, lang: string): Promise<MoviePage> {
  if (!KEY) return delay(mockPage(q));
  try {
    const sortBy = q.sort === 'rating' ? 'vote_average.desc' : q.sort === 'newest' ? 'primary_release_date.desc' : 'popularity.desc';
    const data = q.query
      ? await tmdb<any>('/search/movie', lang, { query: q.query, page: q.page })
      : await tmdb<any>('/discover/movie', lang, {
          page: q.page,
          with_genres: q.genre,
          sort_by: sortBy,
          'vote_count.gte': q.sort === 'rating' ? 500 : 50,
          'primary_release_date.lte': new Date().toISOString().slice(0, 10),
        });
    let results: Movie[] = data.results.map(mapMovie);
    if (q.query && q.genre) results = results.filter((m) => m.genreIds.includes(q.genre!));
    return { results, page: data.page, totalPages: Math.min(data.total_pages, 500) };
  } catch {
    return mockPage(q);
  }
}

export async function fetchMovie(id: number, lang: string): Promise<MovieDetails> {
  if (!KEY || id >= 9000 && id < 9100) {
    const m = mockDetails(id, lang);
    if (m) return delay(m);
    if (!KEY) throw new Error('Not found');
  }
  const d = await tmdb<any>(`/movie/${id}`, lang, {
    append_to_response: 'videos,credits',
    include_video_language: 'ru,en',
  });
  const trailer =
    d.videos?.results?.find((v: any) => v.site === 'YouTube' && v.type === 'Trailer') ??
    d.videos?.results?.find((v: any) => v.site === 'YouTube');
  return {
    ...mapMovie(d),
    runtime: d.runtime ?? 0,
    genres: d.genres ?? [],
    tagline: (d.tagline ?? '').replace(/^[«»"“”„\s]+|[«»"“”\s]+$/g, ''), // кавычки добавляет страница фильма
    trailerKey: trailer?.key ?? null,
    cast: (d.credits?.cast ?? []).slice(0, 12).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      photo: c.profile_path ? `${IMG}/w185${c.profile_path}` : null,
    })),
  };
}

export async function fetchGenres(lang: string): Promise<Genre[]> {
  if (!KEY) return mockGenres(lang);
  try {
    const data = await tmdb<{ genres: Genre[] }>('/genre/movie/list', lang);
    return data.genres;
  } catch {
    return mockGenres(lang);
  }
}

// Похожие фильмы: у TMDB есть готовый список, в демо-режиме — фильмы с общими жанрами
export async function fetchSimilar(movie: { id: number; genreIds: number[] }, lang: string): Promise<Movie[]> {
  const byGenres = () =>
    mockMovies
      .filter((m) => m.id !== movie.id)
      .map((m) => ({ m, common: m.genreIds.filter((g) => movie.genreIds.includes(g)).length }))
      .filter((x) => x.common > 0)
      .sort((a, b) => b.common - a.common || b.m.rating - a.m.rating)
      .slice(0, 12)
      .map((x) => x.m);
  if (!KEY) return delay(byGenres(), 250);
  try {
    const data = await tmdb<any>(`/movie/${movie.id}/similar`, lang);
    return data.results.filter((m: any) => m.poster_path).slice(0, 12).map(mapMovie);
  } catch {
    return byGenres();
  }
}
