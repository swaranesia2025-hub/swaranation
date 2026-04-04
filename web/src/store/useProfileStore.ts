import { create } from 'zustand';
import {
  profileApi,
  User,
  PublicProfile,
  UpdateProfilePayload,
  ProfilePostItem,
} from '../lib/api';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ProfileState {
  // Own profile (requires auth)
  profile: User | null;
  isLoadingProfile: boolean;
  profileError: string | null;

  // Public profile being viewed
  publicProfile: PublicProfile | null;
  isLoadingPublic: boolean;
  publicError: string | null;

  // Own posts (profile)
  myPosts: ProfilePostItem[];
  myPostsMeta: PaginationMeta | null;
  isLoadingMyPosts: boolean;
  myPostsError: string | null;

  // Actions
  fetchMyProfile: () => Promise<void>;
  updateMyProfile: (data: UpdateProfilePayload) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  fetchPublicProfile: (username: string) => Promise<void>;
  fetchMyPosts: (params?: { page?: number; limit?: number }) => Promise<void>;
  clearPublicProfile: () => void;
  clearProfileError: () => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  profile: null,
  isLoadingProfile: false,
  profileError: null,

  publicProfile: null,
  isLoadingPublic: false,
  publicError: null,

  myPosts: [],
  myPostsMeta: null,
  isLoadingMyPosts: false,
  myPostsError: null,

  /**
   * Fetch the logged-in user's own full profile
   */
  fetchMyProfile: async () => {
    set({ isLoadingProfile: true, profileError: null });
    try {
      const response = await profileApi.getMyProfile();
      set({ profile: response.data, isLoadingProfile: false });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load profile';
      set({ isLoadingProfile: false, profileError: message });
    }
  },

  /**
   * Update own profile fields (bio, avatarUrl, topik favorit)
   */
  updateMyProfile: async (data: UpdateProfilePayload) => {
    set({ isLoadingProfile: true, profileError: null });
    try {
      const response = await profileApi.updateMyProfile(data);
      set({ profile: response.data, isLoadingProfile: false });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to update profile';
      set({ isLoadingProfile: false, profileError: message });
      throw err; // re-throw so caller can handle (e.g. show toast)
    }
  },

  /**
   * Upload a new avatar image and update profile
   */
  uploadAvatar: async (file: File) => {
    set({ isLoadingProfile: true, profileError: null });
    try {
      const response = await profileApi.uploadAvatar(file);
      set({ profile: response.data, isLoadingProfile: false });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to upload avatar';
      set({ isLoadingProfile: false, profileError: message });
      throw err;
    }
  },

  /**
   * Fetch any user's public profile by username
   */
  fetchPublicProfile: async (username: string) => {
    set({ isLoadingPublic: true, publicError: null, publicProfile: null });
    try {
      const response = await profileApi.getPublicProfile(username);
      set({ publicProfile: response.data, isLoadingPublic: false });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'User not found';
      set({ isLoadingPublic: false, publicError: message });
    }
  },

  fetchMyPosts: async (params = {}) => {
    set({ isLoadingMyPosts: true, myPostsError: null });
    try {
      const response = await profileApi.getMyPosts(params);
      set({
        myPosts: response.data.data,
        myPostsMeta: response.data.meta,
        isLoadingMyPosts: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load your posts';
      set({
        isLoadingMyPosts: false,
        myPostsError: message,
        myPosts: [],
        myPostsMeta: null,
      });
    }
  },

  clearPublicProfile: () => set({ publicProfile: null, publicError: null }),

  clearProfileError: () => set({ profileError: null }),
}));
