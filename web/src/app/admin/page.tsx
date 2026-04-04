'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

type DashboardResponse = {
  totals: {
    totalUsers: number;
    totalPosts: number;
    totalComments: number;
    totalCategories: number;
  };
  today: {
    postsToday: number;
    usersToday: number;
  };
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get<DashboardResponse>('/admin/dashboard');
        setData(res.data);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !data) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#22c1d6]/25 border-t-[#22c1d6] rounded-full animate-spin" />
      </div>
    );
  }

  const cards = [
    { label: 'Users', value: data.totals.totalUsers },
    { label: 'Posts', value: data.totals.totalPosts },
    { label: 'Comments', value: data.totals.totalComments },
    { label: 'Categories', value: data.totals.totalCategories },
    { label: 'Posts Today', value: data.today.postsToday },
    { label: 'Users Today', value: data.today.usersToday },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Dashboard Superadmin</h1>
        <p className="text-sm text-neutral-500 mt-1">Ringkasan performa website blog.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-4">
            <p className="text-xs uppercase tracking-widest text-neutral-500">{card.label}</p>
            <p className="text-3xl font-black mt-2 text-neutral-900 dark:text-white">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-4">
        <Link href="/admin/authors" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Author Analytics</h2>
          <p className="text-sm text-neutral-500 mt-2">Monitor aktivitas author dan performa kontennya.</p>
        </Link>
        <Link href="/admin/posts" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Kelola Post</h2>
          <p className="text-sm text-neutral-500 mt-2">Buat, edit, publish, dan hapus artikel.</p>
        </Link>
        <Link href="/admin/categories" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Kelola Kategori</h2>
          <p className="text-sm text-neutral-500 mt-2">Atur kategori untuk klasifikasi artikel.</p>
        </Link>
        <Link href="/admin/users" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Kelola User</h2>
          <p className="text-sm text-neutral-500 mt-2">Atur role, ban, dan status pengguna.</p>
        </Link>
        <Link href="/admin/hak-akses" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Role & Hak Akses</h2>
          <p className="text-sm text-neutral-500 mt-2">Lihat panduan transparan role USER, AUTHOR, dan SUPERADMIN.</p>
        </Link>
      </div>
    </div>
  );
}
