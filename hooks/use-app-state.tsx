import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useLanguage } from "@/hooks/use-language";
import {
  cancelAllWaterReminderNotifications,
  configureNotificationChannel,
  getNextReminderDateByIds,
  scheduleReminderNotifications,
} from "@/services/notifications";
import {
  loadPersistedState,
  savePersistedState,
  saveScheduledNotificationIds,
} from "@/storage/app-storage";
import type {
  AppProgress,
  AppSettings,
  HydrationStats,
  PersistedAppState,
} from "@/types/app";
import { getLocalDateKey } from "@/utils/date";
import {
  calculateDailyWaterLitersFromFrankSuarez,
  computeAwakeWindowMinutes,
  computeFeasibleReminderCountForAwakeWindow,
} from "@/utils/hydration";

interface AppStateContextValue {
  isLoading: boolean;
  settings: AppSettings | null;
  progress: AppProgress;
  stats: HydrationStats | null;
  suggestedIntakeMl: number;
  remainingReminderCount: number;
  nextReminder: Date | null;
  saveSettingsAndApply: (settings: AppSettings) => Promise<void>;
  incrementIntake: (amountMl: number) => Promise<void>;
  resetDailyProgress: () => Promise<void>;
  reprogramReminders: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(
  undefined,
);

function calculateStats(settings: AppSettings | null): HydrationStats | null {
  if (!settings) {
    return null;
  }

  const dailyLiters = calculateDailyWaterLitersFromFrankSuarez(
    settings.weightKg,
    settings.weightUnit,
  );
  const dailyMl = Math.round(dailyLiters * 1000);
  const awakeMinutes = computeAwakeWindowMinutes(
    settings.wakeTime,
    settings.sleepTime,
  );
  const reminderCount = computeFeasibleReminderCountForAwakeWindow(
    dailyMl,
    awakeMinutes,
  );
  const mlPerReminder = Math.round(dailyMl / reminderCount);

  return {
    dailyLiters,
    dailyMl,
    reminderCount,
    mlPerReminder,
  };
}

function normalizeProgressForDate(
  progress: AppProgress,
  todayKey: string,
): AppProgress {
  if (progress.lastProgressDate === todayKey) {
    return progress;
  }

  return {
    dailyIntakeMl: 0,
    intakeEventsCount: 0,
    lastProgressDate: todayKey,
  };
}

function calculateRemainingReminderCount(
  progress: AppProgress,
  stats: HydrationStats | null,
): number {
  if (!stats) {
    return 1;
  }

  return Math.max(1, stats.reminderCount - progress.intakeEventsCount);
}

function calculateSuggestedIntakeMl(
  progress: AppProgress,
  stats: HydrationStats | null,
): number {
  if (!stats) {
    return 0;
  }

  const remainingMl = Math.max(0, stats.dailyMl - progress.dailyIntakeMl);
  if (remainingMl === 0) {
    return 0;
  }

  const remainingReminders = calculateRemainingReminderCount(progress, stats);
  return Math.max(0, Math.round(remainingMl / remainingReminders));
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();
  const [isLoading, setIsLoading] = useState(true);
  const [persistedState, setPersistedState] =
    useState<PersistedAppState | null>(null);
  const [nextReminder, setNextReminder] = useState<Date | null>(null);
  const previousLanguageRef = useRef(language);

  const todayKey = getLocalDateKey();
  const persistedSettings = persistedState?.settings ?? null;
  const settings = persistedSettings
    ? {
        ...persistedSettings,
        weightUnit: persistedSettings.weightUnit ?? "kg",
      }
    : null;
  const progress = normalizeProgressForDate(
    persistedState?.progress ?? {
      dailyIntakeMl: 0,
      intakeEventsCount: 0,
      lastProgressDate: todayKey,
    },
    todayKey,
  );

  const stats = useMemo(() => calculateStats(settings), [settings]);
  const remainingReminderCount = useMemo(
    () => calculateRemainingReminderCount(progress, stats),
    [progress, stats],
  );
  const suggestedIntakeMl = useMemo(
    () => calculateSuggestedIntakeMl(progress, stats),
    [progress, stats],
  );

  const syncNextReminder = useCallback(async (ids: string[]) => {
    const next = await getNextReminderDateByIds(ids);
    setNextReminder(next);
  }, []);

  const upsertState = useCallback(async (nextState: PersistedAppState) => {
    setPersistedState(nextState);
    await savePersistedState(nextState);
  }, []);

  const ensureDailyProgressDate = useCallback(
    async (currentState: PersistedAppState): Promise<PersistedAppState> => {
      const normalized = normalizeProgressForDate(
        currentState.progress,
        getLocalDateKey(),
      );
      if (
        normalized.lastProgressDate === currentState.progress.lastProgressDate
      ) {
        return currentState;
      }

      const updated: PersistedAppState = {
        ...currentState,
        progress: normalized,
      };
      await savePersistedState(updated);
      return updated;
    },
    [],
  );

  useEffect(() => {
    async function bootstrap() {
      await configureNotificationChannel();

      const loaded = await loadPersistedState();
      const withCurrentDate = await ensureDailyProgressDate(loaded);
      setPersistedState(withCurrentDate);

      if (withCurrentDate.settings?.remindersEnabled) {
        const derivedStats = calculateStats(withCurrentDate.settings);
        if (derivedStats) {
          const normalizedProgress = normalizeProgressForDate(
            withCurrentDate.progress,
            getLocalDateKey(),
          );
          const suggestedMl =
            calculateSuggestedIntakeMl(normalizedProgress, derivedStats) ||
            derivedStats.mlPerReminder;

          await cancelAllWaterReminderNotifications();
          const ids = await scheduleReminderNotifications(
            withCurrentDate.settings,
            suggestedMl,
          );
          const refreshedState: PersistedAppState = {
            ...withCurrentDate,
            progress: normalizedProgress,
            scheduledNotificationIds: ids,
          };
          await savePersistedState(refreshedState);
          setPersistedState(refreshedState);
          await syncNextReminder(ids);
        }
      }

      setIsLoading(false);
    }

    bootstrap();
  }, [ensureDailyProgressDate, syncNextReminder]);

  const saveSettingsAndApply = useCallback(
    async (nextSettings: AppSettings) => {
      const baseState = persistedState ?? (await loadPersistedState());
      const nextStats = calculateStats(nextSettings);
      const normalizedProgress = normalizeProgressForDate(
        baseState.progress,
        getLocalDateKey(),
      );

      const withSettings: PersistedAppState = {
        ...baseState,
        settings: nextSettings,
        progress: normalizedProgress,
      };

      await cancelAllWaterReminderNotifications();

      let ids: string[] = [];
      if (nextSettings.remindersEnabled && nextStats) {
        const suggestedMl =
          calculateSuggestedIntakeMl(normalizedProgress, nextStats) ||
          nextStats.mlPerReminder;
        ids = await scheduleReminderNotifications(nextSettings, suggestedMl);
      }

      const updated: PersistedAppState = {
        ...withSettings,
        scheduledNotificationIds: ids,
      };

      await upsertState(updated);
      await syncNextReminder(ids);
    },
    [persistedState, syncNextReminder, upsertState],
  );

  const incrementIntake = useCallback(
    async (amountMl: number) => {
      if (!persistedState || !stats || !settings) {
        return;
      }

      const normalizedProgress = normalizeProgressForDate(
        persistedState.progress,
        getLocalDateKey(),
      );
      const safeAmount =
        Number.isFinite(amountMl) && amountMl > 0
          ? Math.round(amountMl)
          : suggestedIntakeMl;
      if (safeAmount <= 0) {
        return;
      }

      const updatedProgress: AppProgress = {
        dailyIntakeMl: normalizedProgress.dailyIntakeMl + safeAmount,
        intakeEventsCount: normalizedProgress.intakeEventsCount + 1,
        lastProgressDate: normalizedProgress.lastProgressDate,
      };

      let ids = persistedState.scheduledNotificationIds;
      if (settings.remindersEnabled) {
        await cancelAllWaterReminderNotifications();
        const updatedSuggested =
          calculateSuggestedIntakeMl(updatedProgress, stats) ||
          stats.mlPerReminder;
        ids = await scheduleReminderNotifications(settings, updatedSuggested);
      }

      const updatedState: PersistedAppState = {
        ...persistedState,
        progress: updatedProgress,
        scheduledNotificationIds: ids,
      };

      await upsertState(updatedState);
      await saveScheduledNotificationIds(ids);
      await syncNextReminder(ids);
    },
    [
      persistedState,
      settings,
      stats,
      suggestedIntakeMl,
      syncNextReminder,
      upsertState,
    ],
  );

  const resetDailyProgress = useCallback(async () => {
    if (!persistedState) {
      return;
    }

    const updatedState: PersistedAppState = {
      ...persistedState,
      progress: {
        dailyIntakeMl: 0,
        intakeEventsCount: 0,
        lastProgressDate: getLocalDateKey(),
      },
    };

    await upsertState(updatedState);
  }, [persistedState, upsertState]);

  const reprogramReminders = useCallback(async () => {
    if (!persistedState || !persistedState.settings || !stats) {
      return;
    }

    await cancelAllWaterReminderNotifications();

    const ids = persistedState.settings.remindersEnabled
      ? await scheduleReminderNotifications(
          persistedState.settings,
          calculateSuggestedIntakeMl(persistedState.progress, stats) ||
            stats.mlPerReminder,
        )
      : [];

    await saveScheduledNotificationIds(ids);
    const nextState: PersistedAppState = {
      ...persistedState,
      scheduledNotificationIds: ids,
    };
    setPersistedState(nextState);
    await syncNextReminder(ids);
  }, [persistedState, stats, syncNextReminder]);

  useEffect(() => {
    if (previousLanguageRef.current === language) {
      return;
    }
    previousLanguageRef.current = language;

    async function refreshReminderLanguage() {
      if (!persistedState || !persistedState.settings || !stats) {
        return;
      }

      await cancelAllWaterReminderNotifications();

      const ids = persistedState.settings.remindersEnabled
        ? await scheduleReminderNotifications(
            persistedState.settings,
            calculateSuggestedIntakeMl(persistedState.progress, stats) ||
              stats.mlPerReminder,
          )
        : [];

      await saveScheduledNotificationIds(ids);
      const nextState: PersistedAppState = {
        ...persistedState,
        scheduledNotificationIds: ids,
      };
      setPersistedState(nextState);
      await syncNextReminder(ids);
    }

    void refreshReminderLanguage();
  }, [language, persistedState, stats, syncNextReminder]);

  const value: AppStateContextValue = {
    isLoading,
    settings,
    progress,
    stats,
    suggestedIntakeMl,
    remainingReminderCount,
    nextReminder,
    saveSettingsAndApply,
    incrementIntake,
    resetDailyProgress,
    reprogramReminders,
  };

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return context;
}
