/**
 * İkonlar. Çoğu Color Pop paketinden (packIcons.ts) gelir; pakette olmayanlar burada çizildi.
 * Hepsi 24×24, currentColor, aynı çizgi kalınlığında.
 */
import type { JSX, SVGProps } from 'react';
import { PACK_ICONS } from './packIcons';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.25,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
});

const pack = (name: string): ((p: P) => JSX.Element) => {
  const C = (p: P) => <svg {...base(p)} dangerouslySetInnerHTML={{ __html: PACK_ICONS[name] }} />;
  C.displayName = `Icon(${name})`;
  return C;
};

export const IconHome = pack('home');
export const IconSun = pack('sun');
export const IconMoon = pack('moon');
export const IconSoundOn = pack('sound-on');
export const IconSoundOff = pack('sound-off');
export const IconFullscreen = pack('fullscreen');
export const IconHelp = pack('help');
export const IconPresent = pack('presentation');
export const IconPlus = pack('add');
export const IconBrush = pack('paint');
export const IconOrbit = pack('rotate');
export const IconUndo = pack('undo');
export const IconRedo = pack('redo');
export const IconTrash = pack('delete');
export const IconSave = pack('save');
export const IconShare = pack('share');
export const IconCamera = pack('camera');
export const IconGear = pack('settings');
export const IconSliders = pack('settings');
export const IconEye = pack('eye');
export const IconClose = pack('close');
export const IconCheck = pack('check');
export const IconLock = pack('lock');
export const IconFolder = pack('folder');
export const IconCube = pack('cube');
export const IconTarget = pack('target');
export const IconLayers = pack('layers');
export const IconDrop = pack('drop');
export const IconBox = pack('box');
export const IconSearch = pack('search');
export const IconBolt = pack('bolt');
export const IconTeacher = pack('graduation');
export const IconCalendar = pack('calendar');
export const IconGravity = pack('gravity');

export const IconIso = IconCube;
export const IconTrophy = pack('trophy');
export const IconTimer = pack('timer');
export const IconBulb = pack('bulb');
export const IconPlay = pack('play');
export const IconPause = pack('pause');
export const IconQr = pack('qr');
export const IconPrinter = pack('printer');
export const IconGrid = pack('grid');
export const IconFaucet = pack('faucet');
export const IconWater = pack('water');
export const IconMenu = pack('menu');

// Pakette olmayanlar
export const IconExitFullscreen = (p: P) => (<svg {...base(p)}><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" /></svg>);
export const IconCopy = (p: P) => (<svg {...base(p)}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h9" /></svg>);
export const IconMinus = (p: P) => (<svg {...base(p)}><path d="M5 12h14" /></svg>);
export const IconRotL = (p: P) => (<svg {...base(p)}><path d="M4 12a8 8 0 1 0 2.3-5.7" /><path d="M4 3v5h5" /></svg>);
export const IconRotR = (p: P) => (<svg {...base(p)}><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 3v5h-5" /></svg>);
export const IconEyeOff = (p: P) => (<svg {...base(p)}><path d="M3 3l18 18" /><path d="M10.6 5.6A10 10 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17 17 0 0 1-3 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.5 6.5 10 6.5c1.6 0 3-.4 4.3-1" /></svg>);
export const IconStar = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}><path d="M12 3.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.7l-5.4 3 1.2-6-4.5-4.2 6.1-.7z" /></svg>
);
export const IconNet = (p: P) => (<svg {...base(p)}><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /><path d="M9 9h6v6H9z" /></svg>);
