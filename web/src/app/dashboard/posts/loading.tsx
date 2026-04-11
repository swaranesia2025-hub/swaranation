import Navbar from '@/components/layout/Navbar';

export default function DashboardPostsLoading() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e6eefc_0%,_#f8fafc_42%,_#eef4fb_100%)] text-slate-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3">
          <div className="h-3 w-36 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          <div className="h-10 w-[28rem] max-w-full animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_20px_50px_-35px_rgba(15,23,42,0.65)] dark:border-white/10 dark:bg-neutral-900 sm:p-6">
            <div className="space-y-4">
              <div className="h-6 w-52 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
              <div className="h-11 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
                <div className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
              </div>
              <div className="h-80 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800" />
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900" />
            <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900" />
          </aside>
        </div>
      </main>
    </div>
  );
}
