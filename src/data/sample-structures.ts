/**
 * Hazır örnek yapılar. Her yapı katman katman yazılır:
 * layers[y] = satırlar (ilk satır = en ARKA, son satır = ÖN), her karakter bir x sütunu.
 * Rakam = renk numarası (0–7, bkz. theme/palette.ts), '.' = boş.
 */
import { centerIn, isGrounded, type Structure, type Voxel } from '../core/voxel';
import { tr } from './tr';

export interface Sample {
  id: keyof typeof tr.samples;
  structure: Structure;
  /** Havada duran küp varsa yerçekimi kapalı yüklenir. */
  grounded: boolean;
}

function fromLayers(layers: string[][]): Structure {
  const voxels: Voxel[] = [];
  let w = 0, d = 0;
  layers.forEach((rows, y) => {
    d = Math.max(d, rows.length);
    rows.forEach((row, z) => {
      w = Math.max(w, row.length);
      [...row].forEach((ch, x) => {
        if (ch !== '.' && ch !== ' ') voxels.push({ x, y, z, color: Number(ch) });
      });
    });
  });
  return { w, d, voxels };
}

const RAW: Record<Sample['id'], string[][]> = {
  L: [
    ['4..', '4..', '444'],
    ['4..', '...', '...'],
  ],
  T: [['.1.', '.1.', '111'], ['.1.', '...', '...']],
  stairs: [['0000'], ['.000'], ['..00'], ['...0']],
  bridge: [
    ['5...5', '5...5'],
    ['5...5', '5...5'],
    ['33333', '33333'],
  ],
  castle: [
    ['4444', '4..4', '4..4', '4444'],
    ['4444', '4..4', '4..4', '4444'],
    ['7.77', '....', '....', '77.7'],
  ],
  pyramid: [
    ['00000', '00000', '00000', '00000', '00000'],
    ['.....', '.333.', '.333.', '.333.', '.....'],
    ['.....', '.....', '..5..', '.....', '.....'],
  ],
  plus: [['.2.', '222', '.2.'], ['...', '.2.', '...']],
  letterU: [['6.6', '666'], ['6.6', '...'], ['6.6', '...']],
  letterH: [['1.1'], ['111'], ['1.1']],
  tower: [['44', '44'], ['11', '11'], ['44', '44'], ['11', '11'], ['3.', '.3']],
  arch: [['2..2'], ['2..2'], ['2222']],
  snake: [['22..', '.22.', '..22', '...5']],
};

export const SAMPLES: Sample[] = (Object.keys(RAW) as Sample['id'][]).map((id) => {
  const s = fromLayers(RAW[id]);
  return { id, structure: s, grounded: isGrounded(s) };
});

export function sampleForGrid(sample: Sample, w: number, d: number): Structure {
  return centerIn(sample.structure, w, d);
}
