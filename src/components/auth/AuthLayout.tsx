import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Logo } from '../layout/Logo';

export function AuthLayout({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth__glow" />
      <motion.div className="auth__card card" initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', damping: 22 }}>
        <Logo />
        <h1>{title}</h1>
        <p className="muted">{text}</p>
        {children}
      </motion.div>
    </div>
  );
}
