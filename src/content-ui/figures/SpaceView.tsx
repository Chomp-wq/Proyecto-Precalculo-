import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SpaceSpec } from '@/core/types';
import { Tex } from '@/content-ui/richtext';
import { bind, scopeOf } from './exprCache';
import { drawSpace, type SpaceModel } from './spaceDraw';
import { DEFAULT_CAM, makeProjector, pickCam, PITCH_MAX, PITCH_MIN, type Cam } from './project3d';
import { placeSimple, type SimpleReq } from './labels';
import { colorVar } from './graphScene';
import { FigureError } from './SceneView';
import { useWidth } from './useWidth';
import s from './figures.module.css';

function buildModel(spec: SpaceSpec): SpaceModel {
  const rng = [spec.x, spec.y, spec.z];
  for (const r of rng) if (!r || !Number.isFinite(r[0]) || !Number.isFinite(r[1]) || !(r[1] > r[0])) throw new Error('Ventana 3D inválida');
  const scope = scopeOf(undefined);
  const surfaces = (spec.surfaces ?? []).map((sf) => ({ f: bind(sf.expr, ['x', 'y'], scope), color: sf.color }));
  const curves = (spec.curves ?? []).map((c) => {
    const fx = bind(c.x, ['t'], scope);
    const fy = bind(c.y, ['t'], scope);
    const fz = bind(c.z, ['t'], scope);
    const n = 240;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const t = c.t[0] + ((c.t[1] - c.t[0]) * i) / n;
      const p: [number, number, number] = [fx(t), fy(t), fz(t)];
      if (p.every(Number.isFinite)) pts.push(p);
    }
    return { pts, color: c.color };
  });
  const box = { x: spec.x, y: spec.y, z: spec.z };
  const cam = pickCam(box, {
    surfaces: surfaces.map((sf) => sf.f),
    lines: [...curves.map((c) => c.pts), ...(spec.vectors ?? []).map((v) => [v.from, v.to])],
  });
  return { box, surfaces, curves, cam };
}

/** Escena 3D sencilla en canvas: se gira arrastrando con el dedo o el ratón. */
const MODEL_CACHE = new Map<string, { model: SpaceModel } | { error: string }>();
function modelFor(spec: SpaceSpec): { model: SpaceModel } | { error: string } {
  let key: string | null = null;
  try {
    key = JSON.stringify(spec);
  } catch {
    key = null;
  }
  const hit = key !== null ? MODEL_CACHE.get(key) : undefined;
  if (hit) return hit;
  let out: { model: SpaceModel } | { error: string };
  try {
    out = { model: buildModel(spec) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn('[SpaceView] No se pudo dibujar la figura:', msg);
    out = { error: msg };
  }
  if (key !== null) {
    if (MODEL_CACHE.size >= 20) MODEL_CACHE.delete(MODEL_CACHE.keys().next().value as string);
    MODEL_CACHE.set(key, out);
  }
  return out;
}

export const SpaceView = memo(function SpaceView({ spec }: { spec: SpaceSpec }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const H = Math.round(Math.min(width * 0.92, 460));
  const [themeTick, setThemeTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  const built = useMemo(() => modelFor(spec), [spec]);
  const home = 'model' in built ? built.model.cam : DEFAULT_CAM;
  const [turned, setTurned] = useState<Cam | null>(null); // null = vista inicial
  const cam = turned ?? home;

  // Redibuja si cambia el tema (claro/oscuro)
  useEffect(() => {
    const bump = () => setThemeTick((n) => n + 1);
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(bump) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    mq?.addEventListener?.('change', bump);
    return () => {
      mo?.disconnect();
      mq?.removeEventListener?.('change', bump);
    };
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !('model' in built)) return;
    try {
      drawSpace(cv, width, H, spec, built.model, cam);
    } catch (e) {
      console.warn('[SpaceView] Error al dibujar:', e);
    }
  }, [built, spec, width, H, cam, themeTick]);

  const labels = useMemo(() => {
    if (!('model' in built)) return [];
    const proj = makeProjector(built.model.box, cam, width, H);
    const reqs: SimpleReq[] = [];
    (spec.points ?? []).forEach((p, i) => {
      if (!p.label) return;
      const q = proj(...p.at);
      reqs.push({ id: `p${i}`, latex: p.label, ax: q.sx, ay: q.sy, color: colorVar(p.color) });
    });
    (spec.vectors ?? []).forEach((v, i) => {
      if (!v.label) return;
      const a = proj(...v.from);
      const b = proj(...v.to);
      reqs.push({ id: `v${i}`, latex: v.label, ax: (a.sx + b.sx) / 2, ay: (a.sy + b.sy) / 2, color: colorVar(v.color) });
    });
    return placeSimple(reqs, width, H);
  }, [built, spec, cam, width, H]);

  const onDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* sin captura */
    }
  }, []);
  const onMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    setTurned((prev) => {
      const c = prev ?? home;
      return { yaw: c.yaw - dx * 0.011, pitch: Math.max(PITCH_MIN, Math.min(PITCH_MAX, c.pitch + dy * 0.009)) };
    });
  }, [home]);
  const onUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  }, []);

  if ('error' in built) {
    return (
      <div ref={ref} className={s.fig}>
        <FigureError message={built.error} />
      </div>
    );
  }
  return (
    <div ref={ref} className={s.fig}>
      <div className={s.spaceWrap} style={{ height: H }}>
        <canvas
          ref={canvasRef}
          className={s.canvas}
          style={{ width: '100%', height: H }}
          role="img"
          aria-label={spec.alt}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        {labels.map((l) => (
          <span key={l.id} className={s.lbl} style={{ left: `${(l.cx / width) * 100}%`, top: `${(l.cy / H) * 100}%`, color: l.color }}>
            <Tex latex={l.latex} />
          </span>
        ))}
      </div>
      <div className={s.spaceBar}>
        <span>Arrastra para girar</span>
        <button type="button" className={s.btn} onClick={() => setTurned(null)} disabled={turned === null}>
          Restablecer vista
        </button>
      </div>
    </div>
  );
});
