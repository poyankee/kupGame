import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { buildTask, drawTask, viewChoice, viewKey, whichTask } from '../src/modules/m2-detective/gen';
import { matchesViews } from '../src/core/viewBounds';
import { isGrounded } from '../src/core/voxel';
import type { Level } from '../src/core/generate';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

describe('Görünüm Dedektifi üreteçleri', () => {
  it('Hangi Yapı?: tam bir aday görünümlere uyar', () => {
    for (let seed = 0; seed < 150; seed++) {
      const t = whichTask(createRng(seed), LEVELS[seed % 3]);
      const fits = t.candidates.filter((c) => matchesViews(c, viewsFront(t), viewsRight(t), viewsTop(t)));
      expect(fits.length).toBe(1);
      expect(t.kinds[t.answer]).toBe('correct');
      t.candidates.forEach((c) => expect(isGrounded(c)).toBe(true));
    }
  });
  it('görünüm seçenekleri farklı ve tek doğru', () => {
    for (let seed = 0; seed < 300; seed++) {
      const rng = createRng(seed);
      const d = drawTask(rng, LEVELS[seed % 3]);
      const c = viewChoice(rng, d.structure, d.dir, d.rows);
      if (!c) continue;
      const keys = c.options.map(viewKey);
      expect(new Set(keys).size).toBe(4);
      expect(keys.filter((k) => k === viewKey(d.target)).length).toBe(1);
      expect(keys[c.answer]).toBe(viewKey(d.target));
    }
  });
  it('Yapıyı Kur: hedef kendi görünümlerine uyar', () => {
    for (let seed = 0; seed < 50; seed++) {
      const b = buildTask(createRng(seed), LEVELS[seed % 3]);
      expect(matchesViews(b.target, b.views.front, b.views.right, b.views.top)).toBe(true);
    }
  });
});

// yardımcılar: hedefin görünümleri
import { viewsOf } from '../src/core/viewBounds';
const viewsFront = (t: ReturnType<typeof whichTask>) => viewsOf(t.target, t.rows).front;
const viewsRight = (t: ReturnType<typeof whichTask>) => viewsOf(t.target, t.rows).right;
const viewsTop = (t: ReturnType<typeof whichTask>) => viewsOf(t.target, t.rows).top;
