/** XP, seviye ve unvan hesapları (saf, testli). */
import { tr } from '../data/tr';

/** n. seviyeye ulaşmak için gereken toplam XP. Seviye 1 = 0 XP. */
export function xpForLevel(n: number): number {
  return 25 * (n - 1) * n; // 0, 50, 150, 300, 500, 750 …
}

export function levelFromXp(xp: number): number {
  let n = 1;
  while (xpForLevel(n + 1) <= xp) n++;
  return n;
}

export function levelProgress(xp: number): { level: number; cur: number; need: number; ratio: number } {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const need = xpForLevel(level + 1) - base;
  const cur = xp - base;
  return { level, cur, need, ratio: cur / need };
}

/** Unvan sınırları: 1–2 Çırak, 3–4 Kalfa, 5–7 Usta, 8–10 Mimar, 11–14 Baş Mimar, 15+ Efsane. */
export const TITLE_STARTS = [1, 3, 5, 8, 11, 15];

export function titleIndex(level: number): number {
  let i = 0;
  for (let k = 0; k < TITLE_STARTS.length; k++) if (level >= TITLE_STARTS[k]) i = k;
  return i;
}

export function titleFor(level: number): string {
  return tr.profile.titles[titleIndex(level)];
}
