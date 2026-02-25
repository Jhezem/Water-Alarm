import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppState } from "@/hooks/use-app-state";

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export default function IndexScreen() {
  const { isLoading, settings } = useAppState();
  const { t } = useTranslation();

  const tips = [t("index.tip1"), t("index.tip2")];
  const tipOfTheDay = tips[getDayOfYear(new Date()) % tips.length];

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View pointerEvents="none" style={styles.topGlow} />
        <View pointerEvents="none" style={styles.bottomGlow} />

        <View style={styles.main}>
          <View style={styles.dropWrap}>
            <View style={styles.dropGlow} />
            <Text style={styles.dropIcon}>💧</Text>
          </View>

          <ActivityIndicator
            size="small"
            color="#16c2ff"
            style={styles.loader}
          />

          <Text style={styles.caption}>{t("index.preparing")}</Text>
          <Text style={styles.subcaption}>{t("index.syncingData")}</Text>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIconWrap}>
            <Text style={styles.tipIcon}>💧</Text>
          </View>
          <View style={styles.tipTextWrap}>
            <Text style={styles.tipLabel}>{t("index.tipLabel")}</Text>
            <Text style={styles.tipText}>{tipOfTheDay}</Text>
          </View>
        </View>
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
    justifyContent: "space-between",
    backgroundColor: "#07122b",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
  },
  topGlow: {
    position: "absolute",
    top: -120,
    left: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(59,130,246,0.25)",
  },
  bottomGlow: {
    position: "absolute",
    bottom: -160,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(45,212,191,0.14)",
  },
  main: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dropWrap: {
    width: 130,
    height: 130,
    borderRadius: 65,
    alignItems: "center",
    justifyContent: "center",
  },
  dropGlow: {
    position: "absolute",
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: "rgba(56,189,248,0.22)",
  },
  dropIcon: {
    fontSize: 76,
  },
  loader: {
    marginTop: 28,
  },
  caption: {
    marginTop: 20,
    fontSize: 27,
    fontWeight: "700",
    color: "#e2e8f0",
    textAlign: "center",
  },
  subcaption: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(148,163,184,0.8)",
    letterSpacing: 1.8,
    textTransform: "uppercase",
  },
  tipCard: {
    minHeight: 98,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.2)",
    backgroundColor: "rgba(15,23,42,0.68)",
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  tipIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(29,78,216,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  tipIcon: {
    fontSize: 20,
  },
  tipTextWrap: {
    flex: 1,
  },
  tipLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: "rgba(148,163,184,0.9)",
    textTransform: "uppercase",
  },
  tipText: {
    marginTop: 4,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
    color: "#e2e8f0",
  },
});
