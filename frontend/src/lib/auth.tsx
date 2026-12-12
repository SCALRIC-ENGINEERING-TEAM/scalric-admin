import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from './api';

export interface User {
  email: string;
  role: string;
  permissions: string[];
  mustChangePassword: boolean;
}

interface AuthState {
  user: User | null;
  ready: boolean;
  mfaRequired: boolean;
  signIn: (input: { email: string; password: string; code: string }) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  can: (...permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(true);

  useEffect(() => {
    let live = true;
    Promise.all([
      api<User>('/auth/me').catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) return null;
        return null;
      }),
      api<{ mfaRequired: boolean }>('/auth/config').catch(() => ({ mfaRequired: true })),
    ]).then(([me, config]) => {
      if (!live) return;
      setUser(me);
      setMfaRequired(config.mfaRequired);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const signIn = useCallback<AuthState['signIn']>(async ({ email, password, code }) => {
    setUser(
      await api<User>('/auth/login', {
        method: 'POST',
        body: { email, password, ...(code ? { code } : {}) },
      }),
    );
  }, []);

  const signOut = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null);
  }, []);

  const changePassword = useCallback(async (current: string, next: string) => {
    setUser(await api<User>('/auth/change-password', { method: 'POST', body: { current, next } }));
  }, []);

  const can = useCallback(
    (...permissions: string[]) => permissions.some((p) => user?.permissions.includes(p)),
    [user],
  );

  const value = useMemo(
    () => ({ user, ready, mfaRequired, signIn, signOut, changePassword, can }),
    [user, ready, mfaRequired, signIn, signOut, changePassword, can],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
