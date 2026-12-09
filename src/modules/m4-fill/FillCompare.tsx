/**
 * M4 — Doldur ve Karşılaştır: eş nesnelerle kutu doldurma, hacim karşılaştırma, ortak birim keşfi,
 * tam dolmayan kutu ve 24 Küp Görevi.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Blocks, BoxFrame, FloorLabel, VolumeCanvas, type Block } from '../../components/three/Blocks';
import { ModuleShell, ResultBar } from '../../components/game/ModuleShell';
import { makeMilestones, praise, rewardCorrect, rewardWrong } from '../../components/game/play';
import { IconBox, IconCheck, IconCube, IconLayers, IconMinus, IconPlus, IconTrash } from '../../components/ui/Icons';
import { createRng, type Rng } from '../../core/rng';
import { boxKey, boxesOfVolume, volume, type Dims } from '../../core/volume';
import { PALETTE } from '../../theme/palette';
import { sfx } from '../../game/sound';
import { tr } from '../../data/tr';
import { fillSlots, nextCount, type ItemType } from './fill';

export const m4Milestone = makeMilestones('m4', { fill: 15, compare: 20, discover: 25, nofit: 20, task24: 30 });
const LETTERS = ['A', 'B', 'C'];
const BOX_COLORS = [PALETTE[0], PALETTE[1], PALETTE[2]];
const GAP = 2.6;

type RoundKind = 'bigger' | 'discover' | 'nofit';
interface Round { kind: RoundKind; boxes: Dims[]; items: ItemType[]; locked: boolean }

function biggerRound(rng: Rng, n: number): Round {
  for (;;) {
    const boxes = Array.from({ length: n }, () => ({ a: rng.int(2, 5), b: rng.int(2, 4), c: rng.int(1, 4) }));
    const vols = boxes.map(volume);
    // en büyük tek olsun ya da hepsi eşit olsun; çok kolay farklardan kaçın
    const max = Math.max(...vols);
    const nMax = vols.filter((v) => v === max).length;
    if (nMax === 1 || nMax === n) return { kind: 'bigger', boxes, items: boxes.map(() => 'unit'), locked: false };
  }
}

export function makeRound(i: number, rng: Rng): Round {
  const k = i % 5;
  if (k === 1) {
    const box = rng.pick([{ a: 4, b: 4, c: 2 }, { a: 4, b: 2, c: 2 }, { a: 6, b: 4, c: 2 }, { a: 4, b: 4, c: 4 }]);
    return { kind: 'discover', boxes: [box, box], items: ['big', 'unit'], locked: true };
  }
  if (k === 3) return { kind: 'nofit', boxes: [{ a: 3, b: 3, c: 3 }], items: ['big'], locked: true };
  return biggerRound(rng, k === 4 ? 3 : 2);
}

function useStreak() {
  const [streak, setStreak] = useState(0);
  return {
    streak,
    good: (xp: number) => { rewardCorrect(streak, xp); setStreak((s) => s + 1); },
    bad: () => { rewardWrong(streak >= 3); setStreak(0); },
  };
}

function Compare() {
  const [roundNo, setRoundNo] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1e9));
  const round = useMemo(() => makeRound(roundNo, createRng(seed + roundNo)), [roundNo, seed]);
  const [items, setItems] = useState<ItemType[]>(round.items);
  const [filled, setFilled] = useState<number[]>(round.boxes.map(() => 0));
  const [sel, setSel] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const { streak, good, bad } = useStreak();

  useEffect(() => {
    setItems(round.items);
    setFilled(round.boxes.map(() => 0));
    setSel(0);
    setAnswer(null);
  }, [round]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const fills = useMemo(() => round.boxes.map((b, i) => fillSlots(b, items[i] ?? 'unit')), [round, items]);
  const offsets = useMemo(() => {
    let x = 0;
    return round.boxes.map((b) => { const o = x; x += b.a + GAP; return o; });
  }, [round]);
  const totalW = offsets[offsets.length - 1] + round.boxes[round.boxes.length - 1].a;
  const maxD = Math.max(...round.boxes.map((b) => b.b));
  const maxH = Math.max(...round.boxes.map((b) => b.c));

  const blocks: Block[] = useMemo(() => {
    const out: Block[] = [];
    fills.forEach((f, i) => f.slots.slice(0, filled[i] ?? 0).forEach((s, k) =>
      out.push({ key: `${roundNo}-${i}-${items[i]}-${k}`, x: offsets[i] + s.x, y: s.y, z: (maxD - round.boxes[i].b) / 2 + s.z, w: s.w, h: s.h, d: s.d, color: BOX_COLORS[i] })));
    return out;
  }, [fills, filled, offsets, maxD, round, roundNo, items]);

  const step = (mode: 'one' | 'row' | 'layer' | 'all') => {
    const f = fills[sel];
    const cur = filled[sel];
    if (cur >= f.slots.length) return;
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
    if (mode === 'all') {
      const total = f.slots.length;
      const per = Math.max(1, Math.ceil((total - cur) / 30));
      timer.current = window.setInterval(() => {
        setFilled((arr) => {
          const n = Math.min(total, arr[sel] + per);
          if (n >= total && timer.current) { clearInterval(timer.current); timer.current = null; }
          return arr.map((v, i) => (i === sel ? n : v));
        });
        sfx.place(1.2);
      }, 50);
      m4Milestone('fill');
      return;
    }
    const n = nextCount(cur, f.slots.length, f.perRow, f.perLayer, mode);
    setFilled((arr) => arr.map((v, i) => (i === sel ? n : v)));
    sfx.place(1 + (n / f.slots.length) * 0.4);
  };

  const allFull = fills.every((f, i) => filled[i] >= f.slots.length);
  const counts = fills.map((f) => f.slots.length);
  const sameItem = items.every((t) => t === items[0]);
  const fullyFit = fills.every((f) => f.full);
  // Doğru cevap: bigger → en çok nesne alan kutu (ya da eşit = n); discover → eşit; nofit → seçenek 0
  const correct = round.kind === 'bigger'
    ? (counts.every((c) => c === counts[0]) ? round.boxes.length : counts.indexOf(Math.max(...counts)))
    : round.kind === 'discover' ? 2 : 0;

  const choose = (k: number) => {
    if (answer !== null) return;
    setAnswer(k);
    if (k === correct) {
      good(round.kind === 'bigger' ? 15 : 20);
      m4Milestone(round.kind === 'bigger' ? 'compare' : round.kind);
    } else bad();
  };

  const verdict = round.kind === 'bigger'
    ? tr.m4.verdict(counts.map((c, i) => tr.m4.boxCount(LETTERS[i], c)).join(', '), correct === round.boxes.length ? tr.m4.verdictEqual : tr.m4.verdictBigger(LETTERS[correct]))
    : round.kind === 'discover' ? tr.m4.discoverWhy : tr.m4.nofitWhy;

  const options: string[] = round.kind === 'bigger'
    ? [...round.boxes.map((_, i) => tr.m4.bigger(LETTERS[i])), tr.m4.equal]
    : round.kind === 'discover' ? [tr.m4.bigger('A'), tr.m4.bigger('B'), tr.m4.equal] : [...tr.m4.nofitOptions];
  const canAnswer = allFull && (round.kind !== 'bigger' || (sameItem && fullyFit));

  return (
    <div className="game">
      <div className="game-stage">
        <VolumeCanvas w={totalW} d={maxD} h={maxH} label={tr.m4.tabs.compare}>
          {round.boxes.map((b, i) => (
            <group key={`${roundNo}-${i}`}>
              <BoxFrame x={offsets[i]} z={(maxD - b.b) / 2} w={b.a} h={b.c} d={b.b} highlight={i === sel} />
              <FloorLabel text={LETTERS[i]} x={offsets[i] + b.a / 2} z={(maxD + b.b) / 2 + 0.8} size={0.9} />
            </group>
          ))}
          <Blocks blocks={blocks} />
        </VolumeCanvas>
        <div className="stage-overlay-top">
          {round.boxes.map((_, i) => (
            <button key={i} className={`counter-chip box-chip${i === sel ? ' is-on' : ''}`} style={{ ['--bc' as string]: BOX_COLORS[i] }} onClick={() => { sfx.ui(); setSel(i); }}>
              <i />{tr.m4.boxCount(LETTERS[i], filled[i] ?? 0)}{allFull && !fills[i].full ? ` · ${tr.m4.notFull}` : ''}
            </button>
          ))}
        </div>
      </div>
      <aside className="game-side">
        <span className="chip">{tr.m4.rounds[round.kind]}</span>
        <h2 className="game-ask">{round.kind === 'bigger' ? tr.m4.askBigger : round.kind === 'discover' ? tr.m4.discoverAsk : tr.m4.nofitAsk}</h2>
        <div className="stack">
          <h3>{tr.m4.item}</h3>
          <div className="seg item-seg" role="radiogroup">
            {(['unit', 'brick', 'big'] as ItemType[]).map((t) => (
              <button key={t} role="radio" aria-checked={items[sel] === t} disabled={round.locked}
                className={`btn btn-sm seg-btn${items[sel] === t ? ' is-on' : ''}`}
                onClick={() => { setItems(round.boxes.map(() => t)); setFilled(round.boxes.map(() => 0)); setAnswer(null); }}>
                {tr.m4.items[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          <p className="muted">{tr.m4.selectBox}</p>
          <div className="fill-grid">
            <button className="btn btn-sm" onClick={() => step('one')}><IconPlus />{tr.m4.fill.one}</button>
            <button className="btn btn-sm" onClick={() => step('row')}><IconCube />{tr.m4.fill.row}</button>
            <button className="btn btn-sm" onClick={() => step('layer')}><IconLayers />{tr.m4.fill.layer}</button>
            <button className="btn btn-sm btn-lime" onClick={() => step('all')}><IconBox />{tr.m4.fill.all}</button>
            <button className="btn btn-sm btn-ghost" onClick={() => { setFilled((a) => a.map((v, i) => (i === sel ? 0 : v))); setAnswer(null); }}><IconTrash />{tr.m4.empty}</button>
          </div>
        </div>
        {!allFull && <p className="muted">{tr.m4.fillAllFirst}</p>}
        {allFull && round.kind === 'bigger' && !fullyFit && <p className="numfield-warn">{tr.m4.notFull}: {tr.m4.items.unit}?</p>}
        {canAnswer && (
          <div className={round.kind === 'nofit' ? 'stack' : 'choice-grid'}>
            {options.map((o, k) => (
              <button key={k} className={`choice choice-text${answer !== null && k === correct ? ' is-right' : ''}${answer === k && k !== correct ? ' is-wrong' : ''}`} onClick={() => choose(k)} disabled={answer !== null}>{o}</button>
            ))}
          </div>
        )}
        <ResultBar state={answer === null ? 'idle' : answer === correct ? 'good' : 'bad'} text={answer === null ? '' : `${answer === correct ? praise() : ''} ${verdict}`} streak={streak} />
        {answer !== null && <div className="game-actions"><button className="btn btn-primary" onClick={() => { sfx.ui(); setRoundNo((r) => r + 1); }}>{tr.game.next}</button></div>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 24 Küp Görevi                                                       */
/* ------------------------------------------------------------------ */
function Stepper({ label, value, onChange, max }: { label: string; value: number; onChange: (v: number) => void; max: number }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button className="btn btn-sm btn-icon" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`${label} −`}><IconMinus /></button>
      <b>{value}</b>
      <button className="btn btn-sm btn-icon" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`${label} +`}><IconPlus /></button>
    </div>
  );
}

function Task24() {
  const [N, setN] = useState(24);
  const [d, setD] = useState<Dims>({ a: 2, b: 3, c: 4 });
  const [built, setBuilt] = useState<Dims>({ a: 2, b: 3, c: 4 });
  const [found, setFound] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ t: 'good' | 'bad' | 'info'; s: string } | null>(null);
  const all = useMemo(() => boxesOfVolume(N), [N]);
  const p = d.a * d.b * d.c;

  useEffect(() => { setFound([]); setMsg(null); }, [N]);

  const build = () => {
    if (p !== N) { sfx.error(); setMsg({ t: 'bad', s: tr.m4.notN(N) }); return; }
    setBuilt(d);
    const k = boxKey(d);
    if (found.includes(k)) { sfx.ui(); setMsg({ t: 'info', s: tr.m4.already }); return; }
    const next = [...found, k];
    setFound(next);
    rewardCorrect(next.length, 5);
    if (next.length === all.length) {
      setMsg({ t: 'good', s: tr.m4.allFound(all.length) });
      m4Milestone('task24');
      sfx.levelUp();
    } else setMsg({ t: 'good', s: tr.m4.newFound });
  };

  const blocks: Block[] = useMemo(() => {
    const out: Block[] = [];
    for (let y = 0; y < built.c; y++) for (let z = 0; z < built.b; z++) for (let x = 0; x < built.a; x++)
      out.push({ key: `${built.a}-${built.b}-${built.c}-${x}-${y}-${z}`, x, y, z, w: 1, h: 1, d: 1, color: PALETTE[(x + y + z) % 2 ? 1 : 4] });
    return out;
  }, [built]);

  return (
    <div className="game">
      <div className="game-stage">
        <VolumeCanvas w={built.a} d={built.b} h={built.c} label={tr.m4.tabs.task24}>
          <Blocks blocks={blocks} />
        </VolumeCanvas>
      </div>
      <aside className="game-side">
        <div className="row">
          <span className="muted">{tr.m4.cubesTotal}</span>
          <div className="seg">{[12, 24, 36].map((n) => <button key={n} className={`btn btn-sm seg-btn${N === n ? ' is-on' : ''}`} onClick={() => setN(n)}>{n}</button>)}</div>
        </div>
        <h2 className="game-ask">{tr.m4.task24Ask(N)}</h2>
        <p className="muted">{tr.m4.task24Help}</p>
        <div className="stack">
          <Stepper label="a" value={d.a} onChange={(a) => setD({ ...d, a })} max={N} />
          <Stepper label="b" value={d.b} onChange={(b) => setD({ ...d, b })} max={N} />
          <Stepper label="c" value={d.c} onChange={(c) => setD({ ...d, c })} max={N} />
        </div>
        <p className={`formula${p === N ? '' : ' is-off'}`}>{tr.m4.product(d.a, d.b, d.c, p)}</p>
        <button className="btn btn-primary" onClick={build}><IconCheck />{tr.m4.build}</button>
        <ResultBar state={msg ? msg.t : 'idle'} text={msg?.s} />
        <div className="stack">
          <h3>{tr.m4.found} <span className="chip">{tr.m4.progress(found.length, all.length)}</span></h3>
          <div className="found-list">
            {all.map((b) => {
              const k = boxKey(b);
              const on = found.includes(k);
              return <span key={k} className={`found${on ? ' is-on' : ''}`}>{on ? k : '?'}</span>;
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}

export function FillCompare() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('oyun') === 'task24' ? 'task24' : 'compare';
  const tabs = [
    { id: 'compare' as const, label: tr.m4.tabs.compare, icon: <IconBox /> },
    { id: 'task24' as const, label: tr.m4.tabs.task24, icon: <IconCube /> },
  ];
  return (
    <ModuleShell title={tr.modules.m4.title} color={4} tag={tr.modules.m4.tag} tabs={tabs} tab={tab} onTab={(t) => setParams({ oyun: t }, { replace: true })}>
      {tab === 'compare' ? <Compare /> : <Task24 />}
    </ModuleShell>
  );
}
