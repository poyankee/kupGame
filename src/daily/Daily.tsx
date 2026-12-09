/** Günün Yapısı: tarihten türetilen seed ile herkese aynı "Yapıyı Kur" meydan okuması (sunucusuz). */
import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../core/rng';
import { minCubes, projectionsFromViews } from '../core/viewBounds';
import { ModuleShell, ResultBar } from '../components/game/ModuleShell';
import { StructureScene } from '../components/three/StructureScene';
import { BuildTools, ViewCard, useBuilder, viewMismatch } from '../modules/m2-detective/Detective';
import { buildTask } from '../modules/m2-detective/gen';
import { rewardCorrect, rewardWrong } from '../components/game/play';
import { IconCalendar, IconCheck } from '../components/ui/Icons';
import { useGame } from '../game/store';
import { sfx } from '../game/sound';
import { tr } from '../data/tr';
import { dailyStreak, dateKey } from './streak';

export function Daily() {
  const today = useMemo(() => new Date(), []);
  const key = dateKey(today);
  // Hafta içi orta, hafta sonu zor
  const level = today.getDay() === 0 || today.getDay() === 6 ? 'hard' : 'medium';
  const task = useMemo(() => buildTask(createRng(`gunun-yapisi|${key}`), level), [key, level]);
  const done = useGame((s) => s.dailyDone);
  const solvedToday = done.includes(key);
  const B = useBuilder(task.target.w, task.target.d);
  const [bad, setBad] = useState<ReturnType<typeof viewMismatch> | null>(null);
  const [state, setState] = useState<'play' | 'good' | 'bad' | 'bonus'>('play');
  const [t0] = useState(() => Date.now());
  const [took, setTook] = useState<number | null>(null);
  const min = useMemo(() => minCubes(projectionsFromViews(task.views.front, task.views.right, task.views.top)) ?? 0, [task]);
  const streak = dailyStreak(done, today);

  useEffect(() => { if (streak >= 5) useGame.getState().awardBadge('determined'); }, [streak]);

  const check = () => {
    const mm = viewMismatch(B.s, task.views);
    setBad(mm);
    if (mm.front || mm.right || mm.top) { rewardWrong(false); setState('bad'); return; }
    const first = !useGame.getState().dailyDone.includes(key);
    if (first) {
      useGame.getState().markDaily(key);
      rewardCorrect(0, 30);
      setTook(Math.round((Date.now() - t0) / 1000));
    } else sfx.success();
    if (B.s.voxels.length === min && useGame.getState().claimOnce(`daily.bonus.${key}`, 15)) setState('bonus');
    else setState('good');
  };
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const msg = state === 'bonus' ? `${tr.daily.solved} ${tr.daily.bonusOk}` : state === 'good' ? (took !== null ? `${tr.daily.solved} ${tr.daily.time(fmt(took))}` : tr.daily.solvedBefore) : state === 'bad' ? tr.m2.buildBad(Number(bad?.front) + Number(bad?.right) + Number(bad?.top)) : '';

  return (
    <ModuleShell title={tr.daily.title} color={8} aside={<span className="chip chip-accent"><IconCalendar width={16} height={16} />{today.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>}>
      <div className="game">
        <div className="game-stage">
          <StructureScene structure={B.s} build={B.build} change={B.change} height={task.rows + 1} label={tr.daily.ask} />
          <div className="stage-overlay-top"><BuildTools tool={B.tool} setTool={B.setTool} onClear={() => B.reset()} count={B.s.voxels.length} /></div>
        </div>
        <aside className="game-side">
          <div className="row">
            <span className="chip">{tr.game.levels[level]}</span>
            <span className="chip">{tr.daily.streak(streak)}</span>
            {solvedToday && <span className="chip chip-accent"><IconCheck width={14} height={14} />{tr.daily.solved}</span>}
          </div>
          <h2 className="game-ask">{tr.daily.ask}</h2>
          <div className="vcards">
            <ViewCard view={task.views.front} title={tr.views.front} bad={bad?.front} />
            <ViewCard view={task.views.right} title={tr.views.right} bad={bad?.right} />
            <ViewCard view={task.views.top} title={tr.views.top} bad={bad?.top} />
          </div>
          <p className="muted">{tr.daily.bonus(min)}</p>
          <ResultBar state={state === 'play' ? 'idle' : state === 'bad' ? 'bad' : 'good'} text={msg} />
          <div className="game-actions"><button className="btn btn-primary" onClick={check} disabled={!B.s.voxels.length}><IconCheck />{tr.game.check}</button></div>
        </aside>
      </div>
    </ModuleShell>
  );
}
