import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppDispatch } from '../../app/hooks';
import { addSnack } from '../../features/cart/cartSlice';
import type { Product } from '../../types';
import { money } from '../../utils/format';

export function ProductCard({ product }: { product: Product }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();

  const add = () => {
    dispatch(addSnack(product));
    toast.success(t('snacks.added'), { id: 'snack' });
  };

  return (
    <motion.div className="product card" layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} whileHover={{ y: -4 }}>
      <div className="product__img">
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="chip chip--glass">{t(`snacks.${product.category}`)}</span>
      </div>
      <div className="product__body">
        <h3>{product.name}</h3>
        <p className="muted">{product.description}</p>
        <div className="product__foot">
          <b className="price">{money(product.price, t)}</b>
          <motion.button whileTap={{ scale: 0.9 }} className="btn btn--primary btn--sm" onClick={add}>
            <Plus size={16} /> {t('snacks.add')}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
