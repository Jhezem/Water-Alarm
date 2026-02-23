import {
  FRANK_SUAREZ_MULTIPLIER,
  buildReminderSchedule,
  calculateDailyWaterLitersFromFrankSuarez,
  computeAwakeWindowMinutes,
} from '@/utils/hydration';

describe('calculateDailyWaterLitersFromFrankSuarez', () => {
  it('calculates liters using configurable multiplier', () => {
    const weightKg = 70;
    const expected = Math.round(weightKg * FRANK_SUAREZ_MULTIPLIER * 100) / 100;

    expect(calculateDailyWaterLitersFromFrankSuarez(weightKg)).toBe(expected);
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
