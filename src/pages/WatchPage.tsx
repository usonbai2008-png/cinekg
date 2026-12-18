import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, Lock, MonitorPlay } from 'lucide-react';
import { useMovieQuery, useMyProgressQuery, useSaveProgressMutation } from '../app/api';
import { useOnlineAccess } from '../hooks/useOnlineAccess';
import { streamFor, CREDITS } from '../services/streams';
import { VideoPlayer } from '../components/online/VideoPlayer';
import { WatchButton } from '../components/online/WatchButton';
import { Loader } from '../components/ui/Loader';
import { formatDateTime } from '../utils/format';

export default function WatchPage() {
  const id = Number(useParams().id);
  const { t, i18n } = useTranslation();
  const { data: movie } = useMovieQuery({ id, lang: i18n.language });
  const { access, isLoading } = useOnlineAccess(id);
  const { data: progress, isLoading: progressLoading } = useMyProgressQuery();
  const [saveProgress] = useSaveProgressMutation();

  if (!movie || isLoading || progressLoading) return <Loader />;

  const stream = streamFor(id);
  const startAt = progress?.find((p) => p.movieId === id)?.position ?? 0;

  return (
    <div className="container page watch">
      <Link to={`/movies/${id}`} className="link-back">
        <ArrowLeft size={18} /> {t('common.back')}
      </Link>

      {access ? (
        <>
          <VideoPlayer
            sources={stream.sources}
            poster={movie.backdrop}
            title={movie.title}
            startAt={startAt}
            onProgress={(position, duration) => saveProgress({ movieId: id, position, duration })}
          />
          <div className="watch__info">
            <div>
              <h1 className="page-title">{movie.title}</h1>
              <p className="muted">{movie.overview}</p>
            </div>
            <div className="watch__meta card">
              <span><Clock size={16} /> {t('online.until', { date: formatDateTime(access.expiresAt, i18n.language) })}</span>
              <span className="muted small">{t('online.keys')}</span>
              <span className="muted small">{CREDITS}: {stream.title}</span>
            </div>
          </div>
        </>
      ) : (
        <div className="paywall" style={{ backgroundImage: `url(${movie.backdrop})` }}>
          <div className="paywall__shade" />
          <div className="paywall__body">
            <span className="paywall__icon"><Lock size={30} /></span>
            <h1>{movie.title}</h1>
            <p>{t('online.paywall')}</p>
            <WatchButton movie={movie} />
            <Link to="/online" className="btn btn--ghost"><MonitorPlay size={16} /> {t('nav.online')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
