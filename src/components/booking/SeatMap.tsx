import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { seatLabel } from '../../services/sessions';
import type { SeatLock, SeatStatus } from '../../types';

interface Props {
  rows: number; // последний ряд — VIP
  seatsPerRow: number;
  locks: Record<string, SeatLock>;
  userId: string;
  onToggle: (seat: string, status: SeatStatus) => void;
}

// Интерактивная схема зала
export function SeatMap({ rows, seatsPerRow, locks, userId, onToggle }: Props) {
  const { t } = useTranslation();
  const aisleAfter = Math.floor(seatsPerRow / 2);

  const statusOf = (seat: string): SeatStatus => {
    const l = locks[seat];
    if (!l) return 'free';
    if (l.userId === userId && l.status === 'held') return 'mine';
    return l.status === 'sold' ? 'sold' : 'held';
  };

  return (
    <div className="hall">
      <div className="hall__screen">
        <span>{t('booking.screen')}</span>
      </div>
      <div className="hall__seats">
        {Array.from({ length: rows }, (_, r) => {
          const row = r + 1;
          return (
            <div key={row} className={`hall__row ${row === rows ? 'hall__row--vip' : ''}`}>
              <span className="hall__num">{row}</span>
              {Array.from({ length: seatsPerRow }, (_, s) => {
                const seat = seatLabel(row, s + 1);
                const st = statusOf(seat);
                return (
                  <motion.button
                    key={seat}
                    className={`seat seat--${st} ${s + 1 === aisleAfter ? 'seat--aisle' : ''}`}
                    disabled={st === 'sold' || st === 'held'}
                    onClick={() => onToggle(seat, st)}
                    whileHover={st === 'free' || st === 'mine' ? { scale: 1.15 } : undefined}
                    whileTap={{ scale: 0.9 }}
                    title={t('booking.seat', { row, seat: s + 1 })}
                    aria-label={t('booking.seat', { row, seat: s + 1 })}
                    aria-pressed={st === 'mine'}
                  >
                    {st === 'mine' ? s + 1 : ''}
                  </motion.button>
                );
              })}
              <span className="hall__num">{row}</span>
            </div>
          );
        })}
      </div>
      <div className="hall__legend">
        <span><i className="seat seat--free" /> {t('booking.free')}</span>
        <span><i className="seat seat--sold" /> {t('booking.taken')}</span>
        <span><i className="seat seat--mine" /> {t('booking.selected')}</span>
        <span><i className="seat seat--free seat--vip-demo" /> {t('booking.vip')}</span>
      </div>
    </div>
  );
}
