/**
 * Açınımın 3B katlanması. Her yüz, ebeveyniyle ortak kenarı (menteşe) etrafında θ·90° döner
 * (iç içe Group'lar, pivot menteşede). Kök yüz zeminde yatar; θ = 1 iken kutu kapanır.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraRig, type CamTarget } from '../../components/three/CameraRig';
import { SceneBackground, SceneLights } from '../../components/three/StructureScene';
import { useSceneTheme } from '../../components/three/useSceneTheme';
import { useGame } from '../../game/store';
import { depths, PAIR, type PlacedFace } from '../../core/net';
import { formatNumber } from '../../core/units';

export const PAIR_COLORS = ['#e69f00', '#56b4e9', '#009e73'];
export const BAD_COLOR = '#ff3b55';

export interface FaceStyle {
  color?: string;
  star?: boolean;
  hidden?: boolean;
  /** yarı saydam (ör. sayılmayan yüz) */
  ghost?: boolean;
  /** "ÖN" yazısı yerine başka bir yazı */
  text?: string;
}

const PX = 64;

function faceTexture(f: PlacedFace, color: string, grid: boolean, label: boolean, style?: FaceStyle): THREE.Texture {
  const px = Math.min(PX, 1536 / Math.max(f.w, f.h));
  const W = Math.max(1, f.w) * px, H = Math.max(1, f.h) * px;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  if (grid) {
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.lineWidth = 2;
    for (let x = 1; x < f.w; x++) { g.beginPath(); g.moveTo(x * px, 0); g.lineTo(x * px, H); g.stroke(); }
    for (let y = 1; y < f.h; y++) { g.beginPath(); g.moveTo(0, y * px); g.lineTo(W, y * px); g.stroke(); }
  }
  g.strokeStyle = 'rgba(10,10,30,0.9)';
  g.lineWidth = 6;
  g.strokeRect(3, 3, W - 6, H - 6);
  const text = style?.text ?? (label ? `${formatNumber(f.w)}×${formatNumber(f.h)}=${formatNumber(f.w * f.h)}` : '');
  if (text) {
    const size = Math.min(H * 0.32, (W * 1.5) / Math.max(4, text.length), 34);
    g.font = `800 ${size}px "Rubik", "Arial Black", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = Math.max(3, size / 6);
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.strokeText(text, W / 2, H / 2);
    g.fillStyle = '#14113a';
    g.fillText(text, W / 2, H / 2);
  }
  if (style?.star) {
    const r = Math.min(W, H) * 0.3, cx = W / 2, cy = text ? H / 2 - Math.min(H * 0.28, 40) : H / 2;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fillStyle = '#ffd23f';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#14113a';
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function hingeOf(f: PlacedFace, faces: PlacedFace[]): [number, number] {
  if (f.parent < 0) return [0, 0];
  const p = faces[f.parent];
  switch (f.dir) {
    case 'E': return [p.u + p.w, f.v];
    case 'W': return [p.u, f.v];
    case 'S': return [f.u, p.v + p.h];
    default: return [f.u, p.v];
  }
}

export interface NetSceneProps {
  faces: PlacedFace[];
  /** 0 = tamamen açık, 1 = kapalı kutu */
  fold: number;
  sequential?: boolean;
  grid?: boolean;
  labels?: boolean;
  styles?: Record<number, FaceStyle>;
  /** Kamera: açıkken üstten bakılır */
  autoCamera?: boolean;
  label?: string;
}

export function NetScene({ faces, fold, sequential, grid = true, labels = true, styles, autoCamera = true, label }: NetSceneProps) {
  const theme = useSceneTheme();
  const reduceMotion = useGame((s) => s.reduceMotion);
  const u0 = Math.min(...faces.map((f) => f.u)), v0 = Math.min(...faces.map((f) => f.v));
  const W = Math.max(...faces.map((f) => f.u + f.w)) - u0, D = Math.max(...faces.map((f) => f.v + f.h)) - v0;
  const H = Math.max(...faces.map((f) => Math.max(f.w, f.h)));
  const dep = useMemo(() => depths(faces), [faces]);
  const maxDep = Math.max(1, ...dep);

  const textures = useMemo(
    () => faces.map((f) => faceTexture(f, styles?.[f.index]?.color ?? PAIR_COLORS[PAIR[f.face]], grid, labels, styles?.[f.index])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [faces, grid, labels, JSON.stringify(styles)],
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  // Kamera: açıkken üstten, katlanırken izometrik
  const [cam, setCam] = useState<{ target: CamTarget; seq: number }>({ target: fold < 0.02 ? 'top' : 'iso', seq: 0 });
  const lastOpen = useRef(fold < 0.02);
  useEffect(() => {
    if (!autoCamera) return;
    const open = fold < 0.02;
    if (open !== lastOpen.current) {
      lastOpen.current = open;
      setCam((c) => ({ target: open ? 'top' : 'iso', seq: c.seq + 1 }));
    }
  }, [fold, autoCamera]);
  useEffect(() => {
    setCam((c) => ({ target: fold < 0.02 ? 'top' : 'iso', seq: c.seq + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faces]);

  const angleOf = (i: number) => {
    if (faces[i].parent < 0) return 0;
    let t = fold;
    if (sequential) {
      // açılırken önce yanlar (derinlik 1), sonra kapaklar
      const open = 1 - fold;
      const k = dep[i];
      const o = Math.min(1, Math.max(0, open * maxDep - (k - 1)));
      t = 1 - o;
    }
    return (t * Math.PI) / 2;
  };

  const children = useMemo(() => {
    const m = new Map<number, number[]>();
    faces.forEach((f) => {
      if (f.parent >= 0) m.set(f.parent, [...(m.get(f.parent) ?? []), f.index]);
    });
    return m;
  }, [faces]);

  // Bileşen değil, düz fonksiyon: her karede yeniden bağlanmasın (remount olmasın)
  const renderNode = (i: number, ph: [number, number]): ReactNode => {
    const f = faces[i];
    const h = hingeOf(f, faces);
    const a = angleOf(i);
    const rot: [number, number, number] =
      f.dir === 'E' ? [0, 0, a] : f.dir === 'W' ? [0, 0, -a] : f.dir === 'S' ? [-a, 0, 0] : f.dir === 'N' ? [a, 0, 0] : [0, 0, 0];
    const st = styles?.[i];
    return (
      <group key={i} position={[h[0] - ph[0], 0, h[1] - ph[1]]} rotation={rot}>
        {!st?.hidden && (
          <mesh position={[f.u + f.w / 2 - h[0], 0.002, f.v + f.h / 2 - h[1]]} rotation-x={-Math.PI / 2} castShadow>
            <planeGeometry args={[f.w, f.h]} />
            <meshStandardMaterial map={textures[i]} side={THREE.DoubleSide} roughness={0.7} transparent={!!st?.ghost} opacity={st?.ghost ? 0.25 : 1} depthWrite={!st?.ghost} />
          </mesh>
        )}
        {(children.get(i) ?? []).map((c) => renderNode(c, h))}
      </group>
    );
  };
  const root = faces.findIndex((f) => f.parent < 0);

  return (
    <div className="scene-box" role="img" aria-label={label}>
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }} style={{ touchAction: 'none' }}>
        <SceneBackground color={theme.bg} />
        <SceneLights w={W} d={D} theme={theme} />
        <CameraRig w={W} d={D} h={H} request={cam} reduceMotion={reduceMotion} />
        <mesh rotation-x={-Math.PI / 2} position={[W / 2, -0.01, D / 2]} receiveShadow>
          <planeGeometry args={[W + 40, D + 40]} />
          <meshStandardMaterial color={theme.ground} roughness={1} />
        </mesh>
        <group position={[-u0, 0, -v0]}>{root >= 0 && renderNode(root, [0, 0])}</group>
      </Canvas>
    </div>
  );
}

/** 0 → 1 → 0 animasyonu için yardımcı: hedef değere yumuşakça gider. */
export function useAnimatedFold(target: number, ms = 1400) {
  const reduce = useGame((s) => s.reduceMotion);
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduce) { setV(target); return; }
    const start = performance.now(), a = from.current;
    let id = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = a + (target - a) * e;
      from.current = x;
      setV(x);
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, ms, reduce]);
  return v;
}
