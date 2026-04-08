
import type { Metadata } from 'next';
import Link from 'next/link';
import CategoryExploreTabs from '@/components/blog/CategoryExploreTabs';
import FeaturedPost from '@/components/blog/FeaturedPost';
import PostCard from '@/components/blog/PostCard';
import TrendingList from '@/components/blog/TrendingList';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import NewsletterSubscribeSection from '@/components/newsletter/NewsletterSubscribeSection';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { mapPostPreview } from '@/lib/blog-mappers';
import { getHomepageData } from '@/lib/api';




export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Urgenz Blog | Insight, Culture, and Modern Storytelling',
  description:
    'Explore featured stories, latest posts, trending topics, and curated categories from Urgenz Blog.',
};

export default async function HomePage() {
  const homepageData = await getHomepageData().catch(() => null);

  if (!homepageData) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-20">
          <Container>
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900">
              <h1 className="text-2xl text-slate-900 dark:text-white">
                Memuat konten
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                API sedang tidak tersedia. Silakan coba lagi nanti.
              </p>
            </div>
          </Container>
        </main>
        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  }

  const { featuredPost, latestPosts, trendingPosts, categories } = homepageData;

  const featuredPreview = mapPostPreview(featuredPost);
  const latestPreviews = latestPosts.map(mapPostPreview);
  const trendingItems = trendingPosts.map((post) => {
    const category = post.category ?? post.categories[0];

    return {
      id: post.id,
      title: post.title,
      href: `/posts/${post.slug}`,
      thumbnail:
        post.thumbnailUrl ??
        'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog',
      category: category?.name ?? 'Umum',
      publishedAt: post.publishedAt ?? post.createdAt,
      views: post.views,
    };
  });

  const pulseSourcePosts = [...trendingPosts, ...latestPosts].slice(0, 8);
  const totalViews = pulseSourcePosts.reduce((sum, post) => sum + post.views, 0);

  const pulseTopics =
    pulseSourcePosts.length > 0
      ? pulseSourcePosts.map((post, index) => ({
          id: `${post.id}-${index}`,
          href: `/posts/${post.slug}`,
          title: post.title,
          category: (post.category ?? post.categories[0])?.name ?? 'Umum',
          trendLabel:
            totalViews > 0
              ? `${Math.max(6, Math.round((post.views / totalViews) * 100))}%`
              : 'Baru',
        }))
      : [
          {
            id: 'fallback-topic',
            href: '/posts',
            title: 'Topik baru akan segera hadir di sini.',
            category: 'Urgenz',
            trendLabel: 'Baru',
          },
        ];

  const loopingPulseTopics = pulseTopics.flatMap((topic) => [
    {
      ...topic,
      loopKey: `${topic.id}-a`,
    },
    {
      ...topic,
      loopKey: `${topic.id}-b`,
    },
  ]);

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main>
        <section className="relative overflow-hidden border-b border-slate-200 bg-[#f8fbff] dark:border-white/10 dark:bg-neutral-950">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,#dce8ff_0%,rgba(220,232,255,0)_70%)] dark:hidden" />
          <Container className="relative py-12 sm:py-16">
            <div className="mb-8 max-w-3xl space-y-3 sm:mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0644C0]">
                Jurnal Urgenz
              </p>
              <h1 className="text-3xl leading-tight text-slate-900 dark:text-white sm:text-5xl">
                Bercerita dengan gaya modern untuk pembaca yang kritis.
              </h1>
              <p className="text-base leading-relaxed text-slate-600 dark:text-neutral-400 sm:text-lg">
                Temukan artikel menarik seputar teknologi, gaya hidup, budaya, dan topik terkini dengan pengalaman membaca yang nyaman.
              </p>
            </div>

            <FeaturedPost post={featuredPreview} headingClassName="" />
          </Container>
        </section>

        <section className="py-12 sm:py-14">
          <Container>
            <div className="relative overflow-hidden rounded-[2rem] border border-[#1f60d8] bg-[#0644C0] px-3 py-4 text-[#dbe8ff] shadow-[0_30px_80px_-45px_rgba(6,68,192,0.82)] sm:px-5 sm:py-5">
              <div className="wow-float pointer-events-none absolute -left-20 top-3 h-48 w-48 rounded-full bg-[#2678ef]/28 blur-3xl" />
              <div className="wow-float wow-float-delay pointer-events-none absolute -right-16 bottom-[-96px] h-72 w-72 rounded-full bg-[#1f5fd4]/22 blur-3xl" />

              <div className="relative mb-3 flex items-center gap-2 rounded-full border border-[#2c74e7]/75 bg-[#0a3fae]/82 px-3 py-2 shadow-[0_0_22px_rgba(40,112,230,0.34)]">
                <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-[#22c1d6] shadow-[0_0_12px_rgba(34,193,214,0.75)]" />
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#bfe3ff]">Breaking Now</span>
                <span className="h-3 w-px bg-[#6ea5ff]/50" />
                <span className="line-clamp-1 text-xs font-semibold text-[#c8ddff]">
                  Update headline bergerak real-time dari artikel paling panas.
                </span>
              </div>

              <div className="relative">
                <div className="wow-topic-marquee">
                  <div className="wow-topic-track" style={{ animationDuration: '32s' }}>
                    {loopingPulseTopics.map((topic) => (
                      <Link
                        key={topic.loopKey}
                        href={topic.href}
                        className="group flex min-w-[300px] items-center gap-3 rounded-xl border border-[#2f77e8]/80 bg-[#0a43b5]/66 px-4 py-3 text-left shadow-[0_0_0_1px_rgba(47,119,232,0.42),0_0_22px_rgba(21,88,205,0.28)] backdrop-blur-sm transition-colors hover:bg-[#1250c9]/90"
                      >
                        <span className="rounded-full border border-[#3a86f3]/85 bg-[#0d49be] px-2 py-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-[#cfe5ff]">
                          {topic.category}
                        </span>
                        <span className="line-clamp-1 flex-1 text-sm font-semibold text-[#dbe9ff] group-hover:text-[#eef5ff]">
                          {topic.title}
                        </span>
                        <span className="rounded-full border border-[#3a86f3]/80 bg-[#0b43ad] px-2 py-1 text-[11px] font-bold text-[#cfe4ff]">
                          {topic.trendLabel}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Container>
        </section>

        <section className="py-12 sm:py-16">
          <Container>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-10">
              <div>
                <div className="mb-6 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl text-slate-900 dark:text-white sm:text-3xl">
                      Artikel Terbaru
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
                      Bacaan segar untuk memperbarui perspektif Anda.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {latestPreviews.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              </div>

              <div className="lg:pt-12">
                <TrendingList posts={trendingItems} />
              </div>
            </div>
          </Container>
        </section>

        <section className="border-y border-slate-200 bg-white py-12 sm:py-14 dark:border-white/10 dark:bg-neutral-900/50">
          <Container>
            <div className="space-y-5">
              <h2 className="text-2xl text-slate-900 dark:text-white sm:text-3xl">
                Jelajahi Kategori
              </h2>
              <CategoryExploreTabs categories={categories} articleLimit={6} />
            </div>
          </Container>
        </section>

        <NewsletterSubscribeSection />
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
