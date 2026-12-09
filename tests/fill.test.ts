import { describe, expect, it } from 'vitest';
import { fillSlots, nextCount } from '../src/modules/m4-fill/fill';

describe('kutu doldurma', () => {
  it('4×3×2 kutuya 24 birim küp, sıra 4, kat 12', () => {
    const r = fillSlots({ a: 4, b: 3, c: 2 }, 'unit');
    expect(r.slots.length).toBe(24);
    expect(r.perRow).toBe(4);
    expect(r.perLayer).toBe(12);
    expect(r.full).toBe(true);
  });
  it('3×3×3 kutuya 2×2×2: 1 tane, tam dolmaz', () => {
    const r = fillSlots({ a: 3, b: 3, c: 3 }, 'big');
    expect(r.slots.length).toBe(1);
    expect(r.full).toBe(false);
  });
  it('tuğla döndürülerek sığar', () => {
    const r = fillSlots({ a: 3, b: 2, c: 2 }, 'brick');
    expect(r.slots.length).toBe(6);
    expect(r.full).toBe(true);
  });
  it('adımlar', () => {
    expect(nextCount(0, 24, 4, 12, 'row')).toBe(4);
    expect(nextCount(5, 24, 4, 12, 'row')).toBe(8);
    expect(nextCount(5, 24, 4, 12, 'layer')).toBe(12);
    expect(nextCount(23, 24, 4, 12, 'one')).toBe(24);
  });
});
