/**
 * M1 ödülleri. İlerleme 4 kilometre taşından oluşur (her biri %25):
 * ilk yapı (5+ küp), hazır görünüme bakmak, yapıyı döndürmek, kaydetmek ya da paylaşmak.
 */
import { useGame } from '../../game/store';
import { useWorkshop } from './store';

const MILESTONES = ['m1.build', 'm1.view', 'm1.rotate', 'm1.keep'] as const;
type Milestone = (typeof MILESTONES)[number];

const XP: Record<Milestone, number> = { 'm1.build': 25, 'm1.view': 10, 'm1.rotate': 10, 'm1.keep': 15 };

export function milestone(m: Milestone) {
  const g = useGame.getState();
  if (!g.claimOnce(m, XP[m])) return;
  const done = MILESTONES.filter((k) => useGame.getState().claimed.includes(k)).length;
  g.setProgress('m1', done * 25, done >= 4 ? 3 : done >= 2 ? 2 : 1);
}

export function onCubeAdded() {
  if (useWorkshop.getState().structure.voxels.length >= 5) {
    milestone('m1.build');
    useGame.getState().awardBadge('architect');
  }
}
