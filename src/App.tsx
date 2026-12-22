import { lazy, useEffect } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAppSelector } from './app/hooks';
import { Layout } from './components/layout/Layout';
import { PrivateRoute } from './routes/PrivateRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import HomePage from './pages/HomePage';

// Ленивая загрузка страниц — меньше бандл на старте
const MoviesPage = lazy(() => import('./pages/MoviesPage'));
const MovieDetailsPage = lazy(() => import('./pages/MovieDetailsPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const SnacksPage = lazy(() => import('./pages/SnacksPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('./pages/OrderSuccessPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const OnlinePage = lazy(() => import('./pages/OnlinePage'));
const WatchPage = lazy(() => import('./pages/WatchPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const ProductsPage = lazy(() => import('./pages/admin/ProductsPage'));
const SessionsPage = lazy(() => import('./pages/admin/SessionsPage'));
const PromosPage = lazy(() => import('./pages/admin/PromosPage'));
const OrdersPage = lazy(() => import('./pages/admin/OrdersPage'));
const UsersPage = lazy(() => import('./pages/admin/UsersPage'));

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/movies', element: <MoviesPage /> },
      { path: '/movies/:id', element: <MovieDetailsPage /> },
      { path: '/online', element: <OnlinePage /> },
      { path: '/snacks', element: <SnacksPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/favorites', element: <FavoritesPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      {
        element: <PrivateRoute />,
        children: [
          { path: '/booking/:sessionId', element: <BookingPage /> },
          { path: '/checkout', element: <CheckoutPage /> },
          { path: '/order/:id', element: <OrderSuccessPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '/watch/:id', element: <WatchPage /> },
        ],
      },
      {
        element: <PrivateRoute role="admin" />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'sessions', element: <SessionsPage /> },
              { path: 'promos', element: <PromosPage /> },
              { path: 'products', element: <ProductsPage /> },
              { path: 'orders', element: <OrdersPage /> },
              { path: 'users', element: <UsersPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  const theme = useAppSelector((s) => s.ui.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <>
      <RouterProvider router={router} />
      <Toaster
        position="bottom-right"
        toastOptions={{ style: { background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 14 } }}
      />
    </>
  );
}
