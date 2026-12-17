import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toggleTheme } from '../../features/ui/uiSlice';

// Переключатель темы день / ночь
export function ThemeToggle() {
  const theme = useAppSelector((s) => s.ui.theme);
  const dispatch = useAppDispatch();
  return (
    <button className="icon-btn theme-toggle" onClick={() => dispatch(toggleTheme())} aria-label="theme">
      <motion.span key={theme} initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260 }}>
        {theme === 'dark' ? <Moon size={19} /> : <Sun size={19} />}
      </motion.span>
    </button>
  );
}
