export type ThemeMode = 'light' | 'dark';

export interface AppTheme {
  mode: ThemeMode;
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    text: string;
    textMuted: string;
    border: string;
    accent: string;
    accentSoft: string;
    success: string;
    danger: string;
    warning: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  typography: {
    title: number;
    subtitle: number;
    body: number;
    caption: number;
    label: number;
    metric: number;
  };
}

const baseTheme = {
  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 10,
    md: 14,
    lg: 20,
    pill: 999,
  },
  typography: {
    title: 28,
    subtitle: 18,
    body: 16,
    caption: 13,
    label: 15,
    metric: 32,
  },
};

const lightColors: AppTheme['colors'] = {
  background: '#F6F8FC',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3FB',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#DBE4F2',
  accent: '#0A84FF',
  accentSoft: '#DCEBFF',
  success: '#10B981',
  danger: '#DC2626',
  warning: '#D97706',
};

const darkColors: AppTheme['colors'] = {
  background: '#0B1220',
  surface: '#121A2A',
  surfaceAlt: '#1A2438',
  text: '#F8FAFC',
  textMuted: '#93A4BD',
  border: '#26344E',
  accent: '#3B9BFF',
  accentSoft: '#14345A',
  success: '#34D399',
  danger: '#F87171',
  warning: '#FBBF24',
};

export function createTheme(mode: ThemeMode): AppTheme {
  return {
    mode,
    colors: mode === 'dark' ? darkColors : lightColors,
    spacing: baseTheme.spacing,
    radius: baseTheme.radius,
    typography: baseTheme.typography,
  };
}
