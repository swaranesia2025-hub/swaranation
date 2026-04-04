'use client';

import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { onAuthLogoutEvent } from '../lib/auth-events';

export function AuthInitializer({ children }: { children: React.ReactNode }) {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const resetAuthState = useAuthStore((state) => state.resetAuthState);
  const initDone = useRef(false);

  useEffect(() => {
    if (!initDone.current) {
      initDone.current = true;
      initializeAuth();
    }
  }, [initializeAuth]);

  useEffect(() => {
    return onAuthLogoutEvent(() => {
      resetAuthState();
    });
  }, [resetAuthState]);

  return <>{children}</>;
}
