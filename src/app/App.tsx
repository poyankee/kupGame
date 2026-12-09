import { Suspense, lazy, useEffect, type ComponentType } from 'react';
import { HashRouter, Route, Routes, Link } from 'react-router-dom';
import { useGame } from '../game/store';
import { TopBar } from './TopBar';
import { Home } from './Home';
import { ProfileModal } from './ProfileModal';
import { Toasts } from '../components/ui/Toasts';
import { Celebrations } from '../components/ui/Celebrations';
import { Workshop } from '../modules/m1-workshop/Workshop';
import { useUi } from './uiStore';
import { tr } from '../data/tr';
import { UpdateNotice } from './updates';

/**
 * Modüller ayrı parçalar hâlinde, açılınca yüklenir. Yeni sürüm kurulduktan sonra eski parça
 * sunucuda kalmayabilir: yükleme başarısız olursa sayfa bir kez yenilenir.
 */
function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(() =>
    load().then(
      (m) => { sessionStorage.removeItem('kup.chunkReload'); return { default: m[name] }; },
      (e) => {
        if (!sessionStorage.getItem('kup.chunkReload')) {
          sessionStorage.setItem('kup.chunkReload', '1');
          location.reload();
          return new Promise<never>(() => {});
        }
        throw e;
      },
    ),
  );
}
const Detective = lazyPage(() => import('../modules/m2-detective/Detective'), 'Detective');
const NetLab = lazyPage(() => import('../modules/m3-nets/NetLab'), 'NetLab');
const FillCompare = lazyPage(() => import('../modules/m4-fill/FillCompare'), 'FillCompare');
const VolumeLab = lazyPage(() => import('../modules/m5-volume/VolumeLab'), 'VolumeLab');
const UnitsLab = lazyPage(() => import('../modules/m6-units/UnitsLab'), 'UnitsLab');
const Quiz = lazyPage(() => import('../quiz/Quiz'), 'Quiz');
const Daily = lazyPage(() => import('../daily/Daily'), 'Daily');
const Teacher = lazyPage(() => import('../teacher/Teacher'), 'Teacher');
const Task = lazyPage(() => import('../teacher/Task'), 'Task');
const Admin = lazyPage(() => import('../admin/Admin'), 'Admin');

/** Tema, sunum modu ve "animasyonları azalt" ayarını <html>'e yansıtır. */
function ThemeSync() {
  const theme = useGame((s) => s.theme);
  const presentation = useGame((s) => s.presentation);
  const reduceMotion = useGame((s) => s.reduceMotion);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = theme;
    el.dataset.presentation = String(presentation);
    el.dataset.reduceMotion = String(reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'night' ? '#120f2e' : '#eef2ff');
    window.dispatchEvent(new Event('themechange'));
  }, [theme, presentation, reduceMotion]);
  return null;
}

function NotFound() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
      <Link to="/" className="btn btn-primary">{tr.notFound}</Link>
    </div>
  );
}

export function App() {
  const profileOpen = useUi((s) => s.profileOpen);
  return (
    <HashRouter>
      <ThemeSync />
      <div className="app">
        <TopBar />
        <main className="app-main">
          <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/atolye" element={<Workshop />} />
            <Route path="/dedektif" element={<Detective />} />
            <Route path="/acinim" element={<NetLab />} />
            <Route path="/doldur" element={<FillCompare />} />
            <Route path="/hacim" element={<VolumeLab />} />
            <Route path="/birimler" element={<UnitsLab />} />
            <Route path="/test" element={<Quiz />} />
            <Route path="/gunun-yapisi" element={<Daily />} />
            <Route path="/ogretmen" element={<Teacher />} />
            <Route path="/gorev" element={<Task />} />
            <Route path="/yonetim" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </main>
      </div>
      {profileOpen && <ProfileModal />}
      <Toasts />
      <Celebrations />
      <UpdateNotice />
    </HashRouter>
  );
}
