import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { Loader } from '../components/ui/Loader';
import type { Role } from '../types';

// Защищённый маршрут: пускает только авторизованных (и с нужной ролью, если указана)
export function PrivateRoute({ role }: { role?: Role }) {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();

  if (status === 'init') return <Loader />; // ждём восстановления сессии, чтобы не выкинуть на /login при F5
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
