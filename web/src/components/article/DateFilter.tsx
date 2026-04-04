'use client';

import { useMemo, useTransition, useState, useEffect } from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { CalendarIcon, XIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DateRange } from 'react-day-picker';
import {
  buildArticlesHref,
  parseArticleDateParam,
  toArticleDateParam,
} from '@/lib/articles-query';
import { cn } from '@/lib/utils';
import { ArticleSort } from '@/types/blog';

type DateRangeFilterProps = {
  date?: string;
  search: string;
  category: string;
  sort: ArticleSort;
};

export default function DateRangeFilter({ date, search, category, sort }: DateRangeFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const selectedRangeFromUrl = useMemo(() => parseArticleDateParam(date), [date]);
  
  // Local state untuk menyimpan pilihan yang belum komplit (baru pilih "from" tapi belum "to")
  const [localRange, setLocalRange] = useState<DateRange | undefined>(selectedRangeFromUrl);
  const [open, setOpen] = useState(false);

  // Sync state lokal ketika parameter URL berubah (misal tombol back/forward di browser)
  useEffect(() => {
    setLocalRange(selectedRangeFromUrl);
  }, [selectedRangeFromUrl]);

  const updateFilter = (range: DateRange | undefined) => {
    setLocalRange(range);

    // Jangan push ke URL jika user baru memilih 'from' dan belum memilih 'to',
    // atau biarkan user membatalkan (range menjadi undefined)
    if (range?.from && !range.to) {
      return;
    }

    let nextDate: string | undefined = undefined;
    if (range?.from && range?.to) {
      nextDate = toArticleDateParam(range.from, range.to);
    }

    const href = buildArticlesHref({
      search,
      category,
      sort,
      date: nextDate,
    });

    startTransition(() => {
      router.push(href, { scroll: false });
    });
    
    // Tutup popover jika user sudah membuat pilihan full rentang tanggal
    if (range?.from && range?.to) {
      setOpen(false);
    }
  };

  const handleReset = () => {
    setLocalRange(undefined);
    setOpen(false);
    
    const href = buildArticlesHref({
      search,
      category,
      sort,
      date: undefined,
    });

    startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  const selectedLabel = useMemo(() => {
    if (localRange?.from) {
      if (localRange.to) {
        return `${format(localRange.from, 'LLL dd, y', { locale: id })} - ${format(
          localRange.to,
          'LLL dd, y',
          { locale: id }
        )}`;
      }
      return format(localRange.from, 'LLL dd, y', { locale: id });
    }
    return <span>Pilih rentang tanggal</span>;
  }, [localRange]);

  return (
    <div className="flex flex-col gap-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id="date"
              variant="outline"
              className={cn(
                'w-full justify-start text-left font-normal border-slate-200 text-slate-700 h-9',
                !localRange?.from && 'text-slate-400'
              )}
              disabled={isPending}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedLabel}
            </Button>
          }
        />

        <PopoverContent className="w-auto p-0" align="center">
          <Calendar
            mode="range"
            defaultMonth={selectedRangeFromUrl?.from}
            selected={localRange}
            onSelect={updateFilter}
            numberOfMonths={2}
            initialFocus
          />
        </PopoverContent>
      </Popover>

      {localRange?.from && localRange?.to ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 h-9 transition-colors"
          disabled={isPending}
          onClick={handleReset}
        >
          <XIcon className="mr-2 h-4 w-4" />
          Reset Rentang Tanggal
        </Button>
      ) : null}
    </div>
  );
}