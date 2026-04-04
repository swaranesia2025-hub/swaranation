import { ApiCategory, ArticleSort } from '@/types/blog';

type FilterBarProps = {
  search: string;
  category: string;
  sort: ArticleSort;
  categories: ApiCategory[];
};

export default function FilterBar({
  search,
  category,
  sort,
  categories,
}: FilterBarProps) {
  return (
    <form
      action="/articles"
      method="get"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_180px_auto] md:items-end">
        <label className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search
          </span>
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Cari artikel, topik, atau keyword..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-[#0644C0]"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Category
          </span>
          <select
            name="category"
            defaultValue={category}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-[#0644C0]"
          >
            <option value="">Semua kategori</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Sort
          </span>
          <select
            name="sort"
            defaultValue={sort}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition-colors focus:border-[#0644C0]"
          >
            <option value="latest">Terbaru</option>
            <option value="trending">Terpopuler</option>
          </select>
        </label>

        <input type="hidden" name="page" value="1" />

        <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
          <button
            type="submit"
            className="h-11 rounded-xl bg-[#0644C0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#08399f]"
          >
            Terapkan
          </button>
          <a
            href="/articles"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-colors hover:border-[#0644C0] hover:text-[#0644C0]"
          >
            Reset
          </a>
        </div>
      </div>
    </form>
  );
}
