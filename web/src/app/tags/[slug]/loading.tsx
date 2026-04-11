import Container from '@/components/ui/Container';
import Navbar from '@/components/layout/Navbar';
import { Skeleton } from '@/components/ui/skeleton';

export default function TagPostsLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main className="py-8 sm:py-10">
        <Container>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-neutral-900 sm:p-7">
                <Skeleton className="mb-2 h-4 w-12 bg-slate-200 dark:bg-neutral-800" />
                <Skeleton className="mb-3 h-9 w-48 bg-slate-200 dark:bg-neutral-800" />
                <Skeleton className="mb-5 h-5 w-64 bg-slate-200 dark:bg-neutral-800" />

                <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <Skeleton className="h-9 w-full max-w-xl rounded-md bg-slate-200 dark:bg-neutral-800" />
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-8 w-20 rounded-full bg-slate-200 dark:bg-neutral-800" />
                    <Skeleton className="h-8 w-20 rounded-full bg-slate-200 dark:bg-neutral-800" />
                    <Skeleton className="h-8 w-20 rounded-full bg-slate-200 dark:bg-neutral-800" />
                  </div>
                </div>
              </section>

              <div className="space-y-5">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900">
                    <div className="grid gap-4 md:grid-cols-[280px_minmax(0,1fr)]">
                      <Skeleton className="h-40 rounded-xl bg-slate-200 dark:bg-neutral-800" />
                      <div className="space-y-3">
                        <Skeleton className="h-4 w-40 bg-slate-200 dark:bg-neutral-800" />
                        <Skeleton className="h-7 w-full bg-slate-200 dark:bg-neutral-800" />
                        <Skeleton className="h-7 w-4/5 bg-slate-200 dark:bg-neutral-800" />
                        <Skeleton className="h-5 w-full bg-slate-200 dark:bg-neutral-800" />
                        <Skeleton className="h-5 w-3/4 bg-slate-200 dark:bg-neutral-800" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Skeleton className="h-[460px] rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900" />
          </div>
        </Container>
      </main>
    </div>
  );
}
