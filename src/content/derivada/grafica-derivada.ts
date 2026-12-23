/**
 * La gráfica de f y la de f′: relacionar el comportamiento de una función (sube, baja,
 * tangente horizontal) con el signo y los ceros de su derivada.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { ChoiceOption, ColorName, Figure, Level, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['ceros', 'signo', 'elegir-grafica', 'leer-pendiente'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Formas de función con sus puntos de giro                                   */
/* -------------------------------------------------------------------------- */

type Kind = 'parab' | 'cubic' | 'quartic';

interface Shape {
  kind: Kind;
  /** f(x), centrada verticalmente para verse en la ventana. */
  f: Poly;
  /** f′(x). */
  fp: Poly;
  /** Abscisas de los puntos con tangente horizontal, en orden creciente. */
  crit: number[];
}

const WX: [number, number] = [-4, 4];
const WY_F: [number, number] = [-6, 6];
const WY_D: [number, number] = [-8, 8];

const f1 = (n: number, d = 1): Frac => Frac.of(n, d);

/** Construye una forma al azar; `lim` acota las abscisas de los giros. */
function randomShape(rng: Rng, kind: Kind, lim = 3): Shape {
  for (let i = 0; i < 400; i++) {
    const sgn = rng.sign();
    if (kind === 'parab') {
      const p = rng.int(-lim, lim);
      const a = f1(sgn).mul(rng.pick([f1(1, 2), f1(1)]));
      const c = rng.int(-3, 3);
      const f = Poly.of(a, a.mul(-2 * p), a.mul(p * p).add(c));
      return { kind, f, fp: f.deriv(), crit: [p] };
    }
    const n = kind === 'cubic' ? 2 : 3;
    const roots = rng.distinctInts(n, -lim, lim).sort((x, y) => x - y);
    const minGap = 2;
    if (roots.some((v, k) => k > 0 && v - roots[k - 1] < minGap)) continue;
    const k = rng.pick([f1(1), f1(1, 2), f1(1, 3), f1(1, 4)]);
    const fp = Poly.fromRoots(roots, k.mul(sgn));
    const f0 = fp.integ();
    const vals = roots.map((x) => f0.eval(x));
    const hi = Math.max(...vals.map((v) => v.toNumber()));
    const lo = Math.min(...vals.map((v) => v.toNumber()));
    const c = -Math.round((hi + lo) / 2);
    const f = f0.add(c);
    const fv = roots.map((x) => f.eval(x).toNumber());
    if (fv.some((v) => Math.abs(v) > 5)) continue;
    // Cada giro debe notarse: extremos consecutivos separados al menos 1.2 unidades.
    if (fv.some((v, j) => j > 0 && Math.abs(v - fv[j - 1]) < 1.2)) continue;
    return { kind, f, fp, crit: roots };
  }
  throw new Error('grafica-derivada: no se pudo construir una forma');
}

/** Signo de f′ en cada región determinada por los puntos críticos (de izquierda a derecha). */
function regionSigns(s: Shape): (1 | -1)[] {
  const n = s.crit.length;
  const lead = s.fp.lead.sign() > 0 ? 1 : -1;
  return Array.from({ length: n + 1 }, (_, i) => ((n - i) % 2 === 0 ? lead : -lead) as 1 | -1);
}

/** Intervalo (sintaxis del motor) de la región `i`. */
function regionEx(crit: number[], i: number): string {
  const lo = i === 0 ? '-inf' : crit[i - 1];
  const hi = i === crit.length ? 'inf' : crit[i];
  return ex.interval(lo, hi);
}
function regionTex(crit: number[], i: number): string {
  const lo = i === 0 ? '-inf' : crit[i - 1];
  const hi = i === crit.length ? 'inf' : crit[i];
  return fmt.interval(lo, hi);
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

const COLOR_NAME: Record<string, string> = { azul: 'azul', naranja: 'naranja', verde: 'verde', rojo: 'roja', morado: 'morada' };

/** Describe en palabras cómo sube y baja un polinomio en la ventana (para el texto alternativo). */
function trend(p: Poly): string {
  const d = p.deriv();
  const segs: string[] = [];
  for (let x = WX[0]; x <= WX[1] + 1e-9; x += 0.05) {
    const v = d.evalNum(x);
    if (Math.abs(v) < 1e-9) continue;
    const s = v > 0 ? 'sube' : 'baja';
    if (segs[segs.length - 1] !== s) segs.push(s);
  }
  if (segs.length === 0) return 'es horizontal';
  if (segs.length === 1) return `siempre ${segs[0]}`;
  return `${segs[0]}, luego ${segs.slice(1).join(' y luego ')}`;
}

function curveAlt(p: Poly, color: ColorName, what = 'Curva'): string {
  return `${what} ${COLOR_NAME[color] ?? color} que, de izquierda a derecha, ${trend(p)}.`;
}

function plot(p: Poly, color: ColorName, y: [number, number], extra: Partial<Parameters<typeof graph>[0]> = {}, alt?: string): Figure {
  return graph({
    x: WX,
    y,
    fns: [{ expr: p.toExpr('x'), color }],
    alt: alt ?? curveAlt(p, color),
    ...extra,
  });
}

/** Figura de solución: f y f′ juntas con los giros marcados. */
function overlay(s: Shape): Figure {
  return graph({
    x: WX,
    y: WY_D,
    fns: [
      { expr: s.f.toExpr('x'), color: 'azul', label: r`f` },
      { expr: s.fp.toExpr('x'), color: 'naranja', label: r`f'` },
    ],
    vlines: s.crit.map((c) => ({ at: c, color: 'morado' as ColorName, dashed: true })),
    points: s.crit.map((c) => ({ x: c, y: 0, color: 'rojo' as ColorName })),
    alt: `Dos curvas: la azul es f y la naranja es su derivada. Rectas punteadas verticales marcan los puntos donde f tiene tangente horizontal; ahí la naranja cruza el eje horizontal.`,
  });
}

const kindText = (k: Kind): string => (k === 'parab' ? 'una parábola' : k === 'cubic' ? 'un polinomio de grado 3' : 'un polinomio de grado 4');

const listTex = (xs: number[]): string => xs.map((v) => `x = ${v}`).join(r`,\ `);

/* -------------------------------------------------------------------------- */
/*  Variante 1: dónde f′(x) = 0                                                */
/* -------------------------------------------------------------------------- */

function ceros(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? 'parab' : level === 2 ? 'cubic' : 'quartic';
  const s = randomShape(rng, kind);
  const n = s.crit.length;
  const tangents = s.crit.map((c) => ({
    from: [c - 0.8, s.f.evalNum(c)] as [number, number],
    to: [c + 0.8, s.f.evalNum(c)] as [number, number],
    color: 'naranja' as ColorName,
  }));
  const solFig = graph({
    x: WX,
    y: WY_F,
    fns: [{ expr: s.f.toExpr('x'), color: 'azul' }],
    segments: tangents,
    points: s.crit.map((c) => ({ x: c, y: s.f.evalNum(c), color: 'rojo' as ColorName })),
    alt: `La misma curva azul con una recta naranja horizontal tocándola en cada punto donde deja de subir y empieza a bajar, o al revés.`,
  });
  return {
    variant: 'ceros',
    statement: r`La figura muestra la gráfica de una función $f$ que es ${kindText(kind)}; todos sus puntos de giro están a la vista. ¿Para qué valores de $x$ se cumple $f'(x) = 0$? Escribe ${n === 1 ? 'el valor' : 'todos los valores separados por comas'}.`,
    figure: plot(s.f, 'azul', WY_F),
    answer: ans.set(s.crit, { label: 'x' }),
    oracle: { kind: 'roots', lhs: s.fp.toExpr('x'), rhs: '0' },
    seconds: level === 1 ? 35 : 55,
    hints: [
      r`$f'(x)$ es la pendiente de la recta tangente. ¿Cómo es esa recta cuando la pendiente vale $0$?`,
      r`Busca los puntos donde la curva deja de subir y empieza a bajar, o al revés, y lee su coordenada $x$.`,
    ],
    solution: [
      step(
        r`$f'(x)$ es la pendiente de la recta tangente en $x$. Vale $0$ cuando la tangente es **horizontal**: en la cima de una «colina» o en el fondo de un «valle», donde la curva cambia de subir a bajar o de bajar a subir.`,
      ),
      step(
        r`Localiza esos puntos en la gráfica y traza la tangente horizontal en cada uno.`,
        undefined,
        { prompt: r`¿Cuántos puntos de la gráfica tienen tangente horizontal?`, answer: ans.num(n) },
        solFig,
      ),
      step(r`Lee la coordenada $x$ de cada uno de esos puntos.`, listTex(s.crit)),
      step(r`En esos valores de $x$ la derivada se anula; en los demás, la curva sube o baja y $f'(x) \neq 0$.`, r`f'(x) = 0 \iff ${s.crit.map((v) => `x = ${v}`).join(r`\ \text{ o }\ `)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: signo de f′                                                    */
/* -------------------------------------------------------------------------- */

function signo(rng: Rng, level: Level): Problem {
  let kind: Kind = 'parab';
  if (level === 2) kind = 'cubic';
  if (level === 3) kind = rng.bool(0.6) ? 'quartic' : 'cubic';
  const s = randomShape(rng, kind);
  const signs = regionSigns(s);

  // Signo pedido: nivel 2 pide la región acotada (la del medio); nivel 3 con cúbica, las dos exteriores.
  let target: 1 | -1;
  if (kind === 'cubic' && level === 2) target = signs[1];
  else if (kind === 'cubic') target = (-signs[1]) as 1 | -1;
  else target = rng.sign();
  const idx = signs.map((sg, i) => (sg === target ? i : -1)).filter((i) => i >= 0);
  const value = idx.map((i) => regionEx(s.crit, i)).join(' U ');
  const valueTex = idx.map((i) => regionTex(s.crit, i)).join(r` \cup `);
  const word = target > 0 ? 'positiva' : 'negativa';
  const cmp = target > 0 ? '>' : '<';
  const upIdx = signs.map((sg, i) => (sg > 0 ? i : -1)).filter((i) => i >= 0);
  const downIdx = signs.map((sg, i) => (sg < 0 ? i : -1)).filter((i) => i >= 0);
  const upTex = upIdx.map((i) => regionTex(s.crit, i)).join(r` \cup `);
  const downTex = downIdx.map((i) => regionTex(s.crit, i)).join(r` \cup `);

  const shade = graph({
    x: WX,
    y: WY_F,
    fns: [{ expr: s.f.toExpr('x'), color: 'azul' }],
    vlines: s.crit.map((c) => ({ at: c, color: 'morado' as ColorName, dashed: true })),
    alt: `La curva azul con rectas verticales punteadas en los puntos de giro, que separan los tramos donde la curva sube de los tramos donde baja.`,
  });

  return {
    variant: 'signo',
    statement: r`La figura muestra la gráfica de una función $f$ que es ${kindText(kind)}; todos sus puntos de giro están a la vista. ¿En qué valores de $x$ la derivada es ${word}, es decir, $f'(x) ${cmp} 0$? Responde con notación de intervalos${kind === 'parab' ? ' (usa inf para «infinito»)' : kind === 'cubic' && level === 3 ? ' (usa U para la unión e inf para «infinito»)' : ' (usa U para la unión e inf para «infinito»)'}.`,
    figure: plot(s.f, 'azul', WY_F),
    answer: ans.interval(value),
    seconds: level === 1 ? 45 : 75,
    hints: [
      r`Donde la curva **sube** (al recorrerla de izquierda a derecha) la pendiente es positiva; donde **baja**, es negativa.`,
      r`Primero encuentra en qué valores de $x$ la curva cambia de subir a bajar o al revés: separan los intervalos.`,
    ],
    solution: [
      step(r`El signo de $f'(x)$ es el signo de la pendiente de la tangente: $f'(x) > 0$ donde $f$ **sube** y $f'(x) < 0$ donde $f$ **baja**.`),
      step(
        r`Encuentra los puntos de giro: ahí la tangente es horizontal y la derivada cambia de signo.`,
        listTex(s.crit),
        { prompt: r`¿En qué valores de $x$ cambia la curva de subir a bajar o de bajar a subir?`, answer: ans.set(s.crit, { label: 'x' }) },
        shade,
      ),
      step(
        r`Recorre la curva de izquierda a derecha: $f$ sube en $${upTex}$ y baja en $${downTex}$.`,
        r`f'(x) > 0 \text{ en } ${upTex}, \qquad f'(x) < 0 \text{ en } ${downTex}`,
      ),
      step(
        r`La derivada es ${word} donde $f$ ${target > 0 ? 'sube' : 'baja'}. Los extremos de los intervalos se dejan abiertos porque ahí $f'(x) = 0$, que no es ni positivo ni negativo.`,
        r`f'(x) ${cmp} 0 \iff x \in ${valueTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir la gráfica de f′ (o de f)                               */
/* -------------------------------------------------------------------------- */

function elegirGrafica(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? 'parab' : level === 2 ? 'cubic' : 'quartic';
  const s = randomShape(rng, kind, 2);
  const forward = rng.bool(); // true: dado f, elegir f′; false: dado f′, elegir f
  const delta = rng.pick([1, -1]);

  const opt = (p: Poly, color: ColorName, y: [number, number]): ChoiceOption => ({ figure: plot(p, color, y) });
  const shift = (p: Poly): Poly => p.compose(Poly.of(1, delta)); // p(x + delta)

  if (forward) {
    const options: ChoiceOption[] = [
      opt(s.fp, 'naranja', WY_D),
      opt(s.fp.neg(), 'naranja', WY_D),
      opt(s.f, 'naranja', WY_D),
      opt(shift(s.fp), 'naranja', WY_D),
    ];
    const first = s.crit[0];
    const leftUp = regionSigns(s)[0] > 0;
    return {
      variant: 'elegir-grafica',
      statement: r`La figura muestra la gráfica de $f$. ¿Cuál de las opciones es la gráfica de $f'$?`,
      figure: plot(s.f, 'azul', WY_F),
      answer: ans.choice(options, 0),
      seconds: 60,
      hints: [
        r`$f'(x) = 0$ donde $f$ tiene tangente horizontal: en esos valores de $x$, la gráfica de $f'$ debe cruzar el eje horizontal.`,
        r`Donde $f$ sube, $f'$ debe quedar arriba del eje; donde $f$ baja, debajo.`,
      ],
      solution: [
        step(
          r`La derivada es cero donde $f$ tiene tangente horizontal, así que la gráfica de $f'$ debe **cruzar el eje $x$** justo en esos puntos.`,
          listTex(s.crit),
          { prompt: r`¿En qué valores de $x$ debe cruzar el eje la gráfica de $f'$?`, answer: ans.set(s.crit, { label: 'x' }) },
          overlay(s),
        ),
        step(
          r`Revisa el signo: a la izquierda de $x = ${first}$ la curva $f$ ${leftUp ? 'sube' : 'baja'}, así que $f'$ debe ser ${leftUp ? 'positiva (arriba del eje)' : 'negativa (debajo del eje)'} ahí; y el signo se invierte cada vez que $f$ da la vuelta.`,
        ),
        step(
          r`Solo una opción cumple las dos condiciones. Las otras tres fallan: una tiene los signos invertidos, otra cruza el eje en valores equivocados y otra es la propia gráfica de $f$ (error común: creer que $f'$ se parece a $f$).`,
        ),
      ],
    };
  }

  const options: ChoiceOption[] = [
    opt(s.f, 'azul', WY_F),
    opt(s.f.neg(), 'azul', WY_F),
    opt(s.fp, 'azul', WY_F),
    opt(shift(s.f), 'azul', WY_F),
  ];
  const first = s.crit[0];
  const leftUp = regionSigns(s)[0] > 0;
  return {
    variant: 'elegir-grafica',
    statement: r`La figura muestra la gráfica de $f'$, la derivada de una función $f$. ¿Cuál de las opciones **podría** ser la gráfica de $f$?`,
    figure: plot(s.fp, 'naranja', WY_D),
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [
      r`Donde $f'$ vale $0$, la gráfica de $f$ debe tener tangente horizontal.`,
      r`Donde $f'$ está arriba del eje, $f$ sube; donde está debajo, $f$ baja.`,
    ],
    solution: [
      step(
        r`Los ceros de $f'$ son los puntos donde $f$ tiene tangente horizontal (cimas y valles). En la gráfica, $f'$ cruza el eje en:`,
        listTex(s.crit),
        { prompt: r`¿En qué valores de $x$ debe tener $f$ tangente horizontal?`, answer: ans.set(s.crit, { label: 'x' }) },
        overlay(s),
      ),
      step(
        r`Revisa el signo: a la izquierda de $x = ${first}$, $f'$ está ${leftUp ? 'arriba' : 'debajo'} del eje, así que $f$ ${leftUp ? 'sube' : 'baja'} ahí; y cambia de sentido en cada cero de $f'$.`,
      ),
      step(
        r`Solo una opción cumple las dos condiciones. Las otras tres fallan: una sube donde debería bajar, otra tiene sus giros en valores equivocados y otra es la propia gráfica de $f'$ (error común: confundir $f$ con $f'$). Recuerda que $f$ puede estar subida o bajada verticalmente: eso no cambia su derivada.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer la pendiente de f en la gráfica de f′                     */
/* -------------------------------------------------------------------------- */

function leerPendiente(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    let fp: Poly;
    if (level === 1) {
      const m = rng.pick([1, 2, -1, -2]);
      const p = rng.int(-2, 2);
      fp = Poly.of(m, -m * p);
    } else {
      const k = rng.sign();
      const [p, q] = rng.distinctInts(2, -3, 3).sort((x, y) => x - y);
      fp = Poly.fromRoots([p, q], k);
    }
    const count = level === 3 ? 2 : 1;
    const as = rng.distinctInts(count, -3, 3);
    const vals = as.map((a) => fp.eval(a).toNumber());
    if (vals.some((v) => v === 0 || Math.abs(v) > 7)) continue;
    if (level === 3 && Math.sign(vals[0]) === Math.sign(vals[1])) continue;
    const win: [number, number] = [-8, 8];
    const fig = graph({
      x: WX,
      y: win,
      fns: [{ expr: fp.toExpr('x'), color: 'naranja', label: r`f'` }],
      vlines: as.map((a) => ({ at: a, color: 'morado' as ColorName, dashed: true, label: r`x = ${a}` })),
      alt: `Gráfica naranja de la derivada f prima, con ${count === 1 ? 'una recta vertical punteada' : 'dos rectas verticales punteadas'} en los valores de equis que se piden.`,
    });
    const solFigs = as.map((a, j) =>
      graph({
        x: WX,
        y: win,
        fns: [{ expr: fp.toExpr('x'), color: 'naranja' }],
        vlines: [{ at: a, color: 'morado', dashed: true }],
        segments: [{ from: [a, 0], to: [a, vals[j]], color: 'rojo' }],
        points: [{ x: a, y: vals[j], color: 'rojo' }],
        alt: `La misma gráfica de f prima con un segmento rojo vertical desde el eje hasta la curva en equis igual a ${a}.`,
      }),
    );
    const trendAsk = (a: number, v: number): { prompt: string; answer: SimpleAnswer } => ({
      prompt: r`En $x = ${a}$, ¿la gráfica de $f$ sube o baja (al recorrerla de izquierda a derecha)?`,
      answer: ans.choice(['sube', 'baja', 'es horizontal'], v > 0 ? 0 : 1, { fixedOrder: true }),
    });
    if (count === 1) {
      const a = as[0];
      const v = vals[0];
      return {
        variant: 'leer-pendiente',
        statement: r`La gráfica muestra la **derivada** $f'$ de una función $f$. ¿Cuál es la pendiente de la recta tangente a la gráfica de $f$ en $x = ${a}$?`,
        figure: fig,
        answer: ans.num(v),
        oracle: { kind: 'value', expr: fp.toExpr('x'), at: { x: a } },
        seconds: 40,
        hints: [
          r`La pendiente de la tangente a $f$ en $x = ${a}$ es justamente $f'(${a})$.`,
          r`Ubica $x = ${a}$ en el eje horizontal y lee a qué altura está la gráfica de $f'$ ahí.`,
        ],
        solution: [
          step(r`La pendiente de la recta tangente a $f$ en $x = ${a}$ es $f'(${a})$: el valor de la derivada, es decir, la **altura** de la gráfica de $f'$ en ese $x$.`),
          step(r`Sube desde $x = ${a}$ hasta la curva naranja y lee la altura.`, r`f'(${a}) = ${v}`, undefined, solFigs[0]),
          step(
            r`La pendiente de la tangente a $f$ en $x = ${a}$ es $${v}$: ${v > 0 ? 'positiva, así que $f$ sube en ese punto' : 'negativa, así que $f$ baja en ese punto'}.`,
            undefined,
            trendAsk(a, v),
          ),
        ],
      };
    }
    const [a, b] = as;
    const [va, vb] = vals;
    return {
      variant: 'leer-pendiente',
      statement: r`La gráfica muestra la **derivada** $f'$ de una función $f$. Halla la pendiente de la recta tangente a la gráfica de $f$ en $x = ${a}$ y en $x = ${b}$.`,
      figure: fig,
      answer: ans.multi([
        [r`Pendiente en $x = ${a}$`, ans.num(va)],
        [r`Pendiente en $x = ${b}$`, ans.num(vb)],
      ]),
      oracle: [
        { kind: 'value', expr: fp.toExpr('x'), at: { x: a }, part: 0 },
        { kind: 'value', expr: fp.toExpr('x'), at: { x: b }, part: 1 },
      ],
      seconds: 70,
      hints: [
        r`La pendiente de la tangente a $f$ en un punto es el valor de $f'$ en ese $x$: la altura de la gráfica naranja.`,
        r`Si la gráfica de $f'$ está debajo del eje, la pendiente es negativa.`,
      ],
      solution: [
        step(r`La pendiente de la tangente a $f$ en $x = c$ es $f'(c)$: la **altura** de la gráfica de $f'$ en $x = c$ (positiva si está arriba del eje, negativa si está debajo).`),
        step(r`En $x = ${a}$, la gráfica de $f'$ está a altura $${va}$.`, r`f'(${a}) = ${va}`, { prompt: r`¿Qué altura tiene la gráfica de $f'$ en $x = ${a}$?`, answer: ans.num(va) }, solFigs[0]),
        step(r`En $x = ${b}$, la gráfica de $f'$ está a altura $${vb}$.`, r`f'(${b}) = ${vb}`, undefined, solFigs[1]),
        step(
          r`Las pendientes son $${va}$ y $${vb}$. Una es positiva y otra negativa: $f$ ${va > 0 ? `sube en $x = ${a}$ y baja en $x = ${b}$` : `baja en $x = ${a}$ y sube en $x = ${b}$`}.`,
        ),
      ],
    };
  }
  throw new Error('grafica-derivada/leer-pendiente: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/grafica-derivada',

  lesson: {
    intro: r`La derivada $f'(x)$ es la pendiente de la tangente a $f$ en cada $x$, así que su gráfica **cuenta la historia de la gráfica de $f$**: donde $f$ sube, $f'$ es positiva; donde baja, es negativa; y donde $f$ tiene una cima o un valle (tangente horizontal), $f'$ vale cero. Saber leer esta relación permite dibujar una a partir de la otra sin hacer ninguna cuenta.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{x^{3}}{3} - x$ y la curva \naranja{naranja} es su derivada $f'(x) = x^{2} - 1$. Recorre ambas de izquierda a derecha y compara:

- Para $x < -1$, la \azul{azul} **sube** y la \naranja{naranja} está **arriba** del eje: $f' > 0$.
- Entre $-1$ y $1$, la \azul{azul} **baja** y la \naranja{naranja} está **debajo** del eje: $f' < 0$.
- En $x = -1$ y $x = 1$ (rectas moradas), la \azul{azul} tiene tangente horizontal y la \naranja{naranja} **cruza el eje**: $f' = 0$.

La altura de la \naranja{naranja} en cada $x$ es la pendiente de la \azul{azul} en ese mismo $x$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 5],
            fns: [
              { expr: 'x^3/3 - x', color: 'azul', label: r`f` },
              { expr: 'x^2 - 1', color: 'naranja', label: r`f'` },
            ],
            vlines: [
              { at: -1, color: 'morado', dashed: true },
              { at: 1, color: 'morado', dashed: true },
            ],
            points: [
              { x: -1, y: 0, color: 'rojo' },
              { x: 1, y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul que sube hasta equis igual a menos uno, baja hasta equis igual a uno y vuelve a subir. Curva naranja en forma de parábola que cruza el eje horizontal justo en esos dos valores, está arriba del eje donde la azul sube y debajo donde baja.',
          }),
          caption: r`Los ceros de \naranja{$f'$} (puntos rojos) coinciden con las cimas y valles de \azul{$f$}.`,
        },
        {
          figure: table({
            headers: [r`Lo que hace \azul{$f$}`, r`Lo que dice \naranja{$f'$}`],
            rows: [
              [r`Sube (creciente)`, r`$f'(x) > 0$: su gráfica está arriba del eje $x$`],
              [r`Baja (decreciente)`, r`$f'(x) < 0$: su gráfica está debajo del eje $x$`],
              [r`Tangente horizontal (cima o valle)`, r`$f'(x) = 0$: su gráfica cruza o toca el eje $x$`],
              [r`Muy empinada`, r`$|f'(x)|$ grande: su gráfica está lejos del eje`],
            ],
            alt: 'Tabla de cuatro filas: si f sube, la derivada es positiva y está arriba del eje; si f baja, es negativa y está debajo; si f tiene tangente horizontal, la derivada vale cero y toca el eje; si f es muy empinada, la derivada está lejos del eje.',
          }),
          caption: r`Un diccionario para pasar de la gráfica de $f$ a la de $f'$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que recorres la gráfica de una función de izquierda a derecha, como si fueras en bicicleta. Si vas cuesta arriba, la pendiente es positiva, y entonces la derivada es positiva. Si vas cuesta abajo, la pendiente es negativa y la derivada también. ' +
        'En la cima de una colina y en el fondo de un valle, por un instante vas en plano: la tangente es horizontal y la derivada vale cero. ' +
        'Por eso, la gráfica de la derivada no es una copia de la curva original. Es otra función, cuyo valor en cada punto es la pendiente de la original en ese punto. ' +
        'Donde la original sube, la derivada está arriba del eje. Donde baja, está abajo. Y donde la original da la vuelta, la derivada cruza el eje. ' +
        'Además, mientras más empinada es la cuesta, más lejos del eje queda la derivada.',
      mnemonic: 'Sube, positiva. Baja, negativa. Da la vuelta, cero.',
      selfTalk: 'Describe en voz alta qué hace la derivada cuando la función sube, cuando baja y cuando llega a la cima de una colina.',
    },

    reading: {
      text: r`**Idea.** Si $f$ es derivable, $f'(x)$ es la pendiente de la recta tangente a la gráfica de $f$ en el punto de abscisa $x$. De ahí se obtiene el dictado entre ambas gráficas.

**Relaciones básicas.** En un intervalo:

1. Si $f'(x) > 0$, $f$ es creciente (su gráfica sube).
2. Si $f'(x) < 0$, $f$ es decreciente (su gráfica baja).
3. Si $f'(c) = 0$, la tangente en $x = c$ es horizontal.

**Procedimiento para esbozar $f'$ a partir de $f$.**

1. Marca los puntos de $f$ con tangente horizontal; ahí $f'$ cruza o toca el eje $x$.
2. Entre dos de esos puntos decide si $f$ sube o baja: $f'$ queda arriba o debajo del eje.
3. Más empinada la gráfica de $f$, mayor $|f'|$.

**Notas.**

- $f'(c) = 0$ no basta para tener un máximo o un mínimo: $f(x) = x^{3}$ tiene $f'(0) = 0$ y sin embargo sube a ambos lados.
- $f$ y $f + C$ tienen la misma derivada: subir o bajar la gráfica no cambia las pendientes.
- Un cero de $f$ no implica un cero de $f'$ (ni al revés): la derivada mira la pendiente, no la altura.`,
      terms: [
        { term: 'Tangente horizontal', def: r`Recta tangente de pendiente $0$; ocurre donde $f'(x) = 0$.` },
        { term: 'Función creciente', def: r`$f$ es creciente en un intervalo si su gráfica sube al avanzar hacia la derecha; allí $f' > 0$ (o $f' \geq 0$).` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$. La recta \verde{verde} es la tangente a \azul{$f$} en $x = a$, y el punto rojo sobre \naranja{$f'$} marca su pendiente. **Predice** antes de mover: cuando el punto rojo de la curva \naranja{naranja} esté arriba del eje, ¿la tangente subirá o bajará? Luego encuentra todos los valores de $a$ donde ese punto toca el eje $x$ y observa cómo es la recta verde en ellos. Por último, busca el valor de $a$ donde la tangente es más empinada hacia abajo: ¿qué altura tiene entonces la curva naranja?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2.5, max: 2.5, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [-3, 3],
          y: [-4, 6],
          fns: [
            { expr: 'x^3/3 - x', color: 'azul' },
            { expr: 'x^2 - 1', color: 'naranja' },
            { expr: '(a^3/3 - a) + (a^2 - 1)*(x - a)', color: 'verde' },
          ],
          vlines: [{ at: 'a', color: 'morado', dashed: true }],
          points: [
            { x: 'a', y: 'a^3/3 - a', color: 'rojo' },
            { x: 'a', y: 'a^2 - 1', color: 'rojo' },
          ],
          alt: 'Curva azul con una cima y un valle, curva naranja parabólica que es su derivada, una recta verde tangente a la azul en el valor elegido, una recta vertical punteada en ese valor y dos puntos rojos: uno sobre la azul y otro sobre la naranja.',
        }),
        readouts: [
          { label: r`Pendiente de la tangente a $f$: $f'(a)$`, expr: 'a^2 - 1', decimals: 2 },
          { label: r`Altura de $f$ en $x = a$`, expr: 'a^3/3 - a', decimals: 2 },
        ],
        prompt: r`La pendiente de la recta \verde{verde} es la altura del punto rojo sobre la curva \naranja{naranja}. Encuentra dónde esa altura es cero y cuándo es negativa.`,
      },
    },

    formulas: [
      r`f'(x) > 0 \Rightarrow f \text{ sube}`,
      r`f'(x) < 0 \Rightarrow f \text{ baja}`,
      r`f'(c) = 0 \Rightarrow \text{tangente horizontal en } x = c`,
      r`(f + C)' = f'`,
    ],

    mistakes: [
      {
        wrong: r`«$f$ es positiva en este intervalo, así que $f'$ también es positiva».`,
        right: r`«$f'$ es positiva donde $f$ **sube**, sin importar si $f$ es positiva o negativa».`,
        why: r`La derivada mide la pendiente, no la altura. Por ejemplo, $f(x) = -x^{2} + 4$ es positiva en $(-2, 2)$, pero para $x > 0$ baja, así que allí $f' < 0$.`,
      },
      {
        wrong: r`«$f'(x) = 0$ donde la gráfica de $f$ corta el eje $x$».`,
        right: r`«$f'(x) = 0$ donde $f$ tiene tangente horizontal (cima o valle)».`,
        why: r`Se confunde cruzar el eje con tener pendiente cero. Una curva puede cortar el eje inclinada, y puede tener tangente horizontal muy arriba o muy abajo del eje.`,
      },
      {
        wrong: r`«La gráfica de $f'$ tiene su máximo donde $f$ tiene su máximo».`,
        right: r`«$f$ tiene un máximo donde $f'$ **cruza el eje** de positiva a negativa».`,
        why: r`La altura de $f'$ es una pendiente. El punto más alto de $f$ es donde la pendiente pasa por cero (de subir a bajar), no donde la pendiente es grande.`,
      },
    ],

    realWorld: r`Si $f(t)$ es la distancia recorrida por un auto, la gráfica de $f'$ es la de su velocidad: sube cuando acelera y cruza el eje cuando se detiene. Lo mismo ocurre con cualquier curva de datos, como ventas o temperatura: la derivada dice cuándo crece y cuándo decrece.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'signo':
        return signo(rng, level);
      case 'elegir-grafica':
        return elegirGrafica(rng, level);
      case 'leer-pendiente':
        return leerPendiente(rng, level);
      default:
        return ceros(rng, level);
    }
  },
});
