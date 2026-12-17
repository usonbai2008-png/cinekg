import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../app/hooks';
import { useAddReviewMutation } from '../../app/api';
import { errText } from '../../utils/format';
import { Rating } from '../ui/Rating';

export function ReviewForm({ movieId }: { movieId: number }) {
  const { t } = useTranslation();
  const user = useAppSelector((s) => s.auth.user);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [addReview, { isLoading }] = useAddReviewMutation();

  if (!user) {
    return (
      <p className="muted">
        <Link to="/login" className="link">{t('nav.login')}</Link> — {t('reviews.login').toLowerCase()}
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await addReview({ movieId, rating, text: text.trim() });
    if ('error' in res) toast.error(errText(res.error, t));
    else setText('');
  };

  return (
    <form className="review-form card" onSubmit={submit}>
      <div className="review-form__row">
        <span>{t('reviews.rating')}</span>
        <Rating value={rating} onChange={setRating} size={22} />
      </div>
      <textarea className="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('reviews.placeholder')} maxLength={800} />
      <button className="btn btn--primary" disabled={isLoading || !text.trim()}>
        {t('reviews.send')}
      </button>
    </form>
  );
}
