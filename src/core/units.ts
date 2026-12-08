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
