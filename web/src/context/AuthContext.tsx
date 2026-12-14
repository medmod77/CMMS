import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getToken, setToken, SyncUser, ApiError } from '../lib/syncClient';

export interface AppUser extends SyncUser {}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  /** Set when the app cannot reach the plant server. Local data stays usable. */
  offlineNotice: boolean;
  serverError: string | null;
  signIn: (username: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const USER_KEY = 'cmms_internal_user';

function readCachedUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.username === 'string' ? (parsed as AppUser) : null;
  } catch {
    return null;
  }
}

function cacheUser(user: AppUser | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {}
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(readCachedUser);
  const [loading, setLoading] = useState(true);
  const [offlineNotice, setOfflineNotice] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const applyUser = useCallback((next: AppUser | null) => {
    setUser(next);
    cacheUser(next);
  }, []);

  // On boot, confirm the stored session is still valid. If the plant server is
  // unreachable we keep the cached user so offline work continues uninterrupted.
  useEffect(() => {
    let cancelled = false;

    async function verify() {
      const token = getToken();
      if (!token) {
        if (!cancelled) { applyUser(null); setLoading(false); }
        return;
      }
      try {
        const data = await apiFetch<{ user: AppUser }>('/auth/me');
        if (cancelled) return;
        applyUser(data.user);
        setOfflineNotice(false);
        setServerError(null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          applyUser(null);
        } else if (err instanceof ApiError && err.status === 0) {
          setOfflineNotice(true);
        } else {
          setServerError(err instanceof Error ? err.message : 'خطای ناشناخته');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    verify();
    return () => { cancelled = true; };
  }, [applyUser]);

  // React to the network link going up or down while the app is open.
  useEffect(() => {
    const onOffline = () => setOfflineNotice(true);
    const onOnline = () => {
      if (!getToken()) return;
      apiFetch<{ user: AppUser }>('/auth/me')
        .then((data) => {
          applyUser(data.user);
          setOfflineNotice(false);
          setServerError(null);
        })
        .catch(() => setOfflineNotice(true));
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [applyUser]);

  const signIn = useCallback(async (username: string, password: string) => {
    setServerError(null);
    const data = await apiFetch<{ token: string; user: AppUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setToken(data.token);
    applyUser(data.user);
    setOfflineNotice(false);
  }, [applyUser]);

  const logOut = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Signing out locally must succeed even if the server is unreachable.
    }
    setToken(null);
    applyUser(null);
    setOfflineNotice(false);
  }, [applyUser]);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AppUser }>('/auth/me');
      applyUser(data.user);
    } catch {}
  }, [applyUser]);

  return (
    <AuthContext.Provider
      value={{ user, loading, offlineNotice, serverError, signIn, logOut, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
