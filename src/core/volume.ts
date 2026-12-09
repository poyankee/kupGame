/** Hacim hesapları (M4, M5). Kutu boyları tam sayı birim. */

export interface Dims { a: number; b: number; c: number }

/** Bir nesne (ör. 2×2×2 küp) kutuya en çok kaç tane, eksenlere paralel ve hepsi aynı yönde sığar? */
export function fitCount(box: Dims, item: Dims, allowRotate = true): { count: number; orient: Dims; full: boolean } {
  const perms: Dims[] = allowRotate
    ? [
        { a: item.a, b: item.b, c: item.c }, { a: item.a, b: item.c, c: item.b },
        { a: item.b, b: item.a, c: item.c }, { a: item.b, b: item.c, c: item.a },
        { a: item.c, b: item.a, c: item.b }, { a: item.c, b: item.b, c: item.a },
      ]
    : [item];
  let best = { count: -1, orient: item, full: false };
  for (const o of perms) {
    const n = Math.floor(box.a / o.a) * Math.floor(box.b / o.b) * Math.floor(box.c / o.c);
    const full = box.a % o.a === 0 && box.b % o.b === 0 && box.c % o.c === 0;
    if (n > best.count || (n === best.count && full && !best.full)) best = { count: n, orient: o, full };
  }
  return best;
}

export const volume = (d: Dims) => d.a * d.b * d.c;

/** n birim küple yapılabilen farklı dikdörtgenler prizmaları (a ≤ b ≤ c). */
export function boxesOfVolume(n: number): Dims[] {
  const out: Dims[] = [];
  for (let a = 1; a * a * a <= n; a++) {
    if (n % a) continue;
    for (let b = a; a * b * b <= n; b++) {
      if ((n / a) % b) continue;
      out.push({ a, b, c: n / a / b });
    }
  }
  return out;
}

/** Boyları sıralı anahtar: döndürülmüş aynı prizma tekrar sayılmaz. */
export const boxKey = (d: Dims) => [d.a, d.b, d.c].sort((x, y) => x - y).join('×');
