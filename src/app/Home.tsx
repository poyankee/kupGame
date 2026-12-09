import { Link } from 'react-router-dom';
import { useGame } from '../game/store';
import { tr } from '../data/tr';
import { HomeCubes } from './HomeCubes';
import { hasWebGL } from './webgl';
import { sfx } from '../game/sound';
import { dateKey } from '../daily/streak';
import { IconCalendar, IconLock, IconStar, IconTarget, IconTeacher } from '../components/ui/Icons';

const moduleIcons = import.meta.glob('../assets/modules/module-*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const iconFor = (n: number) => Object.entries(moduleIcons).find(([k]) => k.includes(`module-0${n}-`))?.[1];

type ModuleId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
const MODULES: { id: ModuleId; to?: string }[] = [
  { id: 'm1', to: '/atolye' },
  { id: 'm2', to: '/dedektif' },
  { id: 'm3', to: '/acinim' },
  { id: 'm4', to: '/doldur' },
  { id: 'm5', to: '/hacim' },
  { id: 'm6', to: '/birimler' },
];

function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n}/3 yıldız`}>
      {[0, 1, 2].map((i) => <IconStar key={i} filled={i < n} width={20} height={20} />)}
    </span>
  );
}

export function Home() {
  const nickname = useGame((s) => s.nickname);
  const progress = useGame((s) => s.progress);
  const dailyDone = useGame((s) => s.dailyDone.includes(dateKey(new Date())));
  const webgl = hasWebGL();
  return (
    <div className="home">
      <div className="home-inner">
        <section className="hero">
          <div className="hero-text">
            <h1 className="sticker">
              <span className="sticker-small">{tr.home.helloLine}</span>
              <span className="sticker-big">{nickname ? `${nickname}!` : tr.home.helloAnonName}</span>
              <i className="spark spark-1" aria-hidden="true" />
              <i className="spark spark-2" aria-hidden="true" />
            </h1>
            <p className="hero-sub">{tr.home.subtitle}</p>
          </div>
          <div className="hero-stage" aria-hidden="true">
            <div className="hero-platform" />
            {webgl && <div className="hero-cubes"><HomeCubes /></div>}
          </div>
        </section>

        <section aria-label={tr.home.modulesTitle} className="module-grid">
          {MODULES.map((m, i) => {
            const t = tr.modules[m.id];
            const p = progress[m.id] ?? { pct: 0, stars: 0 };
            const inner = (
              <>
                <div className="mc-top">
                  <span className="mc-num">{String(i + 1).padStart(2, '0')}</span>
                  <img className="mc-icon" src={iconFor(i + 1)} alt="" width={64} height={64} draggable={false} />
                </div>
                <h2 className="mc-title">{t.title}</h2>
                <p className="mc-text">{t.text}</p>
                <div className="mc-foot">
                  {m.to ? (
                    <>
                      <span className="mc-progress" role="img" aria-label={tr.home.progress(p.pct)}>
                        <i style={{ width: `${Math.max(p.pct, 0)}%` }} />
                        <b className="mc-pct">{tr.home.progress(p.pct)}</b>
                      </span>
                      <Stars n={p.stars} />
                    </>
                  ) : (
                    <span className="mc-soon"><IconLock width={16} height={16} />{tr.home.soon}</span>
                  )}
                </div>
                <span className="mc-tag">{t.tag}</span>
              </>
            );
            const style = { ['--mc' as string]: `var(--module-${i + 1})` };
            return m.to ? (
              <Link key={m.id} to={m.to} className="module-card" style={style} onClick={() => sfx.ui()}>{inner}</Link>
            ) : (
              <div key={m.id} className="module-card is-locked" style={style} aria-disabled="true" title={tr.home.locked}>{inner}</div>
            );
          })}
        </section>

        <section className="extra-grid">
          {[
            { k: 'daily', to: '/gunun-yapisi', icon: IconCalendar, title: tr.home.dailyTitle, text: tr.home.dailyText, chip: dailyDone ? tr.home.dailyDone : tr.home.play },
            { k: 'quiz', to: '/test', icon: IconTarget, title: tr.home.quizTitle, text: tr.home.quizText, chip: tr.home.play },
            { k: 'teacher', to: '/ogretmen', icon: IconTeacher, title: tr.home.teacherTitle, text: tr.home.teacherText, chip: tr.home.open },
          ].map(({ k, to, icon: I, title, text, chip }) => (
            <Link key={k} to={to} className={`extra-card ${k}`} onClick={() => sfx.ui()}>
              <span className="extra-icon"><I width={30} height={30} /></span>
              <div className="extra-body"><h2>{title}</h2><p>{text}</p></div>
              <span className="chip">{chip}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
