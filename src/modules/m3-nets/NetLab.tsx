/**
 * M3 — Açınım Laboratuvarı: Keşfet · Açınım mı? · Açınım Tasarla · Karşı Yüz · Gerçek Hayat.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  allHexominoes, checkRects, CUBE_NETS, glueTabs, isCubeNet, layoutNet, OPPOSITE, PAIR, surfaceArea, treeFromCells, uniqueBoxNets,
  type Box, type Cell, type FaceId, type PlacedFace,
} from '../../core/net';
import { formatNumber } from '../../core/units';
import { createRng, type Rng } from '../../core/rng';
import { ModuleShell, ResultBar } from '../../components/game/ModuleShell';
import { NumberField } from '../../components/game/NumberField';
import { countToward, makeMilestones, praise, rewardCorrect, rewardWrong } from '../../components/game/play';
import { IconBox, IconCheck, IconNet, IconPause, IconPlay, IconPrinter, IconRotR, IconSearch, IconStar, IconTarget, IconBulb } from '../../components/ui/Icons';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';
import { BAD_COLOR, NetScene, PAIR_COLORS, useAnimatedFold, type FaceStyle } from './NetScene';
import { NetSvg } from './NetSvg';

type Tab = 'explore' | 'isNet' | 'design' | 'opposite' | 'real';
export const m3Milestone = makeMilestones('m3', { explore: 15, print: 10, isNet: 20, design: 30, opposite: 20, real: 25 });
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const NEUTRAL = '#c9d4f2';

/** Hücreleri döndürür/yansıtır ve sol-üste taşır. */
export function transformCells(cells: Cell[], k: number, flip: boolean): Cell[] {
  const t = cells.map(([c, r]) => {
    let x = c, y = r;
    for (let i = 0; i < k; i++) [x, y] = [-y, x];
    if (flip) x = -x;
    return [x, y] as Cell;
  });
  const c0 = Math.min(...t.map((p) => p[0])), r0 = Math.min(...t.map((p) => p[1]));
  return t.map(([c, r]) => [c - c0, r - r0] as Cell);
}

export const cubeLayout = (cells: Cell[]) => layoutNet(treeFromCells(cells)!, { a: 1, b: 1, c: 1 });
const INVALID_HEX = allHexominoes().filter((h) => !isCubeNet(h));

/** Açınım mı? sorusu: yarı yarıya geçerli küp açınımı ya da geçersiz altılı kare. */
export function isNetTask(rng: Rng): { cells: Cell[]; valid: boolean } {
  const valid = rng.next() < 0.5;
  const base = valid ? rng.pick(CUBE_NETS) : rng.pick(INVALID_HEX);
  return { cells: transformCells(base, rng.int(0, 3), rng.next() < 0.5), valid };
}

function areaLines(box: Box) {
  const ab = box.a * box.b, ac = box.a * box.c, bc = box.b * box.c;
  const S = surfaceArea(box);
  return {
    sum: tr.m3.sumLine([ab, ab, ac, ac, bc, bc].map(formatNumber).join(' + '), formatNumber(S)),
    grouped: tr.m3.groupLine([ab, ac, bc].map(formatNumber).join(' + '), formatNumber(S)),
    S,
  };
}

/* ------------------------------------------------------------------ */
/* Keşfet                                                              */
/* ------------------------------------------------------------------ */
function Slider({ label, value, onChange, min = 1, max = 8 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}</output>
    </label>
  );
}

function PrintSheet({ faces, box, scale }: { faces: PlacedFace[]; box: Box; scale: number }) {
  const tabs = useMemo(() => glueTabs(faces), [faces]);
  return createPortal(
    <div className="print-sheet">
      <h1>{tr.m3.printHeader(box.a, box.b, box.c)}</h1>
      <p>{tr.m3.printCm(scale)} · {tr.m3.printHint}</p>
      <NetSvg faces={faces} tabs={tabs} mm={scale * 10} cell={40} grid labels colored />
    </div>,
    document.body,
  );
}

function Explore() {
  const [box, setBox] = useState<Box>({ a: 3, b: 2, c: 2 });
  const [idx, setIdx] = useState(0);
  const [fold, setFold] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seq, setSeq] = useState(false);
  const [grid, setGrid] = useState(true);
  const [labels, setLabels] = useState(true);
  const [scale, setScale] = useState(2);
  const isCube = box.a === box.b && box.b === box.c;
  const nets = useMemo(() => uniqueBoxNets(box), [box]);
  const L = nets[Math.min(idx, nets.length - 1)];
  const lines = areaLines(box);
  const foldRef = useRef(fold);
  foldRef.current = fold;

  useEffect(() => {
    if (!playing) return;
    const from = foldRef.current, to = from < 0.5 ? 1 : 0;
    const start = performance.now();
    let id = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 2200);
      setFold(from + (to - from) * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
      if (t < 1) id = requestAnimationFrame(step);
      else setPlaying(false);
    };
    id = requestAnimationFrame(step);
    m3Milestone('explore');
    return () => cancelAnimationFrame(id);
  }, [playing]);

  // A4 dikey yazdırılabilir alan: 190 × 277 mm
  const bw = L.bounds.u1 - L.bounds.u0 + 1.2, bh = L.bounds.v1 - L.bounds.v0 + 1.2;
  const fits = (s: number) => {
    const w = bw * s * 10, h = bh * s * 10;
    return (w <= 190 && h <= 277) || (w <= 277 && h <= 190);
  };
  const setDim = (k: keyof Box, v: number) => { setBox((b) => ({ ...b, [k]: v })); setIdx(0); };

  return (
    <div className="game">
      <div className="game-stage">
        <NetScene faces={L.faces} fold={fold} sequential={seq} grid={grid} labels={labels} label={tr.m3.tabs.explore} />
        <div className="stage-overlay-top fold-bar">
          <button className="btn btn-primary btn-icon" onClick={() => setPlaying((p) => !p)} aria-label={playing ? tr.game.pause : tr.game.play}>{playing ? <IconPause /> : <IconPlay />}</button>
          <label className="fold-slider">
            <span>{tr.m3.fold}</span>
            <input type="range" min={0} max={100} value={Math.round(fold * 100)} onChange={(e) => { setPlaying(false); setFold(Number(e.target.value) / 100); m3Milestone('explore'); }} />
            <output>%{Math.round(fold * 100)}</output>
          </label>
        </div>
      </div>
      <aside className="game-side">
        <div className="stack">
          <Slider label="a" value={box.a} onChange={(v) => setDim('a', v)} />
          <Slider label="b" value={box.b} onChange={(v) => setDim('b', v)} />
          <Slider label="c" value={box.c} onChange={(v) => setDim('c', v)} />
          <div className="row">
            <button className="btn btn-sm" onClick={() => { const m = Math.max(box.a, box.b, box.c); setBox({ a: m, b: m, c: m }); setIdx(0); }} disabled={isCube}><IconBox />{tr.m3.cube}</button>
            <label className="checkbox"><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} />{tr.m3.grid}</label>
            <label className="checkbox"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />{tr.m3.labels}</label>
            <label className="checkbox"><input type="checkbox" checked={seq} onChange={(e) => setSeq(e.target.checked)} />{tr.m3.sequential}</label>
          </div>
        </div>
        <div className="stack">
          <h3>{tr.m3.netType}</h3>
          <div className="row">
            <button className="btn btn-sm btn-icon" onClick={() => setIdx((i) => (i - 1 + nets.length) % nets.length)} aria-label="‹">‹</button>
            <b className="num">{tr.m3.netN(Math.min(idx, nets.length - 1) + 1, nets.length)}</b>
            <button className="btn btn-sm btn-icon" onClick={() => setIdx((i) => (i + 1) % nets.length)} aria-label="›">›</button>
            <span className="muted">{isCube ? tr.m3.cubeNets : tr.m3.boxNets(nets.length)}</span>
          </div>
          <div className="net-mini"><NetSvg faces={L.faces} cell={16} grid={false} /></div>
        </div>
        <div className="stack">
          <h3>{tr.m3.area}</h3>
          <p className="formula">{lines.sum}</p>
          <p className="formula"><em>{lines.grouped}</em></p>
          <p className="muted">{tr.m3.pairsNote}</p>
          <div className="row">{PAIR_COLORS.map((c, i) => <span key={i} className="pair-dot" style={{ background: c }}>{['a×b', 'a×c', 'b×c'][i]}</span>)}</div>
        </div>
        <div className="stack">
          <h3>{tr.m3.printTitle}</h3>
          <div className="row">
            <span>{tr.m3.printScale}</span>
            <select className="select" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
              {[1, 1.5, 2, 3].map((s) => <option key={s} value={s}>{tr.m3.printCm(s).replace('.', ',')}</option>)}
            </select>
            <button className="btn btn-sm" disabled={!fits(scale)} onClick={() => { m3Milestone('print'); window.print(); }}><IconPrinter />{tr.game.print}</button>
          </div>
          {!fits(scale) && <p className="numfield-warn">{tr.m3.printTooBig}</p>}
        </div>
      </aside>
      <PrintSheet faces={L.faces} box={box} scale={scale} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Açınım mı?                                                          */
/* ------------------------------------------------------------------ */
function useStreak() {
  const [streak, setStreak] = useState(0);
  return {
    streak,
    good: (xp: number) => { rewardCorrect(streak, xp); setStreak((s) => s + 1); },
    bad: () => { rewardWrong(streak >= 3); setStreak(0); },
  };
}

function IsNetGame() {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => isNetTask(createRng(seed)), [seed]);
  const L = useMemo(() => cubeLayout(task.cells), [task]);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const fold = useAnimatedFold(answer === null ? 0 : 1, 1600);
  const { streak, good, bad } = useStreak();
  useEffect(() => setAnswer(null), [task]);
  const styles = useMemo(() => {
    const st: Record<number, FaceStyle> = {};
    L.faces.forEach((f) => {
      st[f.index] = { color: answer === null ? NEUTRAL : L.duplicates.includes(f.index) || L.overlaps.includes(f.index) ? BAD_COLOR : undefined };
    });
    return st;
  }, [L, answer]);
  const choose = (yes: boolean) => {
    setAnswer(yes);
    if (yes === task.valid) { good(15); m3Milestone('isNet'); } else bad();
  };
  const right = answer !== null && answer === task.valid;
  return (
    <div className="game">
      <div className="game-stage"><NetScene faces={L.faces} fold={fold} grid={false} labels={false} styles={styles} label={tr.m3.isNetAsk} /></div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m3.isNetAsk}</h2>
        <div className="net-mini"><NetSvg faces={L.faces} cell={34} grid={false} colored={false} /></div>
        {answer === null ? (
          <div className="choice-grid">
            <button className="choice" onClick={() => choose(true)}>{tr.game.yes}</button>
            <button className="choice" onClick={() => choose(false)}>{tr.game.no}</button>
          </div>
        ) : (
          <>
            <ResultBar state={right ? 'good' : 'bad'} text={`${right ? praise() : tr.game.wrongAnswer(task.valid ? tr.game.yes : tr.game.no)} ${task.valid ? tr.m3.isNetYes : tr.m3.isNetNo}`} streak={streak} />
            <div className="game-actions"><button className="btn btn-primary" onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>
          </>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Açınım Tasarla                                                      */
/* ------------------------------------------------------------------ */
const DESIGN_BOXES: Box[] = [
  { a: 3, b: 2, c: 1 }, { a: 2, b: 2, c: 1 }, { a: 3, b: 2, c: 2 }, { a: 2, b: 2, c: 2 },
  { a: 3, b: 1, c: 1 }, { a: 4, b: 2, c: 1 }, { a: 3, b: 3, c: 1 }, { a: 4, b: 2, c: 2 },
];
const BOARD_W = 14, BOARD_H = 10;
interface Piece { id: number; face: FaceId; w: number; h: number; at: { u: number; v: number } | null }

function makePieces(box: Box): Piece[] {
  const dims: Record<FaceId, [number, number]> = { D: [box.a, box.b], U: [box.a, box.b], F: [box.a, box.c], K: [box.a, box.c], L: [box.b, box.c], R: [box.b, box.c] };
  return (['D', 'U', 'F', 'K', 'L', 'R'] as FaceId[]).map((f, id) => ({ id, face: f, w: dims[f][0], h: dims[f][1], at: null }));
}

function DesignGame() {
  const [boxIdx, setBoxIdx] = useState(0);
  const box = DESIGN_BOXES[boxIdx];
  const [pieces, setPieces] = useState(() => makePieces(box));
  const [sel, setSel] = useState<number | null>(0);
  const [hover, setHover] = useState<{ u: number; v: number } | null>(null);
  const [result, setResult] = useState<{ ok: boolean; bad: number[]; faces: PlacedFace[] | null } | null>(null);
  const [msg, setMsg] = useState('');
  const fold = useAnimatedFold(result?.ok ? 1 : 0, 1800);
  const { streak, good, bad } = useStreak();
  const cell = 34;

  useEffect(() => { setPieces(makePieces(box)); setSel(0); setResult(null); setMsg(''); }, [box]);

  const overlaps = (p: { w: number; h: number }, at: { u: number; v: number }, ignore: number) =>
    pieces.some((q) => q.id !== ignore && q.at && at.u < q.at.u + q.w && q.at.u < at.u + p.w && at.v < q.at.v + q.h && q.at.v < at.v + p.h);

  const place = (u: number, v: number) => {
    if (sel === null || u < 0 || v < 0 || u >= BOARD_W || v >= BOARD_H) return;
    const p = pieces[sel];
    const at = { u: Math.min(u, BOARD_W - p.w), v: Math.min(v, BOARD_H - p.h) };
    if (overlaps(p, at, p.id)) { sfx.error(); return; }
    sfx.place();
    const next = pieces.map((q) => (q.id === sel ? { ...q, at } : q));
    setPieces(next);
    setResult(null);
    setMsg('');
    const free = next.find((q) => !q.at);
    setSel(free ? free.id : null);
  };
  const pick = (id: number) => {
    sfx.ui();
    setPieces((ps) => ps.map((q) => (q.id === id ? { ...q, at: null } : q)));
    setSel(id);
    setResult(null);
    setMsg('');
  };
  const rotate = () => {
    if (sel === null) return;
    sfx.whoosh();
    setPieces((ps) => ps.map((q) => (q.id === sel ? { ...q, w: q.h, h: q.w, at: null } : q)));
  };
  const check = () => {
    if (pieces.some((p) => !p.at)) { setMsg(tr.m3.placeAll); return; }
    const rects = pieces.map((p) => ({ u: p.at!.u, v: p.at!.v, w: p.w, h: p.h }));
    const r = checkRects(rects, box);
    setResult({ ok: r.valid, bad: r.bad, faces: r.placed });
    if (r.valid) {
      good(25);
      setMsg(tr.m3.designOk);
      countToward('m3.designs', 'foldMaster', 5);
      m3Milestone('design');
    } else {
      bad();
      setMsg(tr.m3.designBad);
    }
  };

  const svgPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    // Ölçeklenmiş/ortalanmış SVG'de doğru hücre: ekran → SVG koordinatı
    const svg = e.currentTarget;
    const m = svg.getScreenCTM();
    if (!m) return { u: -1, v: -1 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { u: Math.floor(p.x / cell), v: Math.floor(p.y / cell) };
  };
  const selP = sel !== null ? pieces[sel] : null;

  return (
    <div className="game">
      <div className="game-stage design-stage">
        {result?.ok && result.faces ? (
          <NetScene faces={result.faces} fold={fold} labels={false} label={tr.m3.designOk} />
        ) : (
          <svg
            className="design-board"
            viewBox={`0 0 ${BOARD_W * cell} ${BOARD_H * cell}`}
            role="grid"
            aria-label={tr.m3.designAsk(box.a, box.b, box.c)}
            onPointerMove={(e) => setHover(svgPoint(e))}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => { const p = svgPoint(e as unknown as React.PointerEvent<SVGSVGElement>); place(p.u, p.v); }}
          >
            <rect width={BOARD_W * cell} height={BOARD_H * cell} fill="var(--panel-paper)" />
            <g stroke="var(--panel-line)">
              {Array.from({ length: BOARD_W + 1 }, (_, i) => <line key={`x${i}`} x1={i * cell} x2={i * cell} y1={0} y2={BOARD_H * cell} />)}
              {Array.from({ length: BOARD_H + 1 }, (_, i) => <line key={`y${i}`} y1={i * cell} y2={i * cell} x1={0} x2={BOARD_W * cell} />)}
            </g>
            {pieces.filter((p) => p.at).map((p) => (
              <g key={p.id} onClick={(e) => { e.stopPropagation(); pick(p.id); }} className="net-face is-click">
                <rect x={p.at!.u * cell + 1} y={p.at!.v * cell + 1} width={p.w * cell - 2} height={p.h * cell - 2} rx={3}
                  fill={result && result.bad.includes(p.id) ? BAD_COLOR : PAIR_COLORS[PAIR[p.face]]} stroke="#1a1440" strokeWidth={2} />
                <text x={(p.at!.u + p.w / 2) * cell} y={(p.at!.v + p.h / 2) * cell} textAnchor="middle" dominantBaseline="middle" fontFamily="var(--font-display)" fontWeight={800} fontSize={14} fill="#14113a">{p.w}×{p.h}</text>
              </g>
            ))}
            {selP && hover && (
              <rect x={Math.min(hover.u, BOARD_W - selP.w) * cell} y={Math.min(hover.v, BOARD_H - selP.h) * cell} width={selP.w * cell} height={selP.h * cell} rx={3}
                fill={PAIR_COLORS[PAIR[selP.face]]} opacity={0.45} stroke="#fff" strokeDasharray="5 4" pointerEvents="none" />
            )}
          </svg>
        )}
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m3.designAsk(box.a, box.b, box.c)}</h2>
        <p className="muted">{tr.m3.designHelp}</p>
        <h3>{tr.m3.library}</h3>
        <div className="piece-lib">
          {pieces.map((p) => (
            <button key={p.id} className={`piece${sel === p.id ? ' is-on' : ''}${p.at ? ' is-used' : ''}`} onClick={() => (p.at ? pick(p.id) : setSel(p.id))} aria-pressed={sel === p.id}>
              <svg viewBox={`0 0 ${p.w * 14 + 4} ${p.h * 14 + 4}`} width={p.w * 14 + 4} height={p.h * 14 + 4} aria-hidden="true">
                <rect x={2} y={2} width={p.w * 14} height={p.h * 14} rx={2} fill={PAIR_COLORS[PAIR[p.face]]} stroke="#1a1440" strokeWidth={1.5} />
              </svg>
              <small>{p.w}×{p.h}</small>
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn btn-sm" onClick={rotate} disabled={sel === null}><IconRotR />{tr.m3.rotate}</button>
          <button className="btn btn-sm btn-ghost" onClick={() => setBoxIdx((i) => (i + 1) % DESIGN_BOXES.length)}><IconBox />{tr.m3.newBox}</button>
        </div>
        <ResultBar state={!msg ? 'idle' : result?.ok ? 'good' : result ? 'bad' : 'info'} text={msg} streak={streak} />
        <div className="game-actions">
          {!result?.ok && <button className="btn btn-primary" onClick={check}><IconCheck />{tr.m3.fold3d}</button>}
          {result?.ok && <button className="btn btn-primary" onClick={() => setBoxIdx((i) => (i + 1) % DESIGN_BOXES.length)}>{tr.game.next}</button>}
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Karşı Yüz                                                           */
/* ------------------------------------------------------------------ */
export function oppositeTask(rng: Rng) {
  const cells = transformCells(rng.pick(CUBE_NETS), rng.int(0, 3), rng.next() < 0.5);
  const L = cubeLayout(cells);
  const star = rng.int(0, 5);
  const answer = L.faces.findIndex((f) => f.face === OPPOSITE[L.faces[star].face]);
  return { L, star, answer };
}

function OppositeGame() {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => oppositeTask(createRng(seed)), [seed]);
  const [pick, setPick] = useState<number | null>(null);
  const fold = useAnimatedFold(pick === null ? 0 : 1, 1600);
  const { streak, good, bad } = useStreak();
  useEffect(() => setPick(null), [task]);
  const choose = (i: number) => {
    if (pick !== null || i === task.star) return;
    setPick(i);
    if (i === task.answer) { good(15); m3Milestone('opposite'); } else bad();
  };
  const styles: Record<number, FaceStyle> = {};
  task.L.faces.forEach((f) => (styles[f.index] = { color: NEUTRAL }));
  styles[task.star] = { color: '#7557f6', star: true };
  if (pick !== null) {
    styles[task.answer] = { color: '#4be0a5' };
    if (pick !== task.answer) styles[pick] = { color: BAD_COLOR };
  }
  const fills: Record<number, string> = {};
  if (pick !== null) { fills[task.answer] = '#4be0a5'; if (pick !== task.answer) fills[pick] = BAD_COLOR; }
  fills[task.star] = '#b9a8ff';
  return (
    <div className="game">
      <div className="game-stage"><NetScene faces={task.L.faces} fold={fold} grid={false} labels={false} styles={styles} label={tr.m3.oppositeAsk} /></div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m3.oppositeAsk}</h2>
        <div className="net-mini"><NetSvg faces={task.L.faces} cell={44} grid={false} colored={false} star={task.star} fills={fills} onFace={pick === null ? choose : undefined} label={tr.m3.oppositeAsk} /></div>
        <ResultBar state={pick === null ? 'idle' : pick === task.answer ? 'good' : 'bad'} text={pick === null ? '' : pick === task.answer ? tr.m3.oppositeOk : tr.m3.oppositeBad} streak={streak} />
        {pick !== null && <div className="game-actions"><button className="btn btn-primary" onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gerçek Hayat                                                        */
/* ------------------------------------------------------------------ */
type RealKind = 'gift' | 'room' | 'open';
export function realTask(rng: Rng) {
  const kind = rng.pick<RealKind>(['gift', 'room', 'open']);
  const box: Box =
    kind === 'room' ? { a: rng.int(3, 6), b: rng.int(3, 5), c: rng.pick([2, 3]) }
      : kind === 'gift' ? { a: rng.int(2, 8) * 5, b: rng.int(2, 6) * 5, c: rng.int(1, 4) * 5 }
        : { a: rng.int(4, 12) * 2, b: rng.int(3, 10) * 2, c: rng.int(2, 8) * 2 };
  const ab = box.a * box.b, ac = box.a * box.c, bc = box.b * box.c;
  const answer = kind === 'gift' ? 2 * (ab + ac + bc) : ab + 2 * ac + 2 * bc;
  const parts = kind === 'gift' ? [ab, ab, ac, ac, bc, bc] : [ab, ac, ac, bc, bc];
  return { kind, box, answer, parts };
}

function RealGame() {
  const [seed, setSeed] = useState(newSeed);
  const task = useMemo(() => realTask(createRng(seed)), [seed]);
  const L = useMemo(() => layoutNet(treeFromCells(CUBE_NETS[0])!, task.box), [task]);
  const [res, setRes] = useState<'good' | 'bad' | null>(null);
  const [hint, setHint] = useState(false);
  const fold = useAnimatedFold(res ? 0 : 0.85, 1500);
  const { streak, good, bad } = useStreak();
  useEffect(() => { setRes(null); setHint(false); }, [task]);
  const sc = tr.m3.realScenarios[task.kind];
  const styles: Record<number, FaceStyle> = {};
  // Oda: taban (D) boyanmaz; kapaksız kutu: kapak (U) yok
  L.faces.forEach((f) => {
    if (task.kind === 'room' && f.face === 'D') styles[f.index] = { ghost: true, text: ' ' };
    if (task.kind === 'open' && f.face === 'U') styles[f.index] = { ghost: true, text: ' ' };
  });
  const submit = (v: number) => {
    if (res === 'good') return;
    if (v === task.answer) { good(hint ? 10 : 20); setRes('good'); m3Milestone('real'); } else { bad(); setRes('bad'); }
  };
  const { a, b, c } = task.box;
  return (
    <div className="game">
      <div className="game-stage"><NetScene faces={L.faces} fold={fold} grid={false} labels styles={styles} label={sc.title} /></div>
      <aside className="game-side">
        <span className="chip">{sc.title}</span>
        <h2 className="game-ask">{sc.ask(formatNumber(a), formatNumber(b), formatNumber(c))}</h2>
        <NumberField key={seed} onSubmit={submit} unit={sc.unit} label={sc.title} disabled={res === 'good'} />
        {!hint && res !== 'good' && <button className="btn btn-sm btn-ghost" onClick={() => setHint(true)} title={tr.game.hintCost}><IconBulb />{tr.game.hint}</button>}
        {hint && <p className="hint-box">{tr.m3.realHint[task.kind]}</p>}
        <ResultBar
          state={res === null ? 'idle' : res}
          text={res === 'good' ? `${praise()} ${tr.m3.realExplain(task.parts.map(formatNumber).join(' + '), formatNumber(task.answer), sc.unit)}` : res === 'bad' ? tr.feedback.almost[1] : ''}
          streak={streak}
        />
        {res && <div className="game-actions"><button className={`btn ${res === 'good' ? 'btn-primary' : ''}`} onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

export function NetLab() {
  const [params, setParams] = useSearchParams();
  const all: Tab[] = ['explore', 'isNet', 'design', 'opposite', 'real'];
  const tab = (all.includes(params.get('oyun') as Tab) ? params.get('oyun') : 'explore') as Tab;
  const tabs = [
    { id: 'explore' as const, label: tr.m3.tabs.explore, icon: <IconSearch /> },
    { id: 'isNet' as const, label: tr.m3.tabs.isNet, icon: <IconNet /> },
    { id: 'design' as const, label: tr.m3.tabs.design, icon: <IconBox /> },
    { id: 'opposite' as const, label: tr.m3.tabs.opposite, icon: <IconStar /> },
    { id: 'real' as const, label: tr.m3.tabs.real, icon: <IconTarget /> },
  ];
  return (
    <ModuleShell title={tr.modules.m3.title} color={3} tag={tr.modules.m3.tag} tabs={tabs} tab={tab} onTab={(t) => setParams({ oyun: t }, { replace: true })}>
      {tab === 'explore' && <Explore />}
      {tab === 'isNet' && <IsNetGame />}
      {tab === 'design' && <DesignGame />}
      {tab === 'opposite' && <OppositeGame />}
      {tab === 'real' && <RealGame />}
    </ModuleShell>
  );
}
