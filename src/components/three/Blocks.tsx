/**
 * Hacim modülleri (M4, M5, M6) için blok sahnesi: farklı boyda bloklar (birim küp, tuğla, büyük küp),
 * şeffaf kutu çerçeveleri, kat kat ayırma (patlatılmış görünüm). Tek InstancedMesh.
 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { edgeTexture } from './cubeMaterial';
import { CameraRig, type CamTarget } from './CameraRig';
import { SceneBackground, SceneLights } from './StructureScene';
import { useSceneTheme } from './useSceneTheme';
import { useGame } from '../../game/store';

export interface Block {
  key: string | number;
  x: number; y: number; z: number;
  w: number; h: number; d: number;
  color: string;
}

const POP_MS = 220;
const easeOutBack = (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

export function Blocks({ blocks, explode = 0, offset = [0, 0, 0] }: { blocks: Block[]; explode?: number; offset?: [number, number, number] }) {
  const reduceMotion = useGame((s) => s.reduceMotion);
  const cap = Math.max(64, 2 ** Math.ceil(Math.log2(blocks.length + 1)));
  const mesh = useRef<THREE.InstancedMesh>(null);
  const born = useRef(new Map<string | number, number>());
  const seen = useRef(new Set<string | number>());
  const dirty = useRef(true);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map: edgeTexture(), roughness: 0.55, metalness: 0.05 }), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() }), []);
  const explodeNow = useRef(explode);

  useEffect(() => {
    const now = performance.now();
    const keys = new Set(blocks.map((b) => b.key));
    for (const b of blocks) if (!seen.current.has(b.key) && !reduceMotion && seen.current.size > 0) born.current.set(b.key, now);
    // ilk çizimde animasyon yok
    if (seen.current.size === 0 && blocks.length && !reduceMotion) for (const b of blocks) born.current.set(b.key, now);
    seen.current = keys;
    dirty.current = true;
  }, [blocks, reduceMotion]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const target = explode;
    if (Math.abs(explodeNow.current - target) > 0.001) {
      explodeNow.current += (target - explodeNow.current) * Math.min(1, dt * (reduceMotion ? 60 : 8));
      dirty.current = true;
    }
    if (!dirty.current && born.current.size === 0) return;
    const now = performance.now();
    const { p, s, q, c } = tmp;
    let i = 0;
    for (const b of blocks) {
      let sc = 1;
      const t0 = born.current.get(b.key);
      if (t0 !== undefined) {
        const t = Math.min(1, (now - t0) / POP_MS);
        sc = 0.3 + 0.7 * easeOutBack(t);
        if (t >= 1) born.current.delete(b.key);
      }
      const gap = 0.04;
      p.set(offset[0] + b.x + b.w / 2, offset[1] + b.y + b.h / 2 + Math.floor(b.y) * explodeNow.current, offset[2] + b.z + b.d / 2);
      s.set((b.w - gap) * sc, (b.h - gap) * sc, (b.d - gap) * sc);
      tmp.m.compose(p, q, s);
      m.setMatrixAt(i, tmp.m);
      c.set(b.color);
      m.setColorAt(i, c);
      i++;
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    dirty.current = false;
  });

  return <instancedMesh key={cap} ref={mesh} args={[geometry, material, cap]} frustumCulled={false} castShadow receiveShadow />;
}

/** Şeffaf kutu: ince kenar çizgileri + soluk yüzler. */
export function BoxFrame({ x = 0, y = 0, z = 0, w, h, d, color = '#ffffff', opacity = 0.08, highlight = false }: {
  x?: number; y?: number; z?: number; w: number; h: number; d: number; color?: string; opacity?: number; highlight?: boolean;
}) {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), [w, h, d]);
  return (
    <group position={[x + w / 2, y + h / 2, z + d / 2]}>
      <mesh renderOrder={2}>
        <boxGeometry args={[w + 0.02, h + 0.02, d + 0.02]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={highlight ? '#ffd23f' : color} transparent opacity={highlight ? 1 : 0.85} />
      </lineSegments>
    </group>
  );
}

/** Kutu altına yazı (A, B, C …) için düz etiket. */
export function FloorLabel({ text, x, z, size = 1, color = '#ffffff' }: { text: string; x: number; z: number; size?: number; color?: string }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.font = '800 96px "Rubik", "Arial Black", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, 128, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, color]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[x, 0.01, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[size * 2, size]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Hacim sahnesi: arka plan, ışık, kamera, zemin. */
export function VolumeCanvas({ w, d, h, children, camera, label }: {
  w: number; d: number; h: number; children: ReactNode; camera?: { target: CamTarget; seq: number }; label?: string;
}) {
  const theme = useSceneTheme();
  const reduceMotion = useGame((s) => s.reduceMotion);
  const fallback = useRef({ target: 'iso' as CamTarget, seq: 0 });
  // izometrik kadraj yalnızca taban boyuna bakar; uzun kutular için genişlet
  const fw = Math.max(w, h * 1.1), fd = Math.max(d, h * 0.6);
  return (
    <div className="scene-box" role="img" aria-label={label}>
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }} style={{ touchAction: 'none' }}>
        <SceneBackground color={theme.bg} />
        <SceneLights w={w} d={d} theme={theme} />
        <group position={[(fw - w) / 2, 0, (fd - d) / 2]}>{children}</group>
        <CameraRig w={fw} d={fd} h={h} request={camera ?? fallback.current} reduceMotion={reduceMotion} />
        <mesh rotation-x={-Math.PI / 2} position={[fw / 2, -0.005, fd / 2]} receiveShadow>
          <planeGeometry args={[fw + 30, fd + 30]} />
          <meshStandardMaterial color={theme.ground} roughness={1} />
        </mesh>
      </Canvas>
    </div>
  );
}
