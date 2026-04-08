'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, ReactNode } from 'react';

export default function ArticleListContainer({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);

  // When search parameters change, it means the navigation (and server fetch) 
  // has completed, so we turn off the loading state.
  useEffect(() => {
    setIsNavigating(false);
  }, [searchParams]);

  // Intercept clicks on links inside this container
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Ignore modified clicks (ctrl+click, shift+click, middle-click)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    const target = (e.target as HTMLElement).closest('a');
    if (!target) return;

    // Check if the click is on a pagination link and it's not the current page
    const isPaginationLink = target.closest('nav[aria-label="Pagination"]');
    const isCurrentPage = target.getAttribute('aria-current') === 'page';
    
    // Also ignore links that are disabled (e.g. pointer-events-none usually applied to disabled prev/next)
    const isDisabled = target.className.includes('pointer-events-none');

    if (isPaginationLink && !isCurrentPage && !isDisabled) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setIsNavigating(true);
    }
  };

  return (
    <div onClick={handleClick}>
      {isNavigating ? fallback : children}
    </div>
  );
}
