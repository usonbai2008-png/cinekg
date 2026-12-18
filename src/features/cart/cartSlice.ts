import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, OnlineItem, Product, TicketItem } from '../../types';
import type { RootState } from '../../app/store';

const KEY = 'cinekg:cart';
const load = (): CartItem[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: load() },
  reducers: {
    addTicket(state, { payload }: PayloadAction<Omit<TicketItem, 'kind' | 'key' | 'qty'>>) {
      const key = `${payload.sessionId}:${payload.seat}`;
      if (!state.items.some((i) => i.key === key)) state.items.push({ ...payload, kind: 'ticket', key, qty: 1 });
    },
    addSnack(state, { payload }: PayloadAction<Product>) {
      const ex = state.items.find((i) => i.kind === 'snack' && i.key === payload.id);
      if (ex) ex.qty += 1;
      else state.items.push({ kind: 'snack', key: payload.id, productId: payload.id, name: payload.name, image: payload.image, price: payload.price, qty: 1 });
    },
    addOnline(state, { payload }: PayloadAction<Omit<OnlineItem, 'kind' | 'key' | 'qty'>>) {
      const key = `online:${payload.movieId}`;
      if (!state.items.some((i) => i.key === key)) state.items.push({ ...payload, kind: 'online', key, qty: 1 });
    },
    changeQty(state, { payload }: PayloadAction<{ key: string; delta: number }>) {
      const it = state.items.find((i) => i.key === payload.key);
      if (it && it.kind === 'snack') {
        it.qty = Math.max(1, it.qty + payload.delta);
      }
    },
    removeItem(state, { payload }: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.key !== payload);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const { addTicket, addSnack, addOnline, changeQty, removeItem, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
export const CART_KEY = KEY;

export const selectCartItems = (s: RootState) => s.cart.items;
export const selectCartCount = createSelector(selectCartItems, (items) => items.reduce((n, i) => n + i.qty, 0));
export const selectCartTotal = createSelector(selectCartItems, (items) => items.reduce((n, i) => n + i.qty * i.price, 0));
