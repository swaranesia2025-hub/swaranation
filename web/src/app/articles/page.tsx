
import type { Metadata } from 'next';
import Link from 'next/link';
import ScrollToTop from '@/components/ScrollToTop';
import ArticleListContainer from '@/components/blog/ArticleListContainer';
import ArticleListItem from '@/components/blog/ArticleListItem';
import ArticleSidebar from '@/components/blog/ArticleSidebar';
import Pagination from '@/components/blog/Pagination';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/skeleton';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { getArticles, getCategories } from '@/lib/api';
import { buildArticlesHref, normalizeArticleDateParam } from '@/lib/articles-query';
import { ArticleSort } from '@/types/blog';




export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Semua Artikel | urgenz.blog',
  description:
    'Jelajahi semua artikel urgenz.blog dengan fitur pencarian, filter kategori, dan pagination.',
};

type SearchParamsValue = string | string[] | undefined;

type ArticlesPageProps = {
  searchParams?: Promise<Record<string, SearchParamsValue>>;
};

function pickFirst(value: SearchParamsValue) {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

function parsePage(value: string) {
  const page = Number(value);

  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }

  return Math.floor(page);
}

function parseSort(value: string): ArticleSort {
  if (value === 'trending' || value === 'oldest') {
    return value;
  }

  return 'latest';
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};

  const search = pickFirst(resolvedSearchParams.search).trim();
  const category = pickFirst(resolvedSearchParams.category).trim();
  const sort = parseSort(pickFirst(resolvedSearchParams.sort));
  const date = normalizeArticleDateParam(pickFirst(resolvedSearchParams.date));
  const page = parsePage(pickFirst(resolvedSearchParams.page));
  const limit = 9;

  try {
    const [categories, postsResponse] = await Promise.all([
      getCategories(),
      getArticles({
        page,
        limit,
        search,
        category,
        sort,
        date,
      }),
    ]);

    const hasResult = postsResponse.data.length > 0;
    const resetHref = date ? buildArticlesHref({ search, category, sort }) : '/articles';
    const resetLabel = date ? 'Reset filter tanggal' : 'Lihat semua artikel';

    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <ScrollToTop />
        <Navbar />

        <main className="py-8 sm:py-10">
          <Container>
            {/* <NewsTicker posts={trendingPosts} /> */}

            <section className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-3xl">
                <h1 className="font-bold text-3xl text-slate-900 dark:text-white sm:text-4xl">
                  Index Berita
                </h1>
              </div>
            </section>

            <div className="flex flex-col-reverse lg:grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8 mt-8">
              <ArticleListContainer
                fallback={
                  <div className="flex flex-col gap-6">
                    <div className="space-y-5">
                      {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900">
                          <div className="grid gap-4 md:grid-cols-[280px_minmax(0,1fr)]">
                            <Skeleton className="h-40 rounded-xl" />
                            <div className="space-y-3">
                              <Skeleton className="h-4 w-40" />
                              <Skeleton className="h-7 w-full" />
                              <Skeleton className="h-7 w-4/5" />
                              <Skeleton className="h-5 w-full" />
                              <Skeleton className="h-5 w-3/4" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                }
              >
                <div className="flex flex-col gap-6">
                  {hasResult ? (
                    <div className="space-y-5">
                      {postsResponse.data.map((post) => (
                        <ArticleListItem key={post.id} post={post} />
                      ))}
                    </div>
                  ) : (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-white/15 dark:bg-neutral-900">
                      <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Tidak ada artikel ditemukan</h2>
                      <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                        {date
                          ? 'Tidak ada artikel yang terbit pada tanggal ini. Coba pilih tanggal lain atau reset filter tanggal.'
                          : 'Coba ubah kata kunci pencarian atau pilih kategori lain.'}
                      </p>
                      <Button asChild className="mt-4 rounded-full px-5">
                        <Link href={resetHref}>{resetLabel}</Link>
                      </Button>
                    </section>
                  )}

                  <Pagination
                    currentPage={postsResponse.meta.page}
                    totalPages={Math.max(1, postsResponse.meta.totalPages)}
                    search={search}
                    category={category}
                    sort={sort}
                    date={date}
                  />
                </div>
              </ArticleListContainer>

              <div>
                <ArticleSidebar
                  search={search}
                  category={category}
                  sort={sort}
                  date={date}
                  categories={categories}
                />
              </div>
            </div>
          </Container>
        </main>

        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  } catch {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <ScrollToTop />
        <Navbar />
        <main className="py-16">
          <Container>
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900">
              <h1 className="text-2xl text-slate-900 dark:text-white">
                Gagal memuat artikel
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                Server sedang sibuk. Coba refresh halaman beberapa saat lagi.
              </p>
            </div>
          </Container>
        </main>
        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  }
}
