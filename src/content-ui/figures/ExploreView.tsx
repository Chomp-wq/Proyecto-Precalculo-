import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExploreSpec } from '@/core/types';
import { RichTextView, Tex } from '@/content-ui/richtext';
import { GraphView } from './GraphView';
import { bind } from './exprCache';
import { sliderCount, sliderIndex, sliderValue } from './sliderGrid';
import s from './figures.module.css';

type Values = Record<string, number>;

/** Decimales con los que se muestran sin redondeo los valores `min + k·step` (0.25 necesita 2, no 1); como mucho 4. */
export function decimalsOf(step: number, min = 0): number {
  if (!(step > 0)) return 2;
  const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-6;
  for (let d = 0; d <= 4; d++) if (whole(step * 10 ** d) && whole(min * 10 ** d)) return d;
  return 2; // pasos irracionales, como π/12
}

/** Exploración: deslizadores táctiles que controlan una gráfica y lecturas en vivo. */
export const ExploreView = memo(function ExploreView({ spec }: { spec: ExploreSpec }) {
  const initial = useMemo<Values>(() => Object.fromEntries(spec.params.map((p) => [p.name, p.value])), [spec]);
  const [values, setValues] = useState<Values>(initial);
  const [graphValues, setGraphValues] = useState<Values>(initial);
  const latest = useRef<Values>(initial);
  const raf = useRef(0);

  // Si cambia la exploración, vuelve a los valores iniciales.
  useEffect(() => {
    latest.current = initial;
    setValues(initial);
    setGraphValues(initial);
  }, [initial]);
  useEffect(
    () => () => {
      if (raf.current && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf.current);
    },
    [],
  );

  const flush = useCallback(() => {
    raf.current = 0;
    setGraphValues(latest.current);
  }, []);
  const schedule = useCallback(() => {
    if (raf.current) return;
    if (typeof requestAnimationFrame === 'function') raf.current = requestAnimationFrame(flush);
    else flush();
  }, [flush]);

  const set = (name: string, v: number) => {
    const next = { ...latest.current, [name]: v };
    latest.current = next;
    setValues(next);
    schedule();
  };
  const reset = () => {
    if (raf.current && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf.current);
    raf.current = 0;
    latest.current = initial;
    setValues(initial);
    setGraphValues(initial);
  };

  const readouts = useMemo(() => {
    const names = Object.keys(graphValues);
    return (spec.readouts ?? []).map((r) => {
      let val = NaN;
      try {
        val = bind(r.expr, [], { names, values: names.map((n) => graphValues[n]) })();
      } catch (e) {
        console.warn('[ExploreView] Lectura inválida:', r.expr, e);
      }
      const d = r.decimals ?? 2;
      const txt = Number.isFinite(val) ? (Math.abs(val) < 0.5 * Math.pow(10, -d) ? 0 : val).toFixed(d).replace('-', '−') : '—';
      return { label: r.label, txt };
    });
  }, [spec.readouts, graphValues]);

  const changed = spec.params.some((p) => values[p.name] !== p.value);

  return (
    <div className={s.explore}>
      {spec.prompt && <RichTextView text={spec.prompt} className={s.prompt} />}
      <GraphView spec={spec.graph} params={graphValues} />
      <div className={s.sliders}>
        {spec.params.map((p) => {
          const d = decimalsOf(p.step, p.min);
          const v = values[p.name] ?? p.value;
          const shown = v.toFixed(d).replace('-', '−');
          return (
            <label key={p.name} className={s.slider}>
              <span className={s.sliderHead}>
                <Tex latex={p.label ?? p.name} />
                <span className={s.sliderVal}>= {shown}</span>
              </span>
              <input
                className={s.range}
                type="range"
                min={0}
                max={sliderCount(p.min, p.max, p.step)}
                step={1}
                value={sliderIndex(p.min, p.max, p.step, v)}
                aria-label={p.name}
                aria-valuetext={shown}
                onChange={(e) => set(p.name, sliderValue(p.min, p.max, p.step, Number(e.currentTarget.value)))}
              />
            </label>
          );
        })}
      </div>
      {readouts.length > 0 && (
        <div className={s.readouts} aria-live="polite">
          {readouts.map((r, i) => (
            <div key={i} className={s.readout}>
              <RichTextView text={r.label} />
              <strong>{r.txt}</strong>
            </div>
          ))}
        </div>
      )}
      <button type="button" className={s.btn} onClick={reset} disabled={!changed}>
        Restablecer
      </button>
    </div>
  );
});
