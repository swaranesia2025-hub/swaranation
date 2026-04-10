'use client';

import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import ArticleAuthorCard from '@/components/blog/ArticleAuthorCard';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { ArticleContentViewer } from '@/components/post-editor/article-content-viewer';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import api from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

type PostDetail = {
  id: string;
  slug: string;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  views: number;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  category: {
    name: string;
    slug: string;
  };
};

export default function PostPreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { isAuthenticated } = useAuthStore();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);

    if (!id || !isAuthenticated) return;

    const load = async () => {
      setLoading(true);
      try {
        const postRes = await api.get<PostDetail>(`/posts/preview/${id}`);
        setPost(postRes.data);
      } catch (err) {
        console.error(err);
        setPost(null);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id, isAuthenticated]);

  const authorDisplayName = post?.author?.fullName?.trim() || post?.author?.username || 'Penulis';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 text-slate-800 dark:text-neutral-200">
      <Navbar />

      <main className="py-8 bg-slate-50 dark:bg-neutral-950 min-h-screen">
        <Container>
          {loading ? (
            <div className="mt-6 space-y-4 animate-pulse max-w-4xl mx-auto">
              <div className="h-8 bg-slate-200 dark:bg-neutral-800 rounded w-1/4" />
              <div className="h-14 bg-slate-200 dark:bg-neutral-800 rounded w-3/4" />
              <div className="h-96 bg-slate-200 dark:bg-neutral-800 rounded" />
            </div>
          ) : !post ? (
            <div className="max-w-2xl mx-auto mt-10 p-12 rounded-2xl border border-dashed border-red-300 bg-red-50 text-center text-red-500">
              <h2 className="text-xl font-bold mb-2">Akses Ditolak / Tidak Ditemukan</h2>
              <p>Artikel tidak ditemukan, atau Anda tidak memiliki izin untuk melihat pratinjau artikel ini.</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <div className="bg-amber-100 text-amber-800 text-sm py-3 px-5 rounded-xl mb-6 shadow-sm border border-amber-200 border-l-4 border-l-amber-500 flex items-center justify-between">
                <div>
                  <strong className="text-base">Mode Pratinjau</strong>
                  <p className="mt-1">Ini adalah tampilan pratinjau artikel. Interaksi dan statistik (views, likes, saves) dinonaktifkan.</p>
                </div>
              </div>

              <article className="min-w-0 bg-white dark:bg-neutral-900 p-6 md:p-10 md:px-12 rounded-2xl shadow-sm border border-slate-200 dark:border-neutral-800">
                <div className="flex items-center gap-4 mb-4">
                  <span className="bg-[#0644C0] dark:bg-blue-600 text-white px-3 py-1 text-sm font-semibold rounded-md">
                    {post.category?.name ?? 'Draft'}
                  </span>
                  <span className="text-[#0644C0] dark:text-blue-400 font-semibold text-sm">
                    Diterbitkan pada {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </span>
                </div>

                <h1 className="text-3xl md:text-[2.6rem] font-bold text-slate-900 dark:text-white leading-[1.2] mb-6">
                  {post.title}
                </h1>

                <div className="flex items-center mb-8 pb-6 border-b border-slate-100 dark:border-neutral-800">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Oleh <span className="font-semibold text-slate-900 dark:text-white">{authorDisplayName}</span>
                  </p>
                </div>

                {post.thumbnailUrl && (
                  <div className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-xl overflow-hidden mb-10 bg-slate-100 dark:bg-neutral-800">
                    <Image
                      src={post.thumbnailUrl}
                      alt={post.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}

                <ArticleContentViewer content={post.content} className="font-article-content mb-12" />

                <div className="space-y-6 mt-12 pt-8 border-t border-slate-100 dark:border-neutral-800">
                  <ArticleAuthorCard
                    authorId={post.author?.id}
                    fullName={authorDisplayName}
                    avatarUrl={post.author?.avatarUrl}
                  />

                  {post.tags?.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white mb-3">Label</p>
                      <div className="flex flex-wrap gap-2">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            </div>
          )}
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
