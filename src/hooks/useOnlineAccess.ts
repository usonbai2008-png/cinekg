import { useMyAccessQuery } from '../app/api';
import { useAppSelector } from '../app/hooks';

// Есть ли у пользователя оплаченный онлайн-доступ к фильму (и до какого времени)
export function useOnlineAccess(movieId?: number) {
  const user = useAppSelector((s) => s.auth.user);
  const { data, isLoading } = useMyAccessQuery(undefined, { skip: !user });
  const active = (data ?? []).filter((a) => new Date(a.expiresAt).getTime() > Date.now());
  const access = movieId === undefined ? undefined : active.find((a) => a.movieId === movieId);
  return { access, active, isLoading: !!user && isLoading };
}
