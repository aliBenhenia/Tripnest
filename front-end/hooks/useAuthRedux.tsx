'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks';
import { loginUser, logoutUser, signupUser } from '@/lib/redux/slices/authSlice';

const useAuthRedux = () => {
  const dispatch = useAppDispatch();
  const { user, accessToken, isLoading, error } = useAppSelector((state) => state.auth);

  const login = useCallback((email: string, password: string) => dispatch(loginUser(email, password)), [dispatch]);
  const signup = useCallback(
    (username: string, email: string, password: string) => dispatch(signupUser(username, email, password)),
    [dispatch],
  );
  const logout = useCallback(() => dispatch(logoutUser()), [dispatch]);

  return { user, accessToken, isAuthenticated: !!accessToken, isLoading, error, login, signup, logout };
};

export default useAuthRedux;
