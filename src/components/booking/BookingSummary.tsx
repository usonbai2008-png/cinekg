import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { money, seatText } from '../../utils/format';
import { HoldTimer } from './HoldTimer';

interface Props {
  seats: { seat: string; price: number }[];
  holdUntil: number | null;
  onExpire: () => void;
  onAdd: () => void;
}

export function BookingSummary({ seats, holdUntil, onExpire, onAdd }: Props) {
  const { t } = useTranslation();
  const total = seats.reduce((s, x) => s + x.price, 0);

  return (
    <aside className="summary card">
      <div className="summary__head">
        <h3>{t('booking.title')}</h3>
        {holdUntil && <HoldTimer until={holdUntil} onExpire={onExpire} />}
      </div>
      {seats.length === 0 ? (
        <p className="muted">{t('booking.pickSeats')}</p>
      ) : (
        <ul className="summary__list">
          <AnimatePresence initial={false}>
            {seats.map((s) => (
              <motion.li key={s.seat} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                <span>{seatText(s.seat, t)}</span>
                <b>{money(s.price, t)}</b>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {seats.length > 0 && <p className="summary__hint muted">{t('booking.hold')}</p>}
      <div className="summary__total">
        <span>{t('booking.total')}</span>
        <b>{money(total, t)}</b>
      </div>
      <button className="btn btn--primary btn--block btn--lg" disabled={!seats.length} onClick={onAdd}>
        <ShoppingBag size={18} /> {t('booking.addToCart')}
      </button>
    </aside>
  );
}
