import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppBannerAd } from "@/components/ads/AppBannerAd";
import { useAppState } from "@/hooks/use-app-state";
import { GlassCard } from "@/src/components/ui/GlassCard";
import { Screen } from "@/src/components/ui/Screen";
import { theme } from "@/src/theme";
import { formatTime } from "@/utils/date";
import { computeAwakeWindowMinutes } from "@/utils/hydration";

function formatMl(value: number): string {
  return `${Math.max(0, value).toLocaleString()} ml`;
}

function formatLitersMl(liters: number, ml: number): string {
  return `${liters.toFixed(1)} L (${ml.toLocaleString()} ml)`;
}

function parseHHmm(hhmm: string): { hours: number; minutes: number } {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return { hours, minutes };
}

function setTime(base: Date, hhmm: string): Date {
  const next = new Date(base);
  const { hours, minutes } = parseHHmm(hhmm);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function computeElapsedAwakeMinutesNow(
  wakeTime: string,
  sleepTime: string,
  now: Date,
): number {
  const awakeTotal = computeAwakeWindowMinutes(wakeTime, sleepTime);
  const nowDate = new Date(now);
  const todayWake = setTime(nowDate, wakeTime);
  const todaySleepBase = setTime(nowDate, sleepTime);
  const crossesMidnight = todaySleepBase <= todayWake;

  if (!crossesMidnight) {
    if (nowDate <= todayWake) {
      return 0;
    }
    if (nowDate >= todaySleepBase) {
      return awakeTotal;
    }
    return Math.round((nowDate.getTime() - todayWake.getTime()) / 60000);
  }

  const todayWakeWindowStart = todayWake;
  const todayWakeWindowEnd = new Date(todayWakeWindowStart);
  todayWakeWindowEnd.setDate(todayWakeWindowEnd.getDate() + 1);
  todayWakeWindowEnd.setHours(
    todaySleepBase.getHours(),
    todaySleepBase.getMinutes(),
    0,
    0,
  );

  const yesterdayWakeWindowStart = new Date(todayWakeWindowStart);
  yesterdayWakeWindowStart.setDate(yesterdayWakeWindowStart.getDate() - 1);
  const yesterdayWakeWindowEnd = new Date(todaySleepBase);

  if (nowDate >= todayWakeWindowStart) {
    return Math.min(
      awakeTotal,
      Math.round((nowDate.getTime() - todayWakeWindowStart.getTime()) / 60000),
    );
  }

  if (nowDate <= yesterdayWakeWindowEnd) {
    return Math.min(
      awakeTotal,
      Math.round(
        (nowDate.getTime() - yesterdayWakeWindowStart.getTime()) / 60000,
      ),
    );
  }

  return 0;
}

function formatWindow(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, stats, progress, nextReminder, suggestedIntakeMl } =
    useAppState();
  const { t } = useTranslation();

  if (!settings || !stats) {
    return null;
  }

  const consumedMl = progress.dailyIntakeMl;
  const goalMl = stats.dailyMl;
  const completion = goalMl > 0 ? Math.min(1, consumedMl / goalMl) : 0;
  const completionPercent = Math.round(completion * 100);
  const remainingMl = Math.max(0, goalMl - consumedMl);

  const awakeMinutes = computeAwakeWindowMinutes(
    settings.wakeTime,
    settings.sleepTime,
  );
  const elapsedAwakeMinutes = computeElapsedAwakeMinutesNow(
    settings.wakeTime,
    settings.sleepTime,
    new Date(),
  );
  const expectedByNowMl =
    awakeMinutes > 0
      ? Math.round((goalMl * elapsedAwakeMinutes) / awakeMinutes)
      : 0;
  const paceDeltaMl = consumedMl - expectedByNowMl;
  const paceLabel =
    paceDeltaMl >= 0
      ? t("statsScreen.paceAbove", { ml: formatMl(paceDeltaMl) })
      : t("statsScreen.paceBelow", { ml: formatMl(Math.abs(paceDeltaMl)) });

  const intakeCount = progress.intakeEventsCount;
  const avgPerIntake =
    intakeCount > 0 ? Math.round(consumedMl / intakeCount) : 0;
  const consumedGlasses = useMemo(
    () => (consumedMl / 250).toFixed(1),
    [consumedMl],
  );

  const expectedPercent =
    goalMl > 0 ? Math.min(100, (expectedByNowMl / goalMl) * 100) : 0;
  const realPercent =
    goalMl > 0 ? Math.min(100, (consumedMl / goalMl) * 100) : 0;

  return (
    <Screen style={{ paddingTop: insets.top + 14 }}>
      <View pointerEvents="none" style={styles.bgTopGlow} />
      <View pointerEvents="none" style={styles.bgBottomGlow} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{t("statsScreen.title")}</Text>
          <Text style={styles.headerSubtitle}>{t("statsScreen.subtitle")}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.headerIconButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.push("/settings")}
          hitSlop={theme.hitSlop}
        >
          <Ionicons
            name="settings-outline"
            size={18}
            color={theme.colors.textPrimary}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 130 + insets.bottom, gap: 12 }}
      >
        <GlassCard style={styles.heroCard}>
          <Text style={styles.heroLabel}>{t("statsScreen.completion")}</Text>
          <Text style={styles.heroPercent}>{completionPercent}%</Text>
          <Text style={styles.heroAmount}>
            {formatMl(consumedMl)} / {formatLitersMl(stats.dailyLiters, goalMl)}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${completionPercent}%` }]}
            />
          </View>
        </GlassCard>

        <View style={styles.grid}>
          <GlassCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>{t("statsScreen.remaining")}</Text>
            <Text style={styles.gridValue}>{formatMl(remainingMl)}</Text>
          </GlassCard>
          <GlassCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>{t("statsScreen.avgIntake")}</Text>
            <Text style={styles.gridValue}>{formatMl(avgPerIntake)}</Text>
          </GlassCard>
        </View>

        <GlassCard style={styles.card}>
          <View style={styles.cardTitleRow}>
            <MaterialIcons
              name="insights"
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.cardTitle}>{t("statsScreen.paceTitle")}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t("statsScreen.expectedNow")}</Text>
            <Text style={styles.rowValue}>{formatMl(expectedByNowMl)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t("statsScreen.actualNow")}</Text>
            <Text style={styles.rowValue}>{formatMl(consumedMl)}</Text>
          </View>
          <View style={styles.compareTrack}>
            <View
              style={[styles.compareExpected, { width: `${expectedPercent}%` }]}
            />
            <View style={[styles.compareReal, { width: `${realPercent}%` }]} />
          </View>
          <Text
            style={[
              styles.paceText,
              paceDeltaMl >= 0 ? styles.pacePositive : styles.paceNegative,
            ]}
          >
            {paceLabel}
          </Text>
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.cardTitleRow}>
            <MaterialIcons
              name="water-drop"
              size={18}
              color={theme.colors.secondary}
            />
            <Text style={styles.cardTitle}>{t("statsScreen.usefulData")}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t("statsScreen.nextReminder")}</Text>
            <Text style={styles.rowValue}>
              {nextReminder ? formatTime(nextReminder) : t("home.noAlarms")}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>
              {t("statsScreen.suggestedTake")}
            </Text>
            <Text style={styles.rowValue}>{formatMl(suggestedIntakeMl)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t("statsScreen.awakeWindow")}</Text>
            <Text style={styles.rowValue}>{formatWindow(awakeMinutes)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>
              {t("statsScreen.glassesConsumed")}
            </Text>
            <Text style={styles.rowValue}>{consumedGlasses}</Text>
          </View>
        </GlassCard>

        <AppBannerAd />
      </ScrollView>

      <GlassCard
        style={[
          styles.bottomNav,
          { paddingBottom: Math.max(10, insets.bottom) },
        ]}
      >
        <View style={styles.navRow}>
          <Pressable
            style={styles.navItem}
            onPress={() => router.push("/home")}
          >
            <Ionicons
              name="grid"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.navLabel}>{t("common.dashboard")}</Text>
          </Pressable>
          <View style={styles.navItemActive}>
            <Ionicons
              name="stats-chart"
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.navLabelActive}>{t("common.stats")}</Text>
          </View>
          <Pressable
            style={styles.navItem}
            onPress={() => router.push("/alerts")}
          >
            <Ionicons
              name="notifications"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.navLabel}>{t("common.alerts")}</Text>
          </Pressable>
          <Pressable
            style={styles.navItem}
            onPress={() => router.push("/settings")}
          >
            <Ionicons
              name="person"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.navLabel}>{t("common.profile")}</Text>
          </Pressable>
        </View>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  headerTitle: {
    color: theme.colors.textPrimary,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glass,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    alignItems: "center",
    gap: 6,
  },
  heroLabel: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  heroPercent: {
    color: theme.colors.textPrimary,
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1,
  },
  heroAmount: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  progressTrack: {
    marginTop: 8,
    width: "100%",
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(148,163,184,0.2)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
  },
  grid: {
    flexDirection: "row",
    gap: 10,
  },
  gridCard: {
    flex: 1,
    minHeight: 108,
    justifyContent: "center",
  },
  gridLabel: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  gridValue: {
    marginTop: 6,
    color: theme.colors.textPrimary,
    fontSize: 24,
    fontWeight: "800",
  },
  card: {
    gap: 10,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  cardTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "800",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowLabel: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "500",
  },
  rowValue: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  compareTrack: {
    marginTop: 2,
    height: 9,
    borderRadius: 999,
    backgroundColor: "rgba(148,163,184,0.2)",
    overflow: "hidden",
  },
  compareExpected: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(45,212,191,0.45)",
  },
  compareReal: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary,
  },
  paceText: {
    fontSize: 12,
    fontWeight: "700",
  },
  pacePositive: {
    color: "#22c55e",
  },
  paceNegative: {
    color: "#f59e0b",
  },
  bottomNav: {
    position: "absolute",
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: 0,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: "rgba(8,20,45,0.96)",
    borderColor: "rgba(120,166,255,0.26)",
    borderWidth: 1,
    overflow: "hidden",
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navItemActive: {
    alignItems: "center",
    gap: 3,
  },
  navItem: {
    alignItems: "center",
    gap: 3,
  },
  navLabelActive: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  navLabel: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  bgTopGlow: {
    position: "absolute",
    top: -70,
    left: -40,
    width: 200,
    height: 160,
    backgroundColor: "rgba(59,130,246,0.18)",
    borderRadius: 120,
  },
  bgBottomGlow: {
    position: "absolute",
    bottom: 130,
    right: -60,
    width: 210,
    height: 170,
    backgroundColor: "rgba(45,212,191,0.15)",
    borderRadius: 120,
  },
  pressed: {
    opacity: 0.8,
  },
});
