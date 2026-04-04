'use client';

import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { canCreatePost } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

function DashboardContent() {
  const { user } = useAuthStore();
  const canWrite = canCreatePost(user?.role);

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-black tracking-tight text-slate-900">
          Halo, <span className="text-[#0644C0]">{user?.username}</span>
        </h1>
        <p className="mt-2 text-slate-500">Kelola akun dan lanjut membaca artikel terbaru di urgenZ.</p>

        <div className="grid md:grid-cols-3 gap-5 mt-10">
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

          {canWrite ? (
            <Link href="/dashboard/posts" id="dashboard-link-posts">
              <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/60 hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">Tulis Artikel</CardTitle>
                  <CardDescription>Buat, edit, dan hapus artikel milik Anda.</CardDescription>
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
