import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, LayoutDashboard, Popcorn, Receipt, Users } from 'lucide-react';

export function AdminLayout() {
  const { t } = useTranslation();
  const links = [
    { to: '/admin', icon: <LayoutDashboard size={18} />, label: t('admin.dashboard'), end: true },
    { to: '/admin/sessions', icon: <CalendarClock size={18} />, label: t('admin.sessions') },
    { to: '/admin/products', icon: <Popcorn size={18} />, label: t('admin.products') },
    { to: '/admin/orders', icon: <Receipt size={18} />, label: t('admin.orders') },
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
