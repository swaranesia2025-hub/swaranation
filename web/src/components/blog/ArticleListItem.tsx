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
      <div className="flex flex-col md:flex-row gap-5">
        <Link
          href={`/posts/${post.slug}`}
          className="relative block shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-neutral-800 w-full md:w-[260px] aspect-[16/11]"
        >
          <Image
            src={post.thumbnailUrl ?? 'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog'}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, 260px"
            className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="flex flex-col justify-center gap-2">
          <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-500 dark:text-neutral-400">
            <span className="rounded-xl bg-[#e6eeff] dark:bg-blue-900/30 px-3 py-1 text-[13px] font-medium text-[#0644C0] dark:text-blue-300">
              {category?.name ?? 'Umum'}
            </span>
            <span>&bull;</span>
            <span>{formatPublishedDate(publishedAt)}</span>
            <span>&bull;</span>
            <span>{formatRelativeDate(publishedAt)}</span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-white sm:text-2xl">
            <Link href={`/posts/${post.slug}`} className="transition-colors hover:text-[#0644C0] dark:hover:text-blue-400">
              {post.title}
            </Link>
          </h2>

          <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
            {extractTextFromContent(post.excerpt ?? '')}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-neutral-400">
            <span className="font-semibold text-slate-800 dark:text-neutral-200">{authorName}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
