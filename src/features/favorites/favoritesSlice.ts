import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Movie } from '../../types';

export const FAV_KEY = 'cinekg:favorites';
const load = (): Movie[] => {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]');
  } catch {
    return [];
  }
};

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: { items: load() },
  reducers: {
    toggleFavorite(state, { payload }: PayloadAction<Movie>) {
      const i = state.items.findIndex((m) => m.id === payload.id);
      if (i >= 0) state.items.splice(i, 1);
      else state.items.unshift(payload);
    },
  },
});

export const { toggleFavorite } = favoritesSlice.actions;
export default favoritesSlice.reducer;
