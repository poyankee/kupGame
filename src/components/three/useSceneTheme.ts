/** 3B sahne renkleri CSS değişkenlerinden okunur (tema tek dosyadan yönetilir: theme/tokens.css). */
import { useEffect, useState } from 'react';
import { readCssVar } from './cubeMaterial';
import { useGame } from '../../game/store';

export interface SceneTheme {
  bg: string;
  ground: string;
  grid: string;
  gridStrong: string;
  front: string;
  edgeGlow: string;
  edgeGlowStrength: number;
  ambient: number;
  sun: number;
  night: boolean;
}

function read(): SceneTheme {
  return {
    bg: readCssVar('--scene-bg', '#14113a'),
    ground: readCssVar('--scene-ground', '#1d1852'),
    grid: readCssVar('--scene-grid', '#4c43b8'),
    gridStrong: readCssVar('--scene-grid-strong', '#7d73ff'),
    front: readCssVar('--scene-front', '#22e4ff'),
    edgeGlow: readCssVar('--scene-edge-glow', '#7ff3ff'),
    edgeGlowStrength: Number(readCssVar('--scene-edge-glow-strength', '0')),
    ambient: Number(readCssVar('--scene-ambient', '0.6')),
    sun: Number(readCssVar('--scene-sun', '1.6')),
    night: document.documentElement.dataset.theme !== 'day',
  };
}

export function useSceneTheme(): SceneTheme {
  const theme = useGame((s) => s.theme);
  const [t, setT] = useState(read);
  useEffect(() => {
    const on = () => setT(read());
    on();
    window.addEventListener('themechange', on);
    return () => window.removeEventListener('themechange', on);
  }, [theme]);
  return t;
}
