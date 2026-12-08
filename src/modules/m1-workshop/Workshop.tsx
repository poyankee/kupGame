import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useWorkshop, type Tool, type CameraTarget } from './store';
import { WorkshopScene } from './WorkshopScene';
import { ViewsPanel } from './ViewsPanel';
import { Dialogs, type DialogKind } from './Dialogs';
import { useGame } from '../../game/store';
import { useUi } from '../../app/uiStore';
import { tr } from '../../data/tr';
import { PALETTE } from '../../theme/palette';
import { sfx } from '../../game/sound';
import { decodeStructure } from '../../core/share';
import { columnTop, GRID_MAX, GRID_MIN } from '../../core/voxel';
import { hasWebGL } from '../../app/webgl';
import { Tips } from '../../components/ui/Tips';
import { Switch } from '../../components/ui/Switch';
import { toast } from '../../components/ui/toast';
import { WebGLMissing } from '../../app/WebGLMissing';
import { milestone } from './rewards';
import { useIsPortrait } from '../../app/useMedia';
import {
  IconBrush, IconCamera, IconFolder, IconSliders, IconMinus, IconOrbit, IconPlus, IconRedo, IconRotL, IconRotR,
  IconSave, IconShare, IconUndo, IconCube, IconEye, IconEyeOff, IconGravity, IconTrash,
} from '../../components/ui/Icons';

const TOOLS: { id: Tool; icon: typeof IconPlus; key: string }[] = [
  { id: 'add', icon: IconPlus, key: '1' },
  { id: 'remove', icon: IconMinus, key: '2' },
  { id: 'paint', icon: IconBrush, key: '3' },
  { id: 'orbit', icon: IconOrbit, key: '4' },
];

const CAMS: CameraTarget[] = ['front', 'back', 'right', 'left', 'top', 'bottom', 'iso'];

function ToolButtons({ vertical = false }: { vertical?: boolean }) {
  const tool = useWorkshop((s) => s.tool);
  const setTool = useWorkshop((s) => s.setTool);
  return (
    <div className={`seg ${vertical ? 'seg-vertical' : ''}`} role="radiogroup" aria-label="Araçlar">
      {TOOLS.map(({ id, icon: I, key }) => (
        <button key={id} role="radio" aria-checked={tool === id}
          className={`btn seg-btn ${tool === id ? 'btn-primary is-on' : ''}`}
          onClick={() => { sfx.ui(); setTool(id); }}
          title={`${tr.workshop.tools[id]} (${key})`}>
          <I /><span className="seg-label">{tr.workshop.tools[id]}</span>
        </button>
      ))}
    </div>
  );
}

function Palette({ showNames = false }: { showNames?: boolean }) {
  const color = useWorkshop((s) => s.color);
  const setColor = useWorkshop((s) => s.setColor);
  const setTool = useWorkshop((s) => s.setTool);
  const tool = useWorkshop((s) => s.tool);
  return (
    <div className="palette" role="radiogroup" aria-label={tr.workshop.color}>
      {PALETTE.map((c, i) => (
        <button key={i} role="radio" aria-checked={color === i} className={`swatch-wrap ${color === i ? 'on' : ''}`}
          title={tr.colors[i]} aria-label={tr.colors[i]}
          onClick={() => { sfx.ui(); setColor(i); if (tool === 'remove' || tool === 'orbit') setTool('add'); }}>
          <span className="swatch" style={{ ['--sw' as string]: c }} />
          {showNames && <span className="swatch-name">{tr.colors[i]}</span>}
        </button>
      ))}
    </div>
  );
}

function CameraBar() {
  const flyTo = useWorkshop((s) => s.flyTo);
  const active = useWorkshop((s) => s.activeView);
  return (
    <div className="cambar" role="group" aria-label={tr.workshop.camera}>
      {CAMS.map((c) => (
        <button key={c} className={`btn btn-sm cam-${c} ${active === c ? 'btn-primary' : ''}`}
          onClick={() => { sfx.whoosh(); flyTo(c); if (c !== 'iso') milestone('m1.view'); }}>
          {c === 'iso' ? <><IconCube />{tr.views.iso}</> : tr.views[c]}
        </button>
      ))}
    </div>
  );
}

function Settings() {
  const s = useWorkshop();
  return (
    <div className="settings">
      <Switch label={tr.workshop.hideViews} checked={s.hideViews} onChange={(v) => s.set({ hideViews: v })} />
      <Switch label={tr.workshop.coloredViews} checked={s.colored} onChange={(v) => s.set({ colored: v })} />
      <Switch label={tr.workshop.countedTop} checked={s.countedTop} onChange={(v) => s.set({ countedTop: v })} />
      <Switch label={tr.workshop.showBack} checked={s.showBack} onChange={(v) => s.set({ showBack: v })} />
      <Switch label={tr.workshop.showBottom} checked={s.showBottom} onChange={(v) => s.set({ showBottom: v })} />
      <label className="grid-size">
        <span>{tr.workshop.gridSize}</span>
        <input type="range" min={GRID_MIN} max={GRID_MAX} value={s.structure.w}
          onChange={(e) => s.setGridSize(Number(e.target.value))} aria-valuetext={`${s.structure.w} × ${s.structure.d}`} />
        <b>{s.structure.w}×{s.structure.d}</b>
      </label>
    </div>
  );
}

function useKeyboard(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (document.querySelector('.modal-backdrop')) return;
      const st = useWorkshop.getState();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); st.undo(); return; }
      if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); st.redo(); return; }
      if (mod) return;
      const t = TOOLS.find((x) => x.key === e.key);
      if (t) { st.setTool(t.id); return; }
      const { w, d } = st.structure;
      const cur = st.cursor ?? { x: Math.floor(w / 2), z: Math.floor(d / 2) };
      const move = (dx: number, dz: number) => {
        e.preventDefault();
        st.set({ cursor: { x: Math.max(0, Math.min(w - 1, cur.x + dx)), z: Math.max(0, Math.min(d - 1, cur.z + dz)) } });
      };
      switch (e.key) {
        case 'ArrowLeft': return move(-1, 0);
        case 'ArrowRight': return move(1, 0);
        case 'ArrowUp': return move(0, -1);
        case 'ArrowDown': return move(0, 1);
        case ' ':
        case 'Enter': {
          if (e.key === ' ' && (el?.tagName === 'BUTTON')) return;
          e.preventDefault();
          if (!st.cursor) { st.set({ cursor: cur }); return; }
          const y = columnTop(st.structure, cur.x, cur.z);
          if (st.add({ x: cur.x, y, z: cur.z })) sfx.place(1 + y * 0.06);
          else { sfx.error(); toast(tr.workshop.full, 'bad'); }
          return;
        }
        case 'Delete':
        case 'Backspace': {
          e.preventDefault();
          const y = columnTop(st.structure, cur.x, cur.z) - 1;
          if (y >= 0 && st.remove({ x: cur.x, y, z: cur.z })) sfx.remove();
          return;
        }
        case 'Escape':
          st.set({ cursor: null });
          return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}

export function Workshop() {
  const [webgl] = useState(hasWebGL);
  const [params, setParams] = useSearchParams();
  const tipsSeen = useGame((s) => s.tipsSeen.includes('m1'));
  const [tipsOpen, setTipsOpen] = useState(!tipsSeen);
  const helpTick = useUi((s) => s.helpTick);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [tab, setTab] = useState<'views' | 'camera' | 'settings'>('views');
  const portrait = useIsPortrait();
  const { structure, past, future, undo, redo, rotate, hideViews, gravity } = useWorkshop();
  const set = useWorkshop((s) => s.set);

  useKeyboard(webgl);

  useEffect(() => {
    if (helpTick) setTipsOpen(true);
  }, [helpTick]);

  // Paylaşılan link: #/atolye?y=KOD
  useEffect(() => {
    const code = params.get('y');
    if (!code) return;
    const s = decodeStructure(code);
    if (s) {
      useWorkshop.getState().load(s, s.voxels.every((v) => v.y === 0 || s.voxels.some((u) => u.x === v.x && u.z === v.z && u.y === v.y - 1)));
      toast(tr.workshop.loadedShared, 'good');
    } else toast(tr.workshop.badShared, 'bad');
    params.delete('y');
    setParams(params, { replace: true });
  }, [params, setParams]);

  if (!webgl) return <WebGLMissing />;

  const count = structure.voxels.length;
  const rot = (d: 1 | -1) => { rotate(d); sfx.whoosh(); milestone('m1.rotate'); };
  const toggleGravity = () => { useWorkshop.getState().setGravity(!gravity); toast(!gravity ? tr.workshop.gravityOnHint : tr.workshop.gravityOffHint); };

  const stage = (
    <div className="ws-stage">
      <WorkshopScene />
      <div className="stage-top">
        <div className="counter" aria-live="polite">
          <IconCube /><b>{count}</b> <span>{tr.workshop.cubes}</span>
        </div>
        <button className={`gravity-chip ${gravity ? 'on' : ''}`} onClick={toggleGravity} aria-pressed={gravity} aria-label={tr.workshop.gravity}
          title={gravity ? tr.workshop.gravityOnHint : tr.workshop.gravityOffHint}>
          <IconGravity /><span>{tr.workshop.gravity}</span><i className="track" aria-hidden="true" />
        </button>
        {portrait && (
          <div className="stage-rot">
            <button className="btn btn-icon btn-pink" onClick={() => rot(-1)} title={tr.workshop.rotateLeft} aria-label={tr.workshop.rotateLeft}><IconRotL /></button>
            <button className="btn btn-icon btn-pink" onClick={() => rot(1)} title={tr.workshop.rotateRight} aria-label={tr.workshop.rotateRight}><IconRotR /></button>
          </div>
        )}
      </div>
      <div className="stage-bottom"><Palette showNames={!portrait} /></div>
      <Tips id="m1" steps={tr.workshop.tips} open={tipsOpen} onClose={() => setTipsOpen(false)} />
    </div>
  );

  if (portrait) {
    return (
      <div className="workshop is-portrait">
        <div className="ws-toolbar">
          <ToolButtons />
          <div className="tb-group">
            <button className="btn btn-icon" onClick={() => { undo(); sfx.ui(); }} disabled={!past.length} title={`${tr.workshop.undo} (Ctrl+Z)`} aria-label={tr.workshop.undo}><IconUndo /></button>
            <button className="btn btn-icon" onClick={() => { redo(); sfx.ui(); }} disabled={!future.length} title={`${tr.workshop.redo} (Ctrl+Y)`} aria-label={tr.workshop.redo}><IconRedo /></button>
            <button className="btn btn-icon" onClick={() => setDialog('menu')} title={tr.workshop.samples} aria-label={tr.workshop.samples}><IconFolder /></button>
          </div>
        </div>
        {stage}
        <aside className="ws-side">
          <div className="tabs" role="tablist">
            {(['views', 'camera', 'settings'] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>
                {t === 'views' ? tr.workshop.viewsPanel : t === 'camera' ? tr.workshop.camera : tr.workshop.settings}
              </button>
            ))}
            <button className="btn btn-icon btn-sm tab-eye" onClick={() => set({ hideViews: !hideViews })} aria-pressed={hideViews} title={tr.workshop.hideViews} aria-label={tr.workshop.hideViews}>
              {hideViews ? <IconEyeOff /> : <IconEye />}
            </button>
          </div>
          <div className="tab-body">
            {tab === 'views' && <ViewsPanel compact />}
            {tab === 'camera' && <CameraBar />}
            {tab === 'settings' && (
              <>
                <Settings />
                <div className="settings-files">
                  <button className="btn btn-sm" onClick={() => setDialog('save')}><IconSave />{tr.workshop.save}</button>
                  <button className="btn btn-sm" onClick={() => setDialog('share')}><IconShare />{tr.workshop.share}</button>
                  <button className="btn btn-sm" onClick={() => setDialog('photo')}><IconCamera />{tr.workshop.photo}</button>
                  <button className="btn btn-sm btn-danger" disabled={!count} onClick={() => setDialog('clear')}><IconTrash />{tr.workshop.clear}</button>
                </div>
              </>
            )}
          </div>
        </aside>
        <Dialogs kind={dialog} onClose={() => setDialog(null)} open={setDialog} />
      </div>
    );
  }

  const RailBtn = ({ icon: I, label, onClick, disabled, title, cls = '' }: { icon: typeof IconPlus; label: string; onClick: () => void; disabled?: boolean; title?: string; cls?: string }) => (
    <button className={`rail-btn ${cls}`} onClick={onClick} disabled={disabled} title={title ?? label} aria-label={label}><I /><span>{label}</span></button>
  );

  return (
    <div className="workshop is-landscape">
      <nav className="ws-rail" aria-label="Araçlar">
        <ToolButtons vertical />
        <div className="rail-group">
          <RailBtn icon={IconUndo} label={tr.workshop.undo} title={`${tr.workshop.undo} (Ctrl+Z)`} disabled={!past.length} onClick={() => { undo(); sfx.ui(); }} />
          <RailBtn icon={IconRedo} label={tr.workshop.redo} title={`${tr.workshop.redo} (Ctrl+Y)`} disabled={!future.length} onClick={() => { redo(); sfx.ui(); }} />
          <RailBtn icon={IconRotL} label={tr.workshop.rotateLeftShort} title={tr.workshop.rotateLeft} cls="rail-pink" onClick={() => rot(-1)} />
          <RailBtn icon={IconRotR} label={tr.workshop.rotateRightShort} title={tr.workshop.rotateRight} cls="rail-pink" onClick={() => rot(1)} />
        </div>
        <div className="rail-group">
          <RailBtn icon={IconFolder} label={tr.workshop.samples} onClick={() => setDialog('menu')} />
          <RailBtn icon={IconSave} label={tr.workshop.save} onClick={() => setDialog('save')} />
          <RailBtn icon={IconShare} label={tr.workshop.share} onClick={() => setDialog('share')} />
          <RailBtn icon={IconCamera} label={tr.workshop.photo} onClick={() => setDialog('photo')} />
        </div>
        <button className="btn btn-danger rail-clear" disabled={!count} onClick={() => setDialog('clear')}><IconTrash />{tr.workshop.clear}</button>
      </nav>

      {stage}

      <aside className="ws-side">
        <section className="side-card">
          <div className="side-head">
            <h2>{tr.workshop.viewsPanel}</h2>
            <button className={`btn btn-sm ${hideViews ? 'btn-primary' : ''}`} onClick={() => set({ hideViews: !hideViews })} aria-pressed={hideViews}
              title={tr.workshop.hideViews}>
              {hideViews ? <IconEyeOff /> : <IconEye />}<span className="side-head-label">{tr.workshop.hideViews}</span>
            </button>
          </div>
          <ViewsPanel />
        </section>
        <section className="side-card">
          <h2 className="side-title">{tr.workshop.camera}</h2>
          <CameraBar />
        </section>
        <details className="side-card side-settings">
          <summary><IconSliders />{tr.workshop.settings}</summary>
          <Settings />
          <p className="hint">{tr.workshop.keyboardHint}</p>
        </details>
      </aside>

      <Dialogs kind={dialog} onClose={() => setDialog(null)} open={setDialog} />
    </div>
  );
}
