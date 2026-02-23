import { StyleSheet, Text, View } from 'react-native';

interface ProgressBarProps {
  value: number;
  max: number;
}

export function ProgressBar({ value, max }: ProgressBarProps) {
  const safeMax = Math.max(max, 1);
  const ratio = Math.min(1, Math.max(0, value / safeMax));

  return (
    <View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
      <Text style={styles.caption}>{Math.round(ratio * 100)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 8,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#00b4d8',
  },
  caption: {
    marginTop: 6,
    color: '#4b5563',
    fontWeight: '500',
  },
});
