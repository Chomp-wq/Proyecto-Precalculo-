/**
 * Tasa de cambio promedio de una función en un intervalo, e interpretación como pendiente de la secante.
 */
import { defineTopic, r, ans, step, fmt, graph, table, capitalize, Frac, Poly, ex } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { WIN_X, niceY, randComp, shapeGraph, valueAt, type Shape } from './_funciones-b';

const VARIANTS = ['formula', 'tabla', 'grafica', 'interpretar'] as const;
type Variant = (typeof VARIANTS)[number];

const P = (x: number): string => (x <= 0 ? `(${x})` : `${x}`);

/* -------------------------------------------------------------------------- */
/*  Familias de funciones                                                      */
/* -------------------------------------------------------------------------- */

interface Fn {
  /** Lado derecho de f(x) = … en LaTeX. */
  tex: string;
  /** Expresión del motor con la variable `v`. */
  exOf(v: string): string;
  /** f(x) con el valor ya sustituido, en LaTeX. */
  sub(x: number): string;
  at(x: number): Frac;
  /** Intervalo [a, b] válido para esta función, ya elegido. */
  a: number;
  b: number;
}

const lead = (c: number): string => (c === 1 ? '' : c === -1 ? '-' : `${c}`);

function polyFn(coefs: (number | Frac)[], a: number, b: number): Fn {
  const p = Poly.of(...coefs);
  const deg = p.degree;
  const cs = coefs.map((c) => (c instanceof Frac ? c : Frac.of(c)));
  return {
    tex: p.toLatex('x'),
    exOf: (v) => p.toExpr(v),
    sub: (x) =>
      fmt.terms(
        cs.map((c, i) => {
          const k = deg - i;
          const base = c.sign() < 0 && k > 0 ? `(${x})` : P(x);
          return [c, k === 0 ? '' : k === 1 ? base : `${base}^{${k}}`] as [Frac, string];
        }),
      ),
    at: (x) => p.eval(x),
    a,
    b,
  };
}

function sqrtFn(c: number, k: number, a: number, b: number): Fn {
  return {
    tex: `${lead(c)}\\sqrt{${fmt.terms([[1, 'x'], [k, '']])}}`,
    exOf: (v) => `${lead(c)}sqrt(${ex.terms([[1, v], [k, '']])})`,
    sub: (x) => `${lead(c)}\\sqrt{${fmt.terms([[1, P(x)], [k, '']])}}`,
    at: (x) => Frac.of(c * Math.round(Math.sqrt(x + k))),
    a,
    b,
  };
}

function recipFn(c: number, a: number, b: number): Fn {
  return {
    tex: `\\frac{${c}}{x}`,
    exOf: (v) => `(${c})/${v}`,
    sub: (x) => `\\frac{${c}}{${x}}`,
    at: (x) => Frac.of(c, x),
    a,
    b,
  };
}

function pickFn(rng: Rng, level: Level): Fn {
  for (let t = 0; t < 200; t++) {
    let f: Fn;
    const kind = level === 1 ? 'quad' : level === 2 ? rng.pick(['quad', 'quad', 'cubic', 'sqrt']) : rng.pick(['recip', 'sqrt', 'quadFrac', 'cubic']);
    if (kind === 'quad') {
      const a0 = level === 1 ? rng.int(0, 3) : rng.int(-3, 2);
      const w = level === 1 ? rng.int(1, 3) : rng.int(2, 4);
      f = polyFn([rng.pick([1, 1, 2, -1]), rng.int(-4, 4), rng.int(-5, 5)], a0, a0 + w);
    } else if (kind === 'quadFrac') {
      const a0 = rng.int(-3, 2);
      f = polyFn([Frac.of(rng.pick([1, -1]), 2), rng.int(-3, 3), rng.int(-4, 4)], a0, a0 + rng.int(2, 4));
    } else if (kind === 'cubic') {
      const a0 = level === 2 ? rng.int(0, 2) : rng.int(-3, 1);
      f = polyFn([rng.pick([1, 1, -1, 2]), 0, rng.int(-3, 3), rng.int(-4, 4)], a0, a0 + rng.int(1, 3));
    } else if (kind === 'sqrt') {
      const s0 = rng.int(0, 2);
      const s1 = s0 + rng.int(1, 3);
      const k = rng.int(-3, 4);
      const c = level === 3 ? rng.pick([2, 3, -1, -2]) : rng.pick([1, 1, 2]);
      f = sqrtFn(c, k, s0 * s0 - k, s1 * s1 - k);
    } else {
      const sg = rng.pick([1, -1]);
      const a0 = rng.int(1, 4);
      const b0 = a0 + rng.int(1, 4);
      const c = rng.intNZ(-6, 6);
      f = recipFn(c, sg === 1 ? a0 : -b0, sg === 1 ? b0 : -a0);
    }
    const rate = f.at(f.b).sub(f.at(f.a)).div(f.b - f.a);
    if (rate.isZero()) continue;
    if (level === 1 && rate.isInt() === false) continue;
    return f;
  }
  return polyFn([1, 0, 0], 1, 3);
}


const dirVerb = (m: Frac): string => (m.sign() > 0 ? 'sube' : 'baja');

/* -------------------------------------------------------------------------- */
/*  Variante 1: a partir de la fórmula                                         */
/* -------------------------------------------------------------------------- */

function formula(rng: Rng, level: Level): Problem {
  const f = pickFn(rng, level);
  const { a, b } = f;
  const fa = f.at(a);
  const fb = f.at(b);
  const dy = fb.sub(fa);
  const dx = b - a;
  const m = dy.div(dx);
  const U = 'u';
  const W = 'w';
  return {
    variant: 'formula',
    statement: r`Calcula la tasa de cambio promedio de $f(x) = ${f.tex}$ en el intervalo $[${a}, ${b}]$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(m.n, m.d),
    oracle: { kind: 'value', expr: `((${f.exOf(W)}) - (${f.exOf(U)}))/(${W} - ${U})`, at: { [U]: a, [W]: b } },
    seconds: level === 3 ? 120 : 80,
    hints: [
      r`La tasa de cambio promedio en $[a, b]$ es $\frac{f(b) - f(a)}{b - a}$. Empieza evaluando $f$ en los dos extremos del intervalo.`,
      r`Resta en el mismo orden arriba y abajo: valor final menos valor inicial, y $b - a$.`,
    ],
    solution: [
      step(
        r`La tasa de cambio promedio de $f$ en $[a, b]$ es el cambio de $f$ dividido entre el cambio de $x$. Aquí $a = ${a}$ y $b = ${b}$.`,
        r`\frac{f(${b}) - f(${a})}{${b} - ${fmt.paren(a)}}`,
      ),
      step(
        r`Evalúa $f$ en el extremo izquierdo.`,
        r`f(${a}) = ${f.sub(a)} = ${fmt.num(fa)}`,
        { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fa.n, fa.d) },
      ),
      step(
        r`Evalúa $f$ en el extremo derecho.`,
        r`f(${b}) = ${f.sub(b)} = ${fmt.num(fb)}`,
        { prompt: r`¿Cuánto vale $f(${b})$?`, answer: ans.frac(fb.n, fb.d) },
      ),
      step(
        r`Sustituye y simplifica: cambio de $f$ entre cambio de $x$.`,
        dx === 1
          ? r`${fmt.num(fb)} - ${fmt.paren(fa)} = ${fmt.num(m)}`
          : r`\frac{${fmt.num(fb)} - ${fmt.paren(fa)}}{${dx}} = \frac{${fmt.num(dy)}}{${dx}} = ${fmt.num(m)}`,
      ),
      step(
        r`Interpretación: $m = ${fmt.num(m)}$ es la pendiente de la recta secante que une $(${a}, f(${a}))$ y $(${b}, f(${b}))$. En promedio, en este intervalo la gráfica ${dirVerb(m)} $${fmt.num(m.abs())}$ por cada unidad que avanza $x$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Contextos aplicados                                                        */
/* -------------------------------------------------------------------------- */

interface Ctx {
  sym: string;
  v: string;
  noun: string;
  detail: string;
  when: string;
  head: [string, string];
  subj: string;
  q: string;
  q1: string;
  t: string;
  unit: string;
}

const CTX: Ctx[] = [
  { sym: 'h', v: 't', noun: 'la altura', detail: '(en metros) de un dron', when: '$t$ segundos después de despegar', head: ['$t$ (segundos)', '$h$ (metros)'], subj: 'la altura', q: 'metros', q1: 'metro', t: 'segundo', unit: 'm/s' },
  { sym: 'C', v: 'n', noun: 'el costo', detail: '(en pesos) de producir', when: '$n$ piezas', head: ['$n$ (piezas)', '$C$ (pesos)'], subj: 'el costo', q: 'pesos', q1: 'peso', t: 'pieza', unit: 'pesos/pieza' },
  { sym: 'T', v: 't', noun: 'la temperatura', detail: '(en °C) de una bebida', when: '$t$ minutos después de sacarla del refrigerador', head: ['$t$ (minutos)', '$T$ (°C)'], subj: 'la temperatura', q: '°C', q1: '°C', t: 'minuto', unit: '°C/min' },
  { sym: 'P', v: 't', noun: 'la población', detail: '(en miles de habitantes) de un pueblo', when: '$t$ años después de 2010', head: ['$t$ (años)', '$P$ (miles)'], subj: 'la población', q: 'miles de habitantes', q1: 'mil habitantes', t: 'año', unit: 'miles/año' },
  { sym: 'L', v: 't', noun: 'la altura', detail: '(en centímetros) de una planta', when: '$t$ semanas después de sembrarla', head: ['$t$ (semanas)', '$L$ (cm)'], subj: 'la altura', q: 'centímetros', q1: 'centímetro', t: 'semana', unit: 'cm/semana' },
];

/** Unidad de la cantidad en singular o plural según el valor. */
const units = (c: Ctx, val: Frac): string => (val.equals(1) ? c.q1 : c.q);

const full = (c: Ctx): string => `${c.noun} $${c.sym}$ ${c.detail} ${c.when}`;

/* -------------------------------------------------------------------------- */
/*  Variante 2: a partir de una tabla                                          */
/* -------------------------------------------------------------------------- */

function tabla(rng: Rng, level: Level): Problem {
  const c = rng.pick(CTX);
  const step_ = level === 1 ? 1 : rng.pick([1, 2, 5]);
  let xs: number[] = [];
  let ys: number[] = [];
  let i = 0;
  let j = 1;
  for (let t = 0; t < 400; t++) {
    const x0 = rng.int(0, 3) * step_;
    xs = [0, 1, 2, 3, 4].map((k) => x0 + k * step_);
    const A = rng.pick(level === 3 ? [-2, -1, 1, 2] : [1, 2, 3]);
    const B = rng.int(-6, 10);
    const C0 = rng.int(0, 20);
    ys = xs.map((x) => A * x * x + B * x + C0);
    if (level === 3) {
      // Nivel 3: datos «de laboratorio», sin una fórmula sencilla; las tasas suelen ser fracciones.
      ys = [rng.int(8, 40)];
      for (let k = 1; k < 5; k++) ys.push(ys[k - 1] + rng.int(-9, 16));
    }
    if (ys.some((y) => y < 0 || y > 250)) continue;
    const gap = level === 1 ? rng.int(1, 2) : rng.int(2, 3);
    i = rng.int(0, 4 - gap);
    j = i + gap;
    const dy = ys[j] - ys[i];
    // Sin razones de ±1: la unidad de la respuesta se muestra en plural («pesos/pieza»).
    if (dy === 0 || Math.abs(dy) === xs[j] - xs[i]) continue;
    if (level === 1 && dy % (xs[j] - xs[i]) !== 0) continue;
    if (level === 3 && dy % (xs[j] - xs[i]) === 0 && rng.bool(0.7)) continue;
    break;
  }
  const a = xs[i];
  const b = xs[j];
  const fa = ys[i];
  const fb = ys[j];
  const dy = fb - fa;
  const dx = b - a;
  const m = Frac.of(dy, dx);
  const verb = dy > 0 ? 'aumenta' : 'disminuye';
  const sym = c.sym;
  return {
    variant: 'tabla',
    statement: r`La tabla muestra ${full(c)}. Calcula la tasa de cambio promedio de $${sym}$ entre $${c.v} = ${a}$ y $${c.v} = ${b}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: table({
      headers: [c.head[0], c.head[1]],
      rows: xs.map((x, k) => [`${x}`, `${ys[k]}`]),
      alt: 'Tabla con dos columnas y cinco filas: los valores de la variable independiente y los valores correspondientes de la cantidad.',
    }),
    answer: ans.frac(m.n, m.d, { unit: c.unit }),
    seconds: 60,
    hints: [
      r`Busca en la tabla los valores de $${sym}$ que corresponden a $${c.v} = ${a}$ y a $${c.v} = ${b}$.`,
      r`Divide el cambio de $${sym}$ entre el cambio de $${c.v}$: $\frac{${sym}(${b}) - ${sym}(${a})}{${b} - ${fmt.paren(a)}}$.`,
    ],
    solution: [
      step(
        r`Lee en la tabla los valores en los extremos del intervalo.`,
        r`${sym}(${a}) = ${fa}, \qquad ${sym}(${b}) = ${fb}`,
        { prompt: r`¿Cuál es el cambio de $${sym}$, es decir, $${sym}(${b}) - ${sym}(${a})$?`, answer: ans.num(dy) },
      ),
      step(
        r`El cambio de $${c.v}$ es la longitud del intervalo.`,
        r`${b} - ${fmt.paren(a)} = ${dx}`,
      ),
      step(
        r`Divide el cambio de $${sym}$ entre el cambio de $${c.v}$.`,
        dx === 1
          ? r`${sym}(${b}) - ${sym}(${a}) = ${dy}`
          : r`\frac{${sym}(${b}) - ${sym}(${a})}{${b} - ${fmt.paren(a)}} = \frac{${dy}}{${dx}} = ${fmt.num(m)}`,
      ),
      step(
        r`Interpretación: entre $${c.v} = ${a}$ y $${c.v} = ${b}$, ${c.subj} ${verb} en promedio $${fmt.num(m.abs())}$ ${units(c, m.abs())} por cada ${c.t}. (Es la pendiente de la recta secante que une esos dos puntos de la gráfica.)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a partir de la gráfica                                         */
/* -------------------------------------------------------------------------- */

function grafica(rng: Rng, level: Level): Problem {
  let fig: ReturnType<typeof graph>;
  let withSecant: (alt: string) => ReturnType<typeof graph>;
  let a = 0;
  let b = 1;
  let fa = 0;
  let fb = 0;
  const altBase = 'Gráfica azul de una función con dos puntos rojos marcados sobre ella.';
  const dots = () => [
    { x: a, y: fa, color: 'rojo' as const },
    { x: b, y: fb, color: 'rojo' as const },
  ];
  const secant = () => [
    { from: [a, fa] as [number, number], to: [b, fb] as [number, number], color: 'rojo' as const },
    { from: [a, fa] as [number, number], to: [b, fa] as [number, number], color: 'naranja' as const, label: r`\Delta x = ${b - a}` },
    { from: [b, fa] as [number, number], to: [b, fb] as [number, number], color: 'verde' as const, label: r`\Delta y = ${fb - fa}` },
  ];

  if (level === 2) {
    const s = rng.pick([1, -1, 2, -2]);
    const w = Math.abs(s) === 1 ? 3 : 2;
    const h = rng.int(-1, 1);
    const k = rng.int(-2, 2);
    const f = (x: number): number => s * (x - h) * (x - h) + k;
    for (let t = 0; t < 100; t++) {
      a = rng.int(h - w, h + w - 2);
      b = rng.int(a + 2, h + w);
      if (f(b) !== f(a)) break;
    }
    fa = f(a);
    fb = f(b);
    const yw = niceY([f(h - w), f(h), f(h + w)]);
    const expr = `(${s})*(x - (${h}))^2 + (${k})`;
    const base = { x: WIN_X, y: yw, fns: [{ expr, color: 'azul' as const, domain: [h - w, h + w] as [number, number] }] };
    fig = graph({ ...base, points: dots(), alt: altBase });
    withSecant = (alt) => graph({ ...base, points: dots(), segments: secant(), alt });
  } else {
    let shape: Shape = [];
    for (let t = 0; t < 500; t++) {
      shape = [randComp(rng, -6, 6, level === 1 ? 2 : rng.int(3, 4), -5, 5)];
      const xs: number[] = [];
      for (let x = -6; x <= 6; x++) {
        const v = valueAt(shape, x);
        if (v && v.isInt()) xs.push(x);
      }
      const verts = shape[0].vs.map((v) => v[0]);
      const pool = level === 1 ? verts : xs;
      if (pool.length < 2) continue;
      const two = rng.pickN(pool, 2).sort((p, q) => p - q);
      const [p, q] = two;
      const dyy = valueAt(shape, q)!.n - valueAt(shape, p)!.n;
      if (dyy === 0) continue;
      if (level === 1 && (q - p > 6 || dyy % (q - p) !== 0)) continue;
      if (level === 3 && (q - p < 3 || (dyy % (q - p) === 0 && rng.bool(0.7)))) continue;
      a = p;
      b = q;
      break;
    }
    fa = valueAt(shape, a)!.n;
    fb = valueAt(shape, b)!.n;
    fig = shapeGraph(shape, altBase, { points: dots() });
    withSecant = (alt) => shapeGraph(shape, alt, { points: dots(), segments: secant() });
  }
  const dy = fb - fa;
  const dx = b - a;
  const m = Frac.of(dy, dx);
  return {
    variant: 'grafica',
    statement: r`La figura muestra la gráfica de una función $f$ y dos puntos rojos sobre ella, en $x = ${a}$ y en $x = ${b}$. Calcula la tasa de cambio promedio de $f$ en el intervalo $[${a}, ${b}]$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: fig,
    answer: ans.frac(m.n, m.d),
    seconds: 70,
    hints: [
      r`Lee la altura de la gráfica en $x = ${a}$ y en $x = ${b}$: son $f(${a})$ y $f(${b})$.`,
      r`La tasa de cambio promedio es la pendiente de la recta que une los dos puntos rojos: cambio vertical entre cambio horizontal.`,
    ],
    solution: [
      step(
        r`Lee las alturas de los dos puntos rojos.`,
        r`f(${a}) = ${fa}, \qquad f(${b}) = ${fb}`,
        { prompt: r`¿Cuánto vale $f(${b})$?`, answer: ans.num(fb) },
      ),
      step(
        r`Une los puntos con la recta secante (roja). Al ir de un punto al otro avanzas \naranja{$${dx}$} en horizontal y ${dy > 0 ? 'subes' : 'bajas'} \verde{$${Math.abs(dy)}$}, es decir, el cambio vertical es $${dy}$.`,
        r`\Delta x = ${b} - ${fmt.paren(a)} = ${dx}, \qquad \Delta y = ${fb} - ${fmt.paren(fa)} = ${dy}`,
        { prompt: r`¿Cuál es el cambio vertical $f(${b}) - f(${a})$?`, answer: ans.num(dy) },
        withSecant('La misma gráfica con una recta secante roja entre los dos puntos, un segmento naranja horizontal y un segmento verde vertical que forman un triángulo rectángulo.'),
      ),
      step(
        r`La tasa de cambio promedio es el cociente de los dos cambios: la pendiente de la secante.`,
        dx === 1 ? r`\frac{\Delta y}{\Delta x} = \Delta y = ${dy}` : r`\frac{\Delta y}{\Delta x} = \frac{${dy}}{${dx}} = ${fmt.num(m)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar la tasa                                            */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  const c = rng.pick(CTX);
  let a = 0;
  let b = 0;
  let fa = 0;
  let fb = 0;
  let m = Frac.of(1);
  for (let t = 0; t < 300; t++) {
    const w = rng.int(2, 5);
    const mm = level === 3 ? Frac.of(rng.intNZ(-9, 9), 2) : Frac.of(rng.intNZ(-8, 8));
    if (mm.isInt() === false && level < 3) continue;
    if (mm.abs().cmp(1) === 0) continue;
    const dyy = mm.mul(w);
    if (!dyy.isInt()) continue;
    a = rng.int(0, 6);
    b = a + w;
    fa = rng.int(Math.max(0, -dyy.n) + 2, Math.max(0, -dyy.n) + 40);
    fb = fa + dyy.n;
    m = mm;
    if (Math.abs(dyy.n) === Math.abs(m.n) && m.d === 1) continue;
    break;
  }
  const dy = fb - fa;
  const dx = b - a;
  const up = m.sign() > 0;
  const verb = (u: boolean): string => (u ? 'aumenta' : 'disminuye');
  const sentence = (u: boolean, val: Frac): string => r`${capitalize(c.subj)} ${verb(u)} en promedio $${fmt.num(val)}$ ${units(c, val)} por cada ${c.t}.`;
  const inverse = Frac.of(dx, Math.abs(dy));
  const good = sentence(up, m.abs());
  // Distractores: signo contrario, olvidar dividir entre el cambio de x, invertir el cociente (y combinaciones).
  const candidates = [
    sentence(!up, m.abs()),
    sentence(up, Frac.of(Math.abs(dy))),
    sentence(up, inverse),
    sentence(!up, Frac.of(Math.abs(dy))),
    sentence(!up, inverse),
  ];
  const distractors = candidates.filter((s, k) => s !== good && candidates.indexOf(s) === k).slice(0, 3);
  const options = [good, ...distractors];
  return {
    variant: 'interpretar',
    statement: r`Considera ${full(c)}. Se sabe que $${c.sym}(${a}) = ${fa}$ y que $${c.sym}(${b}) = ${fb}$. ¿Cuál de las siguientes afirmaciones describe correctamente la tasa de cambio promedio de $${c.sym}$ entre $${c.v} = ${a}$ y $${c.v} = ${b}$?`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [
      r`Calcula la tasa: cambio de $${c.sym}$ entre cambio de $${c.v}$. Su signo dice si la cantidad aumenta o disminuye.`,
      r`La tasa es una cantidad **por cada** unidad de $${c.v}$: fíjate en que las opciones no dicen lo mismo (el total, el promedio por unidad, o al revés).`,
    ],
    solution: [
      step(
        r`Calcula el cambio de $${c.sym}$ y el cambio de $${c.v}$ entre los dos instantes.`,
        r`${c.sym}(${b}) - ${c.sym}(${a}) = ${fb} - ${fa} = ${dy}, \qquad ${b} - ${a} = ${dx}`,
        { prompt: r`¿Cuál es el cambio de $${c.sym}$, es decir, $${c.sym}(${b}) - ${c.sym}(${a})$?`, answer: ans.num(dy) },
      ),
      step(
        r`Divide: la tasa de cambio promedio es el cambio de $${c.sym}$ por cada unidad de $${c.v}$.`,
        r`\frac{${dy}}{${dx}} = ${fmt.num(m)}`,
      ),
      step(
        r`El signo es ${up ? 'positivo: la cantidad aumenta' : 'negativo: la cantidad disminuye'}, y el número es la cantidad que cambia **en promedio por cada ${c.t}**. No es el cambio total (que fue $${Math.abs(dy)}$ en ${dx} unidades de $${c.v}$) ni su inverso. La afirmación correcta es: «${good}»`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const CURVE = '(x - 1)^2 - 2';
const curveF = (x: number): number => (x - 1) * (x - 1) - 2;

export default defineTopic({
  id: 'funciones/tasa-cambio-promedio',

  lesson: {
    intro: r`La **tasa de cambio promedio** de $f$ entre $x = a$ y $x = b$ dice cuánto cambia $f$, en promedio, por cada unidad que avanza $x$. Se calcula dividiendo el cambio de $f$ entre el cambio de $x$, y coincide con la pendiente de la recta secante que une los dos puntos de la gráfica. En cálculo, esta idea, con el intervalo cada vez más pequeño, se convierte en la derivada.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $f(x) = (x - 1)^2 - 2$ y la recta \rojo{roja} es la secante entre $x = 1$ y $x = 4$. El segmento \naranja{naranja} es el cambio horizontal y el segmento \verde{verde} es el cambio vertical:

$$\text{tasa} = \frac{\verde{\Delta y}}{\naranja{\Delta x}} = \frac{\verde{f(4) - f(1)}}{\naranja{4 - 1}} = \frac{\verde{9}}{\naranja{3}} = 3$$

En la segunda figura hay dos secantes de la misma curva. La \rojo{roja}, entre $x = -1$ y $x = 1$, baja: su tasa es negativa. La \morado{morada}, entre $x = 1$ y $x = 4$, sube: su tasa es positiva. Cambiar de intervalo cambia la tasa.`,
      figures: [
        {
          figure: graph({
            x: [-3, 6],
            y: [-4, 11],
            fns: [{ expr: CURVE, color: 'azul', domain: [-1.5, 4.5] }],
            segments: [
              { from: [1, -2], to: [4, 7], color: 'rojo' },
              { from: [1, -2], to: [4, -2], color: 'naranja', label: r`\Delta x = 3` },
              { from: [4, -2], to: [4, 7], color: 'verde', label: r`\Delta y = 9` },
            ],
            points: [
              { x: 1, y: -2, color: 'rojo', label: r`(1, -2)` },
              { x: 4, y: 7, color: 'rojo', label: r`(4, 7)` },
            ],
            alt: 'Parábola azul con vértice en uno coma menos dos. Una recta secante roja une los puntos uno coma menos dos y cuatro coma siete. Un segmento naranja horizontal de longitud tres y uno verde vertical de longitud nueve forman un triángulo rectángulo.',
          }),
          caption: r`Entre $x = 1$ y $x = 4$: avanzas \naranja{3} y subes \verde{9}. La tasa de cambio promedio es $\frac{9}{3} = 3$.`,
        },
        {
          figure: graph({
            x: [-3, 6],
            y: [-4, 11],
            fns: [{ expr: CURVE, color: 'azul', domain: [-1.5, 4.5] }],
            segments: [
              { from: [-1, curveF(-1)], to: [1, curveF(1)], color: 'rojo' },
              { from: [1, -2], to: [4, 7], color: 'morado' },
            ],
            points: [
              { x: -1, y: curveF(-1), color: 'rojo' },
              { x: 1, y: -2, color: 'rojo' },
              { x: 4, y: 7, color: 'morado' },
            ],
            alt: 'La misma parábola con dos secantes. La roja baja de izquierda a derecha entre menos uno y uno. La morada sube de izquierda a derecha entre uno y cuatro.',
          }),
          caption: r`Entre $x = -1$ y $x = 1$ (\rojo{roja}): $\frac{-2 - 2}{2} = -2$. Entre $x = 1$ y $x = 4$ (\morado{morada}): $3$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un viaje en coche. Si en dos horas recorriste ciento veinte kilómetros, tu velocidad promedio fue de sesenta kilómetros por hora, aunque en algunos momentos hayas ido más rápido o más lento. Eso es una tasa de cambio promedio. ' +
        'Para cualquier función, la tasa de cambio promedio entre dos valores de equis se calcula así: restas el valor final de la función menos el valor inicial, y divides entre cuánto avanzó equis, es decir, el valor final de equis menos el inicial. ' +
        'El resultado te dice cuánto cambia la función por cada unidad de equis. Si es positivo, la función sube en promedio; si es negativo, baja. ' +
        'Y en la gráfica es la pendiente de la recta que une los dos puntos, a la que se le llama secante. ' +
        'No es el promedio de los dos valores: es el cambio dividido entre el cambio.',
      mnemonic: 'Cambio de la función entre cambio de equis: final menos inicial, arriba y abajo.',
      selfTalk: '¿Cómo le explicarías a alguien que la velocidad promedio de un viaje es una tasa de cambio promedio, y qué tiene que ver con una recta secante?',
    },

    reading: {
      text: r`**Definición.** La tasa de cambio promedio de una función $f$ en el intervalo $[a, b]$, con $a \neq b$, es

$$\frac{\Delta f}{\Delta x} = \frac{f(b) - f(a)}{b - a}.$$

Mide cuánto cambia $f$, en promedio, por cada unidad que cambia $x$. Sus unidades son las de $f$ entre las de $x$ (por ejemplo, metros por segundo).

**Procedimiento.**

1. Evalúa $f(a)$ y $f(b)$ (con la fórmula, la tabla o la gráfica).
2. Resta en el mismo orden: $f(b) - f(a)$ y $b - a$.
3. Divide y simplifica.
4. Interpreta: el signo indica si $f$ aumenta (positivo) o disminuye (negativo) en promedio; el valor dice cuánto por unidad de $x$.

**Interpretación geométrica.** La tasa de cambio promedio es la pendiente de la recta *secante* que pasa por $(a, f(a))$ y $(b, f(b))$.

**Notas.**

- Para una recta $y = mx + c$ la tasa de cambio promedio es siempre $m$, sin importar el intervalo.
- En general la tasa depende del intervalo elegido.
- Una tasa promedio de cero no significa que la función sea constante: solo que $f(b) = f(a)$.`,
      terms: [
        { term: 'Tasa de cambio promedio', def: r`Cociente $\frac{f(b) - f(a)}{b - a}$: cambio de $f$ por cada unidad de cambio de $x$ en $[a, b]$.` },
        { term: 'Recta secante', def: r`Recta que corta la gráfica de $f$ en dos puntos; su pendiente es la tasa de cambio promedio entre ellos.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $a$ y $b$ eliges los dos puntos de la gráfica de $f(x) = \frac{x^2}{4}$ y la app traza la secante \rojo{roja}. Antes de mover, **predice** si la pendiente de la secante será positiva o negativa. Luego: 1) pon $a = -2$ y mueve $b$ de $2$ a $5$: ¿cómo cambia la tasa?; 2) busca valores de $a$ y $b$ para que la tasa sea exactamente $0$: ¿qué relación hay entre $a$ y $b$?; 3) verifica con la fórmula que el valor que muestra la app es $\frac{f(b) - f(a)}{b - a}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 1, step: 0.5, value: -2 },
          { name: 'b', label: 'b', min: 2, max: 5, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [-5, 6],
          y: [-1, 9],
          fns: [{ expr: 'x^2/4', color: 'azul' }],
          segments: [{ from: ['a', 'a^2/4'], to: ['b', 'b^2/4'], color: 'rojo' }],
          points: [
            { x: 'a', y: 'a^2/4', color: 'rojo' },
            { x: 'b', y: 'b^2/4', color: 'rojo' },
          ],
          alt: 'Parábola azul con vértice en el origen y una recta secante roja que une dos puntos de la parábola, uno a la izquierda y otro a la derecha.',
        }),
        readouts: [
          { label: r`Cambio de $x$: $b - a$`, expr: 'b - a', decimals: 1 },
          { label: r`Cambio de $f$: $f(b) - f(a)$`, expr: '(b^2 - a^2)/4', decimals: 2 },
          { label: r`Tasa de cambio promedio`, expr: '(a + b)/4', decimals: 3 },
        ],
        prompt: r`Mueve $a$ y $b$ y observa cómo cambia la pendiente de la secante \rojo{roja}. ¿Cuándo es cero? ¿Qué pasa con el signo si $a$ y $b$ son los dos positivos?`,
      },
    },

    formulas: [
      r`\frac{\Delta f}{\Delta x} = \frac{f(b) - f(a)}{b - a}`,
      r`m_{\text{secante}} = \frac{y_2 - y_1}{x_2 - x_1} \quad \text{con } (x_1, y_1) = (a, f(a)),\ (x_2, y_2) = (b, f(b))`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{f(a) - f(b)}{b - a}$`,
        right: r`$\frac{f(b) - f(a)}{b - a}$`,
        why: r`Si restas en un orden arriba y en el contrario abajo, el signo sale al revés. Usa siempre «final menos inicial» en los dos.`,
      },
      {
        wrong: r`Con $f(x) = x^2$ en $[1, 3]$: $f(3 - 1) = f(2) = 4$ como cambio de $f$.`,
        right: r`$f(3) - f(1) = 9 - 1 = 8$, y la tasa es $\frac{8}{2} = 4$.`,
        why: r`El cambio de $f$ es $f(b) - f(a)$, no $f(b - a)$. Evalúa $f$ en cada extremo por separado y después resta.`,
      },
      {
        wrong: r`La tasa de cambio promedio entre $a$ y $b$ es $\frac{f(a) + f(b)}{2}$.`,
        right: r`$\frac{f(b) - f(a)}{b - a}$`,
        why: r`Eso es el promedio de los dos valores de la función, no su tasa de cambio. La tasa compara cuánto **cambió** $f$ con cuánto **cambió** $x$.`,
      },
    ],

    realWorld: r`La velocidad promedio (kilómetros por hora), el crecimiento promedio de una población por año o la pendiente promedio de una carretera son tasas de cambio promedio, y se interpretan siempre con sus unidades.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tabla':
        return tabla(rng, level);
      case 'grafica':
        return grafica(rng, level);
      case 'interpretar':
        return interpretar(rng, level);
      default:
        return formula(rng, level);
    }
  },
});
