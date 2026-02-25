import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import i18n from "@/i18n";
import type { AppSettings } from "@/types/app";
import {
  buildReminderScheduleForDate,
  calculateDailyWaterLitersFromFrankSuarez,
  computeAwakeWindowMinutes,
  computeFeasibleReminderCountForAwakeWindow,
} from "@/utils/hydration";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const WATER_REMINDER_TYPE = "water-reminder";
const TEST_NOTIFICATION_TYPE = "water-test";

export interface ScheduledWaterReminder {
  id: string;
  date: Date | null;
  hour?: number;
  minute?: number;
  title?: string | null;
  body?: string | null;
}

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }

  await Notifications.setNotificationChannelAsync("water-reminders", {
    name: "Alarma de Agua",
    importance: Notifications.AndroidImportance.HIGH,
    sound: "water_chime.wav",
    vibrationPattern: [0, 200, 100, 200],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export async function requestNotificationPermissions(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function cancelNotificationsByIds(ids: string[]): Promise<void> {
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

export async function cancelAllWaterReminderNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const waterIds = scheduled
    .filter((item) => {
      const data = item.content.data as { type?: string } | undefined;
      return data?.type === WATER_REMINDER_TYPE;
    })
    .map((item) => item.identifier);

  if (!waterIds.length) {
    return;
  }

  await cancelNotificationsByIds(waterIds);
}

function buildDailyReminderClockTimes(
  settings: AppSettings,
): Array<{ hour: number; minute: number }> {
  const dailyMl = Math.round(
    calculateDailyWaterLitersFromFrankSuarez(
      settings.weightKg,
      settings.weightUnit,
    ) * 1000,
  );
  const awakeMinutes = computeAwakeWindowMinutes(
    settings.wakeTime,
    settings.sleepTime,
  );
  const reminderCount = computeFeasibleReminderCountForAwakeWindow(
    dailyMl,
    awakeMinutes,
  );

  const baseDate = new Date();
  baseDate.setHours(0, 0, 0, 0);
  const cycleTimes = buildReminderScheduleForDate(
    baseDate,
    settings.wakeTime,
    settings.sleepTime,
    { reminderCount },
  ).times;

  const uniqueByClock = new Map<string, { hour: number; minute: number }>();
  for (const date of cycleTimes) {
    const hour = date.getHours();
    const minute = date.getMinutes();
    uniqueByClock.set(`${hour}:${minute}`, { hour, minute });
  }

  return Array.from(uniqueByClock.values()).sort(
    (a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute),
  );
}

export async function scheduleReminderNotifications(
  settings: AppSettings,
  mlPerReminder: number,
): Promise<string[]> {
  if (!settings.remindersEnabled) {
    return [];
  }

  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    throw new Error("Notification permissions were not granted");
  }

  const dailyClockTimes = buildDailyReminderClockTimes(settings);

  const ids: string[] = [];
  for (const clockTime of dailyClockTimes) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: i18n.t("notifications.reminderTitle"),
        body: i18n.t("notifications.reminderBody", { ml: mlPerReminder }),
        sound: "water_chime.wav",
        data: { type: WATER_REMINDER_TYPE },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: clockTime.hour,
        minute: clockTime.minute,
        channelId: Platform.OS === "android" ? "water-reminders" : undefined,
      },
    });
    ids.push(id);
  }

  return ids;
}

function isValidDate(date: Date): boolean {
  return Number.isFinite(date.getTime());
}

function buildNextOccurrenceFromClock(hour: number, minute: number): Date {
  const now = new Date();
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hour, minute, 0, 0);
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

function buildDateFromDateComponents(
  components: Record<string, unknown>,
): Date | null {
  if (
    typeof components.hour === "number" &&
    typeof components.minute === "number" &&
    typeof components.year !== "number" &&
    typeof components.month !== "number" &&
    typeof components.day !== "number"
  ) {
    return buildNextOccurrenceFromClock(components.hour, components.minute);
  }

  const year =
    typeof components.year === "number" ? components.year : undefined;
  const month =
    typeof components.month === "number" ? components.month : undefined;
  const day = typeof components.day === "number" ? components.day : undefined;
  const hour = typeof components.hour === "number" ? components.hour : 0;
  const minute = typeof components.minute === "number" ? components.minute : 0;
  const second = typeof components.second === "number" ? components.second : 0;

  if (!year || !month || !day) {
    return null;
  }

  const built = new Date(year, month - 1, day, hour, minute, second, 0);
  return isValidDate(built) ? built : null;
}

function parseTriggerDate(
  trigger: Notifications.NotificationTriggerInput,
): Date | null {
  if (!trigger || typeof trigger !== "object") {
    return null;
  }

  if ("type" in trigger && trigger.type === "date" && "date" in trigger) {
    const dateValue = trigger.date;
    if (dateValue instanceof Date) {
      return dateValue;
    }

    if (typeof dateValue === "number" || typeof dateValue === "string") {
      const parsed = new Date(dateValue);
      return isValidDate(parsed) ? parsed : null;
    }
  }

  if (
    "type" in trigger &&
    trigger.type === "daily" &&
    "hour" in trigger &&
    "minute" in trigger &&
    typeof trigger.hour === "number" &&
    typeof trigger.minute === "number"
  ) {
    return buildNextOccurrenceFromClock(trigger.hour, trigger.minute);
  }

  if (
    "hour" in trigger &&
    "minute" in trigger &&
    typeof trigger.hour === "number" &&
    typeof trigger.minute === "number"
  ) {
    return buildNextOccurrenceFromClock(trigger.hour, trigger.minute);
  }

  if ("timestamp" in trigger && typeof trigger.timestamp === "number") {
    const parsed = new Date(trigger.timestamp);
    return isValidDate(parsed) ? parsed : null;
  }

  if ("date" in trigger && typeof trigger.date === "number") {
    const parsed = new Date(trigger.date);
    return isValidDate(parsed) ? parsed : null;
  }

  if ("date" in trigger && typeof trigger.date === "string") {
    const parsed = new Date(trigger.date);
    return isValidDate(parsed) ? parsed : null;
  }

  if (
    "dateComponents" in trigger &&
    trigger.dateComponents &&
    typeof trigger.dateComponents === "object"
  ) {
    return buildDateFromDateComponents(
      trigger.dateComponents as Record<string, unknown>,
    );
  }

  if ("value" in trigger && typeof trigger.value === "number") {
    const parsed = new Date(trigger.value);
    return isValidDate(parsed) ? parsed : null;
  }

  return null;
}

function extractClockFromTrigger(
  trigger: Notifications.NotificationTriggerInput,
): { hour: number; minute: number } | null {
  if (!trigger || typeof trigger !== "object") {
    return null;
  }

  if (
    "hour" in trigger &&
    "minute" in trigger &&
    typeof trigger.hour === "number" &&
    typeof trigger.minute === "number"
  ) {
    return { hour: trigger.hour, minute: trigger.minute };
  }

  if (
    "dateComponents" in trigger &&
    trigger.dateComponents &&
    typeof trigger.dateComponents === "object"
  ) {
    const components = trigger.dateComponents as Record<string, unknown>;
    if (
      typeof components.hour === "number" &&
      typeof components.minute === "number"
    ) {
      return { hour: components.hour, minute: components.minute };
    }
  }

  if ("type" in trigger && trigger.type === "date" && "date" in trigger) {
    const dateValue = trigger.date;
    if (dateValue instanceof Date) {
      return { hour: dateValue.getHours(), minute: dateValue.getMinutes() };
    }
    if (typeof dateValue === "number" || typeof dateValue === "string") {
      const parsed = new Date(dateValue);
      if (isValidDate(parsed)) {
        return { hour: parsed.getHours(), minute: parsed.getMinutes() };
      }
    }
  }

  return null;
}

async function resolveTriggerDate(
  trigger: Notifications.NotificationTriggerInput,
): Promise<Date | null> {
  const parsed = parseTriggerDate(trigger);
  if (parsed) {
    return parsed;
  }

  try {
    const schedulableTrigger =
      trigger as unknown as Notifications.SchedulableNotificationTriggerInput;
    const nextTriggerMillis =
      await Notifications.getNextTriggerDateAsync(schedulableTrigger);
    if (typeof nextTriggerMillis === "number") {
      const fallbackDate = new Date(nextTriggerMillis);
      return isValidDate(fallbackDate) ? fallbackDate : null;
    }
  } catch {
    // Some trigger shapes from native platforms can fail in getNextTriggerDateAsync.
  }

  return null;
}

export async function getScheduledWaterReminders(): Promise<
  ScheduledWaterReminder[]
> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const waterNotifications = scheduled.filter((item) => {
    const data = item.content.data as { type?: string } | undefined;
    return data?.type === WATER_REMINDER_TYPE;
  });

  const reminders = await Promise.all(
    waterNotifications.map(async (item) => ({
      id: item.identifier,
      date: await resolveTriggerDate(
        item.trigger as Notifications.NotificationTriggerInput,
      ),
      ...extractClockFromTrigger(
        item.trigger as Notifications.NotificationTriggerInput,
      ),
      title: item.content.title,
      body: item.content.body,
    })),
  );

  return reminders.sort((a, b) => {
    const aHasClock =
      typeof a.hour === "number" && typeof a.minute === "number";
    const bHasClock =
      typeof b.hour === "number" && typeof b.minute === "number";
    if (aHasClock && bHasClock) {
      return a.hour! * 60 + a.minute! - (b.hour! * 60 + b.minute!);
    }
    if (aHasClock) {
      return -1;
    }
    if (bHasClock) {
      return 1;
    }
    if (!a.date && !b.date) {
      return 0;
    }
    if (!a.date) {
      return 1;
    }
    if (!b.date) {
      return -1;
    }
    return a.date.getTime() - b.date.getTime();
  });
}

export async function sendTestWaterReminderNotification(
  mlSuggestion: number,
): Promise<void> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    throw new Error("Notification permissions were not granted");
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: i18n.t("notifications.testTitle"),
      body: i18n.t("notifications.testBody", { ml: mlSuggestion }),
      sound: "water_chime.wav",
      data: { type: TEST_NOTIFICATION_TYPE },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: Platform.OS === "android" ? "water-reminders" : undefined,
    },
  });
}

export async function getNextReminderDateByIds(
  ids: string[],
): Promise<Date | null> {
  if (!ids.length) {
    return null;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const idsSet = new Set(ids);

  const candidates = await Promise.all(
    scheduled
      .filter((item) => idsSet.has(item.identifier))
      .map((item) =>
        resolveTriggerDate(
          item.trigger as Notifications.NotificationTriggerInput,
        ),
      ),
  );
  const nextReminder = candidates
    .filter((date): date is Date => Boolean(date))
    .sort((a, b) => a.getTime() - b.getTime())[0];

  return nextReminder ?? null;
}
