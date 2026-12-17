// Realtime-подписка на места сеанса.
// Событие `storage` срабатывает, когда другая вкладка меняет localStorage —
// откройте сайт в двух вкладках и увидите, как места блокируются вживую.
// При переходе на Firebase здесь будет onSnapshot(), а на Socket.io — socket.on('seats').
import { useCallback, useEffect, useState } from 'react';
import { getSeatLocks } from '../services/backend';
import { isDbKey } from '../services/db';
import type { SeatLock } from '../types';

export function useSeatLocks(sessionId: string) {
  const [locks, setLocks] = useState<Record<string, SeatLock>>(() => getSeatLocks(sessionId));
  const refresh = useCallback(() => setLocks(getSeatLocks(sessionId)), [sessionId]);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => isDbKey(e.key, 'seats') && refresh();
    window.addEventListener('storage', onStorage);
    const timer = setInterval(refresh, 15000); // снимаем истёкшие брони
    return () => {
      window.removeEventListener('storage', onStorage);
      clearInterval(timer);
    };
  }, [refresh]);

  return { locks, refresh };
}
