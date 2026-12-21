import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import * as backend from '../../services/backend';
import type { User } from '../../types';

// token — JWT от Supabase Auth (access_token). Supabase сам хранит сессию и обновляет токен,
// а в Redux мы держим текущего пользователя с ролью из таблицы profiles.
interface AuthState {
  token: string | null;
  user: User | null;
  status: 'init' | 'idle' | 'loading';
  error: string | null;
}

const initialState: AuthState = { token: null, user: null, status: 'init', error: null };

const reject = (e: unknown) => (e as Error).message;

// Восстановление сессии при загрузке страницы
export const restoreThunk = createAsyncThunk('auth/restore', () => backend.restoreSession());

export const loginThunk = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      return await backend.login(email, password);
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const registerThunk = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }: { name: string; email: string; password: string }, { rejectWithValue }) => {
    try {
      return await backend.register(name, email, password);
    } catch (e) {
      return rejectWithValue(reject(e));
    }
  },
);

export const logoutThunk = createAsyncThunk('auth/logout', () => backend.logout());

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // вызывается из supabase.auth.onAuthStateChange (обновление токена / выход в другой вкладке)
    tokenChanged(state, { payload }: PayloadAction<string | null>) {
      state.token = payload;
      if (!payload) state.user = null;
    },
    clearError(state) {
      state.error = null;
    },
    // имя изменили в профиле
    userUpdated(state, { payload }: PayloadAction<User>) {
      state.user = payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreThunk.fulfilled, (s, a) => {
      s.status = 'idle';
      s.token = a.payload?.token ?? null;
      s.user = a.payload?.user ?? null;
    });
    b.addCase(restoreThunk.rejected, (s) => {
      s.status = 'idle';
    });
    b.addCase(logoutThunk.pending, (s) => {
      s.token = null;
      s.user = null;
    });
    for (const thunk of [loginThunk, registerThunk]) {
      b.addCase(thunk.pending, (s) => {
        s.status = 'loading';
        s.error = null;
      });
      b.addCase(thunk.fulfilled, (s, a) => {
        s.status = 'idle';
        s.token = a.payload.token;
        s.user = a.payload.user;
      });
      b.addCase(thunk.rejected, (s, a) => {
        s.status = 'idle';
        s.error = (a.payload as string) ?? 'unknown';
      });
    }
  },
});

export const { tokenChanged, clearError, userUpdated } = authSlice.actions;
export default authSlice.reducer;
