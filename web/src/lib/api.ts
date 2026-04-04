import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import { emitAuthLogoutEvent } from './auth-events';
import type { UserRole } from './roles';
import type {
  ApiArticleCardListResponse,
  ApiCategory,
  ApiPost,
  ApiPostListResponse,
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
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  favoriteTopic: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  username: string;
  role: UserRole;
  bio: string | null;
  avatarUrl: string | null;
  favoriteTopic: string | null;
  createdAt: string;
}

export interface UpdateProfilePayload {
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
  getMyPosts: (params?: { page?: number; limit?: number }) =>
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

  if (params.sort) {
    query.set('sort', params.sort);
  }

  if (params.date?.trim()) {
    query.set('date', params.date.trim());
  }

  return fetchFromApi<ApiPostListResponse>(`/posts?${query.toString()}`);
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
