/**
 * M8 — Öğretmen Modu: görev linki + QR, test linki + QR, sınıf düellosu, yazdırılabilir çalışma kâğıdı.
 * Hiçbir sonuç toplanmaz; linkler yalnızca soruyu taşır.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { ModuleShell, LevelPicker, ResultBar } from '../components/game/ModuleShell';
import { NumberField } from '../components/game/NumberField';
import { StructureScene } from '../components/three/StructureScene';
import type { CamTarget } from '../components/three/CameraRig';
import { QrCode, qrFits } from '../components/ui/QrCode';
import { IsoSvg } from '../components/ui/IsoSvg';
import { IconBolt, IconCopy, IconPresent, IconPrinter, IconQr, IconTarget, IconTimer, IconTrophy, IconCube } from '../components/ui/Icons';
import { toast } from '../components/ui/toast';
import { SAMPLES } from '../data/sample-structures';
import { listSaved, loadSaved } from '../modules/m1-workshop/saved';
import { useWorkshop } from '../modules/m1-workshop/store';
import { encodeStructure } from '../core/share';
import { centerIn, maxHeight, type Structure } from '../core/voxel';
import { levelStructure, type Level } from '../core/generate';
import { createRng } from '../core/rng';
import type { ViewDir } from '../core/views';
import { CUBE_NETS, allHexominoes, isCubeNet, layoutNet, treeFromCells } from '../core/net';
import { NetSvg } from '../modules/m3-nets/NetSvg';
import { KAZ, makeTest, numericOk, type Kaz, type Question } from '../quiz/generators';
import { ChoiceAnswer, Visual } from '../quiz/Quiz';
import { useGame } from '../game/store';
import { sfx } from '../game/sound';
import { tr } from '../data/tr';

type Tab = 'task' | 'test' | 'duel' | 'sheet';
const LEVELS: { id: Level; label: string }[] = (['easy', 'medium', 'hard'] as Level[]).map((id) => ({ id, label: tr.game.levels[id] }));
const T = tr.teacher;

export const appBase = () => `${window.location.origin}${window.location.pathname}`;

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(T.copied, 'good');
  } catch {
    toast(T.copyFail, 'bad');
  }
}

function LinkBox({ url }: { url: string }) {
  const fits = qrFits(url);
  return (
    <div className="link-box">
      <div className="qr-wrap">{fits ? <QrCode text={url} size={240} label={T.link} /> : <p className="numfield-warn">{T.tooLong}</p>}</div>
      <p className="muted">{T.qrNote}</p>
      <input className="text link-input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label={T.link} />
      <div className="row">
        <button className="btn btn-primary" onClick={() => copy(url)}><IconCopy />{T.copy}</button>
        <a className="btn" href={url} target="_blank" rel="noopener noreferrer">{T.open}</a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Görev oluştur                                                       */
/* ------------------------------------------------------------------ */
type Source = 'sample' | 'saved' | 'workshop' | 'random';
type TaskType = 'draw' | 'build' | 'count' | 'min' | 'max';

const forShare = (s: Structure) => centerIn(s, Math.max(4, s.w), Math.max(4, s.d));

function TaskMaker() {
  const [source, setSource] = useState<Source>('sample');
  const [sampleIdx, setSampleIdx] = useState(0);
  const saved = useMemo(() => listSaved(), []);
  const [savedIdx, setSavedIdx] = useState(0);
  const [randSeed, setRandSeed] = useState(1);
  const workshop = useWorkshop((s) => s.structure);
  const [type, setType] = useState<TaskType>('draw');
  const [dir, setDir] = useState<ViewDir>('right');

  const s: Structure | null = useMemo(() => {
    if (source === 'sample') return SAMPLES[sampleIdx]?.structure ?? null;
    if (source === 'saved') return saved[savedIdx] ? loadSaved(saved[savedIdx]) : null;
    if (source === 'workshop') return workshop.voxels.length ? workshop : null;
    return levelStructure(createRng(`ogretmen-${randSeed}`), 'medium');
  }, [source, sampleIdx, saved, savedIdx, workshop, randSeed]);

  const url = s ? `${appBase()}#/gorev?t=${type}${type === 'draw' ? `&d=${dir}` : ''}&g=${encodeStructure(forShare(s))}` : '';

  return (
    <div className="two-col">
      <div className="panel">
        <h3>{T.source}</h3>
        <div className="seg">
          {(Object.keys(T.sources) as Source[]).map((k) => <button key={k} className={`btn btn-sm seg-btn${source === k ? ' is-on' : ''}`} onClick={() => setSource(k)}>{T.sources[k]}</button>)}
        </div>
        {source === 'sample' && (
          <select className="select" value={sampleIdx} onChange={(e) => setSampleIdx(Number(e.target.value))}>
            {SAMPLES.map((x, i) => <option key={x.id} value={i}>{tr.samples[x.id]}</option>)}
          </select>
        )}
        {source === 'saved' && (saved.length ? (
          <select className="select" value={savedIdx} onChange={(e) => setSavedIdx(Number(e.target.value))}>
            {saved.map((x, i) => <option key={x.name} value={i}>{x.name}</option>)}
          </select>
        ) : <p className="muted">{T.noSaved}</p>)}
        {source === 'workshop' && !workshop.voxels.length && <p className="muted">{T.emptyWorkshop}</p>}
        {source === 'random' && <button className="btn btn-sm" onClick={() => setRandSeed((r) => r + 1)}><IconCube />{T.randomNew}</button>}
        <h3>{T.taskType}</h3>
        <div className="seg seg-wrap">
          {(Object.keys(T.taskTypes) as TaskType[]).map((k) => <button key={k} className={`btn btn-sm seg-btn${type === k ? ' is-on' : ''}`} onClick={() => setType(k)}>{T.taskTypes[k]}</button>)}
        </div>
        {type === 'draw' && (
          <div className="row">
            <span>{T.dir}</span>
            <div className="seg">{(['front', 'right', 'left', 'top', 'back'] as ViewDir[]).map((d) => <button key={d} className={`btn btn-sm seg-btn${dir === d ? ' is-on' : ''}`} onClick={() => setDir(d)}>{tr.m2.viewNames[d]}</button>)}</div>
          </div>
        )}
        <h3>{T.preview}</h3>
        <div className="task-preview">{s && <StructureScene structure={s} mini height={Math.max(3, maxHeight(s) + 1)} />}</div>
      </div>
      <aside className="game-side">{url ? <LinkBox url={url} /> : <p className="muted">{T.emptyWorkshop}</p>}</aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Test oluştur                                                        */
/* ------------------------------------------------------------------ */
function KazPick({ kaz, setKaz }: { kaz: Kaz[]; setKaz: (k: Kaz[]) => void }) {
  return (
    <div className="kaz-pick">
      {KAZ.map((k) => (
        <label key={k} className={`kaz-opt${kaz.includes(k) ? ' is-on' : ''}`}>
          <input type="checkbox" checked={kaz.includes(k)} onChange={(e) => setKaz(e.target.checked ? ([...kaz, k].sort() as Kaz[]) : kaz.filter((y) => y !== k))} />
          <b>{tr.quiz.kaz[k].code}</b><span>{tr.quiz.kaz[k].name}</span>
        </label>
      ))}
    </div>
  );
}

function TestMaker() {
  const [kaz, setKaz] = useState<Kaz[]>(KAZ);
  const [level, setLevel] = useState<Level>('medium');
  const [count, setCount] = useState(10);
  const [code, setCode] = useState(() => Math.random().toString(36).slice(2, 7).toUpperCase());
  const clean = code.replace(/[^\w-]/g, '').slice(0, 24) || 'TEST';
  const url = `${appBase()}#/test?k=${kaz.join('') || '12345'}&z=${level}&n=${count}&s=${encodeURIComponent(clean)}`;
  return (
    <div className="two-col">
      <div className="panel">
        <h3>{tr.quiz.kazLabel}</h3>
        <KazPick kaz={kaz} setKaz={setKaz} />
        <div className="row"><h3>{tr.game.level}</h3><LevelPicker value={level} onChange={setLevel} levels={LEVELS} /></div>
        <div className="row"><h3>{tr.quiz.count}</h3>
          <div className="seg">{[5, 10, 20].map((n) => <button key={n} className={`btn btn-sm seg-btn${count === n ? ' is-on' : ''}`} onClick={() => setCount(n)}>{n}</button>)}</div>
        </div>
        <label className="stack"><h3>{tr.quiz.seed}</h3><input className="text" value={code} maxLength={24} onChange={(e) => setCode(e.target.value)} /></label>
        <p className="muted">{T.testNote}</p>
      </div>
      <aside className="game-side">{kaz.length ? <LinkBox url={url} /> : <p className="numfield-warn">{tr.quiz.pickOne}</p>}</aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sınıf düellosu                                                      */
/* ------------------------------------------------------------------ */
function Duel() {
  const [names, setNames] = useState<string[]>([T.duel.teamA, T.duel.teamB]);
  const [kaz, setKaz] = useState<Kaz[]>(KAZ);
  const [level, setLevel] = useState<Level>('medium');
  const [secs, setSecs] = useState(45);
  const [game, setGame] = useState<{ qs: Question[]; i: number; scores: [number, number]; seed: string } | null>(null);
  const [state, setState] = useState<'ask' | 'good' | 'bad' | 'timeout'>('ask');
  const [left, setLeft] = useState(secs);
  const [over, setOver] = useState(false);
  const [cam, setCam] = useState<{ target: CamTarget; seq: number }>({ target: 'iso', seq: 0 });
  const presentation = useGame((s) => s.presentation);
  const endRef = useRef(0);

  const start = () => {
    const seed = Math.random().toString(36).slice(2, 8);
    const qs = makeTest({ kaz, level, count: 80, seed }).filter((q) => q.kind === 'choice' || q.kind === 'numeric');
    setGame({ qs, i: 0, scores: [0, 0], seed });
    setOver(false);
    setState('ask');
    sfx.ui();
  };
  const q = game?.qs[game.i];
  const turn = game ? game.i % 2 : 0;

  useEffect(() => {
    if (!game || state !== 'ask') return;
    endRef.current = Date.now() + secs * 1000;
    setLeft(secs);
    setCam((c) => ({ target: 'iso', seq: c.seq + 1 }));
    const id = setInterval(() => {
      const l = Math.ceil((endRef.current - Date.now()) / 1000);
      setLeft(Math.max(0, l));
      if (l <= 0) { clearInterval(id); setState('timeout'); sfx.error(); }
    }, 250);
    return () => clearInterval(id);
  }, [game?.i, state === 'ask', secs]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (ok: boolean) => {
    if (!game || state !== 'ask') return;
    if (ok) {
      const sc = [...game.scores] as [number, number];
      sc[turn]++;
      setGame({ ...game, scores: sc });
      setState('good');
      sfx.success();
    } else { setState('bad'); sfx.error(); }
  };
  const next = () => {
    if (!game) return;
    if (game.i + 1 >= game.qs.length) { setOver(true); return; }
    setGame({ ...game, i: game.i + 1 });
    setState('ask');
  };

  if (!game || over) {
    const winner = game ? (game.scores[0] === game.scores[1] ? T.duel.tie : T.duel.winner(names[game.scores[0] > game.scores[1] ? 0 : 1])) : null;
    return (
      <div className="mod-scroll">
        <div className="quiz-setup">
          {over && game && (
            <section className="panel results-head">
              <IconTrophy width={48} height={48} />
              <div><h2>{winner}</h2><p className="big-number">{game.scores[0]} – {game.scores[1]}</p></div>
            </section>
          )}
          <section className="panel">
            <h3>{T.duel.names}</h3>
            <div className="row">
              {names.map((n, i) => <input key={i} className="text" value={n} maxLength={20} aria-label={T.duel.names} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />)}
            </div>
            <h3>{tr.quiz.kazLabel}</h3>
            <KazPick kaz={kaz} setKaz={setKaz} />
            <div className="row"><h3>{tr.game.level}</h3><LevelPicker value={level} onChange={setLevel} levels={LEVELS} /></div>
            <div className="row"><h3>{T.duel.time}</h3>
              <div className="seg">{[20, 30, 45, 60, 90].map((n) => <button key={n} className={`btn btn-sm seg-btn${secs === n ? ' is-on' : ''}`} onClick={() => setSecs(n)}>{tr.game.seconds(n)}</button>)}</div>
            </div>
            <div className="row">
              <button className="btn btn-primary btn-sticker" disabled={!kaz.length} onClick={start}><IconBolt />{over ? T.duel.newDuel : T.duel.start}</button>
              {!presentation && <button className="btn" onClick={() => useGame.getState().setPresentation(true)}><IconPresent />{T.duel.present}</button>}
            </div>
          </section>
        </div>
      </div>
    );
  }
  if (!q) return null;
  return (
    <div className="duel">
      <div className="duel-board">
        {names.map((n, i) => (
          <div key={i} className={`duel-team team-${i}${turn === i ? ' is-turn' : ''}`}>
            <span className="duel-name">{n}</span>
            <span className="duel-score">{game.scores[i]}</span>
          </div>
        ))}
        <div className={`duel-timer${left <= 5 && state === 'ask' ? ' is-low' : ''}`}><IconTimer />{left}</div>
      </div>
      <div className="game duel-game">
        <div className="game-stage"><Visual key={game.i} q={q} show={state !== 'ask'} cam={cam} /></div>
        <aside className="game-side">
          <span className="chip chip-accent">{T.duel.turn(names[turn])}</span>
          <h2 className="game-ask">{q.prompt}</h2>
          {q.kind === 'choice' && <ChoiceAnswer key={game.i} q={q} done={answer} locked={state !== 'ask'} />}
          {q.kind === 'numeric' && <NumberField key={game.i} unit={q.unit} label={q.prompt} disabled={state !== 'ask'} onSubmit={(v) => answer(numericOk(q, v))} />}
          {state !== 'ask' && <ResultBar state={state === 'good' ? 'good' : 'bad'} text={`${state === 'good' ? T.duel.point(names[turn]) : state === 'timeout' ? T.duel.timeUp : T.duel.miss} ${q.explain}`} />}
          <div className="game-actions">
            {state !== 'ask' && <button className="btn btn-primary" onClick={next}>{T.duel.nextTurn}</button>}
            <button className="btn btn-ghost" onClick={() => setOver(true)}>{T.duel.end}</button>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Çalışma kâğıdı                                                      */
/* ------------------------------------------------------------------ */
const INVALID_NETS = allHexominoes().filter((h) => !isCubeNet(h)).slice(0, 6);
const cubeFaces = (cells: [number, number][]) => layoutNet(treeFromCells(cells)!, { a: 1, b: 1, c: 1 }).faces;

function EmptyGrid({ cols, rows, label }: { cols: number; rows: number; label: string }) {
  const c = 18;
  return (
    <figure className="sheet-grid">
      <svg viewBox={`0 0 ${cols * c + 2} ${rows * c + 2}`} width={cols * c + 2} height={rows * c + 2} aria-label={label}>
        {Array.from({ length: cols + 1 }, (_, i) => <line key={`x${i}`} x1={1 + i * c} x2={1 + i * c} y1={1} y2={1 + rows * c} stroke="#999" />)}
        {Array.from({ length: rows + 1 }, (_, i) => <line key={`y${i}`} y1={1 + i * c} y2={1 + i * c} x1={1} x2={1 + cols * c} stroke="#999" />)}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function Sheet() {
  const [picked, setPicked] = useState<number[]>([0, 2]);
  const [nets, setNets] = useState<number[]>([0, 5]);
  const [extra, setExtra] = useState(true);
  const toggle = (arr: number[], set: (a: number[]) => void, i: number) => set(arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);
  const netList = [...nets.map((i) => CUBE_NETS[i]), ...(extra && nets.length ? INVALID_NETS.slice(0, Math.min(3, nets.length + 1)) : [])];
  const shuffled = useMemo(() => createRng(`sheet-${nets.join(',')}-${extra}`).shuffle(netList), [nets, extra]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = !picked.length && !nets.length;
  return (
    <div className="two-col">
      <div className="panel">
        <h3>{T.sheet.structures}</h3>
        <div className="sheet-pick">
          {SAMPLES.map((s, i) => (
            <label key={s.id} className={`sheet-opt${picked.includes(i) ? ' is-on' : ''}`}>
              <input type="checkbox" checked={picked.includes(i)} onChange={() => toggle(picked, setPicked, i)} />
              <IsoSvg s={s.structure} unit={9} label={tr.samples[s.id]} />
              <span>{tr.samples[s.id]}</span>
            </label>
          ))}
        </div>
        <h3>{T.sheet.nets}</h3>
        <div className="sheet-pick">
          {CUBE_NETS.map((c, i) => (
            <label key={i} className={`sheet-opt${nets.includes(i) ? ' is-on' : ''}`}>
              <input type="checkbox" checked={nets.includes(i)} onChange={() => toggle(nets, setNets, i)} />
              <NetSvg faces={cubeFaces(c)} cell={10} grid={false} colored={false} />
              <span>{T.sheet.netN(i + 1)}</span>
            </label>
          ))}
        </div>
        <label className="checkbox"><input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />{T.sheet.extra}</label>
      </div>
      <aside className="game-side">
        {empty && <p className="numfield-warn">{T.sheet.pickSome}</p>}
        <button className="btn btn-primary btn-sticker" disabled={empty} onClick={() => window.print()}><IconPrinter />{T.sheet.print}</button>
      </aside>
      {createPortal(
        <div className="print-sheet worksheet">
          <h1>{T.sheet.title}</h1>
          <p>{T.sheet.name}</p>
          {picked.length > 0 && <p><b>{T.sheet.askViews}</b></p>}
          {picked.map((i) => {
            const s = SAMPLES[i].structure;
            const rows = Math.max(3, maxHeight(s));
            return (
              <section key={i} className="ws-item">
                <div className="ws-iso"><IsoSvg s={s} unit={16} gray label={tr.samples[SAMPLES[i].id]} /></div>
                <EmptyGrid cols={s.w} rows={rows} label={tr.views.front} />
                <EmptyGrid cols={s.d} rows={rows} label={tr.views.right} />
                <EmptyGrid cols={s.w} rows={s.d} label={tr.views.top} />
              </section>
            );
          })}
          {nets.length > 0 && <p><b>{T.sheet.askNets}</b></p>}
          <div className="ws-nets">
            {shuffled.map((c, i) => <figure key={i}><NetSvg faces={cubeFaces(c)} cell={22} grid={false} colored={false} /><figcaption>{String.fromCharCode(65 + i)}) ☐</figcaption></figure>)}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export function Teacher() {
  const [params, setParams] = useSearchParams();
  const all: Tab[] = ['task', 'test', 'duel', 'sheet'];
  const tab = (all.includes(params.get('bolum') as Tab) ? params.get('bolum') : 'task') as Tab;
  const tabs = [
    { id: 'task' as const, label: T.tabs.task, icon: <IconQr /> },
    { id: 'test' as const, label: T.tabs.test, icon: <IconTarget /> },
    { id: 'duel' as const, label: T.tabs.duel, icon: <IconBolt /> },
    { id: 'sheet' as const, label: T.tabs.sheet, icon: <IconPrinter /> },
  ];
  return (
    <ModuleShell title={T.title} color={8} tabs={tabs} tab={tab} onTab={(t) => setParams({ bolum: t }, { replace: true })}>
      {tab === 'task' && <TaskMaker />}
      {tab === 'test' && <TestMaker />}
      {tab === 'duel' && <Duel />}
      {tab === 'sheet' && <Sheet />}
    </ModuleShell>
  );
}
