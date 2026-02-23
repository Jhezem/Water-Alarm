import { setTimeOnDate } from '@/utils/date';

// Ajusta aqui la formula exacta si tu referencia usa otro criterio.
export const FRANK_SUAREZ_MULTIPLIER = 0.035;

function parseHHmmToMinutes(hhmm: string): number {
  const [hoursString, minutesString] = hhmm.split(':');
  const hours = Number(hoursString);
  const minutes = Number(minutesString);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid HH:mm value: ${hhmm}`);
  }

  return hours * 60 + minutes;
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateDailyWaterLitersFromFrankSuarez(weightKg: number): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error('weightKg must be a positive number');
  }

  return roundToTwoDecimals(weightKg * FRANK_SUAREZ_MULTIPLIER);
}

export function computeAwakeWindowMinutes(wakeTime: string, sleepTime: string): number {
  const wakeMinutes = parseHHmmToMinutes(wakeTime);
  const sleepMinutes = parseHHmmToMinutes(sleepTime);

  const sameDayDiff = sleepMinutes - wakeMinutes;
  if (sameDayDiff > 0) {
    return sameDayDiff;
  }

  return 24 * 60 - wakeMinutes + sleepMinutes;
}

export function buildReminderScheduleForDate(
  baseDate: Date,
  wakeTime: string,
  sleepTime: string,
): { reminderCount: number; times: Date[] } {
  const awakeMinutes = computeAwakeWindowMinutes(wakeTime, sleepTime);
  const awakeHours = awakeMinutes / 60;
  const reminderCount = Math.max(1, Math.floor(awakeHours));

  // Consistencia: incluye wakeTime exacto como primer recordatorio.
  const windowStart = setTimeOnDate(baseDate, wakeTime);
  const times = Array.from({ length: reminderCount }, (_, index) => {
    const reminderDate = new Date(windowStart);
    reminderDate.setMinutes(reminderDate.getMinutes() + index * 60);
    return reminderDate;
  });

  return { reminderCount, times };
}

export function buildReminderSchedule(
  wakeTime: string,
  sleepTime: string,
): { reminderCount: number; times: Date[] } {
  return buildReminderScheduleForDate(new Date(), wakeTime, sleepTime);
}
