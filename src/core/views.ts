/**
 * 6 ortografik görünüm (§5.3).
 *
 * | Görünüm | Kamera          | Sütun (soldan sağa) | Satır (aşağıdan yukarı)          |
 * |---------|-----------------|---------------------|----------------------------------|
 * | front   | +z'den −z'ye    | x artar             | y                                |
 * | back    | −z'den +z'ye    | x azalır            | y                                |
 * | right   | +x'ten −x'e     | z azalır            | y                                |
 * | left    | −x'ten +x'e     | z artar             | y                                |
 * | top     | +y'den aşağı    | x artar             | z azalır (yapının önü altta)     |
 * | bottom  | −y'den yukarı   | x azalır            | z azalır (yapının önü yine altta)|
 *
 * Hücreler `cells[t][c]` olarak saklanır: t = 0 çizimin EN ÜST satırıdır.
 */
import { H_MAX, type Structure, type Voxel } from './voxel';

export type ViewDir = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom';
export const VIEW_DIRS: ViewDir[] = ['front', 'back', 'right', 'left', 'top', 'bottom'];

export interface ViewCell {
  /** Bu bakış doğrultusunda en az bir küp var mı? */
  filled: boolean;
  /** Bakana en yakın küpün rengi (renkli görünüm). */
  color: number | null;
  /** Bu doğrultudaki küp sayısı (sayılı üstten görünüm). */
  count: number;
}

export interface ViewGrid {
  dir: ViewDir;
  cols: number;
  rows: number;
  cells: ViewCell[][];
}

export function viewSize(s: Structure, dir: ViewDir, height = H_MAX): { cols: number; rows: number } {
  switch (dir) {
    case 'front':
    case 'back':
      return { cols: s.w, rows: height };
    case 'right':
    case 'left':
      return { cols: s.d, rows: height };
    case 'top':
    case 'bottom':
      return { cols: s.w, rows: s.d };
  }
}

/**
 * Görünüm hücresi (c = soldan sütun, r = aşağıdan satır) için bakış doğrultusundaki hücreleri,
 * bakana en yakından en uzağa sırayla verir.
 */
function lineOfSight(s: Structure, dir: ViewDir, c: number, r: number, height: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const { w, d } = s;
  switch (dir) {
    case 'front':
      for (let z = d - 1; z >= 0; z--) out.push([c, r, z]);
      break;
    case 'back':
      for (let z = 0; z < d; z++) out.push([w - 1 - c, r, z]);
      break;
    case 'right':
      for (let x = w - 1; x >= 0; x--) out.push([x, r, d - 1 - c]);
      break;
    case 'left':
      for (let x = 0; x < w; x++) out.push([x, r, c]);
      break;
    case 'top':
      for (let y = height - 1; y >= 0; y--) out.push([c, y, d - 1 - r]);
      break;
    case 'bottom':
      for (let y = 0; y < height; y++) out.push([w - 1 - c, y, d - 1 - r]);
      break;
  }
  return out;
}

export function computeView(s: Structure, dir: ViewDir, height = H_MAX): ViewGrid {
  const occ = new Map<string, Voxel>();
  let h = height;
  for (const v of s.voxels) {
    occ.set(`${v.x},${v.y},${v.z}`, v);
    if (v.y + 1 > h) h = v.y + 1;
  }
  const { cols, rows } = viewSize(s, dir, height);
  const cells: ViewCell[][] = [];
  for (let t = 0; t < rows; t++) {
    const row: ViewCell[] = [];
    const r = rows - 1 - t;
    for (let c = 0; c < cols; c++) {
      let color: number | null = null;
      let count = 0;
      for (const [x, y, z] of lineOfSight(s, dir, c, r, h)) {
        const v = occ.get(`${x},${y},${z}`);
        if (v) {
          if (color === null) color = v.color;
          count++;
        }
      }
      row.push({ filled: count > 0, color, count });
    }
    cells.push(row);
  }
  return { dir, cols, rows, cells };
}

/** Yalnızca alt `rows` satırı bırakır (yan görünümleri ekrana sığdırmak için). */
export function bottomRows(v: ViewGrid, rows: number): ViewGrid {
  if (v.dir === 'top' || v.dir === 'bottom' || rows >= v.rows) return v;
  return { ...v, rows, cells: v.cells.slice(v.rows - rows) };
}

/** Test ve hata ayıklama için: '#' dolu, '.' boş; ilk satır çizimin en üstü. */
export function viewToStrings(v: ViewGrid, mode: 'silhouette' | 'count' = 'silhouette'): string[] {
  return v.cells.map((row) =>
    row.map((c) => (mode === 'count' ? (c.count ? String(c.count) : '.') : c.filled ? '#' : '.')).join(''),
  );
}

/** Boş üst satırları atarak (yan görünümlerde) karşılaştırılabilir hâle getirir. */
export function trimTopEmptyRows(lines: string[]): string[] {
  let i = 0;
  while (i < lines.length - 1 && /^\.*$/.test(lines[i])) i++;
  return lines.slice(i);
}

/** Silüet olarak iki görünüm aynı mı? */
export function sameSilhouette(a: ViewGrid, b: ViewGrid): boolean {
  if (a.cols !== b.cols || a.rows !== b.rows) return false;
  for (let t = 0; t < a.rows; t++) for (let c = 0; c < a.cols; c++) if (a.cells[t][c].filled !== b.cells[t][c].filled) return false;
  return true;
}

/** Bir görünümün sağ–sol ayna görüntüsü. */
export function mirrorView(v: ViewGrid): ViewGrid {
  return { ...v, cells: v.cells.map((row) => [...row].reverse()) };
}
