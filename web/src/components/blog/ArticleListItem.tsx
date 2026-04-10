import Image from 'next/image';
import Link from 'next/link';
import { extractTextFromContent, formatPublishedDate, formatRelativeDate } from '@/lib/blog-mappers';
import { ApiPost } from '@/types/blog';

type ArticleListItemProps = {
  post: ApiPost;
};

export default function ArticleListItem({ post }: ArticleListItemProps) {
  const category = post.category ?? post.categories[0];
  const publishedAt = post.publishedAt ?? post.createdAt;
  const authorName = post.author.fullName?.trim() || 'Penulis';

  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 p-3 shadow-sm transition-all duration-300 hover:shadow-md sm:p-4">
      <div className="flex flex-row items-start sm:items-stretch gap-3 sm:gap-5">
        <Link
          href={`/posts/${post.slug}`}
          className="relative block shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-neutral-800 w-[100px] aspect-square sm:w-[180px] sm:aspect-[16/11] md:w-[260px]"
        >
          <Image
            src={post.thumbnailUrl ?? 'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog'}
            alt={post.title}
            fill
            sizes="(max-width: 640px) 100px, (max-width: 768px) 180px, 260px"
            className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="flex flex-1 flex-col justify-center gap-1.5 sm:gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm font-medium text-slate-500 dark:text-neutral-400">
            <span className="rounded-xl bg-[#e6eeff] dark:bg-blue-900/30 px-2 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-[13px] font-medium text-[#0644C0] dark:text-blue-300">
              {category?.name ?? 'Umum'}
            </span>
            <span className="hidden sm:inline">&bull;</span>
            <span className="hidden sm:inline">{formatPublishedDate(publishedAt)}</span>
            <span className="hidden sm:inline">&bull;</span>
            <span className="opacity-80 sm:opacity-100">{formatRelativeDate(publishedAt)}</span>
          </div>

          <h2 className="text-base font-bold leading-snug text-slate-900 dark:text-white sm:text-xl md:text-2xl">
            <Link href={`/posts/${post.slug}`} className="line-clamp-2 sm:line-clamp-none transition-colors hover:text-[#0644C0] dark:hover:text-blue-400">
              {post.title}
            </Link>
          </h2>

          <p className="hidden sm:-webkit-box line-clamp-2 md:line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
            {extractTextFromContent(post.excerpt ?? '')}
          </p>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-neutral-400">
            <span className="font-semibold text-slate-800 dark:text-neutral-200">{authorName}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
