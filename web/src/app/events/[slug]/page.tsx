import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleCard } from '@/components/blog/ArticleCard';
import EventGallery from '@/components/event/EventGallery';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { getPublicEventBySlug } from '@/lib/api';

export const revalidate = 60;

type EventDetailPageParams = {
  slug: string;
};

type EventDetailPageProps = {
  params: Promise<EventDetailPageParams>;
};

const FALLBACK_COVER = 'https://placehold.co/1600x900/e9efff/0f172a?text=Event';

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const resolvedParams = await params;

  const event = await getPublicEventBySlug(decodeURIComponent(resolvedParams.slug)).catch(
    () => null,
  );

  if (!event) {
    return {
      title: 'Event tidak ditemukan | urgenz.blog',
      description: 'Event yang kamu cari tidak tersedia atau belum dipublikasikan.',
    };
  }

  return {
    title: `${event.title} | Event urgenz.blog`,
    description: event.shortDescription,
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug);

  const event = await getPublicEventBySlug(slug).catch(() => null);

  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <Navbar />

      <main className="py-8 sm:py-10">
        <Container>
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-black shadow-sm">
            <div className="relative aspect-[21/9] min-h-[260px] w-full">
              <Image
                src={event.coverImage || FALLBACK_COVER}
                alt={event.title}
                fill
                sizes="100vw"
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/20" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-100">
                Event Story
              </p>
              <h1 className="mt-3 max-w-4xl text-3xl font-black leading-tight text-white sm:text-4xl">
                {event.title}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-100 sm:text-base">
                {event.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-cyan-100/95">
                <span>{new Date(event.createdAt).toLocaleDateString('id-ID')}</span>
                <span>{event.articleCount} artikel</span>
                <span>{event.imageCount} gambar</span>
              </div>
            </div>
          </div>

          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-black text-slate-900">Album Event</h2>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                {event.images.length} foto
              </p>
            </div>
            <EventGallery images={event.images} eventTitle={event.title} />
          </section>

          <section className="mt-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl font-black text-slate-900">Artikel Terkait</h2>
              <Link href="/articles" className="text-sm font-semibold text-[#0644C0] hover:underline">
                Lihat semua artikel
              </Link>
            </div>

            {event.articles.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {event.articles.map((relation) => (
                  <ArticleCard
                    key={relation.id}
                    article={{
                      id: relation.article.id,
                      title: relation.article.title,
                      href: `/posts/${relation.article.slug}`,
                      thumbnail: relation.article.thumbnailUrl,
                      category: relation.article.category?.name,
                      excerpt: relation.article.excerpt,
                      publishedAt: relation.article.publishedAt
                        ? new Date(relation.article.publishedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : undefined,
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Belum ada artikel.
              </div>
            )}
          </section>
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
