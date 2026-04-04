import Link from 'next/link';
import { ApiPost } from '@/types/blog';

type NewsTickerProps = {
  posts: ApiPost[];
};

export default function NewsTicker({ posts }: NewsTickerProps) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:px-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-red-600">
          Breaking
        </span>

        {posts.slice(0, 3).map((post, index) => (
          <div key={post.id} className="flex items-center gap-2">
            {index > 0 ? <span className="text-slate-300">|</span> : null}
            <Link
              href={`/posts/${post.slug}`}
              className="font-medium text-slate-700 transition-colors hover:text-[#0644C0]"
            >
              {post.title}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
