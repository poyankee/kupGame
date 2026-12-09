/**
 * Türkçe sayı biçimleme ve ayrıştırma.
 * Ondalık ayıracı virgül, binlik ayıracı nokta: 1.000.000 ve 2,5.
 * (Birim dönüşümleri Faz 6'da bu dosyaya eklenecek.)
 */
const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 6 });

export function formatNumber(n: number): string {
  return nf.format(n);
}

export function upperTr(s: string): string {
  return s.toLocaleUpperCase('tr-TR');
}

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'dot-decimal' | 'invalid' };

/**
 * Öğrencinin yazdığı sayıyı ayrıştırır. "2,5" → 2.5; "1.000" → 1000.
 * "2.5" gibi nokta ile yazılmış ondalık → 'dot-decimal' (nazik uyarı için).
 */
export function parseTrNumber(input: string): ParseResult {
  const s = input.trim().replace(/\s+/g, '');
  if (!s) return { ok: false, reason: 'empty' };
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+(,\d+)?$/.test(s)) {
    return { ok: true, value: Number(s.replace(/\./g, '').replace(',', '.')) };
  }
  if (/^-?\d+\.\d+$/.test(s)) return { ok: false, reason: 'dot-decimal' };
  return { ok: false, reason: 'invalid' };
}

// ---------------------------------------------------------------------------
// Hacim ve sıvı birimleri (M6). Hesaplar mm³ cinsinden tam sayılarla yapılır (kayan nokta hatası yok).
// ---------------------------------------------------------------------------

export type VolUnit = 'm3' | 'dm3' | 'cm3' | 'mm3' | 'L' | 'dL' | 'cL' | 'mL';
export const VOL_UNITS: VolUnit[] = ['m3', 'dm3', 'cm3', 'mm3'];
export const LIQ_UNITS: VolUnit[] = ['L', 'dL', 'cL', 'mL'];

/** 1 birim kaç mm³? */
export const MM3: Record<VolUnit, number> = {
  m3: 1e9, dm3: 1e6, cm3: 1e3, mm3: 1,
  L: 1e6, dL: 1e5, cL: 1e4, mL: 1e3,
};

export const UNIT_LABEL: Record<VolUnit, string> = {
  m3: 'm³', dm3: 'dm³', cm3: 'cm³', mm3: 'mm³', L: 'L', dL: 'dL', cL: 'cL', mL: 'mL',
};

/** Değeri (en çok 6 ondalık) mm³'e çevirir; tam sayı değilse null. */
export function toMm3(value: number, unit: VolUnit): number {
  return Math.round(value * 1e6) * MM3[unit] / 1e6;
}

/** Bir birimden diğerine dönüşüm; ondalık kalıntılar 9 basamakta yuvarlanır. */
export function convert(value: number, from: VolUnit, to: VolUnit): number {
  const mm = toMm3(value, from);
  return Math.round((mm / MM3[to]) * 1e9) / 1e9;
}

export function compareVolumes(a: number, ua: VolUnit, b: number, ub: VolUnit): '<' | '>' | '=' {
  const x = toMm3(a, ua), y = toMm3(b, ub);
  return x === y ? '=' : x < y ? '<' : '>';
}

/** Değeri birimiyle Türkçe yazar: 2,5 L */
export function formatVol(value: number, unit: VolUnit): string {
  return `${formatNumber(value)} ${UNIT_LABEL[unit]}`;
}
