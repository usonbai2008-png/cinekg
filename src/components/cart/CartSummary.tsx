import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../app/hooks';
import { selectCartItems, selectCartTotal } from '../../features/cart/cartSlice';
import { money } from '../../utils/format';

// discount — скидка по промокоду в сомах (на странице оформления)
export function CartSummary({ children, discount = 0, promo }: { children?: ReactNode; discount?: number; promo?: string }) {
  const { t } = useTranslation();
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const tickets = items.filter((i) => i.kind === 'ticket');
  const snacks = items.filter((i) => i.kind === 'snack');
  const online = items.filter((i) => i.kind === 'online');

  return (
    <aside className="summary card">
      <h3>{t('cart.total')}</h3>
      <ul className="summary__list">
        {tickets.length > 0 && (
          <li>
            <span>{t('cart.ticket')} × {tickets.length}</span>
            <b>{money(tickets.reduce((s, i) => s + i.price, 0), t)}</b>
          </li>
        )}
        {online.map((o) => (
          <li key={o.key}>
            <span>{t('online.ticket')}: {o.movieTitle}</span>
            <b>{money(o.price, t)}</b>
          </li>
        ))}
        {snacks.map((s) => (
          <li key={s.key}>
            <span>{s.name} × {s.qty}</span>
            <b>{money(s.price * s.qty, t)}</b>
          </li>
        ))}
        {discount > 0 && (
          <li className="summary__discount">
            <span>{t('promo.discount')} ({promo})</span>
            <b>−{money(discount, t)}</b>
          </li>
        )}
      </ul>
      <div className="summary__total">
        <span>{t('cart.total')}</span>
        <b>{money(total - discount, t)}</b>
      </div>
      {children}
    </aside>
  );
}
