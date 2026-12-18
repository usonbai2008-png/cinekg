import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setMenu } from '../../features/ui/uiSlice';
import { logoutThunk } from '../../features/auth/authSlice';
import { NavLinks } from './NavLinks';
import { LangSwitcher } from './LangSwitcher';
import { Logo } from './Logo';

// Бургер-меню для мобильных
export function MobileMenu() {
  const { t } = useTranslation();
  const open = useAppSelector((s) => s.ui.menuOpen);
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const close = () => dispatch(setMenu(false));

  useEffect(() => {
    dispatch(setMenu(false));
  }, [pathname, dispatch]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="drawer-backdrop" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            className="drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <div className="drawer__head">
              <Logo />
              <button className="icon-btn" onClick={close} aria-label="close">
                <X size={22} />
              </button>
            </div>
            <NavLinks className="drawer__nav" onNavigate={close} />
            <div className="drawer__nav">
              <Link to="/cart">{t('nav.cart')}</Link>
              {user && <Link to="/profile">{t('nav.profile')}</Link>}
              {user?.role === 'admin' && <Link to="/admin">{t('nav.admin')}</Link>}
            </div>
            <LangSwitcher />
            <div className="drawer__foot">
              {user ? (
                <button className="btn btn--ghost btn--block" onClick={() => dispatch(logoutThunk())}>
                  {t('nav.logout')}
                </button>
              ) : (
                <>
                  <Link to="/login" className="btn btn--primary btn--block">{t('nav.login')}</Link>
                  <Link to="/register" className="btn btn--ghost btn--block">{t('nav.register')}</Link>
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
