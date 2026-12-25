import { useMemo } from 'react';
import { useThemeStore } from '../store/useThemeStore';
import {
  getCategoryMeta,
  getSeverityMeta,
  getStatusMeta,
  getThemeColors,
} from '../theme/tokens';

export function useAppTheme() {
  const mode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setThemeMode);
  const toggleThemeMode = useThemeStore((s) => s.toggleThemeMode);

  return useMemo(() => {
    const colors = getThemeColors(mode);
    return {
      mode,
      isDark: mode === 'dark',
      colors,
      categoryMeta: getCategoryMeta(colors),
      statusMeta: getStatusMeta(colors),
      severityMeta: getSeverityMeta(colors),
      setThemeMode,
      toggleThemeMode,
    };
  }, [mode, setThemeMode, toggleThemeMode]);
}
