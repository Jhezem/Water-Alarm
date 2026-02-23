import AsyncStorage from '@react-native-async-storage/async-storage';

import { getLocalDateKey } from '@/utils/date';
import type { AppProgress, AppSettings, PersistedAppState } from '@/types/app';

const STORAGE_KEY = '@water-alarm/state/v1';

function getInitialProgress(): AppProgress {
  return {
    dailyIntakeMl: 0,
    intakeEventsCount: 0,
    lastProgressDate: getLocalDateKey(),
  };
}

export function getDefaultPersistedState(): PersistedAppState {
  return {
    settings: null,
    progress: getInitialProgress(),
    scheduledNotificationIds: [],
  };
}

export async function loadPersistedState(): Promise<PersistedAppState> {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY);
  if (!serialized) {
    return getDefaultPersistedState();
  }

  try {
    const parsed = JSON.parse(serialized) as Partial<PersistedAppState>;
    const initialProgress = getInitialProgress();
    const parsedProgress = parsed.progress ?? initialProgress;
    const parsedSettings = parsed.settings
      ? {
          ...parsed.settings,
          weightUnit: parsed.settings.weightUnit ?? 'kg',
        }
      : null;
    return {
      settings: parsedSettings,
      progress: {
        dailyIntakeMl: parsedProgress.dailyIntakeMl ?? initialProgress.dailyIntakeMl,
        intakeEventsCount: parsedProgress.intakeEventsCount ?? initialProgress.intakeEventsCount,
        lastProgressDate: parsedProgress.lastProgressDate ?? initialProgress.lastProgressDate,
      },
      scheduledNotificationIds: parsed.scheduledNotificationIds ?? [],
    };
  } catch {
    return getDefaultPersistedState();
  }
}

export async function savePersistedState(state: PersistedAppState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const state = await loadPersistedState();
  await savePersistedState({ ...state, settings });
}

export async function saveProgress(progress: AppProgress): Promise<void> {
  const state = await loadPersistedState();
  await savePersistedState({ ...state, progress });
}

export async function saveScheduledNotificationIds(ids: string[]): Promise<void> {
  const state = await loadPersistedState();
  await savePersistedState({ ...state, scheduledNotificationIds: ids });
}
