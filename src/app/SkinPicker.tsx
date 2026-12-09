/** Profil → Kaplamalar: önizlemeli kaplama seçimi. Kilitliler nasıl açılacağını söyler. */
import { useEffect, useRef } from 'react';
import { useGame } from '../game/store';
import { SKINS, asSkin, isUnlocked, type SkinId } from '../game/skins';
import { SKIN_SPECS, drawSkinCanvas } from '../components/three/skinMaterial';
import { edgeTexture } from '../components/three/cubeMaterial';
import { PALETTE } from '../theme/palette';
import { IconLock } from '../components/ui/Icons';
import { tr } from '../data/tr';

function Swatch({ skin }: { skin: SkinId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const n = c.width;
    const spec = SKIN_SPECS[skin];
    const src = spec.map ? drawSkinCanvas(spec.map) : (edgeTexture().image as HTMLCanvasElement);
    const half = n / 2;
    [PALETTE[0], PALETTE[1], PALETTE[2], PALETTE[4]].forEach((col, i) => {
      const x = (i % 2) * half, y = Math.floor(i / 2) * half;
      g.drawImage(src, x, y, half, half);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = col;
      g.fillRect(x, y, half, half);
      g.globalCompositeOperation = 'source-over';
      if (spec.emissiveMap) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = Math.min(1, spec.emissiveIntensity ?? 1) * 0.8;
        const em = drawSkinCanvas(spec.emissiveMap);
        const tint = document.createElement('canvas');
        tint.width = tint.height = em.width;
        const tg = tint.getContext('2d')!;
        tg.drawImage(em, 0, 0);
        tg.globalCompositeOperation = 'multiply';
        tg.fillStyle = spec.emissive ?? '#fff';
        tg.fillRect(0, 0, em.width, em.height);
        g.drawImage(tint, x, y, half, half);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
    });
  }, [skin]);
  return <canvas ref={ref} width={96} height={96} className="skin-swatch" aria-hidden="true" />;
}

export function SkinPicker({ level }: { level: number }) {
  const badges = useGame((s) => s.badges);
  const cur = asSkin(useGame((s) => s.skin));
  const setSkin = useGame((s) => s.setSkin);
  return (
    <>
      <p className="hint">{tr.profile.skinsIntro}</p>
      <div className="skin-grid" role="radiogroup" aria-label={tr.profile.tabs.skins}>
        {SKINS.map(({ id, unlock }) => {
          const open = isUnlocked(unlock, level, badges);
          const why = !unlock ? '' : 'level' in unlock ? tr.profile.skinLevel(unlock.level) : tr.profile.skinBadge(tr.badges[unlock.badge].name);
          return (
            <button key={id} role="radio" aria-checked={cur === id} disabled={!open} className={`skin-opt ${cur === id ? 'on' : ''} ${open ? '' : 'is-locked'}`}
              onClick={() => setSkin(id)} title={open ? tr.profile.skins[id] : why}>
              <span className="skin-swatch-wrap"><Swatch skin={id} />{!open && <IconLock className="skin-lock" />}</span>
              <span className="skin-name">{tr.profile.skins[id]}</span>
              <span className="skin-why">{open ? (cur === id ? tr.profile.skinOn : '') : why}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
