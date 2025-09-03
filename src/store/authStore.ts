import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types/auth';
import { authAPI } from '../services/api';
import { useEbookStore } from './ebookStore';

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  clearError: () => void;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      loading: false,
      error: null,

      login: async (email: string, password: string) => {
        try {
          set({ loading: true, error: null });
          const response = await authAPI.login(email, password);
          const { user, token } = response.data;
          
          localStorage.setItem('token', token);
          set({ user, isAuthenticated: true, loading: false });
          
          return { success: true };
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Login failed';
          set({ error: errorMessage, loading: false });
          return { success: false, error: errorMessage };
        }
      },

      register: async (name: string, email: string, password: string) => {
        try {
          set({ loading: true, error: null });
          const response = await authAPI.register(name, email, password);
          const { user, token } = response.data;
          
          localStorage.setItem('token', token);
          set({ user, isAuthenticated: true, loading: false });
          
          return { success: true };
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Registration failed';
          set({ error: errorMessage, loading: false });
          return { success: false, error: errorMessage };
        }
      },

      logout: async () => {
        try {
          await authAPI.logout();
        } catch (error) {
          // Ignore logout errors
        } finally {
          localStorage.removeItem('token');
          
          // Clear all application data
          useEbookStore.getState().clearAllData();
          
          set({ user: null, isAuthenticated: false });
        }
      },

      updateProfile: async (updates: Partial<User>) => {
        try {
          set({ loading: true, error: null });
          const response = await authAPI.updateProfile(updates);
          set({ user: response.data.user, loading: false });
          return { success: true };
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Profile update failed';
          set({ error: errorMessage, loading: false });
          return { success: false, error: errorMessage };
        }
      },

      clearError: () => {
        set({ error: null });
      },

      initializeAuth: async () => {
        const token = localStorage.getItem('token');
        if (token) {
          try {
            set({ loading: true });
            const response = await authAPI.verify();
            set({ user: response.data.user, isAuthenticated: true, loading: false });
          } catch (error) {
            // Clear both localStorage and store state on token verification failure
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            set({ user: null, isAuthenticated: false, loading: false, error: null });
          }
        } else {
          // Ensure clean state when no token exists
          set({ user: null, isAuthenticated: false, loading: false });
        }
      }
    }),
    {
      name: 'auth-store',
      version: 1,
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated 
      }),
      // Prevent hydration conflicts by skipping persistence during initialization
      skipHydration: false,
    }
  )
);