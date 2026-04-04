'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { tagsApi } from '@/lib/api';
import type { ApiTagAnalyticsResponse } from '@/types/blog';

type DashboardResponse = {
  totals: {
    totalUsers: number;
    totalPosts: number;
    totalComments: number;
    totalCategories: number;
    totalViews: number;
    totalUniqueViews: number;
  };
  today: {
    postsToday: number;
    usersToday: number;
    viewsToday: number;
  };
  views: {
    windowDays: number;
    topViewedPost: {
      id: string;
      title: string;
      slug: string;
      views: number;
      publishedAt: string | null;
      uniqueViews: number;
      viewEvents: number;
    } | null;
    topViewedPosts: Array<{
      id: string;
      title: string;
      slug: string;
      views: number;
      publishedAt: string | null;
      uniqueViews: number;
      viewEvents: number;
    }>;
    dailySeries: Array<{
      date: string;
      totalViews: number;
      uniqueViews: number;
    }>;
  };
};

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');
const PIE_COLORS = ['#22c1d6', '#0ea5e9', '#2563eb', '#4f46e5'];
const DAY_FORMATTER = new Intl.DateTimeFormat('id-ID', { month: 'short', day: 'numeric' });

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [tagAnalytics, setTagAnalytics] = useState<ApiTagAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [dashboardRes, tagAnalyticsRes] = await Promise.all([
          api.get<DashboardResponse>('/admin/dashboard'),
          tagsApi.getAnalytics({ top: 8, days: 30 }),
        ]);

        setData(dashboardRes.data);
        setTagAnalytics(tagAnalyticsRes.data);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading || !data || !tagAnalytics) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#22c1d6]/25 border-t-[#22c1d6] rounded-full animate-spin" />
      </div>
    );
  }

  const cards = [
    { label: 'Users', value: data.totals.totalUsers, helper: 'Total akun terdaftar' },
    { label: 'Posts', value: data.totals.totalPosts, helper: 'Seluruh artikel di sistem' },
    { label: 'Comments', value: data.totals.totalComments, helper: 'Interaksi komentar' },
    { label: 'Total Views', value: data.totals.totalViews, helper: 'Total tayangan artikel (counter)' },
    { label: 'Unique Viewers', value: data.totals.totalUniqueViews, helper: 'Fingerprint unik semua waktu' },
    { label: 'Views Today', value: data.today.viewsToday, helper: 'Event view tercatat hari ini' },
    { label: 'Total Tags', value: tagAnalytics.summary.totalTags, helper: 'Tag unik aktif' },
    { label: 'Categories', value: data.totals.totalCategories, helper: 'Kategori aktif' },
    { label: 'Posts Today', value: data.today.postsToday, helper: 'Artikel dibuat hari ini' },
    { label: 'Users Today', value: data.today.usersToday, helper: 'Pengguna baru hari ini' },
  ];

  const totalsChartData = [
    { name: 'Users', value: data.totals.totalUsers },
    { name: 'Posts', value: data.totals.totalPosts },
    { name: 'Comments', value: data.totals.totalComments },
    { name: 'Categories', value: data.totals.totalCategories },
  ];

  const activityChartData = [
    {
      name: 'Posts',
      total: data.totals.totalPosts,
      today: data.today.postsToday,
    },
    {
      name: 'Views',
      total: data.totals.totalViews,
      today: data.today.viewsToday,
    },
    {
      name: 'Users',
      total: data.totals.totalUsers,
      today: data.today.usersToday,
    },
  ];

  const compositionData = [
    { name: 'Users', value: data.totals.totalUsers },
    { name: 'Posts', value: data.totals.totalPosts },
    { name: 'Comments', value: data.totals.totalComments },
    { name: 'Categories', value: data.totals.totalCategories },
  ];

  const tagGrowthData = tagAnalytics.growth.series.map((entry) => ({
    ...entry,
    dayLabel: DAY_FORMATTER.format(new Date(entry.date)),
  }));

  const viewsDailyData = data.views.dailySeries.map((entry) => ({
    ...entry,
    dayLabel: DAY_FORMATTER.format(new Date(entry.date)),
  }));

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-[#22c1d6]/25 bg-gradient-to-br from-[#0f172a] via-[#0b2f5f] to-[#155e75] p-6 text-white shadow-lg">
        <div className="absolute -right-14 -top-12 h-44 w-44 rounded-full bg-[#22c1d6]/20 blur-2xl" />
        <div className="absolute -left-12 -bottom-16 h-44 w-44 rounded-full bg-white/10 blur-2xl" />

        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100">Control Center</p>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">Dashboard Superadmin</h1>
          <p className="mt-2 max-w-2xl text-sm text-cyan-100/90">
            Pantau kesehatan platform, distribusi konten, serta laju aktivitas harian dalam satu tampilan.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/20 bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wider text-cyan-100">Total Entity</p>
              <p className="mt-1 text-xl font-black">
                {NUMBER_FORMAT.format(
                  data.totals.totalUsers +
                    data.totals.totalPosts +
                    data.totals.totalComments +
                    data.totals.totalCategories,
                )}
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wider text-cyan-100">Aktivitas Hari Ini</p>
              <p className="mt-1 text-xl font-black">
                {NUMBER_FORMAT.format(
                  data.today.postsToday + data.today.usersToday + data.today.viewsToday,
                )}
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 p-3">
              <p className="text-xs uppercase tracking-wider text-cyan-100">Most Viewed</p>
              <p className="mt-1 text-xl font-black">
                {data.views.topViewedPost ? NUMBER_FORMAT.format(data.views.topViewedPost.views) : '0'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-4 shadow-sm">
            <p className="text-xs uppercase tracking-widest text-neutral-500">{card.label}</p>
            <p className="text-3xl font-black mt-2 text-neutral-900 dark:text-white">{NUMBER_FORMAT.format(card.value)}</p>
            <p className="mt-1 text-xs text-neutral-500">{card.helper}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <h2 className="text-base font-black text-neutral-900 dark:text-white">Komposisi Data Platform</h2>
          <p className="mt-1 text-sm text-neutral-500">Perbandingan jumlah entity utama platform.</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={compositionData} dataKey="value" nameKey="name" outerRadius={100} innerRadius={56} paddingAngle={3}>
                  {compositionData.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
          <h2 className="text-base font-black text-neutral-900 dark:text-white">Skala Total Data</h2>
          <p className="mt-1 text-sm text-neutral-500">Visualisasi besaran data berdasarkan kategori utama.</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totalsChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#22c1d6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-base font-black text-neutral-900 dark:text-white">Aktivitas Hari Ini vs Total</h2>
        <p className="mt-1 text-sm text-neutral-500">Membandingkan performa hari ini dengan akumulasi keseluruhan.</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activityChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="total" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="today" fill="#22c1d6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-base font-black text-neutral-900 dark:text-white">Trend Views {data.views.windowDays} Hari</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Perbandingan total views dan unique views harian berdasarkan view log anti-spam.
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={viewsDailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} minTickGap={24} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="totalViews"
                stroke="#1d4ed8"
                strokeWidth={2.4}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="uniqueViews"
                stroke="#22c1d6"
                strokeWidth={2.4}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-base font-black text-neutral-900 dark:text-white">Top Viewed Articles</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Artikel paling banyak dilihat untuk pengambilan keputusan editorial.
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-neutral-100/80 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left">Article</th>
                <th className="px-4 py-3 text-center">Views</th>
                <th className="px-4 py-3 text-center">Unique</th>
                <th className="px-4 py-3 text-center">View Events</th>
              </tr>
            </thead>
            <tbody>
              {data.views.topViewedPosts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">
                    Belum ada data artikel terpublikasi.
                  </td>
                </tr>
              ) : (
                data.views.topViewedPosts.map((post) => (
                  <tr key={post.id} className="border-t border-neutral-200 dark:border-white/10">
                    <td className="px-4 py-3">
                      <Link
                        href={`/posts/${post.slug}`}
                        className="font-semibold text-neutral-900 transition-colors hover:text-[#0644C0] dark:text-white"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {post.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-neutral-800 dark:text-neutral-100">
                      {NUMBER_FORMAT.format(post.views)}
                    </td>
                    <td className="px-4 py-3 text-center text-neutral-600 dark:text-neutral-300">
                      {NUMBER_FORMAT.format(post.uniqueViews)}
                    </td>
                    <td className="px-4 py-3 text-center text-neutral-600 dark:text-neutral-300">
                      {NUMBER_FORMAT.format(post.viewEvents)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-base font-black text-neutral-900 dark:text-white">Trend Penggunaan Tag</h2>
        <p className="mt-1 text-sm text-neutral-500">Pertumbuhan penggunaan tag selama 30 hari terakhir.</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={tagGrowthData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} minTickGap={24} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="usageCount"
                stroke="#22c1d6"
                strokeWidth={2.5}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid md:grid-cols-2 xl:grid-cols-6 gap-4">
        <Link href="/admin/authors" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Author Analytics</h2>
          <p className="text-sm text-neutral-500 mt-2">Monitor aktivitas author dan performa kontennya.</p>
        </Link>
        <Link href="/admin/tags" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Tag Analytics</h2>
          <p className="text-sm text-neutral-500 mt-2">Lihat tag paling populer, distribusi, dan growth penggunaan tag.</p>
        </Link>
        <Link href="/admin/posts" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Kelola Post</h2>
          <p className="text-sm text-neutral-500 mt-2">Buat, edit, publish, dan hapus artikel.</p>
        </Link>
        <Link href="/admin/events" className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-neutral-900/40 p-5 hover:border-[#22c1d6]/60 transition-colors">
          <h2 className="font-bold">Kelola Event</h2>
          <p className="text-sm text-neutral-500 mt-2">Atur landing event, gallery album, dan artikel terkait.</p>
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
