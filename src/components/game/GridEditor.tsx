/**
 * Boyanabilir kareli ızgara (görünüm çizme). Sürükleyerek boyama/silme.
 * cells[t][c]: t = 0 en üst satır (views.ts ile aynı).
 */
import { useRef } from 'react';

export type Mark = 'ok' | 'wrong' | 'missing' | null;

export function GridEditor({
  cols, rows, value, onChange, marks, disabled, cell = 34, ground = true, label,
}: {
  cols: number;
  rows: number;
  value: boolean[][];
  onChange: (v: boolean[][]) => void;
  marks?: Mark[][] | null;
  disabled?: boolean;
  cell?: number;
  /** Yan görünümlerde zemin çizgisi */
  ground?: boolean;
  label: string;
}) {
  const pad = 6;
  const W = cols * cell + pad * 2, H = rows * cell + pad * 2;
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ paint: boolean; last: string } | null>(null);
  const cur = useRef(value);
  cur.current = value;

  const hit = (e: React.PointerEvent): [number, number] | null => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W - pad;
    const y = ((e.clientY - r.top) / r.height) * H - pad;
    const c = Math.floor(x / cell), t = Math.floor(y / cell);
    return c >= 0 && c < cols && t >= 0 && t < rows ? [t, c] : null;
  };
  const set = (t: number, c: number, v: boolean) => {
    if (cur.current[t][c] === v) return;
    const next = cur.current.map((row) => [...row]);
    next[t][c] = v;
    cur.current = next;
    onChange(next);
  };

  const rects = [];
  for (let t = 0; t < rows; t++)
    for (let c = 0; c < cols; c++) {
      const on = value[t]?.[c];
      const m = marks?.[t]?.[c] ?? null;
      const fill = m === 'ok' ? 'var(--panel-correct)' : m === 'wrong' ? 'var(--panel-wrong)' : m === 'missing' ? 'var(--panel-missing)' : on ? 'var(--panel-fill)' : 'transparent';
      rects.push(
        <rect key={`${t}-${c}`} x={pad + c * cell + 1.5} y={pad + t * cell + 1.5} width={cell - 3} height={cell - 3} rx={3}
          fill={fill} fillOpacity={m === 'missing' ? 0.55 : 1} stroke={on || m ? 'var(--panel-fill-stroke)' : 'none'} strokeOpacity={0.35} />,
      );
    }
  const lines = [];
  for (let c = 0; c <= cols; c++) lines.push(<line key={`v${c}`} x1={pad + c * cell} y1={pad} x2={pad + c * cell} y2={pad + rows * cell} />);
  for (let t = 0; t <= rows; t++) lines.push(<line key={`h${t}`} x1={pad} y1={pad + t * cell} x2={pad + cols * cell} y2={pad + t * cell} />);

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      className={`grid-editor${disabled ? ' is-disabled' : ''}`}
      role="grid"
      aria-label={label}
      style={{ touchAction: 'none', maxWidth: W * 1.6 }}
      onPointerDown={(e) => {
        if (disabled) return;
        const h = hit(e);
        if (!h) return;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        const paint = !cur.current[h[0]][h[1]];
        drag.current = { paint, last: `${h[0]},${h[1]}` };
        set(h[0], h[1], paint);
      }}
      onPointerMove={(e) => {
        if (!drag.current || disabled) return;
        const h = hit(e);
        if (!h) return;
        const k = `${h[0]},${h[1]}`;
        if (k === drag.current.last) return;
        drag.current.last = k;
        set(h[0], h[1], drag.current.paint);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <rect x={0} y={0} width={W} height={H} rx={8} fill="var(--panel-paper)" />
      <g stroke="var(--panel-line)" strokeWidth={1}>{lines}</g>
      {ground && <line x1={pad - 3} x2={pad + cols * cell + 3} y1={pad + rows * cell} y2={pad + rows * cell} stroke="var(--panel-line-strong)" strokeWidth={3} />}
      {rects}
    </svg>
  );
}

export const emptyGrid = (rows: number, cols: number) => Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
