import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { MonitorPlay, Minus, Plus, Ticket, Trash2 } from 'lucide-react';
import { useAppDispatch } from '../../app/hooks';
import { changeQty, removeItem } from '../../features/cart/cartSlice';
import { releaseSeat } from '../../services/backend';
import { ONLINE_HOURS } from '../../services/backend';
import type { CartItem } from '../../types';
import { dayLabel, money, seatText } from '../../utils/format';

export function CartItemRow({ item }: { item: CartItem }) {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();

  const remove = () => {
    if (item.kind === 'ticket') releaseSeat(item.sessionId, item.seat).catch(() => {}); // освобождаем место
    dispatch(removeItem(item.key));
  };

  return (
    <motion.li className="cart-item card" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }}>
      <img src={item.kind === 'snack' ? item.image : item.poster} alt="" className={item.kind === 'snack' ? 'cart-item__img' : 'cart-item__poster'} />
      <div className="cart-item__info">
        {item.kind === 'ticket' ? (
          <>
            <span className="chip chip--accent chip--xs"><Ticket size={12} /> {t('cart.ticket')}</span>
            <b>{item.movieTitle}</b>
            <span className="muted">
              {dayLabel(item.date, i18n.language, t)}, {item.time} · {t('movie.hall', { n: item.hall })} · {seatText(item.seat, t)}
            </span>
          </>
        ) : item.kind === 'online' ? (
          <>
            <span className="chip chip--accent chip--xs"><MonitorPlay size={12} /> {t('online.ticket')}</span>
            <b>{item.movieTitle}</b>
            <span className="muted">{t('online.cartHint', { n: ONLINE_HOURS })}</span>
          </>
        ) : (
          <>
            <b>{item.name}</b>
            <span className="muted">{money(item.price, t)}</span>
          </>
        )}
      </div>
      {item.kind === 'snack' && (
        <div className="qty">
          <button onClick={() => dispatch(changeQty({ key: item.key, delta: -1 }))} disabled={item.qty <= 1} aria-label="-">
            <Minus size={14} />
          </button>
          <span>{item.qty}</span>
          <button onClick={() => dispatch(changeQty({ key: item.key, delta: 1 }))} aria-label="+">
            <Plus size={14} />
          </button>
        </div>
      )}
      <b className="cart-item__price">{money(item.price * item.qty, t)}</b>
      <button className="icon-btn icon-btn--danger" onClick={remove} aria-label={t('common.delete')}>
        <Trash2 size={17} />
      </button>
    </motion.li>
  );
}
