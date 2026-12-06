import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import AuthContext from './authContext';
import api from '../services/api';

let sessionState = { user: null, isLoading: true };
const listeners = new Set();
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const getSnapshot = () => sessionState;

const setSession = (next) => {
  sessionState = { ...sessionState, ...next };
  if (typeof window !== 'undefined') {
    if (sessionState.user) sessionStorage.setItem('marketpulse_user', JSON.stringify(sessionState.user));
    else sessionStorage.removeItem('marketpulse_user');
  }
  listeners.forEach((listener) => listener());
};

export function AuthProvider({ children }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/api/auth/me');
      setSession({ user: data.user, isLoading: false });
      return data.user;
    } catch {
      setSession({ user: null, isLoading: false });
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/api/auth/me').then(({ data }) => {
      if (active) setSession({ user: data.user, isLoading: false });
    }).catch(() => {
      if (active) setSession({ user: null, isLoading: false });
    });
    const expire = () => setSession({ user: null, isLoading: false });
    window.addEventListener('marketpulse:session-expired', expire);
    return () => {
      active = false;
      window.removeEventListener('marketpulse:session-expired', expire);
    };
  }, []);

  const login = useCallback(async (email, password, remember = false) => {
    const { data } = await api.post('/api/auth/login', { email, password, remember });
    setSession({ user: data.user, isLoading: false });
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/api/auth/register', payload);
    setSession({ user: data.user, isLoading: false });
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/api/auth/logout'); } finally { setSession({ user: null, isLoading: false }); }
  }, []);

  const value = useMemo(() => ({ ...snapshot, login, register, logout, refreshUser }), [snapshot, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
