/** Zemin: ızgara, gölge alan yüzey ve her zaman görünen "ÖN" oku (yapının önü = +z). */
import { useEffect, useMemo, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneTheme } from './useSceneTheme';
import { tr } from '../../data/tr';
import { upperTr } from '../../core/units';

function useFrontLabelTexture(color: string): THREE.Texture {
  const [ready, setReady] = useState(0);
  useEffect(() => {
    // Font yüklenince yeniden çiz (Rubik gömülü, CDN yok)
    document.fonts?.load('800 64px "Rubik"').then(() => setReady((r) => r + 1)).catch(() => {});
  }, []);
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = color;
    // ok (aşağı doğru = +z, izleyiciye doğru)
    g.beginPath();
    g.moveTo(128, 250);
    g.lineTo(60, 170);
    g.lineTo(100, 170);
    g.lineTo(100, 120);
    g.lineTo(156, 120);
    g.lineTo(156, 170);
    g.lineTo(196, 170);
    g.closePath();
    g.fill();
    g.font = '800 80px "Rubik", "Arial Black", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(upperTr(tr.views.frontLabel), 128, 62);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, ready]);
}

export function Ground({
  w, d, theme, onPointerMove, onPointerOut, onClick, showFront = true, showSurface = true, showGrid = true,
}: {
  w: number;
  d: number;
  theme: SceneTheme;
  onPointerMove?: (e: ThreeEvent<PointerEvent>, cell: { x: number; z: number }) => void;
  onPointerOut?: () => void;
  onClick?: (e: ThreeEvent<MouseEvent>, cell: { x: number; z: number }) => void;
  showFront?: boolean;
  showSurface?: boolean;
  showGrid?: boolean;
}) {
  const lines = useMemo(() => {
    const pts: number[] = [];
    for (let x = 0; x <= w; x++) pts.push(x, 0, 0, x, 0, d);
    for (let z = 0; z <= d; z++) pts.push(0, 0, z, w, 0, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [w, d]);
  const border = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, 0, 0, w, 0, 0, w, 0, d, w, 0, d, 0, 0, d, 0, 0, d, 0, 0, 0], 3));
    return g;
  }, [w, d]);
  const label = useFrontLabelTexture(theme.front);

  const cellOf = (p: THREE.Vector3) => ({ x: Math.floor(p.x), z: Math.floor(p.z) });
  const inGrid = (c: { x: number; z: number }) => c.x >= 0 && c.x < w && c.z >= 0 && c.z < d;

  return (
    <group>
      {/* Gölge alan zemin (yalnızca üstten görünür → alttan görünüm engellenmez) */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[w / 2, -0.001, d / 2]}
        receiveShadow
        visible={showSurface}
        onPointerMove={(e) => {
          const c = cellOf(e.point);
          if (inGrid(c) && onPointerMove) {
            e.stopPropagation();
            onPointerMove(e, c);
          }
        }}
        onPointerOut={() => onPointerOut?.()}
        onClick={(e) => {
          const c = cellOf(e.point);
          if (inGrid(c) && onClick) {
            e.stopPropagation();
            onClick(e, c);
          }
        }}
      >
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={theme.ground} roughness={0.95} side={THREE.FrontSide} />
      </mesh>
      {showGrid && (
        <>
          <lineSegments geometry={lines} position={[0, 0.002, 0]}>
            <lineBasicMaterial color={theme.grid} transparent opacity={0.9} />
          </lineSegments>
          <lineSegments geometry={border} position={[0, 0.003, 0]}>
            <lineBasicMaterial color={theme.gridStrong} />
          </lineSegments>
        </>
      )}
      {showFront && (
        <mesh rotation-x={-Math.PI / 2} position={[w / 2, 0.004, d + 0.85]}>
          <planeGeometry args={[1.4, 1.4]} />
          <meshBasicMaterial map={label} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}
