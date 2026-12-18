import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { MonitorPlay, ShoppingCart } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { addOnline } from '../../features/cart/cartSlice';
import { useOnlineAccess } from '../../hooks/useOnlineAccess';
import { ONLINE_PRICE } from '../../services/backend';
import type { Movie } from '../../types';
import { formatDateTime } from '../../utils/format';

// Кнопка на странице фильма: «Смотреть онлайн» (если куплено) или «Купить онлайн-билет»
export function WatchButton({ movie }: { movie: Movie }) {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { access } = useOnlineAccess(movie.id);
  const inCart = useAppSelector((s) => s.cart.items.some((i) => i.key === `online:${movie.id}`));

  if (access) {
    return (
      <div className="watch-cta">
        <Link to={`/watch/${movie.id}`} className="btn btn--primary btn--lg">
          <MonitorPlay size={18} /> {t('online.watch')}
        </Link>
        <span className="muted small">{t('online.until', { date: formatDateTime(access.expiresAt, i18n.language) })}</span>
      </div>
    );
  }

  if (inCart) {
    return (
      <Link to="/cart" className="btn btn--glass btn--lg">
        <ShoppingCart size={18} /> {t('online.inCart')}
      </Link>
    );
  }

  const buy = () => {
    dispatch(addOnline({ movieId: movie.id, movieTitle: movie.title, poster: movie.poster, price: ONLINE_PRICE }));
    toast.success(t('online.added'));
    navigate('/cart');
  };

  return (
    <button className="btn btn--glass btn--lg" onClick={buy}>
      <MonitorPlay size={18} /> {t('online.buy', { price: ONLINE_PRICE })}
    </button>
  );
}
