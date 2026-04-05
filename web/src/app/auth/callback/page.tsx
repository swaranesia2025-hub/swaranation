'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '../../../store/useAuthStore';

const normalizeReturnUrl = (returnUrl: string | null) => {
  if (!returnUrl) return '/';
  if (!returnUrl.startsWith('/') || returnUrl.startsWith('//')) return '/';
  return returnUrl;
};

const mapReasonMessage = (reason: string | null) => {
  switch (reason) {
    case 'cancelled':
      return 'Login Google dibatalkan.';
    case 'oauth_invalid_client':
      return 'Konfigurasi Google OAuth tidak valid (Client ID/Client Secret). Hubungi admin atau perbarui kredensial Google Cloud.';
    case 'oauth_redirect_uri_mismatch':
      return 'Redirect URI Google OAuth tidak cocok. Periksa Authorized redirect URI di Google Cloud Console.';
    case 'oauth_invalid_grant':
      return 'Kode otorisasi Google tidak valid atau sudah kedaluwarsa. Silakan coba login ulang.';
    case 'callback_failed':
      return 'Callback Google tidak valid atau token gagal diverifikasi.';
    default:
      return 'Login Google gagal. Silakan coba lagi.';
  }
};

function GoogleAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  const [message, setMessage] = useState('Memproses login Google...');

  const status = searchParams.get('status');
  const reason = searchParams.get('reason');
  const returnUrl = useMemo(
    () => normalizeReturnUrl(searchParams.get('returnUrl')),
    [searchParams],
  );

  useEffect(() => {
    let cancelled = false;

    const handle = async () => {
      if (status !== 'success') {
        setMessage(mapReasonMessage(reason));
        return;
      }

      try {
        await initializeAuth();
        if (cancelled) return;

        const { isAuthenticated } = useAuthStore.getState();
        if (!isAuthenticated) {
          setMessage('Session login Google tidak ditemukan. Silakan coba lagi.');
          return;
        }

        router.replace(returnUrl);
      } catch {
        if (!cancelled) {
          setMessage('Gagal menyelesaikan session login Google.');
        }
      }
    };

    handle();

    return () => {
      cancelled = true;
    };
  }, [initializeAuth, reason, returnUrl, router, status]);

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-neutral-900/75 p-6 text-center">
        <h1 className="text-xl font-black tracking-tight mb-3">Google Sign-In</h1>
        <p className="text-sm text-neutral-300">{message}</p>

        {status !== 'success' && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => {
                router.replace('/');
                useAuthStore.getState().openAuthModal('login');
              }}
              className="px-4 py-2 rounded-lg bg-[#22c1d6] text-neutral-950 font-black text-xs uppercase tracking-wide"
            >
              Kembali ke Login
            </button>
            <Link
              href={returnUrl}
              className="px-4 py-2 rounded-lg border border-white/20 text-white font-black text-xs uppercase tracking-wide"
            >
              Ke Beranda
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GoogleAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 text-white">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-neutral-900/75 p-6 text-center">
            <h1 className="text-xl font-black tracking-tight mb-3">Google Sign-In</h1>
            <p className="text-sm text-neutral-300">Memproses login Google...</p>
          </div>
        </div>
      }
    >
      <GoogleAuthCallbackContent />
    </Suspense>
  );
}
