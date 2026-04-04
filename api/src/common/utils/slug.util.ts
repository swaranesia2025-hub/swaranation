export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function buildUniqueSlug(base: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  return (async () => {
    const baseSlug = slugify(base) || `post-${Date.now()}`;

    if (!(await exists(baseSlug))) {
      return baseSlug;
    }

    for (let i = 2; i <= 9999; i++) {
      const candidate = `${baseSlug}-${i}`;
      if (!(await exists(candidate))) {
        return candidate;
      }
    }

    return `${baseSlug}-${Date.now()}`;
  })();
}
