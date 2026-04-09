import { create } from 'zustand';
import { authApi, getAccessToken, setAccessToken, User } from '../lib/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: 'login' | 'register') => void;
  resetAuthState: () => void;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (returnUrl?: string) => void;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  validateCurrentSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,
  isAuthenticated: false,
  setUser: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user),
    }),
  isAuthModalOpen: false,
  authModalMode: 'login',

  openAuthModal: (mode = 'login') => set({ isAuthModalOpen: true, authModalMode: mode }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  setAuthModalMode: (mode) => set({ authModalMode: mode }),

  resetAuthState: () => {
    setAccessToken(null);
    set({
      user: null,
      accessToken: null,
      isLoading: false,
      isAuthenticated: false,
    });
  },

  initializeAuth: async () => {
    set({ isLoading: true });

    const currentAccessToken = getAccessToken();

    if (currentAccessToken) {
      try {
        const meResponse = await authApi.me();
        const { user } = meResponse.data;

        set({
          user,
          isLoading: false,
          isAuthenticated: true,
        });

        return;
      } catch {
        // access token could be expired; continue with refresh flow
      }
    }

    try {
      const response = await authApi.refresh();
      const { accessToken: token, user: fallbackUser } = response.data;
      setAccessToken(token);

      let resolvedUser = fallbackUser;

      try {
        const meResponse = await authApi.me();
        resolvedUser = meResponse.data.user;
      } catch {
        // fallback to user payload from refresh response
      }

      set({
        user: resolvedUser,
        accessToken: token,
        isLoading: false,
        isAuthenticated: true,
      });
    } catch {
      setAccessToken(null);
      set({
        user: null,
        accessToken: null,
        isLoading: false,
        isAuthenticated: false,
      });
    }
  },

  validateCurrentSession: async () => {
    const token = getAccessToken();
    if (!token) {
      return;
    }

    try {
      const meResponse = await authApi.me();
      const { user } = meResponse.data;
      set({
        user,
        isAuthenticated: true,
      });
    } catch {
      // handled by axios interceptor (auto refresh or forced logout event)
    }
  },

  login: async (email, password) => {
    const response = await authApi.login({ email, password });
    const { user, accessToken: token } = response.data;
    setAccessToken(token);
    set({
      user,
      accessToken: token,
      isLoading: false,
      isAuthenticated: true,
    });
  },

  loginWithGoogle: (returnUrl) => {
    window.location.assign(authApi.getGoogleLoginUrl(returnUrl));
  },

  register: async (email, username, password) => {
    const response = await authApi.register({ email, username, password });
    const { user, accessToken: token } = response.data;
    setAccessToken(token);
    set({
      user,
      accessToken: token,
      isLoading: false,
      isAuthenticated: true,
    });
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    } finally {
      setAccessToken(null);
      set({
        user: null,
        accessToken: null,
        isLoading: false,
        isAuthenticated: false,
      });
    }
  },
}));
