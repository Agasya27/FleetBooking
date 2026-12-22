import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from './api/authApi.js';
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  saveSession,
} from '../../shared/tokenStorage.js';
import { onSessionExpired } from '../../shared/sessionEvents.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [token, stored] = await Promise.all([getAccessToken(), getStoredUser()]);
        if (mounted && token && stored) setUser(stored);
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return onSessionExpired(() => setUser(null));
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login(email, password);
    await saveSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, booting, login, logout, isAuthenticated: !!user }),
    [user, booting, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
