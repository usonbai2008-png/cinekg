import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as backend from '../../services/backend';
import type { User } from '../../types';

const TOKEN_KEY = 'cinekg:token';
const savedToken = localStorage.getItem(TOKEN_KEY);
const savedUser = backend.me(savedToken); // токен проверяется (подпись + срок действия)

interface AuthState {
  token: string | null;
  user: User | null;
  status: 'idle' | 'loading';
  error: string | null;
}

const initialState: AuthState = {
  token: savedUser ? savedToken : null,
  user: savedUser,
  status: 'idle',
  error: null,
};

export const loginThunk = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      return await backend.login(email, password);
    } catch (e) {
      return rejectWithValue((e as Error).message);
    }
  },
);

export const registerThunk = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }: { name: string; email: string; password: string }, { rejectWithValue }) => {
    try {
      return await backend.register(name, email, password);
    } catch (e) {
      return rejectWithValue((e as Error).message);
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      localStorage.removeItem(TOKEN_KEY);
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (b) => {
    for (const thunk of [loginThunk, registerThunk]) {
      b.addCase(thunk.pending, (s) => {
        s.status = 'loading';
        s.error = null;
      });
      b.addCase(thunk.fulfilled, (s, a) => {
        s.status = 'idle';
        s.token = a.payload.token;
        s.user = a.payload.user;
        localStorage.setItem(TOKEN_KEY, a.payload.token);
      });
      b.addCase(thunk.rejected, (s, a) => {
        s.status = 'idle';
        s.error = (a.payload as string) ?? 'unknown';
      });
    }
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
