'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { authorsApi } from '@/lib/api';
import SummaryMetricCard from '@/components/superadmin/SummaryMetricCard';
import TableSkeleton from '@/components/superadmin/TableSkeleton';
import PostStatusBadge from '@/components/superadmin/PostStatusBadge';
import { Skeleton } from '@/components/ui/skeleton';

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');
const DATE_FORMAT = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });

type PostFilterStatus = '' | 'PUBLISHED' | 'DRAFT';

export default function AdminAuthorDetailPage() {
  const params = useParams<{ authorId: string }>();
  const authorId = Array.isArray(params.authorId) ? params.authorId[0] : params.authorId;

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PostFilterStatus>('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const authorPostsQuery = useQuery({
    queryKey: ['superadmin-author-posts', authorId, page, limit, search, status],
    queryFn: async () => {
      const response = await authorsApi.getAuthorPosts(authorId, {
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      });
      return response.data;
    },
    enabled: Boolean(authorId),
    placeholderData: (previousData) => previousData,
  });

  const data = authorPostsQuery.data;

  const summaryCards = useMemo(
    () => [
      {
        label: 'Total Post',
        value: NUMBER_FORMAT.format(data?.summary.totalPosts ?? 0),
      },
      {
        label: 'Published',
        value: NUMBER_FORMAT.format(data?.summary.publishedPosts ?? 0),
      },
      {
        label: 'Draft',
        value: NUMBER_FORMAT.format(data?.summary.draftPosts ?? 0),
      },
    ],
    [data],
  );

  if (authorPostsQuery.isLoading && !data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-24 rounded-2xl bg-neutral-200 dark:bg-white/10" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
          <Skeleton className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
        </div>
        <TableSkeleton rows={7} cols={5} />
      </div>
    );
  }

  if (authorPostsQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5" />
          <div>
            <h2 className="text-base font-bold">Gagal memuat detail author</h2>
            <p className="mt-1 text-sm">Periksa kembali author atau koneksi backend, lalu coba lagi.</p>
            <button
              type="button"
              onClick={() => void authorPostsQuery.refetch()}
              className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const posts = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <Link
              href="/admin/authors"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#22c1d6] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Daftar Author
            </Link>
            <h1 className="mt-2 text-2xl font-black text-neutral-900 dark:text-white">{data?.author.username}</h1>
            <p className="text-sm text-neutral-500">{data?.author.email}</p>
            <p className="mt-1 text-xs text-neutral-500">
              Bergabung {data?.author.joinedAt ? DATE_FORMAT.format(new Date(data.author.joinedAt)) : '-'}
            </p>
          </div>

          <div className="inline-flex rounded-full bg-[#22c1d6]/10 px-3 py-1.5 text-xs font-semibold text-[#22c1d6]">
            AUTHOR PROFILE
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {summaryCards.map((item) => (
          <SummaryMetricCard key={item.label} label={item.label} value={item.value} />
        ))}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-black text-neutral-900 dark:text-white">Daftar Post Author</h2>
            <p className="text-sm text-neutral-500">Monitor semua artikel yang dibuat oleh author ini.</p>
          </div>

          <div className="flex w-full gap-2 md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari judul post"
                className="pl-8"
              />
            </div>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as PostFilterStatus)}
              className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-sm dark:border-white/10 dark:bg-neutral-900"
            >
              <option value="">Semua Status</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-neutral-100/80 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Judul Post</th>
                <th className="px-4 py-3 text-left font-semibold">Tanggal Publish</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Views</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                    Belum ada post yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post.id} className="border-t border-neutral-200 dark:border-white/10">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900 dark:text-neutral-100">{post.title}</p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                      {post.publishedAt ? DATE_FORMAT.format(new Date(post.publishedAt)) : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PostStatusBadge status={post.status} />
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-neutral-700 dark:text-neutral-200">
                      {NUMBER_FORMAT.format(post.views)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/article/${post.slug}`}
                        className="inline-flex rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
                      >
                        Lihat Artikel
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
              Halaman {meta.page} dari {meta.totalPages} (Total {NUMBER_FORMAT.format(meta.total)} post)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.page <= 1 || authorPostsQuery.isFetching}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="rounded-md border border-neutral-200 px-3 py-1.5 font-semibold text-neutral-700 disabled:opacity-40 dark:border-white/10 dark:text-neutral-200"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages || authorPostsQuery.isFetching}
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
