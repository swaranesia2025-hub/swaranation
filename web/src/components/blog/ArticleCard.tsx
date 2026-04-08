import Image from 'next/image';
import Link from 'next/link';

export type ArticleCardData = {
  id: string;
  title: string;
  href: string;
  thumbnail?: string | null;
  category?: string;
  excerpt?: string;
  publishedAt?: string;
};

type ArticleCardProps = {
  article: ArticleCardData;
  className?: string;
};

const FALLBACK_THUMBNAIL = 'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog';

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  tech:      { bg: 'bg-blue-50',   text: 'text-blue-700' },
  business:  { bg: 'bg-amber-50',  text: 'text-amber-700' },
  lifestyle: { bg: 'bg-emerald-50',text: 'text-emerald-700' },
  culture:   { bg: 'bg-purple-50', text: 'text-purple-700' },
  news:      { bg: 'bg-rose-50',   text: 'text-rose-700' },
  mma:       { bg: 'bg-orange-50', text: 'text-orange-700' },
};

function getCategoryColor(category?: string) {
  if (!category) return { bg: 'bg-slate-100', text: 'text-slate-600' };
  const key = category.toLowerCase();
  return CATEGORY_COLORS[key] ?? { bg: 'bg-indigo-50', text: 'text-indigo-700' };
}

/**
 * ArticleCard — premium blog post card with explicit colors,
 * hover animations, and gradient image overlay.
 */
export function ArticleCard({ article, className }: ArticleCardProps) {
  const { bg, text } = getCategoryColor(article.category);

  return (
    <Link
      href={article.href}
      className={[
        'group flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-neutral-900',
        'border border-slate-200/70 dark:border-neutral-800',
        'shadow-sm transition-all duration-300',
        'hover:-translate-y-1 hover:shadow-xl hover:border-slate-300 dark:hover:border-blue-500/50',
        className ?? '',
      ].join(' ')}
    >
      {/* ── Thumbnail ─────────────────────────────────── */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-neutral-800 shrink-0">
        <Image
          src={article.thumbnail || FALLBACK_THUMBNAIL}
          alt={article.title}
          fill
          loading="lazy"
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Subtle gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Category badge — pinned onto the image */}
        {article.category && (
          <span
            className={[
              'absolute bottom-3 left-3 inline-flex items-center rounded-full px-2.5 py-0.5',
              'text-[10px] font-bold uppercase tracking-widest',
              'shadow-sm backdrop-blur-sm',
              bg, text,
            ].join(' ')}
          >
            {article.category}
          </span>
        )}
      </div>

      {/* ── Content ───────────────────────────────────── */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* Published date */}
        {article.publishedAt && (
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tracking-wide">
            {article.publishedAt}
          </p>
        )}

        {/* Title */}
        <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 dark:text-white transition-colors duration-200 group-hover:text-blue-700 dark:group-hover:text-blue-400">
          {article.title}
        </h3>

        {/* Excerpt */}
        {article.excerpt && (
          <p className="line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400 mt-0.5">
            {article.excerpt}
          </p>
        )}

        {/* Read more cue */}
        <span className="mt-auto pt-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          Baca artikel →
        </span>
      </div>
    </Link>
  );
}
