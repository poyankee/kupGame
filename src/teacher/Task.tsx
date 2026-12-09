/** Öğretmen görevi (#/gorev?t=…&g=…): linkle gelen tek bir görev. Bozuk linkte nazik hata. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { decodeStructure } from '../core/share';
import { computeView, VIEW_DIRS, type ViewDir } from '../core/views';
import { maxHeight } from '../core/voxel';
import { maxCubes, minCubes, projectionsFromViews, viewsOf } from '../core/viewBounds';
import { ModuleShell, ResultBar } from '../components/game/ModuleShell';
import { NumberField } from '../components/game/NumberField';
import { GridEditor, emptyGrid, type Mark } from '../components/game/GridEditor';
import { StructureScene } from '../components/three/StructureScene';
import type { CamTarget } from '../components/three/CameraRig';
import { BuildTools, CAPTION, ViewCard, useBuilder, viewMismatch } from '../modules/m2-detective/Detective';
import { rewardCorrect, rewardWrong } from '../components/game/play';
import { IconCheck } from '../components/ui/Icons';
import { tr } from '../data/tr';

type TaskType = 'draw' | 'build' | 'count' | 'min' | 'max';
const TYPES: TaskType[] = ['draw', 'build', 'count', 'min', 'max'];

export function Task() {
  const [p] = useSearchParams();
  const type = (TYPES.includes(p.get('t') as TaskType) ? p.get('t') : null) as TaskType | null;
  const dirParam = p.get('d') as ViewDir;
  const dir: ViewDir = VIEW_DIRS.includes(dirParam) && dirParam !== 'bottom' ? dirParam : 'front';
  const s = useMemo(() => decodeStructure(p.get('g') ?? ''), [p]);
  const rows = s ? Math.max(3, maxHeight(s) + 1) : 3;
  const views = useMemo(() => (s ? viewsOf(s, rows) : null), [s, rows]);
  const target = useMemo(() => (s ? computeView(s, dir, rows) : null), [s, dir, rows]);
  const proj = useMemo(() => (views ? projectionsFromViews(views.front, views.right, views.top) : null), [views]);
  const B = useBuilder(s?.w ?? 4, s?.d ?? 4);
  const [grid, setGrid] = useState(() => emptyGrid(target?.rows ?? 1, target?.cols ?? 1));
  const [marks, setMarks] = useState<Mark[][] | null>(null);
  const [bad, setBad] = useState<ReturnType<typeof viewMismatch> | null>(null);
  const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);
  const [cam, setCam] = useState<{ target: CamTarget; seq: number }>({ target: 'iso', seq: 0 });
  useEffect(() => { if (target) setGrid(emptyGrid(target.rows, target.cols)); }, [target]);

  if (!s || !type || !views || !target || !proj || !s.voxels.length) {
    return (
      <ModuleShell title={tr.task.title} color={8}>
        <div className="panel" style={{ maxWidth: 520, margin: '40px auto' }}>
          <p>{tr.task.bad}</p>
          <Link className="btn btn-primary" to="/">{tr.task.home}</Link>
        </div>
      </ModuleShell>
    );
  }

  const finish = (ok: boolean, text: string) => {
    setRes({ ok, text });
    if (ok) rewardCorrect(0, 20); else rewardWrong(false);
  };
  const checkDraw = () => {
    const m: Mark[][] = target.cells.map((row, i) => row.map((c, j) => (c.filled && grid[i][j] ? 'ok' : grid[i][j] ? 'wrong' : c.filled ? 'missing' : null)));
    setMarks(m);
    const ok = m.every((r) => r.every((x) => x !== 'wrong' && x !== 'missing'));
    if (!ok) setCam((c) => ({ target: dir, seq: c.seq + 1 }));
    finish(ok, ok ? tr.task.done : tr.m2.drawWrong);
  };
  const checkBuild = () => {
    const mm = viewMismatch(B.s, views);
    setBad(mm);
    const n = Number(mm.front) + Number(mm.right) + Number(mm.top);
    if (n) return finish(false, tr.m2.buildBad(n));
    const want = type === 'min' ? minCubes(proj) : type === 'max' ? maxCubes(proj) : null;
    if (want !== null && B.s.voxels.length !== want) return finish(false, tr.m2.bonusCount(B.s.voxels.length));
    finish(true, tr.task.done);
  };

  const building = type === 'build' || type === 'min' || type === 'max';
  const ask = type === 'draw' ? tr.m2.drawAsk(tr.m2.viewNames[dir]) : type === 'count' ? tr.task.countAsk
    : type === 'min' ? tr.m2.bonusAskMin : type === 'max' ? tr.m2.bonusAskMax : tr.m2.buildAsk;

  return (
    <ModuleShell title={tr.task.title} color={8} tag={tr.teacher.taskTypes[type]}>
      <div className="game">
        <div className="game-stage">
          {building ? (
            <>
              <StructureScene structure={B.s} build={res?.ok ? undefined : B.build} change={B.change} height={rows + 1} />
              <div className="stage-overlay-top"><BuildTools tool={B.tool} setTool={B.setTool} onClear={() => B.reset()} count={B.s.voxels.length} /></div>
            </>
          ) : <StructureScene structure={s} camera={cam} height={rows} />}
        </div>
        <aside className="game-side">
          <h2 className="game-ask">{ask}</h2>
          {type === 'draw' && (
            <div className="draw-wrap">
              <div className="draw-head"><b>{tr.m2.viewNames[dir]}</b>{CAPTION[dir] && <small>{CAPTION[dir]}</small>}</div>
              <GridEditor cols={target.cols} rows={target.rows} value={grid} onChange={(g) => { setGrid(g); setMarks(null); if (!res?.ok) setRes(null); }} marks={marks} disabled={!!res?.ok} ground={dir !== 'top'} label={ask} />
            </div>
          )}
          {building && (
            <div className="vcards">
              <ViewCard view={views.front} title={tr.views.front} bad={bad?.front} />
              <ViewCard view={views.right} title={tr.views.right} bad={bad?.right} />
              <ViewCard view={views.top} title={tr.views.top} bad={bad?.top} />
            </div>
          )}
          {type === 'count' && <NumberField label={ask} unit={tr.quiz.cubeUnit} disabled={!!res?.ok} onSubmit={(v) => finish(v === s.voxels.length, v === s.voxels.length ? tr.task.done : tr.feedback.almost[1])} />}
          {res && <ResultBar state={res.ok ? 'good' : 'bad'} text={res.text} />}
          <div className="game-actions">
            {type === 'draw' && !res?.ok && <button className="btn btn-primary" onClick={checkDraw}><IconCheck />{tr.game.check}</button>}
            {building && !res?.ok && <button className="btn btn-primary" onClick={checkBuild} disabled={!B.s.voxels.length}><IconCheck />{tr.game.check}</button>}
            {res?.ok && <Link className="btn" to="/">{tr.task.home}</Link>}
          </div>
        </aside>
      </div>
    </ModuleShell>
  );
}
