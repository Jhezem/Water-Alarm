import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { AppSettings } from '@/types/app';
import {
  buildReminderScheduleForDate,
  calculateDailyWaterLitersFromFrankSuarez,
  computeReminderCountFromDailyMl,
} from '@/utils/hydration';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const WATER_REMINDER_TYPE = 'water-reminder';

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync('water-reminders', {
    name: 'Water Reminders',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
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
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

function buildCandidatesForNext24Hours(settings: AppSettings): Date[] {
  const now = new Date();
  const horizon = new Date(now);
  horizon.setHours(horizon.getHours() + 24);
  const dailyMl = Math.round(
    calculateDailyWaterLitersFromFrankSuarez(
      settings.weightKg,
      settings.weightUnit,
    ) * 1000,
  );
  const reminderCount = computeReminderCountFromDailyMl(dailyMl);

  const todayBase = new Date(now);
  todayBase.setHours(0, 0, 0, 0);
  const tomorrowBase = new Date(todayBase);
  tomorrowBase.setDate(tomorrowBase.getDate() + 1);

  const todayTimes = buildReminderScheduleForDate(
    todayBase,
    settings.wakeTime,
    settings.sleepTime,
    { reminderCount },
  ).times;

  const tomorrowTimes = buildReminderScheduleForDate(
    tomorrowBase,
    settings.wakeTime,
    settings.sleepTime,
    { reminderCount },
  ).times;

  const unique = new Map<number, Date>();
  for (const candidate of [...todayTimes, ...tomorrowTimes]) {
    unique.set(candidate.getTime(), candidate);
  }

  return Array.from(unique.values())
    .filter((date) => date > now && date <= horizon)
    .sort((a, b) => a.getTime() - b.getTime());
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
    throw new Error('Notification permissions were not granted');
  }

  const upcomingTimes = buildCandidatesForNext24Hours(settings);

  const ids: string[] = [];
  for (const date of upcomingTimes) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Water Alarm',
        body: `Hora de beber agua: ${mlPerReminder} ml`,
        sound: 'default',
        data: { type: WATER_REMINDER_TYPE },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: Platform.OS === 'android' ? 'water-reminders' : undefined,
      },
    });
    ids.push(id);
  }

  return ids;
}

function parseTriggerDate(trigger: Notifications.NotificationTriggerInput): Date | null {
  if (!trigger || typeof trigger !== 'object') {
    return null;
  }

  if ('type' in trigger && trigger.type === 'date' && 'date' in trigger) {
    const dateValue = trigger.date;
    if (dateValue instanceof Date) {
      return dateValue;
    }

    if (typeof dateValue === 'number' || typeof dateValue === 'string') {
      const parsed = new Date(dateValue);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
  }

  if ('value' in trigger && typeof trigger.value === 'number') {
    const parsed = new Date(trigger.value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

export async function getNextReminderDateByIds(ids: string[]): Promise<Date | null> {
  if (!ids.length) {
    return null;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const idsSet = new Set(ids);

  const nextReminder = scheduled
    .filter((item) => idsSet.has(item.identifier))
    .map((item) => parseTriggerDate(item.trigger as Notifications.NotificationTriggerInput))
    .filter((date): date is Date => Boolean(date))
    .sort((a, b) => a.getTime() - b.getTime())[0];

  return nextReminder ?? null;
}
