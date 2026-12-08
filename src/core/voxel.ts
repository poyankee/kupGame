/**
 * Yapı modeli (§5.1, §5.2).
 *
 * Eksenler: x sağa, y yukarı, z öne (izleyiciye doğru). Yapının önü = +z.
 * Bir küp (x, y, z), [x, x+1] × [y, y+1] × [z, z+1] bölgesini kaplar.
 * Izgara: 0 ≤ x < w, 0 ≤ z < d, 0 ≤ y < H_MAX.
 */

export const H_MAX = 8;
export const GRID_MIN = 4;
export const GRID_MAX = 10;
export const GRID_DEFAULT = 6;

export interface Voxel {
  x: number;
  y: number;
  z: number;
  color: number;
}

export interface Structure {
  w: number;
  d: number;
  voxels: Voxel[];
}

export interface Cell3 {
  x: number;
  y: number;
  z: number;
}

/** Bir değişikliğin animasyon için özeti. */
export interface Change {
  added: Voxel[];
  removed: Voxel[];
  moved: { from: Voxel; to: Voxel }[];
}

export const emptyChange = (): Change => ({ added: [], removed: [], moved: [] });

export const key = (x: number, y: number, z: number): string => `${x},${y},${z}`;

export function emptyStructure(w = GRID_DEFAULT, d = GRID_DEFAULT): Structure {
  return { w, d, voxels: [] };
}

export function inBounds(s: Structure, c: Cell3): boolean {
  return c.x >= 0 && c.x < s.w && c.z >= 0 && c.z < s.d && c.y >= 0 && c.y < H_MAX;
}

export function voxelMap(s: Structure): Map<string, Voxel> {
  const m = new Map<string, Voxel>();
  for (const v of s.voxels) m.set(key(v.x, v.y, v.z), v);
  return m;
}

export function getVoxel(s: Structure, c: Cell3): Voxel | undefined {
  return s.voxels.find((v) => v.x === c.x && v.y === c.y && v.z === c.z);
}

/** Bir sütundaki küp sayısı değil, en üst dolu hücrenin bir üstü (yerçekimi açıkken ikisi aynıdır). */
export function columnTop(s: Structure, x: number, z: number): number {
  let top = 0;
  for (const v of s.voxels) if (v.x === x && v.z === z && v.y + 1 > top) top = v.y + 1;
  return top;
}

/** Yükseklik haritası h[x][z] = sütundaki küp sayısı. */
export function heightMap(s: Structure): number[][] {
  const h: number[][] = Array.from({ length: s.w }, () => new Array<number>(s.d).fill(0));
  for (const v of s.voxels) h[v.x][v.z] += 1;
  return h;
}

/** Yükseklik haritasından (yerçekimli) yapı üretir. h[x][z]. */
export function fromHeightMap(h: number[][], color = 0): Structure {
  const w = h.length;
  const d = w ? h[0].length : 0;
  const voxels: Voxel[] = [];
  for (let x = 0; x < w; x++)
    for (let z = 0; z < d; z++) for (let y = 0; y < h[x][z]; y++) voxels.push({ x, y, z, color });
  return { w, d, voxels };
}

export function maxHeight(s: Structure): number {
  let m = 0;
  for (const v of s.voxels) if (v.y + 1 > m) m = v.y + 1;
  return m;
}

/** Yerçekimi kuralına uyuyor mu? (her küp zeminde ya da başka bir küpün üstünde) */
export function isGrounded(s: Structure): boolean {
  const m = voxelMap(s);
  return s.voxels.every((v) => v.y === 0 || m.has(key(v.x, v.y - 1, v.z)));
}

/**
 * Yeni küp nereye konur?
 * - Yerçekimi açık: hedef sütunun en üstüne (havada duramaz).
 * - Yerçekimi kapalı: verilen hücreye.
 * Konamıyorsa null.
 */
export function resolveAddTarget(s: Structure, target: Cell3, gravity: boolean): Cell3 | null {
  if (target.x < 0 || target.x >= s.w || target.z < 0 || target.z >= s.d) return null;
  const c = gravity ? { x: target.x, y: columnTop(s, target.x, target.z), z: target.z } : target;
  if (!inBounds(s, c)) return null;
  if (getVoxel(s, c)) return null;
  return c;
}

export function addVoxel(
  s: Structure,
  target: Cell3,
  color: number,
  gravity: boolean,
): { structure: Structure; change: Change } | null {
  const c = resolveAddTarget(s, target, gravity);
  if (!c) return null;
  const v: Voxel = { ...c, color };
  return { structure: { ...s, voxels: [...s.voxels, v] }, change: { ...emptyChange(), added: [v] } };
}

/** Küpü siler; yerçekimi açıksa üstündekiler bir kat düşer. */
export function removeVoxel(
  s: Structure,
  c: Cell3,
  gravity: boolean,
): { structure: Structure; change: Change } | null {
  const target = getVoxel(s, c);
  if (!target) return null;
  const change = emptyChange();
  change.removed.push(target);
  const voxels: Voxel[] = [];
  for (const v of s.voxels) {
    if (v === target) continue;
    if (gravity && v.x === c.x && v.z === c.z && v.y > c.y) {
      const to = { ...v, y: v.y - 1 };
      change.moved.push({ from: v, to });
      voxels.push(to);
    } else voxels.push(v);
  }
  return { structure: { ...s, voxels }, change };
}

export function paintVoxel(
  s: Structure,
  c: Cell3,
  color: number,
): { structure: Structure; change: Change } | null {
  const target = getVoxel(s, c);
  if (!target || target.color === color) return null;
  const nv = { ...target, color };
  return {
    structure: { ...s, voxels: s.voxels.map((v) => (v === target ? nv : v)) },
    change: { ...emptyChange(), added: [] },
  };
}

/** Havadaki küpleri aşağı indirir (yerçekimi açılınca). */
export function settle(s: Structure): { structure: Structure; change: Change } {
  const change = emptyChange();
  const cols = new Map<string, Voxel[]>();
  for (const v of s.voxels) {
    const k = `${v.x},${v.z}`;
    if (!cols.has(k)) cols.set(k, []);
    cols.get(k)!.push(v);
  }
  const voxels: Voxel[] = [];
  for (const col of cols.values()) {
    col.sort((a, b) => a.y - b.y);
    col.forEach((v, i) => {
      if (v.y !== i) {
        const to = { ...v, y: i };
        change.moved.push({ from: v, to });
        voxels.push(to);
      } else voxels.push(v);
    });
  }
  return { structure: { ...s, voxels }, change };
}

/**
 * Yapıyı y ekseni etrafında 90° döndürür (sağ el kuralı, yukarıdan bakınca saat yönünün tersi).
 * dir = +1: (x, z) → (z, w−1−x). Bu dönüşte eski SOL yüz öne gelir:
 *   önden(döndür(s, +1)) = soldan(s), sağdan(döndür(s, +1)) = önden(s).
 * dir = −1 bunun tersidir. Izgara boyutları yer değiştirir (w ↔ d).
 */
export function rotateY(s: Structure, dir: 1 | -1): Structure {
  const { w, d } = s;
  const voxels = s.voxels.map((v) =>
    dir === 1 ? { ...v, x: v.z, z: w - 1 - v.x } : { ...v, x: d - 1 - v.z, z: v.x },
  );
  return { w: d, d: w, voxels };
}

/** Izgarayı yeniden boyutlandırır; dışarıda kalan küpler atılır. */
export function resize(s: Structure, w: number, d: number): Structure {
  return { w, d, voxels: s.voxels.filter((v) => v.x < w && v.z < d) };
}

/** İki yapı aynı mı (sıradan bağımsız, renk dahil ya da hariç)? */
export function sameStructure(a: Structure, b: Structure, withColor = true): boolean {
  if (a.voxels.length !== b.voxels.length) return false;
  const m = voxelMap(a);
  return b.voxels.every((v) => {
    const o = m.get(key(v.x, v.y, v.z));
    return !!o && (!withColor || o.color === v.color);
  });
}

/** Yapıyı ızgaranın ortasına taşır (örnek yapılar için). */
export function centerIn(s: Structure, w: number, d: number): Structure {
  if (s.voxels.length === 0) return { w, d, voxels: [] };
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const v of s.voxels) {
    minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
    minZ = Math.min(minZ, v.z); maxZ = Math.max(maxZ, v.z);
  }
  const bw = maxX - minX + 1, bd = maxZ - minZ + 1;
  if (bw > w || bd > d) return { w: Math.max(w, bw), d: Math.max(d, bd), voxels: s.voxels.map((v) => ({ ...v, x: v.x - minX, z: v.z - minZ })) };
  const ox = Math.floor((w - bw) / 2) - minX;
  const oz = Math.floor((d - bd) / 2) - minZ;
  return { w, d, voxels: s.voxels.map((v) => ({ ...v, x: v.x + ox, z: v.z + oz })) };
}
