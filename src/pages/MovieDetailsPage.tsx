import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Calendar, Clock, Play, Star, Ticket } from 'lucide-react';
import { useMovieQuery, useSimilarQuery } from '../app/api';
import { MovieRow } from '../components/movies/MovieRow';
import { FavoriteButton } from '../components/movies/FavoriteButton';
import { TrailerModal } from '../components/movies/TrailerModal';
import { CastList } from '../components/movies/CastList';
import { SessionPicker } from '../components/movies/SessionPicker';
import { WatchButton } from '../components/online/WatchButton';
import { ReviewForm } from '../components/reviews/ReviewForm';
import { ReviewList } from '../components/reviews/ReviewList';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { Skeleton } from '../components/ui/Skeleton';

export default function MovieDetailsPage() {
  const { id } = useParams();
  const { hash } = useLocation();
  const { t, i18n } = useTranslation();
  const { data: movie, isLoading, isError, error, refetch } = useMovieQuery({ id: Number(id), lang: i18n.language });
  const [trailer, setTrailer] = useState(false);
  const { data: similar, isLoading: similarLoading } = useSimilarQuery(
    { id: movie?.id ?? 0, genreIds: movie?.genreIds ?? [], lang: i18n.language },
    { skip: !movie },
  );

  // переход с кнопки "Купить билет" — сразу к сеансам
  useEffect(() => {
    if (movie && hash === '#sessions') {
      setTimeout(() => document.getElementById('sessions')?.scrollIntoView({ behavior: 'smooth' }), 300);
    }
  }, [movie, hash]);

  if (isError) return <div className="container page"><ErrorMessage error={error} onRetry={refetch} /></div>;

  if (isLoading || !movie) {
    return (
      <div className="container page details-skeleton">
        <Skeleton width={300} height={450} radius={20} />
        <div className="stack">
          <Skeleton width="70%" height={48} />
          <Skeleton width="40%" height={20} />
          <Skeleton height={120} />
        </div>
      </div>
    );
  }

  const scrollToSessions = () => document.getElementById('sessions')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <section className="details-hero" style={{ backgroundImage: `url(${movie.backdrop})` }}>
        <div className="details-hero__shade" />
        <div className="container details-hero__inner">
          <motion.img className="details-hero__poster" src={movie.poster} alt={movie.title} initial={{ opacity: 0, y: 30, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.6 }} />
          <motion.div className="details-hero__info" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <h1>{movie.title}</h1>
            {movie.tagline && <p className="details-hero__tagline">«{movie.tagline}»</p>}
            <div className="details-hero__meta">
              <span><Star size={16} fill="currentColor" className="star--on" /> {movie.rating.toFixed(1)}</span>
              {movie.year && <span><Calendar size={16} /> {movie.year}</span>}
              {movie.runtime > 0 && <span><Clock size={16} /> {movie.runtime} {t('common.min')}</span>}
            </div>
            <div className="chips">
              {movie.genres.map((g) => <span key={g.id} className="chip chip--glass">{g.name}</span>)}
            </div>
            <p className="details-hero__overview">{movie.overview}</p>
            <div className="hero__actions">
              <button className="btn btn--primary btn--lg" onClick={scrollToSessions}>
                <Ticket size={18} /> {t('hero.buy')}
              </button>
              <WatchButton movie={movie} />
              <button className="btn btn--glass btn--lg" onClick={() => setTrailer(true)}>
                <Play size={18} /> {t('hero.trailer')}
              </button>
              <FavoriteButton movie={movie} full />
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container">
        <section className="section" id="sessions">
          <h2 className="section-title">{t('movie.sessions')}</h2>
          <SessionPicker movieId={movie.id} />
        </section>

        {movie.cast.length > 0 && (
          <section className="section">
            <h2 className="section-title">{t('movie.cast')}</h2>
            <CastList cast={movie.cast} />
          </section>
        )}

        {(similarLoading || (similar && similar.length > 0)) && (
          <section className="section">
            <h2 className="section-title">{t('movie.similar')}</h2>
            <MovieRow movies={similar} loading={similarLoading} />
          </section>
        )}

        <section className="section reviews-section">
          <h2 className="section-title">{t('movie.reviews')}</h2>
          <div className="reviews-layout">
            <ReviewForm movieId={movie.id} />
            <ReviewList movieId={movie.id} />
          </div>
        </section>
      </div>

      <TrailerModal open={trailer} onClose={() => setTrailer(false)} videoKey={movie.trailerKey} title={movie.title} />
    </>
  );
}
