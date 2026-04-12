'use client';

import type { AxiosError } from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { profileApi, type ProfilePostItem, type ProfilePostListResponse } from '@/lib/api';
import { isSuperadmin } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

const PAGE_SIZE = 10;

// Omit unused formatViewCount

function mapAxiosMessage(error: unknown): string {
  const axiosError = error as AxiosError<{ message?: string | string[] }>;

  if (axiosError.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke API. Pastikan backend aktif dan CORS origin frontend sudah diizinkan.';
  }

  const payloadMessage = axiosError.response?.data?.message;

  if (Array.isArray(payloadMessage) && payloadMessage.length > 0) {
    return payloadMessage[0];
  }

  if (typeof payloadMessage === 'string' && payloadMessage.trim()) {
    return payloadMessage;
  }

  return 'Terjadi kesalahan. Silakan coba lagi.';
}

export default function AuthorMyArticlesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, openAuthModal } = useAuthStore();

  const [items, setItems] = useState<ProfilePostItem[]>([]);
  const [meta, setMeta] = useState<ProfilePostListResponse['meta'] | null>(null);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthor = useMemo(
    () => String(user?.role ?? '').toUpperCase() === 'AUTHOR',
    [user?.role],
  );

  const applyPostsResponse = (payload: ProfilePostListResponse) => {
    setItems(payload.data ?? []);
    setMeta(payload.meta ?? null);
    setPage(payload.meta?.page ?? 1);
  };

  const loadPosts = async ({
    nextPage = 1,
    nextSearch = search,
  }: {
    nextPage?: number;
    nextSearch?: string;
  } = {}) => {
    setFetching(true);
    try {
      const response = await profileApi.getMyPosts({
        page: nextPage,
        limit: PAGE_SIZE,
        search: nextSearch.trim() || undefined,
      });

      applyPostsResponse(response.data);
      return response.data;
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace('/');
      openAuthModal('login');
      return;
    }

    if (!isAuthor) {
      if (isSuperadmin(user?.role)) {
        router.replace('/admin');
        return;
      }

      router.replace('/profile');
      return;
    }

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await loadPosts({ nextPage: 1, nextSearch: '' });
        setSearch('');
        setSearchInput('');
        applyPostsResponse(response);
      } catch (loadError) {
        setError(mapAxiosMessage(loadError));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [isAuthenticated, isAuthor, isLoading, openAuthModal, router, user?.role]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchInput.trim();

    try {
      setError(null);
      setSearch(nextSearch);
      await loadPosts({ nextPage: 1, nextSearch });
    } catch (searchError) {
      setError(mapAxiosMessage(searchError));
    }
  };

  const clearSearch = async () => {
    try {
      setError(null);
      setSearch('');
      setSearchInput('');
      await loadPosts({ nextPage: 1, nextSearch: '' });
    } catch (clearError) {
      setError(mapAxiosMessage(clearError));
    }
  };

  const handlePageChange = async (nextPage: number) => {
    if (!meta) {
      return;
    }

    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === page) {
      return;
    }

    try {
      setError(null);
      await loadPosts({ nextPage, nextSearch: search });
    } catch (pageError) {
      setError(mapAxiosMessage(pageError));
    }
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e6eefc_0%,_#f8fafc_42%,_#eef4fb_100%)] text-slate-900 dark:bg-none dark:bg-neutral-950 dark:text-neutral-100">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
          <div className="mb-8 space-y-3">
            <div className="h-3 w-36 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-10 w-72 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          </div>

          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] dark:border-white/10 dark:bg-neutral-900 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="h-7 w-40 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
            </div>
            <div className="mb-4 h-10 w-full max-w-sm animate-pulse rounded-xl bg-slate-200 dark:bg-neutral-800" />
            <div className="space-y-2 rounded-2xl border border-slate-200 p-3 dark:border-white/10">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-neutral-800" />
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (!isAuthenticated || !isAuthor) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e6eefc_0%,_#f8fafc_42%,_#eef4fb_100%)] text-slate-900 dark:bg-none dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#3d63b9]">Author Workspace</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Artikel Saya
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-neutral-400">
              Kelola daftar artikel Anda dengan pencarian judul, pagination, dan akses cepat ke detail artikel.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="rounded-full px-5">
              <Link href="/dashboard">Kembali ke Dashboard</Link>
            </Button>
            <Button asChild className="rounded-full px-5">
              <Link href="/dashboard/posts">Tulis Artikel</Link>
            </Button>
          </div>
        </div>

        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] dark:border-white/10 dark:bg-neutral-900 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Daftar Artikel</h2>
            <p className="text-xs text-slate-500 dark:text-neutral-400">{meta?.total ?? items.length} artikel ditemukan</p>
          </div>

          <form onSubmit={(event) => void handleSearch(event)} className="mb-4 flex flex-wrap items-center gap-2">
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari judul artikel..."
              className="h-9 w-full rounded-xl border-slate-200 md:max-w-sm dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-100"
              disabled={fetching}
            />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="h-9 px-4"
              disabled={fetching}
            >
              Cari
            </Button>
            {search ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-3 text-slate-600 dark:text-neutral-300"
                onClick={() => void clearSearch()}
                disabled={fetching}
              >
                Reset
              </Button>
            ) : null}
            {search ? <p className="text-xs text-slate-500 dark:text-neutral-400">Filter aktif: "{search}"</p> : null}
          </form>

          {error ? (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10">
            <table className="w-full text-sm">
              <thead className="bg-transparent text-slate-700 dark:text-neutral-300">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Post</th>
                  <th className="px-4 py-3 text-left font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  
                  <th className="px-4 py-3 text-left font-semibold">Komentar</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {fetching ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={`skeleton-${index}`} className="border-t border-slate-200 dark:border-white/10">
                      <td className="px-4 py-3" colSpan={6}>
                        <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-neutral-800" />
                      </td>
                    </tr>
                  ))
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-neutral-400">
                      {search ? 'Tidak ada artikel yang cocok dengan pencarian judul.' : 'Belum ada artikel.'}
                    </td>
                  </tr>
                ) : (
                  items.map((post) => (
                    <tr key={post.id} className="border-t border-slate-200 dark:border-white/10">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-slate-900 dark:text-neutral-100">{post.title}</p>
                        <p className="text-xs text-slate-500 dark:text-neutral-400">/{post.slug}</p>
                      </td>
                      <td className="px-4 py-3 align-top text-slate-700 dark:text-neutral-300">{post.category?.name ?? '-'}</td>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                            post.status === 'PUBLISHED'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : 'bg-amber-500/10 text-amber-600'
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      
                      <td className="px-4 py-3 align-top">{post._count.comments}</td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex justify-end gap-2">
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                          >
                            <Link href={`/dashboard/posts?id=${post.id}`}>
                              Edit
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                          >
                            <a href={`/preview/${post.id}`} target="_blank" rel="noreferrer">
                              Preview
                            </a>
                          </Button>
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-md px-2 text-xs"
                          >
                            <a href={`/posts/${post.slug}`} target="_blank" rel="noreferrer">
                              Lihat
                            </a>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-neutral-400">
              <p>
                Halaman {meta.page} dari {meta.totalPages} | Menampilkan {items.length} dari {meta.total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-3"
                  disabled={fetching || meta.page <= 1}
                  onClick={() => void handlePageChange(meta.page - 1)}
                >
                  Prev
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-3"
                  disabled={fetching || meta.page >= meta.totalPages}
                  onClick={() => void handlePageChange(meta.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
