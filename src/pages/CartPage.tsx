import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { selectCartItems } from '../features/cart/cartSlice';
import { CartItemRow } from '../components/cart/CartItemRow';
import { CartSummary } from '../components/cart/CartSummary';
import { EmptyState } from '../components/ui/EmptyState';

export default function CartPage() {
  const { t } = useTranslation();
  const items = useAppSelector(selectCartItems);

  if (!items.length) {
    return (
      <div className="container page">
        <EmptyState
          icon={<ShoppingBag size={40} />}
          title={t('cart.empty')}
          text={t('cart.emptyText')}
          action={<Link to="/movies" className="btn btn--primary">{t('cart.goMovies')}</Link>}
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">{t('cart.title')}</h1>
      <div className="cart-layout">
        <ul className="cart-list">
          <AnimatePresence initial={false}>
            {items.map((i) => <CartItemRow key={i.key} item={i} />)}
          </AnimatePresence>
        </ul>
        <CartSummary>
          <Link to="/checkout" className="btn btn--primary btn--block btn--lg">
            {t('cart.checkout')} <ArrowRight size={18} />
          </Link>
        </CartSummary>
      </div>
    </div>
  );
}
