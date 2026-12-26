import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectCartCount } from '../../features/cart/cartSlice';

// «Корзина» словом — в меню рядом с логотипом
export function CartNavLink() {
  const { t } = useTranslation();
  const count = useAppSelector(selectCartCount);
  return (
    <NavLink to="/cart">
      {t('nav.cart')}
      {count > 0 && <span className="nav__count">{count}</span>}
    </NavLink>
  );
}

// Иконка корзины — на телефоне, где меню спрятано в бургер
export function CartButton() {
  const count = useAppSelector(selectCartCount);
  return (
    <Link to="/cart" className="icon-btn badge-wrap only-phone" aria-label="cart">
      <ShoppingBag size={19} />
      <AnimatePresence>
        {count > 0 && (
          <motion.span key={count} className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
