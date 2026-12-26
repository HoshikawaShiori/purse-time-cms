import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { env } from '../../config/env';
import {
  httpClient,
  setAuthRefreshHandler,
  setAuthTokenResolver,
} from '../../services/api/httpClient';
import type { AdminRole, AdminUser } from '../../types/admin';

const JWT_STORAGE_KEY = 'purse_time_jwt_v1';

interface StoredTokens {
  access: string;
  refresh: string;
}

function readStoredTokens(): StoredTokens | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(JWT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTokens>;
    if (typeof parsed.access === 'string' && typeof parsed.refresh === 'string') {
      return { access: parsed.access, refresh: parsed.refresh };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeStoredTokens(tokens: StoredTokens | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!tokens) window.localStorage.removeItem(JWT_STORAGE_KEY);
    else window.localStorage.setItem(JWT_STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    /* ignore */
  }
}

interface AdminAuthContextValue {
  user: AdminUser;
  authenticated: boolean;
  authLoading: boolean;
  isLiveAuth: boolean;
  setRole: (role: AdminRole) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  canEditCustomJs: boolean;
  canPublish: boolean;
}

const DEMO_USER: AdminUser = {
  id: 'usr-admin-1',
  name: 'Showroom Director',
  email: 'director@pursetime.example.com',
  role: 'admin',
};

const GUEST_USER: AdminUser = {
  id: 'guest',
  name: 'Guest',
  email: '',
  role: 'viewer',
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isLiveAuth = !env.apiStaticJson;
  const [user, setUser] = useState<AdminUser>(isLiveAuth ? GUEST_USER : DEMO_USER);
  const [authenticated, setAuthenticated] = useState<boolean>(!isLiveAuth);
  const [authLoading, setAuthLoading] = useState<boolean>(isLiveAuth);

  const clearSession = useCallback(() => {
    writeStoredTokens(null);
    setUser(GUEST_USER);
    setAuthenticated(false);
  }, []);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    const stored = readStoredTokens();
    if (!stored?.refresh) {
      clearSession();
      return null;
    }
    try {
      const { data } = await httpClient.post<{ access: string; refresh?: string }>(
        '/auth/refresh',
        { refresh: stored.refresh }
      );
      const next: StoredTokens = {
        access: data.access,
        refresh: data.refresh ?? stored.refresh,
      };
      writeStoredTokens(next);
      return next.access;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession]);

  useEffect(() => {
    if (!isLiveAuth) {
      setAuthTokenResolver(null);
      setAuthRefreshHandler(null);
      return;
    }

    setAuthTokenResolver(() => readStoredTokens()?.access ?? null);
    setAuthRefreshHandler(refreshAccessToken);

    let active = true;
    const bootstrap = async () => {
      const stored = readStoredTokens();
      if (!stored?.access) {
        if (active) {
          setAuthenticated(false);
          setAuthLoading(false);
        }
        return;
      }
      try {
        const { data } = await httpClient.get<AdminUser>('/auth/me');
        if (!active) return;
        setUser(data);
        setAuthenticated(true);
      } catch {
        const refreshed = await refreshAccessToken();
        if (refreshed && active) {
          try {
            const { data } = await httpClient.get<AdminUser>('/auth/me');
            if (active) {
              setUser(data);
              setAuthenticated(true);
            }
          } catch {
            if (active) clearSession();
          }
        } else if (active) {
          clearSession();
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void bootstrap();

    return () => {
      active = false;
    };
  }, [isLiveAuth, refreshAccessToken, clearSession]);

  const setRole = (role: AdminRole) => {
    if (isLiveAuth) return;
    setUser((prev) => ({ ...prev, role }));
  };

  const login = async (email: string, password: string) => {
    const { data } = await httpClient.post<{
      access: string;
      refresh: string;
      user: AdminUser;
    }>('/auth/login', { email: email.trim(), password });
    writeStoredTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    setAuthenticated(true);
  };

  const logout = async () => {
    const stored = readStoredTokens();
    if (isLiveAuth && stored?.refresh) {
      try {
        await httpClient.post('/auth/logout', { refresh: stored.refresh });
      } catch {
        /* ignore network/expiry errors during logout */
      }
    }
    clearSession();
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        authenticated,
        authLoading,
        isLiveAuth,
        setRole,
        login,
        logout,
        canEditCustomJs: user.role === 'admin',
        canPublish: user.role === 'admin' || user.role === 'editor',
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return ctx;
}
