/** M6 üreteçleri (testlerde de kullanılır). */
import type { Rng } from '../../core/rng';
import { compareVolumes, convert, LIQ_UNITS, MM3, VOL_UNITS, type VolUnit } from '../../core/units';
import { REAL_OBJECTS, type RealObject } from '../../data/real-objects';

export interface Qty { value: number; unit: VolUnit }

const NICE = [0.25, 0.5, 0.75, 1, 1.2, 1.5, 2, 2.4, 2.5, 3, 3.6, 4, 5, 7.5, 8, 12, 15, 20, 25, 40, 75, 125, 250, 300, 500, 750];

/** Ondalığı en çok 3 basamak olan güzel bir sayı mı? */
const tidy = (n: number) => Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6 && n > 0 && n < 1e7;

/** İki miktar: aynı ya da komşu birimlerde, değerleri yakın (karşılaştırma). */
export function compareTask(rng: Rng): { a: Qty; b: Qty; answer: '<' | '>' | '=' } {
  for (;;) {
    const fam = rng.next() < 0.5 ? VOL_UNITS : rng.next() < 0.5 ? LIQ_UNITS : (['L', 'mL', 'dm3', 'cm3'] as VolUnit[]);
    const ua = rng.pick(fam), ub = rng.pick(fam.filter((u) => u !== ua));
    const value = rng.pick(NICE);
    const exact = convert(value, ua, ub);
    const kind = rng.int(0, 2);
    let bv = exact;
    if (kind === 1) bv = exact * rng.pick([0.8, 0.9, 0.96]);
    if (kind === 2) bv = exact * rng.pick([1.04, 1.1, 1.25]);
    bv = Math.round(bv * 1000) / 1000;
    if (!tidy(bv) || !tidy(value)) continue;
    if (MM3[ua] / MM3[ub] > 1e6 || MM3[ub] / MM3[ua] > 1e6) continue;
    const a = { value, unit: ua }, b = { value: bv, unit: ub };
    return { a, b, answer: compareVolumes(a.value, a.unit, b.value, b.unit) };
  }
}

/** Birim dönüştürme sorusu: sonuç tam ya da en çok 3 ondalık. */
export function convertTask(rng: Rng, level: 'easy' | 'medium' | 'hard' = 'medium'): { from: Qty; to: VolUnit; answer: number } {
  for (;;) {
    const fam = rng.next() < 0.5 ? VOL_UNITS : LIQ_UNITS;
    const i = rng.int(0, fam.length - 1);
    const span = level === 'easy' ? 1 : level === 'medium' ? rng.int(1, 2) : rng.int(1, 3);
    const j = i + (rng.next() < 0.5 ? span : -span);
    if (j < 0 || j >= fam.length) continue;
    const value = level === 'easy' ? rng.pick([1, 2, 3, 4, 5, 6, 8, 10]) : rng.pick(NICE);
    const answer = convert(value, fam[i], fam[j]);
    if (!tidy(answer)) continue;
    // litre ↔ dm³ köprüsü (ara sıra)
    if (rng.next() < 0.15) {
      const from = rng.pick<VolUnit>(['L', 'mL']);
      const to: VolUnit = from === 'L' ? 'dm3' : 'cm3';
      return { from: { value, unit: from }, to, answer: convert(value, from, to) };
    }
    return { from: { value, unit: fam[i] }, to: fam[j], answer };
  }
}

/** Gerçek nesne için 4 seçenek: doğru (değer + birim) ve birim/değer kaydırılmış çeldiriciler. */
export function realObjectTask(rng: Rng, obj?: RealObject): { obj: RealObject; options: Qty[]; answer: number } {
  const o = obj ?? rng.pick(REAL_OBJECTS);
  const all: VolUnit[] = ['mL', 'L', 'cm3', 'dm3', 'm3'];
  const opts: Qty[] = [{ value: o.value, unit: o.unit }];
  const key = (q: Qty) => `${q.value}${q.unit}`;
  const sameSize = (q: Qty) => compareVolumes(q.value, q.unit, o.value, o.unit) === '=';
  for (const u of rng.shuffle(all)) {
    if (opts.length >= 4) break;
    const q = { value: o.value, unit: u };
    if (!opts.some((x) => key(x) === key(q)) && !sameSize(q)) opts.push(q);
  }
  const order = rng.shuffle([0, 1, 2, 3]);
  return { obj: o, options: order.map((i) => opts[i]), answer: order.indexOf(0) };
}
