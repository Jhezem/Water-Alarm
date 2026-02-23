import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { theme } from '@/src/theme';

interface PrimaryGradientButtonProps {
  title: string;
  subtitle: string;
  onPress: () => void;
  disabled?: boolean;
}

export function PrimaryGradientButton({ title, subtitle, onPress, disabled }: PrimaryGradientButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [{ opacity: pressed || disabled ? 0.75 : 1 }]}
      accessibilityRole="button">
      <LinearGradient
        colors={[theme.colors.primary, theme.colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}>
        <View style={styles.left}>
          <View style={styles.iconWrap}>
            <Ionicons name="water" size={18} color={theme.colors.textPrimary} />
          </View>
          <View>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <Text style={styles.title}>{title}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textPrimary} />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gradient: {
    minHeight: 64,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadows.button,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    color: 'rgba(248,250,252,0.86)',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    marginTop: 2,
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
});
