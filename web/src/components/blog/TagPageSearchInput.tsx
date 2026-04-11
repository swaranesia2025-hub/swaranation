'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { SearchDropdown } from '@/components/ui/SearchDropdown';
import { useSearchStore } from '@/store/useSearchStore';
import { buildTagHref, extractTagSlugFromSearchInput } from '@/lib/tag-utils';
import type { ArticleSort } from '@/types/blog';

interface TagPageSearchInputProps {
  tagSlug: string;
  initialSearch: string;
  sort: ArticleSort;
  date?: string;
}

export default function TagPageSearchInput({
  tagSlug,
  initialSearch,
  sort,
  date,
}: TagPageSearchInputProps) {
  const router = useRouter();
  const { addHistory } = useSearchStore();
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextSearch = searchInput.trim();

    if (nextSearch) {
      addHistory(nextSearch);
    }

    const hashtagSlug = extractTagSlugFromSearchInput(nextSearch);
    if (hashtagSlug) {
      router.push(buildTagHref(hashtagSlug, { sort, date }));
      return;
    }

    // Construct URL with query params
    const params = new URLSearchParams();
    if (nextSearch) params.set('search', nextSearch);
    if (sort && sort !== 'latest') params.set('sort', sort);
    if (date) params.set('date', date);
    
    const queryStr = params.toString();
    router.push("/tags/" + encodeURIComponent(tagSlug) + (queryStr ? '?' + queryStr : ''));
  };

  const handleSelectKeyword = (keyword: string) => {
    const nextSearch = keyword.trim();
    setSearchInput(nextSearch);
    setIsSearchFocused(false);

    if (nextSearch) {
      addHistory(nextSearch);
    }

    const hashtagSlug = extractTagSlugFromSearchInput(nextSearch);
    if (hashtagSlug) {
      router.push(buildTagHref(hashtagSlug, { sort, date }));
      return;
    }

    const params = new URLSearchParams();
    if (nextSearch) params.set('search', nextSearch);
    if (sort && sort !== 'latest') params.set('sort', sort);
    if (date) params.set('date', date);
    
    const queryStr = params.toString();
    router.push("/tags/" + encodeURIComponent(tagSlug) + (queryStr ? '?' + queryStr : ''));
  };

  return (
    <div className="relative w-full max-w-xl">
      <form
        onSubmit={handleSubmit}
        className="flex w-full rounded-md bg-slate-100 p-1 dark:bg-neutral-800 relative z-20"
      >
        <input
          ref={searchInputRef}
          type="search"
          name="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onFocus={() => setIsSearchFocused(true)}
          placeholder="Cari di dalam tag ini atau #tag"
          className="h-9 flex-1 bg-transparent px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-neutral-300 dark:placeholder:text-slate-500"
          autoComplete="off"
        />
        <button
          type="submit"
          className="h-9 rounded-md bg-[#0644C0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
        >
          Cari
        </button>
      </form>
      <SearchDropdown
        input={searchInput}
        isOpen={isSearchFocused}
        onClose={() => setIsSearchFocused(false)}
        onSelect={handleSelectKeyword}
        inputRef={searchInputRef}
      />
    </div>
  );
}
