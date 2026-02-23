import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/theme';

interface BannerProps {
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function Banner({ title, description, actionLabel, onActionPress }: BannerProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.accentSoft,
          borderColor: theme.colors.border,
        },
      ]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: theme.colors.textMuted }]}>{description}</Text>
      {actionLabel && onActionPress ? (
        <Pressable onPress={onActionPress} style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}> 
          <Text style={[styles.action, { color: theme.colors.accent }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  action: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
  },
});
