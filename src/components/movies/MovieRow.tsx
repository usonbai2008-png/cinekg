import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Movie } from '../../types';
import { MovieCard } from './MovieCard';
import { MovieCardSkeleton } from '../ui/Skeleton';

// Горизонтальная карусель фильмов
export function MovieRow({ movies, loading }: { movies?: Movie[]; loading?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <div className="movie-row">
      <button className="movie-row__arrow movie-row__arrow--left" onClick={() => scroll(-1)} aria-label="prev">
        <ChevronLeft />
      </button>
      <motion.div className="movie-row__track" ref={ref} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
        {loading || !movies
          ? Array.from({ length: 6 }, (_, i) => <MovieCardSkeleton key={i} />)
          : movies.map((m) => <MovieCard key={m.id} movie={m} />)}
      </motion.div>
      <button className="movie-row__arrow movie-row__arrow--right" onClick={() => scroll(1)} aria-label="next">
        <ChevronRight />
      </button>
    </div>
  );
}
