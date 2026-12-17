import { createSlice } from '@reduxjs/toolkit';

export type Theme = 'dark' | 'light';
export const THEME_KEY = 'cinekg:theme';

const initialTheme: Theme =
  (localStorage.getItem(THEME_KEY) as Theme | null) ??
  (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: initialTheme, menuOpen: false },
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
    },
    setMenu(state, { payload }: { payload: boolean }) {
      state.menuOpen = payload;
    },
  },
});

export const { toggleTheme, setMenu } = uiSlice.actions;
export default uiSlice.reducer;
