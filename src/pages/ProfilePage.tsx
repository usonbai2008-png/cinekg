import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Receipt } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { useMyOrdersQuery, useMyProgressQuery } from '../app/api';
import { useOnlineAccess } from '../hooks/useOnlineAccess';
import { ContinueCard } from '../components/online/ContinueCard';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/admin/StatusBadge';
import { ProfileSettings } from '../components/profile/ProfileSettings';
import { formatDate, formatDateTime, money } from '../utils/format';

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const user = useAppSelector((s) => s.auth.user)!;
  const { data: orders, isLoading } = useMyOrdersQuery();
  const { active } = useOnlineAccess();
  const { data: progress } = useMyProgressQuery();

  return (
    <div className="container page">
      <div className="profile-head card">
        <span className="avatar avatar--lg">{user.name[0]?.toUpperCase()}</span>
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{user.email}</p>
          <p className="muted">{t('profile.since', { date: formatDate(user.createdAt, i18n.language, { month: 'long', year: 'numeric' }) })}</p>
        </div>
        <span className="chip chip--accent">{user.role}</span>
      </div>

      {active.length > 0 && (
        <>
          <h2 className="section-title">{t('online.mine')}</h2>
          <div className="continue-grid">
            {active.map((a) => <ContinueCard key={a.movieId} access={a} progress={progress?.find((p) => p.movieId === a.movieId)} />)}
          </div>
        </>
      )}

      <h2 className="section-title">{t('profile.orders')}</h2>
      {isLoading ? (
        <Skeleton height={80} radius={16} />
      ) : !orders?.length ? (
        <EmptyState icon={<Receipt size={40} />} title={t('profile.noOrders')} action={<Link to="/movies" className="btn btn--primary">{t('cart.goMovies')}</Link>} />
      ) : (
        <div className="orders">
          {orders.map((o) => (
            <Link to={`/order/${o.id}`} key={o.id} className="order-row card">
              <b>#{o.id}</b>
              <span className="muted">{formatDateTime(o.createdAt, i18n.language)}</span>
              <span>{t('profile.tickets', { n: o.items.filter((i) => i.kind !== 'snack').length })}</span>
              <StatusBadge status={o.status} />
              <b>{money(o.total, t)}</b>
            </Link>
          ))}
        </div>
      )}

      <h2 className="section-title">{t('profile.settings')}</h2>
      <ProfileSettings />
    </div>
  );
}
