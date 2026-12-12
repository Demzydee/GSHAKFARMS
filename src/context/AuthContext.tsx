import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as authApi from '../api/auth';
import type { User } from '../api/auth';
import { HttpError } from '../api/client';

interface AuthState {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Stores a fresh session (after a password reset or change). */
  setSession: (token: string, user?: User) => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);
const TOKEN = 'gshak.token';
const USER = 'gshak.user';

function forget() {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER);
    return raw && localStorage.getItem(TOKEN) ? JSON.parse(raw) : null;
  });

  // Check the saved session with the server once per visit: drop it if it has expired or was signed out elsewhere.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN)) return;
    authApi.me().then(
      (u) => { if (u) { localStorage.setItem(USER, JSON.stringify(u)); setUser(u); } },
      (e) => { if (e instanceof HttpError && e.status === 401) { forget(); setUser(null); } },
    );
  }, []);

  const persist = ({ token, user }: { token: string; user: User }) => {
    localStorage.setItem(TOKEN, token);
    localStorage.setItem(USER, JSON.stringify(user));
    setUser(user);
  };

  const value: AuthState = {
    user,
    login: async (e, p) => persist(await authApi.login(e, p)),
    register: async (n, e, p) => persist(await authApi.register(n, e, p)),
    logout: async () => {
      await authApi.logout().catch(() => undefined);
      forget();
      setUser(null);
      qc.removeQueries({ queryKey: ['my-orders'] });
    },
    setSession: (token, u) => {
      localStorage.setItem(TOKEN, token);
      if (u) persist({ token, user: u });
    },
    updateUser: (u) => {
      localStorage.setItem(USER, JSON.stringify(u));
      setUser(u);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
