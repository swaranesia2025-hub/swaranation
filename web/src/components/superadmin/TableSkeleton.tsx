import { Skeleton } from '@/components/ui/skeleton';

type TableSkeletonProps = {
  rows?: number;
  cols?: number;
};

export default function TableSkeleton({ rows = 6, cols = 5 }: TableSkeletonProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-white/10">
      <div className="bg-neutral-100/80 p-3 dark:bg-white/5">
        <Skeleton className="h-5 w-40 bg-neutral-200 dark:bg-white/10" />
      </div>
      <div className="space-y-3 p-4">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={rowIndex} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, colIndex) => (
              <Skeleton
                key={`${rowIndex}-${colIndex}`}
                className="h-5 w-full bg-neutral-200 dark:bg-white/10"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
