/**
 * Küp malzemesi: beyaz yüz + ince koyu kenar çizgisi dokusu (renk instanceColor ile çarpılır).
 * Gece temasında kenarlar hafifçe parlar (emissiveMap).
 */
import * as THREE from 'three';

let edgeTex: THREE.Texture | null = null;
let glowTex: THREE.Texture | null = null;

function makeTex(draw: (g: CanvasRenderingContext2D, n: number) => void): THREE.Texture {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  draw(g, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function edgeTexture(): THREE.Texture {
  edgeTex ??= makeTex((g, n) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, n, n);
    // hafif iç gölge: kenara doğru biraz koyulaşır
    const grad = g.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n * 0.75);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.10)');
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
    g.strokeStyle = 'rgba(10,10,30,0.85)';
    g.lineWidth = 5;
    g.strokeRect(2.5, 2.5, n - 5, n - 5);
  });
  return edgeTex;
}

export function glowTexture(): THREE.Texture {
  glowTex ??= makeTex((g, n) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, n, n);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.strokeRect(8, 8, n - 16, n - 16);
  });
  return glowTex;
}

export function readCssVar(name: string, fallback = ''): string {
  if (typeof document === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
