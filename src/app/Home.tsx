import { Link } from 'react-router-dom';
import { useGame } from '../game/store';
import { tr } from '../data/tr';
import { HomeCubes } from './HomeCubes';
import { hasWebGL } from './webgl';
import { sfx } from '../game/sound';
import {
  IconBox, IconCalendar, IconCube, IconDrop, IconLayers, IconLock, IconNet, IconSearch, IconStar, IconTarget, IconTeacher,
} from '../components/ui/Icons';
import type { JSX } from 'react';

interface ModuleCard {
  id: 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
  to?: string;
  icon: (p: { width?: number; height?: number }) => JSX.Element;
  hue: string;
}

const MODULES: ModuleCard[] = [
  { id: 'm1', to: '/atolye', icon: IconCube, hue: 'cyan' },
  { id: 'm2', icon: IconSearch, hue: 'pink' },
  { id: 'm3', icon: IconNet, hue: 'lime' },
  { id: 'm4', icon: IconBox, hue: 'orange' },
  { id: 'm5', icon: IconLayers, hue: 'violet' },
  { id: 'm6', icon: IconDrop, hue: 'blue' },
];

function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n}/3`}>
      {[0, 1, 2].map((i) => <IconStar key={i} filled={i < n} width={18} height={18} />)}
    </span>
  );
}

export function Home() {
  const nickname = useGame((s) => s.nickname);
  const progress = useGame((s) => s.progress);
  const webgl = hasWebGL();
  return (
    <div className="home">
      <div className="home-inner">
        <section className="hero">
          <div className="hero-text">
            <h1 className="hero-title">{nickname ? tr.home.hello(nickname) : tr.home.helloAnon}</h1>
            <p className="hero-sub">{tr.home.subtitle}</p>
          </div>
          <div className="hero-cubes" aria-hidden="true">{webgl && <HomeCubes />}</div>
        </section>

        <section aria-label={tr.home.modulesTitle} className="module-grid">
          {MODULES.map((m, i) => {
            const t = tr.modules[m.id];
            const p = progress[m.id] ?? { pct: 0, stars: 0 };
            const I = m.icon;
            const inner = (
              <>
                <div className="mc-top">
                  <span className="mc-num display">{i + 1}</span>
                  <span className="chip mc-tag">{t.tag}</span>
                </div>
                <div className="mc-icon"><I width={44} height={44} /></div>
                <h2 className="mc-title">{t.title}</h2>
                <p className="mc-text">{t.text}</p>
                <div className="mc-foot">
                  {m.to ? (
                    <>
                      <Stars n={p.stars} />
                      <span className="mc-progress" aria-label={tr.home.progress(p.pct)}>
                        <i style={{ width: `${p.pct}%` }} />
                      </span>
                      <span className="mc-pct">{tr.home.progress(p.pct)}</span>
                    </>
                  ) : (
                    <span className="chip"><IconLock width={14} height={14} />{tr.home.soon}</span>
                  )}
                </div>
              </>
            );
            return m.to ? (
              <Link key={m.id} to={m.to} className={`module-card hue-${m.hue}`} onClick={() => sfx.ui()}>{inner}</Link>
            ) : (
              <div key={m.id} className={`module-card hue-${m.hue} is-locked`} aria-disabled="true" title={tr.home.locked}>{inner}</div>
            );
          })}
        </section>

        <section className="extra-grid">
          <div className="extra-card daily is-locked" title={tr.home.locked}>
            <IconCalendar width={36} height={36} />
            <div><h2>{tr.home.dailyTitle}</h2><p>{tr.home.dailyText}</p></div>
            <span className="chip"><IconLock width={14} height={14} />{tr.home.soon}</span>
          </div>
          <div className="extra-card quiz is-locked" title={tr.home.locked}>
            <IconTarget width={36} height={36} />
            <div><h2>{tr.home.quizTitle}</h2><p>{tr.home.quizText}</p></div>
            <span className="chip"><IconLock width={14} height={14} />{tr.home.soon}</span>
          </div>
          <div className="extra-card teacher is-locked" title={tr.home.locked}>
            <IconTeacher width={36} height={36} />
            <div><h2>{tr.home.teacherTitle}</h2><p>{tr.home.teacherText}</p></div>
            <span className="chip"><IconLock width={14} height={14} />{tr.home.soon}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
