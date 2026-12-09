/**
 * M2 — Görünüm Dedektifi: Görünümü Çiz · Yapıyı Kur · Hangi Yapı? · Hız Modu.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createRng } from '../../core/rng';
import type { Level } from '../../core/generate';
import { computeView, mirrorView, type ViewDir, type ViewGrid } from '../../core/views';
import { addVoxel, emptyChange, removeVoxel, type Cell3, type Change, type Structure } from '../../core/voxel';
import { maxCubes, minCubes, projectionsFromViews, projectionsOf } from '../../core/viewBounds';
import { StructureScene } from '../../components/three/StructureScene';
import type { CamTarget } from '../../components/three/CameraRig';
import { ViewGridSvg } from '../../components/ui/ViewPanel';
import { GridEditor, emptyGrid, type Mark } from '../../components/game/GridEditor';
import { LevelPicker, ModuleShell, ResultBar } from '../../components/game/ModuleShell';
import { countToward, makeMilestones, praise, rewardCorrect, rewardWrong, speedRecord } from '../../components/game/play';
import { IconBolt, IconCheck, IconCube, IconPlus, IconSearch, IconTimer, IconTrash, IconBrush } from '../../components/ui/Icons';
import { useGame } from '../../game/store';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';
import { buildTask, drawTask, viewChoice, whichTask, puzzleStructure, rowsFor, DIRS_BY_LEVEL } from './gen';

type Tab = 'draw' | 'build' | 'which' | 'speed';
const LEVELS: { id: Level; label: string }[] = (['easy', 'medium', 'hard'] as Level[]).map((id) => ({ id, label: tr.game.levels[id] }));

export const m2Milestone = makeMilestones('m2', { draw: 20, build: 25, which: 20, bonus: 25, speed: 20, hard: 30 });

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export const CAPTION: Partial<Record<ViewDir, string>> = {
  right: tr.views.frontOnLeft,
  left: tr.views.frontOnRight,
  top: tr.views.frontAtBottom,
};

/** Hedef görünüm kartı (başlık + ızgara + ipucu yazısı). */
export function ViewCard({ view, title, bad, cell = 20 }: { view: ViewGrid; title: string; bad?: boolean; cell?: number }) {
  return (
    <section className={`vcard${bad ? ' is-bad' : ''}`}>
      <header>
        <b>{title}</b>
        {CAPTION[view.dir] && <small>{CAPTION[view.dir]}</small>}
      </header>
      <ViewGridSvg view={view} cell={cell} label={title} />
    </section>
  );
}

function useCam() {
  const [cam, setCam] = useState<{ target: CamTarget; seq: number }>({ target: 'iso', seq: 0 });
  const fly = (target: CamTarget) => setCam((c) => ({ target, seq: c.seq + 1 }));
  return [cam, fly] as const;
}

function useStreak() {
  const [streak, setStreak] = useState(0);
  const good = (xp: number) => {
    rewardCorrect(streak, xp);
    setStreak((s) => s + 1);
  };
  const bad = () => {
    rewardWrong(streak >= 3);
    setStreak(0);
  };
  return { streak, good, bad };
}

/* ------------------------------------------------------------------ */
/* 1. Görünümü Çiz                                                     */
/* ------------------------------------------------------------------ */
function DrawGame({ level }: { level: Level }) {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => drawTask(createRng(seed), level), [seed, level]);
  const { cols, rows } = task.target;
  const [grid, setGrid] = useState(() => emptyGrid(rows, cols));
  const [marks, setMarks] = useState<Mark[][] | null>(null);
  const [state, setState] = useState<'play' | 'good' | 'bad'>('play');
  const [mirror, setMirror] = useState(false);
  const [cam, fly] = useCam();
  const { streak, good, bad } = useStreak();

  useEffect(() => {
    setGrid(emptyGrid(task.target.rows, task.target.cols));
    setMarks(null);
    setState('play');
    setMirror(false);
    fly('iso');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  const dirName = tr.m2.viewNames[task.dir];
  const check = () => {
    const t = task.target;
    const m: Mark[][] = t.cells.map((row, i) => row.map((c, j) => {
      const on = grid[i][j];
      return c.filled && on ? 'ok' : on ? 'wrong' : c.filled ? 'missing' : null;
    }));
    const right = m.every((row) => row.every((x) => x !== 'wrong' && x !== 'missing'));
    setMarks(m);
    const side = task.dir === 'right' || task.dir === 'left';
    if (right) {
      good(level === 'hard' ? 20 : level === 'medium' ? 15 : 10);
      setState('good');
      countToward('m2.views', 'sharpEye', 10);
      if (side) countToward('m2.mirrorSafe', 'mirrorHunter', 5);
      m2Milestone('draw');
      if (level === 'hard') m2Milestone('hard');
    } else {
      bad();
      setState('bad');
      const mv = mirrorView(t);
      const isMirror = side && mv.cells.every((row, i) => row.every((c, j) => c.filled === grid[i][j]));
      if (isMirror) {
        setMirror(true);
        useGame.getState().resetStat('m2.mirrorSafe');
      }
      fly(task.dir);
    }
  };

  return (
    <div className="game">
      <div className="game-stage">
        <StructureScene structure={task.structure} camera={cam} enableRotate={level !== 'hard'} height={rows} label={tr.m2.drawAsk(dirName)} />
        {level === 'hard' && <p className="stage-note">{tr.m2.fixedCam}</p>}
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m2.drawAsk(dirName)}</h2>
        <div className="draw-wrap">
          <div className="draw-head"><b>{dirName}</b>{CAPTION[task.dir] && <small>{CAPTION[task.dir]}</small>}</div>
          <GridEditor
            cols={cols}
            rows={rows}
            value={grid}
            onChange={(g) => { setGrid(g); if (state !== 'play') { setMarks(null); setState('play'); } }}
            marks={marks}
            disabled={state === 'good'}
            ground={task.dir !== 'top'}
            label={dirName}
          />
          {marks && (
            <div className="legend">
              <span className="lg lg-ok">{tr.m2.legend.ok}</span>
              <span className="lg lg-wrong">{tr.m2.legend.wrong}</span>
              <span className="lg lg-missing">{tr.m2.legend.missing}</span>
            </div>
          )}
        </div>
        {mirror && (
          <div className="mirror-card" role="note">
            <div className="mirror-anim" aria-hidden="true"><ViewGridSvg view={task.target} cell={14} /></div>
            <div><b>{tr.m2.mirrorTitle}</b><p>{tr.m2.mirrorText}</p></div>
          </div>
        )}
        <ResultBar state={state === 'play' ? 'idle' : state} text={state === 'good' ? praise() : state === 'bad' ? (mirror ? tr.feedback.mirror : tr.m2.drawWrong) : ''} streak={streak} />
        <div className="game-actions">
          {state !== 'good' && <button className="btn btn-primary" onClick={check}><IconCheck />{tr.game.check}</button>}
          {state !== 'play' && <button className={`btn ${state === 'good' ? 'btn-primary' : ''}`} onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button>}
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Yapıyı Kur                                                       */
/* ------------------------------------------------------------------ */
export function useBuilder(w: number, d: number) {
  const [s, setS] = useState<Structure>({ w, d, voxels: [] });
  const [change, setChange] = useState<{ seq: number; change: Change }>({ seq: 0, change: emptyChange() });
  const [tool, setTool] = useState<'add' | 'remove'>('add');
  const reset = (nw = w, nd = d) => { setS({ w: nw, d: nd, voxels: [] }); setChange((c) => ({ seq: c.seq + 1, change: emptyChange() })); };
  const onAdd = (c: Cell3) => {
    const r = addVoxel(s, c, [1, 2, 3, 4][c.y % 4], true);
    if (!r) return;
    setS(r.structure);
    setChange((x) => ({ seq: x.seq + 1, change: r.change }));
    sfx.place(1 + Math.min(0.5, c.y * 0.06));
  };
  const onRemove = (c: Cell3) => {
    const r = removeVoxel(s, c, true);
    if (!r) return;
    setS(r.structure);
    setChange((x) => ({ seq: x.seq + 1, change: r.change }));
    sfx.remove();
  };
  return { s, setS, change, tool, setTool, reset, build: { tool, color: 1, onAdd, onRemove } };
}

export function BuildTools({ tool, setTool, onClear, count }: { tool: 'add' | 'remove'; setTool: (t: 'add' | 'remove') => void; onClear: () => void; count: number }) {
  return (
    <div className="build-tools">
      <div className="seg" role="radiogroup">
        <button role="radio" aria-checked={tool === 'add'} className={`btn btn-sm seg-btn${tool === 'add' ? ' is-on' : ''}`} onClick={() => setTool('add')}><IconPlus />{tr.game.tool.add}</button>
        <button role="radio" aria-checked={tool === 'remove'} className={`btn btn-sm seg-btn${tool === 'remove' ? ' is-on' : ''}`} onClick={() => setTool('remove')}><IconTrash />{tr.game.tool.remove}</button>
      </div>
      <span className="counter-chip"><IconCube />{tr.game.cubes(count)}</span>
      <button className="btn btn-sm btn-ghost" onClick={onClear} disabled={!count}><IconBrush />{tr.game.clear}</button>
    </div>
  );
}

/** Kurulan yapı hedef görünümlere uyuyor mu? Hangi görünümler tutmuyor? */
export function viewMismatch(s: Structure, views: { front: ViewGrid; right: ViewGrid; top: ViewGrid }) {
  const a = projectionsOf(s), b = projectionsFromViews(views.front, views.right, views.top);
  const eq = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  return {
    front: !eq(a.F, b.F),
    right: !eq(a.R, b.R),
    top: !a.T.every((col, x) => col.every((v, z) => v === b.T[x]?.[z])),
  };
}

function BuildGame({ level }: { level: Level }) {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => buildTask(createRng(seed), level), [seed, level]);
  const B = useBuilder(task.target.w, task.target.d);
  const [mode, setMode] = useState<'main' | 'min' | 'max'>('main');
  const [bad, setBad] = useState<{ front: boolean; right: boolean; top: boolean } | null>(null);
  const [state, setState] = useState<'play' | 'good' | 'bad'>('play');
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState<{ main: boolean; min: boolean; max: boolean }>({ main: false, min: false, max: false });
  const { streak, good, bad: wrong } = useStreak();
  const p = useMemo(() => projectionsFromViews(task.views.front, task.views.right, task.views.top), [task]);
  const min = useMemo(() => minCubes(p) ?? 0, [p]);
  const max = useMemo(() => maxCubes(p) ?? 0, [p]);

  useEffect(() => {
    B.reset(task.target.w, task.target.d);
    setMode('main'); setBad(null); setState('play'); setMsg('');
    setDone({ main: false, min: false, max: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  const check = () => {
    const mm = viewMismatch(B.s, task.views);
    const nBad = Number(mm.front) + Number(mm.right) + Number(mm.top);
    setBad(mm);
    if (nBad) {
      wrong(); setState('bad'); setMsg(tr.m2.buildBad(nBad));
      return;
    }
    const n = B.s.voxels.length;
    if (mode === 'main') {
      good(level === 'hard' ? 25 : level === 'medium' ? 20 : 15);
      setState('good'); setMsg(tr.m2.buildOk); setDone((d) => ({ ...d, main: true }));
      m2Milestone('build');
      if (level === 'hard') m2Milestone('hard');
    } else if ((mode === 'min' && n === min) || (mode === 'max' && n === max)) {
      good(20);
      setState('good'); setMsg(mode === 'min' ? tr.m2.bonusMinOk : tr.m2.bonusMaxOk);
      setDone((d) => ({ ...d, [mode]: true }));
      m2Milestone('bonus');
    } else {
      wrong(); setState('bad'); setMsg(tr.m2.bonusCount(n));
    }
  };
  const startBonus = (m: 'min' | 'max') => { sfx.ui(); setMode(m); B.reset(); setBad(null); setState('play'); setMsg(''); };

  return (
    <div className="game">
      <div className="game-stage">
        <StructureScene structure={B.s} build={B.build} change={B.change} height={task.rows + 1} label={tr.m2.buildAsk} />
        <div className="stage-overlay-top"><BuildTools tool={B.tool} setTool={B.setTool} onClear={() => B.reset()} count={B.s.voxels.length} /></div>
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{mode === 'main' ? tr.m2.buildAsk : mode === 'min' ? tr.m2.bonusAskMin : tr.m2.bonusAskMax}</h2>
        <div className="vcards">
          <ViewCard view={task.views.front} title={tr.views.front} bad={bad?.front} />
          <ViewCard view={task.views.right} title={tr.views.right} bad={bad?.right} />
          <ViewCard view={task.views.top} title={tr.views.top} bad={bad?.top} />
        </div>
        <ResultBar state={state === 'play' ? 'idle' : state} text={msg} streak={streak} />
        <div className="game-actions">
          {!(state === 'good') && <button className="btn btn-primary" onClick={check} disabled={!B.s.voxels.length}><IconCheck />{tr.game.check}</button>}
          {state === 'good' && !done.min && <button className="btn btn-lime" onClick={() => startBonus('min')}>{tr.m2.bonusMin(min)}</button>}
          {state === 'good' && !done.max && max !== min && <button className="btn btn-pink" onClick={() => startBonus('max')}>{tr.m2.bonusMax(max)}</button>}
          {(state === 'good' || done.main) && <button className="btn" onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button>}
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Hangi Yapı?                                                      */
/* ------------------------------------------------------------------ */
function WhichGame({ level }: { level: Level }) {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => whichTask(createRng(seed), level), [seed, level]);
  const views = useMemo(() => ({
    front: computeView(task.target, 'front', task.rows),
    right: computeView(task.target, 'right', task.rows),
    top: computeView(task.target, 'top', task.rows),
  }), [task]);
  const [pick, setPick] = useState<number | null>(null);
  const { streak, good, bad } = useStreak();
  useEffect(() => setPick(null), [task]);

  const choose = (i: number) => {
    if (pick !== null) return;
    setPick(i);
    if (i === task.answer) {
      good(level === 'hard' ? 20 : 15);
      countToward('m2.views', 'sharpEye', 10);
      m2Milestone('which');
      if (level === 'hard') m2Milestone('hard');
    } else bad();
  };
  const right = pick === task.answer;

  return (
    <div className="game game-which">
      <div className="which-grid">
        {task.candidates.map((c, i) => (
          <div key={`${seed}-${i}`} className={`which-cell${pick !== null && i === task.answer ? ' is-right' : ''}${pick === i && !right ? ' is-wrong' : ''}`}>
            <StructureScene structure={c} mini height={task.rows} label={tr.m2.candidate(i)} />
            <div className="which-foot">
              <b>{tr.m2.candidate(i)}</b>
              <button className="btn btn-sm btn-primary" onClick={() => choose(i)} disabled={pick !== null}>{tr.game.select}</button>
            </div>
          </div>
        ))}
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m2.whichAsk}</h2>
        <div className="vcards">
          <ViewCard view={views.front} title={tr.views.front} />
          <ViewCard view={views.right} title={tr.views.right} />
          <ViewCard view={views.top} title={tr.views.top} />
        </div>
        <ResultBar state={pick === null ? 'idle' : right ? 'good' : 'bad'} text={pick === null ? '' : right ? praise() : tr.m2.whichWhy[task.kinds[pick]]} streak={streak} />
        {pick !== null && <div className="game-actions"><button className="btn btn-primary" onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Hız Modu (60 sn)                                                 */
/* ------------------------------------------------------------------ */
const SPEED_MS = 60_000;

function SpeedGame({ level }: { level: Level }) {
  const record = useGame((s) => s.records[`m2.speed.${level}`]);
  const [run, setRun] = useState<{ end: number } | null>(null);
  const [left, setLeft] = useState(SPEED_MS);
  const [score, setScore] = useState(0);
  const [qSeed, setQSeed] = useState(newSeed);
  const [flash, setFlash] = useState<{ i: number; good: boolean } | null>(null);
  const [result, setResult] = useState<{ score: number; record: boolean } | null>(null);
  const scoreRef = useRef(0);
  const q = useMemo(() => {
    for (let k = 0; ; k++) {
      const rng = createRng(qSeed + k);
      const s = puzzleStructure(rng, level);
      const dir = rng.pick(DIRS_BY_LEVEL[level]);
      const c = viewChoice(rng, s, dir, rowsFor(level));
      if (c) return { s, dir, c };
    }
  }, [qSeed, level]);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => {
      const l = run.end - Date.now();
      setLeft(Math.max(0, l));
      if (l <= 0) {
        clearInterval(id);
        setRun(null);
        const sc = scoreRef.current;
        const rec = speedRecord(`m2.speed.${level}`, sc);
        if (sc >= 5) m2Milestone('speed');
        if (sc > 0) useGame.getState().addXp(sc * 3);
        setResult({ score: sc, record: rec });
        sfx.levelUp();
      }
    }, 200);
    return () => clearInterval(id);
  }, [run, level]);

  const start = () => {
    sfx.ui();
    scoreRef.current = 0;
    setScore(0);
    setResult(null);
    setQSeed(newSeed());
    setLeft(SPEED_MS);
    setRun({ end: Date.now() + SPEED_MS });
  };
  const answer = (i: number) => {
    if (!run || flash) return;
    const ok = i === q.c.answer;
    setFlash({ i, good: ok });
    if (ok) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      sfx.place(1 + Math.min(0.6, scoreRef.current * 0.04));
      countToward('m2.views', 'sharpEye', 10);
    } else sfx.error();
    setTimeout(() => { setFlash(null); setQSeed(newSeed()); }, ok ? 250 : 700);
  };

  return (
    <div className="game">
      <div className="game-stage">
        <StructureScene structure={q.s} height={rowsFor(level)} label={tr.m2.speedAsk(tr.m2.viewNames[q.dir])} />
        <div className="stage-overlay-top speed-hud">
          <span className="counter-chip"><IconTimer />{tr.game.seconds(Math.ceil(left / 1000))}</span>
          <span className="counter-chip"><IconCheck />{score}</span>
          <span className="counter-chip"><IconBolt />{record !== undefined ? tr.game.record(record) : tr.game.noRecord}</span>
        </div>
        {!run && (
          <div className="stage-cover">
            <div className="cover-card">
              <h2>{tr.game.speedTitle}</h2>
              <p>{tr.game.speedText}</p>
              {result && <p className="cover-result">{tr.game.speedOver(result.score)} {result.record && <b className="chip chip-accent">{tr.game.newRecord}</b>}</p>}
              <button className="btn btn-primary btn-sticker" onClick={start}><IconBolt />{tr.m2.speedStart}</button>
            </div>
          </div>
        )}
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m2.speedAsk(tr.m2.viewNames[q.dir])}</h2>
        {CAPTION[q.dir] && <p className="game-sub">{CAPTION[q.dir]}</p>}
        <div className="choice-grid">
          {q.c.options.map((v, i) => (
            <button
              key={`${qSeed}-${i}`}
              className={`choice${flash?.i === i ? (flash.good ? ' is-right' : ' is-wrong') : ''}${flash && !flash.good && i === q.c.answer ? ' is-right' : ''}`}
              onClick={() => answer(i)}
              disabled={!run}
              aria-label={`${tr.game.select} ${i + 1}`}
            >
              <ViewGridSvg view={v} cell={18} />
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

export function Detective() {
  const [params, setParams] = useSearchParams();
  const tab = (['draw', 'build', 'which', 'speed'].includes(params.get('oyun') ?? '') ? params.get('oyun') : 'draw') as Tab;
  const [level, setLevel] = useState<Level>('easy');
  const tabs = [
    { id: 'draw' as const, label: tr.m2.tabs.draw, icon: <IconBrush /> },
    { id: 'build' as const, label: tr.m2.tabs.build, icon: <IconCube /> },
    { id: 'which' as const, label: tr.m2.tabs.which, icon: <IconSearch /> },
    { id: 'speed' as const, label: tr.m2.tabs.speed, icon: <IconBolt /> },
  ];
  return (
    <ModuleShell
      title={tr.modules.m2.title}
      color={2}
      tag={tr.modules.m2.tag}
      tabs={tabs}
      tab={tab}
      onTab={(t) => setParams({ oyun: t }, { replace: true })}
      aside={<LevelPicker value={level} onChange={setLevel} levels={LEVELS} />}
    >
      {tab === 'draw' && <DrawGame key={level} level={level} />}
      {tab === 'build' && <BuildGame key={level} level={level} />}
      {tab === 'which' && <WhichGame key={level} level={level} />}
      {tab === 'speed' && <SpeedGame key={level} level={level} />}
    </ModuleShell>
  );
}
