/**
 * Küpleri tek bir InstancedMesh ile çizer.
 * Animasyonlar: konunca zıplayarak oturur, silinince küçülerek kaybolur, yerçekimiyle düşer.
 */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GRID_MAX, H_MAX, type Change, type Voxel } from '../../core/voxel';
import { PALETTE } from '../../theme/palette';
import { edgeTexture, glowTexture } from './cubeMaterial';
import type { SceneTheme } from './useSceneTheme';

const CAPACITY = GRID_MAX * GRID_MAX * H_MAX + 64;
const POP_MS = 240;
const FALL_MS = 220;
const DIE_MS = 160;

type Anim = { kind: 'pop'; t0: number } | { kind: 'fall'; t0: number; dy: number };
interface Dying { v: Voxel; t0: number }

const easeOutBack = (t: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInQuad = (t: number) => t * t;
const k = (v: { x: number; y: number; z: number }) => `${v.x},${v.y},${v.z}`;

export interface VoxelMeshProps {
  voxels: Voxel[];
  change?: { seq: number; change: Change };
  theme: SceneTheme;
  reduceMotion?: boolean;
  /** Renk kaplaması (ör. tek renk silüet); verilmezse palet kullanılır. */
  colorOverride?: string;
  onPointerMove?: (e: ThreeEvent<PointerEvent>, v: Voxel) => void;
  onPointerOut?: () => void;
  onClick?: (e: ThreeEvent<MouseEvent>, v: Voxel) => void;
  castShadow?: boolean;
}

export const VoxelMesh = forwardRef<THREE.InstancedMesh, VoxelMeshProps>(function VoxelMesh(
  { voxels, change, theme, reduceMotion, colorOverride, onPointerMove, onPointerOut, onClick, castShadow = true },
  ref,
) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  useImperativeHandle(ref, () => mesh.current);
  const anims = useRef(new Map<string, Anim>());
  const dying = useRef<Dying[]>([]);
  const dirty = useRef(true);
  const lastSeq = useRef(change?.seq ?? 0);

  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: edgeTexture(),
        emissiveMap: glowTexture(),
        roughness: 0.55,
        metalness: 0.05,
      }),
    [],
  );
  useEffect(() => {
    material.emissive.set(theme.edgeGlow);
    material.emissiveIntensity = theme.edgeGlowStrength;
    material.needsUpdate = true;
  }, [material, theme.edgeGlow, theme.edgeGlowStrength]);

  // Değişiklikten animasyon üret
  useEffect(() => {
    if (!change || change.seq === lastSeq.current) {
      dirty.current = true;
      return;
    }
    lastSeq.current = change.seq;
    if (!reduceMotion) {
      const now = performance.now();
      for (const v of change.change.added) anims.current.set(k(v), { kind: 'pop', t0: now });
      for (const m of change.change.moved) anims.current.set(k(m.to), { kind: 'fall', t0: now, dy: m.from.y - m.to.y });
      for (const v of change.change.removed) dying.current.push({ v, t0: now });
    }
    dirty.current = true;
  }, [change, reduceMotion]);

  useEffect(() => {
    dirty.current = true;
  }, [voxels, colorOverride]);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() }), []);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    if (!dirty.current && anims.current.size === 0 && dying.current.length === 0) return;
    const now = performance.now();
    const { p, s, q, c } = tmp;
    let i = 0;
    for (const v of voxels) {
      let sc = 1, dy = 0;
      const a = anims.current.get(k(v));
      if (a) {
        if (a.kind === 'pop') {
          const t = Math.min(1, (now - a.t0) / POP_MS);
          sc = 0.35 + 0.65 * easeOutBack(t);
          dy = (1 - t) * 0.5;
          if (t >= 1) anims.current.delete(k(v));
        } else {
          const t = Math.min(1, (now - a.t0) / FALL_MS);
          dy = a.dy * (1 - easeInQuad(t));
          if (t >= 1) anims.current.delete(k(v));
        }
      }
      p.set(v.x + 0.5, v.y + 0.5 + dy, v.z + 0.5);
      s.setScalar(sc);
      tmp.m.compose(p, q, s);
      m.setMatrixAt(i, tmp.m);
      c.set(colorOverride ?? PALETTE[v.color] ?? PALETTE[0]);
      m.setColorAt(i, c);
      i++;
    }
    dying.current = dying.current.filter((d) => now - d.t0 < DIE_MS);
    for (const d of dying.current) {
      if (i >= CAPACITY) break;
      const t = (now - d.t0) / DIE_MS;
      p.set(d.v.x + 0.5, d.v.y + 0.5, d.v.z + 0.5);
      s.setScalar(Math.max(0.001, 1 - t));
      tmp.m.compose(p, q, s);
      m.setMatrixAt(i, tmp.m);
      c.set(colorOverride ?? PALETTE[d.v.color] ?? PALETTE[0]);
      m.setColorAt(i, c);
      i++;
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    m.computeBoundingBox?.();
    dirty.current = false;
  });

  const pick = (e: { instanceId?: number }) => (e.instanceId !== undefined && e.instanceId < voxels.length ? voxels[e.instanceId] : undefined);

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, CAPACITY]}
      frustumCulled={false}
      castShadow={castShadow}
      receiveShadow
      onPointerMove={(e) => {
        const v = pick(e);
        if (v && onPointerMove) {
          e.stopPropagation();
          onPointerMove(e, v);
        }
      }}
      onPointerOut={() => onPointerOut?.()}
      onClick={(e) => {
        const v = pick(e);
        if (v && onClick) {
          e.stopPropagation();
          onClick(e, v);
        }
      }}
    />
  );
});
