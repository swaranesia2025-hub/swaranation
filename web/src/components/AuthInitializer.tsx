'use client';

import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { onAuthLogoutEvent } from '../lib/auth-events';

export function AuthInitializer({ children }: { children: React.ReactNode }) {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const resetAuthState = useAuthStore((state) => state.resetAuthState);
  const validateCurrentSession = useAuthStore(
    (state) => state.validateCurrentSession,
  );
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);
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

  useEffect(() => {
    const needsSingleSessionGuard =
      isAuthenticated && (role === 'AUTHOR' || role === 'SUPERADMIN');

    if (!needsSingleSessionGuard) {
      return;
    }

    const validateNow = () => {
      void validateCurrentSession();
    };

    // Validasi langsung saat effect aktif
    validateNow();

    // Validasi periodik agar device lama auto-terdeteksi tanpa reload manual
    const intervalId = window.setInterval(validateNow, 15000);

    // Validasi saat tab kembali aktif/focus
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        validateNow();
      }
    };
    const onWindowFocus = () => {
      validateNow();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onWindowFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, [isAuthenticated, role, validateCurrentSession]);

  return <>{children}</>;
}
