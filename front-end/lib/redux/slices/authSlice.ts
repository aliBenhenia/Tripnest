import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { AppDispatch } from '../store';

export type User = {
  _id: string;
  username: string;
  email: string;
  avatar?: string | null;
  bio?: string;
  createdAt: string;
};

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
}

const TOKEN_KEY = 'TOKEN_KEY';
const USER_KEY = 'USER_KEY';
const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

const initialState: AuthState = { user: null, accessToken: null, isLoading: false, error: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession: (state, action: PayloadAction<{ user: User; accessToken: string }>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.error = null;
    },
    setAuthError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearAuth: () => initialState,
  },
});

export const { setSession, setAuthError, clearAuth } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const initializeAuth = () => (dispatch: AppDispatch) => {
  try {
    const accessToken = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    if (accessToken && user) dispatch(setSession({ user: JSON.parse(user), accessToken }));
  } catch {
    localStorage.removeItem(USER_KEY);
  }
};

const enter = (path: string, body: object) => async (dispatch: AppDispatch) => {
  dispatch(setAuthError(null));
  try {
    const { data } = await axios.post(`${API_URL}/api/auth/${path}`, body);
    const { user, accessToken } = data.data;
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    dispatch(setSession({ user, accessToken }));
    return true;
  } catch (err) {
    const message = axios.isAxiosError(err) ? err.response?.data?.message : null;
    dispatch(setAuthError(message || 'The site could not be reached. Please try again.'));
    return false;
  }
};

export const loginUser = (email: string, password: string) => enter('login', { email, password });
/** Creates the account and signs the person in. */
export const signupUser = (username: string, email: string, password: string) =>
  enter('register', { username, email, password });

export const logoutUser = () => (dispatch: AppDispatch) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    axios
      .post(`${API_URL}/api/auth/logout`, null, { headers: { Authorization: `Bearer ${token}` } })
      .catch(() => {});
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  dispatch(clearAuth());
  dispatch({ type: 'RESET_STATE' });
};
