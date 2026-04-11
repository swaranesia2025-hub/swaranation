'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { isSuperadmin } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

function DashboardContent() {
  const router = useRouter();
  const { user } = useAuthStore();
  const normalizedRole = String(user?.role ?? '').toUpperCase();
  const isAuthor = normalizedRole === 'AUTHOR';
  const allowAdminPanel = isSuperadmin(user?.role);

  useEffect(() => {
    if (allowAdminPanel) {
      return;
    }

    if (!isAuthor) {
      router.replace('/profile');
    }
  }, [allowAdminPanel, isAuthor, router]);

  if (!allowAdminPanel && !isAuthor) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-black tracking-tight text-slate-900 dark:text-white">
          Halo, <span className="text-[#0644C0]">{user?.username}</span>
        </h1>
        <p className="mt-2 text-slate-500 dark:text-neutral-400">Kelola akun dan lanjut membaca artikel terbaru di urgenZ.</p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <Link href="/" id="dashboard-link-blog">
            <Card className="h-full border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md dark:border-white/10 dark:bg-neutral-900">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900 dark:text-white">Baca Blog</CardTitle>
                <CardDescription className="text-slate-600 dark:text-neutral-400">Lihat artikel terbaru yang sudah dipublikasikan.</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/profile" id="dashboard-link-profile">
            <Card className="h-full border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md dark:border-white/10 dark:bg-neutral-900">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900 dark:text-white">Profil Saya</CardTitle>
                <CardDescription className="text-slate-600 dark:text-neutral-400">Perbarui bio, avatar, dan informasi akun Anda.</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {isAuthor ? (
            <Link href="/dashboard/posts" id="dashboard-link-posts">
              <Card className="h-full border-cyan-200/70 bg-[linear-gradient(135deg,_#f0f9ff,_#ecfeff)] transition-all hover:-translate-y-0.5 hover:border-cyan-400/70 hover:shadow-md dark:border-cyan-800/60 dark:bg-[linear-gradient(135deg,_rgba(8,47,73,0.5),_rgba(15,23,42,0.95))]">
                <CardHeader>
                  <CardTitle className="text-lg text-cyan-900 dark:text-cyan-200">Studio Tulis Author</CardTitle>
                  <CardDescription className="text-cyan-800/90 dark:text-cyan-100/80">
                    Fokus menulis draft baru dengan editor rich-text tanpa gangguan.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ) : allowAdminPanel ? (
            <Link href="/admin/authors" id="dashboard-link-superadmin">
              <Card className="h-full border-amber-200 bg-[linear-gradient(135deg,_#fff7ed,_#fef9c3)] transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-amber-900/60 dark:bg-[linear-gradient(135deg,_rgba(120,53,15,0.45),_rgba(41,37,36,0.95))]">
                <CardHeader>
                  <CardTitle className="text-lg text-amber-900 dark:text-amber-200">Control Panel Superadmin</CardTitle>
                  <CardDescription className="text-amber-800/90 dark:text-amber-100/80">
                    Kelola author, moderasi konten, dan operasi platform dari pusat kontrol.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ) : (
            <div id="dashboard-comment-card">
              <Card className="h-full border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-900 dark:text-white">Komentar</CardTitle>
                  <CardDescription className="text-slate-600 dark:text-neutral-400">Berikan opini Anda di artikel yang relevan.</CardDescription>
                </CardHeader>
              </Card>
            </div>
          )}

          {isAuthor ? (
            <Link href="/dashboard/my-articles" id="dashboard-link-my-articles">
              <Card className="h-full border-slate-300/90 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md dark:border-white/10 dark:bg-neutral-900">
                <CardHeader>
                  <CardTitle className="text-lg text-slate-900 dark:text-white">Artikel Saya</CardTitle>
                  <CardDescription className="text-slate-600 dark:text-neutral-400">
                    Lihat seluruh artikel milik Anda dengan search judul dan pagination.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ) : null}

        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
