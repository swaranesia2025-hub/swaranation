export type NavItem = {
  label: string;
  href: string;
};

export type ApiAuthor = {
  id: string;
  username: string;
};

export type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  postCount?: number;
  _count?: {
    posts: number;
  };
};

export type ApiPost = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  thumbnailUrl: string | null;
  tags: string[];
  status: 'DRAFT' | 'PUBLISHED';
  views: number;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
  author: ApiAuthor;
  category: ApiCategory | null;
  categories: ApiCategory[];
  _count: {
    comments: number;
    likes: number;
    bookmarks: number;
  };
};

export type ApiPostListResponse = {
  data: ApiPost[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ApiArticleCard = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  thumbnailUrl: string | null;
  tags: string[];
  views: number;
  isFeatured: boolean;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  createdAt: string;
  author: ApiAuthor;
  category: ApiCategory | null;
  categories: ApiCategory[];
  _count: {
    comments: number;
    likes: number;
    bookmarks: number;
  };
};

export type ApiArticleCardListResponse = {
  data: ApiArticleCard[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ArticleSort = 'latest' | 'trending' | 'oldest';

export type ArticleQueryParams = {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  sort?: ArticleSort;
  date?: string;
};

export type PostPreview = {
  id: string;
  title: string;
  href: string;
  excerpt: string;
  category: string;
  author: string;
  publishedAt: string;
  readTime?: string;
  views?: string;
  thumbnail: string;
};

export type TrendingPost = {
  id: string;
  title: string;
  href: string;
  thumbnail: string;
  category: string;
  publishedAt: string | null;
  views: number;
};

export type FooterLinkGroup = {
  title: string;
  links: NavItem[];
};
