import { useMemo, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { useWorkshop, type PhotoBg, type PhotoLight } from './store';
import { tr } from '../../data/tr';
import { SAMPLES, sampleForGrid } from '../../data/sample-structures';
import { encodeStructure } from '../../core/share';
import { deleteSaved, listSaved, loadSaved, saveStructure } from './saved';
import { toast } from '../../components/ui/toast';
import { sfx } from '../../game/sound';
import { captureRef } from './WorkshopScene';
import { milestone } from './rewards';
import { computeView } from '../../core/views';
import { ViewGridSvg } from '../../components/ui/ViewPanel';
import { IconSave, IconTrash } from '../../components/ui/Icons';

export type DialogKind = null | 'menu' | 'save' | 'share' | 'photo' | 'clear';

function shareUrl(code: string) {
  const base = window.location.href.split('#')[0];
  return `${base}#/atolye?y=${code}`;
}

function MenuDialog({ onClose, open }: { onClose: () => void; open: (k: DialogKind) => void }) {
  const [saved, setSaved] = useState(listSaved);
  const { structure, load } = useWorkshop();
  return (
    <Modal title={tr.workshop.samples} onClose={onClose}>
      <div className="sample-grid">
        {SAMPLES.map((s) => {
          const st = sampleForGrid(s, structure.w, structure.d);
          return (
            <button key={s.id} className="sample" onClick={() => { load(st, s.grounded); sfx.success(); onClose(); }}>
              <ViewGridSvg view={computeView(s.structure, 'front', Math.max(...s.structure.voxels.map((v) => v.y + 1)))} mode="colored" cell={10} />
              <span>{tr.samples[s.id]}</span>
            </button>
          );
        })}
      </div>
      <h3 className="dialog-sub">{tr.workshop.myStructures}</h3>
      {saved.length === 0 ? (
        <p className="hint">{tr.workshop.noSaved}</p>
      ) : (
        <ul className="saved-list">
          {saved.map((it) => (
            <li key={it.name}>
              <span className="saved-name">{it.name}</span>
              <span className="hint">{new Date(it.date).toLocaleDateString('tr-TR')}</span>
              <button className="btn btn-sm btn-primary" onClick={() => {
                const s = loadSaved(it);
                if (s) { load(s); onClose(); }
              }}>{tr.workshop.load}</button>
              <button className="btn btn-sm btn-icon" aria-label={`${tr.workshop.delete}: ${it.name}`} title={tr.workshop.delete}
                onClick={() => { deleteSaved(it.name); setSaved(listSaved()); }}><IconTrash /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="modal-actions">
        <button className="btn" onClick={() => open('save')}><IconSave />{tr.workshop.save}</button>
      </div>
    </Modal>
  );
}

function SaveDialog({ onClose }: { onClose: () => void }) {
  const structure = useWorkshop((s) => s.structure);
  const [name, setName] = useState('');
  const doSave = () => {
    const n = name.trim();
    if (!n) return;
    saveStructure(n, structure);
    sfx.success();
    toast(tr.workshop.saved, 'good');
    milestone('m1.keep');
    onClose();
  };
  return (
    <Modal title={tr.workshop.saveTitle} onClose={onClose}
      actions={<><button className="btn" onClick={onClose}>{tr.workshop.cancel}</button><button className="btn btn-primary" disabled={!name.trim()} onClick={doSave}>{tr.workshop.save}</button></>}>
      <div className="field">
        <label htmlFor="sname">{tr.workshop.saveName}</label>
        <input id="sname" className="input" value={name} maxLength={40} placeholder={tr.workshop.saveNamePlaceholder}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && doSave()} autoComplete="off" />
      </div>
    </Modal>
  );
}

function ShareDialog({ onClose }: { onClose: () => void }) {
  const structure = useWorkshop((s) => s.structure);
  const url = useMemo(() => shareUrl(encodeStructure(structure)), [structure]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.getElementById('share-url') as HTMLInputElement | null;
      ta?.select();
      document.execCommand?.('copy');
    }
    sfx.success();
    toast(tr.workshop.copied, 'good');
    milestone('m1.keep');
  };
  return (
    <Modal title={tr.workshop.shareTitle} onClose={onClose}
      actions={<button className="btn btn-primary" onClick={copy}>{tr.workshop.copy}</button>}>
      <p className="hint" style={{ marginBottom: 12 }}>{tr.workshop.shareText}</p>
      <input id="share-url" className="input" readOnly value={url} onFocus={(e) => e.target.select()} style={{ width: '100%' }} />
    </Modal>
  );
}

function PhotoDialog({ onClose }: { onClose: () => void }) {
  const photo = useWorkshop((s) => s.photo);
  const setPhoto = useWorkshop((s) => s.setPhoto);
  const close = () => { setPhoto({ open: false }); onClose(); };
  const bgs = Object.keys(tr.workshop.photoBgs) as PhotoBg[];
  const lights = Object.keys(tr.workshop.photoLights) as PhotoLight[];
  const save = () => {
    // bir kare bekle ki sahne yeni ayarlarla çizilsin
    requestAnimationFrame(() => {
      const url = captureRef.current?.();
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.download = `kup-atolyesi-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      sfx.success();
    });
  };
  return (
    <div className="photo-panel card" role="dialog" aria-label={tr.workshop.photoTitle}>
      <h2>{tr.workshop.photoTitle}</h2>
      <div className="field">
        <label>{tr.workshop.photoBg}</label>
        <div className="chips">
          {bgs.map((b) => (
            <button key={b} className={`btn btn-sm ${photo.bg === b ? 'btn-primary' : ''}`} onClick={() => setPhoto({ bg: b })}>{tr.workshop.photoBgs[b]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>{tr.workshop.photoLight}</label>
        <div className="chips">
          {lights.map((l) => (
            <button key={l} className={`btn btn-sm ${photo.light === l ? 'btn-primary' : ''}`} onClick={() => setPhoto({ light: l })}>{tr.workshop.photoLights[l]}</button>
          ))}
        </div>
      </div>
      <div className="modal-actions">
        <button className="btn" onClick={close}>{tr.workshop.close}</button>
        <button className="btn btn-lime" onClick={save}>{tr.workshop.photoSave}</button>
      </div>
    </div>
  );
}

function ClearDialog({ onClose }: { onClose: () => void }) {
  const clear = useWorkshop((s) => s.clear);
  return (
    <Modal title={tr.workshop.clearConfirmTitle} onClose={onClose}
      actions={<><button className="btn" onClick={onClose}>{tr.workshop.cancel}</button><button className="btn btn-danger" onClick={() => { clear(); sfx.remove(); onClose(); }}>{tr.workshop.clearYes}</button></>}>
      <p className="hint">{tr.workshop.clearConfirmText}</p>
    </Modal>
  );
}

export function Dialogs({ kind, onClose, open }: { kind: DialogKind; onClose: () => void; open: (k: DialogKind) => void }) {
  const setPhoto = useWorkshop((s) => s.setPhoto);
  switch (kind) {
    case 'menu': return <MenuDialog onClose={onClose} open={open} />;
    case 'save': return <SaveDialog onClose={onClose} />;
    case 'share': return <ShareDialog onClose={onClose} />;
    case 'photo':
      if (!useWorkshop.getState().photo.open) queueMicrotask(() => setPhoto({ open: true }));
      return <PhotoDialog onClose={onClose} />;
    case 'clear': return <ClearDialog onClose={onClose} />;
    default: return null;
  }
}
