import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type SummaryMetricCardProps = {
  label: string;
  value: string;
  helperText?: string;
};

export default function SummaryMetricCard({ label, value, helperText }: SummaryMetricCardProps) {
  return (
    <Card className="border-neutral-200 dark:border-white/10 dark:bg-neutral-900/40">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-black text-neutral-900 dark:text-white">{value}</p>
        {helperText ? <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{helperText}</p> : null}
      </CardContent>
    </Card>
  );
}
