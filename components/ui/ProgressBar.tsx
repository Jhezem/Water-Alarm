import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme";

interface ProgressBarProps {
  value: number;
  max: number;
  showLabel?: boolean;
}

export function ProgressBar({
  value,
  max,
  showLabel = true,
}: ProgressBarProps) {
  const theme = useAppTheme();
  const safeMax = Math.max(max, 1);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const percentage = Math.round(ratio * 100);

  return (
    <View>
      <View
        style={[styles.track, { backgroundColor: theme.colors.surfaceAlt }]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${percentage}%`,
              backgroundColor: theme.colors.accent,
            },
          ]}
        />
      </View>
      {showLabel ? (
        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          {percentage}%
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
  label: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "600",
  },
});
