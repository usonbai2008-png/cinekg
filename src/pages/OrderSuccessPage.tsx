import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2 } from 'lucide-react';
import { useMyOrdersQuery } from '../app/api';
import type { Order } from '../types';
import { Loader } from '../components/ui/Loader';
import { dayLabel, money, seatText } from '../utils/format';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const stateOrder = (useLocation().state as { order?: Order } | null)?.order;
  const { data: orders, isLoading } = useMyOrdersQuery(undefined, { skip: !!stateOrder });
  const order = stateOrder ?? orders?.find((o) => o.id === id);

  if (isLoading) return <Loader />;
  if (!order) return <div className="container page"><p className="muted">404</p></div>;

  const tickets = order.items.filter((i) => i.kind === 'ticket');

  return (
    <div className="container page success">
      <motion.div className="success__icon" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200 }}>
        <CheckCircle2 size={64} />
      </motion.div>
      <h1 className="page-title">{t('checkout.successTitle')}</h1>
      <p className="muted">{t('checkout.successText')}</p>

      <motion.div className="ticket" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="ticket__main">
          <span className="chip chip--accent">{t('checkout.order', { id: order.id })}</span>
          {tickets.map((tk) => (
            <div key={tk.key} className="ticket__line">
              <b>{tk.movieTitle}</b>
              <span className="muted">
                {dayLabel(tk.date, i18n.language, t)}, {tk.time} · {t('movie.hall', { n: tk.hall })} · {seatText(tk.seat, t)}
              </span>
            </div>
          ))}
          {order.items.filter((i) => i.kind === 'snack').map((s) => (
            <div key={s.key} className="ticket__line"><span>🍿 {s.kind === 'snack' && s.name} × {s.qty}</span></div>
          ))}
          <div className="ticket__total">
            <span>{t('cart.total')}</span>
            <b>{money(order.total, t)}</b>
          </div>
        </div>
        <div className="ticket__qr">
          <QRCodeSVG value={JSON.stringify({ order: order.id, seats: tickets.map((x) => x.seat) })} size={150} bgColor="transparent" fgColor="currentColor" />
        </div>
      </motion.div>

      <div className="hero__actions center-row">
        <Link to="/" className="btn btn--ghost">{t('checkout.toHome')}</Link>
        <Link to="/profile" className="btn btn--primary">{t('checkout.myOrders')}</Link>
      </div>
    </div>
  );
}
