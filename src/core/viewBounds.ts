/**
 * Görünümlerden en az / en çok küp (§5.4). Yerçekimi açık: yapı bir yükseklik haritasıdır h(x, z).
 *
 *   Önden   F(x) = max_z h(x, z)
 *   Sağdan  R(z) = max_x h(x, z)
 *   Üstten  T    = {(x, z) : h > 0}
 *
 * En çok: h_max(x, z) = min(F(x), R(z)) her (x, z) ∈ T için.
 * Tutarlılık: h_max'ın görünümleri verilenlerle aynı değilse hiçbir yapı bu görünümleri sağlamaz.
 * En az: |T| + Σ_v (v − 1) · (|X_v| + |Z_v| − M_v); M_v, X_v ile Z_v arasında (x, z) ∈ T kenarlarıyla
 * kurulan iki parçalı grafikteki en büyük eşleşme.
 */
import { heightMap, type Structure } from './voxel';
import { computeView, type ViewGrid } from './views';

export interface Projections {
  w: number;
  d: number;
  /** F[x]: önden görünümde x sütununun yüksekliği. */
  F: number[];
  /** R[z]: sağdan görünümde z'nin (yapı koordinatı) yüksekliği. */
  R: number[];
  /** T[x][z]: üstten görünümde dolu mu? */
  T: boolean[][];
}

export function projectionsOfHeights(h: number[][]): Projections {
  const w = h.length, d = h[0]?.length ?? 0;
  const F = h.map((col) => Math.max(0, ...col));
  const R = Array.from({ length: d }, (_, z) => Math.max(0, ...h.map((col) => col[z])));
  const T = h.map((col) => col.map((v) => v > 0));
  return { w, d, F, R, T };
}

export function projectionsOf(s: Structure): Projections {
  return projectionsOfHeights(heightMap(s));
}

/** 2B görünüm ızgaralarından (önden, sağdan, üstten) izdüşümleri çıkarır. */
export function projectionsFromViews(front: ViewGrid, right: ViewGrid, top: ViewGrid): Projections {
  const w = front.cols, d = right.cols;
  const colH = (v: ViewGrid, c: number) => {
    let n = 0;
    for (let t = v.rows - 1; t >= 0 && v.cells[t][c].filled; t--) n++;
    return n;
  };
  const F = Array.from({ length: w }, (_, x) => colH(front, x));
  // Sağdan görünümde sütun c ↔ z = d − 1 − c
  const R = Array.from({ length: d }, (_, z) => colH(right, d - 1 - z));
  // Üstten görünümde cells[t][c] ↔ x = c, z = t
  const T = Array.from({ length: w }, (_, x) => Array.from({ length: d }, (_, z) => top.cells[z][x].filled));
  return { w, d, F, R, T };
}

export function sameProjections(a: Projections, b: Projections): boolean {
  if (a.w !== b.w || a.d !== b.d) return false;
  for (let x = 0; x < a.w; x++) if (a.F[x] !== b.F[x]) return false;
  for (let z = 0; z < a.d; z++) if (a.R[z] !== b.R[z]) return false;
  for (let x = 0; x < a.w; x++) for (let z = 0; z < a.d; z++) if (a.T[x][z] !== b.T[x][z]) return false;
  return true;
}

/** En çok küplü yükseklik haritası (tutarsızsa null). */
export function maxHeights(p: Projections): number[][] | null {
  const h = Array.from({ length: p.w }, (_, x) => Array.from({ length: p.d }, (_, z) => (p.T[x][z] ? Math.min(p.F[x], p.R[z]) : 0)));
  return sameProjections(projectionsOfHeights(h), p) ? h : null;
}

export function maxCubes(p: Projections): number | null {
  const h = maxHeights(p);
  return h ? h.reduce((s, col) => s + col.reduce((a, b) => a + b, 0), 0) : null;
}

/** İki parçalı grafikte en büyük eşleşme (Kuhn). */
function maxMatching(left: number[], right: number[], edge: (l: number, r: number) => boolean): number {
  const matchR = new Map<number, number>();
  const tryKuhn = (l: number, seen: Set<number>): boolean => {
    for (const r of right) {
      if (!edge(l, r) || seen.has(r)) continue;
      seen.add(r);
      const m = matchR.get(r);
      if (m === undefined || tryKuhn(m, seen)) {
        matchR.set(r, l);
        return true;
      }
    }
    return false;
  };
  let n = 0;
  for (const l of left) if (tryKuhn(l, new Set())) n++;
  return n;
}

export function minCubes(p: Projections): number | null {
  if (!maxHeights(p)) return null;
  let total = 0;
  for (let x = 0; x < p.w; x++) for (let z = 0; z < p.d; z++) if (p.T[x][z]) total++;
  const values = new Set([...p.F, ...p.R].filter((v) => v > 1));
  for (const v of values) {
    const X = p.F.map((f, x) => (f === v ? x : -1)).filter((x) => x >= 0);
    const Z = p.R.map((r, z) => (r === v ? z : -1)).filter((z) => z >= 0);
    const M = maxMatching(X, Z, (x, z) => p.T[x][z]);
    total += (v - 1) * (X.length + Z.length - M);
  }
  return total;
}

/** Bir yapının önden/sağdan/üstten görünümleri verilenlerle aynı mı? */
export function matchesViews(s: Structure, front: ViewGrid, right: ViewGrid, top: ViewGrid): boolean {
  return sameProjections(projectionsOf(s), projectionsFromViews(front, right, top));
}

export function viewsOf(s: Structure, height: number) {
  return {
    front: computeView(s, 'front', height),
    right: computeView(s, 'right', height),
    top: computeView(s, 'top', height),
  };
}
