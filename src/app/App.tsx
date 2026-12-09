import { useEffect } from 'react';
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
import { Admin } from '../admin/Admin';
import { UpdateNotice } from './updates';
import { Detective } from '../modules/m2-detective/Detective';
import { NetLab } from '../modules/m3-nets/NetLab';
import { FillCompare } from '../modules/m4-fill/FillCompare';
import { VolumeLab } from '../modules/m5-volume/VolumeLab';
import { UnitsLab } from '../modules/m6-units/UnitsLab';
import { Quiz } from '../quiz/Quiz';
import { Daily } from '../daily/Daily';
import { Teacher } from '../teacher/Teacher';
import { Task } from '../teacher/Task';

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
        </main>
      </div>
      {profileOpen && <ProfileModal />}
      <Toasts />
      <Celebrations />
      <UpdateNotice />
    </HashRouter>
  );
}
