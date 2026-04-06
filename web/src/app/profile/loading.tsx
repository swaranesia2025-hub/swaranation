import Navbar from '@/components/layout/Navbar';

export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 pb-16 pt-28">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
          {/* Header Skeleton */}
          <section className="flex h-[360px] animate-pulse flex-col items-center rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-neutral-900">
            <div className="mb-5 h-32 w-32 rounded-full bg-slate-200 dark:bg-neutral-800" />
            <div className="mb-3 h-6 w-32 rounded-lg bg-slate-200 dark:bg-neutral-800" />
            <div className="mb-4 h-4 w-40 rounded-lg bg-slate-200 dark:bg-neutral-800" />
            <div className="mb-6 h-6 w-20 rounded-full bg-slate-200 dark:bg-neutral-800" />
            <div className="h-20 w-full rounded-xl bg-slate-100 dark:bg-neutral-800" />
          </section>

          {/* Main Content Area Skeleton */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-neutral-900">
              <div className="mb-6 flex items-center justify-between">
                <div className="h-6 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-neutral-800" />
                <div className="h-6 w-16 animate-pulse rounded-full bg-slate-200 dark:bg-neutral-800" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-neutral-950"
                  >
                    <div className="h-48 rounded-t-2xl bg-slate-200 dark:bg-neutral-800" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-1/4 rounded bg-slate-300 dark:bg-neutral-700" />
                      <div className="h-5 w-3/4 rounded bg-slate-300 dark:bg-neutral-700" />
                      <div className="h-4 w-full rounded bg-slate-200 dark:bg-neutral-800" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
