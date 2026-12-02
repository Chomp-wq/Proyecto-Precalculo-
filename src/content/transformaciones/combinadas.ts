/**
 * Transformaciones combinadas: y = a·f(b(x − h)) + k.
 * Aplicar una secuencia en el orden correcto, leer los parámetros, seguir un punto y leer una gráfica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import {
  BASES,
  curve,
  fDef,
  fr,
  lin,
  linDisp,
  rawCurve,
  sampleDomain,
  type Fn,
} from './_transformaciones-a';

const VARIANTS = ['secuencia-a-ecuacion', 'leer-parametros', 'punto-imagen', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const numAns = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));
/** Cociente `num / den = res` sin denominadores 1 ni -1 visibles. */
function quotient(numTex: string, den: Frac, res: Frac): string {
  if (den.equals(1)) return `${numTex} = ${fmt.num(res)}`;
  if (den.equals(-1)) return `-(${numTex}) = ${fmt.num(res)}`;
  return `\\frac{${numTex}}{${fmt.num(den)}} = ${fmt.num(res)}`;
}
const sh = (h: Frac): string => fmt.terms([[1, 'x'], [h.neg(), '']]);

/* -------------------------------------------------------------------------- */
/*  Secuencias de transformaciones                                             */
/* -------------------------------------------------------------------------- */

type Kind = 'rx' | 'ry' | 'vs' | 'vsh' | 'hsh' | 'hs';
interface OpI {
  kind: Kind;
  /** vs, hs: factor de la gráfica; vsh: + arriba; hsh: + derecha. */
  v: Frac;
}
/** y = a·f(m·x + c) + k */
interface State {
  a: Frac;
  k: Frac;
  m: Frac;
  c: Frac;
}

const START: State = { a: Frac.of(1), k: Frac.of(0), m: Frac.of(1), c: Frac.of(0) };

function applyOp(s: State, o: OpI): State {
  switch (o.kind) {
    case 'rx':
      return { ...s, a: s.a.neg(), k: s.k.neg() };
    case 'vs':
      return { ...s, a: s.a.mul(o.v), k: s.k.mul(o.v) };
    case 'vsh':
      return { ...s, k: s.k.add(o.v) };
    case 'hsh':
      return { ...s, c: s.c.sub(s.m.mul(o.v)) };
    case 'hs':
      return { ...s, m: s.m.div(o.v) };
    case 'ry':
      return { ...s, m: s.m.neg() };
  }
}

const argTex = (s: State): string => linDisp(lin(s.m, s.c)).tex;
const argEx = (s: State): string => linDisp(lin(s.m, s.c)).ex;

/** `-2f(x - 3) + 1` con f genérica. */
const genericTex = (s: State): string => fmt.terms([[s.a, `f(${argTex(s)})`], [s.k, '']]);

/** Frase que describe una operación (empieza con «Se …»). */
function describeOp(o: OpI): string {
  const v = o.v;
  switch (o.kind) {
    case 'rx':
      return r`Se refleja respecto al eje $x$`;
    case 'ry':
      return r`Se refleja respecto al eje $y$`;
    case 'vs':
      return v.cmp(1) > 0
        ? r`Se estira verticalmente por un factor de $${fmt.num(v)}$`
        : r`Se comprime verticalmente por un factor de $${fmt.num(v)}$`;
    case 'hs':
      return v.cmp(1) > 0
        ? r`Se estira horizontalmente por un factor de $${fmt.num(v)}$`
        : r`Se comprime horizontalmente por un factor de $${fmt.num(v)}$`;
    case 'vsh':
      return r`Se desplaza ${v.sign() > 0 ? `$${fmt.num(v)}$ ${v.cmp(1) === 0 ? 'unidad' : 'unidades'} hacia arriba` : `$${fmt.num(v.abs())}$ ${v.abs().cmp(1) === 0 ? 'unidad' : 'unidades'} hacia abajo`}`;
    case 'hsh':
      return r`Se desplaza ${v.sign() > 0 ? `$${fmt.num(v)}$ ${v.cmp(1) === 0 ? 'unidad' : 'unidades'} a la derecha` : `$${fmt.num(v.abs())}$ ${v.abs().cmp(1) === 0 ? 'unidad' : 'unidades'} a la izquierda`}`;
  }
}

/** Expresión de x que sustituye a la x de la fórmula en una operación horizontal. */
function replacement(o: OpI): string {
  if (o.kind === 'hsh') return sh(o.v);
  if (o.kind === 'ry') return '-x';
  return linDisp(lin(o.v.inv())).tex;
}

/** Qué le pasa al argumento: `2x` pasa a `2(x - 3)`, que simplificado es `2x - 6`. */
function substitution(s: State, o: OpI): string {
  const R = replacement(o);
  const plain = s.m.equals(1) && s.c.isZero();
  const body = plain ? R : fmt.terms([[s.m, `(${R})`], [s.c, '']]);
  return body;
}

function opSteps(fn: Fn, ops: OpI[]): ReturnType<typeof step>[] {
  const out: ReturnType<typeof step>[] = [];
  let s = START;
  const hasHorizontal = ops.some((o) => o.kind === 'hsh' || o.kind === 'hs' || o.kind === 'ry');
  let askedVertical = false;
  ops.forEach((o, i) => {
    const before = s;
    s = applyOp(s, o);
    const horizontal = o.kind === 'hsh' || o.kind === 'hs' || o.kind === 'ry';
    let text: string;
    if (horizontal) {
      const sub = substitution(before, o);
      const was = argTex(before);
      text = r`${describeOp(o)}. Esto cambia cada $x$ de la fórmula por $${replacement(o)}$: el argumento $${was}$ se vuelve $${sub}$, que simplificado es $${argTex(s)}$.`;
    } else if (o.kind === 'vsh') {
      text = r`${describeOp(o)}. Se suma ese número a **toda** la fórmula que ya tienes (incluida la constante anterior).`;
    } else if (o.kind === 'rx') {
      text = r`${describeOp(o)}. Se cambia el signo de **toda** la fórmula que ya tienes (incluida la constante anterior).`;
    } else {
      text = r`${describeOp(o)}. Se multiplica por el factor **toda** la fórmula que ya tienes (incluida la constante anterior).`;
    }
    let ask: { prompt: string; answer: SimpleAnswer } | undefined;
    if (horizontal && !(o.kind === 'ry' && hasHorizontal && ops.some((q) => q.kind === 'hsh' || q.kind === 'hs'))) {
      ask = { prompt: r`¿Cuál es ahora el argumento de $f$?`, answer: ans.expr(argEx(s)) };
    } else if (!hasHorizontal && !askedVertical && (o.kind === 'vsh' || i === ops.length - 1)) {
      askedVertical = true;
      ask = o.kind === 'vsh'
        ? { prompt: r`¿Cuánto vale ahora la constante que se suma fuera de $f$?`, answer: numAns(s.k) }
        : { prompt: r`¿Por qué número queda multiplicada $f$ ahora (con signo)?`, answer: numAns(s.a) };
    }
    out.push(step(text, r`y = ${genericTex(s)}`, ask));
  });
  void fn;
  return out;
}

/** Oráculo independiente: compone las operaciones sobre cadenas del motor. */
function oracleExpr(fn: Fn, ops: OpI[]): string {
  let F: (u: string) => string = (u) => fn.exAt(`(${u})`);
  for (const o of ops) {
    const G = F;
    const v = ex.num(o.v);
    switch (o.kind) {
      case 'rx':
        F = (u) => `-(${G(u)})`;
        break;
      case 'vs':
        F = (u) => `(${v})*(${G(u)})`;
        break;
      case 'vsh':
        F = (u) => `(${G(u)}) + (${v})`;
        break;
      case 'hsh':
        F = (u) => G(`(${u}) - (${v})`);
        break;
      case 'hs':
        F = (u) => G(`(${u})/(${v})`);
        break;
      case 'ry':
        F = (u) => G(`-(${u})`);
        break;
    }
  }
  return F('x');
}

function randomSequence(rng: Rng, level: Level): { fn: Fn; ops: OpI[]; st: State } {
  for (let attempt = 0; attempt < 300; attempt++) {
    const f = (n: number, d = 1): Frac => Frac.of(n, d);
    let kinds: Kind[];
    let fnId: string;
    if (level === 1) {
      kinds = [rng.pick<Kind>(['rx', 'vs']), rng.pick<Kind>(['vsh', 'hsh'])];
      fnId = rng.pick(['sq', 'abs', 'sqrt', 'cube', 'inv']);
    } else if (level === 2) {
      kinds = [rng.pick<Kind>(['rx', 'vs']), 'hsh', 'vsh'];
      fnId = rng.pick(['sq', 'abs', 'sqrt', 'cube', 'inv']);
    } else {
      const horizontal: Kind = rng.pick<Kind>(['hs', 'hs', 'ry']);
      kinds = [horizontal, 'hsh', rng.pick<Kind>(['rx', 'vs']), 'vsh'];
      if (rng.bool(0.3)) kinds = kinds.filter((k) => k !== 'vsh');
      fnId = horizontal === 'ry' ? 'sqrt' : rng.pick(['sq', 'abs', 'sqrt', 'cube']);
    }
    const ops: OpI[] = rng.shuffle(kinds).map((kind): OpI => {
      switch (kind) {
        case 'vs':
          return { kind, v: level === 1 || fnId === 'inv' ? f(rng.pick([2, 3])) : rng.pick([f(2), f(3), f(1, 2)]) };
        case 'hs':
          return { kind, v: rng.pick([f(1, 2), f(1, 3), f(2)]) };
        case 'vsh':
        case 'hsh':
          return { kind, v: f(rng.intNZ(-5, 5)) };
        default:
          return { kind, v: f(1) };
      }
    });
    const st = ops.reduce(applyOp, START);
    if (st.k.isInt() && st.c.isInt() && st.m.d <= 2 && st.m.abs().cmp(3) <= 0 && st.a.abs().cmp(6) <= 0 && st.k.abs().cmp(12) <= 0 && st.c.abs().cmp(15) <= 0) {
      return { fn: BASES[fnId], ops, st };
    }
  }
  return { fn: BASES.sq, ops: [{ kind: 'rx', v: f1 }, { kind: 'hsh', v: Frac.of(2) }], st: applyOp(applyOp(START, { kind: 'rx', v: f1 }), { kind: 'hsh', v: Frac.of(2) }) };
}
const f1 = Frac.of(1);

/* -------------------------------------------------------------------------- */
/*  Variante 1: de la secuencia a la ecuación                                  */
/* -------------------------------------------------------------------------- */

function secuenciaAEcuacion(rng: Rng, level: Level): Problem {
  const { fn, ops, st } = randomSequence(rng, level);
  const L = lin(st.m, st.c);
  const g = curve(fn, st.a, L, st.k);
  const list = ops.map((o, i) => `${i + 1}. ${describeOp(o)}.`).join('\n');
  const steps = opSteps(fn, ops);
  steps.push(step(r`Sustituye $f(x) = ${fn.plain.tex}$ en la fórmula final.`, r`g(x) = ${g.tex}`));

  const hasHS = ops.some((o) => o.kind === 'hs' || o.kind === 'ry');
  const hasHsh = ops.some((o) => o.kind === 'hsh');
  const hints = [
    r`Aplica las transformaciones **una por una, en el orden dado**, actualizando la fórmula de $y$ después de cada una: lo que haces después afecta a todo lo que ya escribiste.`,
    hasHS && hasHsh
      ? r`Las operaciones horizontales actúan sobre la $x$: para desplazar $h$ unidades a la derecha, cambia **cada** $x$ de la fórmula actual por $x - h$ (aunque ya sea $2x$); para comprimir, cambia $x$ por $nx$.`
      : r`Un estiramiento o una reflexión vertical multiplica **toda** la fórmula (también la constante que ya se había sumado); un desplazamiento vertical suma al final.`,
  ];

  return {
    variant: 'secuencia-a-ecuacion',
    statement: r`Se parte de la gráfica de $${fDef(fn)}$ y se aplican, en este orden, las siguientes transformaciones:

${list}

Escribe la ecuación $g(x)$ de la gráfica que resulta.`,
    answer: ans.expr(g.ex, { domain: sampleDomain(fn, L) }),
    answerLatex: g.tex,
    oracle: { kind: 'equiv', expr: oracleExpr(fn, ops) },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 130,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: leer los parámetros                                            */
/* -------------------------------------------------------------------------- */

function leerParametros(rng: Rng, level: Level): Problem {
  let a = Frac.of(2);
  let b = Frac.of(1);
  let h = Frac.of(1);
  let k = Frac.of(1);
  const unfactored = level === 3 && rng.bool(0.75);
  for (let i = 0; i < 100; i++) {
    a = fr(rng.pick([-1, 2, -2, 3, -3, 1]));
    if (level === 3 && rng.bool(0.3)) a = Frac.of(rng.pick([1, -1]), 2);
    b = level === 1 ? fr(1) : level === 2 ? rng.pick([fr(-1), fr(2), fr(3), Frac.of(1, 2)]) : rng.pick([fr(-1), fr(2), fr(-2), fr(3), Frac.of(1, 2), Frac.of(-1, 2)]);
    h = fr(rng.intNZ(-5, 5));
    k = fr(rng.intNZ(-5, 5));
    if (!unfactored || b.mul(h).isInt()) break;
  }
  const withB = level > 1;
  const L = lin(b, b.mul(h).neg(), !unfactored);
  const arg = linDisp(L).tex;
  const gTex = fmt.terms([[a, `f(${arg})`], [k, '']]);
  const factoredArg = linDisp(lin(b, b.mul(h).neg(), true)).tex;

  const parts: [string, SimpleAnswer][] = [[r`Factor vertical $a$`, numAns(a)]];
  if (withB) parts.push([r`Factor dentro de $f$, $b$`, numAns(b)]);
  parts.push([r`Desplazamiento horizontal $h$`, numAns(h)], [r`Desplazamiento vertical $k$`, numAns(k)]);

  const form = withB ? r`a\,f\big(b(x - h)\big) + k` : r`a\,f(x - h) + k`;
  const steps = [
    step(r`Compara con la forma estándar $y = ${form}$: $a$ y $k$ son los números que están **fuera** de $f$; $b$ y $h$ salen de lo que está **dentro**.`),
  ];
  if (unfactored) {
    steps.push(
      step(
        r`Para leer $h$, **factoriza** el coeficiente de $x$ en el argumento y deja la forma $b(x - h)$.`,
        r`${arg} = ${factoredArg}`,
        { prompt: r`¿Cuánto vale $h$ (el número que se resta a $x$ dentro del paréntesis)?`, answer: numAns(h) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Lee lo que hay dentro de $f$: ${h.sign() > 0 ? `se resta $${fmt.num(h)}$ a $x$, así que $h = ${fmt.num(h)}$` : `aparece $x + ${fmt.num(h.abs())}$ $= x - (${fmt.num(h)})$, así que $h = ${fmt.num(h)}$`}${withB ? r` y $b = ${fmt.num(b)}$` : ''}.`,
        r`${factoredArg}`,
        { prompt: r`¿Cuánto vale $h$?`, answer: numAns(h) },
      ),
    );
  }
  steps.push(
    step(
      r`Lee lo de fuera: $a = ${fmt.num(a)}$${a.sign() < 0 ? ' (negativo: hay una reflexión respecto al eje $x$)' : ''} y $k = ${fmt.num(k)}$.`,
      withB ? r`a = ${fmt.num(a)},\quad b = ${fmt.num(b)},\quad h = ${fmt.num(h)},\quad k = ${fmt.num(k)}` : r`a = ${fmt.num(a)},\quad h = ${fmt.num(h)},\quad k = ${fmt.num(k)}`,
    ),
  );

  return {
    variant: 'leer-parametros',
    statement: r`La gráfica de $g(x) = ${gTex}$ se obtiene de la de $f$ con transformaciones. Escríbela en la forma $y = ${form}$ e indica el valor de cada parámetro (enteros o fracciones simplificadas).`,
    answer: ans.multi(parts),
    answerLatex: r`a = ${fmt.num(a)}${withB ? r`,\ b = ${fmt.num(b)}` : ''},\ h = ${fmt.num(h)},\ k = ${fmt.num(k)}`,
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`El signo de $h$ es contrario al que ves dentro del paréntesis: $x + 3$ significa $h = -3$.`,
      unfactored ? r`Si dentro de $f$ no ves $b(x - h)$ sino algo como $2x - 6$, saca $b$ como factor común para ver $h$.` : r`Lo que está fuera de $f$ (el factor y la constante) no cambia de signo al leerlo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: seguir un punto                                                */
/* -------------------------------------------------------------------------- */

function puntoImagen(rng: Rng, level: Level): Problem {
  let a = Frac.of(2);
  let b = Frac.of(1);
  let h = Frac.of(1);
  let k = Frac.of(1);
  let p = 2;
  let q = 1;
  for (let i = 0; i < 200; i++) {
    a = fr(rng.pick([-1, 2, -2, 3, -3, 1]));
    b = level === 1 ? fr(1) : level === 2 ? rng.pick([fr(2), fr(3), fr(-1), Frac.of(1, 2)]) : rng.pick([fr(2), fr(-1), fr(3), Frac.of(1, 2), fr(-2)]);
    h = fr(rng.intNZ(-5, 5));
    k = fr(rng.intNZ(-5, 5));
    p = rng.intNZ(-6, 6);
    q = rng.intNZ(-5, 5);
    if (Frac.of(p).div(b).isInt() && Math.abs(Frac.of(p).div(b).toNumber()) <= 8) break;
  }
  const u = Frac.of(p).div(b).add(h);
  const v = a.mul(q).add(k);
  const L = lin(b, b.mul(h).neg(), true);
  const gTex = fmt.terms([[a, `f(${linDisp(L).tex})`], [k, '']]);
  const reverse = level === 3;

  if (!reverse) {
    return {
      variant: 'punto-imagen',
      statement: r`El punto $P${fmt.point(p, q)}$ está en la gráfica de $f$. ¿Cuáles son las coordenadas del punto que le corresponde en la gráfica de $g(x) = ${gTex}$?`,
      answer: ans.tuple([u.toNumber(), v.toNumber()]),
      answerLatex: fmt.point(u, v),
      seconds: 70,
      hints: [
        r`En $x$: la gráfica de $g$ usa el valor de $f$ en $b(x - h)$. Pide que $b(x - h)$ sea igual a la $x$ original, $${p}$, y despeja $x$.`,
        r`En $y$: multiplica la altura original por $a$ y suma $k$.`,
      ],
      solution: [
        step(
          r`El punto de $g$ cumple $b(x - h) = ${p}$ (la $x$ original de $P$). Despeja $x$: primero divide entre $b$ y luego suma $h$.`,
          r`${fmt.coef(b, `(${sh(h)})`)} = ${p} \;\Longrightarrow\; x ${fmt.signed(h.neg())} = ${fmt.num(Frac.of(p).div(b))} \;\Longrightarrow\; x = ${fmt.num(u)}`,
          { prompt: r`¿Cuál es la coordenada $x$ del nuevo punto?`, answer: numAns(u) },
        ),
        step(
          r`La altura se multiplica por $a$ y se suma $k$: $g = a\cdot f + k$.`,
          r`y = ${fmt.num(a)} \cdot ${fmt.paren(q)} ${fmt.signed(k)} = ${fmt.num(v)}`,
          { prompt: r`¿Cuál es la coordenada $y$ del nuevo punto?`, answer: numAns(v) },
        ),
        step(r`El punto correspondiente de $g$ es $${fmt.point(u, v)}$.`),
      ],
    };
  }

  return {
    variant: 'punto-imagen',
    statement: r`El punto $Q${fmt.point(u, v)}$ está en la gráfica de $g(x) = ${gTex}$. ¿Qué punto de la gráfica de $f$ le corresponde?`,
    answer: ans.tuple([p, q]),
    answerLatex: fmt.point(p, q),
    seconds: 80,
    hints: [
      r`Deshaz las operaciones en orden inverso. Para la $x$: $x_f = b\,(x_g - h)$. Para la $y$: $y_f = \frac{y_g - k}{a}$.`,
      r`Comprueba al final: al transformar tu punto de $f$ con $g$ debes volver a $Q$.`,
    ],
    solution: [
      step(
        r`En $g$, la $x$ del punto es $x_g = ${fmt.num(u)}$ y lo de dentro de $f$ vale $b(x_g - h)$: eso es la $x$ de $f$.`,
        r`x_f = ${fmt.coef(b, `(${fmt.num(u)} ${fmt.signed(h.neg())})`)} = ${p}`,
        { prompt: r`¿Cuál es la coordenada $x$ del punto de $f$?`, answer: ans.num(p) },
      ),
      step(
        r`Para la altura, resta $k$ y divide entre $a$ (se deshace primero lo último que se hizo).`,
        r`y_f = ${quotient(r`${fmt.num(v)} ${fmt.signed(k.neg())}`, a, Frac.of(q))}`,
        { prompt: r`¿Cuál es la coordenada $y$ del punto de $f$?`, answer: ans.num(q) },
      ),
      step(r`El punto de $f$ es $${fmt.point(p, q)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: escribir la ecuación de una gráfica                            */
/* -------------------------------------------------------------------------- */

/** f(dx) para las funciones base (null si no es un entero cómodo o no está definida). */
function baseValue(id: string, dx: number): Frac | null {
  switch (id) {
    case 'sq':
      return Frac.of(dx * dx);
    case 'abs':
      return Frac.of(Math.abs(dx));
    case 'cube':
      return Frac.of(dx * dx * dx);
    case 'sqrt': {
      if (dx <= 0) return null;
      const s = Math.round(Math.sqrt(dx));
      return s * s === dx ? Frac.of(s) : null;
    }
    default:
      return Frac.of(1, dx);
  }
}

function desdeGrafica(rng: Rng, level: Level): Problem {
  const id = rng.pick(['sq', 'abs', 'sqrt', 'cube', 'inv']);
  const fn = BASES[id];
  let a = Frac.of(-1);
  let h = 0;
  let k = 0;
  let dx = 1;
  let y1 = 0;
  let fv = Frac.of(1);
  for (let i = 0; i < 400; i++) {
    const pool =
      level === 1
        ? [fr(-1), fr(1)]
        : level === 2
          ? [fr(-1), fr(2), fr(-2), fr(3), fr(-3), fr(1)]
          : id === 'inv'
            ? [fr(-2), fr(2), fr(3), fr(-3)]
            : [fr(-2), fr(2), Frac.of(1, 2), Frac.of(-1, 2), fr(3), fr(-3)];
    a = rng.pick(pool);
    h = rng.intNZ(-5, 5);
    k = rng.intNZ(-5, 5);
    dx = rng.intNZ(-6, 6);
    const v = baseValue(id, dx);
    if (!v) continue;
    const yy = a.mul(v).add(k);
    if (!yy.isInt()) continue;
    y1 = yy.toNumber();
    if (Math.abs(h + dx) > 7 || Math.abs(y1) > 7) continue;
    if (id !== 'inv' && id !== 'sqrt' && Math.abs(dx) > 3) continue;
    // El segundo punto debe distinguirse de la reflexión: nada de a·f(dx) = 0 salvo que ocurra por k.
    fv = v;
    break;
  }
  const L = lin(1, -h);
  const g = curve(fn, a, L, k);
  const keyName = id === 'inv' ? 'el punto donde se cruzan las asíntotas' : id === 'sqrt' ? 'el punto donde empieza la curva' : id === 'cube' ? 'el punto central (de inflexión)' : 'el vértice';
  const figure = graph({
    x: [-8, 8],
    y: [-8, 8],
    equalAspect: true,
    fns: [{ expr: g.ex, color: 'azul' }],
    points:
      id === 'inv'
        ? [{ x: h + dx, y: y1, color: 'rojo', label: fmt.point(h + dx, y1) }]
        : [
            { x: h, y: k, color: 'rojo', label: fmt.point(h, k) },
            { x: h + dx, y: y1, color: 'rojo', label: fmt.point(h + dx, y1) },
          ],
    vlines: id === 'inv' ? [{ at: h, color: 'morado', dashed: true, label: r`x = ${h}` }] : undefined,
    hlines: id === 'inv' ? [{ at: k, color: 'morado', dashed: true, label: r`y = ${k}` }] : undefined,
    alt: `Gráfica azul con ${keyName === 'el vértice' ? 'vértice' : keyName} en ${fmt.point(h, k)} y otro punto marcado en ${fmt.point(h + dx, y1)}.`,
  });
  const fvTex = fmt.num(fv);

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica azul se obtuvo a partir de la de $${fDef(fn)}$ con una reflexión o un estiramiento vertical y desplazamientos: es de la forma $y = a\,f(x - h) + k$. Escribe su ecuación $g(x)$.`,
    figure,
    answer: ans.expr(g.ex, { domain: sampleDomain(fn, L) }),
    answerLatex: g.tex,
    oracle: { kind: 'equiv', expr: rawCurve(fn, a, L, k) },
    seconds: 90,
    hints: [
      id === 'inv'
        ? r`Las asíntotas (rectas punteadas) te dicen $h$ y $k$: la vertical es $x = h$ y la horizontal es $y = k$.`
        : r`Lee ${keyName}: sus coordenadas son $(h, k)$.`,
      r`Con $h$ y $k$ conocidos, sustituye el otro punto marcado en $y = a\,f(x - h) + k$ y despeja $a$.`,
    ],
    solution: [
      step(
        id === 'inv'
          ? r`Las asíntotas de la gráfica son $x = ${h}$ y $y = ${k}$, así que $h = ${h}$ y $k = ${k}$.`
          : r`Lee ${keyName}: está en $${fmt.point(h, k)}$, así que $h = ${h}$ y $k = ${k}$.`,
        r`y = a\,f(x ${fmt.signed(-h)}) ${fmt.signed(k)}`,
        { prompt: r`¿Cuánto vale $k$?`, answer: ans.num(k) },
      ),
      step(
        r`Sustituye el otro punto $${fmt.point(h + dx, y1)}$ para hallar $a$: aquí $f(${h + dx} ${fmt.signed(-h)}) = f(${dx}) = ${fvTex}$.`,
        r`${y1} = a \cdot ${fmt.paren(fv)} ${fmt.signed(k)}`,
      ),
      step(
        r`Despeja $a$: pasa $k$ al otro lado (resta $${fmt.num(k)}$) y divide entre $f(${dx}) = ${fvTex}$.`,
        r`a = ${quotient(r`${y1} ${fmt.signed(-k)}`, fv, a)}`,
        { prompt: r`¿Cuánto vale $a$ (con signo)?`, answer: numAns(a) },
      ),
      step(r`Escribe la ecuación con $a = ${fmt.num(a)}$, $h = ${h}$ y $k = ${k}$.`, r`g(x) = ${g.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/combinadas',

  lesson: {
    intro: r`Casi siempre se combinan varias transformaciones a la vez: $y = a\,f(b(x - h)) + k$. Para no equivocarte hay que respetar el **orden**: lo que hagas después afecta a todo lo que ya hiciste. La regla práctica es primero estirar o reflejar y después desplazar, tanto en horizontal ($b$, luego $h$) como en vertical ($a$, luego $k$).`,

    visual: {
      text: r`La primera figura construye $y = \rojo{-2}\sqrt{x - \naranja{3}}\; \verde{+ 1}$ paso por paso. Parte de la curva \gris{punteada} $\sqrt{x}$. El número \rojo{$-2$} la refleja y la estira (curva \rojo{roja}); el \naranja{$3$} dentro de la raíz la mueve a la derecha (curva \naranja{naranja}); y el \verde{$+1$} fuera la sube (curva \azul{azul}, el resultado).

La segunda figura muestra por qué importa el orden en vertical: estirar por $2$ y luego subir $3$ da $2|x| + 3$ (\azul{azul}); subir $3$ y luego estirar por $2$ da $2(|x| + 3) = 2|x| + 6$ (\rojo{roja}). La tercera lo muestra en horizontal: desplazar $3$ y luego comprimir a la mitad da $\sqrt{2x - 3}$ (\rojo{roja}, empieza en $1.5$); comprimir y luego desplazar da $\sqrt{2(x - 3)}$ (\azul{azul}, empieza en $3$).`,
      figures: [
        {
          figure: graph({
            x: [-2, 10],
            y: [-8, 4],
            equalAspect: true,
            fns: [
              { expr: 'sqrt(x)', color: 'gris', dashed: true, label: r`f` },
              { expr: '-2*sqrt(x)', color: 'rojo', label: r`-2f(x)` },
              { expr: '-2*sqrt(x - 3)', color: 'naranja', label: r`-2f(x-3)` },
              { expr: '-2*sqrt(x - 3) + 1', color: 'azul', label: r`g` },
            ],
            points: [
              { x: 0, y: 0, color: 'gris' },
              { x: 3, y: 0, color: 'naranja' },
              { x: 3, y: 1, color: 'azul', label: r`(3, 1)` },
            ],
            alt: `Cuatro curvas de raíz cuadrada. La gris punteada empieza en el origen y sube; la roja es su reflejo estirado y baja; la naranja es la roja movida tres unidades a la derecha, empezando en tres coma cero; la azul es la naranja subida una unidad, empezando en tres coma uno.`,
          }),
          caption: r`De $\sqrt{x}$ a $\rojo{-2}\sqrt{x - \naranja{3}}\,\verde{+1}$: primero \rojo{refleja y estira}, luego \naranja{desplaza a la derecha} y al final \verde{sube}.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-1, 12],
            fns: [
              { expr: 'abs(x)', color: 'gris', dashed: true, label: r`f` },
              { expr: '2*abs(x) + 3', color: 'azul', label: r`2f+3` },
              { expr: '2*(abs(x) + 3)', color: 'rojo', label: r`2(f+3)` },
            ],
            points: [
              { x: 0, y: 3, color: 'azul', label: r`(0, 3)` },
              { x: 0, y: 6, color: 'rojo', label: r`(0, 6)` },
            ],
            alt: `Tres gráficas de valor absoluto: la gris punteada con vértice en el origen, la azul con vértice en cero coma tres y la roja con vértice en cero coma seis; la roja es más alta porque se estiró después de subir.`,
          }),
          caption: r`El orden cambia el resultado: \azul{estirar y luego subir} termina en $(0, 3)$; \rojo{subir y luego estirar} termina en $(0, 6)$.`,
        },
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 5],
            equalAspect: true,
            fns: [
              { expr: 'sqrt(x)', color: 'gris', dashed: true, label: r`f` },
              { expr: 'sqrt(2*x - 3)', color: 'rojo', label: r`f(2x-3)` },
              { expr: 'sqrt(2*(x - 3))', color: 'azul', label: r`f(2(x-3))` },
            ],
            points: [
              { x: 1.5, y: 0, color: 'rojo', label: r`(1.5, 0)` },
              { x: 3, y: 0, color: 'azul', label: r`(3, 0)` },
            ],
            alt: `Curva gris punteada de raíz cuadrada que empieza en el origen, curva roja que empieza en uno coma cinco y curva azul que empieza en tres, las dos comprimidas horizontalmente.`,
          }),
          caption: r`Horizontal: \rojo{desplazar 3 y luego comprimir} da $f(2x - 3)$ (inicio en $1.5$); \azul{comprimir y luego desplazar 3} da $f(2(x - 3))$ (inicio en $3$).`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando combinas varias transformaciones, el orden es lo más importante. Piensa en preparar una taza de café: primero lo concentras, después lo mueves de lugar. No es lo mismo. ' +
        'En la fórmula, lo que está afuera de la función actúa sobre la altura. Primero se multiplica, ya sea para estirar o para reflejar, y después se suma el desplazamiento vertical. ' +
        'Si lo haces al revés, la suma también se multiplica, y la gráfica queda en otro lugar. ' +
        'Lo que está adentro actúa sobre la equis. Primero el factor que comprime, estira o refleja, y después el desplazamiento horizontal, que se escribe equis menos hache dentro de un paréntesis. ' +
        'Para leer una fórmula como efe de dos equis menos seis, saca factor común: dos por equis menos tres. Entonces el desplazamiento es tres a la derecha, no seis. ' +
        'Y recuerda: cada transformación nueva se aplica a todo lo que ya tenías.',
      mnemonic: 'Primero estira o refleja; después desplaza. Adentro, la equis; afuera, la altura.',
      selfTalk: 'Explica con tus palabras por qué efe de dos equis menos seis se desplaza tres unidades a la derecha y no seis.',
    },

    reading: {
      text: r`**Definición.** La gráfica de
$$y = a\,f\big(b(x - h)\big) + k$$
se obtiene de la de $y = f(x)$ con: $|a|$ estiramiento o compresión vertical y reflexión respecto al eje $x$ si $a < 0$; $b$ estiramiento o compresión horizontal por un factor $\frac{1}{|b|}$ y reflexión respecto al eje $y$ si $b < 0$; $h$ desplazamiento horizontal ($h > 0$ a la derecha) y $k$ desplazamiento vertical ($k > 0$ hacia arriba).

**Orden recomendado.** Para pasar de $f(x)$ a $g(x)$:

1. Escala y refleja en horizontal (multiplica $x$ por $b$).
2. Desplaza en horizontal ($x \to x - h$).
3. Escala y refleja en vertical (multiplica por $a$).
4. Desplaza en vertical (suma $k$).

Los pasos horizontales y los verticales son independientes entre sí; lo que importa es el orden dentro de cada grupo. Un punto $(p, q)$ de $f$ pasa a $\left(\frac{p}{b} + h,\ aq + k\right)$.

**Para aplicar una secuencia dada.** Ve actualizando la fórmula: un desplazamiento horizontal cambia cada $x$ de la fórmula actual por $x - h$; una compresión cambia $x$ por $nx$; un estiramiento vertical multiplica **toda** la expresión (también las constantes ya sumadas).

**Para leer una fórmula.** Si el argumento de $f$ es $mx + c$, factoriza: $mx + c = m\left(x + \frac{c}{m}\right)$, de modo que $b = m$ y $h = -\frac{c}{m}$.

**Notas.**

- $2f(x) + 3$ y $2\big(f(x) + 3\big) = 2f(x) + 6$ son gráficas distintas.
- $f(2x - 6) = f\big(2(x - 3)\big)$: el desplazamiento es $3$, no $6$.
- Los puntos característicos (vértice, inicio, centro) siguen la regla $(p, q) \mapsto \left(\frac{p}{b} + h,\ aq + k\right)$.`,
      terms: [
        { term: 'Forma estándar', def: r`Escritura $y = a\,f(b(x - h)) + k$ en la que cada parámetro corresponde a una transformación.` },
        { term: 'Orden de las transformaciones', def: r`Secuencia en que se aplican; cada una actúa sobre el resultado de las anteriores.` },
        { term: 'Punto característico', def: r`Punto fácil de seguir en una gráfica (vértice, punto inicial, centro); sirve para ubicar la gráfica transformada.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los cuatro deslizadores, la curva azul es $g(x) = a\sqrt{b(x - h)} + k$ y la punteada es $\sqrt{x}$. Haz esto en orden y **predice** antes de cada paso: 1) Pon $h = 3$: ¿hacia dónde se mueve? 2) Añade $k = 2$. 3) Pon $a = -1$: ¿la curva se refleja respecto al eje $x$ o respecto a la recta horizontal que pasa por el punto inicial? ¿Cambió el punto inicial $(h, k)$? ¿Por qué? 4) Ahora pon $b = -1$ y observa hacia dónde abre. 5) Reproduce, solo con los deslizadores, una curva que empiece en $(-2, 1)$ y baje hacia la derecha. Anota los valores que usaste.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 0 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-8, 8],
          equalAspect: true,
          fns: [
            { expr: 'sqrt(x)', color: 'gris', dashed: true, label: r`f` },
            { expr: 'a*sqrt(b*(x - h)) + k', color: 'azul', label: r`g` },
          ],
          points: [{ x: 'h', y: 'k', color: 'rojo' }],
          alt: `Curva gris punteada de raíz cuadrada y curva azul g igual a a por raíz de b por x menos h, más k, con un punto rojo en el inicio h coma k.`,
        }),
        readouts: [
          { label: r`Punto inicial: $x = h$`, expr: 'h', decimals: 0 },
          { label: r`Punto inicial: $y = k$`, expr: 'k', decimals: 0 },
        ],
        prompt: r`Observa: $a$ sube o baja y refleja respecto al eje $x$; $b$ comprime o estira y refleja respecto al eje $y$; $h$ y $k$ solo mueven el punto inicial rojo $(h, k)$.`,
      },
    },

    formulas: [
      r`y = a\,f\big(b(x - h)\big) + k`,
      r`(p, q) \;\longmapsto\; \left(\tfrac{p}{b} + h,\ aq + k\right)`,
      r`f(mx + c) = f\big(m(x + \tfrac{c}{m})\big)`,
    ],

    mistakes: [
      {
        wrong: r`$f(2x - 6)$ desplaza la gráfica 6 unidades a la derecha.`,
        right: r`$f(2x - 6) = f\big(2(x - 3)\big)$: desplaza 3 unidades a la derecha (y comprime a la mitad).`,
        why: r`El desplazamiento es lo que se resta a $x$ **después de sacar el factor de $x$**. Si no factorizas, lees mal $h$.`,
      },
      {
        wrong: r`Desplazar $3$ a la derecha y luego comprimir a la mitad da $f\big(2(x - 3)\big)$.`,
        right: r`Da $f(2x - 3)$. Para obtener $f\big(2(x - 3)\big)$ hay que comprimir primero y desplazar después.`,
        why: r`Cada transformación horizontal cambia $x$ en la fórmula que ya tienes: tras desplazar tienes $f(x - 3)$ y al comprimir cambias cada $x$ por $2x$, lo que da $f(2x - 3)$.`,
      },
      {
        wrong: r`Estirar por $2$ y luego subir $3$ es $2\big(f(x) + 3\big)$.`,
        right: r`Es $2f(x) + 3$.`,
        why: r`Primero se multiplica y después se suma. Si escribes el $3$ dentro del paréntesis, también se multiplica y sube $6$.`,
      },
    ],

    realWorld: r`Para convertir datos a otra escala (temperatura, tiempo, dinero) se estira y se desplaza una gráfica base; por ejemplo, de grados Celsius a Fahrenheit se multiplica por $\frac{9}{5}$ y luego se suma $32$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'leer-parametros':
        return leerParametros(rng, level);
      case 'punto-imagen':
        return puntoImagen(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return secuenciaAEcuacion(rng, level);
    }
  },
});
