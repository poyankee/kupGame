import { describe, expect, it } from 'vitest';
import { formatNumber, parseTrNumber, upperTr } from '../src/core/units';

describe('tr-TR sayılar', () => {
  it('biçimleme', () => {
    expect(formatNumber(1000000)).toBe('1.000.000');
    expect(formatNumber(2.5)).toBe('2,5');
  });
  it('ayrıştırma', () => {
    expect(parseTrNumber('2,5')).toEqual({ ok: true, value: 2.5 });
    expect(parseTrNumber('1.000.000')).toEqual({ ok: true, value: 1000000 });
    expect(parseTrNumber('2.5')).toEqual({ ok: false, reason: 'dot-decimal' });
    expect(parseTrNumber('abc')).toEqual({ ok: false, reason: 'invalid' });
  });
  it('büyük harf: i → İ, ı → I', () => {
    expect(upperTr('kişi ışık')).toBe('KİŞİ IŞIK');
  });
});
