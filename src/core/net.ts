/**
 * Açınımlar (M3). Kutu: a (x, genişlik) × b (z, derinlik) × c (y, yükseklik).
 *
 * Açınım bir YÜZ AĞACIDIR: kök yüz zemindedir (taban), her çocuk ebeveyninin bir kenarına menteşelidir.
 * Düzlemde yerleşim "zar yuvarlama" ile bulunur: kutu kökten başlayıp her kenarda o yöne devrilir;
 * zemine gelen kutu yüzü açınımdaki yüzdür. Böylece hem yüz kimlikleri hem boyutlar kendiliğinden doğru çıkar.
 *
 * Düzlem koordinatları: u = x (sağa), v = z (aşağı = öne doğru, ekranda aşağı).
 */

/** Kutunun 6 yüzü: Alt, Üst, Ön, Arka, Sol, Sağ. */
export type FaceId = 'D' | 'U' | 'F' | 'K' | 'L' | 'R';
export const FACES: FaceId[] = ['D', 'U', 'F', 'K', 'L', 'R'];
export const OPPOSITE: Record<FaceId, FaceId> = { D: 'U', U: 'D', F: 'K', K: 'F', L: 'R', R: 'L' };
/** Karşılıklı yüz çiftinin grubu (renk için): 0 = alt/üst (a×b), 1 = ön/arka (a×c), 2 = sol/sağ (b×c). */
export const PAIR: Record<FaceId, 0 | 1 | 2> = { D: 0, U: 0, F: 1, K: 1, L: 2, R: 2 };

/** Düzlemdeki yön: E = +u (sağ), W = −u, S = +v (aşağı/öne), N = −v. */
export type Dir = 'E' | 'W' | 'S' | 'N';
export const DIRS: Dir[] = ['E', 'W', 'S', 'N'];
const STEP: Record<Dir, [number, number]> = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };

export interface Box { a: number; b: number; c: number }

/** Kutunun o anki duruşu: hangi yüz nereye bakıyor + dünya eksenlerindeki boyları. */
interface Pose {
  down: FaceId; up: FaceId; east: FaceId; west: FaceId; south: FaceId; north: FaceId;
  /** x (u), y (yükseklik), z (v) boyunca uzunluk */
  sx: number; sy: number; sz: number;
}

export function initialPose(box: Box): Pose {
  return { down: 'D', up: 'U', east: 'R', west: 'L', south: 'F', north: 'K', sx: box.a, sy: box.c, sz: box.b };
}

/** Kutuyu bir yöne devirir. */
export function roll(p: Pose, dir: Dir): Pose {
  switch (dir) {
    case 'E': return { ...p, down: p.east, east: p.up, up: p.west, west: p.down, sx: p.sy, sy: p.sx };
    case 'W': return { ...p, down: p.west, west: p.up, up: p.east, east: p.down, sx: p.sy, sy: p.sx };
    case 'S': return { ...p, down: p.south, south: p.up, up: p.north, north: p.down, sz: p.sy, sy: p.sz };
    case 'N': return { ...p, down: p.north, north: p.up, up: p.south, south: p.down, sz: p.sy, sy: p.sz };
  }
}

/** Ağaç düğümü: kökün ebeveyni yok; diğerleri ebeveynin hangi kenarına bağlı. */
export interface NetNode { parent: number; dir: Dir | null }
export interface NetTree { nodes: NetNode[] }

export interface PlacedFace {
  index: number;
  face: FaceId;
  /** Sol-üst köşe ve boylar (düzlemde). */
  u: number; v: number; w: number; h: number;
  parent: number;
  dir: Dir | null;
  /** Katlanınca her kenarın komşu olduğu kutu yüzü (yapıştırma payları için). */
  across: Record<Dir, FaceId>;
}

const acrossOf = (p: Pose): Record<Dir, FaceId> => ({ E: p.east, W: p.west, S: p.south, N: p.north });

export interface Layout {
  faces: PlacedFace[];
  /** Geçerli açınım mı? */
  valid: boolean;
  /** Aynı kutu yüzüne gelen (çakışan) yüz indeksleri. */
  duplicates: number[];
  /** Düzlemde üst üste binen yüz indeksleri. */
  overlaps: number[];
  bounds: { u0: number; v0: number; u1: number; v1: number };
}

/** Ağacı zar yuvarlayarak düzleme yerleştirir ve geçerliliği denetler. */
export function layoutNet(tree: NetTree, box: Box): Layout {
  const n = tree.nodes.length;
  const faces: PlacedFace[] = new Array(n);
  const poses: Pose[] = new Array(n);
  const order = topo(tree);
  for (const i of order) {
    const node = tree.nodes[i];
    if (node.parent < 0) {
      const p = initialPose(box);
      poses[i] = p;
      faces[i] = { index: i, face: p.down, u: 0, v: 0, w: p.sx, h: p.sz, parent: -1, dir: null, across: acrossOf(p) };
      continue;
    }
    const pf = faces[node.parent];
    const p = roll(poses[node.parent], node.dir!);
    poses[i] = p;
    const w = p.sx, h = p.sz;
    let u = pf.u, v = pf.v;
    if (node.dir === 'E') u = pf.u + pf.w;
    if (node.dir === 'W') u = pf.u - w;
    if (node.dir === 'S') v = pf.v + pf.h;
    if (node.dir === 'N') v = pf.v - h;
    faces[i] = { index: i, face: p.down, u, v, w, h, parent: node.parent, dir: node.dir, across: acrossOf(p) };
  }
  const seen = new Map<FaceId, number>();
  const duplicates = new Set<number>();
  for (const f of faces) {
    const o = seen.get(f.face);
    if (o !== undefined) { duplicates.add(o); duplicates.add(f.index); } else seen.set(f.face, f.index);
  }
  const overlaps = new Set<number>();
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const A = faces[i], B = faces[j];
      if (A.u < B.u + B.w && B.u < A.u + A.w && A.v < B.v + B.h && B.v < A.v + A.h) { overlaps.add(i); overlaps.add(j); }
    }
  const u0 = Math.min(...faces.map((f) => f.u)), v0 = Math.min(...faces.map((f) => f.v));
  const u1 = Math.max(...faces.map((f) => f.u + f.w)), v1 = Math.max(...faces.map((f) => f.v + f.h));
  return {
    faces,
    valid: n === 6 && duplicates.size === 0 && overlaps.size === 0,
    duplicates: [...duplicates],
    overlaps: [...overlaps],
    bounds: { u0, v0, u1, v1 },
  };
}

function topo(tree: NetTree): number[] {
  const out: number[] = [];
  const root = tree.nodes.findIndex((n) => n.parent < 0);
  const q = [root];
  while (q.length) {
    const i = q.shift()!;
    out.push(i);
    tree.nodes.forEach((n, j) => n.parent === i && q.push(j));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Kare hücrelerden (heksomino) ağaç
// ---------------------------------------------------------------------------

export type Cell = [number, number]; // [sütun, satır]

/** Hücre kümesinden kök hücreden başlayan BFS ağacı (bağlantısızsa null). */
export function treeFromCells(cells: Cell[], root = 0): NetTree | null {
  const idx = new Map(cells.map(([c, r], i) => [`${c},${r}`, i]));
  const nodes: NetNode[] = cells.map(() => ({ parent: -2, dir: null }));
  nodes[root] = { parent: -1, dir: null };
  const q = [root];
  while (q.length) {
    const i = q.shift()!;
    const [c, r] = cells[i];
    for (const d of DIRS) {
      const [dc, dr] = STEP[d];
      const j = idx.get(`${c + dc},${r + dr}`);
      if (j !== undefined && nodes[j].parent === -2) {
        nodes[j] = { parent: i, dir: d };
        q.push(j);
      }
    }
  }
  return nodes.some((n) => n.parent === -2) ? null : { nodes };
}

/** Hücre kümesini normalize eder (döndürme/yansıma eşdeğerleri için anahtar). */
export function shapeKey(cells: Cell[]): string {
  const variants: string[] = [];
  let cur = cells.map(([c, r]) => [c, r] as Cell);
  for (let m = 0; m < 2; m++) {
    for (let r = 0; r < 4; r++) {
      const minC = Math.min(...cur.map((p) => p[0])), minR = Math.min(...cur.map((p) => p[1]));
      variants.push(cur.map(([c, rr]) => [c - minC, rr - minR]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p.join(',')).join(';'));
      cur = cur.map(([c, rr]) => [-rr, c] as Cell);
    }
    cur = cur.map(([c, rr]) => [-c, rr] as Cell);
  }
  return variants.sort()[0];
}

/** Hücre kümesi küp açınımı mı? (zar yuvarlama) */
export function isCubeNet(cells: Cell[]): boolean {
  if (cells.length !== 6) return false;
  const t = treeFromCells(cells);
  return !!t && layoutNet(t, { a: 1, b: 1, c: 1 }).valid;
}

/** Bağlantılı tüm 6 kareli şekiller (35 serbest heksomino) — testler ve "Açınım mı?" oyunu için. */
export function allHexominoes(): Cell[][] {
  const seen = new Set<string>();
  const out: Cell[][] = [];
  const grow = (cells: Cell[]) => {
    if (cells.length === 6) {
      const k = shapeKey(cells);
      if (!seen.has(k)) { seen.add(k); out.push(cells); }
      return;
    }
    const has = new Set(cells.map((c) => c.join(',')));
    const tried = new Set<string>();
    for (const [c, r] of cells)
      for (const d of DIRS) {
        const n: Cell = [c + STEP[d][0], r + STEP[d][1]];
        const k = n.join(',');
        if (has.has(k) || tried.has(k)) continue;
        tried.add(k);
        const next = [...cells, n];
        // erken budama: aynı ara şekil
        grow(next);
      }
  };
  grow([[0, 0]]);
  return out;
}

/**
 * Küpün 11 açınımı: 35 heksominodan zar yuvarlama denetimini geçenler (elle liste yok, hata payı yok).
 * Her açınımda ilk hücre taban (en çok komşusu olan hücre) olacak şekilde sıralanır.
 */
export const CUBE_NETS: Cell[][] = (() => {
  const nets = allHexominoes().filter(isCubeNet).sort((x, y) => (shapeKey(x) < shapeKey(y) ? -1 : 1));
  return nets.map((cells) => {
    const minC = Math.min(...cells.map((c) => c[0])), minR = Math.min(...cells.map((c) => c[1]));
    const norm = cells.map(([c, r]) => [c - minC, r - minR] as Cell);
    // yatay dursun (geniş taraf sütunlar)
    const wide = Math.max(...norm.map((c) => c[0])) >= Math.max(...norm.map((c) => c[1])) ? norm : norm.map(([c, r]) => [r, c] as Cell);
    const deg = (c: Cell) => wide.filter((o) => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) === 1).length;
    const root = wide.reduce((bi, c, i) => (deg(c) > deg(wide[bi]) ? i : bi), 0);
    return [wide[root], ...wide.filter((_, i) => i !== root)];
  });
})();

// ---------------------------------------------------------------------------
// Dikdörtgenler prizması açınımları
// ---------------------------------------------------------------------------

/** Bir kutu için geçerli açınım ağaçları (11 küp açınımı topolojisi × farklı kök seçimleri). */
export function boxNets(box: Box): { tree: NetTree; cells: Cell[] }[] {
  const out: { tree: NetTree; cells: Cell[] }[] = [];
  const keys = new Set<string>();
  for (const cells of CUBE_NETS) {
    for (let root = 0; root < 6; root++) {
      const tree = treeFromCells(cells, root);
      if (!tree) continue;
      const L = layoutNet(tree, box);
      if (!L.valid) continue;
      const k = L.faces.map((f) => `${f.face}:${f.u - L.bounds.u0},${f.v - L.bounds.v0}`).sort().join('|');
      if (keys.has(k)) continue;
      keys.add(k);
      out.push({ tree, cells });
    }
  }
  return out;
}

/** Yüz boyları (her yüzün düzlemdeki genişlik × yüksekliği alan için). */
export function faceDims(box: Box, f: FaceId): [number, number] {
  if (f === 'D' || f === 'U') return [box.a, box.b];
  if (f === 'F' || f === 'K') return [box.a, box.c];
  return [box.b, box.c];
}

export function surfaceArea(box: Box): number {
  return 2 * (box.a * box.b + box.b * box.c + box.a * box.c);
}

// ---------------------------------------------------------------------------
// Serbest yerleşimden (Açınım Tasarla) denetim
// ---------------------------------------------------------------------------

export interface Rect { u: number; v: number; w: number; h: number }

/**
 * Öğrencinin yerleştirdiği 6 dikdörtgen kutuyu oluşturur mu?
 * Komşuluk: iki dikdörtgen bir kenarı TAM paylaşıyorsa menteşelidir. Kökten zar yuvarlanır;
 * her geçişte zemine gelen kutu yüzünün boyları dikdörtgenle aynı olmalı ve her kutu yüzü bir kez kullanılmalı.
 * Dönüş: geçerliyse face atamaları; değilse sorunlu dikdörtgenler.
 */
export interface RectCheck { valid: boolean; faces: (FaceId | null)[]; bad: number[]; placed: PlacedFace[] | null }

export function checkRects(rects: Rect[], box: Box): RectCheck {
  const n = rects.length;
  const bad = new Set<number>();
  if (n !== 6) return { valid: false, faces: rects.map(() => null), bad: [], placed: null };
  // örtüşme
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const A = rects[i], B = rects[j];
      if (A.u < B.u + B.w && B.u < A.u + A.w && A.v < B.v + B.h && B.v < A.v + A.h) { bad.add(i); bad.add(j); }
    }
  const neighbor = (A: Rect, B: Rect): Dir | null => {
    if (B.u === A.u + A.w && B.v === A.v && B.h === A.h) return 'E';
    if (B.u + B.w === A.u && B.v === A.v && B.h === A.h) return 'W';
    if (B.v === A.v + A.h && B.u === A.u && B.w === A.w) return 'S';
    if (B.v + B.h === A.v && B.u === A.u && B.w === A.w) return 'N';
    return null;
  };
  // Kökün duruşu: kök dikdörtgenin boylarına uyan her başlangıç denenir
  const starts: Pose[] = [];
  let p = initialPose(box);
  const seenPose = new Set<string>();
  const explore = (q: Pose) => {
    const k = `${q.down}${q.east}${q.south}`;
    if (seenPose.has(k)) return;
    seenPose.add(k);
    starts.push(q);
    for (const d of DIRS) explore(roll(q, d));
  };
  explore(p);
  let best: { faces: (FaceId | null)[]; bad: Set<number>; count: number; poses: (Pose | null)[]; parent: number[]; dirs: (Dir | null)[] } | null = null;
  for (const s of starts) {
    if (s.sx !== rects[0].w || s.sz !== rects[0].h) continue;
    const faces: (FaceId | null)[] = rects.map(() => null);
    const poses: (Pose | null)[] = rects.map(() => null);
    const localBad = new Set<number>(bad);
    const parent = rects.map(() => -1);
    const dirs: (Dir | null)[] = rects.map(() => null);
    faces[0] = s.down;
    poses[0] = s;
    const q = [0];
    while (q.length) {
      const i = q.shift()!;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const d = neighbor(rects[i], rects[j]);
        if (!d) continue;
        const r = roll(poses[i]!, d);
        if (r.sx !== rects[j].w || r.sz !== rects[j].h) { localBad.add(j); continue; }
        if (faces[j] === null) {
          if (faces.includes(r.down)) { localBad.add(j); continue; }
          faces[j] = r.down;
          poses[j] = r;
          parent[j] = i;
          dirs[j] = d;
          q.push(j);
        } else if (faces[j] !== r.down) {
          localBad.add(j);
        }
      }
    }
    faces.forEach((f, i) => f === null && localBad.add(i));
    const count = faces.filter((f) => f !== null).length;
    if (!best || localBad.size < best.bad.size || (localBad.size === best.bad.size && count > best.count)) best = { faces, bad: localBad, count, poses, parent, dirs };
    if (localBad.size === 0 && count === 6) break;
  }
  if (!best) return { valid: false, faces: rects.map(() => null), bad: [0], placed: null };
  const valid = best.bad.size === 0 && best.count === 6;
  const b = best;
  const placed = valid
    ? rects.map((r, i) => ({ index: i, face: b.faces[i]!, ...r, parent: b.parent[i], dir: b.dirs[i], across: acrossOf(b.poses[i]!) }))
    : null;
  return { valid, faces: best.faces, bad: [...best.bad], placed };
}

const OPP_DIR: Record<Dir, Dir> = { E: 'W', W: 'E', S: 'N', N: 'S' };

/**
 * Yazdır-kes-katla için yapıştırma payları: dış kenarlar ikişer ikişer birleşir (küpte 7 çift);
 * her çiftin yalnızca birine pay konur. Menteşe (katlama) kenarlarına pay konmaz.
 */
export function glueTabs(faces: PlacedFace[]): { index: number; dir: Dir }[] {
  const hinge = new Set<string>();
  for (const f of faces)
    if (f.parent >= 0 && f.dir) {
      hinge.add(`${f.parent}:${f.dir}`);
      hinge.add(`${f.index}:${OPP_DIR[f.dir]}`);
    }
  const seen = new Set<string>();
  const out: { index: number; dir: Dir }[] = [];
  for (const f of faces)
    for (const d of DIRS) {
      if (hinge.has(`${f.index}:${d}`)) continue;
      const pair = [f.face, f.across[d]].sort().join('');
      if (seen.has(pair)) continue;
      seen.add(pair);
      out.push({ index: f.index, dir: d });
    }
  return out;
}

/** Yüzlerden ağaç sırası: her yüzün kökten derinliği (sırayla açma için). */
export function depths(faces: PlacedFace[]): number[] {
  const d = faces.map(() => -1);
  const get = (i: number): number => {
    if (d[i] >= 0) return d[i];
    const p = faces[i].parent;
    return (d[i] = p < 0 ? 0 : get(p) + 1);
  };
  faces.forEach((_, i) => get(i));
  return d;
}

/** Dikdörtgenlerin düzlemdeki şekli (döndürme ve yansımadan bağımsız) için anahtar. */
export function rectShapeKey(rects: Rect[]): string {
  let best = '';
  for (let k = 0; k < 8; k++) {
    const t = rects.map((r) => {
      // köşeleri dönüştür
      const pts = [[r.u, r.v], [r.u + r.w, r.v + r.h]].map(([x, y]) => {
        let X = x, Y = y;
        for (let i = 0; i < (k & 3); i++) [X, Y] = [-Y, X];
        if (k & 4) X = -X;
        return [X, Y];
      });
      return { u: Math.min(pts[0][0], pts[1][0]), v: Math.min(pts[0][1], pts[1][1]), w: Math.abs(pts[0][0] - pts[1][0]), h: Math.abs(pts[0][1] - pts[1][1]) };
    });
    const u0 = Math.min(...t.map((r) => r.u)), v0 = Math.min(...t.map((r) => r.v));
    const key = t.map((r) => `${r.u - u0},${r.v - v0},${r.w},${r.h}`).sort().join('|');
    if (!best || key < best) best = key;
  }
  return best;
}

/** Bir prizmanın şekilce farklı açınımları (yüz adlarından bağımsız). */
export function uniqueBoxNets(box: Box): Layout[] {
  const out: Layout[] = [];
  const keys = new Set<string>();
  for (const { tree } of boxNets(box)) {
    const L = layoutNet(tree, box);
    const k = rectShapeKey(L.faces);
    if (keys.has(k)) continue;
    keys.add(k);
    out.push(L);
  }
  return out;
}
