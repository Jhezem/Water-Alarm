import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { AppTheme, createTheme } from '@/theme/tokens';

const ThemeContext = createContext<AppTheme>(createTheme('light'));

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const theme = useMemo(() => createTheme(scheme === 'dark' ? 'dark' : 'light'), [scheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}
