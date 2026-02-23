import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { AppProgress, AppSettings, HydrationStats, PersistedAppState } from '@/types/app';
import {
  loadPersistedState,
  savePersistedState,
  saveScheduledNotificationIds,
} from '@/storage/app-storage';
import {
  calculateDailyWaterLitersFromFrankSuarez,
  buildReminderSchedule,
} from '@/utils/hydration';
import { getLocalDateKey } from '@/utils/date';
import {
  cancelNotificationsByIds,
  configureNotificationChannel,
  getNextReminderDateByIds,
  scheduleReminderNotifications,
} from '@/services/notifications';

interface AppStateContextValue {
  isLoading: boolean;
  settings: AppSettings | null;
  progress: AppProgress;
  stats: HydrationStats | null;
  nextReminder: Date | null;
  saveSettingsAndApply: (settings: AppSettings) => Promise<void>;
  incrementIntake: () => Promise<void>;
  resetDailyProgress: () => Promise<void>;
  reprogramReminders: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

function calculateStats(settings: AppSettings | null): HydrationStats | null {
  if (!settings) {
    return null;
  }

  const dailyLiters = calculateDailyWaterLitersFromFrankSuarez(settings.weightKg);
  const dailyMl = Math.round(dailyLiters * 1000);
  const { reminderCount } = buildReminderSchedule(settings.wakeTime, settings.sleepTime);
  const mlPerReminder = Math.round(dailyMl / reminderCount);

  return {
    dailyLiters,
    dailyMl,
    reminderCount,
    mlPerReminder,
  };
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [persistedState, setPersistedState] = useState<PersistedAppState | null>(null);
  const [nextReminder, setNextReminder] = useState<Date | null>(null);

  const settings = persistedState?.settings ?? null;
  const progress =
    persistedState?.progress ?? {
      dailyIntakeMl: 0,
      lastProgressDate: getLocalDateKey(),
    };

  const stats = useMemo(() => calculateStats(settings), [settings]);

  const syncNextReminder = useCallback(
    async (ids: string[]) => {
      const next = await getNextReminderDateByIds(ids);
      setNextReminder(next);
    },
    [setNextReminder],
  );

  const upsertState = useCallback(async (nextState: PersistedAppState) => {
    setPersistedState(nextState);
    await savePersistedState(nextState);
  }, []);

  const ensureDailyProgressDate = useCallback(
    async (currentState: PersistedAppState): Promise<PersistedAppState> => {
      const todayKey = getLocalDateKey();
      if (currentState.progress.lastProgressDate === todayKey) {
        return currentState;
      }

      const updated: PersistedAppState = {
        ...currentState,
        progress: {
          dailyIntakeMl: 0,
          lastProgressDate: todayKey,
        },
      };
      await savePersistedState(updated);
      return updated;
    },
    [],
  );

  const scheduleForCurrentSettings = useCallback(
    async (currentState: PersistedAppState): Promise<PersistedAppState> => {
      if (!currentState.settings || !stats) {
        return currentState;
      }

      await cancelNotificationsByIds(currentState.scheduledNotificationIds);

      if (!currentState.settings.remindersEnabled) {
        const noReminderState: PersistedAppState = {
          ...currentState,
          scheduledNotificationIds: [],
        };
        await savePersistedState(noReminderState);
        setNextReminder(null);
        return noReminderState;
      }

      const ids = await scheduleReminderNotifications(currentState.settings, stats.mlPerReminder);
      const updatedState: PersistedAppState = {
        ...currentState,
        scheduledNotificationIds: ids,
      };
      await savePersistedState(updatedState);
      await syncNextReminder(ids);
      return updatedState;
    },
    [stats, syncNextReminder],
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
          await cancelNotificationsByIds(withCurrentDate.scheduledNotificationIds);
          const ids = await scheduleReminderNotifications(
            withCurrentDate.settings,
            derivedStats.mlPerReminder,
          );
          const refreshedState: PersistedAppState = {
            ...withCurrentDate,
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
      const todayKey = getLocalDateKey();

      const withSettings: PersistedAppState = {
        ...baseState,
        settings: nextSettings,
        progress:
          baseState.progress.lastProgressDate === todayKey
            ? baseState.progress
            : { dailyIntakeMl: 0, lastProgressDate: todayKey },
      };

      await cancelNotificationsByIds(baseState.scheduledNotificationIds);

      let ids: string[] = [];
      if (nextSettings.remindersEnabled && nextStats) {
        ids = await scheduleReminderNotifications(nextSettings, nextStats.mlPerReminder);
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

  const incrementIntake = useCallback(async () => {
    if (!persistedState || !stats) {
      return;
    }

    const todayKey = getLocalDateKey();
    const baseline =
      persistedState.progress.lastProgressDate === todayKey
        ? persistedState.progress
        : { dailyIntakeMl: 0, lastProgressDate: todayKey };

    const updatedState: PersistedAppState = {
      ...persistedState,
      progress: {
        dailyIntakeMl: baseline.dailyIntakeMl + stats.mlPerReminder,
        lastProgressDate: todayKey,
      },
    };

    await upsertState(updatedState);
  }, [persistedState, stats, upsertState]);

  const resetDailyProgress = useCallback(async () => {
    if (!persistedState) {
      return;
    }

    const updatedState: PersistedAppState = {
      ...persistedState,
      progress: {
        dailyIntakeMl: 0,
        lastProgressDate: getLocalDateKey(),
      },
    };

    await upsertState(updatedState);
  }, [persistedState, upsertState]);

  const reprogramReminders = useCallback(async () => {
    if (!persistedState || !persistedState.settings || !stats) {
      return;
    }

    await cancelNotificationsByIds(persistedState.scheduledNotificationIds);

    const ids = persistedState.settings.remindersEnabled
      ? await scheduleReminderNotifications(persistedState.settings, stats.mlPerReminder)
      : [];

    await saveScheduledNotificationIds(ids);
    const nextState: PersistedAppState = {
      ...persistedState,
      scheduledNotificationIds: ids,
    };
    setPersistedState(nextState);
    await syncNextReminder(ids);
  }, [persistedState, stats, syncNextReminder]);

  const value: AppStateContextValue = {
    isLoading,
    settings,
    progress,
    stats,
    nextReminder,
    saveSettingsAndApply,
    incrementIntake,
    resetDailyProgress,
    reprogramReminders,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
}
