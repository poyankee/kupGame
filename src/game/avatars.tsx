/** 12 soyut küp avatarı ve 8 rozet (Color Pop paketi, özgün, yüz/maskot yok). */
import type { JSX } from 'react';
import type { BadgeId } from './store';
import { IconBolt, IconCalendar, IconCube, IconDrop, IconEye, IconGrid, IconNet, IconRotL } from '../components/ui/Icons';

// Anahtara (dosya adına) göre sırala: küçük SVG'ler data: URL olarak gömülebildiği için URL'e göre değil.
const avatarUrls = Object.entries(
  import.meta.glob('../assets/avatars/avatar-*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);

export const AVATAR_COUNT = 12;

export function Avatar({ id, size = 40 }: { id: number; size?: number }) {
  const i = ((id % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  return <img src={avatarUrls[i]} width={size} height={size} alt="" draggable={false} style={{ display: 'block' }} />;
}

const badgeUrls = import.meta.glob('../assets/badges/badge-*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const badgeFile = (name: string) => badgeUrls[`../assets/badges/badge-${name}.svg`];

/** Her rozetin dosyası ve ortasındaki sembol (rozetler aynı altıgeni paylaştığı için sembol ayırt ettirir). */
const BADGES: Record<BadgeId, { file: string; icon: (p: { width: number; height: number }) => JSX.Element }> = {
  architect: { file: 'architect', icon: IconCube },
  sharpEye: { file: 'sharp-eye', icon: IconEye },
  mirrorHunter: { file: 'mirror-hunter', icon: IconRotL },
  foldMaster: { file: 'folding-master', icon: IconNet },
  ruleFinder: { file: 'rule-seeker', icon: IconGrid },
  literMaster: { file: 'liter-master', icon: IconDrop },
  lightning: { file: 'lightning', icon: IconBolt },
  determined: { file: 'steady', icon: IconCalendar },
};

export function Badge({ id, size = 56, locked = false }: { id: BadgeId; size?: number; locked?: boolean }) {
  const b = BADGES[id];
  const I = b.icon;
  const s = Math.round(size * 0.34);
  return (
    <span className={`badge-art ${locked ? 'is-locked' : ''}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={badgeFile(b.file)} width={size} height={size} alt="" draggable={false} />
      <span className="badge-glyph"><I width={s} height={s} /></span>
    </span>
  );
}
