import { ApiPost, PostPreview } from '@/types/blog';

export function extractTextFromContent(content: string): string {
  if (!content) return '';
  
  const trimmed = content.trim();
  if (!trimmed.startsWith('{')) return trimmed;

  try {
    const json = JSON.parse(trimmed);
    let text = '';
    
    // Recursive function to extract text
    const extract = (node: any) => {
      if (node.type === 'text' && node.text) {
        text += node.text;
      }
      if (node.content && Array.isArray(node.content)) {
        node.content.forEach((child: any) => {
          extract(child);
          if (child.type === 'paragraph' || child.type === 'heading') {
            text += ' '; // Add space after block elements
          }
        });
      }
    };
    
    extract(json);
    return text.trim();
  } catch (e) {
    // If JSON parse fails due to truncation, extract "text" values using Regex
    const textMatches = Array.from(trimmed.matchAll(/"text"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/g));
    if (textMatches.length > 0) {
      return textMatches
        .map(m => m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"'))
        .join(' ')
        .trim();
    }
    
    // If regex fails too, strip obvious JSON structure or return empty to avoid breaking layout
    return '';
  }
}

export function formatPublishedDate(dateValue: string | null) {
  if (!dateValue) {
    return '-';
  }

  const date = new Date(dateValue);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeDate(dateValue: string | null) {
  if (!dateValue) {
    return '-';
  }

  const date = new Date(dateValue);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  
  const diffInSecs = Math.floor(diffInMs / 1000);
  const diffInMins = Math.floor(diffInSecs / 60);
  const diffInHours = Math.floor(diffInMins / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInMins < 1) {
    return 'baru saja';
  }
  
  if (diffInHours < 1) {
    return `${diffInMins} menit lalu`;
  }
  
  if (diffInDays < 1) {
    return `${diffInHours} jam lalu`;
  }

  if (diffInDays === 1) {
    return 'kemarin';
  }

  if (diffInDays < 30) {
    return `${diffInDays} hari lalu`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);

  if (diffInMonths < 12) {
    return `${diffInMonths} bulan lalu`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} tahun lalu`;
}

export function mapPostPreview(post: ApiPost): PostPreview {
  const category = post.category ?? post.categories[0];
  const authorName = post.author.fullName?.trim() || 'Penulis';

  return {
    id: post.id,
    title: post.title,
    href: `/posts/${post.slug}`,
    excerpt: extractTextFromContent(post.excerpt ?? ''),
    category: category?.name ?? 'Tanpa Kategori',
    author: authorName,
    publishedAt: formatPublishedDate(post.publishedAt ?? post.createdAt),
    readTime: formatRelativeDate(post.publishedAt ?? post.createdAt),
    thumbnail:
      post.thumbnailUrl ??
      'https://placehold.co/900x620/e9efff/0f172a?text=urgenz.blog',
  };
}
