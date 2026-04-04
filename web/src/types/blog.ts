export type NavItem = {
  label: string;
  href: string;
};

export type ApiAuthor = {
  id: string;
  username: string;
  fullName: string | null;
  avatarUrl: string | null;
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

export type ApiTag = {
  id: string;
  name: string;
  slug: string;
  postCount: number;
};

export type ApiPopularTag = {
  id: string;
  name: string;
  slug: string;
  postCount: number;
};

export type ApiTagAnalyticsResponse = {
  summary: {
    totalTags: number;
    totalTaggedArticles: number;
    totalTagUsages: number;
    mostPopularTag: ApiPopularTag | null;
  };
  topTags: ApiPopularTag[];
  distribution: Array<
    ApiPopularTag & {
      usageSharePercent: number;
    }
  >;
  growth: {
    windowDays: number;
    currentUsageCount: number;
    previousUsageCount: number;
    changePercent: number | null;
    series: Array<{
      date: string;
      usageCount: number;
    }>;
  };
};

export type ApiAdPlacement = 'post_detail' | 'tag_page';

export type ApiAd = {
  id: string;
  title: string;
  image: string;
  description: string | null;
  redirectUrl: string;
  placement: ApiAdPlacement;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    username: string;
    email: string;
  };
};

export type ApiAdListResponse = {
  data: ApiAd[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type NewsletterSubscriberStatus = 'pending' | 'subscribed' | 'unsubscribed';

export type ApiNewsletterSubscriber = {
  id: string;
  email: string;
  status: NewsletterSubscriberStatus;
  createdAt: string;
  updatedAt: string;
};

export type ApiNewsletterSubscriberListResponse = {
  data: ApiNewsletterSubscriber[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ApiNewsletterStats = {
  total: number;
  pending: number;
  subscribed: number;
  unsubscribed: number;
};

export type ApiNewsletterArticleOption = {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
  createdAt: string;
  excerpt: string;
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

export type ApiTagPostListResponse = {
  tag: ApiTag;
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

export type ApiEventImage = {
  id: string;
  eventId: string;
  imageUrl: string;
  caption: string | null;
  order: number;
  createdAt: string;
};

export type ApiEventRelatedArticle = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  thumbnailUrl: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  createdAt: string;
  category: ApiCategory | null;
  author: ApiAuthor;
};

export type ApiEventArticleRelation = {
  id: string;
  eventId: string;
  articleId: string;
  createdAt: string;
  article: ApiEventRelatedArticle;
};

export type ApiEventSummary = {
  id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  coverImage: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  articleCount: number;
  imageCount: number;
};

export type ApiEventDetail = ApiEventSummary & {
  images: ApiEventImage[];
  articles: ApiEventArticleRelation[];
};

export type ApiEventListResponse = {
  data: ApiEventSummary[];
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
  tag?: string;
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
