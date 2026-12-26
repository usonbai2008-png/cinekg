import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export const NAV = [
  { to: '/', key: 'nav.home' },
  { to: '/movies', key: 'nav.movies' },
  { to: '/online', key: 'nav.online' },
  { to: '/snacks', key: 'nav.snacks' },
  { to: '/favorites', key: 'nav.favorites' },
];

export function NavLinks({ className = 'nav', onNavigate, children }: { className?: string; onNavigate?: () => void; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <nav className={className}>
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={onNavigate}>
          {t(n.key)}
        </NavLink>
      ))}
      {children}
    </nav>
  );
}
