/**
 * Yayındaki sitede: açılışta güncelleyiciyi arka planda dürter (guncelle/ping.php) ve
 * 30 dakikada bir version.json'a bakar. Daha yeni sürüm kurulduysa küçük bir bildirim gösterir.
 * Geliştirmede (vite dev) ya da dosyadan açılınca hiçbir şey yapmaz.
 */
import { useEffect, useState } from 'react';
import { tr } from '../data/tr';
import { IconClose } from '../components/ui/Icons';
import { compareVersions } from '../core/version';

const CHECK_EVERY = 30 * 60 * 1000;
const live = () => import.meta.env.PROD && /^https?:$/.test(location.protocol) && !['localhost', '127.0.0.1'].includes(location.hostname);

async function fetchVersion(): Promise<string | null> {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = (await r.json()) as { version?: string };
    return j.version ?? null;
  } catch {
    return null;
  }
}

export function UpdateNotice() {
  const [next, setNext] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!live()) return;
    // Güncelleyiciyi dürt; yanıtı beklenmez.
    fetch('guncelle/ping.php', { cache: 'no-store', keepalive: true }).catch(() => {});
    const check = async () => {
      const v = await fetchVersion();
      if (v && compareVersions(v, __APP_VERSION__) > 0) setNext(v);
    };
    const first = setTimeout(check, 20_000); // ping kurulum yaptıysa yakalasın
    const id = setInterval(check, CHECK_EVERY);
    const onVis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(first); clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  if (!next || hidden) return null;
  return (
    <div className="update-notice" role="status">
      <span className="update-dot" aria-hidden="true" />
      <span className="update-text"><b>{tr.update.ready}</b><span>{tr.update.text(next)}</span></span>
      <button className="btn btn-sm btn-primary" onClick={() => location.reload()}>{tr.update.reload}</button>
      <button className="btn btn-sm btn-icon btn-ghost" onClick={() => setHidden(true)} aria-label={tr.update.later} title={tr.update.later}><IconClose /></button>
    </div>
  );
}
