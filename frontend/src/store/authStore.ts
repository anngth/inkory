'use client';

/**
 * Auth state. One store per request/render tree (created in <AuthProvider>
 * from the server-resolved session), so SSR never shares a user between
 * requests the way a module-level zustand store would.
 */
import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import type { User } from '@/types';
import api from '@/lib/api';

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export type AuthStore = StoreApi<AuthState>;

export function createAuthStore(initialUser: User | null): AuthStore {
  return createStore<AuthState>(set => ({
    user: initialUser,
    isLoading: false,

    setUser: user => set({ user }),

    login: async (email, password) => {
      const response = await api.post('/auth/login', { email, password });
      set({ user: response.data.user, isLoading: false });
    },

    register: async (email, password, username) => {
      const response = await api.post('/auth/register', { email, password, username });
      set({ user: response.data.user, isLoading: false });
    },

    logout: async () => {
      try {
        await api.post('/auth/logout');
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        set({ user: null });
      }
    },

    checkAuth: async () => {
      try {
        const response = await api.get('/auth/me');
        set({ user: response.data, isLoading: false });
      } catch {
        set({ user: null, isLoading: false });
      }
    },
  }));
}

export const AuthStoreContext = createContext<AuthStore | null>(null);

/** Browser-only handle for non-React code (e.g. the axios 401 interceptor). */
let browserStore: AuthStore | null = null;
export function registerBrowserStore(store: AuthStore) {
  if (typeof window !== 'undefined') browserStore = store;
}
export function getBrowserStore() {
  return browserStore;
}

export function useAuthStore(): AuthState;
export function useAuthStore<T>(selector: (state: AuthState) => T): T;
export function useAuthStore<T>(selector?: (state: AuthState) => T) {
  const store = useContext(AuthStoreContext);
  if (!store) throw new Error('useAuthStore must be used inside <AuthProvider>');
  return useStore(store, selector ?? ((s: AuthState) => s as unknown as T));
}
