import Link from 'next/link';
import { buildArticlesHref } from '@/lib/articles-query';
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
  return (
    <aside className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:sticky xl:top-24">
      <form action="/articles" method="get" className="space-y-3">
        <label className="block text-lg font-bold text-slate-900">Search</label>
        <div className="flex rounded-md bg-slate-100 p-1">
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Cari artikel..."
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
      </form>

      <form action="/articles" method="get" className="space-y-3 border-t border-slate-100 pt-5">
        <p className="text-lg font-bold text-slate-900">Urutkan</p>

        {search ? <input type="hidden" name="search" value={search} /> : null}
        {category ? <input type="hidden" name="category" value={category} /> : null}
        {date ? <input type="hidden" name="date" value={date} /> : null}

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="radio"
            name="sort"
            value="latest"
            defaultChecked={sort === 'latest'}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
          />
          Terbaru
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="radio"
            name="sort"
            value="trending"
            defaultChecked={sort === 'trending'}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
          />
          Populer
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="radio"
            name="sort"
            value="oldest"
            defaultChecked={sort === 'oldest'}
            className="h-4 w-4 border-slate-300 text-[#0644C0] focus:ring-[#0644C0]"
          />
          Terlama
        </label>

        <button
          type="submit"
          className="mt-2 w-full rounded-md border border-[#0644C0]/20 py-2 text-sm font-semibold text-[#0644C0] transition-colors hover:bg-blue-50"
        >
          Terapkan
        </button>
      </form>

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
