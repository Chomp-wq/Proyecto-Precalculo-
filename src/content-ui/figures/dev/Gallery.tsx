import { useEffect, useState } from 'react';
import { ExploreView, FigureView, PlotInput } from '../index';
import { ENTRIES, type Entry } from './specs';
import s from './gallery.module.css';

type Theme = 'auto' | 'light' | 'dark';

function PlotCard({ e }: { e: Entry }) {
  const [v, setV] = useState<[number, number][]>(e.plotInitial ?? []);
  return (
    <>
      <PlotInput spec={e.plot!} value={v} onChange={setV} disabled={e.plotDisabled} />
      <div className={s.out} data-testid={`out-${e.id}`}>
        {JSON.stringify(v)}
      </div>
    </>
  );
}

export function Gallery() {
  const [theme, setTheme] = useState<Theme>(() => {
    const t = new URLSearchParams(location.search).get('theme');
    return t === 'dark' || t === 'light' ? t : 'auto';
  });
  useEffect(() => {
    const el = document.documentElement;
    if (theme === 'auto') el.removeAttribute('data-theme');
    else el.setAttribute('data-theme', theme);
  }, [theme]);
  const only = new URLSearchParams(location.search).get('only');
  const entries = only ? ENTRIES.filter((e) => only.split(',').includes(e.id)) : ENTRIES;
  return (
    <div className={s.page}>
      <div className={s.bar}>
        <h1>Figuras ({ENTRIES.length})</h1>
        {(['auto', 'light', 'dark'] as Theme[]).map((t) => (
          <button key={t} type="button" className={s.theme} aria-pressed={theme === t} onClick={() => setTheme(t)}>
            {t === 'auto' ? 'Auto' : t === 'light' ? 'Claro' : 'Oscuro'}
          </button>
        ))}
      </div>
      {entries.map((e) => (
        <section key={e.id} className={s.card} id={`fig-${e.id}`} data-testid={`fig-${e.id}`}>
          <h2>{e.title}</h2>
          {e.figure && <FigureView figure={e.figure} />}
          {e.explore && <ExploreView spec={e.explore} />}
          {e.plot && <PlotCard e={e} />}
        </section>
      ))}
    </div>
  );
}
