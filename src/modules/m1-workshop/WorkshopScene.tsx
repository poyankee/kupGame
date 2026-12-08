import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorkshop } from './store';
import { useGame } from '../../game/store';
import { VoxelMesh } from '../../components/three/VoxelMesh';
import { Ground } from '../../components/three/Ground';
import { CameraRig } from '../../components/three/CameraRig';
import { useSceneTheme, type SceneTheme } from '../../components/three/useSceneTheme';
import { columnTop, maxHeight, resolveAddTarget, H_MAX, type Cell3, type Voxel } from '../../core/voxel';
import { PALETTE } from '../../theme/palette';
import { sfx, vibrate } from '../../game/sound';
import { onCubeAdded } from './rewards';

/** Fotoğraf modu için dışarıdan çağrılabilen yakalama fonksiyonu. */
export const captureRef: { current: (() => string) | null } = { current: null };

const TAP_PX = 8;

type Hover =
  | { kind: 'add'; cell: Cell3 }
  | { kind: 'remove' | 'paint'; cell: Cell3 }
  | null;

function Capture() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    captureRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
    return () => {
      captureRef.current = null;
    };
  }, [gl, scene, camera]);
  return null;
}

const PHOTO_BGS: Record<string, [string, string] | null> = {
  sunset: ['#ff9a5a', '#7a2bbf'],
  mint: ['#c9fff0', '#3fc1c9'],
  space: ['#2a1b6b', '#05030f'],
};

function gradientTexture([a, b]: [string, string]): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Background({ theme }: { theme: SceneTheme }) {
  const { scene } = useThree();
  const photo = useWorkshop((s) => s.photo);
  useEffect(() => {
    if (photo.open && photo.bg === 'transparent') scene.background = null;
    else if (photo.open && PHOTO_BGS[photo.bg]) scene.background = gradientTexture(PHOTO_BGS[photo.bg]!);
    else scene.background = new THREE.Color(theme.bg);
  }, [scene, theme.bg, photo.open, photo.bg]);
  return null;
}

function Lights({ w, d, theme }: { w: number; d: number; theme: SceneTheme }) {
  const photo = useWorkshop((s) => s.photo);
  const light = photo.open ? photo.light : 'soft';
  const sun = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    target.position.set(w / 2, 0, d / 2);
    target.updateMatrixWorld();
  }, [target, w, d]);
  const pos: [number, number, number] =
    light === 'dramatic' ? [w / 2 - 8, 6, d / 2 + 3] : light === 'studio' ? [w / 2 + 4, 14, d / 2 + 6] : [w / 2 + 6, 12, d / 2 + 9];
  const sunI = light === 'dramatic' ? theme.sun * 1.5 : light === 'studio' ? theme.sun * 1.15 : theme.sun;
  const amb = light === 'dramatic' ? theme.ambient * 0.4 : light === 'studio' ? theme.ambient * 1.2 : theme.ambient;
  const ext = Math.max(w, d) + 2;
  return (
    <>
      <primitive object={target} />
      <ambientLight intensity={amb} />
      <hemisphereLight args={[theme.night ? '#9bb8ff' : '#ffffff', theme.night ? '#2a1d5c' : '#c8d2ff', amb * 0.8]} />
      <directionalLight
        ref={sun}
        position={pos}
        target={target}
        intensity={sunI}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={4}
        shadow-camera-left={-ext}
        shadow-camera-right={ext}
        shadow-camera-top={ext}
        shadow-camera-bottom={-ext}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
      />
      <directionalLight position={[w / 2 - 6, 5, d / 2 - 8]} intensity={sunI * 0.25} />
    </>
  );
}

function Ghost({ hover, color, voxels }: { hover: Hover; color: number; voxels: Voxel[] }) {
  if (!hover) return null;
  const { cell } = hover;
  const p: [number, number, number] = [cell.x + 0.5, cell.y + 0.5, cell.z + 0.5];
  if (hover.kind === 'add')
    return (
      <group position={p}>
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={PALETTE[color]} transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(1.02, 1.02, 1.02)]} />
          <lineBasicMaterial color="#ffffff" />
        </lineSegments>
      </group>
    );
  const target = voxels.find((v) => v.x === cell.x && v.y === cell.y && v.z === cell.z);
  if (!target) return null;
  return (
    <group position={p}>
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(1.08, 1.08, 1.08)]} />
        <lineBasicMaterial color={hover.kind === 'remove' ? '#ff3b55' : PALETTE[color]} linewidth={2} />
      </lineSegments>
      {hover.kind === 'remove' && (
        <mesh>
          <boxGeometry args={[1.06, 1.06, 1.06]} />
          <meshBasicMaterial color="#ff3b55" transparent opacity={0.25} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function KeyboardCursor({ x, z, y }: { x: number; z: number; y: number }) {
  return (
    <mesh position={[x + 0.5, y + 0.01, z + 0.5]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.92, 0.92]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export function WorkshopScene() {
  const theme = useSceneTheme();
  const reduceMotion = useGame((s) => s.reduceMotion);
  const { structure, change, tool, color, gravity, camera, cursor, photo } = useWorkshop();
  const setActiveView = useWorkshop((s) => s.setActiveView);
  const [hover, setHover] = useState<Hover>(null);
  const viewH = Math.max(4, Math.min(H_MAX, maxHeight(structure) + 1));

  const hoverFromVoxel = (v: Voxel, n: THREE.Vector3 | undefined): Hover => {
    if (tool === 'orbit') return null;
    if (tool === 'remove' || tool === 'paint') return { kind: tool, cell: { x: v.x, y: v.y, z: v.z } };
    if (!n) return null;
    const nx = Math.round(n.x), ny = Math.round(n.y), nz = Math.round(n.z);
    if (gravity && ny < 0) return null;
    const c = resolveAddTarget(structure, { x: v.x + nx, y: v.y + ny, z: v.z + nz }, gravity);
    return c ? { kind: 'add', cell: c } : null;
  };
  const hoverFromGround = (cell: { x: number; z: number }): Hover => {
    if (tool !== 'add') return null;
    const c = resolveAddTarget(structure, { x: cell.x, y: 0, z: cell.z }, gravity);
    return c ? { kind: 'add', cell: c } : null;
  };

  const sameHover = (a: Hover, b: Hover) =>
    a === b || (!!a && !!b && a.kind === b.kind && a.cell.x === b.cell.x && a.cell.y === b.cell.y && a.cell.z === b.cell.z);
  const updateHover = (h: Hover) => setHover((prev) => (sameHover(prev, h) ? prev : h));

  const act = (h: Hover) => {
    if (!h) return;
    const st = useWorkshop.getState();
    if (h.kind === 'add') {
      if (st.add(h.cell)) {
        sfx.place(1 + Math.min(0.5, h.cell.y * 0.06));
        vibrate(12);
        onCubeAdded();
      }
    } else if (h.kind === 'remove') {
      if (st.remove(h.cell)) sfx.remove();
    } else if (st.paint(h.cell)) sfx.paint();
  };

  const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= TAP_PX;
  const isTouch = (e: ThreeEvent<PointerEvent>) => e.pointerType === 'touch';

  // Yapı değişince fare altındaki hedefi tazele
  useEffect(() => setHover(null), [structure]);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: false }}
      onPointerMissed={() => setHover(null)}
      style={{ touchAction: 'none' }}
    >
      <Background theme={theme} />
      <Capture />
      <Lights w={structure.w} d={structure.d} theme={theme} />
      <CameraRig w={structure.w} d={structure.d} h={viewH} request={camera} onModeChange={setActiveView} reduceMotion={reduceMotion} />
      <Ground
        w={structure.w}
        d={structure.d}
        theme={theme}
        showSurface={!(photo.open && photo.bg === 'transparent')}
        showGrid={!photo.open}
        showFront={!photo.open}
        onPointerMove={(e, c) => !isTouch(e) && updateHover(hoverFromGround(c))}
        onPointerOut={() => setHover(null)}
        onClick={(e, c) => isTap(e) && act(hoverFromGround(c))}
      />
      <VoxelMesh
        voxels={structure.voxels}
        change={change}
        theme={theme}
        reduceMotion={reduceMotion}
        onPointerMove={(e, v) => !isTouch(e) && updateHover(hoverFromVoxel(v, e.face?.normal))}
        onPointerOut={() => setHover(null)}
        onClick={(e, v) => isTap(e) && act(hoverFromVoxel(v, e.face?.normal))}
      />
      {!photo.open && <Ghost hover={hover} color={color} voxels={structure.voxels} />}
      {cursor && !photo.open && <KeyboardCursor x={cursor.x} z={cursor.z} y={columnTop(structure, cursor.x, cursor.z)} />}
    </Canvas>
  );
}
