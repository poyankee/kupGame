import { describe, expect, it } from 'vitest';
import { boxKey, boxesOfVolume, fitCount } from '../src/core/volume';
import { compareVolumes, convert, formatVol, parseTrNumber } from '../src/core/units';

describe('hacim', () => {
  it('24 birim küple 6 farklı prizma', () => {
    expect(boxesOfVolume(24).map(boxKey)).toEqual(['1×1×24', '1×2×12', '1×3×8', '1×4×6', '2×2×6', '2×3×4']);
    expect(boxesOfVolume(12).length).toBe(4);
    expect(boxesOfVolume(36).length).toBe(8);
  });
  it('döndürülmüş prizma aynı anahtar', () => {
    expect(boxKey({ a: 4, b: 2, c: 3 })).toBe(boxKey({ a: 3, b: 4, c: 2 }));
  });
  it('3×3×3 kutuya 2×2×2 küp: 1 tane, tam dolmaz', () => {
    expect(fitCount({ a: 3, b: 3, c: 3 }, { a: 2, b: 2, c: 2 })).toMatchObject({ count: 1, full: false });
    expect(fitCount({ a: 4, b: 2, c: 2 }, { a: 1, b: 1, c: 2 })).toMatchObject({ count: 8, full: true });
  });
});

describe('birimler', () => {
  it('dönüşümler', () => {
    expect(convert(1, 'm3', 'cm3')).toBe(1_000_000);
    expect(convert(2.5, 'L', 'cm3')).toBe(2500);
    expect(convert(1, 'dm3', 'L')).toBe(1);
    expect(convert(1, 'dL', 'mL')).toBe(100);
    expect(convert(1, 'cL', 'mL')).toBe(10);
    expect(convert(1, 'm3', 'L')).toBe(1000);
    expect(convert(0.3, 'L', 'mL')).toBe(300);
    expect(convert(250, 'mL', 'L')).toBe(0.25);
    expect(convert(1, 'cm3', 'mm3')).toBe(1000);
  });
  it('karşılaştırma', () => {
    expect(compareVolumes(2.5, 'L', 2400, 'cm3')).toBe('>');
    expect(compareVolumes(1, 'dm3', 1000, 'mL')).toBe('=');
    expect(compareVolumes(0.5, 'm3', 600, 'L')).toBe('<');
  });
  it('Türkçe yazım ve nokta uyarısı', () => {
    expect(formatVol(2.5, 'L')).toBe('2,5 L');
    expect(formatVol(1000000, 'cm3')).toBe('1.000.000 cm³');
    expect(parseTrNumber('2.5')).toEqual({ ok: false, reason: 'dot-decimal' });
  });
});
