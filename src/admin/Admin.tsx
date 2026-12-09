/**
 * #/yonetim — sunucudaki güncelleyicinin yönetim sayfası. Öğrenci arayüzünde bağlantısı yoktur.
 * Anahtar yalnızca bu sekmenin oturumunda (sessionStorage) tutulur, her istekte başlıkla gönderilir.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { tr } from '../data/tr';
import { IconCheck, IconClose, IconLock } from '../components/ui/Icons';

type Req = { name: string; ok: boolean; info: string };
type Status = {
  current: string | null;
  latest: string | null;
  checked_at: number | null;
  check_error: string | null;
  auto_install: boolean;
  skip_version: string | null;
  locked: boolean;
  backups: string[];
  log: string[];
  requirements: Req[];
  repo: string;
};
type Hello = { has_key: boolean; setup_open: boolean };

const KEY = 'kup.admin.key';
const A = tr.admin;

async function api<T>(action: string, body: Record<string, unknown> = {}, key?: string): Promise<T> {
  const r = await fetch('guncelle/admin.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Admin-Key': key } : {}) },
    body: JSON.stringify({ action, ...body }),
    cache: 'no-store',
  });
  let j: unknown = null;
  try { j = await r.json(); } catch { /* boş */ }
  if (!r.ok) {
    const e = new Error((j as { error?: string })?.error ?? `HTTP ${r.status}`) as Error & { status: number };
    e.status = r.status;
    throw e;
  }
  return j as T;
}

const fmtTime = (t: number | null) =>
  t ? new Date(t * 1000).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : A.never;

export function Admin() {
  const [hello, setHello] = useState<Hello | null>(null);
  const [noServer, setNoServer] = useState(false);
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [status, setStatus] = useState<Status | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Hello>('hello').then(setHello).catch(() => setNoServer(true));
  }, []);

  const run = useCallback(async (action: string, body: Record<string, unknown> = {}, k = key) => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      const s = await api<Status>(action, body, k);
      setStatus(s);
      if (action !== 'status') setMsg(A.done);
      return true;
    } catch (e) {
      const ex = e as Error & { status?: number };
      setErr(ex.message);
      if (ex.status === 401) { sessionStorage.removeItem(KEY); setStatus(null); }
      return false;
    } finally {
      setBusy(false);
    }
  }, [key]);

  // Yalnızca bu oturumda daha önce girilmiş anahtarla, sayfa açılınca bir kez otomatik giriş.
  const autoTried = useRef(false);
  useEffect(() => {
    if (autoTried.current || !hello?.has_key) return;
    autoTried.current = true;
    const saved = sessionStorage.getItem(KEY);
    if (saved) void run('status', {}, saved);
  }, [hello, run]);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    if (await run('status', {}, key)) sessionStorage.setItem(KEY, key);
  };
  const logout = () => { sessionStorage.removeItem(KEY); setKey(''); setStatus(null); setMsg(null); setErr(null); };

  return (
    <div className="admin">
      <div className="admin-inner">
        <header className="admin-head">
          <h1><IconLock /> {A.title}</h1>
          {status && <button className="btn btn-sm" onClick={logout}>{A.logout}</button>}
        </header>
        <p className="hint">{A.intro} {A.appVersion(__APP_VERSION__)}</p>

        {noServer && <div className="admin-card admin-error">{A.noServer}</div>}

        {hello && !hello.has_key && (hello.setup_open ? <Setup onDone={() => setHello({ has_key: true, setup_open: false })} /> : <div className="admin-card admin-error">{A.setupClosed}</div>)}

        {hello?.has_key && !status && (
          <form className="admin-card admin-login" onSubmit={login}>
            <label htmlFor="akey">{A.key}</label>
            <input id="akey" className="input" type="password" autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)} />
            <button className="btn btn-primary" disabled={!key || busy}>{A.login}</button>
          </form>
        )}

        {err && <div className="admin-card admin-error" role="alert">{err}</div>}
        {msg && !err && <div className="admin-card admin-ok" role="status">{msg}</div>}

        {status && (
          <>
            <section className="admin-card admin-grid">
              <div><span className="hint">{A.current}</span><b className="num">{status.current ? `v${status.current}` : '—'}</b></div>
              <div><span className="hint">{A.latest}</span><b className="num">{status.latest ? `v${status.latest}` : '—'}</b></div>
              <div><span className="hint">{A.checkedAt}</span><b>{fmtTime(status.checked_at)}</b></div>
              <div>
                <span className="hint">{A.auto}</span>
                <button className={`btn btn-sm ${status.auto_install ? 'btn-lime' : ''}`} disabled={busy} onClick={() => run('auto', { on: !status.auto_install })} aria-pressed={status.auto_install}>
                  {status.auto_install ? A.autoOn : A.autoOff}
                </button>
              </div>
            </section>
            <p className="admin-state">
              {status.latest && status.current && status.latest !== status.current
                ? A.newAvailable(status.latest)
                : A.upToDate}
              {status.skip_version && <span className="hint"> {A.skipped(status.skip_version)}</span>}
              {status.check_error && <span className="hint-warn"> {status.check_error}</span>}
            </p>
            <div className="admin-actions">
              <button className="btn" disabled={busy} onClick={() => run('check')}>{busy ? A.working : A.checkNow}</button>
              <button className="btn btn-primary" disabled={busy || !status.latest || status.latest === status.current} onClick={() => run('update')}>{A.update}</button>
              <button className="btn btn-pink" disabled={busy || status.backups.filter((b) => b !== status.current).length === 0}
                onClick={() => { if (confirm(A.rollbackConfirm)) void run('rollback'); }}>{A.rollback}</button>
            </div>

            <section className="admin-card">
              <h2>{A.requirements}</h2>
              <ul className="admin-reqs">
                {status.requirements.map((r) => (
                  <li key={r.name} className={r.ok ? 'ok' : 'bad'}>
                    {r.ok ? <IconCheck /> : <IconClose />}<span>{r.name}</span>{r.info && <span className="hint num">{r.info}</span>}
                  </li>
                ))}
              </ul>
            </section>
            <section className="admin-card">
              <h2>{A.backups}</h2>
              <p className="num">{status.backups.length ? status.backups.map((b) => `v${b}`).join(' · ') : A.noBackups}</p>
            </section>
            <section className="admin-card">
              <h2>{A.log}</h2>
              <pre className="admin-log">{status.log.length ? status.log.slice().reverse().join('\n') : '—'}</pre>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Setup({ onDone }: { onDone: () => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (a.length < 10) return setErr(A.setupShort);
    if (a !== b) return setErr(A.setupMismatch);
    setBusy(true);
    try {
      await api('setup', { key: a });
      alert(A.setupDone);
      onDone();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="admin-card admin-login" onSubmit={submit}>
      <h2>{A.setupTitle}</h2>
      <p className="hint">{A.setupText}</p>
      <label htmlFor="k1">{A.key}</label>
      <input id="k1" className="input" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} />
      <label htmlFor="k2">{A.setupRepeat}</label>
      <input id="k2" className="input" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} />
      {err && <p className="hint-warn" role="alert">{err}</p>}
      <button className="btn btn-primary" disabled={busy}>{A.setupSave}</button>
    </form>
  );
}
