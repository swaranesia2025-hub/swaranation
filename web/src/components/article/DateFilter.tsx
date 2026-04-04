'use client';

import { useMemo, useTransition } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, XIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  buildArticlesHref,
  parseArticleDateParam,
  toArticleDateParam,
} from '@/lib/articles-query';
import { cn } from '@/lib/utils';
import { ArticleSort } from '@/types/blog';

type DateFilterProps = {
  date?: string;
  search: string;
  category: string;
  sort: ArticleSort;
};

export default function DateFilter({ date, search, category, sort }: DateFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const selectedDate = useMemo(() => parseArticleDateParam(date), [date]);
  const selectedDateLabel = selectedDate ? format(selectedDate, 'dd MMM yyyy') : 'Pilih tanggal';

  const updateFilter = (nextDate?: Date) => {
    const href = buildArticlesHref({
      search,
      category,
      sort,
      date: nextDate ? toArticleDateParam(nextDate) : undefined,
    });

    startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className={cn(
                'w-full justify-start text-left font-normal sm:w-[220px]',
                !selectedDate && 'text-muted-foreground',
              )}
              disabled={isPending}
            />
          }
        >
          <CalendarIcon className="h-4 w-4" />
          {selectedDateLabel}
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(value) => updateFilter(value ?? undefined)}
            initialFocus
          />
        </PopoverContent>
      </Popover>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={!selectedDate || isPending}
        onClick={() => updateFilter(undefined)}
      >
        <XIcon className="h-4 w-4" />
        Reset
      </Button>
    </div>
  );
}