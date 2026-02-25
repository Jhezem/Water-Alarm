import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppState } from "@/hooks/use-app-state";
import { useAppTheme } from "@/theme";

export default function IndexScreen() {
  const theme = useAppTheme();
  const { isLoading, settings } = useAppState();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={[styles.caption, { color: theme.colors.textMuted }]}>
          {t("index.preparing")}
        </Text>
      </SafeAreaView>
    );
  }

  if (!settings) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/home" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  caption: {
    fontSize: 14,
    fontWeight: "600",
  },
});
