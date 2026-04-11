import * as React from 'react';
import { useSearchStore } from '@/store/useSearchStore';
import { X, TrendingUp } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { useQuery } from '@tanstack/react-query';
import { tagsApi } from '@/lib/api';

interface SearchDropdownProps {
  input: string;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (keyword: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

export function SearchDropdown({
  input,
  isOpen,
  onClose,
  onSelect,
  inputRef,
}: SearchDropdownProps) {
  const { history, removeHistory } = useSearchStore();
  const debouncedInput = useDebounce(input, 300);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(-1);

  // Fetch popular tags dynamically
  const { data: popularTagsData } = useQuery({
    queryKey: ['popular-tags-search'],
    queryFn: async () => {
      const response = await tagsApi.getPopular({ limit: 5 });
      return response.data;
    },
    staleTime: 60 * 1000 * 5, // 5 mins
  });

  const popularSearches = React.useMemo(() => {
    if (!popularTagsData) return [];
    return popularTagsData.map((tag, index) => ({
      rank: index + 1,
      term: tag.name,
      isTrending: index < 3,
    }));
  }, [popularTagsData]);

  // Filter history based on debounced input (if any)
  const filteredHistory = React.useMemo(() => {
    if (!debouncedInput.trim()) return history;
    return history.filter((h) =>
      h.toLowerCase().includes(debouncedInput.trim().toLowerCase())
    );
  }, [history, debouncedInput]);

  // Click outside to close
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside); 
  }, [isOpen, onClose, inputRef]);

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev < filteredHistory.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter') {
        // If an item is active, select it
        if (activeIndex >= 0 && activeIndex < filteredHistory.length) {
          e.preventDefault();
          onSelect(filteredHistory[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);        
  }, [isOpen, activeIndex, filteredHistory, onSelect, onClose]);

  // Reset active index when input changes
  React.useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedInput]);

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute left-[-16px] sm:left-auto sm:right-[-16px] top-full z-[100] mt-2 w-[calc(100vw-32px)] sm:w-[450px] max-w-[100vw] overflow-hidden rounded-[24px] border border-gray-100 bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] p-2 fade-in"
    >
      <div className="p-2">
        {/* Popular Searches */}
        {popularSearches.length > 0 && (
          <div className="mb-6">
            <h3 className="mb-3 px-2 text-[14px] font-bold text-black flex items-center gap-1">
              Yang sedang ramai dicari <span>🔥</span>
            </h3>
            <ul className="space-y-1">
              {popularSearches.map((item) => (
                <li
                  key={item.rank}
                  className="flex cursor-pointer items-center justify-between group rounded-[8px] hover:bg-gray-50 px-2 py-2"
                    onClick={() => onSelect(item.term.startsWith('#') ? item.term : `#${item.term}`)}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-black text-[14px]">#{item.rank}</span>
                    <span className="text-gray-600 text-[14px] group-hover:text-[#0644C0] transition-colors">{item.term}</span>
                  </div>
                  {item.isTrending && (
                    <TrendingUp className="h-[18px] w-[18px] text-red-500" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recent Searches */}
        <div>
          <h3 className="mb-2 px-2 text-[14px] font-bold text-black">
            Terakhir yang dicari
          </h3>
          {filteredHistory.length === 0 ? (
             <div className="px-2 py-2 text-sm text-gray-500">Belum ada riwayat pencarian.</div>
          ) : (
            <ul className="">
              {filteredHistory.map((item, index) => (
                <li
                  key={item}
                  className="flex cursor-pointer items-center justify-between py-2 hover:bg-gray-50 px-2 rounded-[8px]"
                  onClick={() => onSelect(item)}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="truncate text-[14px] text-gray-700">{item}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      removeHistory(item);
                    }}
                    className="p-1 text-gray-400 hover:text-red-500 rounded-full hover:bg-gray-200"
                    aria-label="Remove history item"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

