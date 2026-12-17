import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export function StatCard({ icon, label, value, tone = 'accent' }: { icon: ReactNode; label: string; value: string; tone?: string }) {
  return (
    <motion.div className={`stat card stat--${tone}`} variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
      <span className="stat__icon">{icon}</span>
      <div>
        <span className="muted">{label}</span>
        <b>{value}</b>
      </div>
    </motion.div>
  );
}
