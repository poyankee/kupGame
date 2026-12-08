/**
 * Paylaşım: yapı → URL'ye konabilen kısa metin (lz-string) ve geri.
 * Biçim (v1): { v: 1, w, d, g: [x, y, z, renk, x, y, z, renk, ...] }
 */
import LZString from 'lz-string';
import { GRID_MAX, GRID_MIN, H_MAX, type Structure } from './voxel';

interface Packed {
  v: 1;
  w: number;
  d: number;
  g: number[];
}

export function encodeStructure(s: Structure): string {
  const g: number[] = [];
  for (const v of s.voxels) g.push(v.x, v.y, v.z, v.color);
  const packed: Packed = { v: 1, w: s.w, d: s.d, g };
  return LZString.compressToEncodedURIComponent(JSON.stringify(packed));
}

const isInt = (n: unknown, lo: number, hi: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= lo && n <= hi;

/** Geçersiz ya da bozuk kodda null döner (asla hata fırlatmaz). */
export function decodeStructure(code: string): Structure | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(code);
    if (!json) return null;
    const p = JSON.parse(json) as Packed;
    if (p.v !== 1 || !isInt(p.w, GRID_MIN, GRID_MAX) || !isInt(p.d, GRID_MIN, GRID_MAX) || !Array.isArray(p.g)) return null;
    if (p.g.length % 4 !== 0) return null;
    const seen = new Set<string>();
    const voxels = [];
    for (let i = 0; i < p.g.length; i += 4) {
      const [x, y, z, color] = p.g.slice(i, i + 4);
      if (!isInt(x, 0, p.w - 1) || !isInt(y, 0, H_MAX - 1) || !isInt(z, 0, p.d - 1) || !isInt(color, 0, 7)) return null;
      const k = `${x},${y},${z}`;
      if (seen.has(k)) continue;
      seen.add(k);
      voxels.push({ x, y, z, color });
    }
    return { w: p.w, d: p.d, voxels };
  } catch {
    return null;
  }
}
