import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { useProductsQuery } from '../app/api';
import { CategoryTabs } from '../components/snacks/CategoryTabs';
import { ProductCard } from '../components/snacks/ProductCard';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorMessage } from '../components/ui/ErrorMessage';

export default function SnacksPage() {
  const { t } = useTranslation();
  const [cat, setCat] = useState('all');
  const { data, isLoading, isError, error, refetch } = useProductsQuery();
  const list = data?.filter((p) => cat === 'all' || p.category === cat) ?? [];

  return (
    <div className="container page">
      <h1 className="page-title">{t('snacks.title')}</h1>
      <p className="muted page-sub">{t('snacks.subtitle')}</p>
      <CategoryTabs value={cat} onChange={setCat} />

      {isError ? (
        <ErrorMessage error={error} onRetry={refetch} />
      ) : (
        <motion.div className="product-grid" layout>
          {isLoading
            ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height={320} radius={20} />)
            : (
              <AnimatePresence mode="popLayout">
                {list.map((p) => <ProductCard key={p.id} product={p} />)}
              </AnimatePresence>
            )}
        </motion.div>
      )}
    </div>
  );
}
