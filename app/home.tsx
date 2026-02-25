import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppState } from "@/hooks/use-app-state";
import { showAppOpenInterstitialIfNeeded } from "@/services/ads";
import { GlassCard } from "@/src/components/ui/GlassCard";
import { HydrationWaveProgress } from "@/src/components/ui/HydrationWaveProgress";
import { IconCircle } from "@/src/components/ui/IconCircle";
import { PrimaryGradientButton } from "@/src/components/ui/PrimaryGradientButton";
import { Screen } from "@/src/components/ui/Screen";
import { theme } from "@/src/theme";
import { formatTime } from "@/utils/date";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function formatMl(value: number): string {
  return `${value.toLocaleString()} ml`;
}

function formatDailyGoal(liters: number, ml: number): string {
  return `${liters.toFixed(1)} L (${ml.toLocaleString()} ml)`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    settings,
    stats,
    progress,
    nextReminder,
    suggestedIntakeMl,
    remainingReminderCount,
    incrementIntake,
  } = useAppState();
  const { t } = useTranslation();

  const [isAddingIntake, setIsAddingIntake] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [customAmount, setCustomAmount] = useState("");

  useEffect(() => {
    showAppOpenInterstitialIfNeeded();
  }, []);

  const consumedMl = progress.dailyIntakeMl;
  const totalMl = stats?.dailyMl ?? 0;
  const progressRatio = totalMl > 0 ? Math.min(1, consumedMl / totalMl) : 0;
  const progressPercent = Math.round(progressRatio * 100);

  const customAmountError = useMemo(() => {
    if (!customAmount.trim()) {
      return null;
    }

    const value = Number(customAmount);
    if (!Number.isFinite(value) || value <= 0) {
      return t("home.customAmountInvalid");
    }

    return null;
  }, [customAmount]);

  if (!settings || !stats) {
    return (
      <Screen>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{t("home.empty")}</Text>
          <Pressable
            style={styles.simpleAction}
            onPress={() => router.replace("/onboarding")}
          >
            <Text style={styles.simpleActionLabel}>
              {t("home.goOnboarding")}
            </Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const closeModal = () => {
    setIsModalVisible(false);
    setCustomAmount("");
  };

  const handleLogIntake = async (amountMl: number) => {
    if (amountMl <= 0) {
      return;
    }

    setIsAddingIntake(true);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await incrementIntake(amountMl);
    setIsAddingIntake(false);
    closeModal();
  };

  const handleCustomConfirm = async () => {
    const value = Number(customAmount);
    if (!Number.isFinite(value) || value <= 0) {
      return;
    }

    await handleLogIntake(Math.round(value));
  };

  return (
    <Screen
      style={{
        paddingTop: insets.top + 14,
      }}
    >
      <View pointerEvents="none" style={styles.bgTopGlow} />
      <View pointerEvents="none" style={styles.bgBottomGlow} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{t("home.title")}</Text>
          <Text style={styles.headerSubtitle}>{t("home.subtitle")}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.settingsButton,
            pressed && styles.pressed,
          ]}
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="Abrir settings"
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
        contentContainerStyle={{
          paddingBottom: 140 + insets.bottom,
        }}
      >
        <View style={styles.centerBlock}>
          <HydrationWaveProgress
            progress={progressRatio}
            size={198}
            strokeWidth={8}
            colors={{
              waterTop: "#33D6E6",
              waterBottom: "#3B82F6",
              ring: "#2E5FB3",
              background: "#0E1E3E",
            }}
          />
          <View style={styles.metricWrap}>
            <Text style={styles.metricMain}>
              {formatMl(consumedMl)}{" "}
              <Text style={styles.metricSub}>
                / {formatDailyGoal(stats.dailyLiters, stats.dailyMl)}
              </Text>
            </Text>
            <Text style={styles.metricHint}>
              {t("home.nextReminder")}:{" "}
              {nextReminder ? formatTime(nextReminder) : t("home.noAlarms")}
            </Text>
          </View>
        </View>

        <PrimaryGradientButton
          subtitle={t("home.nextTake")}
          title={t("home.take", { ml: suggestedIntakeMl })}
          onPress={() => setIsModalVisible(true)}
          disabled={isAddingIntake}
        />

        <View style={styles.grid}>
          <GlassCard style={styles.gridCard}>
            <IconCircle
              icon={
                <MaterialIcons
                  name="local-drink"
                  size={18}
                  color={theme.colors.primary}
                />
              }
              label={t("home.totalTakes")}
            />
            <Text style={styles.gridMetric}>
              {progress.intakeEventsCount} {t("of")} {stats.reminderCount}
            </Text>
          </GlassCard>

          <GlassCard style={styles.gridCard}>
            <IconCircle
              icon={
                <MaterialIcons
                  name="schedule"
                  size={18}
                  color={theme.colors.secondary}
                />
              }
              label={t("home.remainingToday")}
            />
            <Text style={styles.gridMetric}>
              {formatMl(Math.max(0, stats.dailyMl - consumedMl))}
            </Text>
          </GlassCard>
        </View>

        <GlassCard style={styles.planCard}>
          <View style={styles.planHeader}>
            <View style={styles.planTitleWrap}>
              <MaterialIcons
                name="event-note"
                size={18}
                color={theme.colors.primary}
              />
              <Text style={styles.planTitle}>{t("home.todayPlan")}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeLabel}>{t("home.active")}</Text>
            </View>
          </View>

          <View style={styles.planRow}>
            <Text style={styles.planLabel}>{t("home.remainingTakes")}</Text>
            <Text style={styles.planValue}>{remainingReminderCount}</Text>
          </View>

          <View style={styles.planRow}>
            <Text style={styles.planLabel}>{t("home.dailyGoal")}</Text>
            <Text style={styles.planValue}>
              {formatDailyGoal(stats.dailyLiters, stats.dailyMl)}
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>

          <View style={styles.planRow}>
            <Text style={styles.planLabel}>{t("home.currentSchedule")}</Text>
            <Text style={styles.planValue}>
              {settings.wakeTime} - {settings.sleepTime}
            </Text>
          </View>
        </GlassCard>
      </ScrollView>

      <Pressable
        style={({ pressed }) => [
          styles.fab,
          { bottom: 88 + insets.bottom },
          pressed && styles.pressed,
        ]}
        onPress={() => setIsModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Registrar agua"
        hitSlop={theme.hitSlop}
      >
        <Ionicons name="add" size={30} color={theme.colors.textPrimary} />
      </Pressable>

      <GlassCard
        style={[
          styles.bottomNav,
          { paddingBottom: Math.max(10, insets.bottom) },
        ]}
      >
        <View style={styles.navRow}>
          <View style={styles.navItemActive}>
            <Ionicons name="grid" size={18} color={theme.colors.primary} />
            <Text style={styles.navLabelActive}>{t("common.dashboard")}</Text>
          </View>
          <Pressable
            style={styles.navItem}
            onPress={() => router.push("/stats")}
          >
            <Ionicons
              name="stats-chart"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.navLabel}>{t("common.stats")}</Text>
          </Pressable>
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

      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheetWrap}>
            <View style={styles.modalHandle} />
            <GlassCard style={styles.modalCard}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="water" size={20} color={theme.colors.primary} />
              </View>

              <Text style={styles.modalTitle}>{t("home.confirmIntake")}</Text>
              <Text style={styles.modalDescription}>
                {t("home.suggestedAmount")}:{" "}
                <Text style={styles.modalDescriptionAccent}>
                  {suggestedIntakeMl} ml
                </Text>
                .
              </Text>
              <Text style={styles.modalDescription}>
                {t("home.customAmountHelp")}
              </Text>

              <Pressable
                style={({ pressed }) => [pressed && styles.pressed]}
                onPress={() => handleLogIntake(suggestedIntakeMl)}
                disabled={isAddingIntake || suggestedIntakeMl <= 0}
              >
                <LinearGradient
                  colors={["#36c4f5", "#18a9e8"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.modalPrimaryGradient}
                >
                  <Text style={styles.modalPrimaryLabel}>
                    {isAddingIntake
                      ? "Guardando..."
                      : t("home.yesDrank", { ml: suggestedIntakeMl })}
                  </Text>
                </LinearGradient>
              </Pressable>

              <Text style={styles.modalInputLabel}>
                {t("home.customAmountLabel")}
              </Text>
              <View
                style={[
                  styles.modalInputWrap,
                  customAmountError ? styles.modalInputError : null,
                ]}
              >
                <TextInput
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  keyboardType="numeric"
                  placeholder={t("home.customAmountPlaceholder")}
                  placeholderTextColor={theme.colors.textSecondary}
                  style={styles.modalInput}
                />
                <Text style={styles.modalInputSuffix}>ml</Text>
              </View>
              {customAmountError ? (
                <Text style={styles.modalError}>{customAmountError}</Text>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.modalSecondary,
                  (pressed ||
                    isAddingIntake ||
                    Boolean(customAmountError) ||
                    !customAmount.trim()) &&
                    styles.pressed,
                ]}
                onPress={handleCustomConfirm}
                disabled={
                  isAddingIntake ||
                  Boolean(customAmountError) ||
                  !customAmount.trim()
                }
              >
                <Text style={styles.modalSecondaryLabel}>
                  {t("home.registerAmount")}
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.modalGhost,
                  pressed && styles.pressed,
                ]}
                onPress={closeModal}
              >
                <Text style={styles.modalGhostLabel}>{t("common.cancel")}</Text>
              </Pressable>
            </GlassCard>
          </View>
        </View>
      </Modal>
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
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glass,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  centerBlock: {
    paddingVertical: theme.spacing.sm,
    alignItems: "center",
  },
  metricWrap: {
    marginTop: theme.spacing.md,
    alignItems: "center",
  },
  metricMain: {
    color: theme.colors.textPrimary,
    fontSize: 31,
    fontWeight: "800",
  },
  metricSub: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  metricHint: {
    marginTop: theme.spacing.xs,
    color: theme.colors.secondary,
    fontSize: 12,
    fontWeight: "700",
  },
  grid: {
    marginTop: theme.spacing.md,
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  gridCard: {
    flex: 1,
    minHeight: 125,
  },
  gridMetric: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textPrimary,
    fontSize: 24,
    fontWeight: "800",
  },
  planCard: {
    marginTop: theme.spacing.md,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing.md,
  },
  planTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  planTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  badge: {
    backgroundColor: "rgba(59,130,246,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
  },
  badgeLabel: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  planRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.sm,
  },
  planLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  planValue: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  progressTrack: {
    height: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: "rgba(148,163,184,0.2)",
    overflow: "hidden",
    marginBottom: theme.spacing.sm,
  },
  progressFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
  },
  fab: {
    position: "absolute",
    right: theme.spacing.md,
    width: 62,
    height: 62,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.button,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.72)",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.md,
    alignItems: "center",
  },
  modalSheetWrap: {
    gap: 10,
  },
  modalHandle: {
    alignSelf: "center",
    width: 52,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(148,163,184,0.45)",
  },
  modalCard: {
    gap: theme.spacing.sm,
    borderRadius: 30,
    paddingHorizontal: 20,
    paddingVertical: 22,
    backgroundColor: "rgba(23,35,58,0.93)",
    borderColor: "rgba(148,163,184,0.14)",
    width: "90%",
  },
  modalIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(14,165,233,0.22)",
  },
  modalTitle: {
    color: theme.colors.textPrimary,
    fontSize: 35,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 4,
  },
  modalDescription: {
    color: theme.colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  modalDescriptionAccent: {
    color: "#1ec8ee",
    fontWeight: "800",
  },
  modalPrimaryGradient: {
    minHeight: 52,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.md,
    marginTop: 8,
  },
  modalPrimaryLabel: {
    color: theme.colors.textPrimary,
    fontSize: 19,
    fontWeight: "700",
  },
  modalInputLabel: {
    color: "#8ea3c3",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginTop: 8,
  },
  modalInputWrap: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(120,166,255,0.25)",
    backgroundColor: "rgba(15,23,42,0.4)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  modalInput: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  modalInputSuffix: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
  modalInputError: {
    borderColor: "#f87171",
  },
  modalError: {
    color: "#f87171",
    fontSize: 12,
    fontWeight: "600",
  },
  modalSecondary: {
    minHeight: 48,
    borderRadius: theme.radius.md,
    backgroundColor: "rgba(30,45,73,0.92)",
    borderWidth: 1,
    borderColor: "rgba(120,166,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  modalSecondaryLabel: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "700",
  },
  modalGhost: {
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  modalGhostLabel: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.8,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  emptyTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  simpleAction: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  simpleActionLabel: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
  },
});
