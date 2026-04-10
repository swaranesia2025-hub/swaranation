import type { Metadata } from 'next';
import Link from 'next/link';
import ArticleListItem from '@/components/blog/ArticleListItem';
import Pagination from '@/components/blog/Pagination';
import TagPageSidebar from '@/components/blog/TagPageSidebar';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { getArticlesByTag, getPopularTags, getPublicAdByPlacement, getTagBySlug } from '@/lib/api';
import { normalizeArticleDateParam } from '@/lib/articles-query';
import { ArticleSort } from '@/types/blog';

export const revalidate = 60;

type SearchParamsValue = string | string[] | undefined;

type TagPageParams = {
  slug: string;
};

type TagPageProps = {
  params: Promise<TagPageParams>;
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

function buildTagHref(
  slug: string,
  query: {
    page?: number;
    search?: string;
    sort?: ArticleSort;
    date?: string;
  } = {},
) {
  const params = new URLSearchParams();
  const page = Math.max(1, Math.floor(query.page ?? 1));

  if (page > 1) {
    params.set('page', String(page));
  }

  if (query.search?.trim()) {
    params.set('search', query.search.trim());
  }

  if (query.sort && query.sort !== 'latest') {
    params.set('sort', query.sort);
  }

  const normalizedDate = normalizeArticleDateParam(query.date);
  if (normalizedDate) {
    params.set('date', normalizedDate);
  }

  const encodedSlug = encodeURIComponent(slug);
  const serialized = params.toString();

  return serialized ? `/tags/${encodedSlug}?${serialized}` : `/tags/${encodedSlug}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<TagPageParams>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug);
  const tag = await getTagBySlug(slug).catch(() => null);

  if (!tag) {
    return {
      title: 'Tag tidak ditemukan | urgenz.blog',
      description: 'Tag yang kamu cari tidak tersedia atau sudah dihapus.',
    };
  }

  return {
    title: `Tag ${tag.name} | urgenz.blog`,
    description: `Kumpulan artikel urgenz.blog dengan tag ${tag.name}.`,
  };
}

export default async function TagPostsPage({ params, searchParams }: TagPageProps) {
  const fallbackSearchParams: Record<string, SearchParamsValue> = {};
  const [resolvedParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve(fallbackSearchParams),
  ]);

  const routeSlug = decodeURIComponent(resolvedParams.slug);
  const search = pickFirst(resolvedSearchParams.search).trim();
  const sort = parseSort(pickFirst(resolvedSearchParams.sort));
  const date = normalizeArticleDateParam(pickFirst(resolvedSearchParams.date));
  const page = parsePage(pickFirst(resolvedSearchParams.page));
  const limit = 9;

  try {
    const [response, popularTags, tagPageAd] = await Promise.all([
      getArticlesByTag(routeSlug, {
        page,
        limit,
        search,
        sort,
        date,
      }),
      getPopularTags(5),
      getPublicAdByPlacement('tag_page').catch(() => null),
    ]);

    const hasResult = response.data.length > 0;

    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />

        <main className="py-8 sm:py-10">
          <Container>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div>
                  <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-neutral-950 sm:p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0644C0] dark:text-[#3b82f6]">Tag</p>
                  <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-neutral-200 sm:text-4xl">#{response.tag.name}</h1>
                  <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                    {response.tag.postCount.toLocaleString('id-ID')} artikel terindeks untuk topik ini.
                  </p>

                  <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <form
                      action={`/tags/${encodeURIComponent(response.tag.slug)}`}
                      method="get"
                      className="flex w-full max-w-xl rounded-md bg-slate-100 p-1 dark:bg-neutral-800"
                    >
                      <input
                        type="search"
                        name="search"
                        defaultValue={search}
                        placeholder="Cari di dalam tag ini..."
                        className="h-9 flex-1 bg-transparent px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-neutral-300 dark:placeholder:text-slate-500"
                      />
                      {sort !== 'latest' ? <input type="hidden" name="sort" value={sort} /> : null}
                      {date ? <input type="hidden" name="date" value={date} /> : null}
                      <button
                        type="submit"
                        className="h-9 rounded-md bg-[#0644C0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
                      >
                        Cari
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={buildTagHref(response.tag.slug, { search, sort: 'latest', date })}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          sort === 'latest'
                            ? 'border-[#0644C0] bg-[#0644C0] text-white dark:border-[#3b82f6] dark:bg-[#3b82f6]'
                            : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0] dark:border-white/10 dark:text-neutral-300 dark:hover:border-[#3b82f6] dark:hover:text-[#3b82f6]'
                        }`}
                      >
                        Terbaru
                      </Link>
                      <Link
                        href={buildTagHref(response.tag.slug, { search, sort: 'trending', date })}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          sort === 'trending'
                            ? 'border-[#0644C0] bg-[#0644C0] text-white dark:border-[#3b82f6] dark:bg-[#3b82f6]'
                            : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0] dark:border-white/10 dark:text-neutral-300 dark:hover:border-[#3b82f6] dark:hover:text-[#3b82f6]'
                        }`}
                      >
                        Populer
                      </Link>
                      <Link
                        href={buildTagHref(response.tag.slug, { search, sort: 'oldest', date })}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          sort === 'oldest'
                            ? 'border-[#0644C0] bg-[#0644C0] text-white dark:border-[#3b82f6] dark:bg-[#3b82f6]'
                            : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0] dark:border-white/10 dark:text-neutral-300 dark:hover:border-[#3b82f6] dark:hover:text-[#3b82f6]'
                        }`}
                      >
                        Terlama
                      </Link>
                    </div>
                  </div>
                </section>

                {hasResult ? (
                  <>
                    <div className="space-y-5">
                      {response.data.map((post) => (
                        <ArticleListItem key={post.id} post={post} />
                      ))}
                    </div>

                    <Pagination
                      currentPage={response.meta.page}
                      totalPages={Math.max(1, response.meta.totalPages)}
                      search={search}
                      category=""
                      sort={sort}
                      date={date}
                      buildHref={({ page: nextPage, search: nextSearch, sort: nextSort, date: nextDate }) =>
                        buildTagHref(response.tag.slug, {
                          page: nextPage,
                          search: nextSearch,
                          sort: nextSort,
                          date: nextDate,
                        })
                      }
                    />
                  </>
                ) : (
                    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-white/10 dark:bg-neutral-950">
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-neutral-200">Belum ada artikel untuk tag ini</h2>
                    <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                      Coba ubah kata kunci pencarian atau lihat daftar artikel lainnya.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      <Button asChild className="rounded-full px-5">
                        <Link href={buildTagHref(response.tag.slug)}>Reset hasil</Link>
                      </Button>
                      <Button asChild variant="outline" className="rounded-full px-5">
                        <Link href="/articles">Lihat semua artikel</Link>
                      </Button>
                    </div>
                  </section>
                )}
              </div>

              <TagPageSidebar
                popularTags={popularTags}
                currentTagSlug={response.tag.slug}
                sort={sort}
                date={date}
                ad={tagPageAd}
              />
            </div>
          </Container>
        </main>

        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  } catch {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-16">
          <Container>
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-950">
              <h1 className="text-2xl text-slate-900 dark:text-neutral-200">Tag tidak ditemukan</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                Tag yang kamu akses belum tersedia atau sudah tidak aktif.
              </p>
              <Button asChild className="mt-4 rounded-full px-5">
                <Link href="/articles">Kembali ke semua artikel</Link>
              </Button>
            </div>
          </Container>
        </main>
        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  }
}
