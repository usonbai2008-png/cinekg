import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import auth from '../features/auth/authSlice';
import cart, { CART_KEY } from '../features/cart/cartSlice';
import favorites, { FAV_KEY } from '../features/favorites/favoritesSlice';
import ui, { THEME_KEY } from '../features/ui/uiSlice';

export const store = configureStore({
  reducer: { auth, cart, favorites, ui, [api.reducerPath]: api.reducer },
  middleware: (gDM) => gDM().concat(api.middleware),
});

// Сохраняем нужные части стейта между перезагрузками
let prev = store.getState();
store.subscribe(() => {
  const s = store.getState();
  if (s.cart !== prev.cart) localStorage.setItem(CART_KEY, JSON.stringify(s.cart.items));
  if (s.favorites !== prev.favorites) localStorage.setItem(FAV_KEY, JSON.stringify(s.favorites.items));
  if (s.ui.theme !== prev.ui.theme) localStorage.setItem(THEME_KEY, s.ui.theme);
  prev = s;
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
