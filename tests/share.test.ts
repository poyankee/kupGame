import { describe, expect, it } from 'vitest';
import { decodeStructure, encodeStructure } from '../src/core/share';
import { createRng } from '../src/core/rng';

describe('paylaşım', () => {
  it('kodla → çöz döngüsü aynı yapıyı verir', () => {
    for (let seed = 0; seed < 50; seed++) {
      const r = createRng(seed);
      const w = r.int(4, 10), d = r.int(4, 10);
      const seen = new Set<string>();
      const voxels = [];
      for (let i = 0; i < r.int(0, 120); i++) {
        const v = { x: r.int(0, w - 1), y: r.int(0, 7), z: r.int(0, d - 1), color: r.int(0, 7) };
        const k = `${v.x},${v.y},${v.z}`;
        if (!seen.has(k)) { seen.add(k); voxels.push(v); }
      }
      const s = { w, d, voxels };
      expect(decodeStructure(encodeStructure(s))).toEqual(s);
    }
  });
  it('bozuk kod null döner', () => {
    expect(decodeStructure('bozuk-kod')).toBeNull();
    expect(decodeStructure('')).toBeNull();
  });
});
