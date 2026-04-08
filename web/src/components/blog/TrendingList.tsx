import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatRelativeDate } from '@/lib/blog-mappers';
import { TrendingPost } from '@/types/blog';

type TrendingListProps = {
  posts: TrendingPost[];
};

function formatViews(views: number) {
  if (views >= 1000) {
    const compactViews = (views / 1000).toFixed(1).replace(/\.0$/, '');
    return `${compactViews}k`;
  }

  return String(views);
}

export default function TrendingList({ posts }: TrendingListProps) {
  const [topPost, ...otherPosts] = posts;

  return (
    <aside className="relative overflow-hidden rounded-3xl border border-[#ccdaff] bg-white dark:border-neutral-800 dark:bg-neutral-900 p-5 shadow-[0_12px_28px_-20px_rgba(6,68,192,0.55)] dark:shadow-none sm:p-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#edf3ff] dark:from-[#0644C0]/10 to-transparent" />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Populer Minggu Ini</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">Pilihan paling banyak dibaca oleh komunitas</p>
          </div>
          <Badge
            variant="secondary"
            className="shrink-0 border border-[#c8d9ff] bg-[#eaf1ff] text-[#0644C0] dark:border-[#0644C0]/30 dark:bg-[#0644C0]/20 dark:text-blue-300"
          >
            Trending
          </Badge>
        </div>

        {topPost ? (
          <article className="mt-5 overflow-hidden rounded-2xl border border-[#d8e5ff] bg-[#f8fbff] dark:border-neutral-800 dark:bg-neutral-950">
            <Link href={topPost.href} className="group block">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-neutral-800">
                <Image
                  src={topPost.thumbnail}
                  alt={topPost.title}
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 320px"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/95 px-2 text-xs font-bold text-[#0644C0] shadow-sm">
                  1
                </span>
              </div>
            </Link>

            <div className="space-y-3 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-neutral-400">
                <Badge variant="outline" className="border-slate-300/90 bg-white text-slate-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                  {topPost.category}
                </Badge>
                <span>{formatRelativeDate(topPost.publishedAt)}</span>
              </div>

              <Link
                href={topPost.href}
                className="block text-base font-semibold leading-snug text-slate-900 transition-colors hover:text-[#0644C0] dark:text-white dark:hover:text-blue-400"
              >
                {topPost.title}
              </Link>

              <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                {formatViews(topPost.views)} kali dibaca
              </p>
            </div>
          </article>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-950 p-5 text-sm text-slate-500 dark:text-neutral-400">
            Belum ada artikel populer pekan ini.
          </div>
        )}

        {otherPosts.length > 0 ? (
          <ol className="mt-4 space-y-3">
            {otherPosts.map((post, index) => (
              <li key={post.id}>
                <Link
                  href={post.href}
                  className="group/item flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-all duration-200 hover:border-[#bfd1ff] hover:bg-[#f8fbff] dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600 dark:hover:bg-neutral-800"
                >
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#e8f0ff] px-2 text-xs font-bold text-[#0644C0] dark:bg-[#0644C0]/20 dark:text-blue-300">
                    {index + 2}
                  </span>

                  <div className="min-w-0 space-y-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-800 transition-colors group-hover/item:text-[#0644C0] dark:text-neutral-200 dark:group-hover/item:text-blue-400">
                      {post.title}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-neutral-400">
                      <span className="truncate">{post.category}</span>
                      <span aria-hidden="true">•</span>
                      <span>{formatRelativeDate(post.publishedAt)}</span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </aside>
  );
}
