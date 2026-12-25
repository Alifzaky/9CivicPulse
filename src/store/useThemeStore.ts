import { create } from 'zustand';
import { secureStorageAdapter } from '../services/secureStorage';
import type { ThemeMode } from '../theme/tokens';

const THEME_STORAGE_KEY = 'civic_pulse_theme_mode';

interface ThemeState {
  mode: ThemeMode;
  isHydrated: boolean;

  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleThemeMode: () => Promise<void>;
  hydrateTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'dark',
  isHydrated: false,

  setThemeMode: async (mode) => {
    set({ mode });
    await secureStorageAdapter.setItem(THEME_STORAGE_KEY, mode);
  },

  toggleThemeMode: async () => {
    const next: ThemeMode = get().mode === 'dark' ? 'light' : 'dark';
    await get().setThemeMode(next);
  },

  hydrateTheme: async () => {
    const saved = await secureStorageAdapter.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      set({ mode: saved, isHydrated: true });
      return;
    }
    set({ isHydrated: true });
  },
}));
