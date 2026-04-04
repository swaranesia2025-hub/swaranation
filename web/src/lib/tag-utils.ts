import { normalizeArticleDateParam } from '@/lib/articles-query';
import type { ArticleSort } from '@/types/blog';

export function toTagSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function extractTagSlugFromSearchInput(value: string) {
  const trimmed = value.trim();

  if (!trimmed.startsWith('#')) {
    return null;
  }

  const candidate = trimmed.replace(/^#+/, '');
  const slug = toTagSlug(candidate);

  return slug || null;
}

type BuildTagHrefOptions = {
  sort?: ArticleSort;
  date?: string;
};

export function buildTagHref(slug: string, options: BuildTagHrefOptions = {}) {
  const normalizedSlug = toTagSlug(slug);

  if (!normalizedSlug) {
    return '/articles';
  }

  const params = new URLSearchParams();

  if (options.sort && options.sort !== 'latest') {
    params.set('sort', options.sort);
  }

  const normalizedDate = normalizeArticleDateParam(options.date);
  if (normalizedDate) {
    params.set('date', normalizedDate);
  }

  const serialized = params.toString();
  const base = `/tags/${encodeURIComponent(normalizedSlug)}`;

  return serialized ? `${base}?${serialized}` : base;
}
