/** Küp kaplamaları: yalnızca görünüş. Renkler (Okabe-Ito) korunur; kaplama dokuyu/parlaklığı değiştirir. */
import type { BadgeId } from './store';

export type SkinId = 'classic' | 'neon' | 'wood' | 'candy' | 'ice' | 'lava' | 'galaxy' | 'gold';
export type Unlock = { level: number } | { badge: BadgeId } | null;

export const SKINS: { id: SkinId; unlock: Unlock }[] = [
  { id: 'classic', unlock: null },
  { id: 'wood', unlock: { badge: 'architect' } },
  { id: 'neon', unlock: { level: 3 } },
  { id: 'candy', unlock: { level: 5 } },
  { id: 'ice', unlock: { badge: 'foldMaster' } },
  { id: 'lava', unlock: { badge: 'lightning' } },
  { id: 'galaxy', unlock: { badge: 'determined' } },
  { id: 'gold', unlock: { level: 8 } },
];

export function isUnlocked(u: Unlock, level: number, badges: readonly BadgeId[]): boolean {
  if (!u) return true;
  return 'level' in u ? level >= u.level : badges.includes(u.badge);
}

export const asSkin = (s: string): SkinId => (SKINS.some((k) => k.id === s) ? (s as SkinId) : 'classic');
