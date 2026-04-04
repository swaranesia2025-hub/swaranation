'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ApiTagAnalyticsResponse } from '@/types/blog';

const PIE_COLORS = ['#0644C0', '#2A6EE8', '#4C8BFF', '#7AA9FF', '#A8C6FF', '#1E3A8A'];
const DAY_FORMATTER = new Intl.DateTimeFormat('id-ID', { month: 'short', day: 'numeric' });

type TagAnalyticsChartsProps = {
  topTags: ApiTagAnalyticsResponse['topTags'];
  distribution: ApiTagAnalyticsResponse['distribution'];
  growthSeries: ApiTagAnalyticsResponse['growth']['series'];
};

export default function TagAnalyticsCharts({
  topTags,
  distribution,
  growthSeries,
}: TagAnalyticsChartsProps) {
  const topTagsData = topTags.slice(0, 10).map((item) => ({
    name: item.name,
    usage: item.postCount,
  }));

  const distributionData = distribution.slice(0, 8).map((item) => ({
    name: item.name,
    value: item.postCount,
    share: item.usageSharePercent,
  }));

  const growthData = growthSeries.map((item) => ({
    ...item,
    dayLabel: DAY_FORMATTER.format(new Date(item.date)),
  }));

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#22c1d6]">Top Tags</h2>
        <p className="mt-1 text-xs text-neutral-500">Tag dengan jumlah artikel publish tertinggi.</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topTagsData} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" angle={-20} textAnchor="end" height={56} tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="usage" fill="#0644C0" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#22c1d6]">Distribusi Tag</h2>
        <p className="mt-1 text-xs text-neutral-500">Komposisi penggunaan tag teratas.</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={distributionData}
                dataKey="value"
                nameKey="name"
                outerRadius={94}
                innerRadius={54}
                paddingAngle={3}
              >
                {distributionData.map((entry, index) => (
                  <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: unknown, name: unknown) => {
                  const parsedValue = Number(value ?? 0);
                  const safeValue = Number.isFinite(parsedValue) ? parsedValue : 0;
                  return [`${safeValue} artikel`, String(name ?? '')];
                }}
              />
              <Legend
                formatter={(value: string | number) => {
                  const label = String(value);
                  const entry = distributionData.find((item) => item.name === label);
                  if (!entry) {
                    return label;
                  }

                  return `${entry.name} (${entry.share.toFixed(1)}%)`;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-neutral-900/40 xl:col-span-2">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#22c1d6]">Growth Penggunaan Tag</h2>
        <p className="mt-1 text-xs text-neutral-500">Tren harian penggunaan tag pada artikel publish.</p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growthData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11 }}
                minTickGap={28}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(value: unknown) => {
                  const parsedValue = Number(value ?? 0);
                  const safeValue = Number.isFinite(parsedValue) ? parsedValue : 0;
                  return [`${safeValue} penggunaan`, 'Tag Usage'];
                }}
              />
              <Line
                type="monotone"
                dataKey="usageCount"
                stroke="#22c1d6"
                strokeWidth={2.5}
                dot={{ r: 2 }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
