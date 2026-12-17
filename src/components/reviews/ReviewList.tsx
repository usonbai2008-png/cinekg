import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Trash2 } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { useDeleteReviewMutation, useReviewsQuery } from '../../app/api';
import { formatDate } from '../../utils/format';
import { Rating } from '../ui/Rating';
import { Skeleton } from '../ui/Skeleton';

export function ReviewList({ movieId }: { movieId: number }) {
  const { t, i18n } = useTranslation();
  const user = useAppSelector((s) => s.auth.user);
  const { data: reviews, isLoading } = useReviewsQuery(movieId);
  const [del] = useDeleteReviewMutation();

  if (isLoading) return <Skeleton height={90} radius={16} />;
  if (!reviews?.length) return <p className="muted"><MessageSquare size={16} /> {t('reviews.empty')}</p>;

  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;

  return (
    <div className="reviews">
      <div className="reviews__avg">
        <b>{avg.toFixed(1)}</b>
        <div>
          <Rating value={avg} />
          <span className="muted">{t('reviews.avg')} · {reviews.length}</span>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {reviews.map((r) => (
          <motion.div key={r.id} className="review card" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
            <div className="review__head">
              <span className="avatar avatar--sm">{r.userName[0]?.toUpperCase()}</span>
              <div>
                <b>{r.userName}</b>
                <span className="muted">{formatDate(r.createdAt, i18n.language)}</span>
              </div>
              <Rating value={r.rating} size={15} />
              {(user?.id === r.userId || user?.role === 'admin') && (
                <button className="icon-btn icon-btn--sm" onClick={() => del({ id: r.id, movieId })} aria-label={t('common.delete')}>
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <p>{r.text}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
