/** M1 Küp Atölyesi durumu. Mevcut yapı ve ayarlar cihazda saklanır (sayfa yenilense de kaybolmaz). */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  addVoxel, emptyChange, emptyStructure, paintVoxel, removeVoxel, resize, rotateY, settle,
  GRID_DEFAULT, type Cell3, type Change, type Structure,
} from '../../core/voxel';
import type { ViewDir } from '../../core/views';

export type Tool = 'add' | 'remove' | 'paint' | 'orbit';
export type CameraTarget = ViewDir | 'iso';
export type PhotoBg = 'theme' | 'sunset' | 'mint' | 'space' | 'transparent';
export type PhotoLight = 'soft' | 'studio' | 'dramatic';

const HISTORY_MAX = 100;

interface WorkshopState {
  structure: Structure;
  past: Structure[];
  future: Structure[];
  /** Son değişiklik (animasyon için); seq her değişiklikte artar. */
  change: { seq: number; change: Change };
  tool: Tool;
  color: number;
  gravity: boolean;
  colored: boolean;
  countedTop: boolean;
  showBack: boolean;
  showBottom: boolean;
  hideViews: boolean;
  /** Gizli görünüm modunda açılmış kartlar. */
  revealed: ViewDir[];
  /** Kamera komutu (seq ile). */
  camera: { target: CameraTarget; seq: number };
  /** Kameranın şu an hazır bir görünümde (ortografik) olup olmadığı. */
  activeView: CameraTarget | null;
  cursor: { x: number; z: number } | null;
  photo: { open: boolean; bg: PhotoBg; light: PhotoLight };

  setTool: (t: Tool) => void;
  setColor: (c: number) => void;
  add: (target: Cell3) => boolean;
  remove: (c: Cell3) => boolean;
  paint: (c: Cell3) => boolean;
  undo: () => void;
  redo: () => void;
  clear: () => void;
  rotate: (dir: 1 | -1) => void;
  setGravity: (on: boolean) => void;
  setGridSize: (n: number) => void;
  load: (s: Structure, gravity?: boolean) => void;
  set: (p: Partial<Pick<WorkshopState, 'colored' | 'countedTop' | 'showBack' | 'showBottom' | 'hideViews' | 'cursor'>>) => void;
  reveal: (d: ViewDir) => void;
  flyTo: (t: CameraTarget) => void;
  setActiveView: (t: CameraTarget | null) => void;
  setPhoto: (p: Partial<WorkshopState['photo']>) => void;
}

export const useWorkshop = create<WorkshopState>()(
  persist(
    (set, get) => {
      let seq = 1;
      const commit = (structure: Structure, change: Change) =>
        set((s) => ({
          structure,
          past: [...s.past, s.structure].slice(-HISTORY_MAX),
          future: [],
          change: { seq: seq++, change },
          revealed: [],
        }));
      return {
        structure: emptyStructure(),
        past: [],
        future: [],
        change: { seq: 0, change: emptyChange() },
        tool: 'add',
        color: 1,
        gravity: true,
        colored: false,
        countedTop: false,
        showBack: false,
        showBottom: false,
        hideViews: false,
        revealed: [],
        camera: { target: 'iso', seq: 0 },
        activeView: null,
        cursor: null,
        photo: { open: false, bg: 'theme', light: 'soft' },

        setTool: (tool) => set({ tool }),
        setColor: (color) => set({ color }),
        add: (target) => {
          const r = addVoxel(get().structure, target, get().color, get().gravity);
          if (!r) return false;
          commit(r.structure, r.change);
          return true;
        },
        remove: (c) => {
          const r = removeVoxel(get().structure, c, get().gravity);
          if (!r) return false;
          commit(r.structure, r.change);
          return true;
        },
        paint: (c) => {
          const r = paintVoxel(get().structure, c, get().color);
          if (!r) return false;
          commit(r.structure, r.change);
          return true;
        },
        undo: () => {
          const { past, structure, future } = get();
          if (!past.length) return;
          set({ structure: past[past.length - 1], past: past.slice(0, -1), future: [structure, ...future], change: { seq: seq++, change: emptyChange() } });
        },
        redo: () => {
          const { past, structure, future } = get();
          if (!future.length) return;
          set({ structure: future[0], future: future.slice(1), past: [...past, structure], change: { seq: seq++, change: emptyChange() } });
        },
        clear: () => {
          const s = get().structure;
          if (!s.voxels.length) return;
          commit({ ...s, voxels: [] }, { ...emptyChange(), removed: s.voxels });
        },
        rotate: (dir) => commit(rotateY(get().structure, dir), emptyChange()),
        setGravity: (on) => {
          set({ gravity: on });
          if (on) {
            const r = settle(get().structure);
            if (r.change.moved.length) commit(r.structure, r.change);
          }
        },
        setGridSize: (n) => {
          const s = get().structure;
          if (n === s.w && n === s.d) return;
          commit(resize(s, n, n), emptyChange());
          set({ cursor: null });
        },
        load: (structure, gravity) => {
          commit(structure, { ...emptyChange(), added: structure.voxels });
          if (gravity !== undefined) set({ gravity });
        },
        set: (p) => set(p.hideViews !== undefined ? { ...p, revealed: [] } : p),
        reveal: (d) => set((s) => ({ revealed: s.revealed.includes(d) ? s.revealed.filter((x) => x !== d) : [...s.revealed, d] })),
        flyTo: (target) => set((s) => ({ camera: { target, seq: s.camera.seq + 1 } })),
        setActiveView: (activeView) => set({ activeView }),
        setPhoto: (p) => set((s) => ({ photo: { ...s.photo, ...p } })),
      };
    },
    {
      name: 'kup.workshop.v1',
      partialize: (s) => ({
        structure: s.structure, color: s.color, gravity: s.gravity, colored: s.colored, countedTop: s.countedTop,
        showBack: s.showBack, showBottom: s.showBottom,
      }),
    },
  ),
);

export const DEFAULT_GRID = GRID_DEFAULT;
