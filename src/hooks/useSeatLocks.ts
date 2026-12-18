// Realtime-подписка на места сеанса через Supabase Realtime (postgres_changes).
// Откройте сеанс в двух браузерах под разными аккаунтами — места блокируются вживую.
import { useCallback, useEffect, useState } from 'react';
import { getSeatLocks, subscribeSeats } from '../services/backend';
import type { SeatLock } from '../types';

export function useSeatLocks(sessionId: string) {
  const [locks, setLocks] = useState<Record<string, SeatLock>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setLocks(await getSeatLocks(sessionId));
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    setLoading(true);
    refresh();
    const unsubscribe = subscribeSeats(sessionId, refresh);
    const timer = setInterval(refresh, 30000); // снимаем истёкшие брони
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [sessionId, refresh]);

  return { locks, loading, refresh };
}
