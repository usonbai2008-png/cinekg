import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/Modal';

export function TrailerModal({ open, onClose, videoKey, title }: { open: boolean; onClose: () => void; videoKey: string | null; title: string }) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      {videoKey ? (
        <div className="video-frame">
          <iframe
            src={`https://www.youtube.com/embed/${videoKey}?autoplay=1&rel=0`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <p className="muted center">{t('movie.noTrailer')}</p>
      )}
    </Modal>
  );
}
