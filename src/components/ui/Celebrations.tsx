/** XP, seviye ve rozet kutlamaları. 1 saniyeyi geçmez, işi bölmez (tıklamayı engellemez). */
import { useEffect } from 'react';
import { useGame, type Celebration } from '../../game/store';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';
import { titleFor } from '../../game/progress';
import { IconTrophy } from './Icons';
import { Badge } from '../../game/avatars';

function Item({ c }: { c: Celebration }) {
  const dismiss = useGame((s) => s.dismissCelebration);
  useEffect(() => {
    if (c.kind === 'level') sfx.levelUp();
    if (c.kind === 'badge') sfx.success();
    const t = setTimeout(() => dismiss(c.id), c.kind === 'xp' ? 1100 : 1400);
    return () => clearTimeout(t);
  }, [c, dismiss]);
  if (c.kind === 'xp') return <div className="celeb">{tr.xpGain(c.amount)}</div>;
  if (c.kind === 'badge')
    return (
      <div className="celeb celeb-badge"><Badge id={c.badge} size={40} /><span>{tr.badges.badgeEarned}<b>{tr.badges[c.badge].name}</b></span></div>
    );
  return null;
}

export function Celebrations() {
  const list = useGame((s) => s.celebrations);
  const level = list.find((c): c is Extract<Celebration, { kind: 'level' }> => c.kind === 'level');
  return (
    <>
      <div className="celebrations" aria-live="polite">
        {list.filter((c) => c.kind !== 'level').map((c) => <Item key={c.id} c={c} />)}
      </div>
      {level && <LevelUp c={level} />}
    </>
  );
}

function LevelUp({ c }: { c: Extract<Celebration, { kind: 'level' }> }) {
  const dismiss = useGame((s) => s.dismissCelebration);
  useEffect(() => {
    sfx.levelUp();
    const t = setTimeout(() => dismiss(c.id), 1000);
    return () => clearTimeout(t);
  }, [c, dismiss]);
  return (
    <div className="levelup" aria-live="assertive">
      <div className="levelup-inner">
        <span className="levelup-trophy"><IconTrophy width={40} height={40} /></span>
        <span className="level-hex level-hex-lg num">{c.level}</span>
        <div className="display levelup-title">{tr.profile.levelUp}</div>
        {c.newTitle && <div className="levelup-sub">{tr.profile.newTitle(titleFor(c.level))}</div>}
      </div>
    </div>
  );
}
