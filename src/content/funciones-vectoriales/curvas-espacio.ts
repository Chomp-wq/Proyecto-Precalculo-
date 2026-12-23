/**
 * Funciones vectoriales y curvas en el espacio: dominio, límites e identificación de la curva.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { BR, angTex } from './_funciones-vectoriales';

const VARIANTS = ['dominio', 'limite', 'identificar', 'proyeccion'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: dominio                                                        */
/* -------------------------------------------------------------------------- */

interface Comp {
  tex: string;
  expr: string;
  /** Condición en LaTeX (vacía si la componente existe para todo t). */
  cond: string;
  /** Dominio de la componente en notación del motor y en LaTeX. */
  dom: string;
  domTex: string;
  why: string;
}

const free = (rng: Rng): Comp => {
  const k = rng.int(1, 5);
  const m = rng.int(2, 5);
  const b = rng.sign() * k;
  const [tx, e] = rng.pick<[string, string]>([
    [fmt.terms([[1, 't^{2}'], [-k, '']]), ex.terms([[1, 't^2'], [-k, '']])],
    [fmt.linear(m, b, 't'), ex.linear(m, b, 't')],
    [r`e^{t}`, 'e^t'],
    [r`\cos t`, 'cos(t)'],
    [r`\sen t`, 'sen(t)'],
    ['t^{3}', 't^3'],
  ]);
  return { tex: tx, expr: e, cond: '', dom: 'R', domTex: r`\R`, why: 'está definida para todo número real' };
};

/** Cota inferior b: √(t − b) (incluye b) o ln(t − b) (no incluye b). */
function lower(b: number, log: boolean): Comp {
  const inner = fmt.linear(1, -b, 't');
  const innerE = ex.linear(1, -b, 't');
  return {
    tex: log ? r`\ln(${inner})` : r`\sqrt{${inner}}`,
    expr: log ? `ln(${innerE})` : `sqrt(${innerE})`,
    cond: r`${inner} ${log ? '>' : r`\ge`} 0 \;\Rightarrow\; t ${log ? '>' : r`\ge`} ${b}`,
    dom: ex.interval(b, 'inf', !log, false),
    domTex: fmt.interval(b, 'inf', !log, false),
    why: log ? 'el argumento del logaritmo debe ser positivo' : 'lo que está dentro de la raíz cuadrada no puede ser negativo',
  };
}

/** Cota superior a: √(a − t) o ln(a − t). */
function upper(a: number, log: boolean): Comp {
  const inner = fmt.terms([[a, ''], [-1, 't']]);
  const innerE = ex.terms([[a, ''], [-1, 't']]);
  return {
    tex: log ? r`\ln(${inner})` : r`\sqrt{${inner}}`,
    expr: log ? `ln(${innerE})` : `sqrt(${innerE})`,
    cond: r`${inner} ${log ? '>' : r`\ge`} 0 \;\Rightarrow\; t ${log ? '<' : r`\le`} ${a}`,
    dom: ex.interval('-inf', a, false, !log),
    domTex: fmt.interval('-inf', a, false, !log),
    why: log ? 'el argumento del logaritmo debe ser positivo' : 'lo que está dentro de la raíz cuadrada no puede ser negativo',
  };
}

function hole(rng: Rng, c: number): Comp {
  const den = fmt.linear(1, -c, 't');
  const denE = ex.linear(1, -c, 't');
  const k = rng.int(1, 5);
  return {
    tex: r`\frac{${k}}{${den}}`,
    expr: `${k}/(${denE})`,
    cond: r`${den} \neq 0 \;\Rightarrow\; t \neq ${c}`,
    dom: ex.union(ex.interval('-inf', c), ex.interval(c, 'inf')),
    domTex: fmt.union(fmt.interval('-inf', c), fmt.interval(c, 'inf')),
    why: 'el denominador no puede ser cero',
  };
}

function dominio(rng: Rng, level: Level): Problem {
  let comps: Comp[];
  let lo: number | null = null;
  let hi: number | null = null;
  let loClosed = false;
  let hiClosed = false;
  let cut: number | null = null;

  if (level === 1) {
    const which = rng.pick(['lower', 'upper', 'hole'] as const);
    const n = rng.int(-6, 6);
    const log = rng.bool();
    let main: Comp;
    if (which === 'lower') {
      lo = n;
      loClosed = !log;
      main = lower(n, log);
    } else if (which === 'upper') {
      hi = n;
      hiClosed = !log;
      main = upper(n, log);
    } else {
      cut = n;
      main = hole(rng, n);
    }
    const f1 = free(rng);
    let f2 = free(rng);
    for (let i = 0; i < 20 && f2.tex === f1.tex; i++) f2 = free(rng);
    comps = [main, f1, f2];
  } else {
    lo = rng.int(-6, 1);
    hi = lo + rng.int(level === 2 ? 2 : 3, 7);
    const logLo = rng.bool();
    const logHi = rng.bool();
    loClosed = !logLo;
    hiClosed = !logHi;
    comps = [lower(lo, logLo), upper(hi, logHi)];
    if (level === 2) comps.push(free(rng));
    else {
      cut = rng.int(lo + 1, hi - 1);
      comps.push(hole(rng, cut));
    }
  }
  comps = rng.shuffle(comps);

  const piece = (a: number | '-inf', b: number | 'inf', ca: boolean, cb: boolean): [string, string] => [
    ex.interval(a, b, ca, cb),
    fmt.interval(a, b, ca, cb),
  ];
  const build = (c: number | null, lc: boolean, hc: boolean): [string, string] => {
    const a = lo ?? '-inf';
    const b = hi ?? 'inf';
    if (c === null) return piece(a, b, lc, hc);
    const p1 = piece(a, c, lc, false);
    const p2 = piece(c, b, false, hc);
    return [ex.union(p1[0], p2[0]), fmt.union(p1[1], p2[1])];
  };
  const [dom, domTex] = build(cut, loClosed, hiClosed);

  const traps: { answer: string; message: string }[] = [];
  const flipped = build(cut, lo !== null && !loClosed, hi !== null && !hiClosed)[0];
  if (flipped !== dom) {
    traps.push({
      answer: flipped,
      message: r`Revisa los extremos: la raíz cuadrada admite el cero (corchete), pero el logaritmo no (paréntesis).`,
    });
  }
  if (cut !== null && (lo !== null || hi !== null)) {
    traps.push({
      answer: build(null, loClosed, hiClosed)[0],
      message: r`Falta excluir $t = ${cut}$, que anula un denominador.`,
    });
  }

  const restricted = comps.filter((c) => c.cond !== '');
  const steps: SolutionStep[] = [
    step(
      r`El dominio de $${BR}(t)$ es el conjunto de valores de $t$ para los que **las tres** componentes existen a la vez. Revisa qué componentes ponen condiciones.`,
    ),
  ];
  restricted.forEach((c, i) => {
    steps.push(
      step(
        r`En la componente $${c.tex}$, ${c.why}.`,
        c.cond,
        i === 0 ? { prompt: r`¿Cuál es el dominio de la componente $${c.tex}$? Escríbelo como intervalo.`, answer: ans.interval(c.dom) } : undefined,
      ),
    );
  });
  steps.push(
    step(
      restricted.length > 1
        ? r`Las demás componentes no restringen nada. Toma la **intersección** de todas las condiciones.`
        : r`Las otras componentes existen para todo $t$, así que solo cuenta esa condición.`,
      domTex,
    ),
  );

  return {
    variant: 'dominio',
    statement: r`Halla el dominio de la función vectorial $${BR}(t) = ${angTex(comps.map((c) => c.tex))}$. Escribe la respuesta en notación de intervalos.`,
    answer: ans.interval(dom),
    oracle: { kind: 'domain', f: restricted.map((c) => `(${c.expr})`).join(' + '), var: 't' },
    traps,
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: [
      r`Estudia cada componente por separado: busca raíces cuadradas, logaritmos y denominadores.`,
      r`El dominio de la función vectorial es la intersección de los dominios de sus componentes.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: límites                                                        */
/* -------------------------------------------------------------------------- */

interface Lim {
  tex: string;
  expr: string;
  value: string;
  valueTex: string;
  text: string;
  math: string;
  /** La sustitución directa da 0/0. */
  indet?: boolean;
}

const q = (n: number, d = 1): { value: string; valueTex: string } => ({ value: ex.frac(n, d), valueTex: fmt.frac(n, d) });

function directAt(rng: Rng, a: number, kind: number): Lim {
  const lim = r`\lim_{t \to ${a}}`;
  if (kind === 0) {
    const p = rng.intNZ(-3, 3);
    const c = rng.intNZ(-6, 6);
    const v = p * a * a + c;
    const tx = fmt.terms([[p, 't^{2}'], [c, '']]);
    return {
      tex: tx,
      expr: ex.terms([[p, 't^2'], [c, '']]),
      ...q(v),
      text: r`Es un polinomio, que es continuo: sustituye $t = ${a}$.`,
      math: r`${lim} \left(${tx}\right) = ${v}`,
    };
  }
  if (kind === 1) {
    const inner = fmt.linear(1, -a, 't');
    const k = rng.int(2, 6);
    return {
      tex: r`${k}e^{${inner}}`,
      expr: `${k}e^(${ex.linear(1, -a, 't')})`,
      ...q(k),
      text: r`La exponencial es continua y su exponente tiende a $0$.`,
      math: r`${lim} ${k}e^{${inner}} = ${k}e^{0} = ${k}`,
    };
  }
  const m = rng.int(2, 5);
  const c = m * m - a;
  const inner = fmt.linear(1, c, 't');
  return {
    tex: r`\sqrt{${inner}}`,
    expr: `sqrt(${ex.linear(1, c, 't')})`,
    ...q(m),
    text: r`La raíz es continua donde su interior es positivo: sustituye $t = ${a}$.`,
    math: r`${lim} \sqrt{${inner}} = \sqrt{${m * m}} = ${m}`,
  };
}

function factorAt(rng: Rng, a: number): Lim {
  const root = rng.intNZ(-5, 5, [a]);
  const num = fmt.terms([[1, 't^{2}'], [-(a + root), 't'], [a * root, '']]);
  const numE = ex.terms([[1, 't^2'], [-(a + root), 't'], [a * root, '']]);
  const den = fmt.linear(1, -a, 't');
  const other = fmt.linear(1, -root, 't');
  const v = a - root;
  return {
    tex: r`\frac{${num}}{${den}}`,
    expr: `(${numE})/(${ex.linear(1, -a, 't')})`,
    ...q(v),
    indet: true,
    text: r`La sustitución da $\frac{0}{0}$, así que factoriza el numerador y cancela $${den}$ (válido porque $t \neq ${a}$ al tomar el límite).`,
    math: r`\lim_{t \to ${a}} \frac{(${den})(${other})}{${den}} = \lim_{t \to ${a}} \left(${other}\right) = ${v}`,
  };
}

const sinLim = (k: number): Lim => ({
  tex: r`\frac{\sen ${k}t}{t}`,
  expr: `sen(${k}t)/t`,
  ...q(k),
  indet: true,
  text: r`Usa el límite notable $\lim_{u \to 0} \frac{\sen u}{u} = 1$ con $u = ${k}t$.`,
  math: r`\lim_{t \to 0} \frac{\sen ${k}t}{t} = ${k}\lim_{t \to 0} \frac{\sen ${k}t}{${k}t} = ${k}`,
});

const expLim = (k: number): Lim => ({
  tex: r`\frac{e^{${k}t} - 1}{t}`,
  expr: `(e^(${k}t) - 1)/t`,
  ...q(k),
  indet: true,
  text: r`Usa el límite notable $\lim_{u \to 0} \frac{e^{u} - 1}{u} = 1$ con $u = ${k}t$.`,
  math: r`\lim_{t \to 0} \frac{e^{${k}t} - 1}{t} = ${k}\lim_{t \to 0} \frac{e^{${k}t} - 1}{${k}t} = ${k}`,
});

const quotLim = (m: number): Lim => {
  const num = fmt.terms([[1, 't^{2}'], [m, 't']]);
  const res = fmt.linear(1, m, 't');
  return {
    tex: r`\frac{${num}}{t}`,
    expr: `(${ex.terms([[1, 't^2'], [m, 't']])})/t`,
    ...q(m),
    indet: true,
    text: r`Saca $t$ como factor común y cancélalo (al tomar el límite $t \neq 0$).`,
    math: r`\lim_{t \to 0} \frac{t\,(${res})}{t} = \lim_{t \to 0} (${res}) = ${m}`,
  };
};

const sqrtLim = (m: number): Lim => ({
  tex: r`\frac{\sqrt{t + ${m * m}} - ${m}}{t}`,
  expr: `(sqrt(t + ${m * m}) - ${m})/t`,
  ...q(1, 2 * m),
  indet: true,
  text: r`Multiplica arriba y abajo por el conjugado $\sqrt{t + ${m * m}} + ${m}$; el numerador se vuelve $t$, que se cancela.`,
  math: r`\lim_{t \to 0} \frac{1}{\sqrt{t + ${m * m}} + ${m}} = \frac{1}{${2 * m}}`,
});

const cosLim = (k: number): Lim => ({
  tex: r`\frac{1 - \cos ${k}t}{t^{2}}`,
  expr: `(1 - cos(${k}t))/t^2`,
  ...q(k * k, 2),
  indet: true,
  text: r`Multiplica por $1 + \cos ${k}t$: el numerador queda $\sen^{2} ${k}t$ y aparece el límite notable del seno al cuadrado.`,
  math: r`\lim_{t \to 0} \left(\frac{\sen ${k}t}{t}\right)^{2} \frac{1}{1 + \cos ${k}t} = \frac{${k * k}}{2}`,
});

function smooth0(rng: Rng): Lim {
  const k = rng.int(2, 6);
  const c = rng.intNZ(-6, 6);
  return rng.pick<Lim>([
    { tex: r`${k}\cos t`, expr: `${k}cos(t)`, ...q(k), text: r`El coseno es continuo y $\cos 0 = 1$.`, math: r`\lim_{t \to 0} ${k}\cos t = ${k}` },
    { tex: r`e^{${k}t}`, expr: `e^(${k}t)`, ...q(1), text: r`La exponencial es continua y $e^{0} = 1$.`, math: r`\lim_{t \to 0} e^{${k}t} = 1` },
    {
      tex: fmt.terms([[1, 't^{2}'], [c, '']]),
      expr: ex.terms([[1, 't^2'], [c, '']]),
      ...q(c),
      text: r`Es un polinomio: sustituye $t = 0$.`,
      math: r`\lim_{t \to 0} \left(${fmt.terms([[1, 't^{2}'], [c, '']])}\right) = ${c}`,
    },
  ]);
}

function infinityLims(rng: Rng): Lim[] {
  const p = rng.intNZ(-6, 6);
  const s = rng.int(2, 5);
  const c = rng.int(1, 7);
  const d = rng.int(1, 7);
  const k = rng.int(2, 5);
  const num = fmt.terms([[p, 't^{2}'], [c, '']]);
  const den = fmt.terms([[s, 't^{2}'], [d, '']]);
  const rational: Lim = {
    tex: r`\frac{${num}}{${den}}`,
    expr: `(${ex.terms([[p, 't^2'], [c, '']])})/(${ex.terms([[s, 't^2'], [d, '']])})`,
    ...q(p, s),
    text: r`Divide numerador y denominador entre $t^{2}$, la mayor potencia.`,
    math: r`\lim_{t \to \infty} \frac{${p} + \frac{${c}}{t^{2}}}{${s} + \frac{${d}}{t^{2}}} = ${fmt.frac(p, s)}`,
  };
  const others: Lim[] = [
    { tex: r`e^{-${k}t}`, expr: `e^(-${k}t)`, ...q(0), text: r`El exponente tiende a $-\infty$, así que la exponencial tiende a $0$.`, math: r`\lim_{t \to \infty} e^{-${k}t} = 0` },
    { tex: r`\arctan t`, expr: 'arctan(t)', value: 'pi/2', valueTex: r`\frac{\pi}{2}`, text: r`La gráfica de $\arctan t$ tiene la asíntota horizontal $y = \frac{\pi}{2}$ a la derecha.`, math: r`\lim_{t \to \infty} \arctan t = \frac{\pi}{2}` },
    { tex: r`\frac{\sen t}{t}`, expr: 'sen(t)/t', ...q(0), text: r`El seno está entre $-1$ y $1$ y el denominador crece sin límite (teorema de compresión).`, math: r`\lim_{t \to \infty} \frac{\sen t}{t} = 0` },
    {
      tex: r`\frac{${k}t}{t + ${c}}`,
      expr: `${k}t/(t + ${c})`,
      ...q(k),
      text: r`Divide numerador y denominador entre $t$.`,
      math: r`\lim_{t \to \infty} \frac{${k}}{1 + \frac{${c}}{t}} = ${k}`,
    },
  ];
  return rng.shuffle([rational, ...rng.pickN(others, 2)]);
}

function limite(rng: Rng, level: Level): Problem {
  let comps: Lim[];
  let at: number | 'inf' = 0;
  if (level === 1) {
    const a = rng.pick([1, 2, 3, -1, -2, 4]);
    at = a;
    const kinds = rng.pickN([0, 1, 2], 2);
    comps = rng.shuffle([factorAt(rng, a), directAt(rng, a, kinds[0]!), directAt(rng, a, kinds[1]!)]);
  } else if (level === 2) {
    const notable = rng.bool() ? sinLim(rng.int(2, 7)) : expLim(rng.int(2, 7));
    const second = rng.bool() ? quotLim(rng.intNZ(-7, 7)) : notable.expr.startsWith('sen') ? expLim(rng.int(2, 7)) : sinLim(rng.int(2, 7));
    comps = rng.shuffle([notable, second, smooth0(rng)]);
  } else if (rng.bool()) {
    comps = rng.shuffle([sqrtLim(rng.int(1, 6)), cosLim(rng.int(2, 5)), rng.bool() ? sinLim(rng.int(2, 7)) : expLim(rng.int(2, 7))]);
  } else {
    at = 'inf';
    comps = infinityLims(rng);
  }

  const atTex = at === 'inf' ? r`\infty` : `${at}`;
  const result = angTex(comps.map((c) => c.valueTex));
  const steps: SolutionStep[] = [
    step(r`El límite de una función vectorial se calcula **componente por componente**, siempre que los tres límites existan.`),
    ...comps.map((c, i) =>
      step(
        r`Componente ${i + 1}. ${c.text}`,
        c.math,
        i === 0 ? { prompt: r`¿Cuánto vale $\lim_{t \to ${atTex}} ${c.tex}$?`, answer: ans.exact(c.value) } : undefined,
      ),
    ),
    step(r`Junta los tres resultados en un vector.`, r`\lim_{t \to ${atTex}} ${BR}(t) = ${result}`),
  ];

  const traps: { answer: string[]; message: string }[] = [];
  if (comps.some((c) => c.indet && c.value !== '0')) {
    traps.push({
      answer: comps.map((c) => (c.indet ? '0' : c.value)),
      message: r`Una forma $\frac{0}{0}$ no vale $0$: es indeterminada y hay que transformarla (factorizar, racionalizar o usar un límite notable).`,
    });
  }

  return {
    variant: 'limite',
    statement: r`Calcula $\lim_{t \to ${atTex}} ${BR}(t)$ si $${BR}(t) = ${angTex(comps.map((c) => c.tex))}$. Da valores exactos.`,
    answer: ans.vector(comps.map((c) => c.value)),
    oracle: comps.map((c, i) => ({ kind: 'limit' as const, f: c.expr, var: 't', at, component: i })),
    traps,
    seconds: level === 1 ? 90 : level === 2 ? 110 : 160,
    hints: [
      r`Calcula por separado el límite de cada componente.`,
      at === 'inf'
        ? r`Cuando $t \to \infty$, piensa qué término domina en cada componente y qué asíntotas conoces.`
        : r`Prueba primero la sustitución directa; donde salga $\frac{0}{0}$, transforma la expresión.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: identificar la curva                                           */
/* -------------------------------------------------------------------------- */

const AXES = ['x', 'y', 'z'] as const;

/** Coloca la componente «fija» en el eje `axis` y las otras dos en orden. */
function place<T>(axis: number, first: T, second: T, fixed: T): [T, T, T] {
  const out: T[] = [first, second];
  out.splice(axis, 0, fixed);
  return out as [T, T, T];
}

const others = (axis: number): [string, string] => AXES.filter((_, i) => i !== axis) as unknown as [string, string];

interface Curve {
  comps: [string, string, string];
  correct: string;
  wrong: string[];
  steps: SolutionStep[];
}

function lineCurve(rng: Rng): Curve {
  let p: number[] = [1, 2, 3];
  let v: number[] = [2, -1, 1];
  for (let i = 0; i < 50; i++) {
    p = [rng.intNZ(-5, 5), rng.intNZ(-5, 5), rng.intNZ(-5, 5)];
    v = [rng.intNZ(-4, 4), rng.intNZ(-4, 4), rng.intNZ(-4, 4)];
    const cross = [p[1]! * v[2]! - p[2]! * v[1]!, p[2]! * v[0]! - p[0]! * v[2]!, p[0]! * v[1]! - p[1]! * v[0]!];
    if (cross.some((c) => c !== 0)) break;
  }
  const P = fmt.point(p[0]!, p[1]!, p[2]!);
  const V = fmt.vec(v[0]!, v[1]!, v[2]!);
  const P2 = fmt.point(v[0]!, v[1]!, v[2]!);
  const V2 = fmt.vec(p[0]!, p[1]!, p[2]!);
  return {
    comps: [fmt.linear(v[0]!, p[0]!, 't'), fmt.linear(v[1]!, p[1]!, 't'), fmt.linear(v[2]!, p[2]!, 't')],
    correct: r`La recta que pasa por $${P}$ con vector director $${V}$`,
    wrong: [
      r`La recta que pasa por $${P2}$ con vector director $${V2}$`,
      r`La recta que pasa por $${P}$ con vector director $${V2}$`,
      r`Una hélice que empieza en $${P}$ y sube en la dirección de $${V}$`,
    ],
    steps: [
      step(r`Las tres componentes son lineales en $t$, así que se puede separar el término independiente del que lleva $t$.`, r`${BR}(t) = ${fmt.vec(p[0]!, p[1]!, p[2]!)} + t\,${V}`),
      step(r`Esa es la ecuación vectorial de una recta: en $t = 0$ está en el punto $${P}$ y avanza en la dirección de $${V}$.`, r`P_0 = ${P}, \qquad \mathbf{v} = ${V}`),
    ],
  };
}

function circleCurve(rng: Rng, ellipse: boolean): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const a = rng.int(2, 6);
  const b = ellipse ? rng.intNZ(2, 7, [a]) : a;
  const h = rng.intNZ(-5, 5);
  const comps = place(axis, r`${a}\cos t`, r`${b}\sen t`, `${h}`);
  const plane = `${AXES[axis]} = ${h}`;
  const [p0, p1] = [AXES[axis]!, h];
  const center = fmt.point(...place(axis, 0, 0, h));
  if (!ellipse) {
    return {
      comps,
      correct: r`Una circunferencia de radio $${a}$ en el plano $${plane}$, con centro en $${center}$`,
      wrong: [
        r`Una circunferencia de radio $${a * a}$ en el plano $${plane}$, con centro en $${center}$`,
        r`Una circunferencia de radio $${a}$ en el plano $${p0} = 0$, con centro en el origen`,
        r`Una hélice de radio $${a}$ alrededor del eje $${p0}$`,
      ],
      steps: [
        step(r`Una componente es constante: toda la curva está en el plano $${plane}$.`, r`${p0} = ${p1}`),
        step(r`Las otras dos cumplen la identidad pitagórica.`, r`${u}^{2} + ${w}^{2} = ${a * a}\cos^{2} t + ${a * a}\sen^{2} t = ${a * a}`),
        step(r`Es una circunferencia de radio $\sqrt{${a * a}} = ${a}$, centrada en $${center}$.`),
      ],
    };
  }
  return {
    comps,
    correct: r`Una elipse en el plano $${plane}$, con semieje $${a}$ en la dirección $${u}$ y semieje $${b}$ en la dirección $${w}$`,
    wrong: [
      r`Una elipse en el plano $${plane}$, con semieje $${b}$ en la dirección $${u}$ y semieje $${a}$ en la dirección $${w}$`,
      r`Una circunferencia de radio $${a}$ en el plano $${plane}$`,
      r`Una hélice elíptica alrededor del eje $${p0}$`,
    ],
    steps: [
      step(r`Una componente es constante: toda la curva está en el plano $${plane}$.`, r`${p0} = ${p1}`),
      step(r`Despeja el coseno y el seno y usa $\cos^{2} t + \sen^{2} t = 1$.`, r`\frac{${u}^{2}}{${a * a}} + \frac{${w}^{2}}{${b * b}} = 1`),
      step(r`Es una elipse con semiejes $${a}$ (en $${u}$) y $${b}$ (en $${w}$).`),
    ],
  };
}

function helixCurve(rng: Rng): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const a = rng.int(2, 6);
  const k = rng.intNZ(-5, 5, [a, -a]);
  const comps = place(axis, r`${a}\cos t`, r`${a}\sen t`, fmt.coef(k, 't'));
  const ax = AXES[axis]!;
  return {
    comps,
    correct: r`Una hélice circular de radio $${a}$ alrededor del eje $${ax}$`,
    wrong: [
      r`Una hélice circular de radio $${a}$ alrededor del eje $${u}$`,
      r`Una circunferencia de radio $${a}$ en un plano perpendicular al eje $${ax}$`,
      r`Una hélice circular de radio $${Math.abs(k)}$ alrededor del eje $${ax}$`,
    ],
    steps: [
      step(r`Las componentes en $${u}$ y $${w}$ giran sobre una circunferencia.`, r`${u}^{2} + ${w}^{2} = ${a * a}`),
      step(r`La componente en $${ax}$ cambia de forma lineal con $t$: mientras el punto gira, también avanza a lo largo del eje $${ax}$.`, r`${ax} = ${fmt.coef(k, 't')}`),
      step(r`Es una hélice circular de radio $${a}$ sobre el cilindro $${u}^{2} + ${w}^{2} = ${a * a}$, cuyo eje es el eje $${ax}$.`),
    ],
  };
}

function parabolaCurve(rng: Rng): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const a = rng.intNZ(-4, 4);
  const h = rng.intNZ(-5, 5);
  const comps = place(axis, 't', monoT2(a), `${h}`);
  const plane = `${AXES[axis]} = ${h}`;
  const dir = a > 0 ? 'positiva' : 'negativa';
  const opp = a > 0 ? 'negativa' : 'positiva';
  return {
    comps,
    correct: r`Una parábola en el plano $${plane}$ que abre hacia la dirección ${dir} de $${w}$`,
    wrong: [
      r`Una parábola en el plano $${plane}$ que abre hacia la dirección ${opp} de $${w}$`,
      r`Una parábola en el plano $${plane}$ que abre hacia la dirección ${dir} de $${u}$`,
      r`Una recta contenida en el plano $${plane}$`,
    ],
    steps: [
      step(r`Una componente es constante: la curva está en el plano $${plane}$.`, r`${AXES[axis]} = ${h}`),
      step(r`Como $${u} = t$, sustituye en la otra componente para eliminar el parámetro.`, r`${w} = ${fmt.coef(a, `${u}^{2}`)}`),
      step(r`Es una parábola con vértice donde $${u} = 0$, que abre hacia la dirección ${dir} de $${w}$ porque el coeficiente es ${a > 0 ? 'positivo' : 'negativo'}.`),
    ],
  };
}

function monoT2(a: number): string {
  return fmt.coef(a, 't^{2}');
}

function coneCurve(rng: Rng): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const ax = AXES[axis]!;
  const a = rng.int(1, 4);
  const b = rng.int(1, 4);
  const comps = place(axis, fmt.coef(a, r`t\cos t`), fmt.coef(a, r`t\sen t`), fmt.coef(b, 't'));
  const lhs = `${u}^{2} + ${w}^{2}`;
  const k = Frac.of(a * a, b * b);
  const rhs = fmt.coef(k, `${ax}^{2}`);
  return {
    comps,
    correct: r`Una espiral que se abre al alejarse del origen, sobre el cono $${lhs} = ${rhs}$`,
    wrong: [
      r`Una hélice circular de radio $${a}$ sobre el cilindro $${lhs} = ${a * a}$`,
      r`Una espiral plana, contenida en el plano $${ax} = 0$`,
      r`Una circunferencia de radio $${a}$ en un plano perpendicular al eje $${ax}$`,
    ],
    steps: [
      step(r`Calcula la distancia al eje $${ax}$ al cuadrado: ya no es constante.`, r`${lhs} = ${fmt.coef(a * a, 't^{2}')}`),
      step(r`Como $${ax} = ${fmt.coef(b, 't')}$, despeja $t$ y sustituye: la curva cumple la ecuación de un cono.`, r`${lhs} = ${rhs}`),
      step(r`El radio $${a === 1 ? '' : a}|t|$ crece al alejarse del origen: es una espiral sobre un cono de eje $${ax}$ (con $t < 0$ recorre la otra hoja del cono).`),
    ],
  };
}

function tiltedCurve(rng: Rng): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const free = AXES[axis]!;
  const a = rng.int(2, 6);
  const m = rng.pick([1, -1, 2, -2]);
  // El coseno va en el eje `axis`; las otras dos comparten el seno.
  const comps = place(axis, r`${a}\sen t`, fmt.coef(m * a, r`\sen t`), r`${a}\cos t`);
  const plane = `${w} = ${fmt.coef(m, u)}`;
  return {
    comps,
    correct: r`Una elipse contenida en el plano $${plane}$`,
    wrong: [
      r`Una circunferencia de radio $${a}$ contenida en el plano $${plane}$`,
      r`Una hélice circular de radio $${a}$ alrededor del eje $${free}$`,
      r`Una elipse contenida en el plano $${free} = 0$`,
    ],
    steps: [
      step(r`Compara las dos componentes que llevan seno: una es múltiplo de la otra para todo $t$.`, r`${plane}`),
      step(r`La distancia al centro (el origen) no es constante, así que no es una circunferencia.`, r`x^{2} + y^{2} + z^{2} = ${a * a}\cos^{2} t + ${(1 + m * m) * a * a}\sen^{2} t`),
      step(r`Es una elipse en el plano $${plane}$, con semiejes $${a}$ (en la dirección $${free}$) y $${fmt.sqrt((1 + m * m) * a * a)}$.`),
    ],
  };
}

function segmentCurve(rng: Rng): Curve {
  const axis = rng.int(0, 2);
  const [u, w] = others(axis);
  const a = rng.int(2, 7);
  const h = rng.intNZ(-5, 5);
  const comps = place(axis, r`${a}\cos^{2} t`, r`${a}\sen^{2} t`, `${h}`);
  const A = fmt.point(...place(axis, a, 0, h));
  const B = fmt.point(...place(axis, 0, a, h));
  return {
    comps,
    correct: r`El segmento de recta que une $${A}$ con $${B}$`,
    wrong: [
      r`La recta completa que pasa por $${A}$ y $${B}$`,
      r`Una circunferencia de radio $${a}$ en el plano $${AXES[axis]} = ${h}$`,
      r`Un cuarto de circunferencia que va de $${A}$ a $${B}$`,
    ],
    steps: [
      step(r`Una componente es constante y las otras dos suman una constante: los puntos están sobre una recta.`, r`${u} + ${w} = ${a}(\cos^{2} t + \sen^{2} t) = ${a}`),
      step(r`Pero los cuadrados nunca son negativos: cada una se mueve solo entre $0$ y $${a}$.`, r`0 \le ${u} \le ${a}, \qquad 0 \le ${w} \le ${a}`),
      step(r`Por eso no se recorre toda la recta, sino el segmento entre $${A}$ y $${B}$ (de ida y vuelta).`),
    ],
  };
}

function identificar(rng: Rng, level: Level): Problem {
  const c =
    level === 1
      ? rng.pick([lineCurve, (g: Rng) => circleCurve(g, false)])(rng)
      : level === 2
        ? rng.pick([helixCurve, (g: Rng) => circleCurve(g, true), parabolaCurve])(rng)
        : rng.pick([coneCurve, tiltedCurve, segmentCurve])(rng);
  return {
    variant: 'identificar',
    statement: r`¿Qué curva describe $${BR}(t) = ${angTex(c.comps)}$, con $t \in \R$?`,
    answer: ans.choice([c.correct, ...c.wrong], 0),
    seconds: level === 1 ? 45 : level === 2 ? 60 : 80,
    hints: [
      r`Busca relaciones entre las componentes: ¿alguna es constante?, ¿dos de ellas cumplen una ecuación conocida?`,
      r`Escribe $x$, $y$, $z$ en función de $t$ y trata de eliminar el parámetro.`,
    ],
    solution: c.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: proyección sobre el plano xy                                   */
/* -------------------------------------------------------------------------- */

function proyeccion(rng: Rng, level: Level): Problem {
  const zc = rng.pick<string>(['t', r`e^{t}`, 't^{3}', r`${rng.int(2, 6)}t`]);
  const h = rng.intNZ(-4, 4);
  const k = rng.intNZ(-4, 4);
  let comps: [string, string];
  let lhs: string;
  let rhs: string;
  let eqTex: string;
  let pts: [number, number][];
  let steps: SolutionStep[];
  let hint: string;
  let trap: { answer: string; message: string } | null = null;
  let note = '';

  const sqT = (v: string, s: number): string => (s === 0 ? `${v}^{2}` : `(${fmt.linear(1, -s, v)})^{2}`);
  const sqE = (v: string, s: number): string => (s === 0 ? `${v}^2` : `(${ex.linear(1, -s, v)})^2`);

  if (level === 1) {
    if (rng.bool()) {
      const m = rng.intNZ(-4, 4);
      comps = [fmt.linear(1, h, 't'), fmt.linear(m, k, 't')];
      lhs = 'y';
      rhs = ex.terms([[m, 'x'], [k - m * h, '']]);
      eqTex = `y = ${fmt.linear(m, k - m * h)}`;
      pts = [-2, 0, 1, 3].map((t) => [t + h, m * t + k]);
      hint = r`Despeja $t$ de la primera componente y sustitúyelo en la segunda.`;
      steps = [
        step(r`Proyectar sobre el plano $xy$ es olvidar la coordenada $z$.`, r`x = ${comps[0]}, \qquad y = ${comps[1]}`),
        step(r`Despeja el parámetro de la primera ecuación.`, r`t = ${fmt.linear(1, -h, 'x')}`, { prompt: r`Despeja $t$ en términos de $x$.`, answer: ans.expr(ex.linear(1, -h), { vars: ['x'] }) }),
        step(r`Sustituye en $y$ y simplifica.`, eqTex),
      ];
    } else {
      const a = rng.int(2, 9);
      comps = [r`${a}\cos t`, r`${a}\sen t`];
      lhs = 'x^2 + y^2';
      rhs = `${a * a}`;
      eqTex = r`x^{2} + y^{2} = ${a * a}`;
      pts = [[a, 0], [0, a], [-a, 0], [0, -a]];
      hint = r`Busca la identidad que relaciona $\cos t$ y $\sen t$.`;
      trap = { answer: `x^2 + y^2 = ${a}`, message: r`El lado derecho es el radio **al cuadrado**: $${a}^{2} = ${a * a}$.` };
      steps = [
        step(r`Proyectar sobre el plano $xy$ es olvidar la coordenada $z$.`, r`x = ${a}\cos t, \qquad y = ${a}\sen t`),
        step(r`Eleva al cuadrado y suma.`, r`x^{2} + y^{2} = ${a * a}\,(\cos^{2} t + \sen^{2} t)`),
        step(r`Usa $\cos^{2} t + \sen^{2} t = 1$.`, eqTex),
      ];
    }
  } else if (level === 2) {
    const a = rng.int(2, 6);
    const b = rng.int(2, 6);
    comps = [fmt.terms([[h, ''], [a, r`\cos t`]]), fmt.terms([[k, ''], [b, r`\sen t`]])];
    lhs = a === b ? `${sqE('x', h)} + ${sqE('y', k)}` : `${sqE('x', h)}/${a * a} + ${sqE('y', k)}/${b * b}`;
    rhs = a === b ? `${a * a}` : '1';
    eqTex = a === b ? r`${sqT('x', h)} + ${sqT('y', k)} = ${a * a}` : r`\frac{${sqT('x', h)}}{${a * a}} + \frac{${sqT('y', k)}}{${b * b}} = 1`;
    pts = [[h + a, k], [h, k + b], [h - a, k], [h, k - b]];
    hint = r`Despeja $\cos t$ y $\sen t$ y usa la identidad pitagórica.`;
    trap = {
      answer: a === b ? `(${ex.linear(1, h)})^2 + (${ex.linear(1, k, 'y')})^2 = ${a * a}` : `(${ex.linear(1, h)})^2/${a * a} + (${ex.linear(1, k, 'y')})^2/${b * b} = 1`,
      message: r`Cuida los signos del centro: al despejar, el término independiente pasa **restando**.`,
    };
    steps = [
      step(r`Quédate con $x$ y $y$ y despeja el coseno y el seno.`, r`\cos t = \frac{${fmt.linear(1, -h, 'x')}}{${a}}, \qquad \sen t = \frac{${fmt.linear(1, -k, 'y')}}{${b}}`),
      step(r`Sustituye en $\cos^{2} t + \sen^{2} t = 1$.`, r`\left(\frac{${fmt.linear(1, -h, 'x')}}{${a}}\right)^{2} + \left(\frac{${fmt.linear(1, -k, 'y')}}{${b}}\right)^{2} = 1`, {
        prompt: r`¿Cuál es la coordenada $x$ del centro de la proyección de la curva sobre el plano $xy$?`,
        answer: ans.num(h),
      }),
      step(a === b ? r`Como los dos radios son iguales, es una circunferencia; multiplica por $${a * a}$.` : r`Es una elipse con centro $${fmt.point(h, k)}$.`, eqTex),
    ];
  } else {
    const kind = rng.pick(['secante', 'doble', 'exp'] as const);
    if (kind === 'secante') {
      const a = rng.int(2, 6);
      const b = rng.int(2, 6);
      comps = [r`${a}\sec t`, r`${b}\tan t`];
      lhs = `x^2/${a * a} - y^2/${b * b}`;
      rhs = '1';
      eqTex = r`\frac{x^{2}}{${a * a}} - \frac{y^{2}}{${b * b}} = 1`;
      pts = [0, 0.5, 1, -0.7].map((t) => [a / Math.cos(t), b * Math.tan(t)]);
      hint = r`Recuerda la identidad $\sec^{2} t = 1 + \tan^{2} t$.`;
      trap = { answer: `x^2/${a * a} + y^2/${b * b} = 1`, message: r`Con secante y tangente la identidad es $\sec^{2} t - \tan^{2} t = 1$: hay un signo menos.` };
      steps = [
        step(r`Despeja la secante y la tangente.`, r`\sec t = \frac{x}{${a}}, \qquad \tan t = \frac{y}{${b}}`),
        step(r`Usa la identidad $\sec^{2} t - \tan^{2} t = 1$: la proyección está sobre una hipérbola.`, eqTex),
      ];
    } else if (kind === 'doble') {
      const a = rng.int(1, 5);
      comps = [r`\sen t`, fmt.terms([[a, r`\cos 2t`], [k, '']])];
      lhs = 'y';
      rhs = ex.terms([[-2 * a, 'x^2'], [a + k, '']]);
      eqTex = r`y = ${fmt.terms([[-2 * a, 'x^{2}'], [a + k, '']])}`;
      pts = [0, 0.4, 1.2, -0.9].map((t) => [Math.sin(t), a * Math.cos(2 * t) + k]);
      note = r` (la proyección es solo el arco con $-1 \le x \le 1$; basta la ecuación)`;
      hint = r`Escribe $\cos 2t$ usando solo $\sen t$.`;
      steps = [
        step(r`Identifica $x = \sen t$ y usa la identidad del ángulo doble.`, r`\cos 2t = 1 - 2\sen^{2} t = 1 - 2x^{2}`),
        step(r`Sustituye en la segunda componente.`, r`y = ${a === 1 ? '' : a}\left(1 - 2x^{2}\right) ${fmt.signed(k)}`),
        step(r`Simplifica: es un arco de parábola.`, eqTex),
      ];
    } else {
      const m = rng.intNZ(-5, 5);
      const c = rng.intNZ(-6, 6);
      comps = [r`e^{t}`, fmt.terms([[m, r`e^{2t}`], [c, '']])];
      lhs = 'y';
      rhs = ex.terms([[m, 'x^2'], [c, '']]);
      eqTex = r`y = ${fmt.terms([[m, 'x^{2}'], [c, '']])}`;
      pts = [-1, 0, 0.5, 1].map((t) => [Math.exp(t), m * Math.exp(2 * t) + c]);
      note = r` (la proyección es solo la rama con $x > 0$; basta la ecuación)`;
      hint = r`Fíjate en que $e^{2t} = \left(e^{t}\right)^{2}$.`;
      steps = [
        step(r`Identifica $x = e^{t}$ y usa las leyes de los exponentes.`, r`e^{2t} = \left(e^{t}\right)^{2} = x^{2}`),
        step(r`Sustituye en la segunda componente.`, eqTex),
        step(r`Como $e^{t} > 0$, la proyección es solo la parte de la parábola con $x > 0$; la ecuación pedida es la del paso anterior.`),
      ];
    }
  }

  return {
    variant: 'proyeccion',
    statement: r`Sea $${BR}(t) = ${angTex([comps[0], comps[1], zc])}$. Escribe una ecuación en $x$ y $y$ que cumplan todos los puntos de la proyección de la curva sobre el plano $xy$${note}.`,
    answer: ans.eq(lhs, rhs, 'implicit', ['x', 'y']),
    oracle: { kind: 'through', points: pts.map(([x, y]) => ({ x, y })) },
    traps: trap ? [trap] : [],
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [r`La proyección solo usa las dos primeras componentes: elimina $t$ entre ellas.`, hint],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/curvas-espacio',

  lesson: {
    intro: r`Una **función vectorial** recibe un número $t$ y devuelve un vector: $${BR}(t) = \langle x(t), y(t), z(t) \rangle$. Si dibujas la punta de ese vector para cada $t$, obtienes una **curva en el espacio**. Sirve para describir el recorrido de un dron, de una partícula o de un satélite, donde $t$ suele ser el tiempo.`,

    visual: {
      text: r`Observa la curva \morado{morada}: cada punto es la punta del vector $${BR}(t)$ para un valor de $t$. Las dos primeras componentes, $\azul{\cos t}$ y $\azul{\sen t}$, hacen que el punto **gire**; la tercera, $\rojo{t/4}$, hace que **suba**. Girar y subir a la vez da una hélice.

$$${BR}(t) = \left\langle \azul{2\cos t},\ \azul{2\sen t},\ \rojo{t/4} \right\rangle$$

El vector \naranja{naranja} es $${BR}(0) = \langle 2, 0, 0 \rangle$. La segunda figura mira la curva desde arriba: la altura desaparece y solo queda la circunferencia.`,
      figures: [
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 4],
            curves: [{ x: '2*cos(t)', y: '2*sin(t)', z: 't/4', t: [0, 12.566], color: 'morado' }],
            vectors: [{ from: [0, 0, 0], to: [2, 0, 0], color: 'naranja', label: r`\mathbf{r}(0)` }],
            points: [{ at: [2, 0, 0], color: 'rojo' }],
            alt: 'Hélice morada que da dos vueltas mientras sube alrededor del eje vertical, con un vector naranja que va del origen a su punto inicial.',
          }),
          caption: r`Gira en $x$ y $y$, y sube en $z$: una hélice sobre el cilindro $x^{2} + y^{2} = 4$.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            parametric: [{ x: '2*cos(t)', y: '2*sin(t)', t: [0, 6.2832], color: 'azul' }],
            points: [{ x: 2, y: 0, color: 'rojo', label: r`t = 0` }],
            alt: 'Circunferencia azul de radio dos centrada en el origen: es la hélice vista desde arriba.',
          }),
          caption: r`Proyección sobre el plano $xy$: $x^{2} + y^{2} = 4$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una mosca que vuela por tu cuarto. En cada instante está en un lugar, y ese lugar tiene tres números: cuánto a lo largo, cuánto a lo ancho y cuánto de alto. ' +
        'Una función vectorial es justo eso: le das el tiempo y te devuelve los tres números. El rastro que deja la mosca es la curva. ' +
        'Para saber para qué tiempos existe, revisa cada uno de los tres números por separado y quédate con los tiempos que sirven para los tres a la vez. Basta que uno falle para que no haya punto. ' +
        'Para calcular un límite haces lo mismo: un límite por cada número, y los juntas. ' +
        'Y para reconocer la curva, pregúntate: si dos números giran como el coseno y el seno, hay una circunferencia; si además el tercero crece, es un resorte, una hélice. ' +
        'La idea central: una función vectorial son tres funciones que trabajan en equipo.',
      mnemonic: 'Uno por uno, y todos a la vez: dominio y límites se hacen componente por componente.',
      selfTalk: '¿Cómo explicarías por qué el dominio de la función vectorial es la intersección y no la unión de los dominios de sus componentes?',
    },

    reading: {
      text: r`**Definición.** Una función vectorial asigna a cada número real $t$ de su dominio un vector
$$${BR}(t) = \langle f(t),\ g(t),\ h(t) \rangle = f(t)\,\mathbf{i} + g(t)\,\mathbf{j} + h(t)\,\mathbf{k}.$$
El conjunto de puntos $(f(t), g(t), h(t))$ es la **curva** que describe; $x = f(t)$, $y = g(t)$, $z = h(t)$ son sus ecuaciones paramétricas.

**Procedimiento.**

1. **Dominio:** halla el dominio de cada componente e **interséctalos**.
2. **Límite:** $\lim_{t \to a} ${BR}(t) = \left\langle \lim_{t \to a} f(t),\ \lim_{t \to a} g(t),\ \lim_{t \to a} h(t) \right\rangle$, siempre que los tres existan.
3. **Identificar la curva:** elimina el parámetro buscando ecuaciones que cumplan $x$, $y$, $z$.

**Notas.**

- $${BR}$ es continua en $a$ si $\lim_{t \to a} ${BR}(t) = ${BR}(a)$, es decir, si sus tres componentes lo son.
- $\mathbf{P} + t\,\mathbf{v}$ con $\mathbf{v} \neq \mathbf{0}$ describe una recta.
- $\langle a\cos t,\ a\sen t,\ ct \rangle$ con $a > 0$ y $c \neq 0$ es una hélice circular sobre el cilindro $x^{2} + y^{2} = a^{2}$.
- La proyección sobre el plano $xy$ se obtiene al ignorar $z$; puede ser solo una parte de la curva que dé la ecuación.`,
      terms: [
        { term: 'Función vectorial', def: r`Función cuyo valor para cada número $t$ es un vector.` },
        { term: 'Curva en el espacio', def: r`Conjunto de puntos que recorre la punta de $${BR}(t)$.` },
        { term: 'Hélice', def: r`Curva que gira alrededor de un eje mientras avanza a lo largo de él.` },
      ],
    },

    kinesthetic: {
      activity: r`Vas a ver la hélice $\langle a\cos t,\ a\sen t,\ ct \rangle$ de perfil (plano $xz$). Antes de mover nada, **predice**: 1) ¿qué cambia al aumentar $a$?; 2) ¿qué cambia al aumentar $c$?; 3) ¿cómo se verá si $c = 0$? Mueve los deslizadores y comprueba. Después, con lápiz, calcula el punto para $t = 0$, $t = \pi$ y $t = 2\pi$ y localízalos en la curva.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'c', label: 'c', min: 0, max: 0.8, step: 0.1, value: 0.4 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-1, 11],
          parametric: [{ x: 'a*cos(t)', y: 'c*t', t: [0, 12.566], color: 'morado' }],
          alt: 'La hélice vista de perfil: una curva ondulada que sube, más ancha si aumenta el radio y más estirada si aumenta la subida.',
        }),
        readouts: [
          { label: r`Radio $a$`, expr: 'a', decimals: 1 },
          { label: r`Subida por vuelta $2\pi c$`, expr: '2*pi*c', decimals: 2 },
        ],
        prompt: r`El ancho lo controla $a$; lo que sube en cada vuelta es $2\pi c$.`,
      },
    },

    formulas: [
      r`\mathbf{r}(t) = \langle f(t),\ g(t),\ h(t) \rangle`,
      r`\lim_{t \to a} \mathbf{r}(t) = \left\langle \lim_{t \to a} f(t),\ \lim_{t \to a} g(t),\ \lim_{t \to a} h(t) \right\rangle`,
    ],

    mistakes: [
      {
        wrong: r`El dominio de $\langle \sqrt{t},\ \ln(2 - t),\ t \rangle$ es $[0, \infty)$`,
        right: r`$[0, 2)$`,
        why: r`Se revisó solo una componente. Las tres deben existir a la vez: se intersectan los dominios.`,
      },
      {
        wrong: r`$\lim_{t \to 0} \frac{\sen t}{t} = 0$ porque «el numerador es cero»`,
        right: r`$\lim_{t \to 0} \frac{\sen t}{t} = 1$`,
        why: r`$\frac{0}{0}$ es una forma indeterminada: hay que usar un límite notable, factorizar o racionalizar.`,
      },
      {
        wrong: r`$\langle \cos^{2} t,\ \sen^{2} t,\ 0 \rangle$ es la recta $x + y = 1$`,
        right: r`Es solo el segmento de esa recta con $0 \le x \le 1$`,
        why: r`Al eliminar el parámetro se pierden restricciones. Revisa qué valores pueden tomar las componentes.`,
      },
    ],

    realWorld: r`Las trayectorias de drones, brazos robóticos y animaciones en 3D se programan como funciones vectoriales del tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'limite':
        return limite(rng, level);
      case 'identificar':
        return identificar(rng, level);
      case 'proyeccion':
        return proyeccion(rng, level);
      default:
        return dominio(rng, level);
    }
  },
});

