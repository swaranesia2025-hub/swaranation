import Link from 'next/link';
import AdsCard from '@/components/blog/AdsCard';
import { buildTagHref } from '@/lib/tag-utils';
import type { ApiAd, ApiPopularTag, ArticleSort } from '@/types/blog';

type TagPageSidebarProps = {
  popularTags: ApiPopularTag[];
  currentTagSlug: string;
  sort: ArticleSort;
  date?: string;
  ad?: ApiAd | null;
};

export default function TagPageSidebar({
  popularTags,
  currentTagSlug,
  sort,
  date,
  ad,
}: TagPageSidebarProps) {
  const topTags = popularTags.slice(0, 5);

  return (
    <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c1017]">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#0644C0] dark:text-[#3b82f6]">Tag Terpopuler</h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Berdasarkan jumlah artikel publish per tag.</p>

        <div className="mt-4 space-y-2">
          {topTags.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              Data tag populer belum tersedia.
            </p>
          ) : (
            topTags.map((tag, index) => {
              const isActive = tag.slug === currentTagSlug;

              return (
                <Link
                  key={tag.id}
                  href={buildTagHref(tag.slug, { sort, date })}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'border-[#0644C0] bg-[#0644C0]/10 text-[#0644C0] dark:border-[#3b82f6] dark:bg-[#3b82f6]/10 dark:text-[#3b82f6]'
                      : 'border-slate-200 text-slate-700 hover:border-[#0644C0]/40 hover:bg-[#f3f7ff] dark:border-slate-700 dark:text-slate-300 dark:hover:border-[#3b82f6]/40 dark:hover:bg-[#3b82f6]/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {index + 1}
                    </span>
                    #{tag.name}
                  </span>
                  <span className="text-xs font-semibold">{tag.postCount}</span>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {ad ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c1017]">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#0644C0] dark:text-[#3b82f6]">Sponsored</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Penempatan iklan aktif berdasarkan konfigurasi superadmin.</p>
          <div className="mt-3">
            <AdsCard
              title={ad.title}
              description={ad.description ?? undefined}
              href={ad.redirectUrl}
              ctaLabel="Kunjungi"
              image={ad.image}
              openInNewTab
            />
          </div>
        </section>
      ) : null}
    </aside>
  );
}
