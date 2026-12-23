/**
 * Validación de figuras (gráficas, rectas numéricas, tablas, escenas 3D) y de
 * exploraciones: forma, expresiones que compilan, objetos visibles dentro de la ventana.
 */
import { proseIssues } from './style';
import type { ExploreSpec, Figure, GraphSpec, NumberLineSpec, SpaceSpec, TableSpec } from '@/core/types';
import { errMsg } from './engine';
import type { Reporter } from './report';

const COLORS = new Set(['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris']);
const SAMPLES = 200;
/** Fracción mínima de muestras que deben verse en la ventana. */
const MIN_VISIBLE = 0.05;

type Scope = Record<string, number>;
type Pair = [number, number];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isRange = (v: unknown): v is Pair => Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]);

/** Ámbito de parámetros de una exploración: inicial, mínimo y máximo (todos a la vez y uno por uno). */
export function paramScopes(params: ExploreSpec['params'] | undefined): Scope[] {
  if (!params || params.length === 0) return [{}];
  const valid = params.filter((p) => isNum(p.min) && isNum(p.max) && isNum(p.value));
  const mk = (pick: (p: (typeof valid)[number]) => number): Scope =>
    Object.fromEntries(valid.map((p) => [p.name, pick(p)]));
  const scopes: Scope[] = [mk((p) => p.value), mk((p) => p.min), mk((p) => p.max)];
  for (const p of valid) {
    scopes.push({ ...scopes[0], [p.name]: p.min }, { ...scopes[0], [p.name]: p.max });
  }
  return scopes;
}

interface Win {
  x: Pair;
  y: Pair;
}

const inside = (v: number, [lo, hi]: Pair): boolean => {
  const m = 0.02 * (hi - lo);
  return v >= lo - m && v <= hi + m;
};

/** Contexto de validación de una figura. */
class FigCheck {
  private readonly scopes: Scope[];
  private readonly pnames: string[];

  constructor(
    private readonly r: Reporter,
    private readonly path: string,
    params?: ExploreSpec['params'],
  ) {
    this.scopes = paramScopes(params);
    this.pnames = (params ?? []).map((p) => p.name);
  }

  get initial(): Scope {
    return this.scopes[0];
  }
  get all(): Scope[] {
    return this.scopes;
  }

  bad(field: string, rule: string): void {
    this.r.add(`${this.path}${field ? `.${field}` : ''}`, rule);
  }

  /** Compila una expresión; informa y devuelve null si no se puede. */
  fn(field: string, expr: unknown, vars: string[]): ((args: number[], scope: Scope) => number) | null {
    if (typeof expr !== 'string' || expr.trim() === '') {
      this.bad(field, 'la expresión está vacía o no es texto');
      return null;
    }
    let used: string[];
    try {
      used = this.r.E.variables(expr);
    } catch (e) {
      this.bad(field, `la expresión «${expr}» no se puede interpretar (${errMsg(e)})`);
      return null;
    }
    const extra = used.filter((v) => !vars.includes(v) && !this.pnames.includes(v));
    if (extra.length) {
      const allowed = [...vars, ...this.pnames];
      this.bad(
        field,
        `«${expr}» usa ${extra.length > 1 ? 'las variables' : 'la variable'} «${extra.join('», «')}» que no existe(n) aquí; disponibles: ${allowed.length ? allowed.join(', ') : '(ninguna)'}`,
      );
      return null;
    }
    let f: (...v: number[]) => number;
    try {
      f = this.r.E.compile(expr, [...vars, ...this.pnames]);
    } catch (e) {
      this.bad(field, `«${expr}» no compila (${errMsg(e)})`);
      return null;
    }
    return (args, scope) => f(...args, ...this.pnames.map((n) => scope[n] ?? NaN));
  }

  /** Coordenada numérica o expresión en los parámetros; devuelve su valor por ámbito. */
  coords(field: string, v: unknown): number[] | null {
    if (isNum(v)) return this.scopes.map(() => v);
    if (typeof v === 'string') {
      const f = this.fn(field, v, []);
      if (!f) return null;
      const vals = this.scopes.map((s) => f([], s));
      if (vals.some((x) => !Number.isFinite(x))) {
        this.bad(field, `«${v}» no da un número finito para algún valor de los parámetros`);
        return null;
      }
      return vals;
    }
    this.bad(field, `debe ser un número o una expresión (es ${v === undefined ? 'undefined' : typeof v})`);
    return null;
  }

  /** Comprueba que una coordenada (en todos los ámbitos) cae dentro de la ventana. */
  within(field: string, v: unknown, range: Pair, axis: string): void {
    const vals = this.coords(field, v);
    if (!vals) return;
    const bad = vals.find((x) => !inside(x, range));
    if (bad !== undefined) {
      this.bad(field, `${axis} = ${round(bad)} queda fuera de la ventana [${range[0]}, ${range[1]}]`);
    }
  }

  color(field: string, c: unknown): void {
    if (c !== undefined && !COLORS.has(c as string)) this.bad(field, `color desconocido «${String(c)}»`);
  }

  label(field: string, label: unknown): void {
    if (label === undefined) return;
    if (typeof label !== 'string' || label.trim() === '') {
      this.bad(field, 'la etiqueta debe ser LaTeX no vacío (o no ponerla)');
      return;
    }
    this.r.text(`${this.path}.${field}`, label, 'latex');
  }
}

const round = (v: number): number => Math.round(v * 1000) / 1000;

function linspace(a: number, b: number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

/* -------------------------------------------------------------------------- */
/*  Alt                                                                        */
/* -------------------------------------------------------------------------- */

function checkAlt(r: Reporter, path: string, alt: unknown): void {
  if (typeof alt !== 'string' || alt.trim().length < 20) {
    r.add(`${path}.alt`, `la descripción accesible debe tener al menos 20 caracteres (tiene ${typeof alt === 'string' ? alt.trim().length : 0})`);
    return;
  }
  const m = /[$\\^_{}]/.exec(alt);
  if (m) r.add(`${path}.alt`, `la descripción accesible no debe llevar LaTeX ni símbolos («${m[0]}»): se lee en voz alta`, alt.slice(0, 50));
  for (const i of proseIssues(alt)) r.add(`${path}.alt`, i.rule, i.at);
  for (const i of [/\bundefined\b/, /\bNaN\b/, /\[object/]) if (i.test(alt)) r.add(`${path}.alt`, 'contiene un valor sin formatear');
}

/* -------------------------------------------------------------------------- */
/*  Gráfica                                                                    */
/* -------------------------------------------------------------------------- */

function windowOf(c: FigCheck, g: { x: unknown; y: unknown }, keys: [string, string] = ['x', 'y']): Win | null {
  let ok = true;
  for (const [k, v] of [[keys[0], g.x], [keys[1], g.y]] as const) {
    if (!isRange(v)) {
      c.bad(k, `debe ser [mín, máx] con números finitos (es ${JSON.stringify(v)})`);
      ok = false;
    } else if (!(v[0] < v[1])) {
      c.bad(k, `el rango debe cumplir mín < máx (es [${v[0]}, ${v[1]}])`);
      ok = false;
    }
  }
  return ok ? { x: g.x as Pair, y: g.y as Pair } : null;
}

function checkGraph(g: GraphSpec, r: Reporter, path: string, params?: ExploreSpec['params']): void {
  const c = new FigCheck(r, path, params);
  checkAlt(r, path, g.alt);
  for (const k of ['axes', 'grid', 'equalAspect', 'piTicks'] as const) {
    if (g[k] !== undefined && typeof g[k] !== 'boolean') c.bad(k, 'debe ser true o false');
  }
  if (g.xLabel !== undefined) c.label('xLabel', g.xLabel);
  if (g.yLabel !== undefined) c.label('yLabel', g.yLabel);
  const win = windowOf(c, g);
  const W = win ?? { x: [-10, 10] as Pair, y: [-10, 10] as Pair };
  const init = c.initial;
  const seen = (xs: number[], ys: number[]): number => {
    let n = 0;
    for (let i = 0; i < xs.length; i++) {
      if (Number.isFinite(xs[i]) && Number.isFinite(ys[i]) && xs[i] >= W.x[0] && xs[i] <= W.x[1] && ys[i] >= W.y[0] && ys[i] <= W.y[1]) n++;
    }
    return n;
  };
  const need = MIN_VISIBLE * SAMPLES;

  (g.fns ?? []).forEach((fnSpec, i) => {
    const f = `fns[${i}]`;
    c.color(`${f}.color`, fnSpec.color);
    c.label(`${f}.label`, fnSpec.label);
    const fn = c.fn(`${f}.expr`, fnSpec.expr, ['x']);
    // Se compila también con todos los ámbitos para descubrir NaN permanentes.
    let lo = W.x[0];
    let hi = W.x[1];
    if (fnSpec.domain !== undefined) {
      if (!isRange(fnSpec.domain) || !(fnSpec.domain[0] < fnSpec.domain[1])) {
        c.bad(`${f}.domain`, `debe ser [a, b] con a < b (es ${JSON.stringify(fnSpec.domain)})`);
        return;
      }
      lo = Math.max(lo, fnSpec.domain[0]);
      hi = Math.min(hi, fnSpec.domain[1]);
      if (!(lo < hi)) {
        c.bad(`${f}.domain`, `el dominio [${fnSpec.domain}] no toca la ventana x [${W.x}]`);
        return;
      }
    }
    if (!win || !fn) return;
    const xs = linspace(lo, hi, SAMPLES);
    const ys = xs.map((x) => fn([x], init));
    const finite = ys.filter(Number.isFinite).length;
    if (finite < need) {
      c.bad(`${f}.expr`, `«${fnSpec.expr}» solo está definida en ${finite} de ${SAMPLES} puntos de la ventana (mínimo ${need})`);
    } else if (seen(xs, ys) < need) {
      const finiteY = ys.filter(Number.isFinite);
      c.bad(
        `${f}.expr`,
        `la función «${fnSpec.expr}» no se ve en la ventana: sus valores van de ${round(Math.min(...finiteY))} a ${round(Math.max(...finiteY))} y la ventana vertical es [${W.y}]`,
      );
    }
  });

  (g.parametric ?? []).forEach((p, i) => {
    const f = `parametric[${i}]`;
    c.color(`${f}.color`, p.color);
    c.label(`${f}.label`, p.label);
    if (!isRange(p.t) || !(p.t[0] < p.t[1])) c.bad(`${f}.t`, `debe ser [a, b] con a < b (es ${JSON.stringify(p.t)})`);
    const fx = c.fn(`${f}.x`, p.x, ['t']);
    const fy = c.fn(`${f}.y`, p.y, ['t']);
    if (!win || !fx || !fy || !isRange(p.t) || !(p.t[0] < p.t[1])) return;
    const ts = linspace(p.t[0], p.t[1], SAMPLES);
    if (seen(ts.map((t) => fx([t], init)), ts.map((t) => fy([t], init))) < need) {
      c.bad(f, 'la curva paramétrica casi no se ve dentro de la ventana');
    }
  });

  (g.polar ?? []).forEach((p, i) => {
    const f = `polar[${i}]`;
    c.color(`${f}.color`, p.color);
    c.label(`${f}.label`, p.label);
    if (!isRange(p.theta) || !(p.theta[0] < p.theta[1])) c.bad(`${f}.theta`, `debe ser [a, b] con a < b (es ${JSON.stringify(p.theta)})`);
    const fr = c.fn(`${f}.r`, p.r, ['theta']);
    if (!win || !fr || !isRange(p.theta) || !(p.theta[0] < p.theta[1])) return;
    const ths = linspace(p.theta[0], p.theta[1], SAMPLES);
    const rs = ths.map((t) => fr([t], init));
    if (seen(ths.map((t, k) => rs[k] * Math.cos(t)), ths.map((t, k) => rs[k] * Math.sin(t))) < need) {
      c.bad(f, 'la curva polar casi no se ve dentro de la ventana');
    }
  });

  (g.implicit ?? []).forEach((p, i) => {
    const f = `implicit[${i}]`;
    c.color(`${f}.color`, p.color);
    c.label(`${f}.label`, p.label);
    const F = c.fn(`${f}.expr`, p.expr, ['x', 'y']);
    if (!win || !F) return;
    const N = 80;
    const xs = linspace(W.x[0], W.x[1], N);
    const ys = linspace(W.y[0], W.y[1], N);
    let crossings = 0;
    for (let a = 0; a < N; a++) {
      let prev = NaN;
      for (let b = 0; b < N; b++) {
        const v = F([xs[a], ys[b]], init);
        if (Number.isFinite(prev) && Number.isFinite(v) && (prev === 0 || v === 0 || prev < 0 !== v < 0)) crossings++;
        prev = v;
      }
    }
    if (crossings < 2) c.bad(`${f}.expr`, `la curva implícita «${p.expr}» = 0 no cruza la ventana (no se ve)`);
  });

  const fieldCheck = (field: string, exprs: [string, unknown][]): void => {
    if (!win) return;
    for (const [name, e] of exprs) {
      const F = c.fn(`${field}.${name}`, e, ['x', 'y']);
      if (!F) continue;
      let ok = 0;
      const xs = linspace(W.x[0], W.x[1], 20);
      const ys = linspace(W.y[0], W.y[1], 20);
      for (const x of xs) for (const y of ys) if (Number.isFinite(F([x, y], init))) ok++;
      if (ok < 0.05 * 400) c.bad(`${field}.${name}`, `«${String(e)}» casi no está definida en la ventana`);
    }
  };
  if (g.slopeField) {
    c.color('slopeField.color', g.slopeField.color);
    fieldCheck('slopeField', [['expr', g.slopeField.expr]]);
  }
  if (g.vectorField) {
    c.color('vectorField.color', g.vectorField.color);
    fieldCheck('vectorField', [['p', g.vectorField.p], ['q', g.vectorField.q]]);
  }
  if (g.contours) {
    c.color('contours.color', g.contours.color);
    fieldCheck('contours', [['expr', g.contours.expr]]);
    if (!Array.isArray(g.contours.levels) || g.contours.levels.length === 0 || !g.contours.levels.every(isNum)) {
      c.bad('contours.levels', 'debe ser una lista no vacía de números finitos');
    }
  }

  (g.points ?? []).forEach((p, i) => {
    const f = `points[${i}]`;
    c.color(`${f}.color`, p.color);
    c.label(`${f}.label`, p.label);
    if (p.open !== undefined && typeof p.open !== 'boolean') c.bad(`${f}.open`, 'debe ser true o false');
    if (!win) return;
    c.within(`${f}.x`, p.x, W.x, 'x');
    c.within(`${f}.y`, p.y, W.y, 'y');
  });

  (g.segments ?? []).forEach((s, i) => {
    const f = `segments[${i}]`;
    c.color(`${f}.color`, s.color);
    c.label(`${f}.label`, s.label);
    for (const end of ['from', 'to'] as const) {
      const pt = s[end];
      if (!Array.isArray(pt) || pt.length !== 2) {
        c.bad(`${f}.${end}`, 'debe ser [x, y]');
        continue;
      }
      if (!win) continue;
      c.within(`${f}.${end}[0]`, pt[0], W.x, 'x');
      c.within(`${f}.${end}[1]`, pt[1], W.y, 'y');
    }
  });

  for (const [key, axis] of [['vlines', 'x'], ['hlines', 'y']] as const) {
    (g[key] ?? []).forEach((l, i) => {
      const f = `${key}[${i}]`;
      c.color(`${f}.color`, l.color);
      c.label(`${f}.label`, l.label);
      if (win) c.within(`${f}.at`, l.at, axis === 'x' ? W.x : W.y, axis);
      else c.coords(`${f}.at`, l.at);
    });
  }

  (g.labels ?? []).forEach((l, i) => {
    const f = `labels[${i}]`;
    c.color(`${f}.color`, l.color);
    if (typeof l.text !== 'string' || l.text.trim() === '') c.bad(`${f}.text`, 'el texto de la etiqueta está vacío');
    else r.text(`${path}.${f}.text`, l.text, 'latex');
    if (!win) return;
    c.within(`${f}.x`, l.x, W.x, 'x');
    c.within(`${f}.y`, l.y, W.y, 'y');
  });

  (g.arcs ?? []).forEach((a, i) => {
    const f = `arcs[${i}]`;
    c.color(`${f}.color`, a.color);
    c.label(`${f}.label`, a.label);
    if (!isNum(a.cx) || !isNum(a.cy) || !isNum(a.r) || a.r <= 0) c.bad(f, `cx, cy y r deben ser números finitos con r > 0 (cx=${a.cx}, cy=${a.cy}, r=${a.r})`);
    else if (win && (!inside(a.cx, W.x) || !inside(a.cy, W.y))) c.bad(f, 'el centro del arco queda fuera de la ventana');
    c.coords(`${f}.from`, a.from);
    c.coords(`${f}.to`, a.to);
  });

  (g.areas ?? []).forEach((a, i) => {
    const f = `areas[${i}]`;
    c.color(`${f}.color`, a.color);
    c.fn(`${f}.expr`, a.expr, ['x']);
    if (a.expr2 !== undefined) c.fn(`${f}.expr2`, a.expr2, ['x']);
    const from = c.coords(`${f}.from`, a.from);
    const to = c.coords(`${f}.to`, a.to);
    if (from && to) {
      if (from.some((v, k) => !(v < to[k]))) c.bad(f, `debe cumplirse from < to (from=${String(a.from)}, to=${String(a.to)})`);
      if (win && (from.some((v) => !inside(v, W.x)) || to.some((v) => !inside(v, W.x)))) c.bad(f, 'los límites del área quedan fuera de la ventana x');
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Recta numérica, tabla, espacio                                             */
/* -------------------------------------------------------------------------- */

function checkNumberline(n: NumberLineSpec, r: Reporter, path: string): void {
  const c = new FigCheck(r, path);
  checkAlt(r, path, n.alt);
  if (!isRange(n.range) || !(n.range[0] < n.range[1])) {
    c.bad('range', `debe ser [mín, máx] con mín < máx (es ${JSON.stringify(n.range)})`);
    return;
  }
  (n.intervals ?? []).forEach((iv, i) => {
    const f = `intervals[${i}]`;
    c.color(`${f}.color`, iv.color);
    const okEnd = (v: unknown, inf: string): boolean => v === inf || isNum(v);
    if (!okEnd(iv.from, '-inf')) c.bad(`${f}.from`, `debe ser un número o '-inf' (es ${JSON.stringify(iv.from)})`);
    if (!okEnd(iv.to, 'inf')) c.bad(`${f}.to`, `debe ser un número o 'inf' (es ${JSON.stringify(iv.to)})`);
    if (isNum(iv.from) && isNum(iv.to)) {
      if (iv.from > iv.to || (iv.from === iv.to && !(iv.fromClosed && iv.toClosed))) c.bad(f, `extremos inválidos: de ${iv.from} a ${iv.to}`);
      if (!inside(iv.from, n.range) || !inside(iv.to, n.range)) c.bad(f, `un extremo queda fuera de la recta [${n.range}]`);
    } else {
      for (const e of [iv.from, iv.to]) if (isNum(e) && !inside(e, n.range)) c.bad(f, `el extremo ${e} queda fuera de la recta [${n.range}]`);
    }
    if ((iv.from as unknown) === 'inf' || (iv.to as unknown) === '-inf') c.bad(f, 'extremos en orden contrario (from=inf o to=-inf)');
  });
  (n.points ?? []).forEach((p, i) => {
    const f = `points[${i}]`;
    c.color(`${f}.color`, p.color);
    c.label(`${f}.label`, p.label);
    if (!isNum(p.x)) c.bad(`${f}.x`, 'debe ser un número finito');
    else if (!inside(p.x, n.range)) c.bad(`${f}.x`, `x = ${p.x} queda fuera de la recta [${n.range}]`);
  });
}

function checkTable(t: TableSpec, r: Reporter, path: string): void {
  checkAlt(r, path, t.alt);
  if (!Array.isArray(t.headers) || t.headers.length === 0) {
    r.add(`${path}.headers`, 'la tabla necesita encabezados');
    return;
  }
  if (!Array.isArray(t.rows) || t.rows.length === 0) r.add(`${path}.rows`, 'la tabla necesita al menos una fila');
  t.headers.forEach((h, i) => r.text(`${path}.headers[${i}]`, h));
  (t.rows ?? []).forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== t.headers.length) {
      r.add(`${path}.rows[${i}]`, `tiene ${Array.isArray(row) ? row.length : '?'} celdas y hay ${t.headers.length} encabezados`);
      return;
    }
    row.forEach((cell, j) => r.text(`${path}.rows[${i}][${j}]`, cell));
  });
}

function checkSpace(s: SpaceSpec, r: Reporter, path: string): void {
  const c = new FigCheck(r, path);
  checkAlt(r, path, s.alt);
  const rng = (k: 'x' | 'y' | 'z'): Pair | null => {
    const v = s[k];
    if (!isRange(v) || !(v[0] < v[1])) {
      c.bad(k, `debe ser [mín, máx] con mín < máx (es ${JSON.stringify(v)})`);
      return null;
    }
    return v;
  };
  const X = rng('x');
  const Y = rng('y');
  const Z = rng('z');
  (s.surfaces ?? []).forEach((sf, i) => {
    const f = `surfaces[${i}]`;
    c.color(`${f}.color`, sf.color);
    const F = c.fn(`${f}.expr`, sf.expr, ['x', 'y']);
    if (!F || !X || !Y || !Z) return;
    let ok = 0;
    for (const x of linspace(X[0], X[1], 20)) {
      for (const y of linspace(Y[0], Y[1], 20)) {
        const z = F([x, y], {});
        if (Number.isFinite(z) && z >= Z[0] && z <= Z[1]) ok++;
      }
    }
    if (ok < 0.05 * 400) c.bad(`${f}.expr`, `la superficie z = ${sf.expr} casi no cabe en la ventana z [${Z}]`);
  });
  (s.curves ?? []).forEach((cv, i) => {
    const f = `curves[${i}]`;
    c.color(`${f}.color`, cv.color);
    if (!isRange(cv.t) || !(cv.t[0] < cv.t[1])) c.bad(`${f}.t`, `debe ser [a, b] con a < b (es ${JSON.stringify(cv.t)})`);
    const fx = c.fn(`${f}.x`, cv.x, ['t']);
    const fy = c.fn(`${f}.y`, cv.y, ['t']);
    const fz = c.fn(`${f}.z`, cv.z, ['t']);
    if (!fx || !fy || !fz || !X || !Y || !Z || !isRange(cv.t) || !(cv.t[0] < cv.t[1])) return;
    let ok = 0;
    for (const t of linspace(cv.t[0], cv.t[1], SAMPLES)) {
      const [x, y, z] = [fx([t], {}), fy([t], {}), fz([t], {})];
      if ([x, y, z].every(Number.isFinite) && x >= X[0] && x <= X[1] && y >= Y[0] && y <= Y[1] && z >= Z[0] && z <= Z[1]) ok++;
    }
    if (ok < MIN_VISIBLE * SAMPLES) c.bad(f, 'la curva casi no cabe en la ventana');
  });
  const triple = (f: string, v: unknown): void => {
    if (!Array.isArray(v) || v.length !== 3 || !v.every(isNum)) {
      c.bad(f, `debe ser [x, y, z] con números finitos (es ${JSON.stringify(v)})`);
      return;
    }
    if (X && Y && Z && !(inside(v[0], X) && inside(v[1], Y) && inside(v[2], Z))) c.bad(f, `(${v.join(', ')}) queda fuera de la ventana`);
  };
  (s.vectors ?? []).forEach((v, i) => {
    c.color(`vectors[${i}].color`, v.color);
    c.label(`vectors[${i}].label`, v.label);
    triple(`vectors[${i}].from`, v.from);
    triple(`vectors[${i}].to`, v.to);
  });
  (s.points ?? []).forEach((p, i) => {
    c.color(`points[${i}].color`, p.color);
    c.label(`points[${i}].label`, p.label);
    triple(`points[${i}].at`, p.at);
  });
}

/* -------------------------------------------------------------------------- */
/*  API                                                                        */
/* -------------------------------------------------------------------------- */

export function validateFigure(fig: Figure, r: Reporter, path: string, params?: ExploreSpec['params']): void {
  if (!fig || typeof fig !== 'object') {
    r.add(path, 'la figura no es un objeto');
    return;
  }
  switch (fig.type) {
    case 'graph':
      return checkGraph(fig, r, path, params);
    case 'numberline':
      return checkNumberline(fig, r, path);
    case 'table':
      return checkTable(fig, r, path);
    case 'space':
      return checkSpace(fig, r, path);
    default:
      r.add(path, `tipo de figura desconocido «${String((fig as { type?: unknown }).type)}» (graph, numberline, table o space)`);
  }
}

export function validateExplore(ex: ExploreSpec, r: Reporter, path: string): void {
  if (!Array.isArray(ex.params) || ex.params.length === 0) {
    r.add(`${path}.params`, 'la exploración necesita al menos un parámetro (deslizador)');
    return;
  }
  const names = new Set<string>();
  ex.params.forEach((p, i) => {
    const f = `${path}.params[${i}]`;
    if (typeof p.name !== 'string' || !/^[A-Za-z](_[A-Za-z0-9]+)?$/.test(p.name)) {
      r.add(f, `nombre de parámetro inválido «${String(p.name)}»: debe ser UNA sola letra (el motor leería «du» como d·u); opcionalmente con subíndice, como «x_0»`);
    } else {
      if (['x', 'y', 't', 'e', 'i'].includes(p.name)) r.add(f, `el parámetro «${p.name}» choca con una variable o constante del motor`);
      if (names.has(p.name)) r.add(f, `parámetro «${p.name}» repetido`);
      names.add(p.name);
    }
    if (p.label !== undefined) r.text(`${f}.label`, p.label, 'latex');
    if (![p.min, p.max, p.step, p.value].every(isNum)) {
      r.add(f, 'min, max, step y value deben ser números finitos');
      return;
    }
    if (!(p.min < p.max)) r.add(f, `debe cumplirse min < max (min=${p.min}, max=${p.max})`);
    if (!(p.step > 0)) r.add(f, `step debe ser > 0 (es ${p.step})`);
    else if (p.step > p.max - p.min) r.add(f, `step (${p.step}) es mayor que el rango [${p.min}, ${p.max}]`);
    if (p.value < p.min || p.value > p.max) r.add(f, `value (${p.value}) queda fuera de [${p.min}, ${p.max}]`);
  });
  validateFigure(ex.graph, r, `${path}.graph`, ex.params);
  if (!ex.graph || ex.graph.type !== 'graph') r.add(`${path}.graph`, 'la gráfica de una exploración debe ser de tipo graph');
  const c = new FigCheck(r, `${path}`, ex.params);
  (ex.readouts ?? []).forEach((ro, i) => {
    const f = `readouts[${i}]`;
    r.text(`${path}.${f}.label`, ro.label);
    if (ro.decimals !== undefined && !(Number.isInteger(ro.decimals) && ro.decimals >= 0 && ro.decimals <= 8)) c.bad(`${f}.decimals`, `debe ser un entero entre 0 y 8 (es ${ro.decimals})`);
    const fn = c.fn(`${f}.expr`, ro.expr, []);
    if (fn && !Number.isFinite(fn([], c.initial))) c.bad(`${f}.expr`, `«${ro.expr}» no da un número finito con los valores iniciales de los parámetros`);
  });
  r.text(`${path}.prompt`, ex.prompt);
  if (typeof ex.prompt !== 'string' || ex.prompt.trim() === '') r.add(`${path}.prompt`, 'falta el texto «prompt» (qué debe intentar y observar el estudiante)');
}
