import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SearchX } from 'lucide-react';
import { useGenresQuery, useMoviesQuery } from '../app/api';
import type { MovieQuery } from '../types';
import { Filters } from '../components/movies/Filters';
import { MovieGrid } from '../components/movies/MovieGrid';
import { MovieGridSkeleton } from '../components/ui/Skeleton';
import { Pagination } from '../components/ui/Pagination';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorMessage } from '../components/ui/ErrorMessage';

// Каталог: все фильтры хранятся в URL (?q=&genre=&sort=&page=) — ссылкой можно поделиться
export default function MoviesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const genre = params.get('genre') ? Number(params.get('genre')) : undefined;
  const sort = (params.get('sort') as MovieQuery['sort']) ?? 'popularity';
  const page = Number(params.get('page') ?? 1);

  const { data: genres = [] } = useGenresQuery(i18n.language);
  const { data, isFetching, isError, error, refetch } = useMoviesQuery({ page, query, genre, sort, lang: i18n.language });

  const update = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === undefined || v === '' ? next.delete(k) : next.set(k, String(v))));
    if (!('page' in patch)) next.delete('page'); // при смене фильтра — на первую страницу
    setParams(next);
  };

  const goPage = (p: number) => {
    update({ page: p });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="container page">
      <h1 className="page-title">{t('movies.title')}</h1>
      <Filters
        query={query}
        genre={genre}
        sort={sort ?? 'popularity'}
        genres={genres}
        onChange={(p) => update({ ...('query' in p ? { q: p.query } : {}), ...('genre' in p ? { genre: p.genre } : {}), ...('sort' in p ? { sort: p.sort } : {}) })}
      />

      {isError ? (
        <ErrorMessage error={error} onRetry={refetch} />
      ) : isFetching ? (
        <MovieGridSkeleton />
      ) : !data?.results.length ? (
        <EmptyState
          icon={<SearchX size={40} />}
          title={t('movies.notFound')}
          text={t('movies.notFoundText')}
          action={<button className="btn btn--ghost" onClick={() => setParams({})}>{t('movies.reset')}</button>}
        />
      ) : (
        <>
          <MovieGrid movies={data.results} />
          <Pagination page={page} totalPages={data.totalPages} onChange={goPage} />
        </>
      )}
    </div>
  );
}
