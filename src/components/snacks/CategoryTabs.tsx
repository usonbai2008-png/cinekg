import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { Product } from '../../types';

export const CATEGORIES: Product['category'][] = ['popcorn', 'drinks', 'combo', 'sweets'];

export function CategoryTabs({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  const tabs = [{ id: 'all', label: t('common.all') }, ...CATEGORIES.map((c) => ({ id: c, label: t(`snacks.${c}`) }))];
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button key={tab.id} role="tab" aria-selected={value === tab.id} className={`tab ${value === tab.id ? 'tab--active' : ''}`} onClick={() => onChange(tab.id)}>
          {value === tab.id && <motion.span layoutId="tab-pill" className="tab__pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="tab__label">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
