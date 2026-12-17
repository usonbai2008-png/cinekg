import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { getSessions } from '../../services/sessions';
import { dayLabel } from '../../utils/format';

// Выбор даты и времени сеанса → переход к схеме зала
export function SessionPicker({ movieId }: { movieId: number }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const sessions = useMemo(() => getSessions(movieId), [movieId]);
  const days = [...new Set(sessions.map((s) => s.date))];
  const [day, setDay] = useState(days[0]);
  const daySessions = sessions.filter((s) => s.date === day);

  if (!sessions.length) return <p className="muted">{t('movie.noSessions')}</p>;

  return (
    <div className="sessions">
      <div className="sessions__days">
        {days.map((d) => (
          <button key={d} className={`day-btn ${d === day ? 'active' : ''}`} onClick={() => setDay(d)}>
            {dayLabel(d, i18n.language, t)}
          </button>
        ))}
      </div>
      <motion.div className="sessions__times" key={day} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
        {daySessions.map((s) => (
          <motion.button
            key={s.id}
            className="time-card"
            variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
            whileHover={{ y: -3 }}
            onClick={() => navigate(`/booking/${s.id}`)}
          >
            <b>{s.time}</b>
            <span>{t('movie.hall', { n: s.hall })}</span>
            <span className="time-card__price">{t('movie.from', { price: s.price })}</span>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
