import { describe, expect, it } from 'vitest';
import { levelFromXp, levelProgress, titleFor, xpForLevel } from '../src/game/progress';

describe('XP ve seviye', () => {
  it('eşikler', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelProgress(75)).toMatchObject({ level: 2, cur: 25, need: 100 });
  });
  it('unvanlar', () => {
    expect(titleFor(1)).toBe('Çırak');
    expect(titleFor(3)).toBe('Kalfa');
    expect(titleFor(15)).toBe('Efsane');
  });
});
