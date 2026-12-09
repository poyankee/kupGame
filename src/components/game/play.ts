/**
 * Oyun ödülleri: seri çarpanı, XP, ses ve titreşim; modül ilerlemesi için kilometre taşları.
 */
import { useGame, type BadgeId } from '../../game/store';
import { sfx, vibrate } from '../../game/sound';
import { tr } from '../../data/tr';
import { toast } from '../ui/toast';

/** Seri: üst üste doğrular x2, x3 … çarpan (en fazla x3). */
export const multiplier = (streak: number) => Math.min(3, 1 + Math.floor(streak / 3));

const pickOne = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

/** Doğru cevap: ses (seri arttıkça perdesi yükselir), titreşim, XP. Kazanılan XP'yi döner. */
export function rewardCorrect(streak: number, baseXp: number): number {
  sfx.place(1 + Math.min(0.6, streak * 0.08));
  sfx.success();
  vibrate(20);
  const xp = baseXp * multiplier(streak);
  if (xp > 0) useGame.getState().addXp(xp);
  return xp;
}

export function rewardWrong(hadStreak: boolean) {
  sfx.error();
  if (hadStreak) toast(tr.feedback.streakBroken);
}

export const praise = () => pickOne(tr.feedback.great);
export const almost = () => pickOne(tr.feedback.almost);

/** Sayaç artırır; eşiğe ulaşınca rozet verir. */
export function countToward(stat: string, badge: BadgeId, need: number, n = 1): number {
  const v = useGame.getState().bump(stat, n);
  if (v >= need) useGame.getState().awardBadge(badge);
  return v;
}

/**
 * Modül ilerlemesi: kilometre taşlarından oluşur (eşit pay). Her taş bir kez XP verir.
 * Yıldız: 1 taş = 1, yarısı = 2, hepsi = 3.
 */
export function makeMilestones<K extends string>(moduleId: string, list: Record<K, number>) {
  const keys = Object.keys(list) as K[];
  return (k: K) => {
    const g = useGame.getState();
    const id = `${moduleId}.${k}`;
    if (!g.claimOnce(id, list[k])) return;
    const done = keys.filter((x) => useGame.getState().claimed.includes(`${moduleId}.${x}`)).length;
    const pct = Math.round((done / keys.length) * 100);
    g.setProgress(moduleId, pct, done >= keys.length ? 3 : done * 2 >= keys.length ? 2 : 1);
  };
}

/** Hız modu rekoru: yeni rekorsa Şimşek rozeti (en az 5 doğruyla). */
export function speedRecord(key: string, score: number): boolean {
  const g = useGame.getState();
  const prev = g.records[key];
  const isNew = g.setRecord(key, score) && prev !== undefined;
  if (score >= 5 && (isNew || prev === undefined)) g.awardBadge('lightning');
  return isNew || (prev === undefined && score > 0);
}
