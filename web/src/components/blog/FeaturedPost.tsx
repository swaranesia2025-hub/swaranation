import Image from 'next/image';
import Link from 'next/link';
import CategoryBadge from '@/components/blog/CategoryBadge';
import { PostPreview } from '@/types/blog';

type FeaturedPostProps = {
  post: PostPreview;
  headingClassName?: string;
};

export default function FeaturedPost({
  post,
  headingClassName = '',
}: FeaturedPostProps) {
  const fallbackThumbnail =
    'https://placehold.co/1280x840/e8f0ff/0f172a?text=Featured+Post';

  return (
    <article className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 p-5 shadow-sm md:p-8 lg:grid-cols-2 lg:gap-10">
      <div className="order-2 space-y-4 lg:order-1">
        <CategoryBadge label={post.category} href={`/articles?category=${post.category.toLowerCase()}`} active />

        <h2 className={`line-clamp-2 text-3xl leading-tight font-bold text-slate-900 dark:text-white sm:text-4xl ${headingClassName}`}>
          {post.title}
        </h2>

        <p className="line-clamp-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {post.excerpt}
        </p>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
          <span>{post.author}</span>
          <span>•</span>
          <span>{post.publishedAt}</span>
          {post.readTime ? (
            <>
              <span>•</span>
              <span>{post.readTime}</span>
            </>
          ) : null}
        </div>

        <Link
          href={post.href}
          className="inline-flex items-center rounded-xl bg-[#0644C0] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0a3ca2]"
        >
          Baca Selengkapnya
        </Link>
      </div>

      <Link
        href={post.href}
        className="order-1 block overflow-hidden rounded-2xl bg-slate-100 dark:bg-neutral-800 lg:order-2"
      >
        <div className="relative min-h-[320px] w-full">
          <Image
            src={post.thumbnail || fallbackThumbnail}
          alt={post.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            priority
          />
        </div>
      </Link>
    </article>
  );
}
