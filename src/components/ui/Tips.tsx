/** Her modülün ilk açılışında 3 adımlık "Nasıl kullanılır?" balonu. */
import { useState } from 'react';
import { useGame } from '../../game/store';
import { tr } from '../../data/tr';
import { IconCube } from './Icons';

export function Tips({ id, steps, open, onClose }: { id: string; steps: readonly { title: string; text: string }[]; open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const markTipsSeen = useGame((s) => s.markTipsSeen);
  if (!open) return null;
  const done = () => {
    markTipsSeen(id);
    setI(0);
    onClose();
  };
  const step = steps[i];
  return (
    <div className="tips" role="dialog" aria-label={step.title}>
      <h3><IconCube />{step.title}</h3>
      <p>{step.text}</p>
      <div className="tips-foot">
        <div className="tips-dots" aria-label={tr.tips.step(i + 1, steps.length)}>
          {steps.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {i < steps.length - 1 && <button className="btn btn-sm btn-ghost" onClick={done}>{tr.tips.skip}</button>}
          {i < steps.length - 1 ? (
            <button className="btn btn-sm btn-primary" onClick={() => setI(i + 1)}>{tr.tips.next}</button>
          ) : (
            <button className="btn btn-sm btn-primary" onClick={done}>{tr.tips.done}</button>
          )}
        </div>
      </div>
    </div>
  );
}
