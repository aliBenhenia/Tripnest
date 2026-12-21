'use client';

import '@ant-design/v5-patch-for-react-19';
import { ReactNode, useEffect } from 'react';
import { Provider } from 'react-redux';
import { initializeAuth } from './slices/authSlice';
import { store } from './store';

// What the server rendered with. Parts of the page that start later still begin from this.
const serverState = store.getState();

export function Providers({ children }: { children: ReactNode }) {
  // The session is kept in the browser: read it when the app opens.
  useEffect(() => {
    store.dispatch(initializeAuth());
  }, []);

  return <Provider store={store} serverState={serverState}>{children}</Provider>;
}
