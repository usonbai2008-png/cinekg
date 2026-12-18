import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Clock, Play } from 'lucide-react';
import type { OnlineAccess, WatchProgress } from '../../types';
import { formatTime } from './VideoPlayer';

// Карточка купленного фильма: прогресс просмотра и сколько осталось доступа
export function ContinueCard({ access, progress }: { access: OnlineAccess; progress?: WatchProgress }) {
  const { t } = useTranslation();
  const hoursLeft = Math.max(0, Math.ceil((new Date(access.expiresAt).getTime() - Date.now()) / 3600000));
  const pct = progress?.duration ? Math.min(100, (progress.position / progress.duration) * 100) : 0;

  return (
    <motion.div variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
      <Link to={`/watch/${access.movieId}`} className="continue-card card">
        <div className="continue-card__img">
          <img src={access.poster} alt="" loading="lazy" />
          <span className="play-circle"><Play size={20} fill="currentColor" /></span>
        </div>
        <div className="continue-card__body">
          <b>{access.movieTitle}</b>
          <span className="muted small">
            {progress?.position ? t('online.stopped', { time: formatTime(progress.position) }) : t('online.notStarted')}
          </span>
          <div className="progress"><span style={{ width: `${pct}%` }} /></div>
          <span className="muted small"><Clock size={13} /> {t('online.hoursLeft', { n: hoursLeft })}</span>
        </div>
      </Link>
    </motion.div>
  );
}
