import { describe, expect, it } from 'vitest';
import { makeTest, KAZ, type Question } from '../src/quiz/generators';
import { computeView } from '../src/core/views';
import { viewKey } from '../src/modules/m2-detective/gen';
import { isCubeNet, type Cell } from '../src/core/net';
import { matchesViews } from '../src/core/viewBounds';
import type { Level } from '../src/core/generate';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];
const optKey = (o: Extract<Question, { kind: 'choice' }>['options'][number]) =>
  o.kind === 'view' ? viewKey(o.view) : o.kind === 'net' ? o.faces.map((f) => `${f.u},${f.v}`).sort().join('|') : o.text;

describe('Kendini Dene üreteçleri', () => {
  it('aynı seed → aynı test', () => {
    const cfg = { kaz: KAZ, level: 'medium' as Level, count: 20, seed: 'sinif-7a' };
    expect(JSON.stringify(makeTest(cfg))).toBe(JSON.stringify(makeTest(cfg)));
    expect(JSON.stringify(makeTest({ ...cfg, seed: 'sinif-7b' }))).not.toBe(JSON.stringify(makeTest(cfg)));
  });

  it('1000 seed: her sorunun tek doğru cevabı var, çeldiriciler farklı', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 1000; s++) {
      const qs = makeTest({ kaz: KAZ, level: LEVELS[s % 3], count: 5, seed: String(s) });
      expect(qs.length).toBe(5);
      for (const q of qs) {
        seen.add(q.type);
        if (q.kind === 'choice') {
          const keys = q.options.map(optKey);
          expect(new Set(keys).size).toBe(keys.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          if (q.type === 'T1' && q.visual.kind === 'structure') {
            const k = viewKey(computeView(q.visual.s, q.visual.dir!, q.visual.rows));
            expect(keys.filter((x) => x === k).length).toBe(1);
            expect(keys[q.answer]).toBe(k);
          }
          if (q.type === 'T5') {
            const valid = q.options.map((o) => o.kind === 'net' && isCubeNet(o.faces.map((f) => [f.u, f.v] as Cell)));
            expect(valid.filter(Boolean).length).toBe(1);
            expect(valid[q.answer]).toBe(true);
          }
        } else if (q.kind === 'numeric') {
          expect(Number.isFinite(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThan(0);
        } else if (q.kind === 'build' && q.visual.kind === 'structure') {
          expect(matchesViews(q.visual.s, q.views.front, q.views.right, q.views.top)).toBe(true);
        }
      }
    }
    expect(seen.size).toBe(10);
  });

  it('kazanım filtresi', () => {
    const qs = makeTest({ kaz: ['5'], level: 'easy', count: 20, seed: 'x' });
    expect(qs.every((q) => q.kaz === '5')).toBe(true);
  });
});
