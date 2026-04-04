'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { authorsApi } from '@/lib/api';
import SummaryMetricCard from '@/components/superadmin/SummaryMetricCard';
import TableSkeleton from '@/components/superadmin/TableSkeleton';

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');
const DATE_FORMAT = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });

export default function AdminAuthorsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const authorsQuery = useQuery({
    queryKey: ['superadmin-authors', page, limit, search],
    queryFn: async () => {
      const response = await authorsApi.getAuthors({
        page,
        limit,
        search: search || undefined,
      });
      return response.data;
    },
    placeholderData: (previousData) => previousData,
  });

  const data = authorsQuery.data;

  const summaryCards = useMemo(
    () => [
      {
        label: 'Total Author',
        value: NUMBER_FORMAT.format(data?.summary.totalAuthors ?? 0),
        helperText: 'Jumlah akun dengan role AUTHOR',
      },
      {
        label: 'Total Post Author',
        value: NUMBER_FORMAT.format(data?.summary.totalPosts ?? 0),
        helperText: 'Akumulasi post dari seluruh author',
      },
      {
        label: 'Halaman Aktif',
        value: NUMBER_FORMAT.format(data?.meta.page ?? 1),
        helperText: `Menampilkan ${NUMBER_FORMAT.format(data?.data.length ?? 0)} author`,
      },
    ],
    [data],
  );

  if (authorsQuery.isLoading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
        </div>
        <TableSkeleton rows={7} cols={5} />
      </div>
    );
  }

  if (authorsQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5" />
          <div>
            <h2 className="text-base font-bold">Gagal memuat data author</h2>
            <p className="mt-1 text-sm">Silakan coba lagi. Jika masalah berlanjut, periksa koneksi API backend.</p>
            <button
              type="button"
              onClick={() => void authorsQuery.refetch()}
              className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const meta = data?.meta;
  const authors = data?.data ?? [];

  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-3">
        {summaryCards.map((item) => (
          <SummaryMetricCard key={item.label} label={item.label} value={item.value} helperText={item.helperText} />
        ))}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-black text-neutral-900 dark:text-white">Daftar Author</h2>
            <p className="text-sm text-neutral-500">Pantau performa author dan akses detail kontennya.</p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama atau email author"
              className="pl-8"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-neutral-100/80 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Nama Author</th>
                <th className="px-4 py-3 text-left font-semibold">Email</th>
                <th className="px-4 py-3 text-center font-semibold">Jumlah Post</th>
                <th className="px-4 py-3 text-left font-semibold">Tanggal Bergabung</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {authors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                    Belum ada data author yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                authors.map((author) => (
                  <tr key={author.id} className="border-t border-neutral-200 dark:border-white/10">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900 dark:text-neutral-100">{author.username}</p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">{author.email}</td>
                    <td className="px-4 py-3 text-center font-semibold text-neutral-700 dark:text-neutral-200">
                      {NUMBER_FORMAT.format(author.postCount)}
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                      {DATE_FORMAT.format(new Date(author.joinedAt))}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/authors/${author.id}`}
                        className="inline-flex rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
                      >
                        Lihat Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm">
            <p className="text-neutral-500">
              Halaman {meta.page} dari {meta.totalPages} (Total {NUMBER_FORMAT.format(meta.total)} author)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.page <= 1 || authorsQuery.isFetching}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="rounded-md border border-neutral-200 px-3 py-1.5 font-semibold text-neutral-700 disabled:opacity-40 dark:border-white/10 dark:text-neutral-200"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages || authorsQuery.isFetching}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-md border border-neutral-200 px-3 py-1.5 font-semibold text-neutral-700 disabled:opacity-40 dark:border-white/10 dark:text-neutral-200"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
