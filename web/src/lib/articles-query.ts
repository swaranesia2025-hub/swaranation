import { ArticleSort } from '@/types/blog';

const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})((?:,|~)(\d{4}-\d{2}-\d{2}))?$/;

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

  const validateDateOnlyStr = (dtStr: string): string | undefined => {
    const subMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dtStr);
    if (!subMatch) return undefined;
    
    const year = Number(subMatch[1]);
    const month = Number(subMatch[2]);
    const day = Number(subMatch[3]);

    const parsed = new Date(Date.UTC(year, month - 1, day));
    const isValidDate =
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() + 1 === month &&
      parsed.getUTCDate() === day;

    if (!isValidDate) return undefined;
    return `${subMatch[1]}-${subMatch[2]}-${subMatch[3]}`;
  }

  const start = validateDateOnlyStr(match[1]);
  if (!start) return undefined;

  if (match[3]) {
    const end = validateDateOnlyStr(match[3]);
    if (!end) return undefined;
    return `${start},${end}`;
  }

  return start;
}

export type DateRangeObject = { from: Date | undefined; to?: Date | undefined };

export function parseArticleDateParam(value?: string | null): DateRangeObject | undefined {
  const normalized = normalizeArticleDateParam(value);

  if (!normalized) {
    return undefined;
  }

  const parts = normalized.split(',');
  if (parts.length === 1) {
    const [year, month, day] = parts[0].split('-').map(Number);
    return { from: new Date(year, month - 1, day), to: new Date(year, month - 1, day) };
  } else {
    const [sY, sM, sD] = parts[0].split('-').map(Number);
    const [eY, eM, eD] = parts[1].split('-').map(Number);
    return {
      from: new Date(sY, sM - 1, sD),
      to: new Date(eY, eM - 1, eD),
    };
  }
}

export function toArticleDateParam(from: Date, to?: Date): string {
  const formatComponent = (date: Date) => {
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  if (!to) return formatComponent(from);
  return `${formatComponent(from)},${formatComponent(to)}`;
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