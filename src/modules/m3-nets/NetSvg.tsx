/** Açınımın 2B çizimi: oyunlar, yan panel ve yazdırma (gerçek ölçek, yapıştırma paylarıyla). */
import type { Dir, PlacedFace } from '../../core/net';
import { PAIR } from '../../core/net';
import { PAIR_COLORS } from './NetScene';
import { formatNumber } from '../../core/units';

export interface NetSvgProps {
  faces: { u: number; v: number; w: number; h: number; face?: PlacedFace['face'] }[];
  cell?: number;
  colored?: boolean;
  grid?: boolean;
  labels?: boolean;
  /** yüz index → renk */
  fills?: Record<number, string>;
  star?: number;
  onFace?: (i: number) => void;
  tabs?: { index: number; dir: Dir }[];
  /** yazdırma: birim uzunluk (mm) */
  mm?: number;
  label?: string;
  selected?: number | null;
}

export function NetSvg({ faces, cell = 28, colored = true, grid = true, labels = false, fills, star, onFace, tabs, mm, label, selected }: NetSvgProps) {
  const u0 = Math.min(...faces.map((f) => f.u)), v0 = Math.min(...faces.map((f) => f.v));
  const u1 = Math.max(...faces.map((f) => f.u + f.w)), v1 = Math.max(...faces.map((f) => f.v + f.h));
  const tab = tabs ? 0.45 : 0; // birim cinsinden pay derinliği
  const pad = 0.15 + tab;
  const Wu = u1 - u0 + pad * 2, Hu = v1 - v0 + pad * 2;
  const X = (u: number) => (u - u0 + pad) * cell, Y = (v: number) => (v - v0 + pad) * cell;
  const size = mm ? { width: `${Wu * mm}mm`, height: `${Hu * mm}mm` } : {};
  return (
    <svg viewBox={`0 0 ${Wu * cell} ${Hu * cell}`} className="netsvg" role="img" aria-label={label} {...size}>
      {tabs?.map((t, k) => {
        const f = faces[t.index];
        const d = tab * cell, x0 = X(f.u), y0 = Y(f.v), x1 = X(f.u + f.w), y1 = Y(f.v + f.h);
        const inset = Math.min(d, (t.dir === 'E' || t.dir === 'W' ? y1 - y0 : x1 - x0) * 0.25);
        let pts: number[][];
        if (t.dir === 'N') pts = [[x0, y0], [x0 + inset, y0 - d], [x1 - inset, y0 - d], [x1, y0]];
        else if (t.dir === 'S') pts = [[x0, y1], [x0 + inset, y1 + d], [x1 - inset, y1 + d], [x1, y1]];
        else if (t.dir === 'W') pts = [[x0, y0], [x0 - d, y0 + inset], [x0 - d, y1 - inset], [x0, y1]];
        else pts = [[x1, y0], [x1 + d, y0 + inset], [x1 + d, y1 - inset], [x1, y1]];
        return <polygon key={k} points={pts.map((p) => p.join(',')).join(' ')} fill="#ececec" stroke="#555" strokeWidth={1} strokeDasharray="4 3" />;
      })}
      {faces.map((f, i) => {
        const fill = fills?.[i] ?? (colored && f.face ? PAIR_COLORS[PAIR[f.face]] : 'var(--net-face, #d9e2ff)');
        const lines = [];
        if (grid) {
          for (let x = 1; x < f.w; x++) lines.push(<line key={`x${x}`} x1={X(f.u + x)} x2={X(f.u + x)} y1={Y(f.v)} y2={Y(f.v + f.h)} />);
          for (let y = 1; y < f.h; y++) lines.push(<line key={`y${y}`} x1={X(f.u)} x2={X(f.u + f.w)} y1={Y(f.v + y)} y2={Y(f.v + y)} />);
        }
        return (
          <g key={i} className={onFace ? 'net-face is-click' : 'net-face'} onClick={onFace ? () => onFace(i) : undefined}
            role={onFace ? 'button' : undefined} aria-label={onFace ? `${i + 1}` : undefined} tabIndex={onFace ? 0 : undefined}
            onKeyDown={onFace ? (e) => (e.key === 'Enter' || e.key === ' ') && onFace(i) : undefined}>
            <rect x={X(f.u)} y={Y(f.v)} width={f.w * cell} height={f.h * cell} fill={fill} stroke={selected === i ? 'var(--accent)' : '#1a1440'} strokeWidth={selected === i ? 4 : 2} />
            <g stroke="rgba(0,0,0,0.25)" strokeWidth={1}>{lines}</g>
            {labels && (
              <text x={X(f.u + f.w / 2)} y={Y(f.v + f.h / 2)} textAnchor="middle" dominantBaseline="middle" fontFamily="var(--font-display)" fontWeight={800}
                fontSize={Math.min(cell * 0.5, (f.w * cell) / 4.5)} fill="#14113a">
                {`${formatNumber(f.w)}×${formatNumber(f.h)}`}
              </text>
            )}
            {star === i && (
              <path transform={`translate(${X(f.u + f.w / 2)},${Y(f.v + f.h / 2)}) scale(${(Math.min(f.w, f.h) * cell) / 60})`}
                d="M0,-20 L5.9,-8.1 L19,-6.2 L9.5,3.1 L11.8,16.2 L0,10 L-11.8,16.2 L-9.5,3.1 L-19,-6.2 L-5.9,-8.1 Z" fill="#ffd23f" stroke="#14113a" strokeWidth={2} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
