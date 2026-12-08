/**
 * 2B görünüm paneli (kareli ızgara). Gece: mimari plan kâğıdı, Gündüz: kareli defter.
 * Silüet (tek renk), renkli ya da sayılı (üstten) gösterim.
 */
import type { ViewGrid } from '../../core/views';
import { PALETTE } from '../../theme/palette';
import { formatNumber } from '../../core/units';

export type ViewMode = 'silhouette' | 'colored' | 'count';

export function ViewGridSvg({ view, mode = 'silhouette', cell = 18, label }: {
  view: ViewGrid;
  mode?: ViewMode;
  cell?: number;
  label?: string;
}) {
  const { cols, rows, cells } = view;
  const pad = 6;
  const W = cols * cell + pad * 2;
  const H = rows * cell + pad * 2;
  const rects = [];
  for (let t = 0; t < rows; t++)
    for (let c = 0; c < cols; c++) {
      const v = cells[t][c];
      if (!v.filled) continue;
      const fill = mode === 'colored' && v.color !== null ? PALETTE[v.color] : 'var(--panel-fill)';
      rects.push(
        <g key={`${t}-${c}`}>
          <rect x={pad + c * cell + 1} y={pad + t * cell + 1} width={cell - 2} height={cell - 2} rx={2} fill={fill}
            stroke="var(--panel-fill-stroke)" strokeOpacity={0.35} strokeWidth={1} />
          {mode === 'count' && (
            <text x={pad + c * cell + cell / 2} y={pad + t * cell + cell / 2 + 1} textAnchor="middle" dominantBaseline="middle"
              fontSize={cell * 0.6} fontFamily="var(--font-display)" fill="var(--panel-paper)">
              {formatNumber(v.count)}
            </text>
          )}
        </g>,
      );
    }
  const lines = [];
  for (let c = 0; c <= cols; c++)
    lines.push(<line key={`v${c}`} x1={pad + c * cell} y1={pad} x2={pad + c * cell} y2={pad + rows * cell} />);
  for (let t = 0; t <= rows; t++)
    lines.push(<line key={`h${t}`} x1={pad} y1={pad + t * cell} x2={pad + cols * cell} y2={pad + t * cell} />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="viewgrid" role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect x={0} y={0} width={W} height={H} rx={8} fill="var(--panel-paper)" />
      <g stroke="var(--panel-line)" strokeWidth={1}>{lines}</g>
      {/* zemin çizgisi (yan görünümlerde) */}
      {view.dir !== 'top' && view.dir !== 'bottom' && (
        <line x1={pad - 3} x2={pad + cols * cell + 3} y1={pad + rows * cell} y2={pad + rows * cell} stroke="var(--panel-line-strong)" strokeWidth={2.5} />
      )}
      {rects}
    </svg>
  );
}
