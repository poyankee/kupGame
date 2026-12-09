/** Günün Yapısı: tarih anahtarı ve seri hesabı (saf, testli). */
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Bugün (ya da bugün çözülmediyse dün) biten ardışık gün sayısı. */
export function dailyStreak(done: string[], today: Date): number {
  const set = new Set(done);
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
