import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// Türkçe glifler (ğ Ğ ş Ş İ) latin-ext alt kümesinde, (ı ö ü ç) latin alt kümesinde.
// Her font ailesi için iki alt küme de unicode-range ile tanımlı olmalı.
describe('gömülü fontlar', () => {
  const css = readFileSync(new URL('../src/theme/fonts.css', import.meta.url), 'utf8');
  for (const [fam, w] of [['rubik', 800], ['nunito', 600], ['nunito', 800]] as const) {
    it(`${fam} ${w}: latin + latin-ext`, () => {
      expect(css).toContain(`${fam}-latin-${w}-normal.woff2`);
      expect(css).toContain(`${fam}-latin-ext-${w}-normal.woff2`);
    });
  }
  it('latin-ext aralığı ğ (U+011F), ş (U+015F), İ (U+0130) içerir', () => {
    expect(css).toContain('U+0100-02BA');
  });
  it('harici kaynak (CDN) yok', () => {
    expect(css).not.toMatch(/https?:\/\//);
  });
});
