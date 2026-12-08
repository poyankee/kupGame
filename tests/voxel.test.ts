import { describe, expect, it } from 'vitest';
import { addVoxel, emptyStructure, heightMap, isGrounded, removeVoxel, settle, columnTop, resolveAddTarget } from '../src/core/voxel';

describe('yerçekimi', () => {
  it('küp sütunun en üstüne konur', () => {
    let s = emptyStructure(4, 4);
    s = addVoxel(s, { x: 1, y: 0, z: 1 }, 0, true)!.structure;
    // y=5 istense de yerçekimi onu y=1'e indirir
    s = addVoxel(s, { x: 1, y: 5, z: 1 }, 0, true)!.structure;
    expect(columnTop(s, 1, 1)).toBe(2);
    expect(isGrounded(s)).toBe(true);
  });
  it('serbest modda havada durabilir', () => {
    const s = addVoxel(emptyStructure(4, 4), { x: 1, y: 3, z: 1 }, 0, false)!.structure;
    expect(isGrounded(s)).toBe(false);
    const st = settle(s);
    expect(st.structure.voxels[0].y).toBe(0);
    expect(st.change.moved).toHaveLength(1);
  });
  it('ortadan silinince üstündekiler bir kat düşer', () => {
    let s = emptyStructure(4, 4);
    for (let i = 0; i < 3; i++) s = addVoxel(s, { x: 0, y: 0, z: 0 }, i, true)!.structure;
    const r = removeVoxel(s, { x: 0, y: 1, z: 0 }, true)!;
    expect(r.change.moved).toHaveLength(1);
    expect(r.structure.voxels.map((v) => [v.y, v.color]).sort()).toEqual([[0, 0], [1, 2]]);
    expect(heightMap(r.structure)[0][0]).toBe(2);
  });
  it('ızgara dışına ve 8 kattan yükseğe küp konmaz', () => {
    let s = emptyStructure(4, 4);
    expect(resolveAddTarget(s, { x: 4, y: 0, z: 0 }, true)).toBeNull();
    for (let i = 0; i < 8; i++) s = addVoxel(s, { x: 0, y: 0, z: 0 }, 0, true)!.structure;
    expect(addVoxel(s, { x: 0, y: 0, z: 0 }, 0, true)).toBeNull();
  });
});
