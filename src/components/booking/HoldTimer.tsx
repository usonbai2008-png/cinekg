import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

// Обратный отсчёт до окончания брони
export function HoldTimer({ until, onExpire }: { until: number; onExpire: () => void }) {
  const [left, setLeft] = useState(() => until - Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      const l = until - Date.now();
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [until, onExpire]);

  const sec = Math.max(0, Math.floor(left / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return (
    <span className={`timer ${sec < 60 ? 'timer--warn' : ''}`}>
      <Timer size={16} /> {mm}:{ss}
    </span>
  );
}
