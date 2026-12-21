import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { BadgePercent, CalendarClock, LayoutDashboard, Popcorn, Receipt, Users } from 'lucide-react';
import { useAppDispatch } from '../../app/hooks';
import { api } from '../../app/api';
import { supabase } from '../../services/supabase';
import { money } from '../../utils/format';

// Новые заказы прилетают админу сразу (Supabase Realtime): уведомление + обновление таблиц и графиков
function useOrderNotifications() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  useEffect(() => {
    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as { id: string; total: number; customer?: { name?: string } };
        toast.success(t('admin.newOrder', { id: o.id, name: o.customer?.name ?? '', total: money(o.total, t) }), { icon: '🔔', duration: 6000 });
        dispatch(api.util.invalidateTags(['Order', 'Session']));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, () => {
        dispatch(api.util.invalidateTags(['Order', 'Session']));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [dispatch, t]);
}

export function AdminLayout() {
  const { t } = useTranslation();
  useOrderNotifications();
  const links = [
    { to: '/admin', icon: <LayoutDashboard size={18} />, label: t('admin.dashboard'), end: true },
    { to: '/admin/sessions', icon: <CalendarClock size={18} />, label: t('admin.sessions') },
    { to: '/admin/products', icon: <Popcorn size={18} />, label: t('admin.products') },
    { to: '/admin/orders', icon: <Receipt size={18} />, label: t('admin.orders') },
    { to: '/admin/promos', icon: <BadgePercent size={18} />, label: t('promo.admin') },
    { to: '/admin/users', icon: <Users size={18} />, label: t('admin.users') },
  ];

  return (
    <div className="container page admin">
      <aside className="admin__side card">
        <h3>{t('admin.title')}</h3>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.icon} <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="admin__main">
        <Outlet />
      </section>
    </div>
  );
}
