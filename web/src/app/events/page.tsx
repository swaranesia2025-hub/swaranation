import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { getPublicEvents } from '@/lib/api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Event | urgenz.blog',
  description:
    'Temukan event campaign, album visual, dan artikel kurasi terbaru dari urgenz.blog.',
};

type SearchParamsValue = string | string[] | undefined;

type EventsPageProps = {
  searchParams?: Promise<Record<string, SearchParamsValue>>;
};

const FALLBACK_COVER = 'https://placehold.co/1200x800/e9efff/0f172a?text=Event';

function pickFirst(value: SearchParamsValue) {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

function parsePage(value: string) {
  const page = Number(value);

  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }

  return Math.floor(page);
}

function buildEventsHref(page: number) {
  if (page <= 1) {
    return '/events';
  }

  const params = new URLSearchParams();
  params.set('page', String(page));

  return `/events?${params.toString()}`;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const page = parsePage(pickFirst(resolvedSearchParams.page));

  try {
    const response = await getPublicEvents({
      page,
      limit: 12,
    });

    const hasResult = response.data.length > 0;

    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />

        <main className="py-8 sm:py-10">
          <Container>
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0644C0]">Event Hub</p>
              <h1 className="mt-3 max-w-3xl text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
                Event, campaign, dan storytelling visual dalam satu halaman.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
                Jelajahi event yang sedang berlangsung. Setiap event berisi narasi, album foto, dan artikel pilihan.
              </p>
            </section>

            <section className="mt-8">
              {hasResult ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {response.data.map((event) => (
                    <article
                      key={event.id}
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0644C0]/40 hover:shadow-lg dark:border-white/10 dark:bg-neutral-900"
                    >
                      <Link href={`/events/${event.slug}`} className="block">
                        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                          <Image
                            src={event.coverImage || FALLBACK_COVER}
                            alt={event.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </Link>

                      <div className="space-y-3 p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0644C0]">
                          {new Date(event.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </p>

                        <h2 className="line-clamp-2 text-xl font-black leading-tight text-slate-900 dark:text-white">
                          <Link href={`/events/${event.slug}`} className="hover:text-[#0644C0]">
                            {event.title}
                          </Link>
                        </h2>

                        <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-neutral-400">
                          {event.shortDescription}
                        </p>

                        <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs font-semibold text-slate-500 dark:border-white/10 dark:text-neutral-500">
                          <span>{event.articleCount} artikel</span>
                          <span>{event.imageCount} gambar</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-white/15 dark:bg-neutral-900">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Belum ada event</h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                    Event akan tampil di sini setelah dipublikasikan oleh superadmin.
                  </p>
                </div>
              )}
            </section>

            {response.meta.totalPages > 1 ? (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-neutral-400">
                  Halaman {response.meta.page} dari {response.meta.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button asChild variant="outline" disabled={response.meta.page <= 1}>
                    <Link
                      href={buildEventsHref(response.meta.page - 1)}
                      aria-disabled={response.meta.page <= 1}
                      tabIndex={response.meta.page <= 1 ? -1 : undefined}
                    >
                      Prev
                    </Link>
                  </Button>
                  <Button asChild variant="outline" disabled={response.meta.page >= response.meta.totalPages}>
                    <Link
                      href={buildEventsHref(response.meta.page + 1)}
                      aria-disabled={response.meta.page >= response.meta.totalPages}
                      tabIndex={response.meta.page >= response.meta.totalPages ? -1 : undefined}
                    >
                      Next
                    </Link>
                  </Button>
                </div>
              </div>
            ) : null}
          </Container>
        </main>

        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  } catch {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-16">
          <Container>
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-neutral-900">
              <h1 className="text-2xl text-slate-900 dark:text-white">Gagal memuat event</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
                Server sedang sibuk. Coba refresh halaman beberapa saat lagi.
              </p>
            </div>
          </Container>
        </main>
        <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
      </div>
    );
  }
}
