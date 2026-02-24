import type { WeightUnit } from "@/types/app";
import { setTimeOnDate } from "@/utils/date";

// Ajusta aqui la formula exacta si tu referencia usa otro criterio.
export const FRANK_SUAREZ_MULTIPLIER = 1 / 28;
export const GLASS_SIZE_ML = 250;
const KG_TO_LB = 2.20462;
const FRANK_SUAREZ_KG_DIVISOR = 7;
const FRANK_SUAREZ_LB_DIVISOR = 16;

function parseHHmmToMinutes(hhmm: string): number {
  const [hoursString, minutesString] = hhmm.split(":");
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

export function calculateDailyWaterLitersFromFrankSuarez(
  weightKg: number,
  weightUnit: WeightUnit = "kg",
): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error("weightKg must be a positive number");
  }

  const glasses =
    weightUnit === "lb"
      ? (weightKg * KG_TO_LB) / FRANK_SUAREZ_LB_DIVISOR
      : weightKg / FRANK_SUAREZ_KG_DIVISOR;
  const liters = (glasses * GLASS_SIZE_ML) / 1000;

  return roundToTwoDecimals(liters);
}

export function computeAwakeWindowMinutes(
  wakeTime: string,
  sleepTime: string,
): number {
  const wakeMinutes = parseHHmmToMinutes(wakeTime);
  const sleepMinutes = parseHHmmToMinutes(sleepTime);

  const sameDayDiff = sleepMinutes - wakeMinutes;
  if (sameDayDiff > 0) {
    return sameDayDiff;
  }

  return 24 * 60 - wakeMinutes + sleepMinutes;
}

export function computeReminderCountFromDailyMl(dailyMl: number): number {
  if (!Number.isFinite(dailyMl) || dailyMl <= 0) {
    return 1;
  }

  return Math.max(1, Math.ceil(dailyMl / GLASS_SIZE_ML));
}

export function computeFeasibleReminderCountForAwakeWindow(
  dailyMl: number,
  awakeMinutes: number,
): number {
  const byGlass = computeReminderCountFromDailyMl(dailyMl);
  const byHour = Math.max(1, Math.floor(awakeMinutes / 60));
  return Math.min(byGlass, byHour);
}

export function buildReminderScheduleForDate(
  baseDate: Date,
  wakeTime: string,
  sleepTime: string,
  options?: {
    reminderCount?: number;
  },
): { reminderCount: number; times: Date[] } {
  const awakeMinutes = computeAwakeWindowMinutes(wakeTime, sleepTime);
  const awakeHours = awakeMinutes / 60;
  const fallbackReminderCount = Math.max(1, Math.floor(awakeHours));
  const reminderCount = Math.max(
    1,
    Math.round(options?.reminderCount ?? fallbackReminderCount),
  );
  const intervalMinutes = awakeMinutes / reminderCount;

  // Consistencia: incluye wakeTime exacto como primer recordatorio.
  const windowStart = setTimeOnDate(baseDate, wakeTime);
  const times = Array.from({ length: reminderCount }, (_, index) => {
    const reminderDate = new Date(windowStart);
    reminderDate.setMinutes(
      reminderDate.getMinutes() + Math.round(index * intervalMinutes),
    );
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
