/**
 * Rastgele yapı üreteçleri (seed'li). Oyunlar ve testler aynı seed ile aynı yapıyı üretir.
 */
import type { Rng } from './rng';
import { fromHeightMap, heightMap, key, voxelMap, type Structure, type Voxel } from './voxel';

export type Level = 'easy' | 'medium' | 'hard';

export const LEVEL_SPEC: Record<Level, { size: number; min: number; max: number; maxH: number }> = {
  easy: { size: 3, min: 4, max: 6, maxH: 2 },
  medium: { size: 4, min: 6, max: 10, maxH: 3 },
  hard: { size: 4, min: 9, max: 14, maxH: 4 },
};

/** Yerçekimli, bağlantılı (tabandan komşu) bir yapı. Renkler paletten karışık. */
export function randomStructure(rng: Rng, opts: { w: number; d: number; count: number; maxH: number; colors?: number[] }): Structure {
  const { w, d, maxH } = opts;
  const count = Math.min(opts.count, w * d * maxH);
  const colors = opts.colors ?? [0, 1, 2, 3, 4, 5, 6];
  const h = Array.from({ length: w }, () => new Array<number>(d).fill(0));
  const x0 = Math.floor(w / 2), z0 = Math.floor(d / 2);
  h[x0][z0] = 1;
  let n = 1;
  let guard = 0;
  while (n < count && guard++ < 5000) {
    // Dolu bir sütun seç; ya üstüne koy ya da komşusuna yayıl
    const filled: [number, number][] = [];
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) if (h[x][z] > 0) filled.push([x, z]);
    const [x, z] = rng.pick(filled);
    if (rng.next() < 0.4 && h[x][z] < maxH) {
      h[x][z]++;
      n++;
      continue;
    }
    const nb = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      .map(([dx, dz]) => [x + dx, z + dz] as [number, number])
      .filter(([a, b]) => a >= 0 && a < w && b >= 0 && b < d && h[a][b] === 0);
    if (!nb.length) continue;
    const [a, b] = rng.pick(nb);
    h[a][b] = 1;
    n++;
  }
  const s = fromHeightMap(h);
  return { ...s, voxels: s.voxels.map((v) => ({ ...v, color: rng.pick(colors) })) };
}

export function levelStructure(rng: Rng, level: Level): Structure {
  const sp = LEVEL_SPEC[level];
  return randomStructure(rng, { w: sp.size, d: sp.size, count: rng.int(sp.min, sp.max), maxH: sp.maxH });
}

/** Sağ–sol ayna görüntüsü (x → w−1−x). */
export function mirrorX(s: Structure): Structure {
  return { ...s, voxels: s.voxels.map((v) => ({ ...v, x: s.w - 1 - v.x })) };
}

/** Bir küpü başka bir sütunun üstüne taşır (çeldirici). Değişmezse null. */
export function moveOneCube(rng: Rng, s: Structure): Structure | null {
  const h = heightMap(s);
  const tops: [number, number][] = [];
  for (let x = 0; x < s.w; x++) for (let z = 0; z < s.d; z++) if (h[x][z] > 0) tops.push([x, z]);
  for (let tries = 0; tries < 30; tries++) {
    const [fx, fz] = rng.pick(tops);
    const tx = rng.int(0, s.w - 1), tz = rng.int(0, s.d - 1);
    if ((tx === fx && tz === fz) || h[tx][tz] >= 4) continue;
    const g = h.map((c) => [...c]);
    g[fx][fz]--;
    g[tx][tz]++;
    return fromHeightMap(g, 0);
  }
  return null;
}

/** Yükseklik haritası aynı mı (renk önemsiz)? */
export function sameShape(a: Structure, b: Structure): boolean {
  if (a.w !== b.w || a.d !== b.d || a.voxels.length !== b.voxels.length) return false;
  const m = voxelMap(a);
  return b.voxels.every((v) => m.has(key(v.x, v.y, v.z)));
}

/** Yapıyı tek renge boyar. */
export function recolor(s: Structure, color: number): Structure {
  return { ...s, voxels: s.voxels.map((v: Voxel) => ({ ...v, color })) };
}
