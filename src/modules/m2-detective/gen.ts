/**
 * Görünüm Dedektifi üreteçleri (testlerde de kullanılır). Hepsi seed'li ve saf.
 */
import type { Rng } from '../../core/rng';
import { computeView, mirrorView, viewToStrings, type ViewDir, type ViewGrid } from '../../core/views';
import { levelStructure, LEVEL_SPEC, mirrorX, moveOneCube, recolor, sameShape, randomStructure, type Level } from '../../core/generate';
import { rotateY, maxHeight, type Structure } from '../../core/voxel';
import { matchesViews, viewsOf } from '../../core/viewBounds';

export const viewKey = (v: ViewGrid) => viewToStrings(v).join('/');

export const DIRS_BY_LEVEL: Record<Level, ViewDir[]> = {
  easy: ['front', 'top', 'right'],
  medium: ['front', 'right', 'left', 'top'],
  hard: ['front', 'back', 'right', 'left', 'top'],
};

/** Yan görünüm satır sayısı: yapının boyu ipucu vermesin diye seviyenin en büyük yüksekliği + 1. */
export const rowsFor = (level: Level) => LEVEL_SPEC[level].maxH + 1;

/** İlginç yapı: en az iki sütunlu, görünümleri boş olmayan. Sağ–sol simetrik yapılardan kaçınır (ayna tuzağı ölçülebilsin). */
export function puzzleStructure(rng: Rng, level: Level): Structure {
  for (let i = 0; i < 40; i++) {
    const s = levelStructure(rng, level);
    const f = computeView(s, 'right', rowsFor(level));
    if (viewKey(f) !== viewKey(mirrorView(f)) || i > 30) return s;
  }
  return levelStructure(rng, level);
}

export interface DrawTask { structure: Structure; dir: ViewDir; rows: number; target: ViewGrid }

export function drawTask(rng: Rng, level: Level): DrawTask {
  const structure = puzzleStructure(rng, level);
  const dir = rng.pick(DIRS_BY_LEVEL[level]);
  const rows = rowsFor(level);
  return { structure, dir, rows, target: computeView(structure, dir, rows) };
}

export type ViewOptionKind = 'correct' | 'mirror' | 'otherDir' | 'oneCell';
export interface ViewChoice { options: ViewGrid[]; kinds: ViewOptionKind[]; answer: number }

/** Görünümde bir hücre ekler ya da çıkarır (yan görünümde sütunun tepesi; üstten görünümde herhangi bir hücre). */
function oneCellOff(rng: Rng, v: ViewGrid): ViewGrid {
  const cells = v.cells.map((r) => r.map((c) => ({ ...c })));
  const side = v.dir !== 'top' && v.dir !== 'bottom';
  for (let k = 0; k < 20; k++) {
    const c = rng.int(0, v.cols - 1);
    if (side) {
      let top = v.rows; // dolu en üst satır (t)
      for (let t = 0; t < v.rows; t++) if (cells[t][c].filled) { top = t; break; }
      const height = v.rows - top;
      if (height > 1 && rng.next() < 0.5) { cells[top][c].filled = false; return { ...v, cells }; }
      if (top > 0 && height > 0) { cells[top - 1][c].filled = true; return { ...v, cells }; }
      if (height === 0) {
        // boş sütun: yalnızca bir dolu sütunun komşusuysa zeminde bir kare ekle
        const nb = [c - 1, c + 1].some((x) => x >= 0 && x < v.cols && cells[v.rows - 1][x].filled);
        if (nb) { cells[v.rows - 1][c].filled = true; return { ...v, cells }; }
      }
    } else {
      const t = rng.int(0, v.rows - 1);
      cells[t][c].filled = !cells[t][c].filled;
      if (cells.some((r) => r.some((x) => x.filled))) return { ...v, cells };
      cells[t][c].filled = !cells[t][c].filled;
    }
  }
  return v;
}

const OTHER: Record<ViewDir, ViewDir[]> = {
  front: ['right', 'left', 'back'],
  back: ['right', 'left', 'front'],
  right: ['front', 'back'],
  left: ['front', 'back'],
  top: ['front', 'right'],
  bottom: ['front'],
};

/** 4 görünüm seçeneği: doğru, ayna, başka yön, bir hücre farklı (hepsi birbirinden farklı). */
export function viewChoice(rng: Rng, s: Structure, dir: ViewDir, rows: number): ViewChoice | null {
  const correct = computeView(s, dir, rows);
  const opts: ViewGrid[] = [correct];
  const kinds: ViewOptionKind[] = ['correct'];
  const keys = new Set([viewKey(correct)]);
  const tryAdd = (v: ViewGrid, kind: ViewOptionKind) => {
    if (v.cols !== correct.cols || v.rows !== correct.rows) return false;
    const k = viewKey(v);
    if (keys.has(k) || !v.cells.some((r) => r.some((c) => c.filled))) return false;
    keys.add(k);
    opts.push({ ...v, dir });
    kinds.push(kind);
    return true;
  };
  tryAdd(mirrorView(correct), 'mirror');
  for (const o of rng.shuffle(OTHER[dir])) if (opts.length < 3) tryAdd(computeView(s, o, rows), 'otherDir');
  for (let i = 0; i < 30 && opts.length < 4; i++) tryAdd(oneCellOff(rng, correct), 'oneCell');
  for (let i = 0; i < 30 && opts.length < 4; i++) tryAdd(oneCellOff(rng, opts[rng.int(1, opts.length - 1)]), 'oneCell');
  if (opts.length < 4) return null;
  const order = rng.shuffle([0, 1, 2, 3]);
  return { options: order.map((i) => opts[i]), kinds: order.map((i) => kinds[i]), answer: order.indexOf(0) };
}

export type CandidateKind = 'correct' | 'mirror' | 'moved' | 'rotated' | 'other';
export interface WhichTask { target: Structure; rows: number; candidates: Structure[]; kinds: CandidateKind[]; answer: number }

/** Görünümleri verilen yapıyı 4 aday arasından seçme. Çeldiricilerin hiçbiri 3 görünümün hepsine uymaz. */
export function whichTask(rng: Rng, level: Level): WhichTask {
  for (;;) {
    const target = recolor(puzzleStructure(rng, level), 1);
    const rows = Math.max(rowsFor(level), maxHeight(target));
    const v = viewsOf(target, rows);
    const cands: Structure[] = [target];
    const kinds: CandidateKind[] = ['correct'];
    const ok = (s: Structure | null): s is Structure =>
      !!s && !cands.some((c) => sameShape(c, s)) && !matchesViews(s, v.front, v.right, v.top);
    const add = (s: Structure | null, k: CandidateKind) => {
      if (ok(s)) { cands.push(recolor(s, 1)); kinds.push(k); }
    };
    add(mirrorX(target), 'mirror');
    add(rotateY(target, rng.next() < 0.5 ? 1 : -1), 'rotated');
    for (let i = 0; i < 20 && cands.length < 4; i++) add(moveOneCube(rng, target), 'moved');
    const sp = LEVEL_SPEC[level];
    for (let i = 0; i < 20 && cands.length < 4; i++)
      add(randomStructure(rng, { w: sp.size, d: sp.size, count: target.voxels.length, maxH: sp.maxH }), 'other');
    if (cands.length < 4) continue;
    const order = rng.shuffle([0, 1, 2, 3]);
    return { target, rows, candidates: order.map((i) => cands[i]), kinds: order.map((i) => kinds[i]), answer: order.indexOf(0) };
  }
}

export interface BuildTask { target: Structure; rows: number; views: ReturnType<typeof viewsOf> }

export function buildTask(rng: Rng, level: Level): BuildTask {
  const target = puzzleStructure(rng, level);
  const rows = Math.max(rowsFor(level), maxHeight(target));
  return { target, rows, views: viewsOf(target, rows) };
}
