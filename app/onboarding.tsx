import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Snackbar } from "@/components/ui/Snackbar";
import { Stepper } from "@/components/ui/Stepper";
import { TimeField } from "@/components/ui/TimeField";
import { useAppState } from "@/hooks/use-app-state";
import { useAppTheme } from "@/theme";
import type { WeightUnit } from "@/types/app";
import {
  calculateDailyWaterLitersFromFrankSuarez,
  computeFeasibleReminderCountForAwakeWindow,
  computeAwakeWindowMinutes,
} from "@/utils/hydration";

const KG_TO_LB = 2.20462;
const MIN_WEIGHT_KG = 30;
const MAX_WEIGHT_KG = 250;

function kgToLb(valueKg: number): number {
  return valueKg * KG_TO_LB;
}

function lbToKg(valueLb: number): number {
  return valueLb / KG_TO_LB;
}

function formatWindow(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { saveSettingsAndApply } = useAppState();
  const { t } = useTranslation();

  const [step, setStep] = useState(1);
  const [weightValue, setWeightValue] = useState("70");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const enteredWeight = Number(weightValue);
  const weightKg = Number.isFinite(enteredWeight)
    ? weightUnit === "kg"
      ? enteredWeight
      : lbToKg(enteredWeight)
    : Number.NaN;
  const isWeightValid =
    Number.isFinite(weightKg) &&
    weightKg >= MIN_WEIGHT_KG &&
    weightKg <= MAX_WEIGHT_KG;
  const awakeMinutes = useMemo(
    () => computeAwakeWindowMinutes(wakeTime, sleepTime),
    [sleepTime, wakeTime],
  );
  const isAwakeWindowValid = awakeMinutes >= 60;

  const preview = useMemo(() => {
    if (!isWeightValid) {
      return null;
    }

    const dailyLiters = calculateDailyWaterLitersFromFrankSuarez(
      weightKg,
      weightUnit,
    );
    const totalMl = Math.round(dailyLiters * 1000);
    const reminderCount = computeFeasibleReminderCountForAwakeWindow(
      totalMl,
      awakeMinutes,
    );
    const mlPerReminder = Math.round(totalMl / reminderCount);

    return { dailyLiters, reminderCount, mlPerReminder, awakeMinutes };
  }, [awakeMinutes, isWeightValid, sleepTime, wakeTime, weightKg]);

  const weightError =
    step >= 1 && !isWeightValid
      ? t("onboarding.invalidWeight")
      : undefined;
  const awakeError =
    step >= 2 && !isAwakeWindowValid
      ? t("onboarding.invalidWindow")
      : undefined;
  const minWeight = weightUnit === "kg" ? MIN_WEIGHT_KG : Math.round(kgToLb(MIN_WEIGHT_KG));
  const maxWeight = weightUnit === "kg" ? MAX_WEIGHT_KG : Math.round(kgToLb(MAX_WEIGHT_KG));
  const displayedWeight = Number.isFinite(enteredWeight) ? Math.round(enteredWeight) : weightUnit === "kg" ? 70 : Math.round(kgToLb(70));

  const handleChangeWeightUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) {
      return;
    }

    const currentValue = Number(weightValue);
    if (Number.isFinite(currentValue)) {
      const converted = nextUnit === "kg" ? lbToKg(currentValue) : kgToLb(currentValue);
      setWeightValue(String(Math.round(converted)));
    }
    setWeightUnit(nextUnit);
  };

  const handleSetWeightFromSlider = (value: number) => {
    const next = clamp(Math.round(value), minWeight, maxWeight);
    setWeightValue(String(next));
  };

  const handleNudgeWeight = (delta: number) => {
    const baseValue = Number.isFinite(enteredWeight) ? enteredWeight : displayedWeight;
    const next = clamp(Math.round(baseValue + delta), minWeight, maxWeight);
    setWeightValue(String(next));
  };

  const handlePrimaryPress = async () => {
    setErrorMessage(null);

    if (step === 1) {
      if (!isWeightValid) {
        setErrorMessage(t("onboarding.reviewWeight"));
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!isAwakeWindowValid) {
        setErrorMessage(t("onboarding.reviewTimes"));
        return;
      }
      setStep(3);
      return;
    }

    if (!preview || !isWeightValid) {
      setErrorMessage(t("onboarding.missingData"));
      return;
    }

    setIsSubmitting(true);
    try {
      await saveSettingsAndApply({
        weightKg,
        weightUnit,
        wakeTime,
        sleepTime,
        remindersEnabled,
      });
      router.replace("/home");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("onboarding.saveError");
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: step <= 3 ? "#020617" : theme.colors.background },
      ]}
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: 180 + insets.bottom,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 ? (
            <View style={styles.step1Header}>
              <Text style={styles.step2Title}>{t("onboarding.titleLine1")}</Text>
              <Text style={styles.step2TitleAccent}>{t("onboarding.titleLine2")}</Text>
              <Text style={styles.step1Subtitle}>{t("onboarding.subtitleStep1")}</Text>
            </View>
          ) : step === 2 ? (
            <View style={styles.step2Header}>
              <Text style={styles.step2Title}>{t("onboarding.titleLine1")}</Text>
              <Text style={styles.step2TitleAccent}>{t("onboarding.titleLine2")}</Text>
              <Text style={styles.step2Subtitle}>{t("onboarding.subtitleStep2")}</Text>
            </View>
          ) : step === 3 ? (
            <View style={styles.step2Header}>
              <Text style={styles.step2Title}>{t("onboarding.titleLine1")}</Text>
              <Text style={styles.step2TitleAccent}>{t("onboarding.titleLine2")}</Text>
              <Text style={styles.step2Subtitle}>{t("onboarding.subtitleStep3")}</Text>
            </View>
          ) : (
            <SectionHeader
              title="Configura tu Water Alarm"
              subtitle="Define tu peso y horarios para crear un plan de hidratacion diario."
            />
          )}

          <Card
            style={
              step === 1
                ? styles.step1Card
                : step === 2
                  ? styles.step2Card
                  : step === 3
                    ? styles.step3Card
                    : undefined
            }
          >
            {step === 1 ? (
              <View style={styles.step1Stepper}>
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>1</Text>
                </View>
                <View style={styles.stepLine} />
                <View style={styles.stepCircleIdle}>
                  <Text style={styles.stepCircleIdleText}>2</Text>
                </View>
                <View style={styles.stepLine} />
                <View style={styles.stepCircleIdle}>
                  <Text style={styles.stepCircleIdleText}>3</Text>
                </View>
              </View>
            ) : step === 2 ? (
              <View style={styles.step2Stepper}>
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>1</Text>
                </View>
                <View style={styles.step2LineActive} />
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>2</Text>
                </View>
                <View style={styles.step2LineIdle} />
                <View style={styles.stepCircleIdle}>
                  <Text style={styles.stepCircleIdleText}>3</Text>
                </View>
              </View>
            ) : step === 3 ? (
              <View style={styles.step2Stepper}>
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>1</Text>
                </View>
                <View style={styles.step2LineActive} />
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>2</Text>
                </View>
                <View style={styles.step2LineActive} />
                <View style={styles.stepCircleActive}>
                  <Text style={styles.stepCircleActiveText}>3</Text>
                </View>
              </View>
            ) : (
              <>
                <Text
                  style={[styles.stepLabel, { color: theme.colors.textMuted }]}
                >
                  Paso {step} de 3
                </Text>
                <Stepper totalSteps={3} currentStep={step} />
              </>
            )}

            {step === 1 ? (
              <View style={styles.step1CardBody}>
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
                <Text style={styles.step1Label}>
                  {t("onboarding.selectWeight", {
                    unit: weightUnit.toUpperCase(),
                  })}
                </Text>
                <View style={styles.step1WeightRow}>
                  <Text style={styles.step1Weight}>{displayedWeight}</Text>
                  <Text style={styles.step1WeightUnit}>{weightUnit}</Text>
                </View>

                <Slider
                  value={displayedWeight}
                  minimumValue={minWeight}
                  maximumValue={maxWeight}
                  step={1}
                  minimumTrackTintColor="#28D7C5"
                  maximumTrackTintColor="#d1d5db"
                  thumbTintColor="#1ec8c1"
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
                  <Text style={styles.weightAdjustHint}>
                    {t("onboarding.fineAdjust")}
                  </Text>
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

                <View style={styles.step1HintRow}>
                  <MaterialIcons name="info" size={16} color="#64748b" />
                  <Text style={styles.step1HintText}>
                    {t("onboarding.weightHint")}
                  </Text>
                </View>

                {weightError ? (
                  <Text style={styles.step1Error}>{weightError}</Text>
                ) : null}
              </View>
            ) : null}

            {step === 2 ? (
              <View>
                <Text style={styles.step2CardOverline}>{t("onboarding.step2of3")}</Text>
                <TimeField
                  label={t("onboarding.wakeLabel")}
                  value={wakeTime}
                  onChange={setWakeTime}
                  helperText={t("onboarding.localSchedule")}
                  variant="onboarding-step2"
                  icon={<Ionicons name="sunny" size={14} color="#38bdf8" />}
                />
                <TimeField
                  label={t("onboarding.sleepLabel")}
                  value={sleepTime}
                  onChange={setSleepTime}
                  errorText={awakeError}
                  helperText={t("onboarding.midnightHelp")}
                  variant="onboarding-step2"
                  icon={<Ionicons name="moon" size={14} color="#2dd4bf" />}
                />
                <View style={styles.step2Banner}>
                  <Ionicons name="time" size={16} color="#22d3ee" />
                  <View style={styles.step2BannerTextWrap}>
                    <Text style={styles.step2BannerTitle}>
                      {t("onboarding.awakeWindow")}
                    </Text>
                    <Text style={styles.step2BannerSub}>
                      {t("onboarding.activeTime", {
                        window: formatWindow(awakeMinutes),
                      })}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}

            {step === 3 && preview ? (
              <View>
                <Text style={styles.step2CardOverline}>{t("onboarding.step3of3")}</Text>
                <View style={styles.step3ToggleCard}>
                  <View>
                    <Text style={styles.step3ToggleTitle}>
                      {t("onboarding.enableReminders")}
                    </Text>
                    <Text style={styles.step3ToggleSub}>
                      {t("onboarding.enableRemindersSub")}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: remindersEnabled }}
                    onPress={() => setRemindersEnabled((value) => !value)}
                    style={[
                      styles.step3SwitchTrack,
                      remindersEnabled && styles.step3SwitchTrackOn,
                    ]}
                  >
                    <View
                      style={[
                        styles.step3SwitchThumb,
                        remindersEnabled && styles.step3SwitchThumbOn,
                      ]}
                    />
                  </Pressable>
                </View>

                <View style={styles.summaryBlock}>
                  <Text style={styles.step3PlanTitle}>{t("onboarding.dailyPlan")}</Text>

                  <View style={styles.step3MetricTile}>
                    <View style={styles.step3MetricIconWrap}>
                      <Ionicons name="water" size={16} color="#22d3ee" />
                    </View>
                    <View style={styles.step3MetricTextWrap}>
                      <Text style={styles.step3MetricLabel}>{t("onboarding.dailyGoal")}</Text>
                      <Text style={styles.step3MetricValue}>
                        {preview.dailyLiters.toFixed(2)} L
                      </Text>
                      <Text style={styles.step3MetricMl}>
                        ({(preview.dailyLiters * 1000).toLocaleString()} ml)
                      </Text>
                    </View>
                  </View>

                  <View style={styles.step3MetricTile}>
                    <View style={styles.step3MetricIconWrap}>
                      <Ionicons name="wine" size={16} color="#60a5fa" />
                    </View>
                    <View style={styles.step3MetricTextWrap}>
                      <Text style={styles.step3MetricLabel}>{t("onboarding.takesBy250")}</Text>
                      <Text style={styles.step3MetricValue}>
                        {t("onboarding.takes", { count: preview.reminderCount })}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.step3MlTile}>
                    <Text style={styles.step3MlText}>
                      {t("onboarding.mlEachTake", { ml: preview.mlPerReminder })}
                    </Text>
                  </View>

                  <View style={styles.step3WindowRow}>
                    <Ionicons name="ellipse" size={8} color="#64748b" />
                    <Text style={styles.step3WindowText}>
                      {t("onboarding.awakeWindowFooter", {
                        window: formatWindow(preview.awakeMinutes),
                      })}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}
          </Card>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, theme.spacing.md),
              paddingHorizontal: theme.spacing.lg,
              backgroundColor: step <= 3 ? "#020617" : theme.colors.background,
              borderTopColor: step <= 3 ? "#1e293b" : theme.colors.border,
            },
          ]}
        >
          <Snackbar message={errorMessage} />

          {step <= 3 ? (
            <Pressable
              onPress={handlePrimaryPress}
              disabled={isSubmitting}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <LinearGradient
                colors={["#22d3ee", "#0ea5e9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.step1Cta}
              >
                <Text style={styles.step1CtaText}>
                  {isSubmitting
                    ? t("onboarding.saving")
                    : step === 3
                      ? t("onboarding.saveAndEnable")
                      : step === 2
                        ? t("onboarding.continue")
                        : t("onboarding.continue")}
                </Text>
                {step === 3 ? null : (
                  <MaterialIcons
                    name="arrow-forward"
                    size={20}
                    color="#ffffff"
                  />
                )}
              </LinearGradient>
            </Pressable>
          ) : (
            <Button
              label={
                step < 3 ? t("onboarding.continue") : t("onboarding.saveAndEnable")
              }
              onPress={handlePrimaryPress}
              loading={isSubmitting}
            />
          )}

          <View style={styles.footerActions}>
            {step > 1 ? (
              step === 2 || step === 3 ? (
                <Pressable
                  onPress={() => setStep((value) => value - 1)}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <Text style={styles.step2BackText}>{t("onboarding.back")}</Text>
                </Pressable>
              ) : (
                <Button
                  label={t("onboarding.back")}
                  variant="ghost"
                  onPress={() => setStep((value) => value - 1)}
                />
              )
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingTop: 14,
  },
  step1Header: {
    marginBottom: 14,
  },
  step1Title: {
    color: "#f8fafc",
    fontSize: 40,
    lineHeight: 44,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  step1Subtitle: {
    marginTop: 8,
    color: "#94a3b8",
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "500",
  },
  step2Header: {
    marginBottom: 16,
  },
  step2Overline: {
    color: "#0ea5e9",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  step2Title: {
    color: "#f8fafc",
    fontSize: 44,
    lineHeight: 46,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  step2TitleAccent: {
    color: "#22d3ee",
    fontSize: 44,
    lineHeight: 46,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 2,
  },
  step2Subtitle: {
    marginTop: 10,
    color: "#94a3b8",
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "500",
  },
  step2Card: {
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderColor: "rgba(148,163,184,0.18)",
    borderRadius: 22,
    paddingTop: 18,
    paddingBottom: 16,
  },
  step3Card: {
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderColor: "rgba(148,163,184,0.18)",
    borderRadius: 22,
    paddingTop: 18,
    paddingBottom: 16,
  },
  step2Stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  step2LineActive: {
    width: 58,
    height: 2,
    backgroundColor: "#22d3ee",
    marginHorizontal: 6,
    borderRadius: 999,
  },
  step2LineIdle: {
    width: 58,
    height: 2,
    backgroundColor: "#334155",
    marginHorizontal: 6,
    borderRadius: 999,
  },
  step2CardOverline: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 12,
  },
  step2Banner: {
    marginTop: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.25)",
    backgroundColor: "rgba(14,165,233,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  step2BannerTextWrap: {
    flex: 1,
  },
  step2BannerTitle: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "700",
  },
  step2BannerSub: {
    marginTop: 2,
    color: "#7dd3fc",
    fontSize: 12,
    fontWeight: "600",
  },
  step2BackText: {
    color: "#94a3b8",
    fontSize: 15,
    fontWeight: "700",
  },
  step3ToggleCard: {
    minHeight: 60,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.16)",
    backgroundColor: "rgba(51,65,85,0.35)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  step3ToggleTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "700",
  },
  step3ToggleSub: {
    marginTop: 2,
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "500",
  },
  step3SwitchTrack: {
    width: 50,
    height: 30,
    borderRadius: 999,
    backgroundColor: "rgba(100,116,139,0.5)",
    paddingHorizontal: 3,
    justifyContent: "center",
  },
  step3SwitchTrackOn: {
    backgroundColor: "#22d3ee",
  },
  step3SwitchThumb: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: "#ffffff",
    transform: [{ translateX: 0 }],
  },
  step3SwitchThumbOn: {
    transform: [{ translateX: 20 }],
  },
  step3PlanTitle: {
    color: "#f8fafc",
    fontSize: 34,
    fontWeight: "800",
    marginBottom: 12,
    letterSpacing: -0.4,
  },
  step3MetricTile: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.16)",
    backgroundColor: "rgba(51,65,85,0.35)",
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  step3MetricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(14,165,233,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  step3MetricTextWrap: {
    flex: 1,
  },
  step3MetricLabel: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.9,
  },
  step3MetricValue: {
    marginTop: 2,
    color: "#f8fafc",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  step3MetricMl: {
    marginTop: 2,
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "700",
  },
  step3MlTile: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(14,165,233,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  step3MlText: {
    color: "#22d3ee",
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
  },
  step3WindowRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  step3WindowText: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },
  step1Stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  step1Card: {
    backgroundColor: "rgba(15,23,42,0.92)",
    borderColor: "rgba(148,163,184,0.18)",
    borderRadius: 24,
    paddingTop: 18,
    paddingBottom: 16,
    shadowColor: "#22d3ee",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
  stepCircleActive: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0ea5e9",
  },
  stepCircleActiveText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  stepCircleIdle: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1e293b",
  },
  stepCircleIdleText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
  stepLine: {
    width: 56,
    height: 2,
    backgroundColor: "#334155",
    marginHorizontal: 6,
  },
  step1CardBody: {
    paddingHorizontal: 2,
  },
  unitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.2)",
    backgroundColor: "rgba(2,6,23,0.65)",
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
    backgroundColor: "rgba(30,41,59,0.9)",
  },
  unitChipActive: {
    borderColor: "rgba(14,165,233,0.75)",
    backgroundColor: "#0ea5e9",
    shadowColor: "#0ea5e9",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 5,
  },
  unitChipContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  unitChipText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  unitChipTextActive: {
    color: "#ffffff",
  },
  step1Label: {
    marginTop: 10,
    textAlign: "center",
    color: "#64748b",
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: "700",
  },
  step1WeightRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: 6,
  },
  step1Weight: {
    color: "#f8fafc",
    fontSize: 68,
    lineHeight: 70,
    fontWeight: "800",
    letterSpacing: -1,
  },
  step1WeightUnit: {
    color: "#94a3b8",
    fontSize: 30,
    fontWeight: "700",
    marginBottom: 10,
  },
  step1HintRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.26)",
    backgroundColor: "rgba(14,165,233,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  step1HintText: {
    flex: 1,
    color: "#93c5fd",
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
  },
  step1Error: {
    marginTop: 8,
    color: "#ef4444",
    fontSize: 12,
    fontWeight: "700",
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
  weightRangeLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  step1Cta: {
    minHeight: 56,
    borderRadius: 16,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  step1CtaText: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "800",
  },
  stepLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
  },
  summaryBlock: {
    marginTop: 12,
    gap: 6,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 2,
  },
  summaryItem: {
    fontSize: 14,
    fontWeight: "600",
  },
  mlHighlight: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  mlHighlightText: {
    fontSize: 13,
    fontWeight: "800",
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 10,
  },
  footerActions: {
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.85,
  },
});
