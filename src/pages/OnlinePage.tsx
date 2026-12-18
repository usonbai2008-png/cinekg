import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Clock, MonitorPlay, Sparkles, Tv } from 'lucide-react';
import { useMyProgressQuery, useTrendingQuery } from '../app/api';
import { useAppSelector } from '../app/hooks';
import { useOnlineAccess } from '../hooks/useOnlineAccess';
import { ONLINE_HOURS, ONLINE_PRICE } from '../services/backend';
import { ContinueCard } from '../components/online/ContinueCard';
import { MovieGrid } from '../components/movies/MovieGrid';
import { SectionTitle } from '../components/ui/SectionTitle';
import { Skeleton } from '../components/ui/Skeleton';

export default function OnlinePage() {
  const { t, i18n } = useTranslation();
  const user = useAppSelector((s) => s.auth.user);
  const { active, isLoading } = useOnlineAccess();
  const { data: progress } = useMyProgressQuery(undefined, { skip: !user });
  const trending = useTrendingQuery(i18n.language);

  const steps = [
    { icon: <Sparkles />, text: t('online.step1') },
    { icon: <MonitorPlay />, text: t('online.step2', { price: ONLINE_PRICE }) },
    { icon: <Clock />, text: t('online.step3', { n: ONLINE_HOURS }) },
  ];

  return (
    <div className="container page">
      <motion.section className="online-hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <span className="chip chip--glass"><Tv size={14} /> {t('nav.online')}</span>
          <h1>{t('online.title')}</h1>
          <p>{t('online.subtitle', { price: ONLINE_PRICE, n: ONLINE_HOURS })}</p>
        </div>
        <ol className="online-steps">
          {steps.map((s, i) => (
            <li key={i}><span>{s.icon}</span>{s.text}</li>
          ))}
        </ol>
      </motion.section>

      {user && (
        <section className="section">
          <SectionTitle>{t('online.mine')}</SectionTitle>
          {isLoading ? (
            <Skeleton height={120} radius={16} />
          ) : active.length ? (
            <motion.div className="continue-grid" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
              {active.map((a) => (
                <ContinueCard key={a.movieId} access={a} progress={progress?.find((p) => p.movieId === a.movieId)} />
              ))}
            </motion.div>
          ) : (
            <p className="muted">{t('online.none')}</p>
          )}
        </section>
      )}
      {!user && (
        <p className="notice"><Link to="/login">{t('nav.login')}</Link>&nbsp;— {t('online.loginHint')}</p>
      )}

      <section className="section">
        <SectionTitle link={{ to: '/movies', label: t('home.viewAll') }}>{t('online.available')}</SectionTitle>
        {trending.data ? <MovieGrid movies={trending.data} /> : <Skeleton height={300} radius={16} />}
      </section>
    </div>
  );
}
