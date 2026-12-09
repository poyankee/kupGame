/** QR kod (SVG). Kütüphane yalnızca matrisi üretir; çizim React ile (satır içi betik/stil yok, CSP uyumlu). */
import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

export function QrCode({ text, size = 220, label }: { text: string; size?: number; label: string }) {
  const m = useMemo(() => {
    try {
      const q = qrcode(0, 'M');
      q.addData(text, 'Byte');
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4},${r + 4}h1v1h-1z`;
      return { n, d };
    } catch {
      return null;
    }
  }, [text]);
  if (!m) return null;
  const v = m.n + 8;
  return (
    <svg viewBox={`0 0 ${v} ${v}`} width={size} height={size} role="img" aria-label={label} className="qr" shapeRendering="crispEdges">
      <rect width={v} height={v} fill="#fff" />
      <path d={m.d} fill="#000" />
    </svg>
  );
}

/** Link QR koda sığar mı (M düzeyinde ~2300 bayt)? */
export const qrFits = (text: string) => new TextEncoder().encode(text).length <= 2200;
