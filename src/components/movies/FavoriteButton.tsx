import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import type { Movie } from '../../types';

interface Props {
  movie: Movie;
  full?: boolean; // кнопка с текстом
}

export function FavoriteButton({ movie, full }: Props) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const active = useAppSelector((s) => s.favorites.items.some((m) => m.id === movie.id));

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // сохраняем только поля Movie, без деталей
    const { id, title, overview, poster, backdrop, rating, year, genreIds } = movie;
    dispatch(toggleFavorite({ id, title, overview, poster, backdrop, rating, year, genreIds }));
  };

  return (
    <motion.button
      whileTap={{ scale: 0.8 }}
      className={full ? `btn btn--ghost ${active ? 'btn--fav-on' : ''}` : `fav-btn ${active ? 'fav-btn--on' : ''}`}
      onClick={onClick}
      aria-pressed={active}
      aria-label={t(active ? 'movie.removeFav' : 'movie.addFav')}
    >
      <Heart size={full ? 18 : 17} fill={active ? 'currentColor' : 'none'} />
      {full && t(active ? 'movie.removeFav' : 'movie.addFav')}
    </motion.button>
  );
}
