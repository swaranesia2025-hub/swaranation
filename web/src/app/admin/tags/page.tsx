'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import TagAnalyticsCharts from '@/components/superadmin/TagAnalyticsCharts';
import SummaryMetricCard from '@/components/superadmin/SummaryMetricCard';
import { Skeleton } from '@/components/ui/skeleton';
import { tagsApi } from '@/lib/api';

const NUMBER_FORMAT = new Intl.NumberFormat('id-ID');

const TOP_OPTIONS = [5, 8, 10, 15];
const DAYS_OPTIONS = [7, 14, 30, 60, 90];

export default function AdminTagsAnalyticsPage() {
  const [top, setTop] = useState(10);
  const [days, setDays] = useState(30);

  const analyticsQuery = useQuery({
    queryKey: ['superadmin-tag-analytics', top, days],
    queryFn: async () => {
      const response = await tagsApi.getAnalytics({ top, days });
      return response.data;
    },
    placeholderData: (previousData) => previousData,
  });

  const data = analyticsQuery.data;

  const growthLabel = useMemo(() => {
    if (!data) {
      return '-';
    }

    const value = data.growth.changePercent;
    if (value === null) {
      return 'Data historis belum cukup';
    }

    const prefix = value >= 0 ? '+' : '';
    return `${prefix}${value.toFixed(2)}% vs window sebelumnya`;
  }, [data]);

  const summaryCards = useMemo(
    () => [
      {
        label: 'Total Tag',
        value: NUMBER_FORMAT.format(data?.summary.totalTags ?? 0),
        helperText: 'Jumlah tag unik pada sistem',
      },
      {
        label: 'Artikel Bertag',
        value: NUMBER_FORMAT.format(data?.summary.totalTaggedArticles ?? 0),
        helperText: 'Jumlah artikel publish yang memiliki minimal 1 tag',
      },
      {
        label: 'Total Pemakaian Tag',
        value: NUMBER_FORMAT.format(data?.summary.totalTagUsages ?? 0),
        helperText: growthLabel,
      },
      {
        label: 'Tag Paling Populer',
        value: data?.summary.mostPopularTag ? `#${data.summary.mostPopularTag.name}` : '-',
        helperText: data?.summary.mostPopularTag
          ? `${NUMBER_FORMAT.format(data.summary.mostPopularTag.postCount)} artikel`
          : 'Belum ada data',
      },
    ],
    [data, growthLabel],
  );

  if (analyticsQuery.isLoading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl bg-neutral-200 dark:bg-white/10" />
          ))}
        </div>
        <Skeleton className="h-[420px] rounded-2xl bg-neutral-200 dark:bg-white/10" />
      </div>
    );
  }

  if (analyticsQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5" />
          <div>
            <h2 className="text-base font-bold">Gagal memuat analytics tag</h2>
            <p className="mt-1 text-sm">Coba beberapa saat lagi atau periksa koneksi API backend.</p>
            <button
              type="button"
              onClick={() => void analyticsQuery.refetch()}
              className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-neutral-900/40">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-black text-neutral-900 dark:text-white">Tag Analytics</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Pantau distribusi dan pertumbuhan penggunaan tag untuk optimasi konten.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Top Tags</label>
            <select
              value={top}
              onChange={(event) => setTop(Number(event.target.value))}
              className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
            >
              {TOP_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  Top {value}
                </option>
              ))}
            </select>

            <label className="ml-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">Window</label>
            <select
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-neutral-900"
            >
              {DAYS_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} hari
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((item) => (
          <SummaryMetricCard key={item.label} label={item.label} value={item.value} helperText={item.helperText} />
        ))}
      </section>

      <TagAnalyticsCharts
        topTags={data.topTags}
        distribution={data.distribution}
        growthSeries={data.growth.series}
      />

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-lg font-black text-neutral-900 dark:text-white">Artikel per Tag</h2>
        <p className="mt-1 text-sm text-neutral-500">Daftar top tag berdasarkan jumlah artikel publish.</p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-white/10">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-neutral-100/80 dark:bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Tag</th>
                <th className="px-4 py-3 text-center font-semibold">Jumlah Artikel</th>
                <th className="px-4 py-3 text-center font-semibold">Share Pemakaian</th>
              </tr>
            </thead>
            <tbody>
              {data.distribution.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-neutral-500">
                    Belum ada data tag untuk ditampilkan.
                  </td>
                </tr>
              ) : (
                data.distribution.map((tag) => (
                  <tr key={tag.id} className="border-t border-neutral-200 dark:border-white/10">
                    <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-neutral-100">#{tag.name}</td>
                    <td className="px-4 py-3 text-center font-semibold text-neutral-700 dark:text-neutral-200">
                      {NUMBER_FORMAT.format(tag.postCount)}
                    </td>
                    <td className="px-4 py-3 text-center text-neutral-600 dark:text-neutral-300">
                      {tag.usageSharePercent.toFixed(2)}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
