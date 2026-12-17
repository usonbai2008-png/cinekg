import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectCartCount } from '../../features/cart/cartSlice';

export function CartButton() {
  const count = useAppSelector(selectCartCount);
  return (
    <Link to="/cart" className="icon-btn badge-wrap" aria-label="cart">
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
