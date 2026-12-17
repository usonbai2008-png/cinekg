import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { MovieGrid } from '../components/movies/MovieGrid';
import { EmptyState } from '../components/ui/EmptyState';

export default function FavoritesPage() {
  const { t } = useTranslation();
  const items = useAppSelector((s) => s.favorites.items);

  return (
    <div className="container page">
      <h1 className="page-title">{t('favorites.title')}</h1>
      {items.length ? (
        <MovieGrid movies={items} />
      ) : (
        <EmptyState
          icon={<Heart size={40} />}
          title={t('favorites.empty')}
          text={t('favorites.emptyText')}
          action={<Link to="/movies" className="btn btn--primary">{t('cart.goMovies')}</Link>}
        />
      )}
    </div>
  );
}
