/**
 * Cihazda tutulan her şey: ayarlar, profil, XP, rozetler. Sunucu yok, kişisel veri yok.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { levelFromXp, titleIndex } from './progress';

export type Theme = 'night' | 'day';
export type BadgeId =
  | 'architect' | 'sharpEye' | 'mirrorHunter' | 'foldMaster'
  | 'ruleFinder' | 'literMaster' | 'lightning' | 'determined';

export type Celebration =
  | { kind: 'xp'; amount: number; id: number }
  | { kind: 'level'; level: number; newTitle: boolean; id: number }
  | { kind: 'badge'; badge: BadgeId; id: number };

interface GameState {
  // ayarlar
  theme: Theme;
  /** Kullanıcı temayı elle seçtiyse, sunum modu temayı değiştirmez. */
  themeChosen: boolean;
  sound: boolean;
  presentation: boolean;
  reduceMotion: boolean;
  // profil
  nickname: string;
  avatar: number;
  xp: number;
  badges: BadgeId[];
  /** Hangi modüllerin ipucu balonu görüldü. */
  tipsSeen: string[];
  /** Modül ilerlemesi 0–100 ve yıldız 0–3. */
  progress: Record<string, { pct: number; stars: number }>;
  /** Tek seferlik XP ödülleri (ör. "ilk kayıt"). */
  claimed: string[];

  // geçici (kaydedilmez)
  celebrations: Celebration[];

  setTheme: (t: Theme) => void;
  toggleSound: () => void;
  setPresentation: (on: boolean) => void;
  setReduceMotion: (on: boolean) => void;
  setProfile: (nickname: string, avatar: number) => void;
  addXp: (amount: number) => void;
  /** Aynı anahtar için yalnızca bir kez XP verir. */
  claimOnce: (key: string, amount: number) => boolean;
  awardBadge: (b: BadgeId) => void;
  markTipsSeen: (id: string) => void;
  setProgress: (id: string, pct: number, stars?: number) => void;
  dismissCelebration: (id: number) => void;
}

let celebId = 1;

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      theme: 'night',
      themeChosen: false,
      sound: true,
      presentation: false,
      reduceMotion: false,
      nickname: '',
      avatar: 0,
      xp: 0,
      badges: [],
      tipsSeen: [],
      progress: {},
      claimed: [],
      celebrations: [],

      setTheme: (theme) => set({ theme, themeChosen: true }),
      toggleSound: () => set({ sound: !get().sound }),
      setPresentation: (presentation) =>
        set((s) => ({
          presentation,
          // Sunumda gündüz teması (projeksiyonda koyu tema soluk görünür)
          theme: s.themeChosen ? s.theme : presentation ? 'day' : 'night',
        })),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      setProfile: (nickname, avatar) => set({ nickname: nickname.trim().slice(0, 20), avatar }),
      addXp: (amount) => {
        const before = get().xp;
        const after = before + amount;
        const lb = levelFromXp(before), la = levelFromXp(after);
        const celebs: Celebration[] = [{ kind: 'xp', amount, id: celebId++ }];
        if (la > lb) celebs.push({ kind: 'level', level: la, newTitle: titleIndex(la) > titleIndex(lb), id: celebId++ });
        set((s) => ({ xp: after, celebrations: [...s.celebrations, ...celebs].slice(-4) }));
      },
      claimOnce: (key, amount) => {
        if (get().claimed.includes(key)) return false;
        set((s) => ({ claimed: [...s.claimed, key] }));
        get().addXp(amount);
        return true;
      },
      awardBadge: (b) => {
        if (get().badges.includes(b)) return;
        set((s) => ({ badges: [...s.badges, b], celebrations: [...s.celebrations, { kind: 'badge' as const, badge: b, id: celebId++ }].slice(-4) }));
      },
      markTipsSeen: (id) => set((s) => ({ tipsSeen: s.tipsSeen.includes(id) ? s.tipsSeen : [...s.tipsSeen, id] })),
      setProgress: (id, pct, stars) =>
        set((s) => {
          const prev = s.progress[id] ?? { pct: 0, stars: 0 };
          return { progress: { ...s.progress, [id]: { pct: Math.max(prev.pct, pct), stars: Math.max(prev.stars, stars ?? 0) } } };
        }),
      dismissCelebration: (id) => set((s) => ({ celebrations: s.celebrations.filter((c) => c.id !== id) })),
    }),
    {
      name: 'kup.game.v1',
      partialize: ({ celebrations: _c, ...rest }) => rest,
    },
  ),
);
