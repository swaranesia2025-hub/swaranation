import Link from 'next/link';
import { buildArticlesHref } from '@/lib/articles-query';
import { ArticleSort } from '@/types/blog';

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  search: string;
  category: string;
  sort: ArticleSort;
  date?: string;
  buildHref?: (query: {
    page: number;
    search: string;
    category: string;
    sort: ArticleSort;
    date?: string;
  }) => string;
};

function buildPageRange(currentPage: number, totalPages: number) {
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  const pages: number[] = [];

  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  return pages;
}

export default function Pagination({
  currentPage,
  totalPages,
  search,
  category,
  sort,
  date,
  buildHref,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageRange(currentPage, totalPages);
  const resolveHref =
    buildHref ??
    ((query: {
      page: number;
      search: string;
      category: string;
      sort: ArticleSort;
      date?: string;
    }) => buildArticlesHref(query));

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      <Link
        href={resolveHref({
          page: Math.max(1, currentPage - 1),
          search,
          category,
          sort,
          date,
        })}
        className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
          currentPage <= 1
            ? 'pointer-events-none border-slate-200 text-slate-300'
            : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0]'
        }`}
      >
        Previous
      </Link>

      {pages.map((page) => (
        <Link
          key={page}
          href={resolveHref({ page, search, category, sort, date })}
          className={`inline-flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors ${
            page === currentPage
              ? 'border-[#0644C0] bg-[#0644C0] text-white'
              : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0]'
          }`}
          aria-current={page === currentPage ? 'page' : undefined}
        >
          {page}
        </Link>
      ))}

      <Link
        href={resolveHref({
          page: Math.min(totalPages, currentPage + 1),
          search,
          category,
          sort,
          date,
        })}
        className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
          currentPage >= totalPages
            ? 'pointer-events-none border-slate-200 text-slate-300'
            : 'border-slate-300 text-slate-700 hover:border-[#0644C0] hover:text-[#0644C0]'
        }`}
      >
        Next
      </Link>
    </nav>
  );
}
