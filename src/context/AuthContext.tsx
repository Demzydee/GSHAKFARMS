import { createContext, useContext, useState, type ReactNode } from 'react';
import * as authApi from '../api/auth';
import type { User } from '../api/auth';

interface AuthState {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('gshak.user');
    return raw ? JSON.parse(raw) : null;
  });

  const persist = ({ token, user }: { token: string; user: User }) => {
    localStorage.setItem('gshak.token', token);
    localStorage.setItem('gshak.user', JSON.stringify(user));
    setUser(user);
  };

  const value: AuthState = {
    user,
    login: async (e, p) => persist(await authApi.login(e, p)),
    register: async (n, e, p) => persist(await authApi.register(n, e, p)),
    logout: () => {
      localStorage.removeItem('gshak.token');
      localStorage.removeItem('gshak.user');
      setUser(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
