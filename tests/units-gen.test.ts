import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { compareTask, convertTask, realObjectTask } from '../src/modules/m6-units/gen';
import { compareVolumes, convert } from '../src/core/units';

describe('M6 üreteçleri', () => {
  it('karşılaştırma cevabı tutarlı', () => {
    for (let s = 0; s < 500; s++) {
      const t = compareTask(createRng(s));
      expect(compareVolumes(t.a.value, t.a.unit, t.b.value, t.b.unit)).toBe(t.answer);
      expect(t.a.unit).not.toBe(t.b.unit);
    }
  });
  it('dönüştürme cevabı en çok 3 ondalık', () => {
    for (let s = 0; s < 500; s++) {
      const t = convertTask(createRng(s), (['easy', 'medium', 'hard'] as const)[s % 3]);
      expect(convert(t.from.value, t.from.unit, t.to)).toBe(t.answer);
      expect(Math.round(t.answer * 1000) / 1000).toBe(t.answer);
    }
  });
  it('gerçek nesne seçenekleri farklı, tek doğru', () => {
    for (let s = 0; s < 200; s++) {
      const t = realObjectTask(createRng(s));
      const keys = t.options.map((q) => q.value + q.unit);
      expect(new Set(keys).size).toBe(4);
      const right = t.options.filter((q) => compareVolumes(q.value, q.unit, t.obj.value, t.obj.unit) === '=');
      expect(right.length).toBe(1);
    }
  });
});
