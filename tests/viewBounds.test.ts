import { describe, expect, it } from 'vitest';
import { maxCubes, minCubes, projectionsFromViews, projectionsOf, projectionsOfHeights, sameProjections, viewsOf } from '../src/core/viewBounds';
import { fromHeightMap } from '../src/core/voxel';
import { levelStructure, mirrorX, randomStructure } from '../src/core/generate';
import { createRng } from '../src/core/rng';
import { isGrounded } from '../src/core/voxel';

/** Kaba kuvvet: w×d ızgarada 0..H yükseklikli tüm haritalar → izdüşüm imzası başına en az/en çok küp. */
function brute(w: number, d: number, H: number) {
  const table = new Map<string, { min: number; max: number; p: ReturnType<typeof projectionsOfHeights> }>();
  const n = w * d;
  const total = (H + 1) ** n;
  for (let code = 0; code < total; code++) {
    let c = code;
    const h = Array.from({ length: w }, () => new Array<number>(d).fill(0));
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = c % (H + 1);
      c = Math.floor(c / (H + 1));
      h[Math.floor(i / d)][i % d] = v;
      sum += v;
    }
    const p = projectionsOfHeights(h);
    const k = JSON.stringify([p.F, p.R, p.T]);
    const e = table.get(k);
    if (!e) table.set(k, { min: sum, max: sum, p });
    else { e.min = Math.min(e.min, sum); e.max = Math.max(e.max, sum); }
  }
  return table;
}

describe('en az / en çok küp (§5.4) — kaba kuvvetle karşılaştırma', () => {
  for (const [w, d, H] of [[2, 2, 3], [2, 3, 3], [3, 3, 2], [3, 3, 3]] as const) {
    it(`${w}×${d}, h ≤ ${H}: tüm görünüm üçlüleri`, () => {
      const table = brute(w, d, H);
      for (const { min, max, p } of table.values()) {
        expect(maxCubes(p)).toBe(max);
        expect(minCubes(p)).toBe(min);
      }
    }, 30_000);
  }
  it('tutarsız görünümler → null', () => {
    const p = projectionsOfHeights([[1, 0], [0, 0]]);
    p.F = [2, 0];
    expect(maxCubes(p)).toBeNull();
    expect(minCubes(p)).toBeNull();
  });
  it('2B görünüm ızgaralarından izdüşüm = yapıdan izdüşüm', () => {
    const rng = createRng(7);
    for (let i = 0; i < 50; i++) {
      const s = levelStructure(rng, i % 2 ? 'hard' : 'medium');
      const v = viewsOf(s, 8);
      expect(sameProjections(projectionsFromViews(v.front, v.right, v.top), projectionsOf(s))).toBe(true);
    }
  });
});

describe('yapı üreteci', () => {
  it('aynı seed → aynı yapı; yerçekimine uyar; istenen küp sayısı', () => {
    const a = randomStructure(createRng('x'), { w: 4, d: 4, count: 10, maxH: 3 });
    const b = randomStructure(createRng('x'), { w: 4, d: 4, count: 10, maxH: 3 });
    expect(a).toEqual(b);
    expect(isGrounded(a)).toBe(true);
    expect(a.voxels.length).toBe(10);
    expect(Math.max(...a.voxels.map((v) => v.y))).toBeLessThan(3);
  });
  it('ayna görüntüsü önden görünümü aynalar', () => {
    const s = fromHeightMap([[2, 0], [1, 1], [0, 0]]);
    const m = mirrorX(s);
    expect(projectionsOf(m).F).toEqual([...projectionsOf(s).F].reverse());
  });
});
