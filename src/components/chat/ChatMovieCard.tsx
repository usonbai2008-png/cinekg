import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MonitorPlay, Star, Ticket } from 'lucide-react';
import type { Suggestion } from '../../services/recommender';
import { dayLabel } from '../../utils/format';

interface Props {
  movie: Suggestion;
  online?: boolean;
  onNavigate: () => void;
}

// Фильм в ответе бота: ближайший сеанс (или сеансы на сегодня) и ссылки
export function ChatMovieCard({ movie, online, onNavigate }: Props) {
  const { t, i18n } = useTranslation();
  const when = (date: string, time: string) => `${dayLabel(date, i18n.language, t)}, ${time}`;

  return (
    <div className="chat-movie">
      <img src={movie.poster} alt="" className="chat-movie__poster" loading="lazy" />
      <div className="chat-movie__body">
        <Link to={`/movies/${movie.id}`} className="chat-movie__title" onClick={onNavigate}>
          {movie.title}
        </Link>
        {movie.rating !== null && (
          <span className="chat-movie__rating">
            <Star size={12} fill="currentColor" /> {movie.rating.toFixed(1)}
          </span>
        )}

        {online ? (
          <Link to={`/movies/${movie.id}`} className="chat-movie__action" onClick={onNavigate}>
            <MonitorPlay size={14} /> {t('bot.watch')}
          </Link>
        ) : movie.times.length ? (
          <div className="chat-movie__times">
            {movie.times.map((s) => (
              <Link key={s.id} to={`/booking/${s.id}`} className="chat-movie__time" onClick={onNavigate} aria-label={`${when(s.date, s.time)} · ${t('movie.hall', { n: s.hall })}`}>
                {s.time}
              </Link>
            ))}
          </div>
        ) : movie.next ? (
          <>
            <span className="chat-movie__next">
              {when(movie.next.date, movie.next.time)} · {t('movie.hall', { n: movie.next.hall })}
            </span>
            <Link to={`/booking/${movie.next.id}`} className="chat-movie__action" onClick={onNavigate}>
              <Ticket size={14} /> {t('bot.buy')}
            </Link>
          </>
        ) : (
          <>
            {/* сеансов в зале нет, но фильм всегда можно посмотреть онлайн */}
            <span className="chat-movie__next">{t('bot.noSession')}</span>
            <Link to={`/movies/${movie.id}`} className="chat-movie__action" onClick={onNavigate}>
              <MonitorPlay size={14} /> {t('bot.watch')}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
