import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import { Skeleton } from '@/components/ui/skeleton';

export default function ArticlesLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <Navbar />
      <main className="py-8 sm:py-10">
        <Container>
          <Skeleton className="mb-5 h-11 rounded-xl" />
          <Skeleton className="mb-6 h-10 w-72" />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="grid gap-4 md:grid-cols-[280px_minmax(0,1fr)]">
                    <Skeleton className="h-40 rounded-xl" />
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-7 w-full" />
                      <Skeleton className="h-7 w-4/5" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-3/4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Skeleton className="h-[460px] rounded-2xl border border-slate-200 bg-white" />
          </div>
        </Container>
      </main>
    </div>
  );
}
