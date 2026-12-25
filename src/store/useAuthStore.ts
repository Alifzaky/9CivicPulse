import { create } from 'zustand';
import type { AuthSession, AuthUser, ProfileRole } from '../types/auth';

interface AuthState {
  user: AuthUser | null;
  session: AuthSession | null;
  isDemoMode: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  setSession: (session: AuthSession | null) => void;
  setUserRole: (userId: string, role: ProfileRole) => void;
  enterDemoMode: () => void;
  signOutState: () => void;
  setLoading: (loading: boolean) => void;
  setInitialized: (initialized: boolean) => void;
  setError: (error: string | null) => void;
}

const DEMO_USER: AuthUser = {
  id: 'demo-user-malang',
  email: 'warga.demo@civicpulse.id',
  full_name: 'Warga Civic Pulse (Demo)',
  is_demo: true,
  role: 'warga',
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  isDemoMode: false,
  isLoading: false,
  isInitialized: false,
  error: null,

  setSession: (session) =>
    set((state) => {
      if (!session) {
        return {
          session: null,
          user: null,
          isDemoMode: false,
          error: null,
        };
      }

      const role =
        session.user.role ??
        (state.user?.id === session.user.id ? state.user.role : 'warga');
      const user: AuthUser = { ...session.user, role };
      const normalizedSession: AuthSession = { ...session, user };

      return {
        session: normalizedSession,
        user,
        isDemoMode: false,
        error: null,
      };
    }),

  setUserRole: (userId, role) =>
    set((state) => {
      if (!state.user || state.user.id !== userId || state.user.is_demo) {
        return state;
      }

      const user = { ...state.user, role };
      return {
        user,
        session: state.session
          ? { ...state.session, user: { ...state.session.user, role } }
          : null,
      };
    }),

  enterDemoMode: () =>
    set({
      session: null,
      user: DEMO_USER,
      isDemoMode: true,
      error: null,
    }),

  signOutState: () =>
    set({
      session: null,
      user: null,
      isDemoMode: false,
      error: null,
    }),

  setLoading: (isLoading) => set({ isLoading }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  setError: (error) => set({ error }),
}));
