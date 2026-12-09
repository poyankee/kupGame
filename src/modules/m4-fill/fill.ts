/**
 * Kutu doldurma: nesneler kat kat (y), her katta sıra sıra (z), her sırada tek tek (x) yerleşir.
 * Kutu boyları: a → x (uzunluk), b → z (genişlik), c → y (yükseklik).
 */
import { fitCount, type Dims } from '../../core/volume';

export type ItemType = 'unit' | 'brick' | 'big';
export const ITEM_DIMS: Record<ItemType, Dims> = { unit: { a: 1, b: 1, c: 1 }, brick: { a: 2, b: 1, c: 1 }, big: { a: 2, b: 2, c: 2 } };

export interface Slot { x: number; y: number; z: number; w: number; h: number; d: number; row: number; layer: number }

export function fillSlots(box: Dims, item: ItemType): { slots: Slot[]; full: boolean; perRow: number; perLayer: number } {
  const { orient, full } = fitCount(box, ITEM_DIMS[item]);
  const nx = Math.floor(box.a / orient.a), nz = Math.floor(box.b / orient.b), ny = Math.floor(box.c / orient.c);
  const slots: Slot[] = [];
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++)
        slots.push({ x: x * orient.a, y: y * orient.c, z: z * orient.b, w: orient.a, h: orient.c, d: orient.b, row: y * nz + z, layer: y });
  return { slots, full, perRow: nx, perLayer: nx * nz };
}

/** Bir sonraki adımın bitiş sayısı: tek / sıra / kat / hepsi. */
export function nextCount(filled: number, total: number, perRow: number, perLayer: number, mode: 'one' | 'row' | 'layer' | 'all'): number {
  if (mode === 'one') return Math.min(total, filled + 1);
  if (mode === 'all') return total;
  const unit = mode === 'row' ? perRow : perLayer;
  return Math.min(total, (Math.floor(filled / unit) + 1) * unit);
}
