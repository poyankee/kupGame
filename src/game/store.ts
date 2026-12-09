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

export interface TestRecord {
  at: number;
  seed: string;
  score: number;
  max: number;
  /** kazanım → [doğru puan, toplam puan] */
  per: Record<string, [number, number]>;
}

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
  /** Sayaçlar (ör. doğru görünüm sayısı). */
  stats: Record<string, number>;
  /** Kişisel rekorlar (hız modu vb.). */
  records: Record<string, number>;
  /** Günün Yapısı: çözülen günler (YYYY-AA-GG), en fazla son 60. */
  dailyDone: string[];
  /** Test geçmişi (en fazla son 30). */
  tests: TestRecord[];
  /** Küp kaplaması. */
  skin: string;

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
  /** Sayacı artırır, yeni değeri döner. */
  bump: (key: string, n?: number) => number;
  resetStat: (key: string) => void;
  /** Daha büyükse rekoru yazar; yeni rekorsa true. */
  setRecord: (key: string, value: number) => boolean;
  markDaily: (date: string) => void;
  addTest: (t: TestRecord) => void;
  setSkin: (skin: string) => void;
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
      stats: {},
      records: {},
      dailyDone: [],
      tests: [],
      skin: 'classic',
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
      bump: (key, n = 1) => {
        const v = (get().stats[key] ?? 0) + n;
        set((s) => ({ stats: { ...s.stats, [key]: v } }));
        return v;
      },
      resetStat: (key) => set((s) => ({ stats: { ...s.stats, [key]: 0 } })),
      setRecord: (key, value) => {
        const prev = get().records[key];
        if (prev !== undefined && value <= prev) return false;
        set((s) => ({ records: { ...s.records, [key]: value } }));
        return prev !== undefined || value > 0;
      },
      markDaily: (date) => set((s) => ({ dailyDone: s.dailyDone.includes(date) ? s.dailyDone : [...s.dailyDone, date].slice(-60) })),
      addTest: (t) => set((s) => ({ tests: [...s.tests, t].slice(-30) })),
      setSkin: (skin) => set({ skin }),
    }),
    {
      name: 'kup.game.v1',
      // Yeni alanlar eski kayıtlara varsayılan değerleriyle eklenir (persist sığ birleştirme yapar).
      partialize: ({ celebrations: _c, ...rest }) => rest,
    },
  ),
);
