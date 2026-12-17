import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Armchair, CreditCard, Info, Popcorn, QrCode } from 'lucide-react';
import { useMoviesQuery, useTrendingQuery } from '../app/api';
import { hasTmdb } from '../api/tmdb';
import { HeroSlider } from '../components/movies/HeroSlider';
import { MovieRow } from '../components/movies/MovieRow';
import { SectionTitle } from '../components/ui/SectionTitle';
import { ErrorMessage } from '../components/ui/ErrorMessage';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const trending = useTrendingQuery(lang);
  const topRated = useMoviesQuery({ page: 1, sort: 'rating', lang });

  const features = [
    { icon: <Armchair />, title: t('home.f1'), text: t('home.f1t') },
    { icon: <QrCode />, title: t('home.f2'), text: t('home.f2t') },
    { icon: <CreditCard />, title: t('home.f3'), text: t('home.f3t') },
  ];

  return (
    <>
      <HeroSlider movies={trending.data} />

      <div className="container">
        {!hasTmdb && (
          <div className="notice">
            <Info size={18} /> {t('common.demoData')}
          </div>
        )}

        <motion.div className="features" initial="hidden" whileInView="show" viewport={{ once: true }} variants={{ show: { transition: { staggerChildren: 0.1 } } }}>
          {features.map((f) => (
            <motion.div key={f.title} className="feature card" variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
              <span className="feature__icon">{f.icon}</span>
              <div>
                <b>{f.title}</b>
                <p className="muted">{f.text}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <section className="section">
          <SectionTitle link={{ to: '/movies', label: t('home.viewAll') }}>{t('home.trending')}</SectionTitle>
          {trending.isError ? <ErrorMessage error={trending.error} onRetry={trending.refetch} /> : <MovieRow movies={trending.data} loading={trending.isLoading} />}
        </section>

        <motion.section className="promo" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <div className="promo__text">
            <h2>{t('home.snacksTitle')}</h2>
            <p>{t('home.snacksText')}</p>
            <Link to="/snacks" className="btn btn--light btn--lg">
              <Popcorn size={18} /> {t('home.goSnacks')}
            </Link>
          </div>
          <div className="promo__emoji" aria-hidden>🍿</div>
        </motion.section>

        <section className="section">
          <SectionTitle link={{ to: '/movies?sort=rating', label: t('home.viewAll') }}>{t('movies.sortRating')}</SectionTitle>
          <MovieRow movies={topRated.data?.results} loading={topRated.isLoading} />
        </section>
      </div>
    </>
  );
}
