/**
 * Kaplamaya göre küp malzemesi. Doku beyaz/gri tonlu çizilir; örnek rengi (instanceColor) ile çarpılır,
 * böylece renk ayrımı her kaplamada aynı kalır.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { edgeTexture, glowTexture } from './cubeMaterial';
import { useGame } from '../../game/store';
import { asSkin, type SkinId } from '../../game/skins';
import { createRng } from '../../core/rng';

type Draw = (g: CanvasRenderingContext2D, n: number) => void;
interface SkinSpec {
  map: Draw | null; // null → klasik doku
  emissiveMap?: Draw;
  emissive?: string; // sabit parıltı rengi (yoksa tema kenar parıltısı)
  emissiveIntensity?: number;
  roughness: number;
  metalness: number;
}

const edge = (g: CanvasRenderingContext2D, n: number, color: string, w: number) => {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.strokeRect(w / 2, w / 2, n - w, n - w);
};

export const SKIN_SPECS: Record<SkinId, SkinSpec> = {
  classic: { map: null, roughness: 0.55, metalness: 0.05 },
  neon: {
    map: (g, n) => {
      g.fillStyle = '#9a9aa8';
      g.fillRect(0, 0, n, n);
      edge(g, n, '#ffffff', 14);
      edge(g, n, 'rgba(10,10,30,0.9)', 3);
    },
    emissiveMap: (g, n) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, n, n);
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.strokeRect(7, 7, n - 14, n - 14);
    },
    emissive: '#ffffff',
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0,
  },
  wood: {
    map: (g, n) => {
      const r = createRng('wood');
      g.fillStyle = '#f2ead8';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 22; i++) {
        const y = r.next() * n;
        g.strokeStyle = `rgba(90,60,30,${0.08 + r.next() * 0.18})`;
        g.lineWidth = 1 + r.next() * 3;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / 20 + i) * 3);
        g.stroke();
      }
      edge(g, n, 'rgba(60,35,15,0.8)', 5);
    },
    roughness: 0.85,
    metalness: 0,
  },
  candy: {
    map: (g, n) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, n, n);
      g.fillStyle = 'rgba(255,255,255,0.0)';
      g.strokeStyle = 'rgba(0,0,0,0.13)';
      g.lineWidth = 10;
      for (let k = -n; k < 2 * n; k += 28) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k + n, n);
        g.stroke();
      }
      const grad = g.createLinearGradient(0, 0, 0, n);
      grad.addColorStop(0, 'rgba(255,255,255,0.35)');
      grad.addColorStop(0.4, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, n, n);
      edge(g, n, 'rgba(255,255,255,0.9)', 6);
    },
    roughness: 0.2,
    metalness: 0,
  },
  ice: {
    map: (g, n) => {
      const r = createRng('ice');
      g.fillStyle = '#eaf6ff';
      g.fillRect(0, 0, n, n);
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 9; i++) {
        g.lineWidth = 1 + r.next() * 2;
        g.beginPath();
        let x = r.next() * n, y = r.next() * n;
        g.moveTo(x, y);
        for (let s = 0; s < 3; s++) { x += (r.next() - 0.5) * 50; y += (r.next() - 0.5) * 50; g.lineTo(x, y); }
        g.stroke();
      }
      edge(g, n, 'rgba(255,255,255,0.95)', 8);
      edge(g, n, 'rgba(20,60,110,0.6)', 2);
    },
    roughness: 0.12,
    metalness: 0.1,
  },
  lava: {
    map: (g, n) => {
      const r = createRng('lava');
      g.fillStyle = '#c4bcb6';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(0,0,0,${r.next() * 0.25})`;
        g.beginPath();
        g.arc(r.next() * n, r.next() * n, 3 + r.next() * 8, 0, Math.PI * 2);
        g.fill();
      }
      edge(g, n, 'rgba(15,5,0,0.9)', 5);
    },
    emissiveMap: (g, n) => {
      const r = createRng('lava-crack');
      g.fillStyle = '#000';
      g.fillRect(0, 0, n, n);
      g.strokeStyle = '#fff';
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        g.lineWidth = 1.5 + r.next() * 2.5;
        g.beginPath();
        let x = r.next() * n, y = r.next() * n;
        g.moveTo(x, y);
        for (let s = 0; s < 4; s++) { x += (r.next() - 0.5) * 45; y += (r.next() - 0.5) * 45; g.lineTo(x, y); }
        g.stroke();
      }
    },
    emissive: '#ff6a00',
    emissiveIntensity: 0.9,
    roughness: 0.9,
    metalness: 0,
  },
  galaxy: {
    map: (g, n) => {
      const grad = g.createLinearGradient(0, 0, n, n);
      grad.addColorStop(0, '#d0d0e8');
      grad.addColorStop(1, '#8c8cac');
      g.fillStyle = grad;
      g.fillRect(0, 0, n, n);
      edge(g, n, 'rgba(10,10,40,0.85)', 5);
    },
    emissiveMap: (g, n) => {
      const r = createRng('stars');
      g.fillStyle = '#000';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 45; i++) {
        g.fillStyle = `rgba(255,255,255,${0.4 + r.next() * 0.6})`;
        g.beginPath();
        g.arc(8 + r.next() * (n - 16), 8 + r.next() * (n - 16), 0.6 + r.next() * 1.6, 0, Math.PI * 2);
        g.fill();
      }
    },
    emissive: '#ffffff',
    emissiveIntensity: 0.9,
    roughness: 0.5,
    metalness: 0.1,
  },
  gold: {
    map: (g, n) => {
      const grad = g.createLinearGradient(0, 0, n, n);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#e8e2d0');
      grad.addColorStop(1, '#ffffff');
      g.fillStyle = grad;
      g.fillRect(0, 0, n, n);
      edge(g, n, 'rgba(255,240,180,1)', 10);
      edge(g, n, 'rgba(70,50,0,0.85)', 3);
    },
    emissive: '#ffcf4a',
    emissiveIntensity: 0.08,
    roughness: 0.32,
    metalness: 0.25,
  },
};

const cache = new Map<string, THREE.Texture>();
export function drawSkinCanvas(draw: Draw, n = 128): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d')!, n);
  return c;
}
function tex(key: string, draw: Draw): THREE.Texture {
  let t = cache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(drawSkinCanvas(draw));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(key, t);
  }
  return t;
}

/** Malzemeyi kaplamaya göre ayarlar (aynı nesne korunur; yeniden derleme yalnızca kaplama değişince). */
export function applySkin(m: THREE.MeshStandardMaterial, skin: SkinId, glow?: { color: string; strength: number }) {
  const s = SKIN_SPECS[skin];
  m.map = s.map ? tex(skin + ':map', s.map) : edgeTexture();
  m.roughness = s.roughness;
  m.metalness = s.metalness;
  if (s.emissiveMap) {
    m.emissiveMap = tex(skin + ':em', s.emissiveMap);
    m.emissive.set(s.emissive ?? '#ffffff');
    m.emissiveIntensity = s.emissiveIntensity ?? 1;
  } else if (s.emissive) {
    m.emissiveMap = null;
    m.emissive.set(s.emissive);
    m.emissiveIntensity = s.emissiveIntensity ?? 0.2;
  } else if (glow) {
    m.emissiveMap = glowTexture();
    m.emissive.set(glow.color);
    m.emissiveIntensity = glow.strength;
  } else {
    m.emissiveMap = null;
    m.emissive.set('#000000');
    m.emissiveIntensity = 0;
  }
  m.needsUpdate = true;
}

/** Seçili kaplamayla küp malzemesi. glow: tema kenar parıltısı (klasik dokuda). */
export function useCubeMaterial(glow?: { color: string; strength: number }): THREE.MeshStandardMaterial {
  const skin = asSkin(useGame((s) => s.skin));
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial();
    applySkin(m, skin, glow);
    return m;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => applySkin(material, skin, glow), [material, skin, glow?.color, glow?.strength]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
