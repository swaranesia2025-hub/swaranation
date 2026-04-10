import * as React from 'react';
import { useSearchStore } from '@/store/useSearchStore';
import { History, X } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';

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
  const { history, removeHistory, clearHistory } = useSearchStore();
  const debouncedInput = useDebounce(input, 300);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(-1);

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
      className="absolute left-0 top-full z-[100] mt-1 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg fade-in"
    >
      <div className="flex items-center justify-between border-b px-4 py-2 text-xs font-semibold text-gray-500">
        <span>History Pencarian</span>
        {history.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              clearHistory();
            }}
            className="text-red-500 hover:text-red-700"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="max-h-64 overflow-y-auto">
        {filteredHistory.length === 0 ? (
          <div className="px-4 py-3 text-sm text-gray-500 text-center">
            {history.length === 0 ? 'Belum ada riwayat pencarian.' : 'Tidak ada hasil yang sesuai.'}
          </div>
        ) : (
          <ul className="py-1">
            {filteredHistory.map((item, index) => (
              <li
                key={item}
                className={`flex cursor-pointer items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 ${
                  activeIndex === index ? 'bg-gray-100' : ''
                }`}
                onClick={() => onSelect(item)}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <History className="h-4 w-4 shrink-0 text-gray-400" />
                  <span className="truncate">{item}</span>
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
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
