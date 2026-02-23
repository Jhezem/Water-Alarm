import { Platform } from 'react-native';

export const theme = {
  colors: {
    primary: '#3B82F6',
    secondary: '#27E0D1',
    bgDark: '#07122B',
    bgElevated: '#0A1A3D',
    glass: 'rgba(22,37,74,0.56)',
    glassBorder: 'rgba(120,166,255,0.18)',
    textPrimary: '#F6FAFF',
    textSecondary: '#9FB3D6',
    success: '#22C55E',
    warning: '#F59E0B',
  },
  spacing: {
    xxs: 4,
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    pill: 999,
  },
  shadows: {
    glass: {
      shadowColor: '#3B82F6',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 20,
      elevation: 7,
    },
    button: {
      shadowColor: '#3B82F6',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
};

export const isAndroid = Platform.OS === 'android';
