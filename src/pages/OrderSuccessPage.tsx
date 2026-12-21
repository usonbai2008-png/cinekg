import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, MonitorPlay, Undo2, XCircle } from 'lucide-react';
import { useMyOrdersQuery, useRefundOrderMutation } from '../app/api';
import type { Order } from '../types';
import { toIso } from '../services/sessions';
import { Loader } from '../components/ui/Loader';
import { StatusBadge } from '../components/admin/StatusBadge';
import { dayLabel, errText, money, seatText } from '../utils/format';

const REFUND_BEFORE_MIN = 30;

// Можно ли вернуть заказ (окончательно решает сервер в refund_order)
function canRefund(order: Order) {
  if (order.status !== 'new' && order.status !== 'paid') return false;
  const limit = Date.now() + REFUND_BEFORE_MIN * 60_000;
  return order.items.every((i) => i.kind !== 'ticket' || new Date(toIso(i.date, i.time)).getTime() > limit);
}

export default function OrderSuccessPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const stateOrder = (useLocation().state as { order?: Order } | null)?.order;
  const { data: orders, isLoading } = useMyOrdersQuery();
  const [refund, { isLoading: refunding }] = useRefundOrderMutation();
  // свежие данные из базы важнее копии, переданной со страницы оплаты (после возврата статус меняется)
  const order = orders?.find((o) => o.id === id) ?? stateOrder;

  if (isLoading && !order) return <Loader />;
  if (!order) return <div className="container page"><p className="muted">404</p></div>;

  const tickets = order.items.filter((i) => i.kind === 'ticket');
  const online = order.items.filter((i) => i.kind === 'online');
  const cancelled = order.status === 'cancelled';

  const doRefund = async () => {
    if (!confirm(t('refund.confirm', { total: money(order.total, t) }))) return;
    const res = await refund(order.id);
    if ('error' in res) toast.error(errText(res.error, t));
    else toast.success(t('refund.done'));
  };

  return (
    <div className={`container page success ${cancelled ? 'success--cancelled' : ''}`}>
      <motion.div className="success__icon" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200 }}>
        {cancelled ? <XCircle size={64} /> : <CheckCircle2 size={64} />}
      </motion.div>
      <h1 className="page-title">{cancelled ? t('refund.title') : t('checkout.successTitle')}</h1>
      <p className="muted">{cancelled ? t('refund.text') : tickets.length ? t('checkout.successText') : t('online.successText')}</p>

      <motion.div className="ticket" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="ticket__main">
          <div className="row-gap">
            <span className="chip chip--accent">{t('checkout.order', { id: order.id })}</span>
            <StatusBadge status={order.status} />
          </div>
          {tickets.map((tk) => (
            <div key={tk.key} className="ticket__line">
              <b>{tk.movieTitle}</b>
              <span className="muted">
                {dayLabel(tk.date, i18n.language, t)}, {tk.time} · {t('movie.hall', { n: tk.hall })} · {seatText(tk.seat, t)}
              </span>
            </div>
          ))}
          {online.map((o) => (
            <div key={o.key} className="ticket__line ticket__line--online">
              <b><MonitorPlay size={16} /> {o.movieTitle}</b>
              {!cancelled && <Link to={`/watch/${o.movieId}`} className="btn btn--primary btn--sm">{t('online.watchNow')}</Link>}
            </div>
          ))}
          {order.items.filter((i) => i.kind === 'snack').map((s) => (
            <div key={s.key} className="ticket__line"><span>🍿 {s.kind === 'snack' && s.name} × {s.qty}</span></div>
          ))}
          {order.discount > 0 && (
            <div className="ticket__total ticket__total--discount">
              <span>{t('promo.discount')} ({order.promo})</span>
              <b>−{money(order.discount, t)}</b>
            </div>
          )}
          <div className="ticket__total">
            <span>{t('cart.total')}</span>
            <b>{money(order.total, t)}</b>
          </div>
        </div>
        {tickets.length > 0 && !cancelled && <div className="ticket__qr">
          <QRCodeSVG value={JSON.stringify({ order: order.id, seats: tickets.map((x) => x.seat) })} size={150} bgColor="transparent" fgColor="currentColor" />
        </div>}
      </motion.div>

      <div className="hero__actions center-row">
        <Link to="/" className="btn btn--ghost">{t('checkout.toHome')}</Link>
        <Link to="/profile" className="btn btn--primary">{t('checkout.myOrders')}</Link>
        {canRefund(order) && (
          <button className="btn btn--ghost btn--danger-text" onClick={doRefund} disabled={refunding}>
            <Undo2 size={18} /> {refunding ? t('common.loading') : t('refund.button')}
          </button>
        )}
      </div>
      {canRefund(order) && tickets.length > 0 && <p className="muted small center">{t('refund.hint')}</p>}
    </div>
  );
}
