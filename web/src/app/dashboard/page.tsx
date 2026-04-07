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
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-black tracking-tight text-slate-900">
          Halo, <span className="text-[#0644C0]">{user?.username}</span>
        </h1>
        <p className="mt-2 text-slate-500">Kelola akun dan lanjut membaca artikel terbaru di urgenZ.</p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <Link href="/" id="dashboard-link-blog">
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Baca Blog</CardTitle>
                <CardDescription>Lihat artikel terbaru yang sudah dipublikasikan.</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/profile" id="dashboard-link-profile">
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Profil Saya</CardTitle>
                <CardDescription>Perbarui bio, avatar, dan informasi akun Anda.</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {isAuthor ? (
            <Link href="/dashboard/posts" id="dashboard-link-posts">
              <Card className="h-full border-cyan-200/70 bg-[linear-gradient(135deg,_#f0f9ff,_#ecfeff)] transition-all hover:-translate-y-0.5 hover:border-cyan-400/70 hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg text-cyan-900">Studio Tulis Author</CardTitle>
                  <CardDescription className="text-cyan-800/90">
                    Fokus menulis draft baru dengan editor rich-text tanpa gangguan.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ) : allowAdminPanel ? (
            <Link href="/admin/authors" id="dashboard-link-superadmin">
              <Card className="h-full border-amber-200 bg-[linear-gradient(135deg,_#fff7ed,_#fef9c3)] transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg text-amber-900">Control Panel Superadmin</CardTitle>
                  <CardDescription className="text-amber-800/90">
                    Kelola author, moderasi konten, dan operasi platform dari pusat kontrol.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ) : (
            <div id="dashboard-comment-card">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-lg">Komentar</CardTitle>
                  <CardDescription>Berikan opini Anda di artikel yang relevan.</CardDescription>
                </CardHeader>
              </Card>
            </div>
          )}

          {isAuthor ? (
            <Link href="/dashboard/my-articles" id="dashboard-link-my-articles">
              <Card className="h-full border-slate-300/90 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">Artikel Saya</CardTitle>
                  <CardDescription>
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
