import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useGame } from '../game/store';
import { useUi } from './uiStore';
import { tr } from '../data/tr';
import { Avatar } from '../game/avatars';
import { levelProgress, titleFor } from '../game/progress';
import { sfx } from '../game/sound';
import {
  IconExitFullscreen, IconFullscreen, IconHelp, IconHome, IconMoon, IconPresent, IconSoundOff, IconSoundOn, IconSun,
} from '../components/ui/Icons';

export function TopBar() {
  const { theme, setTheme, sound, toggleSound, presentation, setPresentation, nickname, avatar, xp } = useGame();
  const requestHelp = useUi((s) => s.requestHelp);
  const setProfileOpen = useUi((s) => s.setProfileOpen);
  const loc = useLocation();
  const [fs, setFs] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const lp = levelProgress(xp);
  const isHome = loc.pathname === '/';

  const toggleFs = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link to="/" className="brand" aria-label={tr.topbar.home} onClick={() => sfx.ui()}>
          <span className="brand-cube" aria-hidden="true"><i /><i /><i /></span>
          <span className="display brand-name">{tr.appName}</span>
        </Link>
        {!isHome && (
          <Link to="/" className="btn btn-sm home-pill" title={tr.topbar.home} onClick={() => sfx.ui()}>
            <IconHome /><span className="home-pill-label">{tr.topbar.home}</span>
          </Link>
        )}
      </div>

      <button className="profile-pill" onClick={() => setProfileOpen(true)} aria-label={tr.topbar.profile} title={tr.topbar.profile}>
        <Avatar id={avatar} size={presentation ? 46 : 36} />
        <span className="profile-meta">
          <span className="profile-name">{nickname || tr.profile.titles[0]}</span>
          <span className="profile-level">
            <b className="num">{lp.level}</b>
            <span className="profile-title">{titleFor(lp.level)}</span>
          </span>
        </span>
        <span className="profile-xp">
          <span className="num profile-xp-text">{tr.profile.xp(lp.cur, lp.need)}</span>
          <span className="xpbar" aria-hidden="true">
            <i style={{ width: `${Math.round(lp.ratio * 100)}%` }} />
          </span>
        </span>
      </button>

      <nav className="topbar-right" aria-label="Ayarlar">
        <button className="btn btn-icon" onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}
          aria-label={theme === 'night' ? tr.topbar.themeToDay : tr.topbar.themeToNight}
          title={theme === 'night' ? tr.topbar.themeToDay : tr.topbar.themeToNight}>
          {theme === 'night' ? <IconSun /> : <IconMoon />}
        </button>
        <button className={`btn btn-icon ${sound ? '' : 'btn-pink'}`} onClick={toggleSound}
          aria-label={sound ? tr.topbar.soundOn : tr.topbar.soundOff} title={sound ? tr.topbar.soundOn : tr.topbar.soundOff}
          aria-pressed={!sound}>
          {sound ? <IconSoundOn /> : <IconSoundOff />}
        </button>
        <button className="btn btn-icon hide-xs" onClick={toggleFs} aria-label={fs ? tr.topbar.exitFullscreen : tr.topbar.fullscreen}
          title={fs ? tr.topbar.exitFullscreen : tr.topbar.fullscreen}>
          {fs ? <IconExitFullscreen /> : <IconFullscreen />}
        </button>
        <button className="btn btn-icon" onClick={requestHelp} aria-label={tr.topbar.help} title={tr.topbar.help} disabled={isHome}>
          <IconHelp />
        </button>
        <button className={`btn btn-icon hide-xs ${presentation ? 'btn-primary' : ''}`} onClick={() => setPresentation(!presentation)}
          aria-pressed={presentation}
          aria-label={presentation ? tr.topbar.exitPresentation : tr.topbar.presentation}
          title={presentation ? tr.topbar.exitPresentation : tr.topbar.presentation}>
          <IconPresent />
        </button>
      </nav>
    </header>
  );
}
