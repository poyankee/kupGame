import { useEffect, useState } from 'react';

export function useMedia(query: string): boolean {
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    on();
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

/** Dikey ekran (telefon): sahne üstte, paneller altta sekmeli. */
export const useIsPortrait = () => useMedia('(max-aspect-ratio: 1/1), (max-width: 719px)');
