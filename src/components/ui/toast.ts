import { create } from 'zustand';

export interface ToastMsg { id: number; text: string; tone: 'info' | 'good' | 'bad' }
interface ToastState { toasts: ToastMsg[]; push: (text: string, tone?: ToastMsg['tone']) => void; remove: (id: number) => void }
let n = 1;
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (text, tone = 'info') => {
    const id = n++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600);
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
export const toast = (text: string, tone?: ToastMsg['tone']) => useToasts.getState().push(text, tone);
