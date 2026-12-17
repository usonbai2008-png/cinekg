import { motion } from 'framer-motion';
import type { Movie } from '../../types';
import { MovieCard } from './MovieCard';

export function MovieGrid({ movies }: { movies: Movie[] }) {
  return (
    <motion.div
      className="movie-grid"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.05 } } }}
      key={movies.map((m) => m.id).join()}
    >
      {movies.map((m) => (
        <MovieCard key={m.id} movie={m} />
      ))}
    </motion.div>
  );
}
