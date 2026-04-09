import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Skeleton } from '@/components/ui/skeleton';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';

export default function EventsLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-[#0a0a0a] dark:text-neutral-200">
      <Navbar />
      <main className="py-8 sm:py-10">
        <Container>
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10 dark:border-white/10 dark:bg-neutral-900/50">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-3 h-10 w-full max-w-3xl" />
            <Skeleton className="mt-3 h-5 w-full max-w-2xl" />
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-sm dark:border-white/10 dark:bg-neutral-900/50">
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-7 w-full" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        </Container>
      </main>
      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
