import { describe, expect, it } from 'vitest';
import { CUBE_NETS, OPPOSITE, allHexominoes, boxNets, checkRects, isCubeNet, layoutNet, shapeKey, surfaceArea, treeFromCells, type Rect } from '../src/core/net';

describe('küp açınımları', () => {
  it('35 heksominodan tam 11 tanesi küp açınımı', () => {
    const all = allHexominoes();
    expect(all.length).toBe(35);
    expect(all.filter(isCubeNet).length).toBe(11);
  });
  it('listedeki 11 açınım geçerli ve hepsi farklı', () => {
    expect(CUBE_NETS.length).toBe(11);
    expect(CUBE_NETS.every(isCubeNet)).toBe(true);
    expect(new Set(CUBE_NETS.map(shapeKey)).size).toBe(11);
  });
  it('2×2 kare içeren şekil ve 5\'li sıra açınım değil', () => {
    expect(isCubeNet([[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]])).toBe(false);
    expect(isCubeNet([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1]])).toBe(false);
  });
  it('her açınımda 6 farklı yüz ve karşılıklar ayrık', () => {
    for (const cells of CUBE_NETS) {
      const L = layoutNet(treeFromCells(cells)!, { a: 1, b: 1, c: 1 });
      const set = new Set(L.faces.map((f) => f.face));
      expect(set.size).toBe(6);
      for (const f of set) expect(set.has(OPPOSITE[f])).toBe(true);
    }
  });
});

describe('dikdörtgenler prizması', () => {
  it('4×3×2 kutunun en az 6 farklı geçerli açınımı var; alanlar toplamı = yüzey alanı', () => {
    const box = { a: 4, b: 3, c: 2 };
    const nets = boxNets(box);
    expect(nets.length).toBeGreaterThanOrEqual(6);
    for (const n of nets) {
      const L = layoutNet(n.tree, box);
      expect(L.valid).toBe(true);
      expect(L.faces.reduce((s, f) => s + f.w * f.h, 0)).toBe(surfaceArea(box));
    }
    expect(surfaceArea(box)).toBe(52);
  });
  it('serbest yerleşim denetimi: doğru haç açınımı kabul, yanlış boy reddedilir', () => {
    const box = { a: 2, b: 1, c: 1 };
    // taban 2×1, sağında 1×1, solunda 1×1, altında 2×1 (ön), onun altında 2×1 (üst), tabanın üstünde 2×1 (arka)
    const ok: Rect[] = [
      { u: 1, v: 1, w: 2, h: 1 }, { u: 3, v: 1, w: 1, h: 1 }, { u: 0, v: 1, w: 1, h: 1 },
      { u: 1, v: 2, w: 2, h: 1 }, { u: 1, v: 3, w: 2, h: 1 }, { u: 1, v: 0, w: 2, h: 1 },
    ];
    expect(checkRects(ok, box).valid).toBe(true);
    const wrong = ok.map((r, i) => (i === 1 ? { ...r, w: 2 } : r));
    const res = checkRects(wrong, box);
    expect(res.valid).toBe(false);
    expect(res.bad).toContain(1);
  });
});

import { glueTabs as _gt, layoutNet as _ln, treeFromCells as _tc, CUBE_NETS as _cn, checkRects as _cr } from '../src/core/net';
describe('yapıştırma payları', () => {
  it('her küp açınımında 7 pay', () => {
    for (const cells of _cn) {
      const L = _ln(_tc(cells)!, { a: 1, b: 1, c: 1 });
      expect(_gt(L.faces).length).toBe(7);
    }
  });
  it('tasarlanan açınım katlanabilir yüz listesi verir', () => {
    const box = { a: 3, b: 2, c: 1 };
    const L = _ln(_tc(_cn[0])!, box);
    const rects = L.faces.map((f) => ({ u: f.u, v: f.v, w: f.w, h: f.h }));
    const r = _cr(rects, box);
    expect(r.valid).toBe(true);
    expect(r.placed?.filter((f) => f.parent < 0).length).toBe(1);
    expect(_gt(r.placed!).length).toBe(7);
  });
});

import { uniqueBoxNets as _ub } from '../src/core/net';
describe('şekilce farklı açınımlar', () => {
  it('küpte 11, prizmada en az 6', () => {
    expect(_ub({ a: 2, b: 2, c: 2 }).length).toBe(11);
    expect(_ub({ a: 3, b: 2, c: 1 }).length).toBeGreaterThanOrEqual(6);
    for (const L of _ub({ a: 4, b: 3, c: 2 })) expect(L.valid).toBe(true);
  });
});
