'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useAuthStore } from '../store/useAuthStore';
import { AxiosError } from 'axios';
import { usePathname } from 'next/navigation';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from './ui/dialog';
import { Input } from './ui/input';
import { Button } from './ui/button';

const getSafeErrorMessage = (error: unknown): string => {
  const axiosError = error as AxiosError<{
    message?: string | string[] | { message?: string | string[] };
  }>;

  const raw = axiosError.response?.data?.message;

  if (typeof raw === 'string') {
    return raw;
  }

  if (Array.isArray(raw) && typeof raw[0] === 'string') {
    return raw[0];
  }

  if (raw && typeof raw === 'object') {
    const nested = (raw as { message?: string | string[] }).message;
    if (typeof nested === 'string') {
      return nested;
    }

    if (Array.isArray(nested) && typeof nested[0] === 'string') {
      return nested[0];
    }
  }

  return 'Terjadi kesalahan. Coba lagi.';
};

export default function AuthModal() {
  const { 
    isAuthModalOpen, 
    authModalMode, 
    closeAuthModal, 
    setAuthModalMode,
    login,
    register,
    loginWithGoogle
  } = useAuthStore();
  
  const pathname = usePathname();
  const [form, setForm] = useState({ email: '', username: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Reset form when modal opens/closes or mode changes
  useEffect(() => {
    setForm({ email: '', username: '', password: '' });
    setError(null);
    setShowPassword(false);
  }, [isAuthModalOpen, authModalMode]);

  const isLogin = authModalMode === 'login';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await login(form.email, form.password);
      } else {
        await register(form.email, form.username, form.password);
      }
      closeAuthModal();
      // Optional: show toast success here if you have one
    } catch (err) {
      setError(getSafeErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // We pass the current path so they return right here
    loginWithGoogle(pathname || '/');
  };

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={(open) => {
      if (!open) closeAuthModal();
    }}>
      <DialogContent showCloseButton={false} className="p-0 overflow-hidden border-none bg-transparent shadow-2xl rounded-[2rem] flex flex-col md:flex-row gap-0 max-w-lg md:max-w-4xl h-auto max-h-[90vh] md:h-[600px] duration-500">
        
        {/* Left Side Branding */}
        <div className="md:w-5/12 hidden md:flex flex-col justify-between bg-gradient-to-br from-[#0644C0] to-[#08399f] p-10 md:p-12 text-white relative overflow-hidden shrink-0">
          {/* Decorative shapes */}
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/20 blur-3xl"></div>
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-black/10 blur-3xl"></div>
          
          <div className="relative z-10">
            <div className="mb-10">
              <Image
                src="/urgenz-logo.png"
                alt="Urgenz Logo"
                width={160}
                height={64}
                className="h-14 w-auto object-contain"
                priority
              />
            </div>
            
            <h2 className="text-4xl lg:text-5xl font-black tracking-tight leading-[1.1] mb-6 drop-shadow-sm">
              {isLogin ? (
                <>Masuk ke<br/>akun Urgenz</>
              ) : (
                <>Gabung ke<br/>komunitas Urgenz</>
              )}
            </h2>
            <p className="text-white/90 text-lg font-medium leading-relaxed max-w-sm">
              {isLogin 
                ? 'Lanjutkan aktivitasmu dan baca insight terbaru di Urgenz.'
                : 'Buat akun baru dan nikmati fitur lengkap Urgenz secara gratis.'}
            </p>
          </div>

          <div className="relative z-10 mt-12 text-sm font-semibold text-white/70">
            © {new Date().getFullYear()} urgenZ. All rights reserved.
          </div>
        </div>

        {/* Right Side Form */}
        <div className="md:w-7/12 p-8 sm:p-10 relative flex flex-col justify-center bg-white md:rounded-l-none rounded-[2rem] w-full dark:bg-neutral-900">
          
          {/* Close Button */}
          <button
            type="button"
            onClick={closeAuthModal}
            className="absolute top-6 right-6 p-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-500 hover:text-neutral-900 rounded-full transition-colors z-50 focus:outline-none focus:ring-2 focus:ring-[#0644C0]/40 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/20 dark:hover:text-white"
            aria-label="Tutup"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <DialogHeader className="mb-5 text-left space-y-1.5">
            
            {/* Form Header (Mobile Only) */}
            <div className="md:hidden mb-4">
              <Image
                src="/urgenz-logo.png"
                alt="Urgenz Logo"
                width={130}
                height={52}
                className="h-10 w-auto object-contain"
                priority
              />
            </div>

            <DialogTitle className="text-3xl font-black text-neutral-900 tracking-tight dark:text-white">
              {isLogin ? 'Masuk' : 'Daftar Akun'}
            </DialogTitle>
            <DialogDescription className="text-neutral-500 font-medium dark:text-neutral-400">
              {isLogin ? 'Senang melihatmu kembali. Silakan masuk ke akunmu.' : 'Daftar dan mulai bergabung di komunitas urgenZ hari ini.'}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="mb-6 px-4 py-3.5 bg-red-50 border-l-4 border-red-500 rounded-r-xl text-red-700 text-sm font-bold flex items-center gap-3 shadow-sm dark:bg-rose-950/40 dark:border-rose-500 dark:text-rose-300">
              <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-widest pl-1 dark:text-neutral-400">
                Email
              </label>
              <Input
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="email@kamu.com"
                className="w-full h-12 px-4 bg-white border border-neutral-300 hover:border-neutral-400 rounded-xl text-neutral-900 placeholder-neutral-400 focus-visible:ring-4 focus-visible:ring-[#0644C0]/10 focus-visible:border-[#0644C0] transition-all duration-300 font-medium text-sm shadow-sm dark:bg-neutral-950 dark:border-white/10 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:hover:border-white/20"
              />
            </div>

            {!isLogin && (
              <div className="space-y-1">
                <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-widest pl-1 dark:text-neutral-400">
                  Username
                </label>
                <Input
                  name="username"
                  type="text"
                  required
                  value={form.username}
                  onChange={handleChange}
                  placeholder="username_kamu"
                  className="w-full h-12 px-4 bg-white border border-neutral-300 hover:border-neutral-400 rounded-xl text-neutral-900 placeholder-neutral-400 focus-visible:ring-4 focus-visible:ring-[#0644C0]/10 focus-visible:border-[#0644C0] transition-all duration-300 font-medium text-sm shadow-sm dark:bg-neutral-950 dark:border-white/10 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:hover:border-white/20"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-widest pl-1 dark:text-neutral-400">
                Password
              </label>
              <div className="relative">
                <Input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full h-12 px-4 bg-white border border-neutral-300 hover:border-neutral-400 rounded-xl text-neutral-900 placeholder-neutral-400 focus-visible:ring-4 focus-visible:ring-[#0644C0]/10 focus-visible:border-[#0644C0] transition-all duration-300 font-medium text-sm shadow-sm pr-12 dark:bg-neutral-950 dark:border-white/10 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:hover:border-white/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#0644C0] transition-colors p-1 dark:text-neutral-500 dark:hover:text-blue-300"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 h-12 bg-[#0644C0] hover:bg-[#08399f] active:bg-[#0a2e7c] disabled:opacity-70 disabled:cursor-not-allowed text-white font-black text-[13px] uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-[#0644C0]/30"
            >
              {isLoading && (
                <svg className="w-5 h-5 mr-2 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
              {isLogin ? 'Login Sekarang' : 'Daftar Sekarang'}
            </Button>
          </form>

          <div className="mt-6 flex items-center">
            <div className="flex-1 border-t border-neutral-200 dark:border-white/10"></div>
            <span className="px-4 text-[11px] uppercase font-black tracking-widest text-neutral-400 bg-white dark:bg-neutral-900 dark:text-neutral-500">Atau</span>
            <div className="flex-1 border-t border-neutral-200 dark:border-white/10"></div>
          </div>

          <Button
            type="button"
            onClick={handleGoogleLogin}
            variant="outline"
            className="w-full mt-5 h-12 bg-white border-2 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-3 shadow-sm dark:bg-neutral-950 dark:border-white/10 dark:hover:border-white/20 dark:hover:bg-neutral-800 dark:text-neutral-200"
          >
            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Lanjut dengan Google
          </Button>

          <div className="mt-6 text-center text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
            {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
            <button
              onClick={() => setAuthModalMode(isLogin ? 'register' : 'login')}
              className="text-[#0644C0] font-black hover:text-[#08399f] transition-colors ml-1"
            >
              {isLogin ? 'Daftar di sini' : 'Masuk di sini'}
            </button>
          </div>
          
        </div>
      </DialogContent>
    </Dialog>
  );
}
