import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAllOrdersQuery, useSetOrderStatusMutation } from '../../app/api';
import type { OrderStatus } from '../../types';
import { Skeleton } from '../../components/ui/Skeleton';
import { Pagination } from '../../components/ui/Pagination';
import { formatDateTime, money } from '../../utils/format';

const STATUSES: OrderStatus[] = ['new', 'paid', 'done', 'cancelled'];
const PER_PAGE = 10;

export default function OrdersPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = useAllOrdersQuery();
  const [setStatus] = useSetOrderStatusMutation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const list = (data ?? []).filter(
    (o) =>
      (filter === 'all' || o.status === filter) &&
      (o.id.toLowerCase().includes(search.toLowerCase()) || o.customer.name.toLowerCase().includes(search.toLowerCase())),
  );
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="stack">
      <h1 className="page-title">{t('admin.orders')}</h1>
      <div className="row-gap">
        <input className="input" placeholder={t('admin.search')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="select" value={filter} onChange={(e) => { setFilter(e.target.value as OrderStatus | 'all'); setPage(1); }}>
          <option value="all">{t('common.all')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </select>
      </div>

      {isLoading ? (
        <Skeleton height={300} radius={16} />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('admin.customer')}</th>
                <th>{t('admin.date')}</th>
                <th>{t('admin.total')}</th>
                <th>{t('admin.status')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.id.slice(0, 8)}</b></td>
                  <td>{o.customer.name}<div className="muted small">{o.customer.phone}</div></td>
                  <td>{formatDateTime(o.createdAt, i18n.language)}</td>
                  <td>{money(o.total, t)}</td>
                  <td>
                    <select className={`select select--sm status--${o.status}`} value={o.status} onChange={(e) => setStatus({ id: o.id, status: e.target.value as OrderStatus })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={pages} onChange={setPage} />
    </div>
  );
}
