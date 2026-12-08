/**
 * Hazır görünümler için kamera yönleri. Hem 3B sahne hem de testler bunu kullanır;
 * böylece "ekrandaki görüntü = 2B panel" eşleşmesi testle doğrulanabilir.
 */
import type { ViewDir } from './views';

export type Vec3 = [number, number, number];

export interface ViewPose {
  /** Hedef noktadan kameraya doğru birim vektör. */
  dir: Vec3;
  /** Kameranın "yukarı" vektörü (ekranın üstü). */
  up: Vec3;
}

export const VIEW_POSES: Record<ViewDir, ViewPose> = {
  front: { dir: [0, 0, 1], up: [0, 1, 0] },
  back: { dir: [0, 0, -1], up: [0, 1, 0] },
  right: { dir: [1, 0, 0], up: [0, 1, 0] },
  left: { dir: [-1, 0, 0], up: [0, 1, 0] },
  // Üstten ve alttan bakışta yapının önü (+z) ekranın ALTINDA kalır → ekranın üstü −z.
  top: { dir: [0, 1, 0], up: [0, 0, -1] },
  bottom: { dir: [0, -1, 0], up: [0, 0, -1] },
};

/** İzometrik bakış: sağ-ön-üst köşeden. */
export const ISO_DIR: Vec3 = (() => {
  const v: Vec3 = [1, 0.82, 1.15];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
