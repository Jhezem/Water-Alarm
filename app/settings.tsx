import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import Slider from "@react-native-community/slider";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppState } from "@/hooks/use-app-state";
import { useLanguage } from "@/hooks/use-language";
import {
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/i18n/resources";
import { showSettingsSavedInterstitial } from "@/services/ads";
import { GlassCard } from "@/src/components/ui/GlassCard";
import { Screen } from "@/src/components/ui/Screen";
import { theme } from "@/src/theme";
import type { WeightUnit } from "@/types/app";
import { setTimeOnDate } from "@/utils/date";

const KG_TO_LB = 2.20462;
const MIN_WEIGHT_KG = 30;
const MAX_WEIGHT_KG = 250;

function kgToLb(valueKg: number): number {
  return valueKg * KG_TO_LB;
}

function lbToKg(valueLb: number): number {
  return valueLb / KG_TO_LB;
}

function formatTimeFromDate(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

type TimeFieldKey = "wake" | "sleep" | null;

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    settings,
    stats,
    suggestedIntakeMl,
    saveSettingsAndApply,
    reprogramReminders,
    resetDailyProgress,
  } = useAppState();
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();

  const [weightValue, setWeightValue] = useState("70");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [isReprogramming, setIsReprogramming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [activeTimeField, setActiveTimeField] = useState<TimeFieldKey>(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  useEffect(() => {
    if (!settings) {
      return;
    }

    const initialUnit = settings.weightUnit ?? "kg";
    setWeightUnit(initialUnit);
    setWeightValue(
      String(
        Math.round(
          initialUnit === "kg" ? settings.weightKg : kgToLb(settings.weightKg),
        ),
      ),
    );
    setWakeTime(settings.wakeTime);
    setSleepTime(settings.sleepTime);
    setRemindersEnabled(settings.remindersEnabled);
  }, [settings]);

  const enteredWeight = Number(weightValue);
  const weightKg = Number.isFinite(enteredWeight)
    ? weightUnit === "kg"
      ? enteredWeight
      : lbToKg(enteredWeight)
    : Number.NaN;
  const minWeight =
    weightUnit === "kg" ? MIN_WEIGHT_KG : Math.round(kgToLb(MIN_WEIGHT_KG));
  const maxWeight =
    weightUnit === "kg" ? MAX_WEIGHT_KG : Math.round(kgToLb(MAX_WEIGHT_KG));
  const displayedWeight = Number.isFinite(enteredWeight)
    ? Math.round(enteredWeight)
    : weightUnit === "kg"
      ? 70
      : Math.round(kgToLb(70));
  const weightError =
    !Number.isFinite(weightKg) ||
    weightKg < MIN_WEIGHT_KG ||
    weightKg > MAX_WEIGHT_KG
      ? "Ingresa un peso entre 30 y 250 kg."
      : undefined;

  if (!settings || !stats) {
    return null;
  }

  const openTimePicker = (field: Exclude<TimeFieldKey, null>) => {
    const currentValue = field === "wake" ? wakeTime : sleepTime;
    setPickerDate(setTimeOnDate(new Date(), currentValue));
    setActiveTimeField(field);
  };

  const closeTimePicker = () => {
    setActiveTimeField(null);
  };

  const handleTimeChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (!selectedDate) {
      if (Platform.OS === "android") {
        closeTimePicker();
      }
      return;
    }

    setPickerDate(selectedDate);

    if (Platform.OS === "android") {
      if (event.type === "dismissed") {
        closeTimePicker();
        return;
      }

      const value = formatTimeFromDate(selectedDate);
      if (activeTimeField === "wake") {
        setWakeTime(value);
      }
      if (activeTimeField === "sleep") {
        setSleepTime(value);
      }
      closeTimePicker();
    }
  };

  const confirmTimePicker = () => {
    const value = formatTimeFromDate(pickerDate);
    if (activeTimeField === "wake") {
      setWakeTime(value);
    }
    if (activeTimeField === "sleep") {
      setSleepTime(value);
    }
    closeTimePicker();
  };

  const handleChangeWeightUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) {
      return;
    }

    const currentValue = Number(weightValue);
    if (Number.isFinite(currentValue)) {
      const converted =
        nextUnit === "kg" ? lbToKg(currentValue) : kgToLb(currentValue);
      setWeightValue(String(Math.round(converted)));
    }
    setWeightUnit(nextUnit);
  };

  const handleSetWeightFromSlider = (value: number) => {
    const next = clamp(Math.round(value), minWeight, maxWeight);
    setWeightValue(String(next));
  };

  const handleNudgeWeight = (delta: number) => {
    const baseValue = Number.isFinite(enteredWeight)
      ? enteredWeight
      : displayedWeight;
    const next = clamp(Math.round(baseValue + delta), minWeight, maxWeight);
    setWeightValue(String(next));
  };

  const handleSave = async () => {
    if (weightError) {
      setMessage(t("settings.fixBeforeSave"));
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      await saveSettingsAndApply({
        weightKg,
        weightUnit,
        wakeTime,
        sleepTime,
        remindersEnabled,
      });
      await showSettingsSavedInterstitial();
      setMessage(t("settings.updated"));
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t("settings.saveError");
      setMessage(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReprogram = async () => {
    setIsReprogramming(true);
    setMessage(null);

    try {
      await reprogramReminders();
      setMessage(t("settings.reprogrammed"));
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : t("settings.reprogramError");
      setMessage(errorMessage);
    } finally {
      setIsReprogramming(false);
    }
  };

  const handleResetProgress = () => {
    Alert.alert(t("settings.resetProgressTitle"), t("settings.resetProgressMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("settings.resetProgressTitle"),
        style: "destructive",
        onPress: async () => {
          try {
            await resetDailyProgress();
            setMessage(t("settings.resetProgressDone"));
          } catch {
            setMessage(t("settings.resetProgressError"));
          }
        },
      },
    ]);
  };

  return (
    <Screen
      style={{
        paddingTop: insets.top + 14,
      }}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.headerIconButton,
            pressed && styles.pressed,
          ]}
          hitSlop={theme.hitSlop}
        >
          <MaterialIcons
            name="arrow-back-ios-new"
            size={16}
            color={theme.colors.textSecondary}
          />
        </Pressable>

        <Text style={styles.title}>{t("settings.title")}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28 + insets.bottom, gap: 16 }}
      >
        <View style={styles.introBlock}>
          <Text style={styles.subtitle}>
            {t("settings.subtitle")}
          </Text>
        </View>

        <GlassCard style={styles.mainCard}>
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>{t("settings.language")}</Text>
            </View>
            <Text style={styles.hintText}>{t("settings.languageSubtitle")}</Text>
            <View style={styles.languageRow}>
              {SUPPORTED_LANGUAGES.map((code) => (
                <Pressable
                  key={code}
                  onPress={() => setLanguage(code as SupportedLanguage)}
                  style={({ pressed }) => [
                    styles.languageChip,
                    language === code && styles.languageChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageChipText,
                      language === code && styles.languageChipTextActive,
                    ]}
                  >
                    {LANGUAGE_LABELS[code]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>{t("settings.intakePerTake")}</Text>
              <Text style={styles.takeValue}>
                {suggestedIntakeMl} <Text style={styles.takeUnit}>ml</Text>
              </Text>
            </View>

            <View style={styles.readonlyField}>
              <Text style={styles.readonlyText}>{suggestedIntakeMl} ml</Text>
              <Ionicons
                name="water"
                size={16}
                color={theme.colors.textSecondary}
              />
            </View>

            <Text style={styles.hintText}>
              {t("settings.intakeHint")}
            </Text>
          </View>

          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>{t("settings.bodyWeight")}</Text>
              <View style={styles.weightBadge}>
                <Text style={styles.weightBadgeText}>
                  {displayedWeight} {weightUnit}
                </Text>
              </View>
            </View>

            <View style={styles.unitRow}>
              <Pressable
                onPress={() => handleChangeWeightUnit("kg")}
                style={({ pressed }) => [
                  styles.unitChip,
                  weightUnit === "kg" && styles.unitChipActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.unitChipContent}>
                  {weightUnit === "kg" ? (
                    <MaterialIcons
                      name="check-circle"
                      size={14}
                      color="#ffffff"
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.unitChipText,
                      weightUnit === "kg" && styles.unitChipTextActive,
                    ]}
                  >
                    KG
                  </Text>
                </View>
              </Pressable>
              <Pressable
                onPress={() => handleChangeWeightUnit("lb")}
                style={({ pressed }) => [
                  styles.unitChip,
                  weightUnit === "lb" && styles.unitChipActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.unitChipContent}>
                  {weightUnit === "lb" ? (
                    <MaterialIcons
                      name="check-circle"
                      size={14}
                      color="#ffffff"
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.unitChipText,
                      weightUnit === "lb" && styles.unitChipTextActive,
                    ]}
                  >
                    LB
                  </Text>
                </View>
              </Pressable>
            </View>

            <Slider
              value={displayedWeight}
              minimumValue={minWeight}
              maximumValue={maxWeight}
              step={1}
              minimumTrackTintColor={theme.colors.primary}
              maximumTrackTintColor="rgba(148,163,184,0.35)"
              thumbTintColor={theme.colors.primary}
              onValueChange={handleSetWeightFromSlider}
              onSlidingComplete={handleSetWeightFromSlider}
            />
            <View style={styles.weightAdjustRow}>
              <View style={styles.weightAdjustCol}>
                <Pressable
                  onPress={() => handleNudgeWeight(-1)}
                  style={({ pressed }) => [
                    styles.weightAdjustButton,
                    pressed && styles.pressed,
                  ]}
                  hitSlop={8}
                >
                  <MaterialIcons name="remove" size={20} color="#f8fafc" />
                </Pressable>
                <Text style={styles.weightAdjustLimit}>
                  {minWeight} {weightUnit}
                </Text>
              </View>
              <Text style={styles.weightAdjustHint}>Ajuste fino de 1 en 1</Text>
              <View style={styles.weightAdjustCol}>
                <Pressable
                  onPress={() => handleNudgeWeight(1)}
                  style={({ pressed }) => [
                    styles.weightAdjustButton,
                    pressed && styles.pressed,
                  ]}
                  hitSlop={8}
                >
                  <MaterialIcons name="add" size={20} color="#f8fafc" />
                </Pressable>
                <Text style={styles.weightAdjustLimit}>
                  {maxWeight} {weightUnit}
                </Text>
              </View>
            </View>
            {weightError ? (
              <Text style={styles.errorText}>{weightError}</Text>
            ) : null}
          </View>

          <View style={styles.timeGrid}>
            <View style={styles.timeCol}>
              <Text style={styles.timeLabel}>{t("settings.wake")}</Text>
              <Pressable
                onPress={() => openTimePicker("wake")}
                style={({ pressed }) => [
                  styles.timeField,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="sunny" size={16} color="#fbbf24" />
                <Text style={styles.timeValue}>{wakeTime}</Text>
              </Pressable>
            </View>

            <View style={styles.timeCol}>
              <Text style={styles.timeLabel}>{t("settings.sleep")}</Text>
              <Pressable
                onPress={() => openTimePicker("sleep")}
                style={({ pressed }) => [
                  styles.timeField,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="moon" size={16} color="#818cf8" />
                <Text style={styles.timeValue}>{sleepTime}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleTitle}>{t("settings.remindersEnabled")}</Text>
              <Text style={styles.toggleSubtitle}>
                {t("settings.remindersEnabledSub")}
              </Text>
            </View>
            <Switch
              value={remindersEnabled}
              onValueChange={setRemindersEnabled}
              trackColor={{
                false: "rgba(148,163,184,0.4)",
                true: theme.colors.primary,
              }}
              thumbColor="#ffffff"
            />
          </View>
        </GlassCard>

        {message ? (
          <GlassCard style={styles.messageCard}>
            <Text style={styles.messageText}>{message}</Text>
          </GlassCard>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          onPress={handleSave}
        >
          <Text style={styles.primaryButtonText}>
            {isSaving ? t("settings.saving") : t("settings.saveChanges")}
          </Text>
          <MaterialIcons
            name="check-circle"
            size={18}
            color={theme.colors.textPrimary}
          />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
          onPress={handleReprogram}
        >
          <Text style={styles.secondaryButtonText}>
            {isReprogramming ? t("settings.reprogramming") : t("settings.reprogram")}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.resetButton,
            pressed && styles.pressed,
          ]}
          onPress={handleResetProgress}
        >
          <MaterialIcons name="history" size={16} color="#fb7185" />
          <Text style={styles.resetText}>{t("settings.resetProgress")}</Text>
        </Pressable>
      </ScrollView>

      {activeTimeField && Platform.OS === "ios" ? (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={closeTimePicker}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {activeTimeField === "wake"
                  ? t("settings.wakeTimeTitle")
                  : t("settings.sleepTimeTitle")}
              </Text>
              <DateTimePicker
                value={pickerDate}
                mode="time"
                display="spinner"
                is24Hour
                onChange={handleTimeChange}
              />
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.modalGhostButton}
                  onPress={closeTimePicker}
                >
                  <Text style={styles.modalGhostText}>{t("common.cancel")}</Text>
                </Pressable>
                <Pressable
                  style={styles.modalPrimaryButton}
                  onPress={confirmTimePicker}
                >
                  <Text style={styles.modalPrimaryText}>{t("common.confirm")}</Text>
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>
      ) : null}

      {activeTimeField && Platform.OS === "android" ? (
        <DateTimePicker
          value={pickerDate}
          mode="time"
          display="default"
          is24Hour
          onChange={handleTimeChange}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: "rgba(30,41,59,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  headerSpacer: {
    width: 40,
  },
  introBlock: {
    marginBottom: 4,
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 6,
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  mainCard: {
    gap: 24,
    borderRadius: 24,
    padding: 20,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  sectionLabel: {
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  takeValue: {
    color: theme.colors.primary,
    fontSize: 24,
    fontWeight: "800",
  },
  takeUnit: {
    color: theme.colors.textSecondary,
    fontWeight: "500",
    fontSize: 14,
  },
  readonlyField: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    backgroundColor: "rgba(15,23,42,0.45)",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  readonlyText: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  hintText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontStyle: "italic",
  },
  languageRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  languageChip: {
    minHeight: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(100,116,139,0.4)",
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(30,41,59,0.45)",
  },
  languageChipActive: {
    backgroundColor: "rgba(59,130,246,0.2)",
    borderColor: theme.colors.primary,
  },
  languageChipText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  languageChipTextActive: {
    color: theme.colors.primary,
  },
  weightBadge: {
    backgroundColor: "rgba(59,130,246,0.16)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  weightBadgeText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  unitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(100,116,139,0.35)",
    backgroundColor: "rgba(15,23,42,0.6)",
    padding: 4,
  },
  unitChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(51,65,85,0.55)",
  },
  unitChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  unitChipContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  unitChipText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  unitChipTextActive: {
    color: "#ffffff",
  },
  weightAdjustRow: {
    marginTop: 10,
    marginBottom: 4,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  weightAdjustCol: {
    alignItems: "center",
    gap: 4,
  },
  weightAdjustButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(51,65,85,0.9)",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.24)",
  },
  weightAdjustHint: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    marginTop: 16,
  },
  weightAdjustLimit: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  errorText: {
    color: "#fb7185",
    fontSize: 12,
    fontWeight: "600",
  },
  timeGrid: {
    flexDirection: "row",
    gap: 12,
  },
  timeCol: {
    flex: 1,
    gap: 7,
  },
  timeLabel: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  timeField: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: "rgba(15,23,42,0.45)",
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  timeValue: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
  },
  toggleTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  toggleSubtitle: {
    marginTop: 3,
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  messageCard: {
    paddingVertical: 12,
  },
  messageText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  primaryButton: {
    minHeight: 58,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryButtonText: {
    color: theme.colors.textPrimary,
    fontSize: 17,
    fontWeight: "800",
  },
  secondaryButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: "rgba(30,41,59,0.45)",
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  resetButton: {
    minHeight: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  resetText: {
    color: "#fb7185",
    fontSize: 14,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.65)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    borderRadius: 20,
    padding: 16,
  },
  modalTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
  },
  modalActions: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  modalGhostButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalGhostText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "700",
  },
  modalPrimaryButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.82,
  },
});

