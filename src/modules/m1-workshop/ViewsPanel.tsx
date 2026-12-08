import { useMemo } from 'react';
import { useWorkshop } from './store';
import { bottomRows, computeView, type ViewDir } from '../../core/views';
import { maxHeight, H_MAX } from '../../core/voxel';
import { ViewGridSvg, type ViewMode } from '../../components/ui/ViewPanel';
import { tr } from '../../data/tr';
import { sfx } from '../../game/sound';
import { milestone } from './rewards';

const CAPTION: Partial<Record<ViewDir, string>> = {
  right: tr.views.frontOnLeft,
  left: tr.views.frontOnRight,
  top: tr.views.frontAtBottom,
  bottom: tr.views.frontAtBottom,
};

export function ViewsPanel({ compact = false }: { compact?: boolean }) {
  const { structure, colored, countedTop, showBack, showBottom, hideViews, revealed, activeView } = useWorkshop();
  const reveal = useWorkshop((s) => s.reveal);
  const flyTo = useWorkshop((s) => s.flyTo);
  const rows = Math.max(4, Math.min(H_MAX, maxHeight(structure) + 1));
  const dirs: ViewDir[] = ['front', 'right', 'left', 'top'];
  if (showBack) dirs.splice(1, 0, 'back');
  if (showBottom) dirs.push('bottom');

  const views = useMemo(
    () => dirs.map((d) => bottomRows(computeView(structure, d), rows)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [structure, rows, showBack, showBottom],
  );

  return (
    <div className={`views ${compact ? 'views-compact' : ''}`}>
      {views.map((v) => {
        const d = v.dir;
        const mode: ViewMode = d === 'top' && countedTop ? 'count' : colored ? 'colored' : 'silhouette';
        const hidden = hideViews && !revealed.includes(d);
        return (
          <section key={d} className={`viewcard ${activeView === d ? 'is-active' : ''}`}>
            <header>
              <button
                className="viewcard-title"
                onClick={() => {
                  sfx.whoosh();
                  flyTo(d);
                  milestone('m1.view');
                }}
                title={`${tr.views[d]} — ${tr.workshop.camera}`}
              >
                {tr.views[d]}
              </button>
              {CAPTION[d] && !compact && <span className="viewcard-cap">{CAPTION[d]}</span>}
            </header>
            <button
              className={`flip ${hidden ? 'is-hidden' : ''}`}
              onClick={() => {
                if (!hideViews) return;
                sfx.ui();
                reveal(d);
              }}
              aria-label={hidden ? `${tr.views[d]}: ${tr.views.tapToReveal}` : tr.views[d]}
              tabIndex={hideViews ? 0 : -1}
            >
              <span className="flip-inner">
                <span className="flip-front">
                  <ViewGridSvg view={v} mode={mode} label={tr.views[d]} />
                </span>
                <span className="flip-back" aria-hidden={!hidden}>
                  <span className="flip-q">?</span>
                  <span className="flip-hint">{tr.views.tapToReveal}</span>
                </span>
              </span>
            </button>
          </section>
        );
      })}
    </div>
  );
}
