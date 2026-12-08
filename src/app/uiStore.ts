import { create } from 'zustand';

interface UiState {
  /** Üst çubuktaki "?" her basıldığında artar; açık modül ipucu balonunu gösterir. */
  helpTick: number;
  requestHelp: () => void;
  profileOpen: boolean;
  setProfileOpen: (v: boolean) => void;
}

export const useUi = create<UiState>((set) => ({
  helpTick: 0,
  requestHelp: () => set((s) => ({ helpTick: s.helpTick + 1 })),
  profileOpen: false,
  setProfileOpen: (profileOpen) => set({ profileOpen }),
}));
