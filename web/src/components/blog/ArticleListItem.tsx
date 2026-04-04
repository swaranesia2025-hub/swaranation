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
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-300 hover:shadow-md sm:p-4">
      <div className="flex flex-col md:flex-row gap-5">
        <Link
          href={`/posts/${post.slug}`}
          className="relative block shrink-0 overflow-hidden rounded-lg bg-slate-100 w-full md:w-[260px] aspect-[16/11]"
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
          <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-500">
            <span className="rounded-xl bg-[#e6eeff] px-3 py-1 text-[13px] font-medium text-[#0644C0]">
              {category?.name ?? 'Umum'}
            </span>
            <span>&bull;</span>
            <span>{formatPublishedDate(publishedAt)}</span>
            <span>&bull;</span>
            <span>{formatRelativeDate(publishedAt)}</span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
            <Link href={`/posts/${post.slug}`} className="transition-colors hover:text-[#0644C0]">
              {post.title}
            </Link>
          </h2>

          <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
            {extractTextFromContent(post.excerpt ?? '')}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">{authorName}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
