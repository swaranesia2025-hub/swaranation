import { redirect } from 'next/navigation';

type SearchParamsValue = string | string[] | undefined;

type TagAliasPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, SearchParamsValue>>;
};

export default async function TagAliasPage({ params, searchParams }: TagAliasPageProps) {
  const [resolvedParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve({} as Record<string, SearchParamsValue>),
  ]);

  const encodedSlug = encodeURIComponent(decodeURIComponent(resolvedParams.slug));
  const query = new URLSearchParams();

  Object.entries(resolvedSearchParams).forEach(([key, rawValue]) => {
    if (typeof rawValue === 'string') {
      if (rawValue.length > 0) {
        query.append(key, rawValue);
      }
      return;
    }

    if (Array.isArray(rawValue)) {
      rawValue.forEach((value) => {
        if (value.length > 0) {
          query.append(key, value);
        }
      });
    }
  });

  const serialized = query.toString();
  redirect(serialized ? `/tags/${encodedSlug}?${serialized}` : `/tags/${encodedSlug}`);
}
