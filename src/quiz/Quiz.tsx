/**
 * M7 — Kendini Dene: ayar ekranı, soru akışı (ipucu yarı puan, yanlışta "Göster"), sonuç ekranı.
 * Sonuçlar yalnızca bu cihazda saklanır; öğretmene iletme özelliği bilinçli olarak yok.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Level } from '../core/generate';
import { ModuleShell, LevelPicker, ResultBar } from '../components/game/ModuleShell';
import { NumberField } from '../components/game/NumberField';
import { GridEditor, emptyGrid, type Mark } from '../components/game/GridEditor';
import { StructureScene } from '../components/three/StructureScene';
import type { CamTarget } from '../components/three/CameraRig';
import { Blocks, VolumeCanvas, type Block } from '../components/three/Blocks';
import { ViewGridSvg } from '../components/ui/ViewPanel';
import { IconBulb, IconCheck, IconEye, IconTarget, IconTrophy } from '../components/ui/Icons';
import { rewardCorrect, rewardWrong } from '../components/game/play';
import { NetScene, useAnimatedFold } from '../modules/m3-nets/NetScene';
import { NetSvg } from '../modules/m3-nets/NetSvg';
import { BuildTools, CAPTION, ViewCard, useBuilder, viewMismatch } from '../modules/m2-detective/Detective';
import { useGame } from '../game/store';
import { PALETTE } from '../theme/palette';
import { sfx } from '../game/sound';
import { tr } from '../data/tr';
import { KAZ, makeTest, numericOk, POINTS, type Kaz, type Question, type TestConfig } from './generators';

const STUDY: Record<Kaz, string> = { '1': '/dedektif', '2': '/acinim', '3': '/doldur', '4': '/hacim', '5': '/birimler' };
const LEVELS: { id: Level; label: string }[] = (['easy', 'medium', 'hard'] as Level[]).map((id) => ({ id, label: tr.game.levels[id] }));
const randomCode = () => Math.random().toString(36).slice(2, 7).toUpperCase();

/* ------------------------------------------------------------------ */
/* Görsel                                                              */
/* ------------------------------------------------------------------ */
function PrismVisual({ a, b, c, show }: { a: number; b: number; c: number; show: boolean }) {
  const [layers, setLayers] = useState(show ? 0 : c);
  useEffect(() => {
    if (!show) { setLayers(c); return; }
    setLayers(0);
    let k = 0;
    const id = setInterval(() => { k++; setLayers(k); sfx.place(1 + k * 0.06); if (k >= c) clearInterval(id); }, 420);
    return () => clearInterval(id);
  }, [show, c]);
  const blocks: Block[] = [];
  for (let y = 0; y < layers; y++) for (let z = 0; z < b; z++) for (let x = 0; x < a; x++)
    blocks.push({ key: `${x}-${y}-${z}`, x, y, z, w: 1, h: 1, d: 1, color: [PALETTE[1], PALETTE[0], PALETTE[2], PALETTE[3]][y % 4] });
  return <VolumeCanvas w={a} d={b} h={c}><Blocks blocks={blocks} explode={show ? 0.35 : 0} /></VolumeCanvas>;
}

function NetVisual({ q, show }: { q: Question; show: boolean }) {
  const fold = useAnimatedFold(show ? 1 : 0, 1600);
  if (q.visual.kind !== 'net') return null;
  return <NetScene faces={q.visual.faces} fold={fold} labels={q.type === 'T6'} grid />;
}

export function Visual({ q, show, cam }: { q: Question; show: boolean; cam: { target: CamTarget; seq: number } }) {
  const v = q.visual;
  if (q.reveal && !show) return <div className="quiz-placeholder"><IconTarget /></div>;
  if (v.kind === 'structure') return <StructureScene structure={v.s} camera={cam} enableRotate={v.rotatable || show} height={v.rows} />;
  if (v.kind === 'net') return <NetVisual q={q} show={show} />;
  if (v.kind === 'prism') return <PrismVisual a={v.a} b={v.b} c={v.c} show={show} />;
  return <div className="quiz-placeholder"><IconBulb /></div>;
}

/* ------------------------------------------------------------------ */
/* Cevap alanları                                                      */
/* ------------------------------------------------------------------ */
type Done = (correct: boolean) => void;

export function ChoiceAnswer({ q, done, locked }: { q: Extract<Question, { kind: 'choice' }>; done: Done; locked: boolean }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className={`choice-grid${q.options[0]?.kind === 'text' ? ' choice-signs' : ''}`}>
      {q.options.map((o, i) => (
        <button
          key={i}
          className={`choice${pick !== null && i === q.answer ? ' is-right' : ''}${pick === i && i !== q.answer ? ' is-wrong' : ''}`}
          disabled={locked || pick !== null}
          onClick={() => { setPick(i); done(i === q.answer); }}
          aria-label={o.kind === 'text' ? o.text : `${tr.game.select} ${i + 1}`}
        >
          {o.kind === 'view' && <ViewGridSvg view={o.view} cell={16} />}
          {o.kind === 'net' && <NetSvg faces={o.faces} cell={18} grid={false} colored={false} />}
          {o.kind === 'text' && o.text}
        </button>
      ))}
    </div>
  );
}

function DrawAnswer({ q, done, locked }: { q: Extract<Question, { kind: 'draw' }>; done: Done; locked: boolean }) {
  const [grid, setGrid] = useState(() => emptyGrid(q.target.rows, q.target.cols));
  const [marks, setMarks] = useState<Mark[][] | null>(null);
  const check = () => {
    const m: Mark[][] = q.target.cells.map((row, i) => row.map((c, j) => (c.filled && grid[i][j] ? 'ok' : grid[i][j] ? 'wrong' : c.filled ? 'missing' : null)));
    setMarks(m);
    done(m.every((r) => r.every((x) => x !== 'wrong' && x !== 'missing')));
  };
  return (
    <div className="stack">
      <div className="draw-wrap">
        <div className="draw-head"><b>{tr.m2.viewNames[q.dir]}</b>{CAPTION[q.dir] && <small>{CAPTION[q.dir]}</small>}</div>
        <GridEditor cols={q.target.cols} rows={q.target.rows} value={grid} onChange={setGrid} marks={marks} disabled={locked || !!marks} ground={q.dir !== 'top'} label={q.prompt} />
      </div>
      {!marks && <button className="btn btn-primary" onClick={check} disabled={locked}><IconCheck />{tr.quiz.submit}</button>}
    </div>
  );
}

function useBuildAnswer(q: Question) {
  const w = q.kind === 'build' ? q.w : 4, d = q.kind === 'build' ? q.d : 4;
  return useBuilder(w, d);
}

/* ------------------------------------------------------------------ */
/* Soru akışı                                                          */
/* ------------------------------------------------------------------ */
interface Score { kaz: Kaz; got: number }

function Runner({ cfg, onFinish }: { cfg: TestConfig; onFinish: (scores: Score[]) => void }) {
  const questions = useMemo(() => makeTest(cfg), [cfg]);
  const [i, setI] = useState(0);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<boolean | null>(null);
  const [show, setShow] = useState(false);
  const [scores, setScores] = useState<Score[]>([]);
  const [cam, setCam] = useState<{ target: CamTarget; seq: number }>({ target: 'iso', seq: 0 });
  const [streak, setStreak] = useState(0);
  const q = questions[i];
  const B = useBuildAnswer(q);
  const [buildBad, setBuildBad] = useState<ReturnType<typeof viewMismatch> | null>(null);

  useEffect(() => {
    setHint(false); setResult(null); setShow(false); setBuildBad(null);
    setCam((c) => ({ target: 'iso', seq: c.seq + 1 }));
    if (q?.kind === 'build') B.reset(q.w, q.d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  if (!q) return null;
  const done = (ok: boolean) => {
    setResult(ok);
    const got = ok ? (hint ? POINTS / 2 : POINTS) : 0;
    setScores((s) => [...s, { kaz: q.kaz, got }]);
    if (ok) { rewardCorrect(streak, hint ? 3 : 6); setStreak((x) => x + 1); } else { rewardWrong(streak >= 3); setStreak(0); }
  };
  const doShow = () => {
    sfx.whoosh();
    setShow(true);
    if (q.visual.kind === 'structure' && q.visual.dir) setCam((c) => ({ target: q.visual.kind === 'structure' && q.visual.dir ? q.visual.dir : 'iso', seq: c.seq + 1 }));
  };
  const next = () => {
    if (i + 1 >= questions.length) onFinish(scores);
    else setI(i + 1);
  };
  const checkBuild = () => {
    if (q.kind !== 'build') return;
    const mm = viewMismatch(B.s, q.views);
    setBuildBad(mm);
    done(!mm.front && !mm.right && !mm.top);
  };
  const locked = result !== null;
  const building = q.kind === 'build' && !(show && result === false);

  return (
    <div className="game quiz-game">
      <div className="game-stage">
        {building ? (
          <>
            <StructureScene structure={B.s} build={locked ? undefined : B.build} change={B.change} height={q.kind === 'build' ? q.rows + 1 : 4} />
            {!locked && <div className="stage-overlay-top"><BuildTools tool={B.tool} setTool={B.setTool} onClear={() => B.reset()} count={B.s.voxels.length} /></div>}
          </>
        ) : (
          <Visual key={i} q={q} show={show} cam={cam} />
        )}
        <div className="quiz-progress" aria-hidden="true"><i style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      </div>
      <aside className="game-side">
        <div className="row">
          <span className="chip">{tr.quiz.progress(i + 1, questions.length)}</span>
          <span className="chip">{tr.quiz.kaz[q.kaz].code}</span>
          <span className="chip">{q.type}</span>
        </div>
        <h2 className="game-ask">{q.prompt}</h2>
        {q.kind === 'choice' && <ChoiceAnswer key={i} q={q} done={done} locked={locked} />}
        {q.kind === 'numeric' && <NumberField key={i} onSubmit={(v) => !locked && done(numericOk(q, v))} unit={q.unit} label={q.prompt} disabled={locked} submitLabel={tr.quiz.submit} />}
        {q.kind === 'draw' && <DrawAnswer key={i} q={q} done={done} locked={locked} />}
        {q.kind === 'build' && (
          <>
            <div className="vcards">
              <ViewCard view={q.views.front} title={tr.views.front} bad={buildBad?.front} />
              <ViewCard view={q.views.right} title={tr.views.right} bad={buildBad?.right} />
              <ViewCard view={q.views.top} title={tr.views.top} bad={buildBad?.top} />
            </div>
            {!locked && <button className="btn btn-primary" onClick={checkBuild} disabled={!B.s.voxels.length}><IconCheck />{tr.quiz.submit}</button>}
          </>
        )}
        {!locked && !hint && <button className="btn btn-sm btn-ghost" onClick={() => { sfx.ui(); setHint(true); }} title={tr.game.hintCost}><IconBulb />{tr.game.hint}</button>}
        {hint && <p className="hint-box">{q.hint}<br /><small>{tr.quiz.hintUsed}</small></p>}
        {locked && <ResultBar state={result ? 'good' : 'bad'} text={result ? `${tr.game.correct} ${q.explain}` : q.explain} streak={streak} />}
        {locked && (
          <div className="game-actions">
            {!result && !show && <button className="btn btn-lime" onClick={doShow}><IconEye />{tr.quiz.show}</button>}
            <button className="btn btn-primary" onClick={next}>{i + 1 >= questions.length ? tr.quiz.finish : tr.game.next}</button>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sonuç                                                               */
/* ------------------------------------------------------------------ */
function Results({ cfg, scores, onAgain, onSame }: { cfg: TestConfig; scores: Score[]; onAgain: () => void; onSame: () => void }) {
  const per: Record<string, [number, number]> = {};
  for (const s of scores) {
    per[s.kaz] ??= [0, 0];
    per[s.kaz][0] += s.got;
    per[s.kaz][1] += POINTS;
  }
  const total = scores.reduce((x, s) => x + s.got, 0), max = scores.length * POINTS;
  const pct = max ? Math.round((total / max) * 100) : 0;
  const tests = useGame((s) => s.tests);
  useEffect(() => {
    useGame.getState().addTest({ at: Date.now(), seed: cfg.seed, score: total, max, per });
    if (total > 0) useGame.getState().addXp(Math.round(total / 2));
    if (pct >= 80) sfx.levelUp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const best = Math.max(0, ...tests.map((t) => (t.max ? Math.round((t.score / t.max) * 100) : 0)));
  return (
    <div className="mod-scroll">
      <div className="results">
        <section className="panel results-head">
          <IconTrophy width={48} height={48} />
          <div>
            <h2>{tr.quiz.resultTitle}</h2>
            <p className="big-number">{tr.quiz.percent(pct)}</p>
            <p className="muted">{tr.quiz.total(total, max)} · {tr.quiz.best(Math.max(best, pct))}</p>
          </div>
        </section>
        <section className="panel">
          {(Object.keys(per) as Kaz[]).sort().map((k) => {
            const [g, m] = per[k];
            const p = Math.round((g / m) * 100);
            return (
              <div key={k} className="kaz-row">
                <div className="kaz-name"><b>{tr.quiz.kaz[k].code}</b> {tr.quiz.kaz[k].name}</div>
                <div className="kaz-bar"><i style={{ width: `${p}%` }} className={p < 50 ? 'is-low' : p < 80 ? 'is-mid' : ''} /></div>
                <span className="num">{tr.quiz.percent(p)}</span>
                {p < 80 && <Link className="btn btn-sm" to={STUDY[k]}>{tr.quiz.study}</Link>}
              </div>
            );
          })}
        </section>
        <div className="row">
          <button className="btn btn-primary" onClick={onAgain}>{tr.quiz.again}</button>
          <button className="btn" onClick={onSame}>{tr.quiz.sameAgain}</button>
        </div>
        <p className="muted">{tr.quiz.onlyLocal}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ayar                                                                */
/* ------------------------------------------------------------------ */
export function parseTestParams(p: URLSearchParams): TestConfig | null {
  const s = p.get('s');
  if (!s) return null;
  const kaz = (p.get('k') ?? '12345').split('').filter((k): k is Kaz => (KAZ as string[]).includes(k));
  const z = p.get('z');
  const level: Level = z === 'easy' || z === 'hard' ? z : 'medium';
  const n = Number(p.get('n'));
  return { kaz: kaz.length ? [...new Set(kaz)] : KAZ, level, count: [5, 10, 20].includes(n) ? n : 10, seed: s.slice(0, 24).replace(/[^\w-]/g, '') || 'x' };
}

export function Quiz() {
  const [params] = useSearchParams();
  const fromLink = useMemo(() => parseTestParams(params), [params]);
  const [kaz, setKaz] = useState<Kaz[]>(fromLink?.kaz ?? KAZ);
  const [level, setLevel] = useState<Level>(fromLink?.level ?? 'medium');
  const [count, setCount] = useState(fromLink?.count ?? 10);
  const [code, setCode] = useState(fromLink?.seed ?? '');
  const [run, setRun] = useState<TestConfig | null>(null);
  const [scores, setScores] = useState<Score[] | null>(null);
  const [runId, setRunId] = useState(0);
  const tests = useGame((s) => s.tests);

  const start = (cfg?: TestConfig) => {
    sfx.ui();
    const c = cfg ?? { kaz, level, count, seed: code.trim().replace(/[^\w-]/g, '').slice(0, 24) || randomCode() };
    setScores(null);
    setRun(c);
    setRunId((r) => r + 1);
  };

  let body;
  if (run && scores) body = <Results cfg={run} scores={scores} onAgain={() => { setRun(null); setScores(null); setCode(''); }} onSame={() => start(run)} />;
  else if (run) body = <Runner key={runId} cfg={run} onFinish={setScores} />;
  else body = (
    <div className="mod-scroll">
      <div className="quiz-setup">
        {fromLink && <div className="panel teacher-banner"><b>{tr.quiz.teacherTest}</b><span className="chip">{tr.quiz.code(fromLink.seed)}</span></div>}
        <section className="panel">
          <h2>{tr.quiz.kazLabel}</h2>
          <div className="kaz-pick">
            {KAZ.map((k) => (
              <label key={k} className={`kaz-opt${kaz.includes(k) ? ' is-on' : ''}`}>
                <input type="checkbox" checked={kaz.includes(k)} onChange={(e) => setKaz((x) => (e.target.checked ? [...x, k].sort() as Kaz[] : x.filter((y) => y !== k)))} />
                <b>{tr.quiz.kaz[k].code}</b><span>{tr.quiz.kaz[k].name}</span>
              </label>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="row"><h3>{tr.game.level}</h3><LevelPicker value={level} onChange={setLevel} levels={LEVELS} /></div>
          <div className="row"><h3>{tr.quiz.count}</h3>
            <div className="seg">{[5, 10, 20].map((n) => <button key={n} className={`btn btn-sm seg-btn${count === n ? ' is-on' : ''}`} onClick={() => setCount(n)}>{n}</button>)}</div>
          </div>
          <label className="stack"><h3>{tr.quiz.seed}</h3>
            <input className="text" value={code} maxLength={24} onChange={(e) => setCode(e.target.value)} placeholder="7A-SALI" />
            <small className="muted">{tr.quiz.seedHelp}</small>
          </label>
          {!kaz.length && <p className="numfield-warn">{tr.quiz.pickOne}</p>}
          <button className="btn btn-primary btn-sticker" disabled={!kaz.length} onClick={() => start()}><IconTarget />{tr.quiz.start}</button>
        </section>
        <section className="panel">
          <h3>{tr.quiz.history}</h3>
          {!tests.length ? <p className="muted">{tr.quiz.noHistory}</p> : (
            <table className="data-table">
              <tbody>
                {[...tests].reverse().slice(0, 8).map((t) => (
                  <tr key={t.at}><td>{new Date(t.at).toLocaleDateString('tr-TR')}</td><td>{t.seed}</td><td>{tr.quiz.total(t.score, t.max)}</td><td>{tr.quiz.percent(t.max ? Math.round((t.score / t.max) * 100) : 0)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="muted">{tr.quiz.onlyLocal}</p>
        </section>
      </div>
    </div>
  );

  return <ModuleShell title={tr.quiz.title} color={7}>{body}</ModuleShell>;
}

