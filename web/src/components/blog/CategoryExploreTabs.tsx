'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArticleCard } from '@/components/blog/ArticleCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getExploreArticles } from '@/lib/api';
import { extractTextFromContent, formatRelativeDate } from '@/lib/blog-mappers';
import { ApiCategory } from '@/types/blog';

const MAX_PREFETCH_CATEGORY = 2;

type CategoryExploreTabsProps = {
  categories: ApiCategory[];
  articleLimit?: number;
};

type ExploreTab = {
  id: string;
  name: string;
  slug: string;
  count?: number;
};

function getCategoryCount(category: ApiCategory) {
  return category.postCount ?? category._count?.posts ?? 0;
}

export default function CategoryExploreTabs({
  categories,
  articleLimit = 5,
}: CategoryExploreTabsProps) {
  const queryClient = useQueryClient();
  const [activeCategory, setActiveCategory] = useState('all');

  const tabs = useMemo<ExploreTab[]>(() => {
    const uniqueTabs = new Map<string, ExploreTab>();

    for (const category of categories) {
      uniqueTabs.set(category.slug, {
        id: category.id,
        name: category.name,
        slug: category.slug,
        count: getCategoryCount(category),
      });
    }

    return [
      {
        id: 'all',
        name: 'Semua',
        slug: 'all',
      },
      ...Array.from(uniqueTabs.values()),
    ];
  }, [categories]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.slug === activeCategory)) {
      setActiveCategory('all');
    }
  }, [activeCategory, tabs]);

  const query = useQuery({
    queryKey: ['articles', activeCategory, articleLimit],
    queryFn: ({ signal }) =>
      getExploreArticles(
        {
          category: activeCategory === 'all' ? undefined : activeCategory,
          limit: articleLimit,
        },
        signal,
      ),
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    const tabsToPrefetch = tabs
      .filter((tab) => tab.slug !== 'all' && tab.slug !== activeCategory)
      .slice(0, MAX_PREFETCH_CATEGORY);

    if (tabsToPrefetch.length === 0) {
      return;
    }

    const prefetch = () => {
      tabsToPrefetch.forEach((tab) => {
        void queryClient.prefetchQuery({
          queryKey: ['articles', tab.slug, articleLimit],
          queryFn: ({ signal }) =>
            getExploreArticles(
              {
                category: tab.slug,
                limit: articleLimit,
              },
              signal,
            ),
          staleTime: 60 * 1000,
        });
      });
    };

    const win = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    let handle: number;

    if (win.requestIdleCallback) {
      handle = win.requestIdleCallback(() => {
        prefetch();
      });

      return () => {
        if (win.cancelIdleCallback) {
          win.cancelIdleCallback(handle);
        }
      };
    }

    handle = window.setTimeout(prefetch, 450);
    return () => window.clearTimeout(handle);
  }, [activeCategory, articleLimit, queryClient, tabs]);

  const articles = query.data?.data ?? [];

  return (
    <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="overflow-x-auto">
          <TabsList className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground w-max sm:w-auto">
            {tabs.map((tab) => (
              <TabsTrigger 
                key={tab.id} 
                value={tab.slug}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-white data-[active]:text-slate-900 data-[active]:shadow-sm"
              >
                <span>{tab.name}</span>
                {typeof tab.count === 'number' ? (
                  <span className="ml-1.5 flex size-4 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                    {tab.count}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <Link
          href={activeCategory === 'all' ? '/articles' : `/articles?category=${encodeURIComponent(activeCategory)}`}
          className="text-sm font-medium text-primary hover:underline"
        >
          Lihat Semua &rarr;
        </Link>
      </div>

      {tabs.map((tab) => {
        return (
          <TabsContent
            key={tab.id}
            value={tab.slug}
            className="mt-4 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {query.isLoading ? <ArticleGridSkeleton count={articleLimit} /> : null}

            {query.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p>Gagal memuat artikel kategori ini.</p>
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="mt-2 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  Coba lagi
                </button>
              </div>
            ) : null}

            {!query.isLoading && !query.isError && articles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-neutral-900/50 dark:text-neutral-400">
                Belum ada artikel untuk kategori ini.
              </div>
            ) : null}

            {!query.isLoading && !query.isError && articles.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.map((article) => {
                  const publishedAt = article.publishedAt ?? article.createdAt;
                  const categoryLabel =
                    article.category?.name ?? article.categories[0]?.name ?? 'Umum';

                  return (
                    <ArticleCard
                      key={article.id}
                      article={{
                        id: article.id,
                        title: article.title,
                        href: `/posts/${article.slug}`,
                        thumbnail: article.thumbnailUrl,
                        category: categoryLabel,
                        excerpt: extractTextFromContent(article.excerpt ?? ''),
                        publishedAt: formatRelativeDate(publishedAt)
                      }}
                    />
                  );
                })}
              </div>
            ) : null}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}

function ArticleGridSkeleton({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-neutral-900/50"
        >
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="mt-4 h-4 w-24" />
          <Skeleton className="mt-3 h-6 w-full" />
          <Skeleton className="mt-2 h-6 w-11/12" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}
