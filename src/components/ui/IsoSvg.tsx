/** Yapının izometrik çizimi (SVG, ressam algoritması). Çalışma kâğıdı ve küçük önizlemeler için. */
import type { Structure } from '../../core/voxel';
import { PALETTE } from '../../theme/palette';

const C = Math.cos(Math.PI / 6), S = 0.5;

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function IsoSvg({ s, unit = 22, gray = false, label }: { s: Structure; unit?: number; gray?: boolean; label?: string }) {
  const P = (x: number, y: number, z: number) => [(x - z) * C * unit, ((x + z) * S - y) * unit];
  const vox = [...s.voxels].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z) || a.y - b.y);
  const pts = (arr: number[][]) => arr.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  const xs: number[] = [], ys: number[] = [];
  for (const v of s.voxels)
    for (const [dx, dy, dz] of [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 1], [0, 1, 1], [1, 1, 0], [1, 0, 1]]) {
      const [px, py] = P(v.x + dx, v.y + dy, v.z + dz);
      xs.push(px); ys.push(py);
    }
  if (!xs.length) return null;
  const x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, W = Math.max(...xs) - x0 + 4, H = Math.max(...ys) - y0 + 4;
  return (
    <svg viewBox={`${x0} ${y0} ${W} ${H}`} className="iso-svg" role="img" aria-label={label} style={{ maxWidth: W * 1.5 }}>
      {vox.map((v) => {
        const base = gray ? '#d8d8d8' : PALETTE[v.color] ?? PALETTE[0];
        const { x, y, z } = v;
        return (
          <g key={`${x},${y},${z}`} stroke="#222" strokeWidth={1} strokeLinejoin="round">
            <polygon points={pts([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])} fill={shade(base, 1.08)} />
            <polygon points={pts([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])} fill={shade(base, 0.9)} />
            <polygon points={pts([P(x + 1, y, z), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z)])} fill={shade(base, 0.7)} />
          </g>
        );
      })}
    </svg>
  );
}
