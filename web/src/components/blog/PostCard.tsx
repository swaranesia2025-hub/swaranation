import Image from 'next/image';
import Link from 'next/link';
import CategoryBadge from '@/components/blog/CategoryBadge';
import { PostPreview } from '@/types/blog';

type PostCardProps = {
  post: PostPreview;
};

export default function PostCard({ post }: PostCardProps) {
  const fallbackThumbnail =
    'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog';

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/30 hover:shadow-md">
      <Link href={post.href} className="block">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <Image
            src={post.thumbnail || fallbackThumbnail}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </Link>

      <div className="space-y-4 p-5">
        <CategoryBadge label={post.category} href={`/categories/${post.category.toLowerCase()}`} />

        <div className="space-y-3">
          <h3 className="text-[1.15rem] font-bold leading-snug text-slate-900">
            <Link href={post.href} className="hover:text-[#0644C0]">
              {post.title}
            </Link>
          </h3>
          <p className="line-clamp-2 text-[13px] leading-relaxed text-slate-600">
            {post.excerpt}
          </p>
        </div>
      </div>
    </article>
  );
}
