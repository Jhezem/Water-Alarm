export interface AppSettings {
  weightKg: number;
  wakeTime: string;
  sleepTime: string;
  remindersEnabled: boolean;
}

export interface AppProgress {
  dailyIntakeMl: number;
  intakeEventsCount: number;
  lastProgressDate: string;
}

export interface PersistedAppState {
  settings: AppSettings | null;
  progress: AppProgress;
  scheduledNotificationIds: string[];
}

export interface HydrationStats {
  dailyLiters: number;
  dailyMl: number;
  reminderCount: number;
  mlPerReminder: number;
}
