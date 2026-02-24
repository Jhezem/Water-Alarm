import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppState } from "@/hooks/use-app-state";
import {
  getScheduledWaterReminders,
  type ScheduledWaterReminder,
  sendTestWaterReminderNotification,
} from "@/services/notifications";
import { GlassCard } from "@/src/components/ui/GlassCard";
import { Screen } from "@/src/components/ui/Screen";
import { theme } from "@/src/theme";
import { formatTime } from "@/utils/date";

function formatReminderDate(date: Date | null): string {
  if (!date) {
    return "Sin fecha";
  }

  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const targetDay = new Date(date);
  targetDay.setHours(0, 0, 0, 0);

  if (targetDay.getTime() === today.getTime()) {
    return `Hoy, ${formatTime(date)}`;
  }
  if (targetDay.getTime() === tomorrow.getTime()) {
    return `Mañana, ${formatTime(date)}`;
  }

  return `${date.toLocaleDateString()} ${formatTime(date)}`;
}

function formatClock(hour: number, minute: number): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return formatTime(date);
}

export default function AlertsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    settings,
    nextReminder,
    suggestedIntakeMl,
    saveSettingsAndApply,
    reprogramReminders,
  } = useAppState();

  const [reminders, setReminders] = useState<ScheduledWaterReminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isReprogramming, setIsReprogramming] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const upcomingCount = useMemo(() => reminders.length, [reminders]);

  const firstReminderDate =
    reminders.find((item) => item.date)?.date ?? nextReminder;

  const loadReminders = useCallback(async () => {
    const list = await getScheduledWaterReminders();
    setReminders(list);
  }, []);

  useEffect(() => {
    async function bootstrap() {
      setIsLoading(true);
      try {
        await loadReminders();
      } finally {
        setIsLoading(false);
      }
    }

    bootstrap();
  }, [loadReminders]);

  const handleToggleEnabled = async (value: boolean) => {
    if (!settings) {
      return;
    }

    setIsSaving(true);
    setMessage(null);
    try {
      await saveSettingsAndApply({
        ...settings,
        remindersEnabled: value,
      });
      await loadReminders();
      setMessage(
        value
          ? "Recordatorios activados correctamente."
          : "Recordatorios desactivados.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el estado de recordatorios.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReprogram = async () => {
    setIsReprogramming(true);
    setMessage(null);
    try {
      await reprogramReminders();
      await loadReminders();
      setMessage("Alertas reprogramadas para las próximas 24 horas.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo reprogramar.",
      );
    } finally {
      setIsReprogramming(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setMessage(null);
    try {
      await sendTestWaterReminderNotification(Math.max(1, suggestedIntakeMl));
      setMessage("Notificación de prueba enviada (2 segundos).");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo enviar la notificación de prueba.",
      );
    } finally {
      setIsTesting(false);
    }
  };

  if (!settings) {
    return null;
  }

  return (
    <Screen style={{ paddingTop: insets.top + 14 }}>
      <View pointerEvents="none" style={styles.bgTopGlow} />
      <View pointerEvents="none" style={styles.bgBottomGlow} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Alerts</Text>
          <Text style={styles.headerSubtitle}>
            Gestiona tus recordatorios de hidratación
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.headerIconButton, pressed && styles.pressed]}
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
        <GlassCard style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryTitleWrap}>
              <MaterialIcons
                name="notifications-active"
                size={18}
                color={theme.colors.primary}
              />
              <Text style={styles.summaryTitle}>Estado de alertas</Text>
            </View>
            <Switch
              value={settings.remindersEnabled}
              onValueChange={handleToggleEnabled}
              disabled={isSaving}
              trackColor={{
                false: "rgba(148,163,184,0.4)",
                true: theme.colors.primary,
              }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Próxima alerta</Text>
            <Text style={styles.summaryValue}>
              {firstReminderDate
                ? formatReminderDate(firstReminderDate)
                : reminders.length > 0
                  ? "Programadas (sin hora)"
                  : "Sin alertas"}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Programadas (24h)</Text>
            <Text style={styles.summaryValue}>{upcomingCount}</Text>
          </View>
        </GlassCard>

        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              pressed && styles.pressed,
            ]}
            onPress={handleReprogram}
            disabled={isReprogramming}
          >
            <MaterialIcons name="update" size={16} color={theme.colors.primary} />
            <Text style={styles.actionLabel}>
              {isReprogramming ? "Reprogramando..." : "Reprogramar"}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              pressed && styles.pressed,
            ]}
            onPress={handleTest}
            disabled={isTesting}
          >
            <MaterialIcons name="send" size={16} color={theme.colors.secondary} />
            <Text style={styles.actionLabel}>
              {isTesting ? "Enviando..." : "Prueba"}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              pressed && styles.pressed,
            ]}
            onPress={loadReminders}
          >
            <MaterialIcons name="refresh" size={16} color="#60a5fa" />
            <Text style={styles.actionLabel}>Actualizar</Text>
          </Pressable>
        </View>

        {message ? (
          <GlassCard style={styles.messageCard}>
            <Text style={styles.messageText}>{message}</Text>
          </GlassCard>
        ) : null}

        <GlassCard style={styles.listCard}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Alertas configuradas</Text>
            {isLoading ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : (
              <Text style={styles.listCount}>{reminders.length}</Text>
            )}
          </View>

          {isLoading ? null : reminders.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="notifications-off-outline"
                size={20}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.emptyText}>
                No hay alertas activas. Actívalas o reprograma para generarlas.
              </Text>
            </View>
          ) : (
            reminders.map((item, index) => (
              <View
                key={item.id}
                style={[
                  styles.reminderRow,
                  index === reminders.length - 1 && styles.reminderRowLast,
                ]}
              >
                <View style={styles.reminderDot} />
                <View style={styles.reminderTextWrap}>
                  <Text style={styles.reminderTime}>
                    {typeof item.hour === "number" &&
                    typeof item.minute === "number"
                      ? `Diaria, ${formatClock(item.hour, item.minute)}`
                      : formatReminderDate(item.date)}
                  </Text>
                  <Text style={styles.reminderBody}>
                    {item.body ?? "Hora de beber agua"}
                  </Text>
                </View>
              </View>
            ))
          )}
        </GlassCard>
      </ScrollView>

      <GlassCard
        style={[styles.bottomNav, { paddingBottom: Math.max(10, insets.bottom) }]}
      >
        <View style={styles.navRow}>
          <Pressable style={styles.navItem} onPress={() => router.push("/home")}>
            <Ionicons name="grid" size={18} color={theme.colors.textSecondary} />
            <Text style={styles.navLabel}>Dashboard</Text>
          </Pressable>
          <Pressable style={styles.navItem} onPress={() => router.push("/stats")}>
            <Ionicons
              name="stats-chart"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.navLabel}>Stats</Text>
          </Pressable>
          <View style={styles.navItemActive}>
            <Ionicons
              name="notifications"
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.navLabelActive}>Alerts</Text>
          </View>
          <Pressable style={styles.navItem} onPress={() => router.push("/settings")}>
            <Ionicons name="person" size={18} color={theme.colors.textSecondary} />
            <Text style={styles.navLabel}>Profile</Text>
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
  summaryCard: {
    gap: 12,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "800",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  summaryValue: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    backgroundColor: "rgba(15,23,42,0.45)",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    flexDirection: "row",
  },
  actionLabel: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  messageCard: {
    paddingVertical: 12,
  },
  messageText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  listCard: {
    gap: 10,
    minHeight: 220,
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  listTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: "800",
  },
  listCount: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  emptyState: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    backgroundColor: "rgba(15,23,42,0.45)",
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
  },
  reminderRow: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(148,163,184,0.24)",
  },
  reminderRowLast: {
    borderBottomWidth: 0,
  },
  reminderDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.secondary,
    marginTop: 7,
  },
  reminderTextWrap: {
    flex: 1,
    gap: 2,
  },
  reminderTime: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  reminderBody: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "500",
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
