import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import auth, { restoreThunk, tokenChanged } from '../features/auth/authSlice';
import { supabase } from '../services/supabase';
import cart, { CART_KEY } from '../features/cart/cartSlice';
import favorites, { FAV_KEY } from '../features/favorites/favoritesSlice';
import ui, { THEME_KEY } from '../features/ui/uiSlice';
import chat from '../features/chat/chatSlice';

export const store = configureStore({
  reducer: { auth, cart, favorites, ui, chat, [api.reducerPath]: api.reducer },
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

// Сессия Supabase: восстанавливаем при старте и следим за изменениями (обновление JWT, выход)
store.dispatch(restoreThunk());
let lastUserId: string | undefined;
supabase.auth.onAuthStateChange((_event, session) => {
  store.dispatch(tokenChanged(session?.access_token ?? null));
  const id = session?.user.id;
  if (id !== lastUserId) {
    // сменился пользователь — сбрасываем кеш заказов/доступов прошлого аккаунта
    if (lastUserId !== undefined) store.dispatch(api.util.resetApiState());
    lastUserId = id;
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
