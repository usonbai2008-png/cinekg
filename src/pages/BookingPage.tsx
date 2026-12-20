import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ArrowLeft, Radio } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useMovieQuery, useSessionQuery } from '../app/api';
import { addTicket } from '../features/cart/cartSlice';
import { holdSeat, releaseSeat } from '../services/backend';
import { seatPrice } from '../services/sessions';
import { useSeatLocks } from '../hooks/useSeatLocks';
import { SeatMap } from '../components/booking/SeatMap';
import { BookingSummary } from '../components/booking/BookingSummary';
import { Loader } from '../components/ui/Loader';
import { dayLabel, errText, seatParts } from '../utils/format';
import type { SeatStatus } from '../types';

export default function BookingPage() {
  const { sessionId = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const cartKeys = useAppSelector((s) => s.cart.items.map((i) => i.key));
  const { data: session, isLoading: sessionLoading } = useSessionQuery(sessionId);
  const { data: movie } = useMovieQuery({ id: session?.movieId ?? 0, lang: i18n.language }, { skip: !session });
  const { locks, loading, refresh } = useSeatLocks(sessionId);
  const [busy, setBusy] = useState<string | null>(null);

  const priceOf = useCallback((seat: string) => (session ? seatPrice(session.price, seatParts(seat).row, session.rows) : 0), [session]);

  // мои выбранные места = удерживаемые мной и ещё не в корзине
  const mine = Object.entries(locks)
    .filter(([seat, l]) => l.status === 'held' && l.userId === user?.id && !cartKeys.includes(`${sessionId}:${seat}`))
    .map(([seat, l]) => ({ seat, price: priceOf(seat), until: l.until }))
    .sort((a, b) => a.seat.localeCompare(b.seat, undefined, { numeric: true }));
  const holdUntil = mine.length ? Math.min(...mine.map((m) => m.until)) : null;

  if (sessionLoading) return <Loader />;
  // сеанс удалён или уже начался
  if (!session || new Date(session.startsAt).getTime() <= Date.now()) return <Navigate to="/movies" replace />;
  if (!movie || loading) return <Loader />;

  const toggle = async (seat: string, status: SeatStatus) => {
    if (busy) return;
    setBusy(seat);
    try {
      if (status === 'mine') await releaseSeat(sessionId, seat);
      else await holdSeat(sessionId, seat);
    } catch (e) {
      toast.error(errText(e, t));
    } finally {
      await refresh();
      setBusy(null);
    }
  };

  const addToCart = () => {
    mine.forEach(({ seat, price }) =>
      dispatch(addTicket({ sessionId, movieId: movie.id, movieTitle: movie.title, poster: movie.poster, seat, price, date: session.date, time: session.time, hall: session.hall })),
    );
    toast.success(t('booking.added'));
    navigate('/cart');
  };

  return (
    <div className="container page">
      <Link to={`/movies/${movie.id}`} className="link-back">
        <ArrowLeft size={18} /> {t('common.back')}
      </Link>
      <div className="booking-head">
        <img src={movie.poster} alt="" />
        <div>
          <h1 className="page-title">{movie.title}</h1>
          <p className="muted">
            {dayLabel(session.date, i18n.language, t)}, {session.time} · {t('movie.hall', { n: session.hall })}
          </p>
          <span className="live"><Radio size={14} /> {t('booking.live')}</span>
        </div>
      </div>

      <div className="booking-layout">
        <div className="card hall-card">
          <SeatMap rows={session.rows} seatsPerRow={session.seatsPerRow} locks={locks} userId={user!.id} onToggle={toggle} />
        </div>
        <BookingSummary seats={mine} holdUntil={holdUntil} onExpire={refresh} onAdd={addToCart} />
      </div>
    </div>
  );
}
