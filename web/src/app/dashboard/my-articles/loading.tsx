import Navbar from '@/components/layout/Navbar';

export default function DashboardMyArticlesLoading() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e6eefc_0%,_#f8fafc_42%,_#eef4fb_100%)] text-slate-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3">
          <div className="h-3 w-36 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          <div className="h-10 w-72 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
        </div>

        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] dark:border-white/10 dark:bg-neutral-900 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="h-7 w-40 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          </div>

          <div className="mb-4 h-10 w-full max-w-sm animate-pulse rounded-xl bg-slate-200 dark:bg-neutral-800" />

          <div className="space-y-2 rounded-2xl border border-slate-200 p-3 dark:border-white/10">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-neutral-800" />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
