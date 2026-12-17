import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Banknote, Receipt, TrendingUp, Users } from 'lucide-react';
import { useAllOrdersQuery, useUsersQuery } from '../../app/api';
import { StatCard } from '../../components/admin/StatCard';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, money } from '../../utils/format';
import type { OrderStatus } from '../../types';

const COLORS = ['#ff3d5a', '#ffb547', '#3dd6a5', '#7c8cff'];

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { data: orders, isLoading } = useAllOrdersQuery();
  const { data: users } = useUsersQuery();

  const stats = useMemo(() => {
    const list = (orders ?? []).filter((o) => o.status !== 'cancelled');
    const revenue = list.reduce((s, o) => s + o.total, 0);
    // выручка по дням за 14 дней
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 86400000);
      const key = d.toISOString().slice(0, 10);
      return { key, label: formatDate(key, i18n.language, { day: 'numeric', month: 'short' }), revenue: 0 };
    });
    list.forEach((o) => {
      const day = days.find((d) => d.key === o.createdAt.slice(0, 10));
      if (day) day.revenue += o.total;
    });
    const payments = [
      { name: t('checkout.card'), value: list.filter((o) => o.payment === 'card').length },
      { name: t('checkout.cash'), value: list.filter((o) => o.payment === 'cash').length },
    ];
    const statuses = (['new', 'paid', 'done', 'cancelled'] as OrderStatus[]).map((s) => ({
      name: t(`status.${s}`),
      value: (orders ?? []).filter((o) => o.status === s).length,
    }));
    return { revenue, count: list.length, avg: list.length ? Math.round(revenue / list.length) : 0, days, payments, statuses };
  }, [orders, i18n.language, t]);

  if (isLoading) return <Skeleton height={400} radius={20} />;

  return (
    <div className="stack">
      <h1 className="page-title">{t('admin.dashboard')}</h1>
      <motion.div className="stats" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
        <StatCard icon={<Banknote />} label={t('admin.revenue')} value={money(stats.revenue, t)} />
        <StatCard icon={<Receipt />} label={t('admin.ordersCount')} value={String(stats.count)} tone="amber" />
        <StatCard icon={<TrendingUp />} label={t('admin.avgCheck')} value={money(stats.avg, t)} tone="green" />
        <StatCard icon={<Users />} label={t('admin.usersCount')} value={String(users?.length ?? 0)} tone="blue" />
      </motion.div>

      <div className="card chart-card">
        <h3>{t('admin.revenueChart')}</h3>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={stats.days}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff3d5a" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#ff3d5a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} />
            <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }} formatter={(v) => money(Number(v), t)} />
            <Area type="monotone" dataKey="revenue" stroke="#ff3d5a" strokeWidth={2.5} fill="url(#rev)" name={t('admin.revenue')} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-grid">
        <div className="card chart-card">
          <h3>{t('admin.paymentChart')}</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={stats.payments} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={4}>
                {stats.payments.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="legend">
            {stats.payments.map((p, i) => <span key={p.name}><i style={{ background: COLORS[i] }} /> {p.name}: {p.value}</span>)}
          </div>
        </div>
        <div className="card chart-card">
          <h3>{t('admin.statusChart')}</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.statuses}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted)" fontSize={12} tickLine={false} />
              <YAxis stroke="var(--muted)" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--hover)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {stats.statuses.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
