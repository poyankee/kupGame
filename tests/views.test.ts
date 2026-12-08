import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { computeView, mirrorView, sameSilhouette, viewToStrings, VIEW_DIRS, type ViewDir } from '../src/core/views';
import { fromHeightMap, rotateY, type Structure } from '../src/core/voxel';
import { VIEW_POSES } from '../src/core/camera';
import { createRng } from '../src/core/rng';

const v = (s: Structure, dir: ViewDir, h: number, mode: 'silhouette' | 'count' = 'silhouette') =>
  viewToStrings(computeView(s, dir, h), mode);

// h[x][z]
const L = fromHeightMap([
  [1, 2], // x=0: arka (z=0) 1, ön (z=1) 2
  [0, 1],
  [0, 1],
]);

const T: Structure = {
  w: 3,
  d: 3,
  voxels: [
    { x: 0, y: 0, z: 2, color: 1 },
    { x: 1, y: 0, z: 2, color: 1 },
    { x: 2, y: 0, z: 2, color: 1 },
    { x: 1, y: 0, z: 1, color: 2 },
    { x: 1, y: 0, z: 0, color: 2 },
    { x: 1, y: 1, z: 0, color: 2 },
  ],
};

const STAIRS = fromHeightMap([[1], [2], [3]]);

describe('görünümler — L yapısı', () => {
  it('önden', () => expect(v(L, 'front', 2)).toEqual(['#..', '###']));
  it('arkadan', () => expect(v(L, 'back', 2)).toEqual(['..#', '###']));
  it('sağdan (önü solda)', () => expect(v(L, 'right', 2)).toEqual(['#.', '##']));
  it('soldan (önü sağda)', () => expect(v(L, 'left', 2)).toEqual(['.#', '##']));
  it('üstten (önü altta)', () => expect(v(L, 'top', 2)).toEqual(['#..', '###']));
  it('üstten sayılı', () => expect(v(L, 'top', 2, 'count')).toEqual(['1..', '211']));
  it('alttan', () => expect(v(L, 'bottom', 2)).toEqual(['..#', '###']));
});

describe('görünümler — T yapısı', () => {
  it('önden', () => expect(v(T, 'front', 2)).toEqual(['.#.', '###']));
  it('arkadan', () => expect(v(T, 'back', 2)).toEqual(['.#.', '###']));
  it('sağdan', () => expect(v(T, 'right', 2)).toEqual(['..#', '###']));
  it('soldan', () => expect(v(T, 'left', 2)).toEqual(['#..', '###']));
  it('üstten', () => expect(v(T, 'top', 2)).toEqual(['.#.', '.#.', '###']));
  it('üstten sayılı', () => expect(v(T, 'top', 2, 'count')).toEqual(['.2.', '.1.', '111']));
  it('alttan', () => expect(v(T, 'bottom', 2)).toEqual(['.#.', '.#.', '###']));
  it('renkli önden: bakana en yakın küp', () => {
    const g = computeView(T, 'front', 2);
    expect(g.cells.map((r) => r.map((c) => c.color))).toEqual([
      [null, 2, null],
      [1, 1, 1],
    ]);
  });
  it('renkli arkadan: arkadaki gövde öndedir', () => {
    const g = computeView(T, 'back', 2);
    expect(g.cells.map((r) => r.map((c) => c.color))).toEqual([
      [null, 2, null],
      [1, 2, 1],
    ]);
  });
});

describe('görünümler — merdiven', () => {
  it('önden', () => expect(v(STAIRS, 'front', 3)).toEqual(['..#', '.##', '###']));
  it('arkadan', () => expect(v(STAIRS, 'back', 3)).toEqual(['#..', '##.', '###']));
  it('sağdan', () => expect(v(STAIRS, 'right', 3)).toEqual(['#', '#', '#']));
  it('soldan', () => expect(v(STAIRS, 'left', 3)).toEqual(['#', '#', '#']));
  it('üstten sayılı', () => expect(v(STAIRS, 'top', 3, 'count')).toEqual(['123']));
  it('alttan sayılı (sağ–sol ayna)', () => expect(v(STAIRS, 'bottom', 3, 'count')).toEqual(['321']));
});

function randomStructure(seed: number, gravity = true): Structure {
  const r = createRng(seed);
  const w = r.int(1, 5), d = r.int(1, 5);
  const voxels = [];
  for (let x = 0; x < w; x++)
    for (let z = 0; z < d; z++) {
      if (gravity) {
        const h = r.int(0, 4);
        for (let y = 0; y < h; y++) voxels.push({ x, y, z, color: r.int(0, 7) });
      } else for (let y = 0; y < 4; y++) if (r.next() < 0.3) voxels.push({ x, y, z, color: r.int(0, 7) });
    }
  return { w, d, voxels };
}

describe('ayna ilişkileri', () => {
  it('arkadan = önden aynası, soldan = sağdan aynası, alttan = üstten aynası', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = randomStructure(seed, seed % 2 === 0);
      expect(sameSilhouette(computeView(s, 'back'), mirrorView(computeView(s, 'front')))).toBe(true);
      expect(sameSilhouette(computeView(s, 'left'), mirrorView(computeView(s, 'right')))).toBe(true);
      expect(sameSilhouette(computeView(s, 'bottom'), mirrorView(computeView(s, 'top')))).toBe(true);
    }
  });
});

describe('yapıyı döndürme', () => {
  it('+90° sonra yeni önden görünüm = eski soldan; yeni sağdan = eski önden (renk dahil)', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = randomStructure(seed, seed % 3 !== 0);
      const r = rotateY(s, 1);
      expect(computeView(r, 'front')).toEqual({ ...computeView(s, 'left'), dir: 'front' });
      expect(computeView(r, 'right')).toEqual({ ...computeView(s, 'front'), dir: 'right' });
    }
  });
  it('−90° sonra yeni önden görünüm = eski sağdan', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = randomStructure(seed);
      expect(computeView(rotateY(s, -1), 'front')).toEqual({ ...computeView(s, 'right'), dir: 'front' });
    }
  });
  it('dört kez döndürünce yapı aynı kalır', () => {
    const s = randomStructure(42);
    const r = rotateY(rotateY(rotateY(rotateY(s, 1), 1), 1), 1);
    expect(r.w).toBe(s.w);
    expect(new Set(r.voxels.map((q) => `${q.x},${q.y},${q.z},${q.color}`))).toEqual(
      new Set(s.voxels.map((q) => `${q.x},${q.y},${q.z},${q.color}`)),
    );
    expect(rotateY(rotateY(s, 1), -1).voxels).toEqual(s.voxels);
  });
});

describe('kamera ↔ 2B panel eşleşmesi', () => {
  // Her hazır görünümün kamerası ile küplerin ekrandaki sırası, paneldeki sütun/satır sırasıyla aynı olmalı.
  it.each(VIEW_DIRS)('%s', (dir) => {
    const w = 5, d = 4;
    const pose = VIEW_POSES[dir];
    const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
    const target = new THREE.Vector3(w / 2, 2, d / 2);
    cam.up.set(...pose.up);
    cam.position.copy(target).addScaledVector(new THREE.Vector3(...pose.dir), 30);
    cam.lookAt(target);
    cam.updateMatrixWorld();
    const r = createRng(dir);
    for (let i = 0; i < 60; i++) {
      const vox = { x: r.int(0, w - 1), y: r.int(0, 3), z: r.int(0, d - 1), color: 0 };
      const g = computeView({ w, d, voxels: [vox] }, dir, 4);
      let col = -1, row = -1;
      g.cells.forEach((rw, t) => rw.forEach((c, ci) => { if (c.filled) { col = ci; row = t; } }));
      // Panel hücresinin merkezi, NDC koordinatlarında
      const p = new THREE.Vector3(vox.x + 0.5, vox.y + 0.5, vox.z + 0.5).project(cam);
      // Aynı yapıdaki başka bir küple sıralama karşılaştırması
      const other = { x: r.int(0, w - 1), y: r.int(0, 3), z: r.int(0, d - 1), color: 0 };
      const g2 = computeView({ w, d, voxels: [other] }, dir, 4);
      let col2 = -1, row2 = -1;
      g2.cells.forEach((rw, t) => rw.forEach((c, ci) => { if (c.filled) { col2 = ci; row2 = t; } }));
      const p2 = new THREE.Vector3(other.x + 0.5, other.y + 0.5, other.z + 0.5).project(cam);
      const eps = 1e-6;
      const sx = Math.abs(p2.x - p.x) < eps ? 0 : Math.sign(p2.x - p.x);
      const sy = Math.abs(p2.y - p.y) < eps ? 0 : Math.sign(p2.y - p.y);
      expect(sx).toBe(Math.sign(col2 - col)); // sağa gidince sütun artar
      expect(sy).toBe(Math.sign(row - row2)); // yukarı gidince satır indeksi azalır (t=0 en üst)
    }
  });
});
