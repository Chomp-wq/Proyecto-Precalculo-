/**
 * Aproximar áreas con rectángulos: extremos izquierdos, derechos y puntos medios,
 * a partir de una fórmula o de una tabla de rapideces (distancia recorrida).
 */
import { defineTopic, r, ans, step, fmt, graph, table, evaluate, Frac, Poly } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { EXACT_NOTE, F, cleanTraps, exactAns } from './_integral-definida-a';

const VARIANTS = ['rectangulos', 'tabla-velocidad', 'subestima-sobreestima'] as const;
type Variant = (typeof VARIANTS)[number];

type Method = 'izq' | 'der' | 'med';
const METHOD_TEXT: Record<Method, string> = {
  izq: 'los extremos izquierdos',
  der: 'los extremos derechos',
  med: 'los puntos medios',
};
const METHOD_NAME: Record<Method, string> = { izq: 'extremos izquierdos', der: 'extremos derechos', med: 'puntos medios' };

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

interface Fn {
  /** f(x) en LaTeX. */
  tex: string;
  /** f(x) en sintaxis del motor. */
  expr: string;
  /** f evaluada en la expresión `X` (sintaxis del motor). */
  exprAt: (X: string) => string;
  at: (x: Frac) => Frac;
  /** Sustitución de x en f, en LaTeX. */
  sub: (x: Frac) => string;
  mono: 'inc' | 'dec';
  curv: 'convex' | 'concave' | 'linear';
  /** Por qué es creciente o decreciente en el intervalo. */
  monoWhy: string;
  curvWhy: string;
  /** ¿Los puntos medios dan valores exactos con `Frac`? */
  midExact: boolean;
}

/** x como número o fracción entre paréntesis si hace falta. */
const px = (x: Frac): string => (x.isInt() ? String(x.n) : String.raw`\left(${fmt.num(x)}\right)`);

/** Sustituye x en un polinomio, mostrando cada producto. */
function polySub(P: Poly, x: Frac): string {
  const parts: string[] = [];
  for (let d = P.degree; d >= 0; d--) {
    const c = P.coef(d);
    if (c.isZero()) continue;
    const a = c.abs();
    const base = x.isInt() ? `(${x.n})` : px(x);
    const bare = a.equals(1) && c.sign() < 0 ? base : px(x);
    const body = d === 0 ? '' : d === 1 ? bare : `${bare}^{${d}}`;
    const piece = d === 0 ? fmt.num(a) : a.equals(1) ? body : `${fmt.num(a)} \\cdot ${body}`;
    parts.push(parts.length === 0 ? (c.sign() < 0 ? `-${piece}` : piece) : `${c.sign() < 0 ? '-' : '+'} ${piece}`);
  }
  return parts.join(' ');
}

function polyFn(P: Poly, mono: 'inc' | 'dec', curv: Fn['curv'], monoWhy: string, curvWhy: string): Fn {
  return {
    tex: P.toLatex('x'),
    expr: P.toExpr('x'),
    exprAt: (X) => P.toExpr(`(${X})`),
    at: (x) => P.eval(x),
    sub: (x) => polySub(P, x),
    mono,
    curv,
    monoWhy,
    curvWhy,
    midExact: true,
  };
}

type Family = 'linear' | 'parab-up' | 'parab-down' | 'recip' | 'exp2';

/** Construye una función positiva y monótona en [a, b] (a, b enteros o múltiplos de 1/2). */
function makeFn(rng: Rng, fam: Family, a: number, b: number, simple = false): Fn {
  switch (fam) {
    case 'linear': {
      const m = rng.int(1, 3);
      if (rng.bool()) {
        const c = rng.int(1, 5);
        return polyFn(Poly.of(m, c), 'inc', 'linear', 'su pendiente es positiva', 'es una recta');
      }
      const c = Math.ceil(m * b) + rng.int(1, 4);
      return polyFn(Poly.of(-m, c), 'dec', 'linear', 'su pendiente es negativa', 'es una recta');
    }
    case 'parab-up': {
      const h = simple ? 0 : rng.int(Math.max(0, Math.floor(a) - 2), Math.floor(a));
      const c = rng.int(1, 5);
      return polyFn(
        Poly.of(1, -2 * h, h * h + c),
        'inc',
        'convex',
        h === 0 ? 'es una parábola con vértice en $x = 0$ y el intervalo está a la derecha del vértice, donde sube' : `es una parábola con vértice en $x = ${h}$ y el intervalo está a la derecha del vértice, donde sube`,
        'es una parábola que abre hacia arriba (se curva hacia arriba)',
      );
    }
    case 'parab-down': {
      const k = Math.ceil(b * b) + rng.int(1, 6);
      return polyFn(Poly.of(-1, 0, k), 'dec', 'concave', 'es una parábola con vértice en $x = 0$ que abre hacia abajo y el intervalo está a la derecha del vértice, donde baja', 'es una parábola que abre hacia abajo (se curva hacia abajo)');
    }
    case 'recip': {
      const k = rng.pick([1, 2, 3, 6, 12]);
      return {
        tex: k === 1 ? String.raw`\frac{1}{x}` : String.raw`\frac{${k}}{x}`,
        expr: `${k}/x`,
        exprAt: (X) => `${k}/(${X})`,
        at: (x) => F(k).div(x),
        sub: (x) => (x.equals(1) ? String(k) : String.raw`\frac{${k}}{${px(x)}}`),
        mono: 'dec',
        curv: 'convex',
        monoWhy: 'al crecer $x > 0$ el denominador aumenta y el cociente disminuye',
        curvWhy: 'su gráfica se curva hacia arriba en $x > 0$',
        midExact: true,
      };
    }
    default:
      return {
        tex: '2^{x}',
        expr: '2^x',
        exprAt: (X) => `2^(${X})`,
        at: (x) => F(2).pow(x.n),
        sub: (x) => (x.n === 1 ? '2' : `2^{${x.n}}`),
        mono: 'inc',
        curv: 'convex',
        monoWhy: 'las potencias de $2$ crecen al aumentar el exponente',
        curvWhy: 'su gráfica se curva hacia arriba',
        midExact: false,
      };
  }
}

interface Setup {
  fn: Fn;
  a: number;
  b: number;
  n: number;
  dx: Frac;
}

function setup(rng: Rng, level: Level, needMid: boolean): Setup {
  for (let guard = 0; guard < 200; guard++) {
    const dx = level === 1 ? F(1) : level === 2 ? F(rng.pick([1, 1, 2])) : F(rng.pick([1, 2]), rng.pick([2, 1, 2]));
    const n = level === 1 ? 4 : level === 2 ? rng.pick([4, 5]) : rng.pick([4, 5, 6]);
    const fams: Family[] =
      level === 1 ? ['linear', 'parab-up', 'parab-down'] : level === 2 ? ['linear', 'parab-up', 'parab-down', 'recip', 'exp2'] : ['parab-up', 'parab-down', 'recip', 'exp2', 'linear'];
    const fam = rng.pick(fams);
    let a = rng.int(0, level === 1 ? 2 : 3);
    if (fam === 'recip') a = Math.max(1, a);
    const b = a + n * dx.toNumber();
    if (fam === 'exp2' && (!dx.isInt() || b > 7 || needMid)) continue;
    if (fam === 'parab-down' && b > 8) continue;
    if (fam === 'parab-up' && b > 9) continue;
    return { fn: makeFn(rng, fam, a, b, level === 1), a, b, n, dx };
  }
  throw new Error('area-aproximada: no se pudo generar la función');
}

/* -------------------------------------------------------------------------- */
/*  Sumas                                                                      */
/* -------------------------------------------------------------------------- */

function samples(a: number, dx: Frac, n: number, m: Method): Frac[] {
  const out: Frac[] = [];
  for (let j = 1; j <= n; j++) {
    const left = F(a).add(dx.mul(j - 1));
    out.push(m === 'izq' ? left : m === 'der' ? left.add(dx) : left.add(dx.div(2)));
  }
  return out;
}

function riemannSum(fn: Fn, a: number, dx: Frac, n: number, m: Method): Frac {
  return samples(a, dx, n, m).reduce((s, x) => s.add(fn.at(x)), F(0)).mul(dx);
}

/** Texto de una lista de Frac separada por comas. */
const listTex = (xs: Frac[]): string => xs.map((x) => fmt.num(x)).join(', ');

/** Suma de números con signos limpios (los valores aquí son positivos). */
const plusList = (xs: Frac[]): string => xs.map((x) => fmt.num(x)).join(' + ');

/** Figura con la curva, los rectángulos y los puntos de muestra. */
function rectFigure(fn: Fn, a: number, b: number, dx: Frac, n: number, m: Method, withRects: boolean): Figure {
  const xs = samples(a, dx, n, m);
  const height = (x: Frac): number => evaluate(fn.expr, { x: x.toNumber() });
  const ymax = Math.max(height(F(a)), height(Frac.from(b)), ...xs.map(height));
  const rawPad = Math.max(0.5, 0.12 * (b - a));
  const pad = fn.expr.endsWith('/x') ? Math.min(rawPad, 0.6 * a) : rawPad;
  return graph({
    x: [a - pad, b + pad],
    y: [-0.08 * ymax, 1.2 * ymax],
    fns: [{ expr: fn.expr, color: 'rojo' }],
    areas: withRects ? xs.map((x, j) => ({ expr: String(height(x)), from: a + dx.mul(j).toNumber(), to: a + dx.mul(j + 1).toNumber(), color: 'azul' as const })) : undefined,
    vlines: withRects ? undefined : Array.from({ length: n + 1 }, (_, j) => ({ at: a + dx.mul(j).toNumber(), color: 'gris' as const, dashed: true })),
    points: xs.map((x) => ({ x: x.toNumber(), y: height(x), color: 'naranja' as const })),
    alt: withRects
      ? `Curva roja en el intervalo de ${a} a ${b}, con ${n} rectángulos azules de igual ancho cuya altura es el valor de la función en ${METHOD_TEXT[m]} de cada subintervalo; puntos naranjas marcan esos valores.`
      : `Curva roja en el intervalo de ${a} a ${b}, dividido en ${n} partes iguales por rectas verticales punteadas; puntos naranjas marcan ${METHOD_TEXT[m]} de cada subintervalo.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: rectángulos con una fórmula                                    */
/* -------------------------------------------------------------------------- */

function rectangulos(rng: Rng, level: Level): Problem {
  const method: Method = level === 1 ? rng.pick(['izq', 'der']) : rng.pick(['izq', 'der', 'med']);
  const { fn, a, b, n, dx } = setup(rng, level, method === 'med');
  const xs = samples(a, dx, n, method);
  const vals = xs.map((x) => fn.at(x));
  const S = vals.reduce((s, v) => s.add(v), F(0));
  const total = S.mul(dx);
  const dxTex = fmt.num(dx);

  const others: { value: number; message: string }[] = [];
  for (const m2 of ['izq', 'der', 'med'] as Method[]) {
    if (m2 === method || (m2 === 'med' && !fn.midExact)) continue;
    others.push({ value: riemannSum(fn, a, dx, n, m2).toNumber(), message: `Esa es la suma con ${METHOD_NAME[m2]}, pero el enunciado pide ${METHOD_TEXT[method]}.` });
  }
  const traps = cleanTraps(total.toNumber(), [
    ...(dx.equals(1) ? [] : [{ value: S.toNumber(), message: r`Falta multiplicar por el ancho de cada rectángulo, $\Delta x = ${dxTex}$: área = base × altura.` }]),
    ...others,
  ]);

  const stepSamples =
    method === 'izq'
      ? r`Los extremos izquierdos de los ${n} subintervalos son $a, a + \Delta x, \dots$, es decir, desde $x = ${a}$ hasta $x = ${fmt.num(Frac.from(b).sub(dx))}$.`
      : method === 'der'
        ? r`Los extremos derechos de los ${n} subintervalos van desde $x = ${fmt.num(F(a).add(dx))}$ hasta $x = ${b}$.`
        : r`El punto medio de cada subintervalo es el promedio de sus extremos: parte de $x = ${fmt.num(F(a).add(dx.div(2)))}$ y avanza de $${dxTex}$ en $${dxTex}$.`;

  const aligned =
    String.raw`\begin{aligned}` +
    xs
      .map((x, j) => {
        const sub = fn.sub(x);
        const val = fmt.num(vals[j]!);
        const arg = x.isInt() ? `f(${x.n})` : String.raw`f\left(${fmt.num(x)}\right)`;
        return sub === val ? `${arg} &= ${val}` : `${arg} &= ${sub} = ${val}`;
      })
      .join(String.raw` \\ `) +
    String.raw`\end{aligned}`;

  const solution = [
    step(
      r`Divide el intervalo $[${a}, ${b}]$ en $${n}$ partes iguales: cada rectángulo tiene ancho $\Delta x$.`,
      r`\Delta x = \frac{${b} - ${fmt.paren(a)}}{${n}} = ${dxTex}`,
      { prompt: r`¿Cuánto vale $\Delta x$?`, answer: exactAns(dx) },
    ),
    step(stepSamples, r`x^{*} = ${listTex(xs)}`),
    step(r`La altura de cada rectángulo es el valor de $f$ en su punto de muestra.`, aligned),
    step(
      r`Suma las alturas.`,
      r`${plusList(vals)} = ${fmt.num(S)}`,
      { prompt: r`¿Cuánto suman las ${n} alturas?`, answer: exactAns(S) },
    ),
    dx.equals(1)
      ? step(r`Como el ancho de cada rectángulo es $1$, el área de cada uno es igual a su altura: la aproximación es la suma de las alturas.`, r`\text{área} \approx ${fmt.num(total)}`)
      : step(r`Multiplica por el ancho: la suma de las áreas de los rectángulos (altura × ancho) es la aproximación.`, r`${dxTex} \cdot ${fmt.paren(S)} = ${fmt.num(total)}`),
  ];

  const sumExpr = `(${fn.exprAt(`${a}+(k-1)*(${dx.toExpr()})+(${method === 'izq' ? '0' : method === 'der' ? dx.toExpr() : dx.div(2).toExpr()})`)})*(${dx.toExpr()})`;

  return {
    variant: 'rectangulos',
    statement: r`Aproxima el área bajo la gráfica de $f(x) = ${fn.tex}$ en el intervalo $[${a}, ${b}]$ con $${n}$ rectángulos de igual ancho, usando ${METHOD_TEXT[method]}. ${EXACT_NOTE}`,
    figure: rectFigure(fn, a, b, dx, n, method, true),
    answer: exactAns(total),
    oracle: { kind: 'sum', term: sumExpr, var: 'k', from: 1, to: n },
    traps,
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: [
      r`Primero el ancho: $\Delta x = \frac{b - a}{n}$. Luego evalúa $f$ en ${METHOD_TEXT[method]} de cada subintervalo.`,
      r`El área de cada rectángulo es altura × ancho: suma las ${n} alturas y multiplica una sola vez por $\Delta x$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: distancia a partir de una tabla de rapideces                   */
/* -------------------------------------------------------------------------- */

const VEHICLES = ['un automóvil', 'un autobús', 'un dron', 'un tren', 'una bicicleta', 'un barco'];

function tablaVelocidad(rng: Rng, level: Level): Problem {
  const method: Method = level === 1 ? rng.pick(['izq', 'der']) : rng.pick(['izq', 'der', 'med']);
  const hours = level === 3;
  const fmtT = (t: Frac): string => String(t.toNumber());
  const n = level === 1 ? 4 : rng.pick([4, 5]);
  const dt = hours ? F(rng.pick([1, 1, 3]), 2) : F(rng.pick([2, 3, 5, 10]));
  const unitT = hours ? 'h' : 's';
  const unitV = hours ? 'km/h' : 'm/s';
  const unitD = hours ? 'km' : 'm';
  const h = method === 'med' ? dt.div(2) : dt;
  const count = (method === 'med' ? 2 * n : n) + 1;
  const t0 = 0;
  const times = Array.from({ length: count }, (_, j) => F(t0).add(h.mul(j)));

  // Rapideces: tendencia con altibajos moderados, siempre positivas.
  const v: number[] = [];
  let cur = hours ? rng.int(20, 60) : rng.int(2, 12);
  const step0 = hours ? 12 : 4;
  for (let j = 0; j < count; j++) {
    v.push(cur);
    cur = Math.max(hours ? 10 : 1, cur + rng.int(-Math.floor(step0 / 2), step0));
  }
  const speedAt = (t: Frac): number => v[Math.round(t.div(h).toNumber())]!;

  const tEnd = F(t0).add(dt.mul(n));
  const xs = samples(t0, dt, n, method);
  const used = xs.map((t) => speedAt(t));
  const S = used.reduce((s, x) => s + x, 0);
  const total = dt.mul(S);

  const fig = table({
    headers: [r`$t$ (${unitT})`, r`$v(t)$ (${unitV})`],
    rows: times.map((t, j) => [fmtT(t), String(v[j]!)]),
    alt: `Tabla con ${count} instantes de tiempo en ${hours ? 'horas' : 'segundos'} y la rapidez medida en cada uno, en ${unitV}.`,
  });

  const leftV = riemannSumTable(v, n, 'izq', method === 'med');
  const rightV = riemannSumTable(v, n, 'der', method === 'med');
  const others: { value: number; message: string }[] = [];
  if (method !== 'izq') others.push({ value: dt.mul(leftV).toNumber(), message: 'Esa es la estimación con los extremos izquierdos, pero el enunciado pide ' + METHOD_TEXT[method] + '.' });
  if (method !== 'der') others.push({ value: dt.mul(rightV).toNumber(), message: 'Esa es la estimación con los extremos derechos, pero el enunciado pide ' + METHOD_TEXT[method] + '.' });
  const traps = cleanTraps(total.toNumber(), [
    { value: S, message: r`Falta multiplicar por la duración de cada intervalo, $\Delta t = ${fmtT(dt)}$ ${unitT}: distancia = rapidez × tiempo.` },
    ...others,
  ]);

  const pickText =
    method === 'izq'
      ? r`Con extremos izquierdos usas la rapidez al **inicio** de cada intervalo: $t = ${xs.map(fmtT).join(', ')}$.`
      : method === 'der'
        ? r`Con extremos derechos usas la rapidez al **final** de cada intervalo: $t = ${xs.map(fmtT).join(', ')}$.`
        : r`Con puntos medios usas la rapidez a la **mitad** de cada intervalo: $t = ${xs.map(fmtT).join(', ')}$ (por eso la tabla trae datos cada $${fmtT(h)}$ ${unitT}).`;

  const solution = [
    step(
      r`Divide el intervalo de $t = ${t0}$ a $t = ${fmtT(tEnd)}$ en $${n}$ partes iguales: durante cada una suponemos que la rapidez no cambia.`,
      r`\Delta t = \frac{${fmtT(tEnd)} - ${t0}}{${n}} = ${fmtT(dt)}\ \text{${unitT}}`,
      { prompt: r`¿Cuánto dura cada intervalo, en ${unitT}?`, answer: exactAns(dt) },
    ),
    step(pickText, used.map((s, j) => String.raw`v(${fmtT(xs[j]!)}) = ${s}`).join(String.raw`, \quad `)),
    step(r`Suma esas rapideces.`, r`${used.join(' + ')} = ${S}`, { prompt: r`¿Cuánto suman las rapideces elegidas?`, answer: ans.num(S) }),
    step(
      r`En cada intervalo, distancia = rapidez × tiempo. Sumar todo equivale a multiplicar la suma de rapideces por $\Delta t$.`,
      r`${fmtT(dt)} \cdot ${S} = ${fmt.num(total)}\ \text{${unitD}}`,
    ),
  ];

  const ctx = rng.pick(VEHICLES);
  return {
    variant: 'tabla-velocidad',
    statement: r`Se midió la rapidez de ${ctx} en varios instantes (tabla). Estima la distancia recorrida entre $t = ${t0}$ y $t = ${fmtT(tEnd)}$ ${unitT} con $${n}$ intervalos de igual duración y ${METHOD_TEXT[method]}. ${EXACT_NOTE}`,
    figure: fig,
    answer: exactAns(total, unitD),
    oracle: { kind: 'value', expr: `(${dt.toExpr()})*(${used.join('+')})` },
    traps,
    calc: hours,
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Distancia = rapidez × tiempo. Si la rapidez se mantuviera constante en cada intervalo, ¿cuánto recorrería en uno de ellos?`,
      r`Elige de la tabla solo las rapideces que corresponden a ${METHOD_TEXT[method]} de los intervalos, súmalas y multiplica por $\Delta t$.`,
    ],
    solution,
  };
}

/** Suma de rapideces (sin multiplicar) con extremos izquierdos o derechos, cuando la tabla pudo ser de medios. */
function riemannSumTable(v: number[], n: number, m: 'izq' | 'der', halfStep: boolean): Frac {
  const stride = halfStep ? 2 : 1;
  let s = 0;
  for (let j = 1; j <= n; j++) s += v[m === 'izq' ? (j - 1) * stride : j * stride]!;
  return F(s);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿subestima o sobreestima?                                      */
/* -------------------------------------------------------------------------- */

function subestima(rng: Rng, level: Level): Problem {
  const method: Method = level === 1 ? rng.pick(['izq', 'der']) : level === 2 ? rng.pick(['izq', 'der', 'izq', 'der', 'med']) : rng.pick(['izq', 'der', 'med', 'med']);
  const n = 4;
  const pickFn = (): { fn: Fn; a: number; b: number } => {
    for (let guard = 0; guard < 100; guard++) {
      const fams: Family[] = level === 1 ? ['parab-up', 'parab-down', 'linear'] : ['parab-up', 'parab-down', 'linear', 'recip', 'exp2'];
      const fam = rng.pick(fams);
      const a0 = fam === 'recip' ? rng.int(1, 3) : rng.int(0, 3);
      const b0 = a0 + n;
      if (fam === 'exp2' && b0 > 7) continue;
      const f0 = makeFn(rng, fam, a0, b0, level === 1);
      if (method === 'med' && f0.curv === 'linear' && !rng.bool(0.4)) continue;
      return { fn: f0, a: a0, b: b0 };
    }
    throw new Error('area-aproximada: no se pudo generar la función');
  };
  const { fn, a, b } = pickFn();
  const dx = F(1);

  let verdict: 'under' | 'over' | 'exact';
  let why: string;
  if (method === 'med') {
    verdict = fn.curv === 'linear' ? 'exact' : fn.curv === 'convex' ? 'under' : 'over';
  } else if (method === 'izq') {
    verdict = fn.mono === 'inc' ? 'under' : 'over';
  } else {
    verdict = fn.mono === 'inc' ? 'over' : 'under';
  }
  const monoWord = fn.mono === 'inc' ? 'creciente' : 'decreciente';
  if (method === 'med') {
    why =
      verdict === 'exact'
        ? r`Como $f$ es una recta, el rectángulo del punto medio tiene el mismo área que el trapecio bajo la recta en cada subintervalo: el error de cada uno es cero.`
        : verdict === 'under'
          ? r`El rectángulo del punto medio tiene la misma área que el trapecio bajo la recta tangente en ese punto. Como la gráfica se curva hacia arriba, queda por encima de la tangente: el área real es mayor.`
          : r`El rectángulo del punto medio tiene la misma área que el trapecio bajo la recta tangente en ese punto. Como la gráfica se curva hacia abajo, queda por debajo de la tangente: el área real es menor.`;
  } else {
    const low = (method === 'izq') === (fn.mono === 'inc');
    why = low
      ? r`En cada subintervalo, el valor de $f$ en el extremo ${method === 'izq' ? 'izquierdo' : 'derecho'} es el **menor** de todos: los rectángulos quedan por debajo de la curva y el área real es mayor.`
      : r`En cada subintervalo, el valor de $f$ en el extremo ${method === 'izq' ? 'izquierdo' : 'derecho'} es el **mayor** de todos: los rectángulos sobresalen de la curva y el área real es menor.`;
  }

  const OPTIONS = {
    under: r`Es una **subestimación**: el área real es mayor que la suma.`,
    over: r`Es una **sobreestimación**: el área real es menor que la suma.`,
    exact: r`Es **exacta**: la suma coincide con el área real.`,
    unknown: r`No se puede saber si es mayor o menor sin calcular antes el área real.`,
  };
  const options = [OPTIONS.under, OPTIONS.over, OPTIONS.exact, OPTIONS.unknown];
  const correct = verdict === 'under' ? 0 : verdict === 'over' ? 1 : 2;

  return {
    variant: 'subestima-sobreestima',
    statement: r`En la figura se ve la gráfica de $f(x) = ${fn.tex}$ en $[${a}, ${b}]$, dividido en $${n}$ partes iguales. Se aproxima el área bajo la curva con $${n}$ rectángulos, usando ${METHOD_TEXT[method]}. ¿Qué se puede asegurar de esa estimación?`,
    figure: rectFigure(fn, a, b, dx, n, method, false),
    answer: ans.choice(options, correct, { fixedOrder: true }),
    seconds: 60,
    hints: [
      method === 'med'
        ? r`Fíjate en cómo se curva la gráfica (hacia arriba o hacia abajo) y compárala con la recta tangente en el punto medio de un subintervalo.`
        : r`¿La función sube o baja de izquierda a derecha? Compara, en un subintervalo, el valor en el extremo que se usa con los demás valores de la curva.`,
    ],
    solution: [
      step(
        method === 'med' ? r`Observa cómo se curva la gráfica: ${fn.curvWhy}.` : r`Decide si $f$ es creciente o decreciente en $[${a}, ${b}]$: ${fn.monoWhy}.`,
        undefined,
        method === 'med'
          ? { prompt: r`¿Hacia dónde se curva la gráfica de $f$?`, answer: ans.choice(['Hacia arriba', 'Hacia abajo', 'No se curva (es una recta)'], fn.curv === 'convex' ? 0 : fn.curv === 'concave' ? 1 : 2, { fixedOrder: true }) }
          : { prompt: r`En $[${a}, ${b}]$, ¿$f$ es creciente o decreciente?`, answer: ans.choice(['Creciente', 'Decreciente', 'Constante'], fn.mono === 'inc' ? 0 : 1, { fixedOrder: true }) },
      ),
      step(why),
      step(
        verdict === 'under'
          ? r`Conclusión: la suma es una **subestimación** del área. En la figura, ${method === 'med' ? 'los rectángulos cubren en conjunto menos área que la que hay bajo la curva' : 'los rectángulos quedan por debajo de la curva'}.`
          : verdict === 'over'
            ? r`Conclusión: la suma es una **sobreestimación** del área. ${method === 'med' ? 'En la figura, los rectángulos cubren en conjunto más área que la que hay bajo la curva.' : 'En la figura, los rectángulos sobresalen de la curva.'}`
            : r`Conclusión: en este caso la suma es **exacta**.`,
        undefined,
        undefined,
        rectFigure(fn, a, b, dx, n, method, true),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/area-aproximada',

  lesson: {
    intro: r`Cuando una región tiene borde curvo no hay una fórmula directa para su área, pero sí para la de un rectángulo. Se cubre la región con rectángulos de igual ancho, se suman sus áreas y se obtiene una estimación. Con más rectángulos el resultado mejora. Lo mismo sirve para estimar la distancia recorrida si solo conoces la rapidez en algunos instantes.`,

    visual: {
      text: r`Las tres figuras aproximan el área bajo la curva \rojo{roja} $y = x^{2}$ en $[0, 4]$ con $4$ rectángulos \azul{azules}, de ancho $\Delta x = 1$. Lo único que cambia es **dónde** se mide la altura: en el extremo \naranja{izquierdo}, en el \naranja{derecho} o en el \naranja{punto medio} de cada subintervalo.

$$\text{área} \approx \azul{\Delta x}\,\Big[ f(x_1^{*}) + f(x_2^{*}) + \dots + f(x_n^{*}) \Big], \qquad \azul{\Delta x} = \frac{b - a}{n}$$

Compara: con extremos izquierdos los rectángulos quedan por debajo de la curva (la curva sube) y con extremos derechos sobresalen. El punto medio compensa y se acerca más.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-1, 18],
            fns: [{ expr: 'x^2', color: 'rojo' }],
            areas: [0, 1, 2, 3].map((j) => ({ expr: String(j * j), from: j, to: j + 1, color: 'azul' as const })),
            points: [0, 1, 2, 3].map((j) => ({ x: j, y: j * j, color: 'naranja' as const })),
            alt: 'Parábola roja de cero a cuatro con cuatro rectángulos azules que tocan la curva en su esquina superior izquierda; quedan por debajo de la curva.',
          }),
          caption: r`Extremos izquierdos: $1\,(0 + 1 + 4 + 9) = 14$. Se queda corto.`,
        },
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-1, 18],
            fns: [{ expr: 'x^2', color: 'rojo' }],
            areas: [1, 2, 3, 4].map((j) => ({ expr: String(j * j), from: j - 1, to: j, color: 'azul' as const })),
            points: [1, 2, 3, 4].map((j) => ({ x: j, y: j * j, color: 'naranja' as const })),
            alt: 'Parábola roja de cero a cuatro con cuatro rectángulos azules que tocan la curva en su esquina superior derecha; sobresalen de la curva.',
          }),
          caption: r`Extremos derechos: $1\,(1 + 4 + 9 + 16) = 30$. Se pasa.`,
        },
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-1, 18],
            fns: [{ expr: 'x^2', color: 'rojo' }],
            areas: [0.5, 1.5, 2.5, 3.5].map((m, j) => ({ expr: String(m * m), from: j, to: j + 1, color: 'azul' as const })),
            points: [0.5, 1.5, 2.5, 3.5].map((m) => ({ x: m, y: m * m, color: 'naranja' as const })),
            alt: 'Parábola roja de cero a cuatro con cuatro rectángulos azules cuya tapa horizontal cruza la curva en el punto medio de cada subintervalo.',
          }),
          caption: r`Puntos medios: $1\,(0.25 + 2.25 + 6.25 + 12.25) = 21$. El área real es $\frac{64}{3} \approx 21.33$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres saber cuánta pintura cubre una colina dibujada en una pared. No hay una fórmula para esa forma curva, pero sí para un rectángulo: base por altura. ' +
        'Entonces parte la base en pedazos iguales y sobre cada pedazo levanta un rectángulo. ' +
        'El ancho de cada uno es la longitud total entre el número de pedazos. La altura la decides tú: puedes medirla en el borde izquierdo del pedazo, en el borde derecho, o justo a la mitad. ' +
        'Suma las alturas, multiplica por el ancho, y ya tienes una estimación. ' +
        'Si la curva sube, medir a la izquierda se queda corto y medir a la derecha se pasa. Medir a la mitad suele ser lo más preciso. ' +
        'Y si en vez de una curva tienes una tabla de rapideces, el truco es el mismo: rapidez por tiempo da distancia en cada intervalo.',
      mnemonic: 'Ancho por la suma de las alturas: la curva solo decide dónde medir.',
      selfTalk: '¿Por qué, si la curva va subiendo, los rectángulos con extremos izquierdos se quedan por debajo del área real?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ continua en $[a, b]$. Se divide $[a, b]$ en $n$ subintervalos de igual ancho

$$\Delta x = \frac{b - a}{n}, \qquad x_i = a + i\,\Delta x \quad (i = 0, 1, \dots, n).$$

Si $x_i^{*}$ es un punto de muestra de $[x_{i-1}, x_i]$, el área bajo la curva se aproxima con $\sum_{i=1}^{n} f(x_i^{*})\,\Delta x$. Los casos usuales:

- **Extremos izquierdos:** $x_i^{*} = x_{i-1}$ (suma $L_n$).
- **Extremos derechos:** $x_i^{*} = x_i$ (suma $R_n$).
- **Puntos medios:** $x_i^{*} = \frac{x_{i-1} + x_i}{2}$ (suma $M_n$).

**Procedimiento.**

1. Calcula $\Delta x = \frac{b-a}{n}$.
2. Determina los $n$ puntos de muestra.
3. Evalúa $f$ en cada uno y suma los valores.
4. Multiplica la suma por $\Delta x$.

**Notas.**

- Si $f$ es creciente, $L_n$ subestima el área y $R_n$ la sobreestima; si es decreciente, ocurre al revés.
- Si $v(t) \ge 0$ es la rapidez, las mismas sumas estiman la distancia recorrida.
- Con $n$ mayor, la estimación suele mejorar.`,
      terms: [
        { term: 'Subintervalo', def: r`Cada una de las $n$ partes iguales en que se divide $[a, b]$; mide $\Delta x = \frac{b-a}{n}$.` },
        { term: 'Punto de muestra', def: r`El valor de $x$ dentro de un subintervalo donde se mide la altura del rectángulo.` },
        { term: 'Suma de Riemann', def: r`Suma $\sum f(x_i^{*})\,\Delta x$ de las áreas de los rectángulos; aproxima el área bajo la curva.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $s$ y observa los cuatro rectángulos bajo $y = x^{2}$. **Predice** antes de cada cambio qué le pasa a la suma. Luego haz esto: 1) con $s = 0$, ¿qué tipo de extremos estás usando y cuánto da la suma? 2) con $s = 1$, ¿y ahora? 3) busca el valor de $s$ que acerque más la suma al área real ($\frac{64}{3} \approx 21.33$). ¿Es el que esperabas? Después haz la cuenta a mano para $s = 0.5$ y compárala con el indicador.`,
      explore: {
        params: [{ name: 's', label: 's', min: 0, max: 1, step: 0.1, value: 0 }],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-1, 18],
          fns: [{ expr: 'x^2', color: 'rojo' }],
          areas: [0, 1, 2, 3].map((j) => ({ expr: `(${j}+s)^2`, from: j, to: j + 1, color: 'azul' as const })),
          points: [0, 1, 2, 3].map((j) => ({ x: `${j}+s`, y: `(${j}+s)^2`, color: 'naranja' as const })),
          alt: 'Parábola roja con cuatro rectángulos azules; el deslizador mueve el punto donde se mide la altura dentro de cada subintervalo, desde el extremo izquierdo hasta el derecho.',
        }),
        readouts: [
          { label: r`Suma con $n = 4$`, expr: '(0+s)^2+(1+s)^2+(2+s)^2+(3+s)^2', decimals: 2 },
          { label: r`Área real`, expr: '64/3', decimals: 2 },
          { label: r`Error`, expr: '64/3-((0+s)^2+(1+s)^2+(2+s)^2+(3+s)^2)', decimals: 2 },
        ],
        prompt: r`$s = 0$ es \naranja{extremo izquierdo}, $s = 1$ es \naranja{extremo derecho} y $s = 0.5$ es el \naranja{punto medio} de cada subintervalo.`,
      },
    },

    formulas: [
      r`\Delta x = \frac{b - a}{n}`,
      r`\text{Área} \approx \Delta x \sum_{i=1}^{n} f(x_i^{*})`,
      r`\text{Izq.: } x_i^{*} = a + (i-1)\Delta x \qquad \text{Der.: } x_i^{*} = a + i\,\Delta x`,
      r`\text{Medio: } x_i^{*} = a + \left(i - \tfrac{1}{2}\right)\Delta x`,
    ],

    mistakes: [
      {
        wrong: r`Con $[1, 5]$ y $n = 4$: $\Delta x = 5 - 1 = 4$`,
        right: r`$\Delta x = \frac{5 - 1}{4} = 1$`,
        why: r`El ancho de cada rectángulo es la longitud del intervalo **dividida** entre el número de rectángulos, no la longitud completa.`,
      },
      {
        wrong: r`Con $n = 4$ y extremos izquierdos, sumar $f(x_0) + f(x_1) + f(x_2) + f(x_3) + f(x_4)$`,
        right: r`Solo $f(x_0) + f(x_1) + f(x_2) + f(x_3)$`,
        why: r`Hay $n$ rectángulos, así que se suman $n$ alturas (no $n + 1$). Los extremos izquierdos son $x_0, \dots, x_{n-1}$; los derechos, $x_1, \dots, x_n$.`,
      },
      {
        wrong: r`Entregar $f(x_1) + f(x_2) + f(x_3) + f(x_4)$ como el área`,
        right: r`$\Delta x\,\bigl[f(x_1) + f(x_2) + f(x_3) + f(x_4)\bigr]$`,
        why: r`Cada altura es solo un lado del rectángulo: falta multiplicar por la base $\Delta x$. Si $\Delta x = 1$ el error no se nota, pero sí en los demás casos.`,
      },
    ],

    realWorld: r`Así se estima la distancia que recorre un vehículo con las lecturas del velocímetro, el agua que entra a una presa con registros de caudal, o la energía consumida con lecturas de potencia cada cierto tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'tabla-velocidad':
        return tablaVelocidad(rng, level);
      case 'subestima-sobreestima':
        return subestima(rng, level);
      default:
        return rectangulos(rng, level);
    }
  },
});
