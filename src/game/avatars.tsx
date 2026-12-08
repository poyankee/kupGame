/**
 * 12 özgün, küp temalı avatar. İzometrik küp + üzerinde sembol (maskot değil, ikon).
 */
import type { JSX } from 'react';

interface AvatarDef {
  top: string;
  left: string;
  right: string;
  glyph: (c: string) => JSX.Element;
  ink: string;
}

const g = {
  bolt: (c: string) => <path d="M34 22 L26 36 H32 L29 46 L39 31 H33 L36 22 Z" fill={c} />,
  star: (c: string) => <path d="M32 24 L34.6 30.4 L41.5 30.9 L36.2 35.3 L37.9 42 L32 38.3 L26.1 42 L27.8 35.3 L22.5 30.9 L29.4 30.4 Z" fill={c} />,
  crown: (c: string) => <path d="M23 40 L24 28 L28.5 33 L32 26 L35.5 33 L40 28 L41 40 Z" fill={c} />,
  flame: (c: string) => <path d="M32 23 C36 29 40 31 40 37 C40 42 36.4 45 32 45 C27.6 45 24 42 24 37 C24 33 27 31 28 27 C29.5 30 31 31 32 23 Z" fill={c} />,
  wave: (c: string) => <path d="M22 36 C25 31 28 31 31 36 C34 41 37 41 42 34 L42 39 C37 46 34 46 31 41 C28 36 25 36 22 41 Z" fill={c} />,
  eye: (c: string) => <g fill={c}><ellipse cx="32" cy="35" rx="9" ry="6" /><circle cx="32" cy="35" r="3" fill="#10102a" /></g>,
  diamond: (c: string) => <path d="M32 24 L41 34 L32 45 L23 34 Z" fill={c} />,
  ring: (c: string) => <circle cx="32" cy="35" r="7" fill="none" stroke={c} strokeWidth="4" />,
  arrow: (c: string) => <path d="M32 24 L41 34 H35 V45 H29 V34 H23 Z" fill={c} />,
  plus: (c: string) => <path d="M29 26 H35 V32 H41 V38 H35 V44 H29 V38 H23 V32 H29 Z" fill={c} />,
  moon: (c: string) => <path d="M36 25 A10 10 0 1 0 40 41 A8 8 0 1 1 36 25 Z" fill={c} />,
  grid: (c: string) => <g fill={c}><rect x="24" y="27" width="7" height="7" /><rect x="33" y="27" width="7" height="7" /><rect x="24" y="36" width="7" height="7" /><rect x="33" y="36" width="7" height="7" /></g>,
};

export const AVATARS: AvatarDef[] = [
  { top: '#7ff3ff', left: '#22c7e6', right: '#0a8fb3', glyph: g.bolt, ink: '#ffffff' },
  { top: '#ff9bd2', left: '#ff4fb4', right: '#b0237a', glyph: g.star, ink: '#fff36a' },
  { top: '#e4ff8a', left: '#c6ff3d', right: '#79a90f', glyph: g.crown, ink: '#2b2a6b' },
  { top: '#ffd27a', left: '#ffa11a', right: '#c16a00', glyph: g.flame, ink: '#ffffff' },
  { top: '#9ab8ff', left: '#4f7bff', right: '#2a49b8', glyph: g.wave, ink: '#7ff3ff' },
  { top: '#c9a6ff', left: '#9a5cff', right: '#6431c4', glyph: g.eye, ink: '#ffffff' },
  { top: '#8affc8', left: '#24e092', right: '#0f9a5f', glyph: g.diamond, ink: '#ffffff' },
  { top: '#ff9a9a', left: '#ff5a6a', right: '#b52637', glyph: g.ring, ink: '#ffffff' },
  { top: '#f2f2f2', left: '#c9cbe0', right: '#8b8fb5', glyph: g.arrow, ink: '#ff4fb4' },
  { top: '#59607f', left: '#3a3f5e', right: '#22263d', glyph: g.plus, ink: '#c6ff3d' },
  { top: '#fff59a', left: '#f0e442', right: '#b3a700', glyph: g.moon, ink: '#4a3fb0' },
  { top: '#7ce0ff', left: '#56b4e9', right: '#0072b2', glyph: g.grid, ink: '#ffffff' },
];

export function Avatar({ id, size = 40 }: { id: number; size?: number }) {
  const a = AVATARS[((id % AVATARS.length) + AVATARS.length) % AVATARS.length];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M32 6 L56 18 L32 30 L8 18 Z" fill={a.top} />
      <path d="M8 18 L32 30 L32 58 L8 46 Z" fill={a.left} />
      <path d="M56 18 L32 30 L32 58 L56 46 Z" fill={a.right} />
      {/* Sembol, sol yüzün paralelkenarına eşlenir */}
      <g transform="matrix(1.2 0.6 0 1.217 -18.4 -23.2) translate(32 35) scale(0.78) translate(-32 -35)">{a.glyph(a.ink)}</g>
      <path d="M32 6 L56 18 L32 30 L8 18 Z M8 18 L32 30 L32 58 L8 46 Z M56 18 L32 30 L32 58 L56 46 Z" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
