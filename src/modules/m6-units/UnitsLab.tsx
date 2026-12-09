/**
 * M6 — Hacim Birimleri ve Sıvılar: yakınlaştırma merdiveni, litre bağlantısı, su laboratuvarı,
 * basamak tablosu, karşılaştırma (hız modu dahil), hangi birim.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Blocks, BoxFrame, VolumeCanvas, type Block } from '../../components/three/Blocks';
import { ModuleShell, ResultBar } from '../../components/game/ModuleShell';
import { NumberField } from '../../components/game/NumberField';
import { countToward, makeMilestones, praise, rewardCorrect, rewardWrong, speedRecord } from '../../components/game/play';
import { IconBolt, IconCheck, IconDrop, IconFaucet, IconGrid, IconLayers, IconSearch, IconTarget, IconTimer, IconWater } from '../../components/ui/Icons';
import { createRng } from '../../core/rng';
import { convert, formatNumber, formatVol, LIQ_UNITS, MM3, parseTrNumber, UNIT_LABEL, VOL_UNITS, type VolUnit } from '../../core/units';
import { useGame } from '../../game/store';
import { PALETTE } from '../../theme/palette';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';
import { compareTask, convertTask, realObjectTask } from './gen';

export const m6Milestone = makeMilestones('m6', { ladder: 20, liter: 15, water: 25, table: 15, compare: 20, which: 20 });
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const unitDone = () => countToward('m6.tasks', 'literMaster', 15);

function useStreak() {
  const [streak, setStreak] = useState(0);
  return {
    streak,
    good: (xp: number) => { rewardCorrect(streak, xp); setStreak((s) => s + 1); unitDone(); },
    bad: () => { rewardWrong(streak >= 3); setStreak(0); },
  };
}

/* ------------------------------------------------------------------ */
/* Yakınlaştırma merdiveni                                             */
/* ------------------------------------------------------------------ */
const LADDER: [VolUnit, VolUnit][] = [['m3', 'dm3'], ['dm3', 'cm3'], ['cm3', 'mm3']];
const L = (u: VolUnit) => UNIT_LABEL[u];

function Ladder() {
  const [stage, setStage] = useState(0);
  const [layers, setLayers] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [res, setRes] = useState<'good' | 'bad' | null>(null);
  const timer = useRef<number | null>(null);
  const [big, small] = LADDER[stage];
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const fill = () => {
    if (timer.current) return;
    timer.current = window.setInterval(() => {
      setLayers((l) => {
        const n = Math.min(10, l + 1);
        sfx.place(1 + n * 0.05);
        if (n >= 10 && timer.current) { clearInterval(timer.current); timer.current = null; }
        return n;
      });
    }, 280);
  };
  const zoomIn = () => {
    sfx.whoosh();
    setZoom(true);
    setTimeout(() => { setStage((s) => s + 1); setLayers(0); setZoom(false); }, useGame.getState().reduceMotion ? 0 : 650);
  };
  const blocks: Block[] = useMemo(() => {
    const out: Block[] = [];
    for (let y = 0; y < layers; y++) for (let z = 0; z < 10; z++) for (let x = 0; x < 10; x++)
      out.push({ key: `${stage}-${x}-${y}-${z}`, x, y, z, w: 1, h: 1, d: 1, color: (x === 9 && y === 0 && z === 9) ? PALETTE[5] : PALETTE[[1, 4, 2][stage]] });
    return out;
  }, [layers, stage]);
  const done = layers >= 10;

  return (
    <div className="game">
      <div className={`game-stage ladder-stage${zoom ? ' is-zooming' : ''}`}>
        <VolumeCanvas w={10} d={10} h={10} label={tr.m6.ladderStep(L(big), L(small))}>
          <BoxFrame w={10} h={10} d={10} />
          <Blocks blocks={blocks} />
        </VolumeCanvas>
        <div className="stage-overlay-top">
          <span className="counter-chip"><IconLayers />{tr.m6.ladderCount(formatNumber(layers * 100), L(small))}</span>
          <span className="counter-chip">1 {L(big)}</span>
        </div>
      </div>
      <aside className="game-side">
        <div className="ladder-steps">{LADDER.map(([b, s], i) => <span key={i} className={`chip${i === stage ? ' chip-accent' : ''}`}>{L(b)} → {L(s)}</span>)}</div>
        <h2 className="game-ask">{tr.m6.ladderStep(L(big), L(small))}</h2>
        {!done && <button className="btn btn-primary" onClick={fill}><IconLayers />{tr.m6.ladderFill}</button>}
        {done && <p className="formula"><em>{tr.m6.ladderResult(L(big), L(small))}</em></p>}
        {done && stage < 2 && <button className="btn btn-lime" onClick={zoomIn}><IconSearch />{tr.m6.zoomIn(L(small))}</button>}
        {done && stage === 2 && (
          <div className="stack">
            <h3>{tr.m6.ladderAsk}</h3>
            <NumberField label={tr.m6.ladderAsk} unit="cm³" disabled={res === 'good'} onSubmit={(v) => {
              if (v === 1_000_000) { setRes('good'); rewardCorrect(0, 25); unitDone(); m6Milestone('ladder'); } else { setRes('bad'); rewardWrong(false); }
            }} />
            <ResultBar state={res ?? 'idle'} text={res === 'good' ? `${praise()} ${tr.m6.ladderWhy}` : res === 'bad' ? tr.feedback.almost[1] : ''} />
            <button className="btn btn-ghost btn-sm" onClick={() => { setStage(0); setLayers(0); setRes(null); }}>{tr.m6.restart}</button>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Litre                                                               */
/* ------------------------------------------------------------------ */
function ConvertQuiz({ level = 'medium' as 'easy' | 'medium' | 'hard', liquidOnly = false, onGood }: { level?: 'easy' | 'medium' | 'hard'; liquidOnly?: boolean; onGood?: () => void }) {
  const [seed, setSeed] = useState(newSeed);
  const t = useMemo(() => {
    for (let k = 0; ; k++) {
      const x = convertTask(createRng(seed + k), level);
      if (!liquidOnly || LIQ_UNITS.includes(x.from.unit) || x.to === 'dm3') return x;
    }
  }, [seed, level, liquidOnly]);
  const [res, setRes] = useState<'good' | 'bad' | null>(null);
  const { streak, good, bad } = useStreak();
  useEffect(() => setRes(null), [t]);
  const ask = tr.m6.convertAsk(formatVol(t.from.value, t.from.unit), L(t.to));
  return (
    <div className="stack">
      <h3>{ask}</h3>
      <NumberField key={seed} label={ask} unit={L(t.to)} disabled={res === 'good'} onSubmit={(v) => {
        if (Math.abs(v - t.answer) < 1e-9) { good(10); setRes('good'); onGood?.(); } else { bad(); setRes('bad'); }
      }} />
      <ResultBar state={res ?? 'idle'} text={res === 'good' ? `${praise()} ${formatVol(t.from.value, t.from.unit)} = ${formatVol(t.answer, t.to)}` : res === 'bad' ? tr.game.wrongAnswer(formatVol(t.answer, t.to)) : ''} streak={streak} />
      {res && <button className="btn btn-sm" onClick={() => setSeed(newSeed())}>{tr.game.next}</button>}
    </div>
  );
}

function Liter() {
  const [full, setFull] = useState(false);
  return (
    <div className="two-col">
      <div className="panel liter-panel">
        <svg viewBox="0 0 320 300" className="liter-svg" role="img" aria-label={tr.m6.literText}>
          <defs>
            <clipPath id="cube-front"><rect x="60" y="90" width="160" height="160" /></clipPath>
          </defs>
          <polygon points="60,90 120,50 280,50 220,90" fill="none" stroke="var(--text-dim)" strokeWidth="2" />
          <polygon points="220,90 280,50 280,210 220,250" fill="color-mix(in srgb, var(--accent) 10%, transparent)" stroke="var(--text-dim)" strokeWidth="2" />
          <g clipPath="url(#cube-front)">
            <rect className="liter-water" x="60" y={full ? 90 : 250} width="160" height="160" fill="var(--accent)" opacity="0.7" />
          </g>
          <rect x="60" y="90" width="160" height="160" fill="none" stroke="var(--text-strong)" strokeWidth="3" />
          <text x="140" y="280" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800">10 cm</text>
          <text x="40" y="175" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800" transform="rotate(-90 40 175)">10 cm</text>
          <text x="268" y="245" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800">10 cm</text>
          {full && <text x="140" y="178" textAnchor="middle" fill="#fff" fontFamily="var(--font-display)" fontWeight="800" fontSize="42">1 L</text>}
        </svg>
        <button className="btn btn-primary" onClick={() => { sfx.whoosh(); setFull((f) => !f); m6Milestone('liter'); }}><IconWater />{tr.m6.literPour}</button>
        <p className="formula">{tr.m6.literText}</p>
      </div>
      <aside className="game-side">
        <div className="fact-list">{tr.m6.literFacts.map((f) => <span key={f} className="fact">{f}</span>)}</div>
        <h2>{tr.m6.literQuiz}</h2>
        <ConvertQuiz level="easy" liquidOnly />
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Su laboratuvarı                                                     */
/* ------------------------------------------------------------------ */
const TARGETS_ML = [12000, 3500, 750, 2250, 5000, 1250, 8000, 10500, 600, 4320];

function Aquarium({ a, b, c, ml }: { a: number; b: number; c: number; ml: number }) {
  const s = 230 / Math.max(a + b * 0.55, c + b * 0.4);
  const W = a * s, H = c * s, dx = b * s * 0.55, dy = -b * s * 0.4;
  const x0 = 20, y0 = 30 - dy;
  const hw = Math.min(c, ml / (a * b)) * s;
  const yw = y0 + H - hw;
  return (
    <svg viewBox={`0 0 ${W + dx + 40} ${H - dy + 60}`} className="aquarium" role="img" aria-label={tr.m6.waterTitle}>
      {/* arka kenarlar */}
      <polygon points={`${x0 + dx},${y0 + dy} ${x0 + W + dx},${y0 + dy} ${x0 + W + dx},${y0 + H + dy} ${x0 + dx},${y0 + H + dy}`} fill="color-mix(in srgb, var(--accent) 6%, transparent)" stroke="var(--text-dim)" strokeWidth="1.5" strokeDasharray="4 4" />
      {hw > 0.5 && (
        <g className="water">
          <polygon points={`${x0 + W},${yw} ${x0 + W + dx},${yw + dy} ${x0 + W + dx},${y0 + H + dy} ${x0 + W},${y0 + H}`} fill="var(--accent-dark)" opacity="0.75" />
          <polygon points={`${x0},${yw} ${x0 + dx},${yw + dy} ${x0 + W + dx},${yw + dy} ${x0 + W},${yw}`} fill="var(--accent)" opacity="0.9" />
          <rect x={x0} y={yw} width={W} height={hw} fill="var(--accent)" opacity="0.65" />
        </g>
      )}
      <polygon points={`${x0},${y0} ${x0 + dx},${y0 + dy} ${x0 + W + dx},${y0 + dy} ${x0 + W},${y0}`} fill="none" stroke="var(--text-strong)" strokeWidth="2" />
      <polygon points={`${x0 + W},${y0} ${x0 + W + dx},${y0 + dy} ${x0 + W + dx},${y0 + H + dy} ${x0 + W},${y0 + H}`} fill="none" stroke="var(--text-strong)" strokeWidth="2" />
      <rect x={x0} y={y0} width={W} height={H} fill="color-mix(in srgb, #fff 4%, transparent)" stroke="var(--text-strong)" strokeWidth="2.5" />
      <text x={x0 + W / 2} y={y0 + H + 26} textAnchor="middle" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800">{a} cm</text>
      <text x={x0 + W + dx / 2 + 12} y={y0 + H + dy / 2 + 18} fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800">{b} cm</text>
      <text x={x0 - 4} y={y0 + H / 2} textAnchor="end" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="800" transform={`rotate(-90 ${x0 - 4} ${y0 + H / 2})`} dy="-6">{c} cm</text>
    </svg>
  );
}

function WaterLab() {
  const [d, setD] = useState({ a: 40, b: 25, c: 30 });
  const cap = d.a * d.b * d.c; // cm³ = mL
  const [ml, setMl] = useState(0);
  const [ti, setTi] = useState(0);
  const target = TARGETS_ML[ti % TARGETS_ML.length];
  const [res, setRes] = useState<{ t: 'good' | 'bad' | 'info'; s: string } | null>(null);
  const tap = useRef<number | null>(null);
  const capRef = useRef(cap);
  capRef.current = cap;
  const stopTap = () => { if (tap.current) { clearInterval(tap.current); tap.current = null; } };
  useEffect(() => stopTap, []);
  useEffect(() => { setMl((m) => Math.min(m, cap)); }, [cap]);
  useEffect(() => { if (target > cap) setTi((i) => i + 1); }, [target, cap]);

  const add = (n: number) => {
    setRes(null);
    setMl((m) => {
      const v = m + n;
      if (v > capRef.current) { sfx.error(); setRes({ t: 'bad', s: tr.m6.overflow }); return capRef.current; }
      return v;
    });
  };
  const startTap = () => {
    stopTap();
    sfx.whoosh();
    tap.current = window.setInterval(() => add(100), 60);
  };
  const check = () => {
    if (ml === target) {
      setRes({ t: 'good', s: tr.m6.waterOk });
      rewardCorrect(0, 25); unitDone(); m6Milestone('water');
    } else if (ml > target) { setRes({ t: 'bad', s: tr.m6.waterOver }); rewardWrong(false); }
    else setRes({ t: 'info', s: tr.m6.waterUnder(formatVol(convert(target - ml, 'mL', target - ml >= 1000 ? 'L' : 'mL'), target - ml >= 1000 ? 'L' : 'mL')) });
  };
  const targetText = target >= 1000 ? formatVol(target / 1000, 'L') : formatVol(target, 'mL');

  return (
    <div className="game">
      <div className="game-stage water-stage">
        <Aquarium a={d.a} b={d.b} c={d.c} ml={ml} />
        <div className="stage-overlay-top">
          <span className="counter-chip"><IconDrop />{tr.m6.waterNow(formatNumber(ml), formatNumber(ml / 1000))}</span>
          <span className="counter-chip">{tr.m6.waterLevel(formatNumber(Math.round((ml / (d.a * d.b)) * 10) / 10))}</span>
          <span className="counter-chip">{tr.m6.capacity(formatNumber(cap / 1000))}</span>
        </div>
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m6.waterTask(targetText)}</h2>
        <div className="stack">
          {(['a', 'b', 'c'] as const).map((k) => (
            <label key={k} className="slider">
              <span>{tr.m6.dimsCm[k]}</span>
              <input type="range" min={10} max={60} step={5} value={d[k]} onChange={(e) => setD({ ...d, [k]: Number(e.target.value) })} />
              <output>{d[k]}</output>
            </label>
          ))}
        </div>
        <button className="btn btn-primary tap-btn" onPointerDown={startTap} onPointerUp={stopTap} onPointerLeave={stopTap} onPointerCancel={stopTap} onContextMenu={(e) => e.preventDefault()}>
          <IconFaucet />{tr.m6.tap}
        </button>
        <h3>{tr.m6.cups}</h3>
        <div className="fill-grid">
          {(['L', 'dL', 'cL', 'mL'] as const).map((u) => <button key={u} className="btn btn-sm" onClick={() => { sfx.place(); add(MM3[u] / 1000); }}><IconDrop />{tr.m6.cupNames[u]}</button>)}
        </div>
        <div className="row">
          <button className="btn btn-sm btn-ghost" onClick={() => { setMl(0); setRes(null); }}>{tr.m6.drain}</button>
          <button className="btn btn-sm btn-ghost" onClick={() => { setTi((i) => i + 1); setMl(0); setRes(null); }}>{tr.m6.newTask}</button>
        </div>
        <ResultBar state={res?.t ?? 'idle'} text={res?.s} />
        <div className="game-actions"><button className="btn btn-primary" onClick={check}><IconCheck />{tr.game.check}</button></div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Basamak tablosu                                                     */
/* ------------------------------------------------------------------ */
function PlaceTable() {
  const [mode, setMode] = useState<'vol' | 'liq'>('vol');
  const units = mode === 'vol' ? VOL_UNITS : LIQ_UNITS;
  const [text, setText] = useState('2,5');
  const [from, setFrom] = useState<VolUnit>('m3');
  const [to, setTo] = useState<VolUnit>('dm3');
  const [shown, setShown] = useState<VolUnit>('m3');
  useEffect(() => { setFrom(units[0]); setTo(units[1]); setShown(units[0]); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setShown(from), [from, text]);

  const parsed = parseTrNumber(text);
  const groups = mode === 'vol' ? [3, 3, 3, 3] : [3, 1, 1, 1];
  const slots = groups.reduce((x, y) => x + y, 0);
  const base = mode === 'vol' ? 1 : 1000; // mm³ / mL
  const intVal = parsed.ok ? Math.round((parsed.value * MM3[from]) / base * 1e6) / 1e6 : NaN;
  const ok = parsed.ok && Number.isInteger(intVal) && intVal >= 0 && String(intVal).length <= slots;
  const digits = ok ? String(intVal).padStart(slots, '0').split('') : [];
  const commaAfter = (u: VolUnit) => { const i = units.indexOf(u); return groups.slice(0, i + 1).reduce((x, y) => x + y, 0); };
  const pos = commaAfter(shown);
  // önemli hane aralığı: baştaki sıfırlar ve virgülden sonraki sondaki sıfırlar soluk
  const firstSig = Math.min(digits.findIndex((x) => x !== '0') === -1 ? slots - 1 : digits.findIndex((x) => x !== '0'), pos - 1);
  let lastSig = slots - 1;
  while (lastSig >= pos && digits[lastSig] === '0') lastSig--;

  const SLOT = 34;
  return (
    <div className="two-col">
      <div className="panel">
        <div className="seg" role="radiogroup">
          <button className={`btn btn-sm seg-btn${mode === 'vol' ? ' is-on' : ''}`} onClick={() => setMode('vol')}>{tr.m6.tableVol}</button>
          <button className={`btn btn-sm seg-btn${mode === 'liq' ? ' is-on' : ''}`} onClick={() => setMode('liq')}>{tr.m6.tableLiq}</button>
        </div>
        <div className="place-wrap">
          <div className="place-table" style={{ width: slots * SLOT }}>
            <div className="place-head">{units.map((u, i) => <span key={u} style={{ width: groups[i] * SLOT }}>{L(u)}</span>)}</div>
            <div className="place-digits">
              {ok ? digits.map((x, i) => (
                <span key={i} className={`pd${i >= firstSig && i <= lastSig ? ' is-sig' : ''}${groups.reduce<number[]>((acc, g) => [...acc, (acc[acc.length - 1] ?? 0) + g], []).includes(i + 1) ? ' is-group-end' : ''}`} style={{ width: SLOT }}>{x}</span>
              )) : <span className="muted">{tr.m6.tableTooBig}</span>}
              {ok && <i className="place-comma" style={{ left: pos * SLOT - 5 }} aria-hidden="true">,</i>}
            </div>
          </div>
        </div>
        {ok && <p className="formula">{formatVol(parsed.ok ? parsed.value : 0, from)} = <em>{formatVol(convert(parsed.ok ? parsed.value : 0, from, shown), shown)}</em></p>}
        <p className="muted">{tr.m6.tableNote}</p>
      </div>
      <aside className="game-side">
        <label className="stack"><b>{tr.m6.tableValue}</b><input className="text" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, '').slice(0, 14))} /></label>
        {!parsed.ok && parsed.reason === 'dot-decimal' && <p className="numfield-warn">{tr.game.commaWarn(text.replace('.', ','))}</p>}
        <label className="stack"><b>{tr.m6.tableFrom}</b>
          <select className="select" value={from} onChange={(e) => setFrom(e.target.value as VolUnit)}>{units.map((u) => <option key={u} value={u}>{L(u)}</option>)}</select>
        </label>
        <label className="stack"><b>{tr.m6.tableTo}</b>
          <select className="select" value={to} onChange={(e) => setTo(e.target.value as VolUnit)}>{units.map((u) => <option key={u} value={u}>{L(u)}</option>)}</select>
        </label>
        <button className="btn btn-primary" disabled={!ok} onClick={() => { sfx.whoosh(); setShown(to); m6Milestone('table'); }}><IconGrid />{tr.m6.tableTo}</button>
        <div className="row">{units.map((u) => <button key={u} className={`btn btn-sm${shown === u ? ' btn-primary' : ''}`} disabled={!ok} onClick={() => { sfx.ui(); setShown(u); }}>{L(u)}</button>)}</div>
        <ConvertQuiz level="medium" />
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Karşılaştır (+ hız modu)                                            */
/* ------------------------------------------------------------------ */
const SIGNS: ('<' | '=' | '>')[] = ['<', '=', '>'];
const SPEED_MS = 60_000;

function CompareGame() {
  const [seed, setSeed] = useState(newSeed);
  const t = useMemo(() => compareTask(createRng(seed)), [seed]);
  const [pick, setPick] = useState<string | null>(null);
  const [run, setRun] = useState<{ end: number } | null>(null);
  const [left, setLeft] = useState(SPEED_MS);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<{ score: number; record: boolean } | null>(null);
  const scoreRef = useRef(0);
  const record = useGame((s) => s.records['m6.speed']);
  const { streak, good, bad } = useStreak();
  useEffect(() => setPick(null), [t]);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => {
      const l = run.end - Date.now();
      setLeft(Math.max(0, l));
      if (l <= 0) {
        clearInterval(id);
        setRun(null);
        const sc = scoreRef.current;
        setResult({ score: sc, record: speedRecord('m6.speed', sc) });
        if (sc > 0) useGame.getState().addXp(sc * 3);
        sfx.levelUp();
      }
    }, 200);
    return () => clearInterval(id);
  }, [run]);

  const smaller: VolUnit = MM3[t.a.unit] <= MM3[t.b.unit] ? t.a.unit : t.b.unit;
  const a2 = convert(t.a.value, t.a.unit, smaller), b2 = convert(t.b.value, t.b.unit, smaller);
  const why = `${tr.m6.sameUnit} ${formatVol(t.a.value, t.a.unit)} = ${formatVol(a2, smaller)}; ${formatVol(t.b.value, t.b.unit)} = ${formatVol(b2, smaller)} → ${tr.m6.compareWhy(formatVol(t.a.value, t.a.unit), formatVol(t.b.value, t.b.unit), t.answer)}`;

  const choose = (s: string) => {
    if (pick !== null) return;
    setPick(s);
    const ok = s === t.answer;
    if (run) {
      if (ok) { scoreRef.current++; setScore(scoreRef.current); sfx.place(1 + Math.min(0.6, scoreRef.current * 0.04)); unitDone(); } else sfx.error();
      setTimeout(() => setSeed(newSeed()), ok ? 250 : 900);
      return;
    }
    if (ok) { good(10); m6Milestone('compare'); } else bad();
  };
  const start = () => { scoreRef.current = 0; setScore(0); setResult(null); setSeed(newSeed()); setLeft(SPEED_MS); setRun({ end: Date.now() + SPEED_MS }); sfx.ui(); };

  return (
    <div className="two-col">
      <div className="panel compare-panel">
        <h2 className="game-ask">{tr.m6.compareAsk}</h2>
        <div className="compare-row">
          <span className="qty">{formatVol(t.a.value, t.a.unit)}</span>
          <span className={`slot-sign${pick ? (pick === t.answer ? ' is-right' : ' is-wrong') : ''}`}>{pick ?? '?'}</span>
          <span className="qty">{formatVol(t.b.value, t.b.unit)}</span>
        </div>
        <div className="sign-row">
          {SIGNS.map((s) => <button key={s} className={`choice sign-btn${pick && s === t.answer ? ' is-right' : ''}${pick === s && s !== t.answer ? ' is-wrong' : ''}`} onClick={() => choose(s)} disabled={pick !== null} aria-label={s}>{s}</button>)}
        </div>
        {!run && <ResultBar state={pick === null ? 'idle' : pick === t.answer ? 'good' : 'bad'} text={pick === null ? '' : why} streak={streak} />}
        {!run && pick !== null && <button className="btn btn-primary" onClick={() => setSeed(newSeed())}>{tr.game.next}</button>}
      </div>
      <aside className="game-side">
        <h2><IconBolt /> {tr.m6.speed}</h2>
        <div className="row">
          <span className="counter-chip"><IconTimer />{tr.game.seconds(Math.ceil(left / 1000))}</span>
          <span className="counter-chip"><IconCheck />{score}</span>
        </div>
        <p className="muted">{record !== undefined ? tr.game.record(record) : tr.game.noRecord}</p>
        {result && <ResultBar state="info" text={`${tr.game.speedOver(result.score)}${result.record ? ` ${tr.game.newRecord}` : ''}`} />}
        {!run && <button className="btn btn-pink" onClick={start}><IconBolt />{tr.game.start}</button>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hangi birim?                                                        */
/* ------------------------------------------------------------------ */
function WhichUnit() {
  const [seed, setSeed] = useState(newSeed);
  const t = useMemo(() => realObjectTask(createRng(seed)), [seed]);
  const [pick, setPick] = useState<number | null>(null);
  const { streak, good, bad } = useStreak();
  useEffect(() => setPick(null), [t]);
  const choose = (i: number) => {
    if (pick !== null) return;
    setPick(i);
    if (i === t.answer) { good(10); m6Milestone('which'); } else bad();
  };
  return (
    <div className="two-col">
      <div className="panel">
        <h2 className="game-ask">{tr.m6.whichAsk(t.obj.name)}</h2>
        <div className="choice-grid">
          {t.options.map((q, i) => (
            <button key={i} className={`choice${pick !== null && i === t.answer ? ' is-right' : ''}${pick === i && i !== t.answer ? ' is-wrong' : ''}`} onClick={() => choose(i)} disabled={pick !== null}>≈ {formatVol(q.value, q.unit)}</button>
          ))}
        </div>
        <ResultBar state={pick === null ? 'idle' : pick === t.answer ? 'good' : 'bad'} text={pick === null ? '' : tr.m6.whichWhy(t.obj.name, formatVol(t.obj.value, t.obj.unit))} streak={streak} />
        {pick !== null && <button className="btn btn-primary" onClick={() => setSeed(newSeed())}>{tr.game.next}</button>}
        <p className="muted">{tr.m6.whichNote}</p>
      </div>
      <aside className="game-side">
        <ConvertQuiz level="hard" />
      </aside>
    </div>
  );
}

export function UnitsLab() {
  const [params, setParams] = useSearchParams();
  const all = ['ladder', 'liter', 'water', 'table', 'compare', 'which'] as const;
  type Tab = (typeof all)[number];
  const tab = (all.includes(params.get('oyun') as Tab) ? params.get('oyun') : 'ladder') as Tab;
  const tabs = [
    { id: 'ladder' as const, label: tr.m6.tabs.ladder, icon: <IconSearch /> },
    { id: 'liter' as const, label: tr.m6.tabs.liter, icon: <IconWater /> },
    { id: 'water' as const, label: tr.m6.tabs.water, icon: <IconFaucet /> },
    { id: 'table' as const, label: tr.m6.tabs.table, icon: <IconGrid /> },
    { id: 'compare' as const, label: tr.m6.tabs.compare, icon: <IconBolt /> },
    { id: 'which' as const, label: tr.m6.tabs.which, icon: <IconTarget /> },
  ];
  return (
    <ModuleShell title={tr.modules.m6.title} color={6} tag={tr.modules.m6.tag} tabs={tabs} tab={tab} onTab={(t) => setParams({ oyun: t }, { replace: true })}>
      {tab === 'ladder' && <Ladder />}
      {tab === 'liter' && <Liter />}
      {tab === 'water' && <WaterLab />}
      {tab === 'table' && <PlaceTable />}
      {tab === 'compare' && <CompareGame />}
      {tab === 'which' && <WhichUnit />}
    </ModuleShell>
  );
}
