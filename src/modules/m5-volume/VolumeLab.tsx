/**
 * M5 — Birim Küp ve Hacim: sayma stratejileri, gizli küpler (kat kat ayır), keşif tablosu ve kural,
 * eksik küp bulmacası, ters soru.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Blocks, BoxFrame, VolumeCanvas, type Block } from '../../components/three/Blocks';
import { ModuleShell, ResultBar } from '../../components/game/ModuleShell';
import { NumberField } from '../../components/game/NumberField';
import { makeMilestones, praise, rewardCorrect, rewardWrong } from '../../components/game/play';
import { IconCube, IconLayers, IconPlay, IconSearch, IconTarget, IconBox } from '../../components/ui/Icons';
import { createRng, type Rng } from '../../core/rng';
import { formatNumber } from '../../core/units';
import { useGame } from '../../game/store';
import { PALETTE } from '../../theme/palette';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';

export const m5Milestone = makeMilestones('m5', { count: 15, strategies: 20, table: 15, rule: 30, missing: 20, inverse: 20 });
type Strategy = 'one' | 'row' | 'layer' | 'base';
const LAYER_COLORS = [PALETTE[1], PALETTE[0], PALETTE[2], PALETTE[3], PALETTE[4], PALETTE[6]];
const UNCOUNTED = '#9aa6cc';
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** a×b×c prizmanın küpleri, kat (y) → sıra (z) → x sırasıyla. */
export function prismCells(a: number, b: number, c: number) {
  const out: { x: number; y: number; z: number }[] = [];
  for (let y = 0; y < c; y++) for (let z = 0; z < b; z++) for (let x = 0; x < a; x++) out.push({ x, y, z });
  return out;
}

function Slider({ label, value, onChange, min = 1, max = 10 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{value}</output>
    </label>
  );
}

interface Row { a: number; b: number; c: number; base: number; count: number }

function CountLab() {
  const [dims, setDims] = useState({ a: 4, b: 3, c: 2 });
  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [counted, setCounted] = useState(-1); // −1: sayım yok (hepsi renkli)
  const [explode, setExplode] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [used, setUsed] = useState<Strategy[]>([]);
  const [rule, setRule] = useState<{ pick: number; ok: boolean } | null>(null);
  const timer = useRef<number | null>(null);
  const { a, b, c } = dims;
  const V = a * b * c;
  // "Tabanı değiştir": prizma yatırılır → taban a × c, yükseklik b
  const D = strategy === 'base' ? { a, b: c, c: b } : dims;
  const cells = useMemo(() => prismCells(D.a, D.b, D.c), [D.a, D.b, D.c]);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  const setDim = (k: 'a' | 'b' | 'c', v: number) => { stop(); setDims((d) => ({ ...d, [k]: v })); setStrategy(null); setCounted(-1); };

  const run = (s: Strategy) => {
    stop();
    sfx.ui();
    setStrategy(s);
    setCounted(0);
    const DD = s === 'base' ? { a, b: c, c: b } : dims;
    const size = s === 'one' ? 1 : s === 'row' ? DD.a : DD.a * DD.b;
    const steps = Math.ceil(V / size);
    const ms = Math.max(s === 'one' ? 30 : 120, Math.min(700, 6000 / steps));
    let k = 0;
    timer.current = window.setInterval(() => {
      k = Math.min(V, k + size);
      setCounted(k);
      sfx.place(1 + Math.min(0.6, (k / V) * 0.6));
      if (k >= V) {
        stop();
        sfx.success();
        m5Milestone('count');
        const nu = used.includes(s) ? used : [...used, s];
        setUsed(nu);
        if (nu.length >= 4) m5Milestone('strategies');
        setRows((r) => {
          if (r.some((x) => x.a === a && x.b === b && x.c === c)) return r;
          const nr = [...r, { a, b, c, base: a * b, count: V }];
          if (nr.length >= 3) m5Milestone('table');
          return nr;
        });
      }
    }, ms);
  };

  const blocks: Block[] = cells.map((p, i) => ({
    key: `${D.a}-${D.b}-${D.c}-${p.x}-${p.y}-${p.z}`,
    ...p, w: 1, h: 1, d: 1,
    color: counted < 0 || i < counted ? (strategy === 'one' ? PALETTE[1] : strategy === 'row' ? LAYER_COLORS[(p.y * D.b + p.z) % LAYER_COLORS.length] : LAYER_COLORS[p.y % LAYER_COLORS.length]) : UNCOUNTED,
  }));

  const text = strategy && counted >= V
    ? strategy === 'one' ? tr.m5.stratText.one(V)
      : strategy === 'row' ? tr.m5.stratText.row(D.a, D.b * D.c, V)
        : strategy === 'layer' ? tr.m5.stratText.layer(D.a * D.b, D.c, V)
          : tr.m5.stratText.base(`${D.a} × ${D.b}`, D.c, V)
    : '';

  const ruleVals = (r: Row) => [r.a + r.b + r.c, r.a * r.b * r.c, 2 * (r.a * r.b + r.b * r.c + r.a * r.c), r.base * r.c];
  const chooseRule = (k: number) => {
    const ok = k === 1 || k === 3;
    setRule({ pick: k, ok });
    if (ok) {
      rewardCorrect(0, 30);
      useGame.getState().awardBadge('ruleFinder');
      m5Milestone('rule');
    } else rewardWrong(false);
  };
  const counter = rule && !rule.ok ? rows.find((r) => ruleVals(r)[rule.pick] !== r.count) : undefined;

  return (
    <div className="game">
      <div className="game-stage">
        <VolumeCanvas w={D.a} d={D.b} h={D.c + (explode ? D.c * 0.8 : 0)} label={tr.m5.tabs.count}>
          <Blocks blocks={blocks} explode={explode ? 0.8 : 0} />
        </VolumeCanvas>
        <div className="stage-overlay-top">
          <span className="counter-chip"><IconCube />{formatNumber(counted < 0 ? V : counted)}</span>
          <button className="btn btn-sm" onClick={() => setExplode((e) => !e)}><IconLayers />{explode ? tr.m5.collapse : tr.m5.explode}</button>
        </div>
      </div>
      <aside className="game-side">
        <div className="stack">
          <Slider label="a" value={a} onChange={(v) => setDim('a', v)} />
          <Slider label="b" value={b} onChange={(v) => setDim('b', v)} />
          <Slider label="c" value={c} onChange={(v) => setDim('c', v)} />
        </div>
        <div className="fill-grid">
          {(['one', 'row', 'layer', 'base'] as Strategy[]).map((s) => (
            <button key={s} className={`btn btn-sm${strategy === s ? ' btn-primary' : ''}`} onClick={() => run(s)}><IconPlay />{tr.m5.strategies[s]}</button>
          ))}
        </div>
        {text && <p className="formula">{text}</p>}
        <p className="muted">{tr.m5.hidden}</p>
        <div className="stack">
          <h3>{tr.m5.table}</h3>
          {rows.length === 0 ? <p className="muted">{tr.m5.tableEmpty}</p> : (
            <table className="data-table">
              <thead><tr><th>{tr.m5.cols.a}</th><th>{tr.m5.cols.b}</th><th>{tr.m5.cols.c}</th><th>{tr.m5.cols.base}</th><th>{tr.m5.cols.count}</th></tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}><td>{r.a}</td><td>{r.b}</td><td>{r.c}</td><td>{r.base}</td><td>{r.count}</td></tr>)}</tbody>
            </table>
          )}
        </div>
        {rows.length >= 3 ? (
          <div className="stack">
            <h3>{tr.m5.ruleAsk}</h3>
            <div className="choice-grid">
              {tr.m5.rules.map((r, k) => (
                <button key={k} className={`choice choice-text${rule?.pick === k ? (rule.ok ? ' is-right' : ' is-wrong') : ''}`} onClick={() => chooseRule(k)}>{r}</button>
              ))}
            </div>
            {rule && <ResultBar state={rule.ok ? 'good' : 'bad'} text={rule.ok ? tr.m5.ruleOk : counter ? tr.m5.ruleBad(tr.m5.rules[rule.pick], counter.a, counter.b, counter.c, counter.count, ruleVals(counter)[rule.pick]) : ''} />}
          </div>
        ) : rows.length > 0 && <p className="muted">{tr.m5.ruleNeed(3 - rows.length)}</p>}
      </aside>
    </div>
  );
}

function useStreak() {
  const [streak, setStreak] = useState(0);
  return {
    streak,
    good: (xp: number) => { rewardCorrect(streak, xp); setStreak((s) => s + 1); },
    bad: () => { rewardWrong(streak >= 3); setStreak(0); },
  };
}

export function missingTask(rng: Rng) {
  const box = { a: rng.int(2, 5), b: rng.int(2, 4), c: rng.int(2, 4) };
  const V = box.a * box.b * box.c;
  const have = rng.int(Math.ceil(V / 4), V - 1);
  return { box, V, have, need: V - have };
}

function Missing() {
  const [seed, setSeed] = useState(newSeed);
  const t = useMemo(() => missingTask(createRng(seed)), [seed]);
  const [res, setRes] = useState<'good' | 'bad' | null>(null);
  const { streak, good, bad } = useStreak();
  useEffect(() => setRes(null), [t]);
  const cells = prismCells(t.box.a, t.box.b, t.box.c);
  const shown = res === 'good' ? cells.length : t.have;
  const blocks: Block[] = cells.slice(0, shown).map((p, i) => ({ key: `${seed}-${i}`, ...p, w: 1, h: 1, d: 1, color: i < t.have ? PALETTE[1] : PALETTE[3] }));
  const submit = (v: number) => {
    if (res === 'good') return;
    if (v === t.need) { good(15); setRes('good'); m5Milestone('missing'); } else { bad(); setRes('bad'); }
  };
  return (
    <div className="game">
      <div className="game-stage">
        <VolumeCanvas w={t.box.a} d={t.box.b} h={t.box.c} label={tr.m5.missingAsk}>
          <BoxFrame w={t.box.a} h={t.box.c} d={t.box.b} />
          <Blocks blocks={blocks} />
        </VolumeCanvas>
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{tr.m5.missingAsk}</h2>
        <p className="formula">{t.box.a} × {t.box.b} × {t.box.c}</p>
        <NumberField key={seed} onSubmit={submit} label={tr.m5.missingAsk} disabled={res === 'good'} />
        <ResultBar state={res ?? 'idle'} text={res === 'good' ? `${praise()} ${tr.m5.missingWhy(t.V, t.have, t.need)}` : res === 'bad' ? tr.feedback.almost[1] : ''} streak={streak} />
        {res && <div className="game-actions"><button className={`btn ${res === 'good' ? 'btn-primary' : ''}`} onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

export function inverseTask(rng: Rng) {
  const a = rng.int(2, 6), b = rng.int(2, 5), h = rng.int(2, 6);
  return { a, b, h, base: a * b, V: a * b * h };
}

function Inverse() {
  const [seed, setSeed] = useState(newSeed);
  const t = useMemo(() => inverseTask(createRng(seed)), [seed]);
  const [res, setRes] = useState<'good' | 'bad' | null>(null);
  const [layers, setLayers] = useState(1);
  const { streak, good, bad } = useStreak();
  useEffect(() => { setRes(null); setLayers(1); }, [t]);
  useEffect(() => {
    if (res !== 'good' || layers >= t.h) return;
    const id = setTimeout(() => { setLayers((l) => l + 1); sfx.place(1 + layers * 0.08); }, 380);
    return () => clearTimeout(id);
  }, [res, layers, t.h]);
  const blocks: Block[] = prismCells(t.a, t.b, layers).map((p, i) => ({ key: `${seed}-${i}`, ...p, w: 1, h: 1, d: 1, color: LAYER_COLORS[p.y % LAYER_COLORS.length] }));
  const submit = (v: number) => {
    if (res === 'good') return;
    if (v === t.h) { good(15); setRes('good'); m5Milestone('inverse'); } else { bad(); setRes('bad'); }
  };
  const ask = tr.m5.inverseAsk(formatNumber(t.V), formatNumber(t.base));
  return (
    <div className="game">
      <div className="game-stage">
        <VolumeCanvas w={t.a} d={t.b} h={t.h} label={ask}>
          {res === 'good' && <BoxFrame w={t.a} h={t.h} d={t.b} />}
          <Blocks blocks={blocks} />
        </VolumeCanvas>
      </div>
      <aside className="game-side">
        <h2 className="game-ask">{ask}</h2>
        <NumberField key={seed} onSubmit={submit} unit={tr.m5.unitBr} label={ask} disabled={res === 'good'} />
        <ResultBar state={res ?? 'idle'} text={res === 'good' ? `${praise()} ${tr.m5.inverseWhy(formatNumber(t.V), formatNumber(t.base), formatNumber(t.h))}` : res === 'bad' ? tr.feedback.almost[1] : ''} streak={streak} />
        {res && <div className="game-actions"><button className={`btn ${res === 'good' ? 'btn-primary' : ''}`} onClick={() => { sfx.ui(); setSeed(newSeed()); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

export function VolumeLab() {
  const [params, setParams] = useSearchParams();
  const all = ['count', 'missing', 'inverse'] as const;
  type Tab = (typeof all)[number];
  const tab = (all.includes(params.get('oyun') as Tab) ? params.get('oyun') : 'count') as Tab;
  const tabs = [
    { id: 'count' as const, label: tr.m5.tabs.count, icon: <IconSearch /> },
    { id: 'missing' as const, label: tr.m5.tabs.missing, icon: <IconBox /> },
    { id: 'inverse' as const, label: tr.m5.tabs.inverse, icon: <IconTarget /> },
  ];
  return (
    <ModuleShell title={tr.modules.m5.title} color={5} tag={tr.modules.m5.tag} tabs={tabs} tab={tab} onTab={(t) => setParams({ oyun: t }, { replace: true })}>
      {tab === 'count' && <CountLab />}
      {tab === 'missing' && <Missing />}
      {tab === 'inverse' && <Inverse />}
    </ModuleShell>
  );
}
