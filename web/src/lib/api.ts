import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import { emitAuthLogoutEvent } from './auth-events';
import type { UserRole } from './roles';
import type {
  ApiAd,
  ApiAdListResponse,
  ApiAdPlacement,
  ApiArticleCardListResponse,
  ApiCategory,
  ApiEventDetail,
  ApiEventListResponse,
  ApiEventSummary,
  ApiNewsletterArticleOption,
  ApiNewsletterStats,
  ApiNewsletterSubscriberListResponse,
  ApiPopularTag,
  ApiPost,
  ApiPostListResponse,
  ApiTag,
  ApiTagAnalyticsResponse,
  ApiTagPostListResponse,
  NewsletterSubscriberStatus,
  ArticleQueryParams,
} from '@/types/blog';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const SERVER_API_BASE_URL =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const HOMEPAGE_REVALIDATE_SECONDS = 60;

const sanitizeReturnUrl = (returnUrl?: string) => {
  if (!returnUrl) return '/';
  if (!returnUrl.startsWith('/') || returnUrl.startsWith('//')) return '/';
  return returnUrl;
};

// Tipe untuk token refresh
interface RefreshResponse {
  accessToken: string;
  user: User;
}

export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string | null;
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  socialLinks: SocialLinks | null;
  favoriteTopic: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLinks {
  twitter?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

export interface PublicProfile {
  username: string;
  fullName: string | null;
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  socialLinks: SocialLinks | null;
  favoriteTopic: string | null;
  createdAt: string;
}

export interface PublicAuthorProfile {
  id: string;
  username: string;
  fullName: string | null;
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  socialLinks: SocialLinks | null;
  createdAt: string;
}

export interface UpdateAuthorProfilePayload {
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
  socialLinks?: SocialLinks;
}

export interface UpdateProfilePayload {
  fullName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  favoriteTopic?: string;
}

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface ProfilePostItem {
  id: string;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  views: number;
  thumbnailUrl: string | null;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  _count: {
    comments: number;
    likes?: number;
    bookmarks?: number;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export interface PostInteractionSummary {
  postId: string;
  counts: {
    likes: number;
    bookmarks: number;
  };
  me: {
    liked: boolean;
    bookmarked: boolean;
  };
}

export interface TrackArticleViewResponse {
  counted: boolean;
  views: number;
  cooldownSeconds: number;
  reason?: 'cooldown' | 'bot_filtered';
}

export interface ProfilePostListResponse {
  data: ProfilePostItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SuperadminAuthorListItem {
  id: string;
  username: string;
  email: string;
  joinedAt: string;
  postCount: number;
}

export interface SuperadminAuthorListResponse {
  data: SuperadminAuthorListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalAuthors: number;
    totalPosts: number;
  };
}

export interface SuperadminAuthorPostItem {
  id: string;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  createdAt: string;
  views: number;
}

export interface SuperadminAuthorPostsResponse {
  author: {
    id: string;
    username: string;
    email: string;
    joinedAt: string;
    totalPosts: number;
  };
  data: SuperadminAuthorPostItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalPosts: number;
    publishedPosts: number;
    draftPosts: number;
  };
}

export interface CreateAdPayload {
  title: string;
  image: string;
  description?: string;
  redirectUrl: string;
  placement: ApiAdPlacement;
  isActive?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateAdPayload {
  title?: string;
  image?: string;
  description?: string;
  redirectUrl?: string;
  placement?: ApiAdPlacement;
  isActive?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface NewsletterSubscribePayload {
  email: string;
}

export interface NewsletterSendPayload {
  articleId?: string;
  customTitle?: string;
  customDescription?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  subject?: string;
  scheduleAt?: string;
}

export interface EventQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'published' | 'draft';
}

export interface CreateEventPayload {
  title: string;
  slug?: string;
  description: string;
  coverImage: string;
  isPublished?: boolean;
}

export interface UpdateEventPayload {
  title?: string;
  slug?: string;
  description?: string;
  coverImage?: string;
  isPublished?: boolean;
}

export interface AddEventImagesPayload {
  images: Array<{
    imageUrl: string;
    caption?: string;
    order?: number;
  }>;
}

export interface AddEventArticlePayload {
  articleId: string;
}

// In-memory access token store — tidak pernah disimpan ke localStorage
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

// ─── Axios instance utama ────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Kirim cookie (refresh_token) secara otomatis
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request Interceptor: injeksi access token ────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && config.headers) {
    config.headers['Authorization'] = `Bearer ${accessToken}`;
  }
  return config;
});

// ─── Response Interceptor: auto-refresh saat 401 ──────────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Jika 401 dan bukan dari endpoint refresh/login/register
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        // Antrikan request yang gagal saat proses refresh berlangsung
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          if (originalRequest.headers) {
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
          }
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await api.post<RefreshResponse>('/auth/refresh');
        const newAccessToken = response.data.accessToken;
        setAccessToken(newAccessToken);
        processQueue(null, newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError, null);
        setAccessToken(null);
        emitAuthLogoutEvent();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// ─── Auth API methods ─────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  refresh: () => api.post<RefreshResponse>('/auth/refresh'),

  me: () => api.get<{ user: User }>('/auth/me'),

  getGoogleLoginUrl: (returnUrl?: string) => {
    const params = new URLSearchParams({
      returnUrl: sanitizeReturnUrl(returnUrl),
    });

    return `${API_BASE_URL}/auth/google?${params.toString()}`;
  },
};

// ─── Profile API methods ───────────────────────────────────────
export const profileApi = {
  /** GET /profile/me — requires auth */
  getMyProfile: () => api.get<User>('/profile/me'),

  /** PATCH /profile/me — requires auth */
  updateMyProfile: (data: UpdateProfilePayload) =>
    api.patch<User>('/profile/me', data),

  /** PATCH /profile/me/password — requires auth */
  changeMyPassword: (data: ChangePasswordPayload) =>
    api.patch<{ message: string }>('/profile/me/password', data),

  /** GET /profile/:username — public */
  getPublicProfile: (username: string) =>
    api.get<PublicProfile>(`/profile/${username}`),

  /** GET /profile/me/posts — requires auth */
  getMyPosts: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ProfilePostListResponse>('/profile/me/posts', { params }),

  /** POST /profile/me/avatar — multipart/form-data, field: "file" */
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<User>('/profile/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const usersApi = {
  /** GET /users/:id — public author detail for article modal */
  getPublicAuthorById: (id: string) => api.get<PublicAuthorProfile>(`/users/${id}`),

  /** PUT /users/profile — author only */
  updateMyAuthorProfile: (payload: UpdateAuthorProfilePayload) =>
    api.put<User>('/users/profile', payload),
};

export const eventsApi = {
  getAll: (params?: EventQueryParams) =>
    api.get<ApiEventListResponse>('/events', { params }),

  getBySlug: (slug: string) =>
    api.get<ApiEventDetail>(`/events/${encodeURIComponent(slug)}`),

  create: (payload: CreateEventPayload) =>
    api.post<ApiEventSummary>('/events', payload),

  update: (id: string, payload: UpdateEventPayload) =>
    api.put<ApiEventSummary>(`/events/${id}`, payload),

  remove: (id: string) =>
    api.delete<{ message: string }>(`/events/${id}`),

  addImages: (eventId: string, payload: AddEventImagesPayload) =>
    api.post(`/events/${eventId}/images`, payload),

  removeImage: (imageId: string) =>
    api.delete<{ message: string }>(`/events/images/${imageId}`),

  addArticle: (eventId: string, payload: AddEventArticlePayload) =>
    api.post(`/events/${eventId}/articles`, payload),

  removeArticle: (relationId: string) =>
    api.delete<{ message: string }>(`/events/articles/${relationId}`),
};

export const interactionApi = {
  likePost: (postId: string) =>
    api.post<PostInteractionSummary>(`/posts/${postId}/likes`),

  unlikePost: (postId: string) =>
    api.delete<PostInteractionSummary>(`/posts/${postId}/likes`),

  bookmarkPost: (postId: string) =>
    api.post<PostInteractionSummary>(`/posts/${postId}/bookmarks`),

  unbookmarkPost: (postId: string) =>
    api.delete<PostInteractionSummary>(`/posts/${postId}/bookmarks`),

  getPostInteraction: (postId: string) =>
    api.get<PostInteractionSummary>(`/posts/${postId}/interactions`),

  getMyBookmarks: (params?: { page?: number; limit?: number }) =>
    api.get<ApiPostListResponse>('/me/bookmarks', { params }),
};

export const articleViewsApi = {
  trackView: (postId: string) =>
    api.post<TrackArticleViewResponse>(`/articles/${postId}/view`),
};

export const authorsApi = {
  getAuthors: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<SuperadminAuthorListResponse>('/authors', { params }),

  getAuthorPosts: (
    authorId: string,
    params?: {
      page?: number;
      limit?: number;
      search?: string;
      status?: 'DRAFT' | 'PUBLISHED';
    },
  ) => api.get<SuperadminAuthorPostsResponse>(`/authors/${authorId}/posts`, { params }),
};

export const tagsApi = {
  getAnalytics: (params?: { top?: number; days?: number }) =>
    api.get<ApiTagAnalyticsResponse>('/tags/analytics', { params }),
  getPopular: (params?: { limit?: number }) => api.get<ApiPopularTag[]>('/tags/popular', { params }),
};

export const adsApi = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    placement?: ApiAdPlacement;
    isActive?: boolean;
  }) => api.get<ApiAdListResponse>('/ads', { params }),
  getPublicByPlacement: (placement: ApiAdPlacement) =>
    api.get<ApiAd | null>('/ads/public', {
      params: { placement },
    }),
  create: (payload: CreateAdPayload) => api.post<ApiAd>('/ads', payload),
  update: (id: string, payload: UpdateAdPayload) => api.put<ApiAd>(`/ads/${id}`, payload),
  remove: (id: string) => api.delete<{ message: string }>(`/ads/${id}`),
};

export const newsletterApi = {
  subscribe: (payload: NewsletterSubscribePayload) =>
    api.post<{ message: string }>('/newsletter/subscribe', payload),
  verify: (token: string) =>
    api.get<{ message: string }>('/newsletter/verify', {
      params: { token },
    }),
  unsubscribe: (token: string) =>
    api.get<{ message: string }>('/newsletter/unsubscribe', {
      params: { token },
    }),
  listSubscribers: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: NewsletterSubscriberStatus;
  }) => api.get<ApiNewsletterSubscriberListResponse>('/newsletter/subscribers', { params }),
  getStats: () => api.get<ApiNewsletterStats>('/newsletter/stats'),
  removeSubscriber: (id: string) =>
    api.delete<{ message: string }>(`/newsletter/subscribers/${id}`),
  listArticles: () => api.get<ApiNewsletterArticleOption[]>('/newsletter/articles'),
  send: (payload: NewsletterSendPayload) =>
    api.post<{
      message: string;
      totalRecipients: number;
      queued: number;
      deliveredFallback: number;
      scheduleAt: string | null;
    }>('/newsletter/send', payload),
};

// ─── Upload API methods ───────────────────────────────────────
export const uploadApi = {
  /** POST /upload/image — multipart/form-data, field: "file" */
  uploadImage: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const res = await api.post<{ url: string }>('/upload/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.url;
  },
};

async function fetchFromApi<T>(path: string, revalidate = HOMEPAGE_REVALIDATE_SECONDS): Promise<T> {
  const response = await fetch(`${SERVER_API_BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    next: {
      revalidate,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}. Status: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getFeaturedPost(): Promise<ApiPost> {
  return fetchFromApi<ApiPost>('/posts/featured');
}

export async function getLatestPosts(limit = 6, page = 1): Promise<ApiPostListResponse> {
  return fetchFromApi<ApiPostListResponse>(`/posts?limit=${limit}&page=${page}`);
}

export async function getTrendingPosts(limit = 5): Promise<ApiPost[]> {
  return fetchFromApi<ApiPost[]>(`/posts/trending?limit=${limit}`);
}

export async function getCategories(): Promise<ApiCategory[]> {
  return fetchFromApi<ApiCategory[]>('/categories');
}

export async function getArticles(params: ArticleQueryParams): Promise<ApiPostListResponse> {
  const query = new URLSearchParams();

  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 9));

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }

  if (params.category?.trim()) {
    query.set('category', params.category.trim());
  }

  if (params.tag?.trim()) {
    query.set('tag', params.tag.trim());
  }

  if (params.sort) {
    query.set('sort', params.sort);
  }

  if (params.date?.trim()) {
    query.set('date', params.date.trim());
  }

  return fetchFromApi<ApiPostListResponse>(`/posts?${query.toString()}`);
}

export async function getTagBySlug(slug: string): Promise<ApiTag> {
  return fetchFromApi<ApiTag>(`/tags/${encodeURIComponent(slug)}`);
}

export async function getArticlesByTag(
  slug: string,
  params: Omit<ArticleQueryParams, 'category' | 'tag'>,
): Promise<ApiTagPostListResponse> {
  const query = new URLSearchParams();

  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 9));

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }

  if (params.sort) {
    query.set('sort', params.sort);
  }

  if (params.date?.trim()) {
    query.set('date', params.date.trim());
  }

  return fetchFromApi<ApiTagPostListResponse>(
    `/tags/${encodeURIComponent(slug)}/posts?${query.toString()}`,
  );
}

export async function getPopularTags(limit = 10): Promise<ApiPopularTag[]> {
  const safeLimit = Math.min(30, Math.max(1, Number(limit || 10)));

  return fetchFromApi<ApiPopularTag[]>(`/tags/popular?limit=${safeLimit}`, 120);
}

export async function getPublicAdByPlacement(
  placement: ApiAdPlacement,
): Promise<ApiAd | null> {
  return fetchFromApi<ApiAd | null>(`/ads/public?placement=${placement}`, 120);
}

export async function getPublicEvents(params?: EventQueryParams): Promise<ApiEventListResponse> {
  const query = new URLSearchParams();

  query.set('page', String(params?.page ?? 1));
  query.set('limit', String(params?.limit ?? 12));

  if (params?.search?.trim()) {
    query.set('search', params.search.trim());
  }

  if (params?.status) {
    query.set('status', params.status);
  }

  return fetchFromApi<ApiEventListResponse>(`/events?${query.toString()}`);
}

export async function getPublicEventBySlug(slug: string): Promise<ApiEventDetail> {
  return fetchFromApi<ApiEventDetail>(`/events/${encodeURIComponent(slug)}`);
}

export async function getExploreArticles(
  params: Pick<ArticleQueryParams, 'category' | 'limit'>,
  signal?: AbortSignal,
): Promise<ApiArticleCardListResponse> {
  const response = await api.get<ApiArticleCardListResponse>('/articles', {
    params: {
      page: 1,
      limit: Math.min(6, Math.max(1, Number(params.limit ?? 5))),
      category: params.category?.trim() || undefined,
    },
    signal,
  });

  return response.data;
}

export async function getHomepageData() {
  const [featuredPost, latestResponse, trendingPosts, categories] = await Promise.all([
    getFeaturedPost(),
    getLatestPosts(6, 1),
    getTrendingPosts(5),
    getCategories(),
  ]);

  return {
    featuredPost,
    latestPosts: latestResponse.data,
    trendingPosts,
    categories,
  };
}

export default api;
