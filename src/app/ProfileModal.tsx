import { useState } from 'react';
import { Modal } from '../components/ui/Modal';
import { useGame, type BadgeId } from '../game/store';
import { useUi } from './uiStore';
import { tr } from '../data/tr';
import { AVATARS, Avatar } from '../game/avatars';
import { levelProgress, titleFor } from '../game/progress';
import { IconStar } from '../components/ui/Icons';

const ALL_BADGES: BadgeId[] = ['architect', 'sharpEye', 'mirrorHunter', 'foldMaster', 'ruleFinder', 'literMaster', 'lightning', 'determined'];

export function ProfileModal() {
  const g = useGame();
  const close = () => useUi.getState().setProfileOpen(false);
  const [name, setName] = useState(g.nickname);
  const [av, setAv] = useState(g.avatar);
  const lp = levelProgress(g.xp);
  return (
    <Modal
      title={tr.profile.title}
      onClose={close}
      actions={<button className="btn btn-primary" onClick={() => { g.setProfile(name, av); close(); }}>{tr.profile.save}</button>}
    >
      <div className="profile-head">
        <Avatar id={av} size={72} />
        <div>
          <div className="display" style={{ fontSize: 'var(--text-xl)' }}>{name || tr.profile.titles[0]}</div>
          <div className="hint">{tr.profile.level(lp.level)} · {titleFor(lp.level)} · {tr.profile.xp(lp.cur, lp.need)}</div>
          <div className="xpbar xpbar-lg"><i style={{ width: `${Math.round(lp.ratio * 100)}%` }} /></div>
        </div>
      </div>
      <div className="field">
        <label htmlFor="nick">{tr.profile.nickname}</label>
        <input id="nick" className="input" value={name} maxLength={20} placeholder={tr.profile.nicknamePlaceholder}
          onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <p className="hint hint-warn">{tr.profile.nicknameWarning}</p>
      </div>
      <div className="field">
        <label>{tr.profile.avatar}</label>
        <div className="avatar-grid" role="radiogroup" aria-label={tr.profile.avatar}>
          {AVATARS.map((_, i) => (
            <button key={i} role="radio" aria-checked={av === i} className={`avatar-opt ${av === i ? 'on' : ''}`} onClick={() => setAv(i)}
              aria-label={`${tr.profile.avatar} ${i + 1}`}>
              <Avatar id={i} size={44} />
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>{tr.profile.badges}</label>
        <div className="badge-grid">
          {ALL_BADGES.map((b) => {
            const has = g.badges.includes(b);
            return (
              <div key={b} className={`badge ${has ? 'on' : ''}`} title={tr.badges[b].text}>
                <IconStar filled={has} width={20} height={20} />
                <span>{tr.badges[b].name}</span>
              </div>
            );
          })}
        </div>
        {g.badges.length === 0 && <p className="hint">{tr.profile.noBadges}</p>}
      </div>
    </Modal>
  );
}
