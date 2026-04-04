import { Inter, Poppins } from 'next/font/google';
import type { Metadata } from 'next';
import Link from 'next/link';
import CategoryExploreTabs from '@/components/blog/CategoryExploreTabs';
import FeaturedPost from '@/components/blog/FeaturedPost';
import PostCard from '@/components/blog/PostCard';
import TrendingList from '@/components/blog/TrendingList';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { Input } from '@/components/ui/input';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { mapPostPreview } from '@/lib/blog-mappers';
import { getHomepageData } from '@/lib/api';

const inter = Inter({ subsets: ['latin'] });
const poppins = Poppins({ subsets: ['latin'], weight: ['500', '600', '700'] });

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
      <div className={`${inter.className} min-h-screen bg-[#f4f7fb] text-slate-800`}>
        <Navbar />
        <main className="py-20">
          <Container>
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <h1 className={`${poppins.className} text-2xl text-slate-900`}>
                Memuat konten
              </h1>
              <p className="mt-2 text-sm text-slate-600">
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
  const totalInteractions = pulseSourcePosts.reduce(
    (sum, post) =>
      sum + post._count.likes + post._count.comments + post._count.bookmarks,
    0,
  );

  const topCategory = categories.reduce<{ name: string; count: number }>(
    (top, category) => {
      const currentCount = category.postCount ?? category._count?.posts ?? 0;

      if (currentCount > top.count) {
        return {
          name: category.name,
          count: currentCount,
        };
      }

      return top;
    },
    {
      name: 'Umum',
      count: 0,
    },
  );

  const formatCompactNumber = (value: number) =>
    new Intl.NumberFormat('id-ID', {
      notation: 'compact',
      compactDisplay: 'short',
      maximumFractionDigits: 1,
    }).format(value);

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
    <div className={`${inter.className} min-h-screen bg-[#f4f7fb] text-slate-800`}>
      <Navbar />

      <main>
        <section className="relative overflow-hidden border-b border-slate-200 bg-[#f8fbff]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,#dce8ff_0%,rgba(220,232,255,0)_70%)]" />
          <Container className="relative py-12 sm:py-16">
            <div className="mb-8 max-w-3xl space-y-3 sm:mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0644C0]">
                Jurnal Urgenz
              </p>
              <h1 className={`${poppins.className} text-3xl leading-tight text-slate-900 sm:text-5xl`}>
                Bercerita dengan gaya modern untuk pembaca yang kritis.
              </h1>
              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                Temukan artikel menarik seputar teknologi, gaya hidup, budaya, dan topik terkini dengan pengalaman membaca yang nyaman.
              </p>
            </div>

            <FeaturedPost post={featuredPreview} headingClassName={poppins.className} />
          </Container>
        </section>

        <section className="py-12 sm:py-14">
          <Container>
            <div className="relative overflow-hidden rounded-[2rem] border border-[#bfd4ff] bg-[#0a2f79] px-5 py-7 text-white shadow-[0_30px_80px_-45px_rgba(6,68,192,0.95)] sm:px-8 sm:py-9">
              <div className="wow-float pointer-events-none absolute -left-16 top-4 h-44 w-44 rounded-full bg-[#4da8ff]/35 blur-3xl" />
              <div className="wow-float wow-float-delay pointer-events-none absolute -right-20 bottom-[-92px] h-72 w-72 rounded-full bg-[#8ee3ff]/25 blur-3xl" />

              <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/70">
                    Radar Percakapan
                  </p>
                  <h2 className={`${poppins.className} max-w-2xl text-2xl leading-tight text-white sm:text-3xl`}>
                    Yang lagi ramai dibaca komunitas Urgenz saat ini.
                  </h2>
                  <p className="max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                    Snapshot cepat dari performa konten terbaru, langsung dari perilaku baca pengguna.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/70">
                      Views 24 Jam
                    </p>
                    <p className={`${poppins.className} mt-2 text-2xl text-white`}>
                      {formatCompactNumber(totalViews)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/70">
                      Engagement
                    </p>
                    <p className={`${poppins.className} mt-2 text-2xl text-white`}>
                      {totalViews > 0
                        ? `${Math.round((totalInteractions / totalViews) * 100)}%`
                        : '0%'}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/70">
                      Kategori Paling Aktif
                    </p>
                    <p className={`${poppins.className} mt-2 text-2xl text-white`}>
                      {topCategory.name}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      {topCategory.count.toLocaleString('id-ID')} artikel terindeks
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative mt-8 border-t border-white/20 pt-5">
                <div className="wow-topic-marquee">
                  <div className="wow-topic-track">
                    {loopingPulseTopics.map((topic) => (
                      <Link
                        key={topic.loopKey}
                        href={topic.href}
                        className="group flex min-w-[280px] items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-left backdrop-blur-sm transition-colors hover:bg-white/20"
                      >
                        <span className="rounded-full border border-white/40 bg-white/10 px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-white/85">
                          {topic.category}
                        </span>
                        <span className="line-clamp-1 flex-1 text-sm text-white/90 group-hover:text-white">
                          {topic.title}
                        </span>
                        <span className="text-xs font-semibold text-[#9fe0ff]">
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
                    <h2 className={`${poppins.className} text-2xl text-slate-900 sm:text-3xl`}>
                      Artikel Terbaru
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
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

        <section className="border-y border-slate-200 bg-white py-12 sm:py-14">
          <Container>
            <div className="space-y-5">
              <h2 className={`${poppins.className} text-2xl text-slate-900 sm:text-3xl`}>
                Jelajahi Kategori
              </h2>
              <CategoryExploreTabs categories={categories} articleLimit={6} />
            </div>
          </Container>
        </section>

        <section className="bg-[#f4f7fb] py-14 sm:py-16">
          <Container>
            <div className="rounded-3xl border border-[#ccdaff] bg-gradient-to-r from-[#edf3ff] to-[#f8fbff] p-6 sm:p-8 lg:p-10">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0644C0]">
                    Buletin
                  </p>
                  <h2 className={`${poppins.className} text-2xl text-slate-900 sm:text-3xl`}>
                    Dapatkan sorotan mingguan langsung ke kontak masuk Anda.
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                    Cerita pilihan, tips praktis, dan diskusi yang sedang tren tanpa gangguan.
                  </p>
                </div>

                <form className="flex flex-col gap-3 sm:flex-row">
                  <Input
                    id="newsletter-email"
                    type="email"
                    placeholder="Masukkan email Anda"
                    className="h-11 flex-1 rounded-xl border-slate-300 bg-white px-4 text-sm text-slate-700"
                  />
                  <Button
                    id="newsletter-submit"
                    type="submit"
                    className="h-11 rounded-xl bg-[#0644C0] px-5 text-sm font-semibold text-white hover:bg-[#0a3ca2]"
                  >
                    Mendaftar
                  </Button>
                </form>
              </div>
            </div>
          </Container>
        </section>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
