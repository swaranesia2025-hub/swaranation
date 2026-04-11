import Navbar from '@/components/layout/Navbar';

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="space-y-3">
          <div className="h-10 w-72 animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-200 dark:bg-neutral-800" />
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
