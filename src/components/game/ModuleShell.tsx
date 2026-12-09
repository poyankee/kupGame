/** Modül sayfası iskeleti: başlık, sekmeler, içerik. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconHome } from '../ui/Icons';
import { tr } from '../../data/tr';
import { sfx } from '../../game/sound';

export interface Tab<T extends string> { id: T; label: string; icon?: ReactNode }

export function ModuleShell<T extends string>({
  title, color, tag, tabs, tab, onTab, children, aside,
}: {
  title: string;
  /** 1–8: modül rengi */
  color: number;
  tag?: string;
  tabs?: Tab<T>[];
  tab?: T;
  onTab?: (t: T) => void;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className={`mod${tabs ? "" : " mod-notabs"}`} style={{ ['--mc' as string]: `var(--module-${color})` }}>
      <header className="mod-head">
        <Link to="/" className="btn btn-icon btn-sm mod-back" aria-label={tr.topbar.home} title={tr.topbar.home}><IconHome /></Link>
        <h1 className="mod-title">{title}</h1>
        {tag && <span className="chip mod-tag">{tag}</span>}
        {aside && <div className="mod-aside">{aside}</div>}
      </header>
      {tabs && tab && onTab && (
        <nav className="mod-tabs" role="tablist" aria-label={title}>
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`mod-tab${tab === t.id ? ' is-on' : ''}`}
              onClick={() => { sfx.ui(); onTab(t.id); }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}
      <div className="mod-body">{children}</div>
    </div>
  );
}

/** Seviye seçici (Kolay / Orta / Zor). */
export function LevelPicker<L extends string>({ value, onChange, levels }: { value: L; onChange: (l: L) => void; levels: { id: L; label: string }[] }) {
  return (
    <div className="seg level-seg" role="radiogroup" aria-label={tr.game.level}>
      {levels.map((l) => (
        <button key={l.id} role="radio" aria-checked={value === l.id} className={`btn btn-sm seg-btn${value === l.id ? ' is-on' : ''}`} onClick={() => { sfx.ui(); onChange(l.id); }}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

/** Sonuç şeridi: doğru/yanlış mesajı + seri. */
export function ResultBar({ state, text, streak, children }: { state: 'idle' | 'good' | 'bad' | 'info'; text?: string; streak?: number; children?: ReactNode }) {
  return (
    <div className={`result-bar is-${state}`} role="status" aria-live="polite">
      <span className="result-text">{text}</span>
      {streak !== undefined && streak > 1 && <span className="chip streak-chip">{tr.game.streak(streak)}</span>}
      {children}
    </div>
  );
}
