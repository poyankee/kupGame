/**
 * Ana sayfanın arka planı: yavaşça dönen, kendiliğinden kurulup dağılan bir küp yapısı.
 * Hafif: tek InstancedMesh, düşük dpr, sekme gizliyken durur.
 */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SAMPLES } from '../data/sample-structures';
import { PALETTE } from '../theme/palette';
import { edgeTexture, glowTexture } from '../components/three/cubeMaterial';
import { useSceneTheme } from '../components/three/useSceneTheme';
import { useGame } from '../game/store';

const ORDER = ['castle', 'pyramid', 'bridge', 'tower', 'stairs', 'letterU'];
const STEP = 0.07; // saniye / küp
const HOLD = 2.6;

function Cubes({ still }: { still: boolean }) {
  const theme = useSceneTheme();
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const group = useRef<THREE.Group>(null!);
  const shapes = useMemo(
    () => ORDER.map((id) => {
      const s = SAMPLES.find((x) => x.id === id)!.structure;
      const vox = [...s.voxels].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
      return { vox, cx: s.w / 2, cz: s.d / 2 };
    }),
    [],
  );
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: edgeTexture(), emissiveMap: glowTexture(), roughness: 0.5 }), []);
  mat.emissive.set(theme.edgeGlow);
  mat.emissiveIntensity = theme.edgeGlowStrength;
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), c: new THREE.Color() }), []);
  const t0 = useRef(performance.now());

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    if (!still) group.current.rotation.y += dt * 0.25;
    const elapsed = still ? 1e9 : (performance.now() - t0.current) / 1000;
    let acc = 0, idx = 0, local = 0;
    // hangi şekil, döngünün neresinde?
    const durs = shapes.map((s) => s.vox.length * STEP * 2 + HOLD + 0.6);
    const total = durs.reduce((a, b) => a + b, 0);
    const tt = still ? durs[0] * 0.5 : elapsed % total;
    for (let i = 0; i < shapes.length; i++) {
      if (tt < acc + durs[i]) { idx = i; local = tt - acc; break; }
      acc += durs[i];
    }
    const sh = shapes[idx];
    const n = sh.vox.length;
    const build = n * STEP;
    let i = 0;
    for (let k = 0; k < n; k++) {
      const v = sh.vox[k];
      const tin = local - k * STEP;
      const tout = local - (build + HOLD) - (n - 1 - k) * STEP;
      let sc = 0, dy = 0;
      if (still) sc = 1;
      else if (tin > 0) {
        const a = Math.min(1, tin / 0.35);
        sc = 1;
        dy = (1 - a) * (1 - a) * 3;
        if (tout > 0) {
          const b = Math.min(1, tout / 0.3);
          sc = 1 - b;
          dy = b * 1.5;
        }
      }
      if (sc <= 0.001) continue;
      tmp.p.set(v.x - sh.cx + 0.5, v.y + 0.5 + dy, v.z - sh.cz + 0.5);
      tmp.s.setScalar(sc);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      m.setMatrixAt(i, tmp.m);
      m.setColorAt(i, tmp.c.set(PALETTE[(v.color + idx) % PALETTE.length]));
      i++;
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group ref={group} rotation={[0, 0.6, 0]}>
      <instancedMesh ref={mesh} args={[geo, mat, 64]} frustumCulled={false} />
    </group>
  );
}

export function HomeCubes() {
  const theme = useSceneTheme();
  const reduce = useGame((s) => s.reduceMotion);
  const prefersReduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [7, 6, 9], fov: 35 }} gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 1.4, 0)} style={{ pointerEvents: 'none' }} aria-hidden="true">
      <ambientLight intensity={theme.ambient} />
      <directionalLight position={[5, 10, 7]} intensity={theme.sun} />
      <hemisphereLight args={[theme.night ? '#9bb8ff' : '#ffffff', theme.night ? '#2a1d5c' : '#c8d2ff', 0.5]} />
      <Cubes still={reduce || prefersReduce} />
    </Canvas>
  );
}
