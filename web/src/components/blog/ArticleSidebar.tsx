'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import Form from 'next/form';
import { useRouter } from 'next/navigation';
import DateFilter from '@/components/article/DateFilter';
import { buildArticlesHref } from '@/lib/articles-query';
import { buildTagHref, extractTagSlugFromSearchInput } from '@/lib/tag-utils';
import { ApiCategory, ArticleSort } from '@/types/blog';

type ArticleSidebarProps = {
  search: string;
  category: string;
  sort: ArticleSort;
  date?: string;
  categories: ApiCategory[];
};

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

  return (
    <aside className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:sticky xl:top-24">
      <Form action="/articles" className="space-y-3" onSubmit={handleSearchSubmit}>
        <label className="block text-lg font-bold text-slate-900">Pencarian</label>
        <div className="flex rounded-md bg-slate-100 p-1">
          <input
            type="search"
            name="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-describedby={isHashtagSearch ? 'article-search-hint' : undefined}
            placeholder="Cari judul, isi, atau #tag..."
            className="h-9 flex-1 bg-transparent px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />
          {category ? <input type="hidden" name="category" value={category} /> : null}
          {sort !== 'latest' ? <input type="hidden" name="sort" value={sort} /> : null}
          {date ? <input type="hidden" name="date" value={date} /> : null}
          <button
            type="submit"
            className="h-9 rounded-md bg-[#0644C0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
          >
            Cari
          </button>
        </div>
        {isHashtagSearch ? (
          <p id="article-search-hint" className="text-xs font-semibold text-[#0644C0]">
            {searchTagSlug
              ? `Tekan Enter untuk membuka halaman tag #${searchTagSlug}`
              : 'Tag tidak valid, gunakan huruf, angka, atau tanda -'}
          </p>
        ) : null}
      </Form>

      <div className="space-y-3 border-t border-slate-100 pt-5">
        <p className="text-lg font-bold text-slate-900">Filter Tanggal</p>
        <DateFilter search={search} category={category} sort={sort} date={date} />
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-5">
        <p className="text-lg font-bold text-slate-900">Urutkan</p>

        <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
          <input
            type="radio"
            name="sort"
            value="latest"
            checked={sort === 'latest'}
            onChange={(e) => e.target.checked && handleSortChange('latest')}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
            disabled={isPending}
          />
          Terbaru
        </label>
        <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
          <input
            type="radio"
            name="sort"
            value="trending"
            checked={sort === 'trending'}
            onChange={(e) => e.target.checked && handleSortChange('trending')}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
            disabled={isPending}
          />
          Populer
        </label>
        <label className={`flex cursor-pointer items-center gap-2 text-sm text-slate-700 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}>
          <input
            type="radio"
            name="sort"
            value="oldest"
            checked={sort === 'oldest'}
            onChange={(e) => e.target.checked && handleSortChange('oldest')}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
            disabled={isPending}
          />
          Terlama
        </label>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-5">
        <p className="text-lg font-bold text-slate-900">Kategori</p>

        <ul className="space-y-2 text-sm text-slate-600">
          <li>
            <Link
              href={buildArticlesHref({ search, category: '', sort, date })}
              className={`block transition-colors hover:text-[#0644C0] ${
                category ? '' : 'font-semibold text-[#0644C0]'
              }`}
            >
              Semua
            </Link>
          </li>
          {categories.map((item) => (
            <li key={item.id}>
              <Link
                href={buildArticlesHref({ search, category: item.slug, sort, date })}
                className={`block transition-colors hover:text-[#0644C0] ${
                  category === item.slug ? 'font-semibold text-[#0644C0]' : ''
                }`}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
