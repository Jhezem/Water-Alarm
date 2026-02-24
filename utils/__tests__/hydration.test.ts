import {
  FRANK_SUAREZ_MULTIPLIER,
  buildReminderSchedule,
  buildReminderScheduleForDate,
  calculateDailyWaterLitersFromFrankSuarez,
  computeFeasibleReminderCountForAwakeWindow,
  computeReminderCountFromDailyMl,
  computeAwakeWindowMinutes,
} from '@/utils/hydration';

describe('calculateDailyWaterLitersFromFrankSuarez', () => {
  it('calculates liters using kg formula (kg/7 vasos de 250 ml)', () => {
    const weightKg = 70;
    const expected = Math.round(weightKg * FRANK_SUAREZ_MULTIPLIER * 100) / 100;

    expect(calculateDailyWaterLitersFromFrankSuarez(weightKg)).toBe(expected);
  });

  it('matches Frank Suarez example for kilograms', () => {
    expect(calculateDailyWaterLitersFromFrankSuarez(70, 'kg')).toBe(2.5);
  });

  it('matches Frank Suarez example for pounds', () => {
    // 160 lb en kg aproximado
    expect(calculateDailyWaterLitersFromFrankSuarez(72.57, 'lb')).toBe(2.5);
  });

  it('throws for invalid weight', () => {
    expect(() => calculateDailyWaterLitersFromFrankSuarez(0)).toThrow();
  });
});

describe('computeAwakeWindowMinutes', () => {
  it('computes same-day awake window', () => {
    expect(computeAwakeWindowMinutes('07:00', '23:00')).toBe(960);
  });

  it('supports midnight crossing', () => {
    expect(computeAwakeWindowMinutes('22:00', '06:00')).toBe(480);
  });
});

describe('buildReminderSchedule', () => {
  it('returns one reminder per awake hour', () => {
    const result = buildReminderSchedule('07:00', '11:30');

    expect(result.reminderCount).toBe(4);
    expect(result.times).toHaveLength(4);
  });

  it('returns dates that can cross midnight', () => {
    const result = buildReminderSchedule('22:00', '06:00');

    const first = result.times[0];
    const last = result.times[result.times.length - 1];
    expect(result.reminderCount).toBe(8);
    expect(last.getDate() === first.getDate() || last.getDate() === first.getDate() + 1).toBe(true);
  });
});

describe('computeReminderCountFromDailyMl', () => {
  it('computes reminders by 250 ml glasses', () => {
    expect(computeReminderCountFromDailyMl(3150)).toBe(13);
    expect(computeReminderCountFromDailyMl(500)).toBe(2);
  });
});

describe('computeFeasibleReminderCountForAwakeWindow', () => {
  it('caps reminder count by awake hours', () => {
    expect(computeFeasibleReminderCountForAwakeWindow(4000, 15 * 60)).toBe(15);
  });

  it('keeps by-glass count when it is within awake hours', () => {
    expect(computeFeasibleReminderCountForAwakeWindow(3150, 15 * 60)).toBe(13);
  });
});

describe('buildReminderScheduleForDate with custom reminder count', () => {
  it('spreads reminders uniformly across awake window', () => {
    const baseDate = new Date('2026-02-23T00:00:00');
    const result = buildReminderScheduleForDate(baseDate, '07:00', '11:00', { reminderCount: 8 });

    expect(result.reminderCount).toBe(8);
    expect(result.times).toHaveLength(8);
    expect(result.times[0].getHours()).toBe(7);
    expect(result.times[0].getMinutes()).toBe(0);
  });
});
