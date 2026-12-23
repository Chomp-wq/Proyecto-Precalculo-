/**
 * Interpretar las gráficas de f′ y f″: deducir crecimiento, extremos y concavidad de f.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { ColorName, Figure, GraphArea, Level, Problem, Rng } from '@/core/types';
import { atX, eqList, factoredTex, fitLead, humps, legibleRoots, regions, regTex, signExpr, trendAlt, unionEx, unionTex, yWindow, type Region } from './_analisis-funciones-b';

const VARIANTS = ['crecimiento-fprima', 'extremos-fprima', 'concavidad-fsegunda', 'afirmaciones'] as const;
type Variant = (typeof VARIANTS)[number];

const WX: [number, number] = [-4, 4];

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Gráfica de un polinomio (la derivada f′ o la segunda derivada f″) con su rótulo. */
function derivFigure(p: Poly, color: ColorName, label: string, extra: Partial<Parameters<typeof graph>[0]> = {}): Figure {
  // La ventana se ajusta a las jorobas entre raíces, no a las colas: así se distingue el signo en cada tramo.
  const h = humps(p, p.rationalRoots().map((q) => q.toNumber()));
  const top = h.length ? Math.ceil(Math.max(3, 3 * Math.min(...h), 1.35 * Math.max(...h))) : 0;
  const y: [number, number] = top ? [-top, top] : yWindow([p], WX, 1.12, 3);
  return graph({
    x: WX,
    y,
    fns: [{ expr: p.toExpr('x'), color, label }],
    alt: `${trendAlt(p, color, WX, 'Gráfica')} Se muestra con cuadrícula para leer dónde corta el eje horizontal.`,
    ...extra,
  });
}

/** Regiones sombreadas entre la curva y el eje: positiva en `up`, negativa en `down`. */
function shade(p: Poly, regs: Region[], up: ColorName, down: ColorName): GraphArea[] {
  return regs.map((g) => ({
    expr: p.toExpr('x'),
    from: g.lo === '-inf' ? WX[0] : g.lo,
    to: g.hi === 'inf' ? WX[1] : g.hi,
    color: g.sign > 0 ? up : down,
  }));
}

/** Raíces simples (ordenadas) para un polinomio que se verá bien en la ventana. */
function pickRoots(rng: Rng, n: number): number[] {
  for (let i = 0; i < 200; i++) {
    const roots = rng.distinctInts(n, -3, 3).sort((a, b) => a - b);
    if (legibleRoots(roots)) return roots;
  }
  return n === 2 ? [-1, 2] : [-3, -1, 1, 3].slice(0, n);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: crecimiento y decrecimiento a partir de f′                     */
/* -------------------------------------------------------------------------- */

function crecimiento(rng: Rng, level: Level): Problem {
  const n = level === 1 ? rng.pick([1, 2]) : level === 2 ? rng.pick([2, 3]) : rng.pick([3, 4]);
  const roots = pickRoots(rng, n);
  const k = fitLead(rng, roots);
  const p = Poly.fromRoots(roots, k);
  const regs = regions(roots, k.sign() > 0 ? 1 : -1);
  const target: 1 | -1 = rng.bool() ? 1 : -1;
  const chosen = regs.filter((g) => g.sign === target);
  const other = regs.filter((g) => g.sign !== target);
  const word = target > 0 ? 'creciente' : 'decreciente';
  const fig = derivFigure(p, 'naranja', r`f'`, level === 1 ? { points: roots.map((x) => ({ x, y: 0, color: 'rojo' as ColorName })) } : {});
  const solFig = derivFigure(p, 'naranja', r`f'`, {
    areas: shade(p, regs, 'verde', 'rojo'),
    vlines: roots.map((x) => ({ at: x, color: 'morado' as ColorName, dashed: true })),
    points: roots.map((x) => ({ x, y: 0, color: 'rojo' as ColorName })),
  });
  const pos = regs.filter((g) => g.sign > 0);
  const neg = regs.filter((g) => g.sign < 0);
  return {
    variant: 'crecimiento-fprima',
    statement: r`La figura muestra la gráfica de $f'$, la derivada de una función $f$ (todos los cruces de $f'$ con el eje horizontal están a la vista). ¿En qué intervalos es $f$ **${word}**? Responde con intervalos abiertos, en notación de intervalos (usa U para la unión e inf para «infinito»).`,
    figure: fig,
    answer: ans.interval(unionEx(chosen)),
    oracle: { kind: 'sign', expr: signExpr(p), is: target > 0 ? '>0' : '<0' },
    seconds: level === 1 ? 45 : level === 2 ? 70 : 95,
    hints: [
      r`La gráfica es la de la **derivada**: donde $f'$ está arriba del eje horizontal, $f$ sube; donde está debajo, $f$ baja.`,
      r`Primero lee en qué valores de $x$ cruza $f'$ el eje horizontal: ellos separan los intervalos.`,
    ],
    solution: [
      step(
        r`La gráfica es la de $f'$, así que su **altura** es la pendiente de $f$: $f$ crece donde $f'(x) > 0$ (la curva está arriba del eje) y decrece donde $f'(x) < 0$ (abajo).`,
      ),
      step(
        r`Lee los valores de $x$ donde $f'$ cruza el eje horizontal: ahí $f'(x) = 0$ y puede cambiar el signo.`,
        eqList(roots),
        { prompt: r`¿En qué valores de $x$ corta $f'$ al eje horizontal?`, answer: ans.set(roots, { label: 'x' }) },
        solFig,
      ),
      step(
        r`Recorre la curva de izquierda a derecha y anota el signo en cada tramo: $f'$ es positiva (zona verde) en $${unionTex(pos)}$ y negativa (zona roja) en $${unionTex(neg)}$.`,
        r`f'(x) > 0 \text{ en } ${unionTex(pos)}, \qquad f'(x) < 0 \text{ en } ${unionTex(neg)}`,
      ),
      step(
        r`Por lo tanto $f$ es ${word} en $${unionTex(chosen)}$${other.length ? r` (y ${target > 0 ? 'decreciente' : 'creciente'} en $${unionTex(other)}$)` : ''}. Se escriben abiertos porque en los cruces la tangente es horizontal.`,
        r`f \text{ ${word} en } ${unionTex(chosen)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: extremos locales a partir de f′                                */
/* -------------------------------------------------------------------------- */

function extremos(rng: Rng, level: Level): Problem {
  let simple: number[];
  let dbl: number | null = null;
  if (level === 1) simple = pickRoots(rng, 2);
  else if (level === 2) simple = pickRoots(rng, 3);
  else {
    let all = [-3, -1, 2];
    dbl = 2;
    for (let i = 0; i < 200; i++) {
      const a = pickRoots(rng, 3);
      const d = rng.pick(a);
      if (!legibleRoots([...a, d])) continue;
      all = a;
      dbl = d;
      break;
    }
    simple = all.filter((c) => c !== dbl);
  }
  const roots = dbl === null ? simple : [...simple, dbl].sort((a, b) => a - b);
  const allRoots = dbl === null ? roots : [...simple, dbl, dbl];
  const k = fitLead(rng, allRoots);
  const p = Poly.fromRoots(allRoots, k);
  const regs = regions(simple, k.sign() > 0 ? 1 : -1);
  // simple[i] es máximo si f′ pasa de + a −.
  const maxs = simple.filter((_, i) => regs[i].sign > 0);
  const mins = simple.filter((_, i) => regs[i].sign < 0);
  const fig = derivFigure(p, 'naranja', r`f'`);
  const solFig = derivFigure(p, 'naranja', r`f'`, {
    points: [
      ...maxs.map((x) => ({ x, y: 0, color: 'rojo' as ColorName })),
      ...mins.map((x) => ({ x, y: 0, color: 'verde' as ColorName })),
      ...(dbl === null ? [] : [{ x: dbl, y: 0, color: 'morado' as ColorName }]),
    ],
    vlines: roots.map((x) => ({ at: x, color: 'gris' as ColorName, dashed: true })),
  });
  const touch = dbl === null ? '' : r` En $x = ${dbl}$ la gráfica solo **toca** el eje y regresa del mismo lado: $f'$ no cambia de signo, así que ahí $f$ no tiene máximo ni mínimo.`;
  return {
    variant: 'extremos-fprima',
    statement: r`La figura muestra la gráfica de $f'$, la derivada de una función $f$ (todos los cruces y contactos de $f'$ con el eje horizontal están a la vista). ¿En qué valores de $x$ tiene $f$ un máximo local y en cuáles un mínimo local? Si hay varios valores, sepáralos con comas.`,
    figure: fig,
    answer: ans.multi([
      [r`Máximo local`, ans.set(maxs, { label: 'x' })],
      [r`Mínimo local`, ans.set(mins, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: p.toExpr('x'), rhs: '0', part: 0 },
      { kind: 'roots', lhs: p.toExpr('x'), rhs: '0', part: 1 },
    ],
    seconds: level === 1 ? 55 : level === 2 ? 85 : 110,
    hints: [
      r`Un extremo local de $f$ ocurre donde $f'$ **cambia de signo**: de positiva a negativa (f pasa de subir a bajar) o de negativa a positiva.`,
      dbl === null
        ? r`Fíjate en cada cruce de $f'$ con el eje: si la curva baja al cruzar, $f$ tiene un máximo; si sube, un mínimo.`
        : r`Revisa cada punto donde $f'$ toca el eje: ¿la curva cruza de un lado al otro, o regresa del mismo lado?`,
    ],
    solution: [
      step(
        r`$f$ puede tener un extremo local donde $f'(x) = 0$, es decir, donde la gráfica de $f'$ toca o cruza el eje horizontal. Léelos.`,
        eqList(roots),
        { prompt: r`¿En qué valores de $x$ toca o cruza $f'$ el eje horizontal?`, answer: ans.set(roots, { label: 'x' }) },
        solFig,
      ),
      step(
        r`Un extremo exige que $f'$ **cambie de signo**. Si $f'$ pasa de positiva a negativa, $f$ pasa de subir a bajar: máximo local. Si pasa de negativa a positiva, $f$ pasa de bajar a subir: mínimo local.${touch}`,
      ),
      step(
        r`Clasifica cada cruce de izquierda a derecha.`,
        r`\text{máximo local en } ${maxs.length ? eqList(maxs) : r`\text{ninguno}`}, \qquad \text{mínimo local en } ${mins.length ? eqList(mins) : r`\text{ninguno}`}`,
      ),
      step(r`Máximo local en ${atX(maxs)} y mínimo local en ${atX(mins)}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: concavidad e inflexiones a partir de f″                        */
/* -------------------------------------------------------------------------- */

function concavidad(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 1 : level === 2 ? 2 : 3;
  const roots = pickRoots(rng, n);
  const k = fitLead(rng, roots);
  const p = Poly.fromRoots(roots, k);
  const regs = regions(roots, k.sign() > 0 ? 1 : -1);
  const up = regs.filter((g) => g.sign > 0);
  const down = regs.filter((g) => g.sign < 0);
  const fig = derivFigure(p, 'morado', r`f''`);
  const solFig = derivFigure(p, 'morado', r`f''`, {
    areas: shade(p, regs, 'azul', 'naranja'),
    points: roots.map((x) => ({ x, y: 0, color: 'rojo' as ColorName })),
    vlines: roots.map((x) => ({ at: x, color: 'gris' as ColorName, dashed: true })),
  });
  return {
    variant: 'concavidad-fsegunda',
    statement: r`La figura muestra la gráfica de $f''$, la segunda derivada de una función $f$ (todos sus cruces con el eje horizontal están a la vista). Halla los intervalos abiertos donde $f$ es cóncava hacia arriba y donde es cóncava hacia abajo, y los valores de $x$ donde hay puntos de inflexión. En los intervalos usa U para la unión e inf para «infinito».`,
    figure: fig,
    answer: ans.multi([
      [r`Cóncava hacia arriba`, ans.interval(unionEx(up))],
      [r`Cóncava hacia abajo`, ans.interval(unionEx(down))],
      [r`Puntos de inflexión`, ans.set(roots, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'sign', expr: signExpr(p), is: '>0', part: 0 },
      { kind: 'sign', expr: signExpr(p), is: '<0', part: 1 },
      { kind: 'roots', lhs: p.toExpr('x'), rhs: '0', part: 2 },
    ],
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`La **altura** de la gráfica de $f''$ da el signo de la curvatura: $f'' > 0$ (arriba del eje) significa cóncava hacia arriba; $f'' < 0$ (debajo del eje), cóncava hacia abajo.`,
      r`Un punto de inflexión es donde la concavidad **cambia**: busca los cruces de $f''$ con el eje donde el signo cambia.`,
    ],
    solution: [
      step(
        r`Con la gráfica de $f''$: donde está arriba del eje, $f'' > 0$ y $f$ es cóncava hacia arriba; donde está debajo, $f'' < 0$ y $f$ es cóncava hacia abajo.`,
      ),
      step(
        r`Lee los valores de $x$ donde $f''$ cruza el eje horizontal.`,
        eqList(roots),
        { prompt: r`¿En qué valores de $x$ cruza $f''$ el eje horizontal?`, answer: ans.set(roots, { label: 'x' }) },
        solFig,
      ),
      step(
        r`Anota el signo de $f''$ en cada tramo: positivo (zona azul) en $${unionTex(up)}$ y negativo (zona naranja) en $${unionTex(down)}$.`,
        r`f'' > 0 \text{ en } ${unionTex(up)}, \qquad f'' < 0 \text{ en } ${unionTex(down)}`,
      ),
      step(
        r`En cada cruce $f''$ cambia de signo, así que la concavidad cambia: hay un punto de inflexión en ${atX(roots)}.`,
        eqList(roots),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: afirmaciones sobre f a partir de la gráfica de f′              */
/* -------------------------------------------------------------------------- */

interface Cand {
  text: string;
  truth: boolean;
  reason: string;
}

/** Signo constante de `p` en el intervalo abierto (a, b): 1, −1 o 0 (cambia o se anula). */
function sgnOn(p: Poly, a: number | '-inf', b: number | 'inf'): -1 | 0 | 1 {
  const lo = a === '-inf' ? -60 : a;
  const hi = b === 'inf' ? 60 : b;
  let pos = 0;
  let neg = 0;
  for (let i = 1; i <= 60; i++) {
    const v = p.evalNum(lo + ((hi - lo) * i) / 61);
    if (v > 1e-9) pos++;
    else if (v < -1e-9) neg++;
  }
  return pos > 0 && neg === 0 ? 1 : neg > 0 && pos === 0 ? -1 : 0;
}

/** Cómo cambia el signo de `p` al cruzar c: 'pn' (+ a −), 'np' (− a +) o 'none'. */
function crossing(p: Poly, c: number): 'pn' | 'np' | 'none' {
  const l = p.evalNum(c - 0.01);
  const rr = p.evalNum(c + 0.01);
  return l > 0 && rr < 0 ? 'pn' : l < 0 && rr > 0 ? 'np' : 'none';
}

const ivTex = (a: number | Frac | '-inf', b: number | Frac | 'inf'): string => fmt.interval(a, b);

function buildCands(p: Poly, roots: number[]): Cand[] {
  const d = p.deriv();
  const out: Cand[] = [];
  const bounds: (number | '-inf' | 'inf')[] = ['-inf', ...roots, 'inf'];

  // Crecimiento y decrecimiento en los tramos entre raíces.
  for (let i = 0; i + 1 < bounds.length; i++) {
    const a = bounds[i] as number | '-inf';
    const b = bounds[i + 1] as number | 'inf';
    const s = sgnOn(p, a, b);
    for (const dir of ['inc', 'dec'] as const) {
      out.push({
        text: r`$f$ es ${dir === 'inc' ? 'creciente' : 'decreciente'} en $${ivTex(a, b)}$`,
        truth: dir === 'inc' ? s === 1 : s === -1,
        reason: r`En $${ivTex(a, b)}$ la gráfica de $f'$ está ${s > 0 ? 'arriba' : 'debajo'} del eje, así que $f$ ${s > 0 ? 'crece' : 'decrece'}.`,
      });
    }
  }
  // Extremos en cada raíz.
  for (const c of roots) {
    const cr = crossing(p, c);
    for (const t of ['max', 'min'] as const) {
      out.push({
        text: r`$f$ tiene un ${t === 'max' ? 'máximo' : 'mínimo'} local en $x = ${c}$`,
        truth: (t === 'max' && cr === 'pn') || (t === 'min' && cr === 'np'),
        reason: r`En $x = ${c}$, $f'$ pasa de ${cr === 'pn' ? 'positiva a negativa' : 'negativa a positiva'}: $f$ pasa de ${cr === 'pn' ? 'subir a bajar (máximo local)' : 'bajar a subir (mínimo local)'}.`,
      });
    }
  }
  // Inflexión: donde f″ = f′ derivada cambia de signo.
  const dRoots = d.rationalRoots().map((q) => q.toNumber()).filter((q) => crossing(d, q) !== 'none');
  for (const c of dRoots) {
    out.push({
      text: r`$f$ tiene un punto de inflexión en $x = ${fmt.num(Frac.of(Math.round(c * 2), 2))}$`,
      truth: true,
      reason: r`La gráfica de $f'$ cambia de ${crossing(d, c) === 'pn' ? 'subir a bajar' : 'bajar a subir'} en $x = ${fmt.num(Frac.of(Math.round(c * 2), 2))}$ (su pendiente, $f''$, cambia de signo): ahí $f$ cambia de concavidad.`,
    });
  }
  for (const c of roots) {
    if (dRoots.some((q) => Math.abs(q - c) < 1e-9)) continue;
    out.push({
      text: r`$f$ tiene un punto de inflexión en $x = ${c}$`,
      truth: false,
      reason: r`En $x = ${c}$ la gráfica de $f'$ cruza el eje, pero sigue ${d.evalNum(c) > 0 ? 'subiendo' : 'bajando'}: $f''(${c}) \neq 0$ y la concavidad de $f$ no cambia. Cruzar el eje indica un extremo de $f$, no una inflexión.`,
    });
  }
  // Concavidad: a cada lado de cada raíz de f″ y en los tramos entre raíces de f′.
  const cb: (number | '-inf' | 'inf')[] = ['-inf', ...dRoots, 'inf'];
  for (let i = 0; i + 1 < cb.length; i++) {
    const a = cb[i] as number | '-inf';
    const b = cb[i + 1] as number | 'inf';
    const s = sgnOn(d, a, b);
    for (const dir of ['up', 'down'] as const) {
      out.push({
        text: r`$f$ es cóncava hacia ${dir === 'up' ? 'arriba' : 'abajo'} en $${ivTex(typeof a === 'number' ? Frac.of(Math.round(a * 2), 2) : a, typeof b === 'number' ? Frac.of(Math.round(b * 2), 2) : b)}$`,
        truth: dir === 'up' ? s === 1 : s === -1,
        reason: r`En ese intervalo la gráfica de $f'$ está ${s > 0 ? 'subiendo' : 'bajando'}: su pendiente, $f''$, es ${s > 0 ? 'positiva' : 'negativa'} y $f$ es cóncava hacia ${s > 0 ? 'arriba' : 'abajo'}.`,
      });
    }
  }
  // Trampa clásica: «f′ negativa ⇒ cóncava hacia abajo», aplicada a un tramo donde f′ es negativa y la concavidad cambia.
  if (roots.length >= 2 && dRoots.length) {
    const a = roots[0];
    const b = roots[1];
    if (dRoots.some((q) => q > a && q < b)) {
      out.push({
        text: r`$f$ es cóncava hacia ${p.evalNum((a + b) / 2) < 0 ? 'abajo' : 'arriba'} en $${ivTex(a, b)}$`,
        truth: false,
        reason: r`En $${ivTex(a, b)}$ la gráfica de $f'$ primero ${p.evalNum((a + b) / 2) < 0 ? 'baja y luego sube' : 'sube y luego baja'}: la concavidad de $f$ cambia dentro del intervalo. El signo de $f'$ dice si $f$ sube o baja, no cómo se curva.`,
      });
    }
  }
  // Sin duplicados de texto.
  const seen = new Set<string>();
  return out.filter((c) => (seen.has(c.text) ? false : (seen.add(c.text), true)));
}

function afirmaciones(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 1 : 2;
  let roots: number[] = pickRoots(rng, n);
  for (let i = 0; i < 100; i++) {
    roots = pickRoots(rng, n);
    // Nivel 2: vértice entero (raíces de igual paridad); nivel 3: casi siempre a la mitad entre dos enteros.
    if (level === 2 && (roots[0] + roots[1]) % 2 !== 0) continue;
    if (level === 3 && (roots[0] + roots[1]) % 2 === 0 && rng.bool(0.7)) continue;
    break;
  }
  const k = fitLead(rng, roots);
  const p = Poly.fromRoots(roots, k);
  const d = p.deriv();
  const cands = buildCands(p, roots);
  const trues = rng.shuffle(cands.filter((c) => c.truth));
  const falses = rng.shuffle(cands.filter((c) => !c.truth));
  const nTrue = Math.min(trues.length, level === 3 ? rng.pick([2, 3]) : 2);
  const chosen = rng.shuffle([...trues.slice(0, nTrue), ...falses.slice(0, 5 - nTrue)]);
  const correct = chosen.map((c, i) => (c.truth ? i : -1)).filter((i) => i >= 0);
  const fig = derivFigure(p, 'naranja', r`f'`);
  const vertex = d.rationalRoots();
  const concText =
    n === 1
      ? r`la gráfica de $f'$ es una recta que ${k.sign() > 0 ? 'sube' : 'baja'}: su pendiente $f''$ es ${k.sign() > 0 ? 'positiva' : 'negativa'} en todas partes, así que no hay inflexiones.`
      : r`la gráfica de $f'$ cambia de ${k.sign() > 0 ? 'bajar a subir' : 'subir a bajar'} en su vértice, $x = ${fmt.num(vertex[0])}$ (a la mitad entre los dos cruces): ahí $f''$ cambia de signo.`;
  return {
    variant: 'afirmaciones',
    statement: r`La figura muestra la gráfica de $f'$, la derivada de una función $f$ (todos los cruces de $f'$ con el eje horizontal están a la vista). Selecciona **todas** las afirmaciones verdaderas sobre $f$.`,
    figure: fig,
    answer: ans.multichoice(chosen.map((c) => c.text), correct),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`La **altura** de la gráfica de $f'$ dice si $f$ sube (arriba del eje) o baja (debajo). Los cruces con el eje son los posibles extremos de $f$.`,
      r`La **pendiente** de la gráfica de $f'$ es $f''$: si $f'$ sube, $f$ es cóncava hacia arriba; si $f'$ baja, hacia abajo. Donde $f'$ cambia entre subir y bajar, $f$ tiene un punto de inflexión.`,
    ],
    solution: [
      step(
        r`Lee los valores de $x$ donde $f'$ cruza el eje horizontal: son los candidatos a extremo de $f$.`,
        eqList(roots),
        { prompt: r`¿En qué valores de $x$ cruza $f'$ el eje horizontal?`, answer: ans.set(roots, { label: 'x' }) },
      ),
      step(r`Para la concavidad mira la **pendiente** de $f'$ (es $f''$): ${concText}`),
      ...chosen.map((c) => step(r`${c.truth ? '**Verdadera.**' : '**Falsa.**'} ${c.text}. ${c.reason}`)),
      step(r`En resumen, son verdaderas: ${fmt.list(chosen.filter((c) => c.truth).map((c) => c.text.charAt(0).toLowerCase() + c.text.slice(1)))}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/graficas-derivadas',

  lesson: {
    intro: r`La gráfica de $f'$ es un mapa de lo que hace $f$, aunque no veas $f$. Su **altura** dice si $f$ sube (arriba del eje) o baja (debajo), y donde cruza el eje, $f$ tiene tangente horizontal. Su **pendiente**, que es $f''$, dice cómo se curva $f$. Leer ambas cosas te permite reconstruir el comportamiento de una función sin su fórmula.`,

    visual: {
      text: r`Empieza por la curva naranja, la gráfica de $f'(x) = x^{2} - 1$. Donde está \verde{arriba del eje}, $f'>0$ y la función $f$ sube; donde está \rojo{debajo}, $f'<0$ y $f$ baja. En $x=-1$ y en $x=1$ la naranja cruza el eje: ahí $f$ tiene tangente horizontal.

$$f'(x) > 0 \;\Rightarrow\; f \text{ sube (\verde{verde})}, \qquad f'(x) < 0 \;\Rightarrow\; f \text{ baja (\rojo{rojo})}$$

La segunda figura es $f(x) = \frac{x^{3}}{3} - x$ con los mismos colores. En la tercera, mira la pendiente de $f'$: para $x<0$ la naranja baja, así que $f''<0$ y $f$ es \naranja{cóncava hacia abajo}; para $x>0$ sube, $f''>0$ y $f$ es \azul{cóncava hacia arriba}.`,
      figures: [
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-2, 5.5],
            fns: [{ expr: 'x^2 - 1', color: 'naranja', label: r`f'` }],
            areas: [
              { expr: 'x^2 - 1', from: -2.5, to: -1, color: 'verde' },
              { expr: 'x^2 - 1', from: -1, to: 1, color: 'rojo' },
              { expr: 'x^2 - 1', from: 1, to: 2.5, color: 'verde' },
            ],
            points: [
              { x: -1, y: 0, color: 'morado' },
              { x: 1, y: 0, color: 'morado' },
            ],
            alt: `Parábola naranja que se abre hacia arriba y corta el eje horizontal en menos uno y en uno. Las zonas entre la curva y el eje son verdes donde la curva está arriba del eje y roja entre menos uno y uno, donde está abajo.`,
          }),
          caption: r`\verde{Verde}: $f'>0$ y $f$ sube. \rojo{Rojo}: $f'<0$ y $f$ baja. Los puntos morados son los ceros de $f'$.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-2, 5.5],
            fns: [
              { expr: 'x^3/3 - x', color: 'verde', domain: [-2.5, -1] },
              { expr: 'x^3/3 - x', color: 'rojo', domain: [-1, 1] },
              { expr: 'x^3/3 - x', color: 'verde', domain: [1, 2.5] },
            ],
            points: [
              { x: -1, y: '2/3', color: 'morado', label: r`\text{máx.}` },
              { x: 1, y: '-2/3', color: 'morado', label: r`\text{mín.}` },
            ],
            alt: `Curva de la función f: sube en verde hasta una cima en menos uno, baja en rojo hasta un valle en uno y vuelve a subir en verde.`,
          }),
          caption: r`$f$ sube en \verde{verde} y baja en \rojo{rojo}. En $x=-1$, $f'$ pasa de positiva a negativa: máximo. En $x=1$, de negativa a positiva: mínimo.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-2, 5.5],
            fns: [
              { expr: 'x^3/3 - x', color: 'naranja', domain: [-2.5, 0] },
              { expr: 'x^3/3 - x', color: 'azul', domain: [0, 2.5] },
            ],
            points: [{ x: 0, y: 0, color: 'morado', label: r`\text{inflexión}` }],
            alt: `La misma curva f: la parte izquierda, naranja, se abre hacia abajo; la parte derecha, azul, se abre hacia arriba. Un punto morado en el origen marca el cambio de curvatura.`,
          }),
          caption: r`\naranja{Cóncava hacia abajo} ($f''<0$) a la izquierda y \azul{cóncava hacia arriba} ($f''>0$) a la derecha. En $x=0$, $f'$ deja de bajar y empieza a subir: inflexión.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que no puedes ver la función, pero sí la gráfica de su derivada. ¿Qué puedes saber? Muchísimo. Primero, la altura. Donde la derivada queda por encima del eje horizontal, la función original sube. Donde queda por debajo, la función baja. Y cada vez que la derivada cruza el eje, la función se detiene un instante: tiene tangente horizontal. ' +
        'Si la derivada pasa de positiva a negativa, la función pasa de subir a bajar: es un máximo. Si pasa de negativa a positiva, es un mínimo. ' +
        'Ahora la curvatura. Para eso no mires la altura de la derivada, sino su pendiente. Si la derivada va subiendo, la función se abre hacia arriba. Si la derivada va bajando, se abre hacia abajo. ' +
        'Y donde la derivada cambia de subir a bajar, o al revés, la función cambia de curvatura: ahí hay un punto de inflexión.',
      mnemonic: 'La altura de la derivada manda sobre subir o bajar; su pendiente manda sobre la curvatura.',
      selfTalk: 'Si la gráfica de la derivada está por debajo del eje pero va subiendo, ¿la función original sube o baja? ¿Cómo se curva? Explícalo en voz alta.',
    },

    reading: {
      text: r`**Idea central.** La gráfica de $f'$ codifica el comportamiento de $f$:

- **Crecimiento.** Si $f'(x) > 0$ en un intervalo, $f$ es creciente ahí; si $f'(x) < 0$, es decreciente.
- **Extremos locales.** Un máximo (mínimo) local de $f$ ocurre en un cero de $f'$ donde $f'$ cambia de positiva a negativa (de negativa a positiva). Si $f'$ toca el eje sin cambiar de signo, no hay extremo.
- **Concavidad.** $f''$ es la pendiente de $f'$. Si $f'$ es creciente en un intervalo, $f'' > 0$ y $f$ es cóncava hacia arriba; si $f'$ es decreciente, $f'' < 0$ y $f$ es cóncava hacia abajo.
- **Inflexión.** Hay punto de inflexión donde $f'$ pasa de creciente a decreciente o al revés (un máximo o mínimo local de $f'$), pues ahí $f''$ cambia de signo.

**Procedimiento al leer la gráfica de $f'$.**

1. Localiza los cruces con el eje horizontal.
2. Anota el signo de $f'$ en cada tramo: crecimiento de $f$.
3. Decide en cada cruce si el signo cambia: extremos de $f$.
4. Observa dónde sube o baja $f'$: concavidad de $f$ y sus inflexiones.

Si te dan la gráfica de $f''$, el signo de $f''$ da directamente la concavidad de $f$, y los cruces donde cambia el signo son los puntos de inflexión.`,
      terms: [
        { term: 'Cóncava hacia arriba', def: r`$f$ se abre como un valle en un intervalo: $f'' > 0$ y $f'$ es creciente.` },
        { term: 'Cóncava hacia abajo', def: r`$f$ se abre como una cima en un intervalo: $f'' < 0$ y $f'$ es decreciente.` },
        { term: 'Punto de inflexión', def: r`Punto de $f$ donde cambia la concavidad: $f''$ cambia de signo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $h$: la curva naranja es $f'(x) = a(x^{2} - h^{2})$ y la azul es una función $f$ con esa derivada. Antes de cada cambio, **predice** dónde la azul subirá y dónde bajará mirando solo la naranja. Verifica: ¿qué le pasa a la azul justo en los cruces de la naranja con el eje? Cambia el signo de $a$ y anota qué se invierte. Por último, mira el vértice de la naranja (en $x=0$): ¿qué cambia en la azul en ese valor de $x$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -1, max: 1, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: 0.5, max: 2.5, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-12, 12],
          fns: [
            { expr: 'a*(x^2 - h^2)', color: 'naranja', label: r`f'` },
            { expr: 'a*(x^3/3 - h^2*x)', color: 'azul', label: r`f` },
          ],
          points: [
            { x: 'h', y: 0, color: 'rojo' },
            { x: '-h', y: 0, color: 'rojo' },
            { x: 'h', y: '-2*a*h^3/3', color: 'verde' },
            { x: '-h', y: '2*a*h^3/3', color: 'verde' },
          ],
          alt: `Dos curvas: la naranja es una parábola, la derivada, y la azul es una función cúbica. Los puntos rojos están en los cruces de la naranja con el eje horizontal; los verdes, en los puntos de la azul con esos mismos valores de equis.`,
        }),
        readouts: [
          { label: r`Ceros de $f'$: $x = \pm h$, con $h$ =`, expr: 'h', decimals: 1 },
          { label: r`Valor de $f'(0)$`, expr: '-a*h^2', decimals: 2 },
        ],
        prompt: r`Los puntos \rojo{rojos} son los ceros de $f'$; los \verde{verdes} son los puntos de $f$ con la misma $x$ (sus extremos locales). Compara el signo de $a$ con quién es máximo y quién mínimo.`,
      },
    },

    formulas: [
      r`f'(x) > 0 \text{ en } I \;\Rightarrow\; f \text{ creciente en } I \qquad f'(x) < 0 \text{ en } I \;\Rightarrow\; f \text{ decreciente en } I`,
      r`f' \text{ cambia de } + \text{ a } - \text{ en } c \;\Rightarrow\; \text{máximo local en } c`,
      r`f' \text{ cambia de } - \text{ a } + \text{ en } c \;\Rightarrow\; \text{mínimo local en } c`,
      r`f'' > 0 \;\Rightarrow\; f \text{ cóncava hacia arriba} \qquad f'' < 0 \;\Rightarrow\; f \text{ cóncava hacia abajo}`,
    ],

    mistakes: [
      {
        wrong: r`«$f'$ está debajo del eje, así que $f$ es cóncava hacia abajo.»`,
        right: r`$f'<0$ significa que $f$ **decrece**; la concavidad depende de $f''$, la pendiente de $f'$.`,
        why: r`Se mezclan dos niveles: el signo de $f'$ dice si $f$ sube o baja, y el signo de $f''$ dice cómo se curva. Una función puede bajar y estar cóncava hacia arriba, como $\frac{1}{x}$ para $x > 0$.`,
      },
      {
        wrong: r`«$f'$ tiene un máximo en $x = 2$, así que $f$ tiene un máximo en $x = 2$.»`,
        right: r`Un máximo de $f'$ indica una **inflexión** de $f$; los extremos de $f$ están en los **ceros** de $f'$.`,
        why: r`Hay que fijarse en qué cosa se lee de la gráfica: su altura cero (extremos de $f$) o su cima/valle (inflexión de $f$).`,
      },
      {
        wrong: r`«$f'$ toca el eje en $x = c$, así que $f$ tiene un extremo en $c$.»`,
        right: r`Hay extremo solo si $f'$ **cambia de signo** en $c$.`,
        why: r`Si $f'$ toca el eje y regresa del mismo lado, $f$ sigue subiendo (o bajando) a ambos lados: la tangente es horizontal un instante, pero no hay cima ni valle.`,
      },
    ],

    realWorld: r`Si la gráfica muestra la velocidad de un auto, esa gráfica es $f'$ de la posición: cuando cruza el eje el auto se detiene y da la vuelta, y su pendiente es la aceleración.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'extremos-fprima':
        return extremos(rng, level);
      case 'concavidad-fsegunda':
        return concavidad(rng, level);
      case 'afirmaciones':
        return afirmaciones(rng, level);
      default:
        return crecimiento(rng, level);
    }
  },
});
