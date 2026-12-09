import { useState } from 'react';
import { Modal } from '../components/ui/Modal';
import { useGame, type BadgeId } from '../game/store';
import { useUi } from './uiStore';
import { tr } from '../data/tr';
import { AVATAR_COUNT, Avatar, Badge } from '../game/avatars';
import { SkinPicker } from './SkinPicker';
import { TITLE_STARTS, levelProgress, titleFor, titleIndex } from '../game/progress';

const ALL_BADGES: BadgeId[] = ['architect', 'sharpEye', 'mirrorHunter', 'foldMaster', 'ruleFinder', 'literMaster', 'lightning', 'determined'];
type Tab = 'avatars' | 'skins' | 'badges' | 'titles';

export function ProfileModal() {
  const g = useGame();
  const close = () => useUi.getState().setProfileOpen(false);
  const [name, setName] = useState(g.nickname);
  const [av, setAv] = useState(g.avatar);
  const [tab, setTab] = useState<Tab>('avatars');
  const lp = levelProgress(g.xp);
  const curTitle = titleIndex(lp.level);
  return (
    <Modal
      title={tr.profile.title}
      onClose={close}
      actions={<button className="btn btn-primary" onClick={() => { g.setProfile(name, av); close(); }}>{tr.profile.save}</button>}
    >
      <div className="profile-head">
        <span className="profile-head-avatar"><Avatar id={av} size={76} /></span>
        <div className="profile-head-body">
          <div className="display profile-head-name">{name || tr.profile.titles[0]}</div>
          <div className="profile-head-meta">
            <span className="level-hex num">{lp.level}</span>
            <span className="chip chip-accent">{titleFor(lp.level)}</span>
            <span className="num hint">{tr.profile.xp(lp.cur, lp.need)}</span>
          </div>
          <div className="xpbar xpbar-lg"><i style={{ width: `${Math.round(lp.ratio * 100)}%` }} /></div>
        </div>
      </div>
      <div className="field">
        <label htmlFor="nick">{tr.profile.nickname}</label>
        <input id="nick" className="input" value={name} maxLength={20} placeholder={tr.profile.nicknamePlaceholder}
          onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <p className="hint hint-warn">{tr.profile.nicknameWarning}</p>
      </div>

      <div className="tabs" role="tablist">
        {(['avatars', 'skins', 'badges', 'titles'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
            {tr.profile.tabs[t]}
          </button>
        ))}
      </div>

      {tab === 'avatars' && (
        <div className="avatar-grid" role="radiogroup" aria-label={tr.profile.avatar}>
          {Array.from({ length: AVATAR_COUNT }, (_, i) => (
            <button key={i} role="radio" aria-checked={av === i} className={`avatar-opt ${av === i ? 'on' : ''}`} onClick={() => setAv(i)}
              aria-label={`${tr.profile.avatar} ${i + 1}`}>
              <Avatar id={i} size={52} />
            </button>
          ))}
        </div>
      )}

      {tab === 'skins' && <SkinPicker level={lp.level} />}

      {tab === 'badges' && (
        <>
          <div className="badge-grid">
            {ALL_BADGES.map((b) => {
              const has = g.badges.includes(b);
              return (
                <div key={b} className={`badge ${has ? 'on' : ''}`} title={tr.badges[b].text}>
                  <Badge id={b} size={60} locked={!has} />
                  <span className="badge-name">{tr.badges[b].name}</span>
                  <span className="badge-text">{tr.badges[b].text}</span>
                </div>
              );
            })}
          </div>
          {g.badges.length === 0 && <p className="hint">{tr.profile.noBadges}</p>}
        </>
      )}

      {tab === 'titles' && (
        <ol className="title-list">
          {tr.profile.titles.map((t, i) => (
            <li key={t} className={`title-row ${i === curTitle ? 'on' : ''} ${i > curTitle ? 'is-locked' : ''}`}>
              <span className="level-hex num">{TITLE_STARTS[i]}</span>
              <span className="title-name display">{t}</span>
              <span className="hint num">{tr.profile.titleRange(TITLE_STARTS[i], TITLE_STARTS[i + 1] ? TITLE_STARTS[i + 1] - 1 : null)}</span>
              {i === curTitle && <span className="chip chip-accent">{tr.profile.current}</span>}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
