import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

import { isAndroid, theme } from '@/src/theme';

interface GlassCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GlassCard({ children, style }: GlassCardProps) {
  if (isAndroid) {
    return <View style={[styles.base, styles.androidBase, style]}>{children}</View>;
  }

  return (
    <BlurView intensity={22} tint="dark" style={[styles.base, styles.iosBase, style]}>
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: theme.colors.glass,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    padding: theme.spacing.md,
  },
  iosBase: {
    ...theme.shadows.glass,
  },
  androidBase: {
    backgroundColor: "rgba(10, 24, 52, 0.9)",
    elevation: 0,
    shadowOpacity: 0,
  },
});
