import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import Container from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/skeleton';
import { footerLinkGroups, socialLinks } from '@/data/site-config';

export default function EventDetailLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <Navbar />
      <main className="py-8 sm:py-10">
        <Container>
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <Skeleton className="aspect-[21/9] w-full rounded-none" />
            <div className="space-y-3 p-6 sm:p-8">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full max-w-3xl" />
              <Skeleton className="h-20 w-full max-w-4xl" />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[4/3] w-full rounded-2xl" />
            ))}
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-0">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-4">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-16 w-full" />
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
