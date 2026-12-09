/**
 * Genel yapı sahnesi: M2 oyunları, testler, Günün Yapısı ve öğretmen görevleri bunu kullanır.
 * - Salt görüntü (mini sahne) ya da küp ekle/sil ile kurulum.
 * - Yerçekimi her zaman açık.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { VoxelMesh } from './VoxelMesh';
import { Ground } from './Ground';
import { CameraRig, type CamTarget } from './CameraRig';
import { useSceneTheme, type SceneTheme } from './useSceneTheme';
import { useGame } from '../../game/store';
import { H_MAX, maxHeight, resolveAddTarget, type Cell3, type Change, type Structure, type Voxel } from '../../core/voxel';
import { PALETTE } from '../../theme/palette';

const TAP_PX = 8;

export function SceneLights({ w, d, theme, shadows = true }: { w: number; d: number; theme: SceneTheme; shadows?: boolean }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    target.position.set(w / 2, 0, d / 2);
    target.updateMatrixWorld();
  }, [target, w, d]);
  const ext = Math.max(w, d) + 2;
  return (
    <>
      <primitive object={target} />
      <ambientLight intensity={theme.ambient} />
      <hemisphereLight args={[theme.night ? '#9bb8ff' : '#ffffff', theme.night ? '#2a1d5c' : '#c8d2ff', theme.ambient * 0.8]} />
      <directionalLight
        position={[w / 2 + 6, 12, d / 2 + 9]}
        target={target}
        intensity={theme.sun}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-ext}
        shadow-camera-right={ext}
        shadow-camera-top={ext}
        shadow-camera-bottom={-ext}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
      />
      <directionalLight position={[w / 2 - 6, 5, d / 2 - 8]} intensity={theme.sun * 0.25} />
    </>
  );
}

export function SceneBackground({ color }: { color: string }) {
  return <color attach="background" args={[color]} />;
}

export type BuildTool = 'add' | 'remove';

export interface StructureSceneProps {
  structure: Structure;
  /** Kamera isteği; seq arttıkça uygulanır. */
  camera?: { target: CamTarget; seq: number };
  enableRotate?: boolean;
  /** Kurulum modu: verilirse küp eklenip silinebilir. */
  build?: {
    tool: BuildTool;
    color: number;
    onAdd: (c: Cell3) => void;
    onRemove: (c: Cell3) => void;
  };
  change?: { seq: number; change: Change };
  colorOverride?: string;
  /** Görüntülenecek yükseklik (kamera kadrajı için). */
  height?: number;
  /** Mini sahnelerde gölge ve yüksek çözünürlük kapalı (hafif). */
  mini?: boolean;
  onViewChange?: (v: CamTarget | null) => void;
  label?: string;
}

type Hover = { kind: 'add' | 'remove'; cell: Cell3 } | null;

function Ghost({ hover, color }: { hover: Hover; color: number }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)), []);
  if (!hover) return null;
  const { cell } = hover;
  const p: [number, number, number] = [cell.x + 0.5, cell.y + 0.5, cell.z + 0.5];
  const add = hover.kind === 'add';
  return (
    <group position={p}>
      <mesh>
        <boxGeometry args={add ? [1, 1, 1] : [1.06, 1.06, 1.06]} />
        <meshStandardMaterial color={add ? PALETTE[color] : '#ff3b55'} transparent opacity={add ? 0.45 : 0.28} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={add ? '#ffffff' : '#ff3b55'} />
      </lineSegments>
    </group>
  );
}

export function StructureScene({
  structure, camera, enableRotate = true, build, change, colorOverride, height, mini, onViewChange, label,
}: StructureSceneProps) {
  const theme = useSceneTheme();
  const reduceMotion = useGame((s) => s.reduceMotion);
  const [hover, setHover] = useState<Hover>(null);
  const fallbackCam = useRef({ target: 'iso' as CamTarget, seq: 0 });
  const viewH = height ?? Math.max(3, Math.min(H_MAX, maxHeight(structure) + 1));

  useEffect(() => setHover(null), [structure]);

  const fromVoxel = (v: Voxel, n: THREE.Vector3 | undefined): Hover => {
    if (!build) return null;
    if (build.tool === 'remove') return { kind: 'remove', cell: { x: v.x, y: v.y, z: v.z } };
    if (!n) return null;
    const nx = Math.round(n.x), ny = Math.round(n.y), nz = Math.round(n.z);
    if (ny < 0) return null;
    const c = resolveAddTarget(structure, { x: v.x + nx, y: v.y + ny, z: v.z + nz }, true);
    return c ? { kind: 'add', cell: c } : null;
  };
  const fromGround = (cell: { x: number; z: number }): Hover => {
    if (!build || build.tool !== 'add') return null;
    const c = resolveAddTarget(structure, { x: cell.x, y: 0, z: cell.z }, true);
    return c ? { kind: 'add', cell: c } : null;
  };
  const same = (a: Hover, b: Hover) =>
    a === b || (!!a && !!b && a.kind === b.kind && a.cell.x === b.cell.x && a.cell.y === b.cell.y && a.cell.z === b.cell.z);
  const update = (h: Hover) => setHover((p) => (same(p, h) ? p : h));
  const act = (h: Hover) => {
    if (!h || !build) return;
    if (h.kind === 'add') build.onAdd(h.cell);
    else build.onRemove(h.cell);
  };
  const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= TAP_PX;
  const isTouch = (e: ThreeEvent<PointerEvent>) => e.pointerType === 'touch';

  return (
    <div className={`scene-box${mini ? ' is-mini' : ''}`} role="img" aria-label={label}>
      <Canvas
        shadows={!mini}
        dpr={mini ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: mini ? 'low-power' : 'default' }}
        onPointerMissed={() => setHover(null)}
        style={{ touchAction: 'none' }}
      >
        <SceneBackground color={theme.bg} />
        <SceneLights w={structure.w} d={structure.d} theme={theme} shadows={!mini} />
        <CameraRig
          w={structure.w}
          d={structure.d}
          h={viewH}
          request={camera ?? fallbackCam.current}
          onModeChange={onViewChange}
          reduceMotion={reduceMotion}
          enableRotate={enableRotate}
        />
        <Ground
          w={structure.w}
          d={structure.d}
          theme={theme}
          showGrid
          onPointerMove={(e, c) => !isTouch(e) && update(fromGround(c))}
          onPointerOut={() => setHover(null)}
          onClick={(e, c) => isTap(e) && act(fromGround(c))}
        />
        <VoxelMesh
          voxels={structure.voxels}
          change={change}
          theme={theme}
          reduceMotion={reduceMotion}
          colorOverride={colorOverride}
          castShadow={!mini}
          onPointerMove={build ? (e, v) => !isTouch(e) && update(fromVoxel(v, e.face?.normal)) : undefined}
          onPointerOut={() => setHover(null)}
          onClick={build ? (e, v) => isTap(e) && act(fromVoxel(v, e.face?.normal)) : undefined}
        />
        {build && <Ghost hover={hover} color={build.color} />}
      </Canvas>
    </div>
  );
}
