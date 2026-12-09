import { describe, expect, it } from 'vitest';
import { dailyStreak, dateKey } from '../src/daily/streak';

describe('Günün Yapısı serisi', () => {
  const today = new Date(2026, 11, 9);
  it('ardışık günler', () => {
    expect(dailyStreak(['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'], today)).toBe(5);
    expect(dailyStreak(['2026-12-07', '2026-12-08'], today)).toBe(2);
    expect(dailyStreak(['2026-12-06', '2026-12-08', '2026-12-09'], today)).toBe(2);
    expect(dailyStreak([], today)).toBe(0);
  });
  it('ay geçişi', () => {
    expect(dailyStreak(['2026-11-30', '2026-12-01'], new Date(2026, 11, 1))).toBe(2);
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
