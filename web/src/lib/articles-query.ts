import { ArticleSort } from '@/types/blog';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export type ArticlesRouteQuery = {
  page?: number;
  search?: string;
  category?: string;
  sort?: ArticleSort;
  date?: string;
};

export function normalizeArticleDateParam(value?: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  const match = DATE_PATTERN.exec(trimmed);

  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  const isValidDate =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day;

  if (!isValidDate) {
    return undefined;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function parseArticleDateParam(value?: string | null): Date | undefined {
  const normalized = normalizeArticleDateParam(value);

  if (!normalized) {
    return undefined;
  }

  const [year, month, day] = normalized.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toArticleDateParam(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function buildArticlesHref(query: ArticlesRouteQuery = {}) {
  const params = new URLSearchParams();

  const page = Math.max(1, Math.floor(query.page ?? 1));
  if (page > 1) {
    params.set('page', String(page));
  }

  if (query.search?.trim()) {
    params.set('search', query.search.trim());
  }

  if (query.category?.trim()) {
    params.set('category', query.category.trim());
  }

  if (query.sort && query.sort !== 'latest') {
    params.set('sort', query.sort);
  }

  const normalizedDate = normalizeArticleDateParam(query.date);
  if (normalizedDate) {
    params.set('date', normalizedDate);
  }

  const serialized = params.toString();
  return serialized ? `/articles?${serialized}` : '/articles';
}