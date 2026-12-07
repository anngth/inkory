'use client';

import { useRef } from 'react';
import type { User } from '@/types';
import {
  AuthStoreContext,
  createAuthStore,
  registerBrowserStore,
  type AuthStore,
} from '@/store/authStore';

/** Seeds the auth store with the session the server already resolved. */
export default function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: User | null;
  children: React.ReactNode;
}) {
  const storeRef = useRef<AuthStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createAuthStore(initialUser);
    registerBrowserStore(storeRef.current);
  }
  return <AuthStoreContext.Provider value={storeRef.current}>{children}</AuthStoreContext.Provider>;
}
