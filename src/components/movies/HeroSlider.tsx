import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Star, Ticket } from 'lucide-react';
import type { Movie } from '../../types';
import { Skeleton } from '../ui/Skeleton';

const INTERVAL = 7000;

export function HeroSlider({ movies }: { movies?: Movie[] }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const slides = movies?.slice(0, 5) ?? [];

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearInterval(id);
  }, [slides.length, index]);

  if (!slides.length) {
    return (
      <section className="hero">
        <div className="container hero__content">
          <Skeleton width={140} height={28} radius={20} />
          <Skeleton width="60%" height={56} />
          <Skeleton width="45%" height={80} />
        </div>
      </section>
    );
  }

  const m = slides[index];

  return (
    <section className="hero">
      <AnimatePresence mode="sync">
        <motion.div
          key={m.id}
          className="hero__bg"
          style={{ backgroundImage: `url(${m.backdrop})` }}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2 }}
        />
      </AnimatePresence>
      <div className="hero__shade" />

      <div className="container hero__content">
        <AnimatePresence mode="wait">
          <motion.div key={m.id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.5 }}>
            <span className="chip chip--accent">{t('hero.nowShowing')}</span>
            <h1 className="hero__title">{m.title}</h1>
            <div className="hero__meta">
              <span><Star size={16} fill="currentColor" className="star--on" /> {m.rating.toFixed(1)}</span>
              <span>{m.year}</span>
            </div>
            <p className="hero__overview">{m.overview}</p>
            <div className="hero__actions">
              <Link to={`/movies/${m.id}#sessions`} className="btn btn--primary btn--lg">
                <Ticket size={18} /> {t('hero.buy')}
              </Link>
              <Link to={`/movies/${m.id}`} className="btn btn--glass btn--lg">
                <Info size={18} /> {t('hero.details')}
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="hero__thumbs">
          {slides.map((s, i) => (
            <button key={s.id} className={`hero__thumb ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)} aria-label={s.title}>
              <img src={s.poster} alt="" />
              {i === index && <motion.span className="hero__progress" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: INTERVAL / 1000, ease: 'linear' }} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
