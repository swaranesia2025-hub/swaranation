'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import ArticleListItem from '@/components/blog/ArticleListItem';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { getCategories, getTrendingPosts, interactionApi } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiCategory, ApiPost, ApiPostListResponse } from '@/types/blog';

type SidebarData = {
  trending: ApiPost[];
  categories: ApiCategory[];
};

function parsePage(value: string | null) {
  const page = Number(value ?? '1');

  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }

  return Math.floor(page);
}

function buildSavedHref(page: number) {
  if (page <= 1) {
    return '/saved';
  }

  return `/saved?page=${page}`;
}

export default function SavedPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, openAuthModal } = useAuthStore();

  const currentPage = parsePage(searchParams.get('page'));
  const limit = 9;

  const savedQuery = useQuery({
    queryKey: ['saved-posts', currentPage],
    queryFn: async () => {
      const response = await interactionApi.getMyBookmarks({
        page: currentPage,
        limit,
      });

      return response.data as ApiPostListResponse;
    },
    enabled: isAuthenticated,
  });

  const sidebarQuery = useQuery({
    queryKey: ['saved-sidebar'],
    queryFn: async (): Promise<SidebarData> => {
      const [trending, categories] = await Promise.all([getTrendingPosts(5), getCategories()]);

      return {
        trending,
        categories: categories.slice(0, 8),
      };
    },
  });

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      openAuthModal('login');
      router.replace('/');
    }
  }, [isAuthLoading, isAuthenticated, openAuthModal, router]);

  if (isAuthLoading || (isAuthenticated && savedQuery.isPending)) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-8 sm:py-10">
          <Container>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-5">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-900" />
                ))}
              </div>
              <div className="h-96 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-900" />
            </div>
          </Container>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const posts = savedQuery.data?.data ?? [];
  const meta = savedQuery.data?.meta;
  const trending = sidebarQuery.data?.trending ?? [];
  const categories = sidebarQuery.data?.categories ?? [];
  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main className="py-8 sm:py-10">
        <Container>
          <section className="mb-6">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Artikel Tersimpan</h1>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-neutral-400">
              Semua artikel favorit Anda ada di sini. Simpan yang penting, lanjut baca kapan saja.
            </p>
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex flex-col gap-6">
              {savedQuery.isError ? (
                <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Gagal memuat artikel tersimpan</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                    Coba refresh halaman beberapa saat lagi.
                  </p>
                </section>
              ) : posts.length > 0 ? (
                <div className="space-y-5">
                  {posts.map((post) => (
                    <ArticleListItem key={post.id} post={post} />
                  ))}
                </div>
              ) : (
                <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-white/15 dark:bg-neutral-900">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Belum ada artikel tersimpan</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                    Simpan artikel dari halaman utama agar daftar bacaan Anda selalu siap.
                  </p>
                  <Link
                    href="/articles"
                    className="mt-4 inline-flex rounded-full bg-[#0644C0] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
                  >
                    Jelajahi Artikel
                  </Link>
                </section>
              )}

              {meta && totalPages > 1 ? (
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-white/10 dark:bg-neutral-900">
                  <span className="font-medium text-slate-600 dark:text-neutral-400">
                    Halaman {meta.page} dari {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    {meta.page > 1 ? (
                      <Link
                        href={buildSavedHref(meta.page - 1)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Sebelumnya
                      </Link>
                    ) : (
                      <span className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-400">
                        Sebelumnya
                      </span>
                    )}

                    {meta.page < totalPages ? (
                      <Link
                        href={buildSavedHref(meta.page + 1)}
                        className="rounded-lg bg-[#0644C0] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[#08399f]"
                      >
                        Berikutnya
                      </Link>
                    ) : (
                      <span className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-400">
                        Berikutnya
                      </span>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <aside className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-neutral-900">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Artikel Terpopuler</h2>

                {sidebarQuery.isPending ? (
                  <div className="mt-4 space-y-3">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={index} className="h-10 animate-pulse rounded bg-slate-100 dark:bg-neutral-800" />
                    ))}
                  </div>
                ) : trending.length > 0 ? (
                  <ul className="mt-4 space-y-3">
                    {trending.map((post) => (
                      <li key={post.id}>
                        <Link
                          href={`/posts/${post.slug}`}
                          className="block rounded-lg border border-transparent px-2 py-1 transition-colors hover:border-slate-200 hover:bg-slate-50"
                        >
                          <p className="line-clamp-2 text-sm font-semibold text-slate-800 dark:text-neutral-200">{post.title}</p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-500">{post._count.likes} suka</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-slate-500 dark:text-neutral-500">Belum ada data populer.</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-neutral-900">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Rekomendasi Kategori</h2>

                {sidebarQuery.isPending ? (
                  <div className="mt-4 space-y-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div key={index} className="h-8 animate-pulse rounded bg-slate-100 dark:bg-neutral-800" />
                    ))}
                  </div>
                ) : categories.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        href={`/articles?category=${encodeURIComponent(category.slug)}`}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0644C0]/30 hover:bg-blue-50 hover:text-[#0644C0]"
                      >
                        {category.name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500 dark:text-neutral-500">Belum ada kategori tersedia.</p>
                )}
              </div>
            </aside>
          </div>
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
