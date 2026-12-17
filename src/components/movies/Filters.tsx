import { useTranslation } from 'react-i18next';
import type { Genre, MovieQuery } from '../../types';
import { SearchBar } from './SearchBar';

interface Props {
  query: string;
  genre?: number;
  sort: NonNullable<MovieQuery['sort']>;
  genres: Genre[];
  onChange: (patch: { query?: string; genre?: number; sort?: MovieQuery['sort'] }) => void;
}

export function Filters({ query, genre, sort, genres, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="filters">
      <div className="filters__top">
        <SearchBar value={query} onChange={(v) => onChange({ query: v })} placeholder={t('movies.search')} />
        <select className="select" value={sort} onChange={(e) => onChange({ sort: e.target.value as MovieQuery['sort'] })} disabled={!!query}>
          <option value="popularity">{t('movies.sortPopular')}</option>
          <option value="rating">{t('movies.sortRating')}</option>
          <option value="newest">{t('movies.sortNew')}</option>
        </select>
      </div>
      <div className="chips">
        <button className={`chip ${!genre ? 'chip--active' : ''}`} onClick={() => onChange({ genre: undefined })}>
          {t('movies.allGenres')}
        </button>
        {genres.map((g) => (
          <button key={g.id} className={`chip ${genre === g.id ? 'chip--active' : ''}`} onClick={() => onChange({ genre: g.id })}>
            {g.name}
          </button>
        ))}
      </div>
    </div>
  );
}
