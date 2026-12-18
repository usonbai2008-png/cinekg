import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, LogOut, User as UserIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logoutThunk } from '../../features/auth/authSlice';

export function UserMenu() {
  const { t } = useTranslation();
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!user) {
    return (
      <Link to="/login" className="btn btn--primary btn--sm hide-mobile">
        {t('nav.login')}
      </Link>
    );
  }

  return (
    <div className="user-menu hide-mobile" ref={ref}>
      <button className="avatar" onClick={() => setOpen((o) => !o)} aria-label="user menu">
        {user.name[0]?.toUpperCase()}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="dropdown" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} onClick={() => setOpen(false)}>
            <div className="dropdown__head">
              <b>{user.name}</b>
              <span className="muted">{user.email}</span>
            </div>
            <Link to="/profile">
              <UserIcon size={16} /> {t('nav.profile')}
            </Link>
            {user.role === 'admin' && (
              <Link to="/admin">
                <LayoutDashboard size={16} /> {t('nav.admin')}
              </Link>
            )}
            <button
              onClick={() => {
                dispatch(logoutThunk());
                navigate('/');
              }}
            >
              <LogOut size={16} /> {t('nav.logout')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
