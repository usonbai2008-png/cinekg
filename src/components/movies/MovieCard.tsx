import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import type { Movie } from '../../types';
import { ScoreBadge } from '../ui/Rating';
import { FavoriteButton } from './FavoriteButton';

export function MovieCard({ movie }: { movie: Movie }) {
  return (
    <motion.div
      className="movie-card"
      variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
      whileHover={{ y: -6 }}
    >
      <Link to={`/movies/${movie.id}`} className="movie-card__link">
        <div className="movie-card__poster">
          <img src={movie.poster} alt={movie.title} loading="lazy" />
          <div className="movie-card__overlay">
            <span className="play-circle">
              <Play size={22} fill="currentColor" />
            </span>
          </div>
          {movie.rating > 0 && <ScoreBadge score={movie.rating} />}
          <FavoriteButton movie={movie} />
        </div>
        <h3 className="movie-card__title">{movie.title}</h3>
        <span className="movie-card__meta">{movie.year}</span>
      </Link>
    </motion.div>
  );
}
