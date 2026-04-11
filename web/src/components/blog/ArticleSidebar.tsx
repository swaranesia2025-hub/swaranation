'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import Form from 'next/form';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp, Filter } from 'lucide-react';
import DateFilter from '@/components/article/DateFilter';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { buildArticlesHref } from '@/lib/articles-query';
import { buildTagHref, extractTagSlugFromSearchInput } from '@/lib/tag-utils';
import { ApiCategory, ArticleSort } from '@/types/blog';
import { useSearchStore } from '@/store/useSearchStore';
import { SearchDropdown } from '@/components/ui/SearchDropdown';
import React from 'react';

type ArticleSidebarProps = {
  search: string;
  category: string;
  sort: ArticleSort;
  date?: string;
  categories: ApiCategory[];
};

function SidebarSearchInput({
  searchInput,
  setSearchInput,
  isHashtagSearch,
  onSelectKeyword,
}: {
  searchInput: string;
  setSearchInput: (v: string) => void;
  isHashtagSearch: boolean;
  onSelectKeyword: (keyword: string) => void;
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const { addHistory } = useSearchStore();

  return (
    <div className="relative flex-1">
      <input
        ref={searchInputRef}
        type="search"
        name="search"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        onFocus={() => setIsSearchFocused(true)}
        autoComplete="off"
        aria-describedby={isHashtagSearch ? 'article-search-hint' : undefined}
        placeholder="Cari judul, kategori, atau #tag..."
        className="h-10 w-full rounded-md border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 text-sm text-slate-700 dark:text-neutral-200 outline-none placeholder:text-slate-400 focus:border-[#0644C0] focus:ring-1 focus:ring-[#0644C0] dark:focus:border-blue-500"
      />
      <SearchDropdown
        input={searchInput}
        isOpen={isSearchFocused}
        onClose={() => setIsSearchFocused(false)}
        onSelect={(keyword) => {
          setSearchInput(keyword);
          setIsSearchFocused(false);
          addHistory(keyword);
          onSelectKeyword(keyword);
        }}
        inputRef={searchInputRef}
      />
    </div>
  );
}

export default function ArticleSidebar({
  search,
  category,
  sort,
  date,
  categories,
}: ArticleSidebarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(search);
  const { addHistory } = useSearchStore();

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const handleSortChange = (newSort: ArticleSort) => {
    const href = buildArticlesHref({ search, category, sort: newSort, date });
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const nextSearch = String(formData.get('search') ?? '').trim();
    if (nextSearch) {
      addHistory(nextSearch);
    }
    const nextCategory = String(formData.get('category') ?? '').trim();
    const nextSortRaw = String(formData.get('sort') ?? '').trim();
    const nextDate = String(formData.get('date') ?? '').trim();
    const nextSort: ArticleSort =
      nextSortRaw === 'trending' || nextSortRaw === 'oldest' ? nextSortRaw : 'latest';

    const tagSlug = extractTagSlugFromSearchInput(nextSearch);
    if (tagSlug) {
      startTransition(() => {
        router.push(buildTagHref(tagSlug, { sort: nextSort, date: nextDate }), {
          scroll: false,
        });
      });
      return;
    }

    startTransition(() => {
      router.push(
        buildArticlesHref({
          search: nextSearch,
          category: nextCategory,
          sort: nextSort,
          date: nextDate,
        }),
        { scroll: false },
      );
    });
  };

  const isHashtagSearch = searchInput.trim().startsWith('#');
  const searchTagSlug = extractTagSlugFromSearchInput(searchInput);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <aside className="space-y-6 rounded-xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 p-5 shadow-sm xl:sticky xl:top-24">
      <Collapsible open={isOpen} onOpenChange={setIsOpen} className="lg:hidden w-full">
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full flex justify-between items-center text-slate-700 dark:text-neutral-200 font-semibold border-slate-300 dark:border-neutral-700 shadow-sm py-5 px-4 mb-4" onClick={() => setIsOpen(!isOpen)}>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              <span>Filter</span>
            </div>
            {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-6 animate-in slide-in-from-top-2 duration-300 mt-2">
          {renderSidebarContent('mobile-sort')}
        </CollapsibleContent>
      </Collapsible>

      {/* Tampilan Desktop & Tablet Lebar (Selalu Terbuka, Tanpa Toggle) */}
      <div className="hidden lg:block space-y-6">
        {renderSidebarContent('desktop-sort')}
      </div>
    </aside>
  );

  function renderSidebarContent(sortNameGroup: string) {
    return (
      <>
        <Form action="/articles" className="space-y-3" onSubmit={handleSearchSubmit}>
          <label className="block text-lg font-bold text-slate-900 dark:text-white">Pencarian</label>
          <div className="flex flex-col sm:flex-row gap-2 rounded-md bg-transparent">
            <SidebarSearchInput
              searchInput={searchInput}
              setSearchInput={setSearchInput}
              isHashtagSearch={isHashtagSearch}
              onSelectKeyword={(keyword) => {
                const tagSlug = extractTagSlugFromSearchInput(keyword);
                const href = tagSlug
                  ? buildTagHref(tagSlug, { sort, date })
                  : buildArticlesHref({ search: keyword, category, sort, date });
                startTransition(() => {
                  router.push(href, { scroll: false });
                });
              }}
            />
            {category ? <input type="hidden" name="category" value={category} /> : null}
            {sort !== 'latest' ? <input type="hidden" name="sort" value={sort} /> : null}
            {date ? <input type="hidden" name="date" value={date} /> : null}
            <button
              type="submit"
              className="h-10 rounded-md bg-[#0644C0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
            >
              Cari
            </button>
          </div>
          {isHashtagSearch ? (
            <p id="article-search-hint" className="text-xs font-semibold text-[#0644C0] dark:text-blue-400">
              {searchTagSlug
                ? `Tekan Enter untuk membuka halaman tag #${searchTagSlug}`
                : 'Tag tidak valid, gunakan huruf, angka, atau tanda -'}
            </p>
          ) : null}
        </Form>

        <div className="space-y-4 border-t border-slate-100 dark:border-neutral-800 pt-5">
          <p className="text-lg font-bold text-slate-900 dark:text-white">Filter Tanggal</p>
          <DateFilter search={search} category={category} sort={sort} date={date} />
        </div>

        <div className="space-y-3 border-t border-slate-100 dark:border-neutral-800 pt-5">
          <p className="text-lg font-bold text-slate-900 dark:text-white">Urutkan</p>

          <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-neutral-300 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="radio"
              name={sortNameGroup}
              value="latest"
              checked={sort === 'latest'}
              onChange={(e) => e.target.checked && handleSortChange('latest')}
              className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
              disabled={isPending}
            />
            Terbaru
          </label>
          <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-neutral-300 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="radio"
              name={sortNameGroup}
              value="trending"
              checked={sort === 'trending'}
              onChange={(e) => e.target.checked && handleSortChange('trending')}
              className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
              disabled={isPending}
            />
            Populer
          </label>
          <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-neutral-300 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
            <input
              type="radio"
              name={sortNameGroup}
              value="oldest"
              checked={sort === 'oldest'}
              onChange={(e) => e.target.checked && handleSortChange('oldest')}
              className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
              disabled={isPending}
            />
            Terlama
          </label>
        </div>

        <div className="space-y-3 border-t border-slate-100 dark:border-neutral-800 pt-5">
          <p className="text-lg font-bold text-slate-900 dark:text-white">Kategori</p>

          <ul className="space-y-2 text-sm text-slate-600 dark:text-neutral-400">
            <li>
              <Link
                href={buildArticlesHref({ search, category: '', sort, date })}
                className={`block transition-colors hover:text-[#0644C0] dark:hover:text-blue-400 ${
                  category ? '' : 'font-semibold text-[#0644C0] dark:text-blue-400'
                }`}
              >
                Semua
              </Link>
            </li>
            {categories.map((item) => (
              <li key={item.id}>
                <Link
                  href={buildArticlesHref({ search, category: item.slug, sort, date })}
                  className={`block transition-colors hover:text-[#0644C0] dark:hover:text-blue-400 ${
                    category === item.slug ? 'font-semibold text-[#0644C0] dark:text-blue-400' : ''
                  }`}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </>
    );
  }
}

