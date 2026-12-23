import { FlaskConical, Maximize2, Minus, Plus, Trash2, Undo2 } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { MathField, MathInputProvider, MathKeyboardDock } from '@/content-ui/input';
import { useMathInputState } from '@/content-ui/input/context';
import { SpaceView } from '@/content-ui/figures';
import { sampleParametric } from '@/content-ui/figures/sampling';
import { sliderCount, sliderIndex, sliderValue } from '@/content-ui/figures/sliderGrid';
import { niceStep } from '@/content-ui/figures/ticks';
import { Tex } from '@/content-ui/richtext';
import type { SpaceSpec } from '@/core/types';
import { Button, Card, Screen, SegmentedControl, TopBar, cx } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
// El mismo acomodo que los ejercicios: en horizontal, el teclado a toda la altura, a la derecha.
import p from '../problem/problem.module.css';
import { studyBlock } from '../studyBlock';
import { StudyBlocked } from '../StudyBlocked';
import {
  EXAMPLES, FN_COLORS, INDEP, MAX_FNS, MAX_POINTS, NOTABLE_LABEL, PARAM_RANGE, SETTING_KEY, analyze, bindFn, clampView, defaultState,
  derivatives, defaultTools, exactArea, fitY, fmt, fmtPi, limitInfo, limitVerdict, newFn, parseLimitPoint, snapSlider, notablePoints, paramNames, parseNumber, resolveParams,
  riemannRects, riemannSum, sanitizeState, serializeState, unknownNames, valueTable, withParams,
  type Derivative, type LabMode, type LabState, type LabTools, type RiemannMethod, type View,
} from './labModel';
import { SavedGraphs } from './SavedGraphs';
import { PlotView, type Curve, type Overlay, type TapInfo } from './PlotView';
import s from './lab.module.css';

const MODES: { value: LabMode; label: string }[] = [
  { value: 'fx', label: 'y = f(x)' },
  { value: 'param', label: 'x(t), y(t)' },
  { value: 'polar', label: 'Polar' },
  { value: 'surface', label: '3D' },
];

const MODE_DEFAULT: Record<LabMode, () => LabState> = {
  fx: () => defaultState(),
  param: () => ({ ...defaultState(), mode: 'param', fns: [newFn(0, 'cos(t)', 'sin(2t)')], view: { xmin: -2, xmax: 2, ymin: -1.7, ymax: 1.7 } }),
  polar: () => ({ ...defaultState(), mode: 'polar', fns: [newFn(0, '1+cos(theta)')], view: { xmin: -3, xmax: 3, ymin: -2.5, ymax: 2.5 } }),
  surface: () => ({ ...defaultState(), mode: 'surface', fns: [newFn(0, 'x^2+y^2')], box: 3 }),
};

const FN_LABEL: Record<LabMode, string[]> = {
  fx: ['y ='],
  param: ['x(t) =', 'y(t) ='],
  polar: ['r(θ) ='],
  surface: ['z ='],
};

const TOOL_TABS = [
  { id: 'tan', label: 'Tangente' },
  { id: 'der', label: 'Derivada' },
  { id: 'area', label: 'Área' },
  { id: 'rie', label: 'Riemann' },
  { id: 'pts', label: 'Puntos' },
  { id: 'tab', label: 'Tabla' },
  { id: 'lim', label: 'Límite' },
] as const;
type ToolTab = (typeof TOOL_TABS)[number]['id'];

/** Ventana con la misma escala en x y en y para un área de W × H píxeles. */
function equalize(v: View, W: number, H: number): View {
  const cx = (v.xmin + v.xmax) / 2;
  const cy = (v.ymin + v.ymax) / 2;
  let w = v.xmax - v.xmin;
  let h = v.ymax - v.ymin;
  const ratio = W / H;
  if (w / h < ratio) w = h * ratio;
  else h = w / ratio;
  return { xmin: cx - w / 2, xmax: cx + w / 2, ymin: cy - h / 2, ymax: cy + h / 2 };
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={s.toggle} onClick={() => onChange(!on)}>
      <span className={s.track} aria-hidden="true">
        <span className={s.thumb} />
      </span>
      <span>{children}</span>
    </button>
  );
}

function Slider({
  label, value, min, max, step, onChange, shown,
}: { label: ReactNode; value: number; min: number; max: number; step: number; onChange: (v: number) => void; shown?: string; }) {
  const aria = typeof label === 'string' ? label : undefined;
  const text = shown ?? fmt(value, 2);
  return (
    <label className={s.slider}>
      <span className={s.sliderHead}>
        <span className={s.sliderName}>{label}</span>
        <output className={s.sliderVal}>{text}</output>
      </span>
      <input
        type="range"
        min={0}
        max={sliderCount(min, max, step)}
        step={1}
        value={sliderIndex(min, max, step, value)}
        aria-label={aria}
        aria-valuetext={text}
        onChange={(e) => onChange(sliderValue(min, max, step, Number(e.target.value)))}
      />
    </label>
  );
}

/* ====================================================================== */

export function LabScreen() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const block = studyBlock(snap, 'el Laboratorio');
  if (block) {
    return (
      <Screen top={<TopBar title="Laboratorio" onBack={() => navigate(-1)} />}>
        <StudyBlocked block={block} />
      </Screen>
    );
  }
  return (
    <MathInputProvider>
      <LabBody />
    </MathInputProvider>
  );
}

function LabBody() {
  const engine = useEngine();
  const navigate = useNavigate();

  const [state, setState] = useState<LabState>(() => sanitizeState(engine.getSetting(SETTING_KEY)) ?? defaultState());
  const stateRef = useRef(state);
  stateRef.current = state;
  const [tap, setTap] = useState<TapInfo | null>(null);
  const [tool, setTool] = useState<ToolTab>('tan');
  const [plotW, setPlotW] = useState(360);
  const [limitText, setLimitText] = useState('0');
  const [tabStart, setTabStart] = useState(-4);
  const [tabStep, setTabStep] = useState(1);
  const drafts = useRef<Partial<Record<LabMode, LabState>>>({});
  /** Lo que había antes de cargar o limpiar, para poder deshacer. */
  const [undo, setUndo] = useState<{ label: string; state: LabState; tool: ToolTab } | null>(null);

  /* ------------------------- guardado sin bloquear ------------------------- */
  useEffect(() => {
    const t = setTimeout(() => engine.setSetting(SETTING_KEY, serializeState(state)), 700);
    return () => clearTimeout(t);
  }, [engine, state]);
  useEffect(
    () => () => {
      engine.setSetting(SETTING_KEY, serializeState(stateRef.current));
    },
    [engine],
  );

  const patch = useCallback((p: Partial<LabState>) => setState((st) => ({ ...st, ...p })), []);
  const patchTools = useCallback((p: Partial<LabTools>) => setState((st) => ({ ...st, tools: { ...st.tools, ...p } })), []);
  const setView = useCallback((v: View) => setState((st) => ({ ...st, view: clampView(v) })), []);

  const { mode, fns, view, tools } = state;
  const names = useMemo(() => paramNames({ mode, fns }), [mode, fns]);
  const params = useMemo(() => resolveParams(names, state.params), [names, state.params]);
  const paramKey = JSON.stringify(params);
  const unknown = useMemo(() => unknownNames({ mode, fns }), [mode, fns]);

  const typing = !!useMathInputState().active;
  const stageRef = useRef<HTMLDivElement>(null);
  const { height: plotH, room, sideways } = usePlotSize(stageRef, typing);
  const view$ = useDeferredValue(view);

  /* ------------------------------ curvas ------------------------------ */
  const tRange = useMemo<[number, number]>(() => {
    const a = parseNumber(state.tMin);
    const b = parseNumber(state.tMax);
    return a !== null && b !== null && b > a ? [a, b] : [0, 2 * Math.PI];
  }, [state.tMin, state.tMax]);

  const curves = useMemo<Curve[]>(() => {
    const out: Curve[] = [];
    for (const f of fns) {
      if (!f.visible) continue;
      if (mode === 'fx') {
        const g = bindFn(f.expr, ['x'], params);
        if (g) out.push({ id: f.id, color: f.color, kind: 'fx', f: g });
      } else if (mode === 'param') {
        const gx = bindFn(f.expr, ['t'], params);
        const gy = bindFn(f.expr2, ['t'], params);
        if (gx && gy) out.push({ id: f.id, color: f.color, kind: 'param', fx: gx, fy: gy, t0: tRange[0], t1: tRange[1] });
      } else if (mode === 'polar') {
        const r = bindFn(f.expr, ['theta'], params);
        if (r) {
          out.push({
            id: f.id, color: f.color, kind: 'polar',
            fx: (t) => r(t) * Math.cos(t), fy: (t) => r(t) * Math.sin(t), t0: tRange[0], t1: tRange[1],
          });
        }
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fns, mode, paramKey, tRange]);

  /* ------------------------ herramientas de cálculo ------------------------ */
  const sel = fns[Math.min(state.sel, fns.length - 1)]!;
  const selF = useMemo(() => (mode === 'fx' ? bindFn(sel.expr, ['x'], params) : null), [mode, sel.expr, paramKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const deriv = useMemo<Derivative | null>(() => (selF ? derivatives(sel.expr, params, selF) : null), [selF, sel.expr, paramKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const overlay = useMemo<Overlay | null>(() => {
    if (mode !== 'fx' || !selF || !deriv) return null;
    const o: Overlay = { color: sel.color, f: selF };
    if (tools.deriv) o.deriv = deriv.f1;
    if (tools.tangent) {
      const y0 = selF(tools.x0);
      const h = tools.h;
      if (h > 0) {
        const y1 = selF(tools.x0 + h);
        o.tangent = { x0: tools.x0, y0, m: (y1 - y0) / h, x1: tools.x0 + h, y1 };
      } else o.tangent = { x0: tools.x0, y0, m: deriv.f1(tools.x0) };
    }
    if (tools.area) o.area = { a: tools.a, b: tools.b };
    if (tools.riemann) o.rects = riemannRects(selF, tools.a, tools.b, tools.n, tools.method);
    if (tools.points) o.notables = notablePoints(selF, view$.xmin, view$.xmax);
    return o;
  }, [mode, selF, deriv, sel.color, tools, view$]);

  /* ---------------------------- 3D (superficie) ---------------------------- */
  const spaceSpec = useMemo<SpaceSpec | null>(() => {
    if (mode !== 'surface') return null;
    const f = fns[0]!;
    if (!f.expr.trim()) return null;
    const a = analyze(f.expr, ['x', 'y']);
    if (!a.ok) return null;
    const expr = withParams(f.expr, params);
    const g = bindFn(f.expr, ['x', 'y'], params);
    if (!expr || !g) return null;
    const B = state.box;
    const zs: number[] = [];
    for (let i = 0; i <= 30; i++) {
      for (let j = 0; j <= 30; j++) {
        const z = g(-B + (2 * B * i) / 30, -B + (2 * B * j) / 30);
        if (Number.isFinite(z)) zs.push(z);
      }
    }
    zs.sort((p, q) => p - q);
    let lo = zs.length ? zs[Math.floor(zs.length * 0.02)]! : -1;
    let hi = zs.length ? zs[Math.ceil(zs.length * 0.98) - 1]! : 1;
    if (hi - lo < 1e-3) { lo -= 1; hi += 1; }
    const zs2 = niceStep(hi - lo, 4);
    lo = Math.floor(lo / zs2) * zs2;
    hi = Math.ceil(hi / zs2) * zs2;
    return {
      type: 'space', x: [-B, B], y: [-B, B], z: [lo, hi],
      surfaces: [{ expr, color: f.color }],
      alt: `Superficie z = f(x, y), con x e y entre ${-B} y ${B}`,
    };
  }, [mode, fns, paramKey, state.box]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------ acciones ------------------------------ */
  const switchMode = (m: LabMode) => {
    if (m === mode) return;
    drafts.current[mode] = state;
    setUndo(null);
    const next = drafts.current[m] ?? MODE_DEFAULT[m]();
    setTap(null);
    setState({ ...next, params: { ...state.params, ...next.params } });
  };

  const zoom = (k: number) => {
    const cx = (view.xmin + view.xmax) / 2;
    const cy = (view.ymin + view.ymax) / 2;
    setView({ xmin: cx - ((view.xmax - view.xmin) / 2) * k, xmax: cx + ((view.xmax - view.xmin) / 2) * k, ymin: cy - ((view.ymax - view.ymin) / 2) * k, ymax: cy + ((view.ymax - view.ymin) / 2) * k });
  };

  const fit = () => {
    if (mode === 'fx') {
      const fs = curves.filter((c) => c.f).map((c) => c.f!);
      const r = fitY(fs, view.xmin, view.xmax);
      if (r) setView({ ...view, ymin: r[0], ymax: r[1] });
      return;
    }
    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const c of curves) {
      if (!c.fx || !c.fy) continue;
      for (const line of sampleParametric(c.fx, c.fy, c.t0 ?? 0, c.t1 ?? 1, 600, { xMin: -1e6, xMax: 1e6, yMin: -1e6, yMax: 1e6 })) {
        for (const [x, y] of line) {
          xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
        }
      }
    }
    if (!Number.isFinite(xmin)) return;
    const mx = Math.max(0.5, (xmax - xmin) * 0.12);
    const my = Math.max(0.5, (ymax - ymin) * 0.12);
    setView(equalize({ xmin: xmin - mx, xmax: xmax + mx, ymin: ymin - my, ymax: ymax + my }, plotW, plotH));
  };

  /** Cambia toda la gráfica (ejemplo, guardada o limpia) dejando la anterior a un toque. */
  const replace = (st: LabState, label: string) => {
    setUndo({ label, state, tool });
    if (st.mode === 'param' || st.mode === 'polar') st.view = equalize(st.view, plotW, plotH);
    setTap(null);
    drafts.current = {};
    setState(st);
    // Lleva la vista arriba para ver la gráfica y sus controles.
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.querySelector('main')?.scrollTo?.({ top: 0 });
    if (st.tools.area) setTool('area');
    else if (st.tools.riemann) setTool('rie');
    else if (st.tools.points) setTool('pts');
    else if (st.tools.deriv && !st.tools.tangent) setTool('der');
    else setTool('tan');
  };

  const loadExample = (id: string) => {
    const ex = EXAMPLES.find((e) => e.id === id);
    if (ex) replace(ex.make(), `Cargaste «${ex.title}».`);
  };

  const clear = () => replace({ ...MODE_DEFAULT[mode](), fns: [newFn(0)], params: {}, tools: defaultTools() }, 'Limpiaste la gráfica.');

  const restore = () => {
    if (!undo) return;
    setTap(null);
    drafts.current = {};
    setState(undo.state);
    setTool(undo.tool);
    setUndo(null);
  };

  // Al seguir escribiendo, «Deshacer» ya no aplica: borraría lo nuevo.
  const setFn = (i: number, p: Partial<LabState['fns'][number]>) => {
    if (p.expr !== undefined || p.expr2 !== undefined) setUndo(null);
    setState((st) => ({ ...st, fns: st.fns.map((f, k) => (k === i ? { ...f, ...p } : f)) }));
  };
  const addFn = () =>
    setState((st) => {
      if (st.fns.length >= MAX_FNS) return st;
      const used = new Set(st.fns.map((f) => f.color));
      const color = FN_COLORS.find((c) => !used.has(c)) ?? FN_COLORS[st.fns.length % FN_COLORS.length]!;
      const id = Math.max(...st.fns.map((f) => f.id)) + 1;
      return { ...st, fns: [...st.fns, { ...newFn(id), color }], sel: st.fns.length };
    });
  const removeFn = (i: number) =>
    setState((st) => {
      if (st.fns.length <= 1) return st;
      const fns2 = st.fns.filter((_, k) => k !== i);
      return { ...st, fns: fns2, sel: Math.min(st.sel > i ? st.sel - 1 : st.sel, fns2.length - 1) };
    });

  /* ------------------------------ interfaz ------------------------------ */
  const fieldVars = mode === 'fx' ? ['x', ...(names.length ? names : ['a', 'b'])] : mode === 'param' ? ['t', ...names] : mode === 'polar' ? ['θ', ...names] : ['x', 'y', ...names];
  const fnLabels = FN_LABEL[mode];
  const canAdd = mode !== 'surface' && fns.length < MAX_FNS;

  const tapText = tap ? `${tap.onCurve ? 'Punto en la curva' : 'Posición'}: (${fmt(tap.x, 3)}, ${fmt(tap.y, 3)})` : 'Toca la gráfica para leer coordenadas.';

  return (
    <div className={p.layout}>
      <div className={p.main}>
      <Screen
        top={<TopBar title="Laboratorio" onBack={() => navigate(-1)} />}
        className={cx(s.content, typing ? s.typing : s.split)}
      >
        <Stage ref={stageRef} free={mode === 'surface' && !typing} layout={`${room} ${plotH}`}>
          {mode === 'surface' ? (
            spaceSpec ? (
              // La vista 3D mide de alto 0.92 veces su ancho: se angosta para que quepa (y, al escribir, con el campo).
              <div className={s.spaceFit} style={room && (typing || sideways) ? { maxWidth: Math.max(90, Math.round((room - (typing ? 90 : 76)) / 0.92)) } : undefined}>
                <SpaceView spec={spaceSpec} />
              </div>
            ) : <div className={s.placeholder} style={{ height: plotH }}>Escribe z = f(x, y) para ver la superficie.</div>
          ) : (
            <div className={s.plotBox}>
              <PlotView
                view={view}
                onView={setView}
                height={plotH}
                curves={curves}
                overlay={overlay}
                tap={tap}
                onTap={setTap}
                onPickX={mode === 'fx' && tools.tangent ? (x) => patchTools({ x0: Math.round(x * 100) / 100 }) : undefined}
                onSize={setPlotW}
                alt={curves.length ? `Gráfica con ${curves.length} ${curves.length === 1 ? 'curva' : 'curvas'}` : 'Plano cartesiano vacío'}
              />
            </div>
          )}
          {mode !== 'surface' && (
            <div className={s.zoomBar} role="group" aria-label="Controles de la gráfica">
                <button type="button" className={s.zoomBtn} aria-label="Acercar" onClick={() => zoom(0.7)}><Plus size={20} aria-hidden="true" /></button>
                <button type="button" className={s.zoomBtn} aria-label="Alejar" onClick={() => zoom(1 / 0.7)}><Minus size={20} aria-hidden="true" /></button>
                <button type="button" className={s.zoomBtn} aria-label="Encajar la gráfica" onClick={fit}><Maximize2 size={18} aria-hidden="true" /></button>
                <button type="button" className={s.zoomBtn} aria-label="Restablecer la vista" onClick={() => setView(mode === 'fx' ? { ...defaultState().view } : equalize(MODE_DEFAULT[mode]().view, plotW, plotH))}><Undo2 size={18} aria-hidden="true" /></button>
              </div>
          )}
          {mode !== 'surface' && (
            <p className={s.readout} role="status" aria-live="polite" data-testid="lab-readout">{tapText}</p>
          )}
        </Stage>

        <div className={s.rest}>
        {undo && (
          <div className={s.undo} role="status">
            <span>{undo.label}</span>
            <Button variant="secondary" onClick={restore}>Deshacer</Button>
          </div>
        )}

        <SegmentedControl<LabMode> options={MODES} value={mode} onChange={switchMode} label="Tipo de gráfica" />

        <section className={s.fnList} aria-label="Funciones">
          {fns.map((f, i) => (
            <div key={f.id} data-fnrow="" className={cx(s.fnRow, mode === 'fx' && i === state.sel && fns.length > 1 && s.fnSel)} onFocus={() => mode === 'fx' && state.sel !== i && patch({ sel: i })}>
              <button
                type="button"
                className={s.dot}
                aria-pressed={f.visible}
                aria-label={`${f.visible ? 'Ocultar' : 'Mostrar'} la función ${i + 1}`}
                onClick={() => setFn(i, { visible: !f.visible })}
              >
                <span className={s.dotFill} style={{ background: f.visible ? `var(--c-${f.color})` : 'transparent', borderColor: `var(--c-${f.color})` }} />
              </button>
              <div className={s.fnFields}>
                {(mode === 'param' ? [0, 1] : [0]).map((k) => (
                  <div key={k} className={s.fnField}>
                    <span className={s.fnLabel} aria-hidden="true">{fnLabels[k]}</span>
                    <div className={s.fnInput}>
                      <MathField
                        value={k === 0 ? f.expr : f.expr2}
                        onChange={(v) => setFn(i, k === 0 ? { expr: v } : { expr2: v })}
                        mode="expr"
                        vars={fieldVars}
                        compact
                        preview={false}
                        ariaLabel={`${mode === 'param' ? (k === 0 ? 'x(t)' : 'y(t)') : mode === 'polar' ? 'r(θ)' : mode === 'surface' ? 'z' : 'y'} de la función ${i + 1}`}
                        placeholder={mode === 'fx' ? 'Escribe f(x)' : mode === 'polar' ? 'Escribe r(θ)' : mode === 'param' ? (k === 0 ? 'x(t)' : 'y(t)') : 'Escribe f(x, y)'}
                        status={(k === 0 ? f.expr : f.expr2).trim() && !analyze(k === 0 ? f.expr : f.expr2, INDEP[mode]).ok ? 'invalid' : 'idle'}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {fns.length > 1 && (
                <button type="button" className={s.iconBtn} aria-label={`Quitar la función ${i + 1}`} onClick={() => removeFn(i)}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          <div className={s.fnActions}>
            {canAdd && (
              <Button variant="secondary" icon={<Plus size={18} aria-hidden="true" />} onClick={addFn}>
                Agregar función
              </Button>
            )}
            {fns.some((f) => f.expr.trim() || f.expr2.trim()) && (
              <Button variant="ghost" onClick={clear}>Limpiar</Button>
            )}
          </div>
          {unknown.length > 0 && (
            <p className={s.warn} role="status">
              No conozco {unknown.length === 1 ? 'el símbolo' : 'los símbolos'} {unknown.join(', ')}; lo uso como {unknown.length === 1 ? 'un parámetro' : 'parámetros'} con valor 1.
            </p>
          )}
        </section>

        {(mode === 'param' || mode === 'polar') && (
          <div className={s.range}>
            <span className={s.rangeName}>{mode === 'param' ? 't' : 'θ'} de</span>
            <div className={s.rangeField}>
              <MathField value={state.tMin} onChange={(v) => patch({ tMin: v })} compact preview={false} ariaLabel={`${mode === 'param' ? 't' : 'θ'} inicial`} />
            </div>
            <span className={s.rangeName}>a</span>
            <div className={s.rangeField}>
              <MathField value={state.tMax} onChange={(v) => patch({ tMax: v })} compact preview={false} ariaLabel={`${mode === 'param' ? 't' : 'θ'} final`} />
            </div>
          </div>
        )}

        {mode === 'surface' && (
          <SegmentedControl<string>
            options={[2, 3, 5, 10].map((b) => ({ value: String(b), label: `±${b}` }))}
            value={String(state.box)}
            onChange={(v) => patch({ box: Number(v) })}
            label="Tamaño de la región en x e y"
          />
        )}

        {names.length > 0 && (
          <section className={s.card} aria-label="Parámetros">
            <h2 className={s.h2}>Parámetros</h2>
            {names.map((n) => (
              <Slider
                key={n}
                label={<span className={s.pname}>{n}</span>}
                value={params[n]!}
                min={PARAM_RANGE[0]}
                max={PARAM_RANGE[1]}
                step={0.1}
                shown={`${n} = ${fmt(params[n]!, 2)}`}
                onChange={(v) => setState((st) => ({ ...st, params: { ...st.params, [n]: v } }))}
              />
            ))}
          </section>
        )}

        {mode === 'fx' && selF && deriv && (
          <section className={s.card} aria-label="Herramientas de cálculo">
            <h2 className={s.h2}>Cálculo{fns.length > 1 ? ` de la función ${state.sel + 1}` : ''}</h2>
            <div className={s.chips} role="tablist" aria-label="Herramienta">
              {TOOL_TABS.map((t) => {
                const active =
                  (t.id === 'tan' && tools.tangent) || (t.id === 'der' && tools.deriv) || (t.id === 'area' && tools.area) ||
                  (t.id === 'rie' && tools.riemann) || (t.id === 'pts' && tools.points);
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tool === t.id}
                    className={cx(s.chip, tool === t.id && s.chipOn)}
                    onClick={() => setTool(t.id)}
                  >
                    {t.label}
                    {active && <span className={s.chipDot} aria-label="activa" />}
                  </button>
                );
              })}
            </div>
            <ToolPanel
              tool={tool}
              tools={tools}
              patchTools={patchTools}
              f={selF}
              deriv={deriv}
              view={view}
              notables={overlay?.notables ?? []}
              limitText={limitText}
              setLimitText={setLimitText}
              tabStart={tabStart}
              setTabStart={setTabStart}
              tabStep={tabStep}
              setTabStep={setTabStep}
              sliderRange={[Math.floor(view.xmin), Math.ceil(view.xmax)]}
            />
          </section>
        )}

        <SavedGraphs current={state} onLoad={(st, name) => replace(st, `Abriste «${name}».`)} />

        <section className={s.card} aria-label="Ejemplos">
          <h2 className={s.h2}>Ejemplos para tocar</h2>
          <ul className={s.examples}>
            {EXAMPLES.map((e) => (
              <li key={e.id}>
                <button type="button" className={s.example} onClick={() => loadExample(e.id)}>
                  <span className={s.exTitle}>{e.title}</span>
                  <span className={s.exHint}>{e.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <Card flat>
          <p className={s.help}>
            Arrastra para mover, pellizca (o usa la rueda) para acercar y toca para leer coordenadas. Se guarda lo último que dibujaste.
            El Laboratorio se pausa durante evaluaciones, comprobaciones, repasos y simulacros.
          </p>
          <Button variant="ghost" onClick={() => navigate('/formulario')}>Abrir el formulario</Button>
        </Card>
        </div>
      </Screen>
      </div>
      <MathKeyboardDock doneLabel="Listo" />
    </div>
  );
}

/** Zona fija de la gráfica: se queda arriba al desplazar y, con el teclado abierto, deja el campo a la vista. */
function Stage({ children, free, layout, ref }: { children: ReactNode; free?: boolean; layout: string; ref: Ref<HTMLDivElement> }) {
  const { active } = useMathInputState();
  const activeId = active?.id;
  // Al abrir el teclado (o cambiar de campo, o girar el teléfono) el campo queda bajo la gráfica fija y a la vista.
  useEffect(() => {
    if (!activeId) return;
    const t = setTimeout(() => {
      const el = document.querySelector<HTMLElement>('[data-math-field]:focus');
      const main = el?.closest('main');
      const stage = main?.querySelector<HTMLElement>('[data-lab-stage]');
      if (!el || !main || !stage) return;
      const box = main.getBoundingClientRect();
      const top = (free ? box.top : box.top + stage.getBoundingClientRect().height) + 4;
      const bottom = box.bottom - 4;
      // La fila completa de la función si cabe (x(t) e y(t) juntas); si no, solo el campo activo.
      let r = (el.closest<HTMLElement>('[data-fnrow]') ?? el).getBoundingClientRect();
      if (r.height > bottom - top) r = (el.closest<HTMLElement>('[data-math-wrap]') ?? el).getBoundingClientRect();
      // Con letra grande (zoom) las medidas en pantalla no son las del desplazamiento.
      const k = main.offsetWidth ? box.width / main.offsetWidth : 1;
      if (r.bottom > bottom) main.scrollTop += (r.bottom - bottom) / k;
      else if (r.top < top) main.scrollTop -= (top - r.top) / k;
    }, 320); // después de la animación del teclado
    return () => clearTimeout(t);
  }, [activeId, free, layout]);
  return (
    <div ref={ref} data-lab-stage="" className={cx(s.stage, free && s.stageFree, active && s.stageKb)}>
      {children}
    </div>
  );
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Altura de la gráfica según el sitio que de verdad queda (`room`: la zona desplazable, sin la barra
 * superior ni el teclado). Con el teclado abierto se reserva lugar para el campo en el que se escribe.
 */
function usePlotSize(stage: { current: HTMLElement | null }, typing: boolean): { height: number; room: number; sideways: boolean } {
  const measure = () => {
    const zoom = parseFloat(document.documentElement.style.zoom) || 1;
    return {
      base: Math.round(clamp((window.innerHeight / zoom) * 0.48 - 56, 150, 280)),
      room: stage.current?.closest('main')?.clientHeight ?? 0,
      // La misma condición que la consulta de `lab.module.css` para el teléfono en horizontal.
      sideways: window.innerWidth > window.innerHeight && window.innerHeight <= 500,
    };
  };
  const [m, setM] = useState(measure);
  useLayoutEffect(() => {
    const on = () => setM((prev) => {
      const next = measure();
      return next.base === prev.base && next.room === prev.room && next.sideways === prev.sideways ? prev : next;
    });
    on();
    window.addEventListener('resize', on);
    const main = stage.current?.closest('main');
    const ro = main && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null;
    if (main) ro?.observe(main);
    return () => {
      window.removeEventListener('resize', on);
      ro?.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { base, room, sideways } = m;
  let height = base;
  if (typing) {
    const fits = room ? clamp(room - 90, 72, 200) : 200;
    height = sideways ? fits : Math.min(base, fits);
  } else if (sideways && room) height = clamp(room - 76, 110, 320);
  return { height, room, sideways };
}

/* ====================================================================== */

interface ToolPanelProps {
  tool: ToolTab;
  tools: LabTools;
  patchTools: (p: Partial<LabTools>) => void;
  f: (x: number) => number;
  deriv: Derivative;
  view: View;
  notables: { kind: keyof typeof NOTABLE_LABEL; x: number; y: number }[];
  limitText: string;
  setLimitText: (v: string) => void;
  tabStart: number;
  setTabStart: (v: number) => void;
  tabStep: number;
  setTabStep: (v: number) => void;
  sliderRange: [number, number];
}

const METHODS: { value: RiemannMethod; label: string }[] = [
  { value: 'left', label: 'Izquierda' },
  { value: 'mid', label: 'Medio' },
  { value: 'right', label: 'Derecha' },
];

function ToolPanel(p: ToolPanelProps) {
  const { tool, tools, patchTools, f, deriv, sliderRange } = p;
  const [lo, hi] = sliderRange;
  const span = Math.max(1, hi - lo);
  const step = span > 40 ? 0.5 : span > 8 ? 0.05 : 0.01;

  if (tool === 'tan') {
    const y0 = f(tools.x0);
    const slope = tools.h > 0 ? (f(tools.x0 + tools.h) - y0) / tools.h : deriv.f1(tools.x0);
    return (
      <div className={s.panel}>
        <Toggle on={tools.tangent} onChange={(v) => patchTools({ tangent: v })}>Mostrar recta {tools.h > 0 ? 'secante' : 'tangente'}</Toggle>
        <Slider label="Punto x₀" value={tools.x0} min={lo} max={hi} step={step} onChange={(v) => patchTools({ x0: snapSlider(v, step) })} shown={`x₀ = ${fmtPi(tools.x0)}`} />
        <Slider label="Separación h (0 = tangente)" value={tools.h} min={0} max={3} step={0.05} onChange={(v) => patchTools({ h: v })} shown={`h = ${fmt(tools.h, 2)}`} />
        <dl className={s.stats}>
          <div><dt>f(x₀)</dt><dd data-testid="lab-y0">{fmt(y0, 4)}</dd></div>
          <div><dt>{tools.h > 0 ? 'Pendiente de la secante' : 'Pendiente de la tangente'}</dt><dd data-testid="lab-slope">{fmt(slope, 4)}</dd></div>
          {tools.h > 0 && <div><dt>f′(x₀)</dt><dd>{fmt(deriv.f1(tools.x0), 4)}</dd></div>}
        </dl>
      </div>
    );
  }

  if (tool === 'der') {
    return (
      <div className={s.panel}>
        <Toggle on={tools.deriv} onChange={(v) => patchTools({ deriv: v })}>Dibujar f′ (línea discontinua)</Toggle>
        <div className={s.symb} data-testid="lab-deriv">
          {deriv.tex1 ? (
            <>
              <Tex latex={String.raw`f'(x)=${deriv.tex1}`} display />
              {deriv.tex2 && <Tex latex={String.raw`f''(x)=${deriv.tex2}`} display />}
            </>
          ) : (
            <p className={s.muted}>No pude derivar esta función de forma simbólica. La gráfica de f′ usa una aproximación numérica.</p>
          )}
        </div>
      </div>
    );
  }

  if (tool === 'area' || tool === 'rie') {
    const exact = exactArea(f, tools.a, tools.b);
    const rects = riemannRects(f, tools.a, tools.b, tools.n, tools.method);
    const sum = riemannSum(rects);
    return (
      <div className={s.panel}>
        {tool === 'area' ? (
          <Toggle on={tools.area} onChange={(v) => patchTools({ area: v })}>Sombrear el área con signo</Toggle>
        ) : (
          <Toggle on={tools.riemann} onChange={(v) => patchTools({ riemann: v })}>Dibujar rectángulos de Riemann</Toggle>
        )}
        <Slider label="Extremo a" value={tools.a} min={lo} max={hi} step={step} onChange={(v) => patchTools({ a: snapSlider(v, step) })} shown={`a = ${fmtPi(tools.a)}`} />
        <Slider label="Extremo b" value={tools.b} min={lo} max={hi} step={step} onChange={(v) => patchTools({ b: snapSlider(v, step) })} shown={`b = ${fmtPi(tools.b)}`} />
        {tool === 'rie' && (
          <>
            <Slider label="Rectángulos n" value={tools.n} min={1} max={100} step={1} onChange={(v) => patchTools({ n: v })} shown={`n = ${tools.n}`} />
            <SegmentedControl<RiemannMethod> options={METHODS} value={tools.method} onChange={(v) => patchTools({ method: v })} label="Dónde se mide la altura" />
          </>
        )}
        <dl className={s.stats}>
          <div><dt>Área con signo ∫ₐᵇ f</dt><dd data-testid="lab-area">{fmt(exact, 4)}</dd></div>
          {tool === 'rie' && <div><dt>Suma de Riemann</dt><dd data-testid="lab-sum">{fmt(sum, 4)}</dd></div>}
          {tool === 'rie' && <div><dt>Diferencia con el área</dt><dd>{fmt(sum - exact, 4)}</dd></div>}
        </dl>
        <p className={s.muted}>El área bajo el eje x cuenta como negativa.</p>
      </div>
    );
  }

  if (tool === 'pts') {
    return (
      <div className={s.panel}>
        <Toggle on={tools.points} onChange={(v) => patchTools({ points: v })}>Marcar ceros, extremos e inflexiones</Toggle>
        {tools.points && (
          <ul className={s.pointList} data-testid="lab-points">
            {p.notables.length === 0 && <li className={s.muted}>No hay ninguno en la ventana. Aleja la gráfica o muévela.</li>}
            {p.notables.map((n, i) => (
              <li key={i}>
                <span className={s.kind}>{NOTABLE_LABEL[n.kind]}</span>
                <span className={s.coord}>({fmt(n.x, 3)}, {fmt(n.y, 3)})</span>
              </li>
            ))}
          </ul>
        )}
        {tools.points && p.notables.length === MAX_POINTS && (
          <p className={s.muted}>Puede haber más: se marcan hasta {MAX_POINTS}, los más cercanos al centro. Acerca la gráfica para verlos todos.</p>
        )}
        <p className={s.muted}>□ cero · ▲ máximo · ▼ mínimo · ◆ inflexión. Se buscan en lo que ves en pantalla.</p>
      </div>
    );
  }

  if (tool === 'tab') {
    const rows = valueTable(f, p.tabStart, p.tabStep);
    return (
      <div className={s.panel}>
        <Slider label="Empieza en x" value={p.tabStart} min={-20} max={20} step={0.5} onChange={p.setTabStart} shown={`x = ${fmt(p.tabStart, 1)}`} />
        <SegmentedControl<string>
          options={[0.1, 0.5, 1, 2].map((v) => ({ value: String(v), label: `Δ ${v}` }))}
          value={String(p.tabStep)}
          onChange={(v) => p.setTabStep(Number(v))}
          label="Paso entre valores"
        />
        <div className={s.tableScroll}>
        <table className={s.table} data-testid="lab-table">
          <thead><tr><th scope="col">x</th><th scope="col">f(x)</th><th scope="col">f′(x)</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.x}><td>{fmt(r.x, 3)}</td><td>{fmt(r.y, 4)}</td><td>{fmt(deriv.f1(r.x), 4)}</td></tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    );
  }

  // límite
  const c = parseLimitPoint(p.limitText);
  const info = c !== null ? limitInfo(f, c) : null;
  return (
    <div className={s.panel}>
      <div className={s.limitRow}>
        <span className={s.limitName}>x → </span>
        <div className={s.rangeField}>
          <MathField value={p.limitText} onChange={p.setLimitText} compact preview={false} ariaLabel="Punto al que se acerca x" mode="expr" vars={[]} />
        </div>
        <button type="button" className={s.chip} aria-label="x tiende a menos infinito" onClick={() => p.setLimitText('-inf')}>−∞</button>
        <button type="button" className={s.chip} aria-label="x tiende a infinito" onClick={() => p.setLimitText('inf')}>∞</button>
      </div>
      {info ? (
        <>
          <div className={s.tableScroll}>
          <table className={s.table} data-testid="lab-limit">
            {Number.isFinite(info.at) ? (
              <>
                <thead><tr><th scope="col">x</th><th scope="col">f(x)</th><th scope="col">x</th><th scope="col">f(x)</th></tr></thead>
                <tbody>
                  {info.left.map((l, i) => (
                    <tr key={i}><td>{fmt(l.x, 5)}</td><td>{fmt(l.y, 5)}</td><td>{fmt(info.right[i]!.x, 5)}</td><td>{fmt(info.right[i]!.y, 5)}</td></tr>
                  ))}
                </tbody>
              </>
            ) : (
              <>
                <thead><tr><th scope="col">x</th><th scope="col">f(x)</th></tr></thead>
                <tbody>
                  {info.right.map((r) => (
                    <tr key={r.x}><td>{fmt(r.x)}</td><td>{fmt(r.y, 6)}</td></tr>
                  ))}
                </tbody>
              </>
            )}
          </table>
          </div>
          <p className={s.verdict} role="status">{limitVerdict(info)}</p>
          <p className={s.muted}>
            {Number.isFinite(info.at) ? 'Izquierda: x se acerca por abajo. Derecha: por arriba.' : `x crece sin parar hacia ${info.at > 0 ? '∞' : '−∞'}.`}
          </p>
        </>
      ) : (
        <p className={s.muted}>Escribe el número al que se acerca x (por ejemplo 0 o 2), o toca ∞.</p>
      )}
    </div>
  );
}
