/**
 * Kısa ses efektleri — Web Audio ile sentezlenir, dosya yok.
 * Ses ayarı kapalıysa hiçbir şey çalmaz.
 */
import { useGame } from './store';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!useGame.getState().sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const gn = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gn.gain.setValueAtTime(0.0001, t0);
  gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(gn).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** Küp yerine oturdu. pitch: seri arttıkça yükselir (1 = temel). */
  place: (pitch = 1) => {
    tone(520 * pitch, 0.07, 'triangle', 0.25, 380 * pitch);
    tone(1400 * pitch, 0.03, 'square', 0.04);
  },
  remove: () => tone(420, 0.1, 'sine', 0.2, 180),
  paint: () => tone(880, 0.06, 'sine', 0.15, 1100),
  ui: () => tone(660, 0.035, 'triangle', 0.12),
  whoosh: () => tone(300, 0.18, 'sine', 0.06, 700),
  error: () => tone(200, 0.12, 'square', 0.06, 150),
  success: () => {
    [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.18, undefined, i * 0.07));
  },
  levelUp: () => {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.08, undefined, i * 0.08));
  },
};

export function vibrate(ms = 30) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* desteklenmiyor */
  }
}
