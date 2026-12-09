/**
 * M7 soru üreteçleri (T1–T10). Hepsi seed'li: aynı seed → aynı test (öğretmen tüm sınıfa aynı testi verebilir).
 */
import { createRng, type Rng } from '../core/rng';
import type { Level } from '../core/generate';
import { levelStructure } from '../core/generate';
import type { ViewDir, ViewGrid } from '../core/views';
import type { Structure } from '../core/voxel';
import { CUBE_NETS, allHexominoes, isCubeNet, layoutNet, surfaceArea, treeFromCells, type Cell, type PlacedFace } from '../core/net';
import { convert, formatNumber, formatVol, UNIT_LABEL, type VolUnit } from '../core/units';
import { fitCount } from '../core/volume';
import { buildTask, drawTask, viewChoice, puzzleStructure, rowsFor, DIRS_BY_LEVEL } from '../modules/m2-detective/gen';
import { compareTask, convertTask, type Qty } from '../modules/m6-units/gen';
import { tr } from '../data/tr';

export type Kaz = '1' | '2' | '3' | '4' | '5';
export const KAZ: Kaz[] = ['1', '2', '3', '4', '5'];
export type QType = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'T8' | 'T9' | 'T10';

export type Option =
  | { kind: 'view'; view: ViewGrid }
  | { kind: 'net'; faces: PlacedFace[] }
  | { kind: 'text'; text: string };

export type Visual =
  | { kind: 'structure'; s: Structure; rows: number; dir?: ViewDir; rotatable: boolean }
  | { kind: 'net'; faces: PlacedFace[] }
  | { kind: 'prism'; a: number; b: number; c: number; filled?: number }
  | { kind: 'none' };

interface QBase {
  type: QType; kaz: Kaz; prompt: string; hint: string; explain: string; visual: Visual;
  /** Görsel cevabı ele verir: yalnızca "Göster"de açılır. */
  reveal?: boolean;
}
export type Question = QBase & (
  | { kind: 'choice'; options: Option[]; answer: number }
  | { kind: 'numeric'; answer: number; unit?: string }
  | { kind: 'draw'; dir: ViewDir; rows: number; target: ViewGrid }
  | { kind: 'build'; views: { front: ViewGrid; right: ViewGrid; top: ViewGrid }; w: number; d: number; rows: number }
);

const Q = tr.quiz;
const viewName = (d: ViewDir) => tr.m2.viewNames[d];

function shuffleWithAnswer<T>(rng: Rng, correct: T, others: T[]): { options: T[]; answer: number } {
  const all = [correct, ...others];
  const order = rng.shuffle(all.map((_, i) => i));
  return { options: order.map((i) => all[i]), answer: order.indexOf(0) };
}

const cubeFaces = (cells: Cell[]) => layoutNet(treeFromCells(cells)!, { a: 1, b: 1, c: 1 }).faces;
const INVALID = allHexominoes().filter((h) => !isCubeNet(h));

export const GENERATORS: Record<QType, { kaz: Kaz[]; gen: (rng: Rng, level: Level, kaz: Kaz) => Question }> = {
  T1: {
    kaz: ['1'],
    gen: (rng, level) => {
      for (;;) {
        const s = puzzleStructure(rng, level);
        const dir = rng.pick(DIRS_BY_LEVEL[level]);
        const rows = rowsFor(level);
        const c = viewChoice(rng, s, dir, rows);
        if (!c) continue;
        return {
          type: 'T1', kaz: '1', kind: 'choice',
          prompt: Q.t1(viewName(dir)), hint: Q.hintView, explain: Q.explainView(viewName(dir)),
          visual: { kind: 'structure', s, rows, dir, rotatable: level !== 'hard' },
          options: c.options.map((view) => ({ kind: 'view', view })), answer: c.answer,
        };
      }
    },
  },
  T2: {
    kaz: ['1'],
    gen: (rng, level) => {
      const t = drawTask(rng, level);
      return {
        type: 'T2', kaz: '1', kind: 'draw', dir: t.dir, rows: t.rows, target: t.target,
        prompt: Q.t2(viewName(t.dir)), hint: Q.hintView, explain: Q.explainView(viewName(t.dir)),
        visual: { kind: 'structure', s: t.structure, rows: t.rows, dir: t.dir, rotatable: level !== 'hard' },
      };
    },
  },
  T3: {
    kaz: ['1'],
    gen: (rng, level) => {
      const t = buildTask(rng, level);
      return {
        type: 'T3', kaz: '1', kind: 'build', views: t.views, w: t.target.w, d: t.target.d, rows: t.rows,
        prompt: Q.t3, hint: Q.hintBuild, explain: Q.explainBuild,
        visual: { kind: 'structure', s: t.target, rows: t.rows, rotatable: true }, reveal: true,
      };
    },
  },
  T4: {
    kaz: ['3'],
    gen: (rng, level) => {
      const s = levelStructure(rng, level);
      return {
        type: 'T4', kaz: '3', kind: 'numeric', answer: s.voxels.length, unit: Q.cubeUnit,
        prompt: Q.t4, hint: Q.hintCount, explain: Q.explainCount(s.voxels.length),
        visual: { kind: 'structure', s, rows: rowsFor(level), rotatable: true },
      };
    },
  },
  T5: {
    kaz: ['2'],
    gen: (rng) => {
      const good = cubeFaces(rng.pick(CUBE_NETS));
      const bad = rng.shuffle(INVALID).slice(0, 3).map(cubeFaces);
      const { options, answer } = shuffleWithAnswer<Option>(rng, { kind: 'net', faces: good }, bad.map((faces) => ({ kind: 'net', faces })));
      return {
        type: 'T5', kaz: '2', kind: 'choice', options, answer,
        prompt: Q.t5, hint: Q.hintNet, explain: Q.explainNet,
        visual: { kind: 'net', faces: good }, reveal: true,
      };
    },
  },
  T6: {
    kaz: ['2'],
    gen: (rng, level) => {
      const m = level === 'easy' ? 4 : level === 'medium' ? 6 : 9;
      const box = { a: rng.int(2, m), b: rng.int(1, m), c: rng.int(1, m) };
      const S = surfaceArea(box);
      const faces = layoutNet(treeFromCells(CUBE_NETS[rng.int(0, CUBE_NETS.length - 1)])!, box).faces;
      return {
        type: 'T6', kaz: '2', kind: 'numeric', answer: S, unit: 'br²',
        prompt: Q.t6(box.a, box.b, box.c), hint: Q.hintArea,
        explain: Q.explainArea(box.a * box.b, box.b * box.c, box.a * box.c, S),
        visual: { kind: 'net', faces },
      };
    },
  },
  T7: {
    kaz: ['3', '4'],
    gen: (rng, level, kaz) => {
      const m = level === 'easy' ? 4 : level === 'medium' ? 6 : 10;
      const a = rng.int(2, m), b = rng.int(2, m), c = rng.int(2, Math.min(m, 6));
      const V = a * b * c;
      if (kaz === '3') {
        return {
          type: 'T7', kaz: '3', kind: 'numeric', answer: V, unit: Q.cubeUnit,
          prompt: Q.t7count, hint: Q.hintLayer, explain: Q.explainVolume(a, b, c, V),
          visual: { kind: 'prism', a: Math.min(a, 6), b: Math.min(b, 6), c: Math.min(c, 6) },
        };
      }
      if (rng.next() < 0.5) {
        return {
          type: 'T7', kaz: '4', kind: 'numeric', answer: V, unit: 'br³',
          prompt: Q.t7formula(a, b, c), hint: Q.hintFormula, explain: Q.explainVolume(a, b, c, V),
          visual: { kind: 'prism', a, b, c }, reveal: true,
        };
      }
      return {
        type: 'T7', kaz: '4', kind: 'numeric', answer: c, unit: 'br',
        prompt: Q.t7missing(V, a * b), hint: Q.hintMissing, explain: Q.explainMissing(V, a * b, c),
        visual: { kind: 'prism', a, b, c }, reveal: true,
      };
    },
  },
  T8: {
    kaz: ['5'],
    gen: (rng, level) => {
      const t = convertTask(rng, level);
      return {
        type: 'T8', kaz: '5', kind: 'numeric', answer: t.answer, unit: UNIT_LABEL[t.to],
        prompt: Q.t8(formatVol(t.from.value, t.from.unit), UNIT_LABEL[t.to]), hint: Q.hintConvert,
        explain: `${formatVol(t.from.value, t.from.unit)} = ${formatVol(t.answer, t.to)}`,
        visual: { kind: 'none' },
      };
    },
  },
  T9: {
    kaz: ['5'],
    gen: (rng) => {
      const t = compareTask(rng);
      const signs = ['<', '=', '>'];
      return {
        type: 'T9', kaz: '5', kind: 'choice', options: signs.map((text) => ({ kind: 'text', text })), answer: signs.indexOf(t.answer),
        prompt: Q.t9(qty(t.a), qty(t.b)), hint: Q.hintConvert,
        explain: `${qty(t.a)} ${t.answer} ${qty(t.b)}`, visual: { kind: 'none' },
      };
    },
  },
  T10: {
    kaz: ['3', '5'],
    gen: (rng, _level, kaz) => {
      if (kaz === '3') {
        // koli: kutuya kaç küp/kutu sığar?
        const item = { a: rng.pick([2, 3, 4]), b: rng.pick([2, 3]), c: rng.pick([1, 2]) };
        const k = { a: rng.int(2, 4), b: rng.int(2, 3), c: rng.int(1, 3) };
        const box = { a: item.a * k.a, b: item.b * k.b, c: item.c * k.c };
        const n = fitCount(box, item, false).count;
        return {
          type: 'T10', kaz: '3', kind: 'numeric', answer: n, unit: Q.boxUnit,
          prompt: Q.t10koli(box.a, box.b, box.c, item.a, item.b, item.c), hint: Q.hintKoli,
          explain: Q.explainKoli(k.a, k.b, k.c, n), visual: { kind: 'prism', a: k.a, b: k.b, c: k.c }, reveal: true,
        };
      }
      const kind = rng.int(0, 2);
      if (kind === 0) {
        const a = rng.int(3, 8) * 10, b = rng.int(2, 5) * 10, c = rng.int(2, 6) * 10;
        const L = (a * b * c) / 1000;
        return { type: 'T10', kaz: '5', kind: 'numeric', answer: L, unit: 'L', prompt: Q.t10aquarium(a, b, c), hint: Q.hintLiter, explain: Q.explainAquarium(a, b, c, L), visual: { kind: 'none' } };
      }
      if (kind === 1) {
        const a = rng.int(5, 25), b = rng.int(3, 12), c = rng.pick([1, 2]);
        const V = a * b * c;
        return { type: 'T10', kaz: '5', kind: 'numeric', answer: V * 1000, unit: 'L', prompt: Q.t10pool(a, b, c), hint: Q.hintLiter, explain: Q.explainPool(V, V * 1000), visual: { kind: 'none' } };
      }
      const a = rng.pick([6, 7, 8]), b = rng.pick([5, 6]), c = rng.pick([15, 20, 25]);
      const ml = a * b * c;
      return { type: 'T10', kaz: '5', kind: 'numeric', answer: ml, unit: 'mL', prompt: Q.t10milk(a, b, c), hint: Q.hintLiter, explain: Q.explainMilk(a, b, c, ml), visual: { kind: 'none' } };
    },
  },
};

const qty = (q: Qty) => formatVol(q.value, q.unit);

export const POINTS = 10;

export interface TestConfig { kaz: Kaz[]; level: Level; count: number; seed: string }

/** Teste girecek soru tipleri (kazanım başına dengeli). Aynı seed + ayar → aynı test. */
export function makeTest(cfg: TestConfig): Question[] {
  const pool: { type: QType; kaz: Kaz }[] = [];
  for (const t of Object.keys(GENERATORS) as QType[])
    for (const k of GENERATORS[t].kaz) if (cfg.kaz.includes(k)) pool.push({ type: t, kaz: k });
  if (!pool.length) return [];
  const rng = createRng(`test|${cfg.seed}|${cfg.level}|${[...cfg.kaz].sort().join('')}`);
  const out: Question[] = [];
  let bag: typeof pool = [];
  for (let i = 0; i < cfg.count; i++) {
    if (!bag.length) bag = rng.shuffle(pool);
    const p = bag.pop()!;
    out.push(GENERATORS[p.type].gen(createRng(`${cfg.seed}|${i}|${p.type}`), cfg.level, p.kaz));
  }
  return out;
}

/** Sayısal cevap kontrolü (kayan nokta toleranslı). */
export const numericOk = (q: { answer: number }, v: number) => Math.abs(q.answer - v) < 1e-9 * Math.max(1, Math.abs(q.answer));

export { convert, formatNumber };
export type { VolUnit };
