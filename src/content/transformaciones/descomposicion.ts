/**
 * Descomponer una función compuesta: hallar la función interna, la externa, o el orden
 * de tres funciones simples cuya composición es h.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly, compile, evaluate } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { type Fn, absAff, lin, polyFn, pow, recipAff, sqrtAff } from './_transformaciones-b';

const VARIANTS = ['interna', 'externa', 'tres-funciones'] as const;
type Variant = (typeof VARIANTS)[number];

const XS = [-8, -6, -4.5, -3.5, -2, -1.25, -0.5, 0.5, 1.25, 2, 3.5, 5, 6.5, 8, 10];

/** Comprueba numéricamente que a(x) = b(x) donde están definidas (autoverificación del generador). */
function assertSame(a: string, b: string, what: string): void {
  let compared = 0;
  for (const x of XS) {
    let va: number;
    let vb: number;
    try {
      va = evaluate(a, { x });
      vb = evaluate(b, { x });
    } catch {
      continue;
    }
    if (!Number.isFinite(va) && !Number.isFinite(vb)) continue;
    if (Number.isFinite(va) !== Number.isFinite(vb) || Math.abs(va - vb) > 1e-7 * (1 + Math.abs(va))) {
      throw new Error(`Descomposición incorrecta (${what}): ${a} ≠ ${b} en x = ${x}`);
    }
    compared++;
  }
  if (compared < 3) throw new Error(`Descomposición con pocos puntos comparables (${what})`);
}

/** Comprueba numéricamente que f(g(x)) = h(x) donde está definida (f y g en sintaxis del motor, f con variable x). */
function assertComp(fE: string, gE: string, hE: string, what: string): void {
  let compared = 0;
  for (const x of XS) {
    let gv: number;
    let fv: number;
    let hv: number;
    try {
      gv = evaluate(gE, { x });
      fv = evaluate(fE, { x: gv });
      hv = evaluate(hE, { x });
    } catch {
      continue;
    }
    if (!Number.isFinite(fv) && !Number.isFinite(hv)) continue;
    if (Number.isFinite(fv) !== Number.isFinite(hv) || Math.abs(fv - hv) > 1e-7 * (1 + Math.abs(hv))) {
      throw new Error(`f(g(x)) ≠ h(x) (${what}): f = ${fE}, g = ${gE}, h = ${hE}, x = ${x}`);
    }
    compared++;
  }
  if (compared < 3) throw new Error(`Pocos puntos comparables (${what})`);
}

/** Funciones básicas con su escritura para el motor (variable libre). */
interface Base {
  fn: Fn;
  exf: (v: string) => string;
}
const B_CUBO: Base = { fn: pow(3), exf: (v) => `${v}^3` };
const B_CUAD: Base = { fn: pow(2), exf: (v) => `${v}^2` };
const B_QUINTA: Base = { fn: pow(5), exf: (v) => `${v}^5` };
const B_RAIZ: Base = { fn: sqrtAff(1, 0), exf: (v) => `sqrt(${v})` };
const B_RECIP: Base = { fn: recipAff(1, 1, 0), exf: (v) => `1/${v}` };
const B_ABS: Base = { fn: absAff(1, 0), exf: (v) => `abs(${v})` };

function randLin(rng: Rng, allowNeg = true): Poly {
  for (;;) {
    const a = rng.pick(allowNeg ? [1, 2, 3, -1, -2, 4] : [1, 2, 3, 4]);
    const b = rng.int(-6, 6);
    if (a === 1 && b === 0) continue;
    return Poly.of(a, b);
  }
}

/** Interna g tal que base(g(x)) esté definida en varios puntos. */
function pickInner(rng: Rng, level: Level, base: Base): Poly {
  for (let i = 0; i < 100; i++) {
    const g = level === 1 ? randLin(rng, false) : rng.bool(0.7) ? randQuad(rng) : randLin(rng);
    const fn = compile(base.exf(`(${g.toExpr()})`), ['x']);
    if (XS.filter((x) => Number.isFinite(fn(x))).length >= 7) return g;
  }
  return Poly.of(1, 0, 2);
}

function randQuad(rng: Rng): Poly {
  const k = rng.int(0, 2);
  if (k === 0) return Poly.of(1, 0, rng.intNZ(-7, 7));
  if (k === 1) return Poly.of(rng.pick([2, 3, -1]), 0, rng.intNZ(-5, 5));
  return Poly.of(1, rng.intNZ(-5, 5), 0);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar la función interna (se da la externa)                   */
/* -------------------------------------------------------------------------- */

function internaProblem(rng: Rng, level: Level): Problem {
  let kind: 'directa' | 'raiz-desplazada' | 'recip-desplazada' | 'afin' = 'directa';
  if (level === 3) kind = rng.pick(['raiz-desplazada', 'recip-desplazada', 'afin']);

  if (kind === 'directa') {
    const base = rng.pick([B_CUBO, B_RAIZ, B_RECIP, B_QUINTA]);
    const g = pickInner(rng, level, base);
    const f = base.fn;
    // En el nivel 2 la raíz lleva un radicando positivo para no distraer con dominios.
    const gUse = g;
    const gTex = gUse.toLatex();
    const hTex = f.tex(gTex);
    assertComp(base.exf('x'), gUse.toExpr(), base.exf(`(${gUse.toExpr()})`), 'interna directa');
    return {
      variant: 'interna',
      statement: r`Sean $f(x) = ${f.tex('x')}$ y $h(x) = ${hTex}$. Halla una función $g$ tal que $h(x) = f(g(x))$.`,
      answer: ans.expr(gUse.toExpr()),
      answerLatex: gTex,
      seconds: level === 1 ? 45 : 70,
      hints: [
        r`En $h(x) = f(g(x))$, la expresión $g(x)$ ocupa el lugar de la variable de $f$. Compara cómo está escrita $f$ con cómo está escrita $h$.`,
        r`$f$ hace una sola operación; $g(x)$ es todo lo que queda dentro de esa operación en $h$.`,
      ],
      solution: [
        step(
          r`Escribe $f$ con una variable auxiliar $u$. Como $h(x) = f(g(x))$, la expresión $g(x)$ es lo que se coloca en lugar de $u$.`,
          r`f(u) = ${f.tex('u')} \qquad h(x) = f(g(x)) = ${f.tex('g(x)')}`,
        ),
        step(
          r`Compara con $h(x) = ${hTex}$: lo que está donde $f$ pone su variable es $g(x)$.`,
          r`g(x) = ${gTex}`,
          { prompt: r`Escribe $g(x)$.`, answer: ans.expr(gUse.toExpr()) },
        ),
        step(r`Comprueba: al sustituir $g(x)$ en $f$ se recupera $h(x)$.`, r`f(g(x)) = ${f.tex(gTex)} = h(x)`),
      ],
    };
  }

  if (kind === 'raiz-desplazada') {
    const p = rng.int(1, 6);
    const q = rng.int(p + 1, p + 8);
    const lineal = rng.bool(0.4);
    const rad = lineal ? Poly.of(rng.pick([2, 3, 4]), q) : Poly.of(rng.pick([1, 1, 2]), 0, q);
    const g = rad.sub(p);
    const f = sqrtAff(1, p);
    const radTex = rad.toLatex();
    const hTex = String.raw`\sqrt{${radTex}}`;
    assertComp(f.ex('x'), g.toExpr(), `sqrt(${rad.toExpr()})`, 'interna raíz');
    return {
      variant: 'interna',
      statement: r`Sean $f(x) = ${f.tex('x')}$ y $h(x) = ${hTex}$. Halla una función $g$ tal que $h(x) = f(g(x))$.`,
      answer: ans.expr(g.toExpr()),
      answerLatex: g.toLatex(),
      seconds: 110,
      hints: [
        r`Plantea $f(g(x)) = h(x)$ e iguala lo que está dentro de las raíces. Ojo: $f$ también suma ${p} a su variable.`,
        r`Despeja $g(x)$ pasando el ${p} al otro lado.`,
      ],
      solution: [
        step(
          r`Sustituye $g(x)$ en $f$ y compara con $h$: las dos son raíces cuadradas, así que lo que está dentro de ellas debe coincidir.`,
          r`f(g(x)) = ${f.tex('g(x)')} = ${hTex}`,
        ),
        step(
          r`Iguala los radicandos.`,
          r`g(x) + ${p} = ${radTex}`,
          { prompt: r`¿Cuánto vale el radicando de $h$?`, answer: ans.expr(rad.toExpr()) },
        ),
        step(r`Resta ${p} en ambos lados para despejar $g(x)$.`, r`g(x) = ${radTex} - ${p} = ${g.toLatex()}`),
        step(r`Comprueba: $f(g(x)) = \sqrt{(${g.toLatex()}) + ${p}} = \sqrt{${radTex}} = h(x)$.`),
      ],
    };
  }

  if (kind === 'recip-desplazada') {
    const p = rng.int(1, 5);
    const lineal = rng.bool(0.4);
    const den = lineal ? Poly.of(rng.pick([2, 3, -1]), rng.intNZ(-6, 6)) : Poly.of(1, 0, rng.intNZ(-6, 6));
    const g = den.add(p);
    const f = recipAff(1, 1, -p);
    const denTex = den.toLatex();
    const hTex = String.raw`\frac{1}{${denTex}}`;
    assertComp(f.ex('x'), g.toExpr(), `1/(${den.toExpr()})`, 'interna recíproco');
    return {
      variant: 'interna',
      statement: r`Sean $f(x) = ${f.tex('x')}$ y $h(x) = ${hTex}$. Halla una función $g$ tal que $h(x) = f(g(x))$.`,
      answer: ans.expr(g.toExpr()),
      answerLatex: g.toLatex(),
      seconds: 110,
      hints: [
        r`Plantea $f(g(x)) = h(x)$ e iguala los denominadores. Ojo: $f$ resta ${p} a su variable en el denominador.`,
        r`Despeja $g(x)$ pasando el ${p} al otro lado.`,
      ],
      solution: [
        step(
          r`Sustituye $g(x)$ en $f$ y compara con $h$: las dos son fracciones con numerador $1$, así que los denominadores deben coincidir.`,
          r`f(g(x)) = ${f.tex('g(x)')} = ${hTex}`,
        ),
        step(
          r`Iguala los denominadores.`,
          r`g(x) - ${p} = ${denTex}`,
          { prompt: r`¿Cuál es el denominador de $h$?`, answer: ans.expr(den.toExpr()) },
        ),
        step(r`Suma ${p} en ambos lados para despejar $g(x)$.`, r`g(x) = ${denTex} + ${p} = ${g.toLatex()}`),
        step(r`Comprueba: $f(g(x)) = \dfrac{1}{(${g.toLatex()}) - ${p}} = \dfrac{1}{${denTex}} = h(x)$.`),
      ],
    };
  }

  // Afín: f(u) = a u + b, h expandida.
  const a = rng.pick([2, 3, -2, 4, 5]);
  const b = rng.intNZ(-6, 6);
  const g = rng.bool() ? Poly.of(1, 0, rng.intNZ(-5, 5)) : Poly.of(1, rng.intNZ(-4, 4), 0);
  const f = lin(a, b);
  const h = f.poly!.compose(g);
  assertComp(f.ex('x'), g.toExpr(), h.toExpr(), 'interna afín');
  const hMinusB = h.sub(b);
  return {
    variant: 'interna',
    statement: r`Sean $f(x) = ${f.tex('x')}$ y $h(x) = ${h.toLatex()}$. Halla una función $g$ tal que $h(x) = f(g(x))$.`,
    answer: ans.expr(g.toExpr()),
    answerLatex: g.toLatex(),
    seconds: 120,
    hints: [
      r`Plantea $f(g(x)) = h(x)$: $${a === 1 ? '' : a}g(x) ${fmt.signed(b)} = ${h.toLatex()}$.`,
      r`Despeja $g(x)$: primero deshaz la suma (o resta) y luego la multiplicación.`,
    ],
    solution: [
      step(
        r`Sustituye $g(x)$ en $f$ e iguala con $h(x)$.`,
        r`f(g(x)) = ${fmt.coef(a, 'g(x)')} ${fmt.signed(b)} = ${h.toLatex()}`,
      ),
      step(
        r`Pasa ${b > 0 ? `el ${b} restando` : `el ${-b} sumando`} al otro lado.`,
        r`${fmt.coef(a, 'g(x)')} = ${hMinusB.toLatex()}`,
        { prompt: r`¿Cuánto vale $h(x) ${fmt.signed(-b)}$ (el lado derecho)?`, answer: ans.expr(hMinusB.toExpr(), { form: 'expanded' }) },
      ),
      step(r`Divide entre $${a}$ para dejar sola a $g(x)$.`, r`g(x) = ${g.toLatex()}`),
      step(r`Comprueba: $f(g(x)) = ${fmt.coef(a, `(${g.toLatex()})`)} ${fmt.signed(b)} = ${h.toLatex()}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: hallar la función externa (se da la interna)                   */
/* -------------------------------------------------------------------------- */

function externaProblem(rng: Rng, level: Level): Problem {
  const kind: 'directa' | 'base-afin' | 'polinomial' =
    level < 3 ? 'directa' : rng.pick(['base-afin', 'polinomial', 'polinomial']);

  if (kind === 'directa') {
    const base = rng.pick([B_CUAD, B_CUBO, B_RAIZ, B_RECIP, B_ABS]);
    const g = pickInner(rng, level, base);
    const f = base.fn;
    const gTex = g.toLatex();
    const hTex = f.tex(gTex);
    assertComp(base.exf('x'), g.toExpr(), base.exf(`(${g.toExpr()})`), 'externa directa');
    return {
      variant: 'externa',
      statement: r`Sean $g(x) = ${gTex}$ y $h(x) = ${hTex}$. Halla una función $f$ tal que $h(x) = f(g(x))$. Escribe $f(x)$.`,
      answer: ans.expr(base.exf('x')),
      answerLatex: f.tex('x'),
      seconds: level === 1 ? 45 : 70,
      hints: [
        r`Llama $u = g(x)$ y reescribe $h$ usando $u$ en lugar de toda la expresión de $g(x)$.`,
        r`Lo que le pasa a $u$ en $h$ (elevar, sacar raíz, invertir…) es exactamente lo que hace $f$.`,
      ],
      solution: [
        step(
          r`Llama $u$ a la función interna: $u = g(x) = ${gTex}$. En $h$ aparece esa expresión completa; es la «entrada» de $f$.`,
          r`u = ${gTex}`,
        ),
        step(
          r`Reescribe $h$ en términos de $u$: sustituye toda la expresión de $g(x)$ por $u$.`,
          r`h(x) = ${hTex} = ${f.tex('u')}`,
          { prompt: r`Si $u = ${gTex}$, escribe $h$ en términos de $u$.`, answer: ans.expr(base.exf('u'), { vars: ['u'] }) },
        ),
        step(r`Esa es la regla de $f$. Escríbela con la variable $x$.`, r`f(x) = ${f.tex('x')}`),
      ],
    };
  }

  if (kind === 'base-afin') {
    const base = rng.pick([B_RAIZ, B_RECIP, B_CUAD]);
    const a = rng.pick([2, 3, -2, 4, -1]);
    const b = rng.intNZ(-6, 6);
    const outer = lin(a, b);
    let g = rng.bool() ? randLin(rng, false) : Poly.of(1, 0, rng.int(1, 6));
    if (base === B_RECIP && g.coef(0).sign() <= 0 && g.degree === 1) g = Poly.of(g.coef(1), rng.int(1, 6));
    const gTex = g.toLatex();
    const hTex = outer.tex(base.fn.tex(gTex));
    const fTexX = outer.tex(base.fn.tex('x'));
    const fEx = affOnBase(a, b, base, 'x');
    assertComp(fEx, g.toExpr(), outer.ex(base.fn.ex(`(${g.toExpr()})`)), 'externa afín');
    return {
      variant: 'externa',
      statement: r`Sean $g(x) = ${gTex}$ y $h(x) = ${hTex}$. Halla una función $f$ tal que $h(x) = f(g(x))$. Escribe $f(x)$.`,
      answer: ans.expr(fEx),
      answerLatex: fTexX,
      seconds: 100,
      hints: [
        r`Llama $u = g(x)$ y reescribe $h$ usando $u$ en lugar de toda la expresión de $g(x)$.`,
        r`Aquí $f$ hace más de una operación con $u$: fíjate también en lo que se multiplica o suma fuera.`,
      ],
      solution: [
        step(r`Llama $u$ a la función interna: $u = g(x) = ${gTex}$.`, r`u = ${gTex}`),
        step(
          r`Reescribe $h$ sustituyendo toda la expresión de $g(x)$ por $u$.`,
          r`h(x) = ${hTex} = ${outer.tex(base.fn.tex('u'))}`,
          { prompt: r`Si $u = ${gTex}$, escribe $h$ en términos de $u$.`, answer: ans.expr(affOnBase(a, b, base, 'u'), { vars: ['u'] }) },
        ),
        step(r`Esa es la regla de $f$. Escríbela con la variable $x$.`, r`f(x) = ${fTexX}`),
      ],
    };
  }

  // Polinomial: f cuadrática, g = x² + c.
  const a = rng.pick([1, 1, 2, -1]);
  const b = rng.pick([-4, -3, -2, 2, 3, 4]);
  const d = rng.int(-5, 5);
  const c = rng.pick([-2, -1, 1, 2, 3]);
  const f = Poly.of(a, b, d);
  const g = Poly.of(1, 0, c);
  const h = f.compose(g);
  const A = f.compose(Poly.of(1, c)); // h como polinomio en v = x²
  assertComp(f.toExpr(), g.toExpr(), h.toExpr(), 'externa polinomial');
  assertSame(h.toExpr(), polyFn(A).ex('x^2'), 'externa polinomial (en x²)');
  return {
    variant: 'externa',
    statement: r`Sean $g(x) = ${g.toLatex()}$ y $h(x) = ${h.toLatex()}$. Halla una función $f$ tal que $h(x) = f(g(x))$. Escribe $f(x)$.`,
    answer: ans.expr(f.toExpr()),
    answerLatex: f.toLatex(),
    seconds: 170,
    hints: [
      r`$h$ solo tiene potencias pares de $x$: escríbela en términos de $x^2$ y recuerda que $u = x^2 ${fmt.signed(c)}$.`,
      r`Despeja $x^2$ de $u = x^2 ${fmt.signed(c)}$ y sustitúyelo en $h$.`,
    ],
    solution: [
      step(
        r`Todas las potencias de $x$ en $h$ son pares, así que $h$ se puede escribir con $x^2$.`,
        r`h(x) = ${polyFn(A).tex('x^{2}')}`,
      ),
      step(
        r`La función interna es $u = x^2 ${fmt.signed(c)}$. Despeja $x^2$ en términos de $u$.`,
        r`x^{2} = u ${fmt.signed(-c)}`,
        { prompt: r`Si $u = x^{2} ${fmt.signed(c)}$, escribe $x^{2}$ en términos de $u$.`, answer: ans.expr(Poly.of(1, -c).toExpr('u'), { vars: ['u'] }) },
      ),
      step(
        r`Sustituye $x^2 = u ${fmt.signed(-c)}$ en $h$ y desarrolla.`,
        r`h = ${polyFn(A).tex(`u ${fmt.signed(-c)}`)} = ${f.toLatex('u')}`,
      ),
      step(r`Esa es la regla de $f$. Escríbela con la variable $x$.`, r`f(x) = ${f.toLatex()}`),
    ],
  };
}

/** a·base(v) + b en sintaxis del motor, escrita limpia. */
function affOnBase(a: number, b: number, base: Base, v: string): string {
  let first: string;
  if (base === B_RECIP) first = `${a}/${v}`;
  else if (a === 1) first = base.exf(v);
  else if (a === -1) first = `-${base.exf(v)}`;
  else first = `${a}${base.exf(v)}`;
  return `${first} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: orden de tres funciones                                        */
/* -------------------------------------------------------------------------- */

type T = 'L' | 'S' | 'C' | 'R' | 'I' | 'A';
const BAD_PAIRS = new Set(['LL', 'SS', 'CC', 'SC', 'CS', 'SR', 'RS', 'RR', 'II', 'AA', 'AS', 'SA', 'RA']);

function makeT(rng: Rng, t: T, level: Level): Fn {
  switch (t) {
    case 'L': {
      for (;;) {
        const a = rng.pick(level === 1 ? [1, 2, 3] : level === 2 ? [1, 2, 3, -1, -2] : [1, 2, 3, 4, -1, -2, -3]);
        const b = rng.intNZ(-5, 5);
        return lin(a, b);
      }
    }
    case 'S':
      return pow(2);
    case 'C':
      return pow(3);
    case 'R':
      return sqrtAff(1, 0);
    case 'I':
      return recipAff(1, 1, 0);
    default:
      return absAff(1, 0);
  }
}

function evalChain(chain: Fn[], order: number[]): string {
  // order[0] es la función que actúa primero.
  let s = 'x';
  for (const i of order) s = chain[i].ex(s);
  return s;
}

function sameFn(a: string, b: string): boolean {
  let fin = 0;
  for (let k = -9; k <= 12; k++) {
    const x = k / 2 + 0.13;
    let va: number;
    let vb: number;
    try {
      va = evaluate(a, { x });
      vb = evaluate(b, { x });
    } catch {
      return false;
    }
    const fa = Number.isFinite(va);
    const fb = Number.isFinite(vb);
    if (fa !== fb) return false;
    if (fa) {
      fin++;
      if (Math.abs(va - vb) > 1e-7 * (1 + Math.abs(va))) return false;
    }
  }
  return fin >= 4;
}

function tresProblem(rng: Rng, level: Level): Problem {
  const pool: T[] = level === 1 ? ['L', 'S', 'R'] : level === 2 ? ['L', 'S', 'C', 'R', 'I'] : ['L', 'S', 'C', 'R', 'I', 'A'];
  let chain: Fn[] = [];
  let names: string[] = ['f', 'g', 'k'];
  let found = false;
  for (let i = 0; i < 500 && !found; i++) {
    const t: T[] = [rng.pick(pool), rng.pick(pool), rng.pick(pool)]; // [interna, intermedia, externa]
    if (BAD_PAIRS.has(`${t[0]}${t[1]}`) || BAD_PAIRS.has(`${t[1]}${t[2]}`)) continue;
    if (new Set(t).size < 2) continue;
    if (t.filter((x) => x === 'L').length > 2) continue;
    if (level === 1 && !t.includes('L') && rng.bool(0.5)) continue;
    const fns = t.map((x) => makeT(rng, x, level));
    // chain[0] = interna, chain[1] = intermedia, chain[2] = externa
    const h = evalChain(fns, [0, 1, 2]);
    // Las otras cinco ordenaciones deben dar funciones distintas.
    const perms = [
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ];
    let valid = true;
    for (const p of perms) {
      if (sameFn(h, evalChain(fns, p))) {
        valid = false;
        break;
      }
    }
    if (!valid) continue;
    // h debe estar definida en bastantes puntos.
    let fin = 0;
    for (let k = -9; k <= 12; k++) {
      try {
        if (Number.isFinite(evaluate(h, { x: k / 2 + 0.13 }))) fin++;
      } catch {
        /* no definida */
      }
    }
    if (fin < 6) continue;
    chain = fns;
    names = rng.shuffle(['f', 'g', 'k']); // names[0] ↔ interna, names[1] ↔ intermedia, names[2] ↔ externa
    found = true;
  }
  const [nIn, nMid, nOut] = names;
  const [fIn, fMid, fOut] = chain;
  const hTex = fOut.tex(fMid.tex(fIn.tex('x')));
  const listed = [...names].sort();
  const texOf = (n: string): string => (n === nIn ? fIn : n === nMid ? fMid : fOut).tex('x');
  const comp = (a: string, b: string, c: string): string => r`h = ${a} \circ ${b} \circ ${c}`;
  const correct = comp(nOut, nMid, nIn);
  const opts = [
    r`$${correct}$`,
    r`$${comp(nIn, nMid, nOut)}$`,
    r`$${comp(nMid, nOut, nIn)}$`,
    r`$${comp(nOut, nIn, nMid)}$`,
  ];
  const mid = fMid.tex(fIn.tex('x'));
  return {
    variant: 'tres-funciones',
    statement: r`La función $h(x) = ${hTex}$ es la composición de tres funciones: ${listed.map((n) => r`$${n}(x) = ${texOf(n)}$`).join(', ')}. ¿Cuál es la composición correcta?`,
    answer: ans.choice(opts, 0),
    seconds: 100,
    hints: [
      r`Imagina que calculas $h$ para un valor concreto de $x$. ¿Qué es lo primero que le haces? Esa función es la más interna, la que va **más a la derecha** en la composición.`,
      r`En $a \circ b \circ c$, la función $c$ actúa primero y $a$ actúa al final.`,
    ],
    solution: [
      step(
        r`Sigue el camino de un valor $x$ a través de $h$. Lo primero que se le hace a $x$ es lo que hace $${nIn}$.`,
        r`${nIn}(x) = ${fIn.tex('x')}`,
      ),
      step(
        r`Al resultado se le aplica la función $${nMid}$.`,
        r`${nMid}(${nIn}(x)) = ${mid}`,
        { prompt: r`¿Qué expresión resulta de aplicar $${nMid}$ a $${nIn}(x)$?`, answer: ans.expr(fMid.ex(fIn.ex('x'))) },
      ),
      step(
        r`Por último se aplica $${nOut}$ y se obtiene $h(x)$.`,
        r`${nOut}(${nMid}(${nIn}(x))) = ${hTex}`,
      ),
      step(
        r`La función que actúa primero va a la derecha, y la última a la izquierda: $${correct}$. Las otras opciones cambian el orden y dan funciones distintas.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/descomposicion',

  lesson: {
    intro: r`**Descomponer** una función es el camino de vuelta de componer: dada $h$, se buscan funciones más sencillas tales que $h(x) = f(g(x))$ (o con tres, $h(x) = f(g(k(x)))$). Se hace leyendo $h$ de adentro hacia afuera: qué se le hace primero a $x$, qué se le hace después, y qué se hace al final. Esta habilidad es la base de la regla de la cadena en cálculo.`,

    visual: {
      text: r`Mira la primera tabla. La función $h(x) = \verde{\sqrt{\azul{3x - 1}}}$ se desarma en dos pasos: primero la función interna \azul{azul}, $g(x) = \azul{3x - 1}$, que trabaja sobre $x$; después la función externa \verde{verde}, $f(u) = \verde{\sqrt{u}}$, que trabaja sobre el resultado de $g$. La pregunta guía es: **¿qué es lo último que se hace al calcular $h$?** Eso es $f$.

La segunda tabla hace lo mismo con tres funciones: $h(x) = \naranja{\dfrac{1}{\verde{(\azul{x + 2})^{2}}}}$. Primero \azul{sumar 2}, luego \verde{elevar al cuadrado}, al final \naranja{tomar el recíproco}.`,
      figures: [
        {
          figure: table({
            headers: [r`Paso`, r`Qué se le hace`, r`Función`],
            rows: [
              [r`1.º (interna)`, r`Multiplicar por 3 y restar 1`, r`$g(x) = \azul{3x - 1}$`],
              [r`2.º (externa)`, r`Sacar la raíz cuadrada`, r`$f(u) = \verde{\sqrt{u}}$`],
              [r`Resultado`, r`$f(g(x))$`, r`$h(x) = \verde{\sqrt{\azul{3x - 1}}}$`],
            ],
            alt: `Tabla con tres filas. Primer paso, la función interna, multiplicar por tres y restar uno. Segundo paso, la función externa, sacar la raíz cuadrada. La última fila muestra h de equis igual a la raíz cuadrada de tres equis menos uno.`,
          }),
          caption: r`De $x$ a $\azul{3x - 1}$ (interna) y de ahí a $\verde{\sqrt{u}}$ (externa).`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué se le hace`, r`Función`],
            rows: [
              [r`1.º`, r`Sumar 2`, r`$k(x) = \azul{x + 2}$`],
              [r`2.º`, r`Elevar al cuadrado`, r`$g(u) = \verde{u^{2}}$`],
              [r`3.º`, r`Tomar el recíproco`, r`$f(v) = \naranja{\dfrac{1}{v}}$`],
              [r`Resultado`, r`$f(g(k(x)))$`, r`$h(x) = \naranja{\dfrac{1}{\verde{(\azul{x + 2})^{2}}}}$`],
            ],
            alt: `Tabla con cuatro filas. Primer paso, sumar dos. Segundo paso, elevar al cuadrado. Tercer paso, tomar el recíproco. La última fila muestra h de equis igual a uno entre equis más dos, todo al cuadrado.`,
          }),
          caption: r`Tres funciones encadenadas: \azul{sumar 2} → \verde{elevar al cuadrado} → \naranja{recíproco}.`,
        },
      ],
    },

    auditory: {
      script:
        'Descomponer una función es desarmarla en las operaciones que se hacen una tras otra. Piensa que tienes que calcular la función para un número concreto. ' +
        'Por ejemplo, la raíz cuadrada de tres equis menos uno. Con el número en la mano, lo primero que haces es multiplicar por tres y restar uno. Eso es la función interna. ' +
        'Después sacas la raíz cuadrada del resultado. Eso es la función externa. ' +
        'La pregunta que lo resuelve todo es: qué es lo último que hago al calcular. Esa última operación es la función de afuera, y todo lo que hay dentro es la función de adentro. ' +
        'Si hay tres operaciones, repite la idea: primero la de más adentro, luego la del medio, y al final la de afuera. ' +
        'Cuidado con el orden: no es lo mismo sumar uno y luego sacar raíz, que sacar raíz y luego sumar uno. Lo que ocurre primero va pegado a la equis.',
      mnemonic: 'Lo último que hago es la función de afuera; lo primero que hago, la de adentro.',
      selfTalk: 'Elige una función con raíz o con potencia y explica en voz alta qué le haces primero a equis, qué le haces después y cuál es la última operación.',
    },

    reading: {
      text: r`**Definición.** Descomponer una función $h$ es hallar funciones $f$ y $g$ tales que $h(x) = f(g(x))$, es decir, $h = f \circ g$. Con tres funciones: $h(x) = f(g(k(x)))$, es decir, $h = f \circ g \circ k$. Las funciones usadas deben ser más sencillas que $h$ (no sirve $g(x) = x$ ni $f(x) = h(x)$).

**Procedimiento.**

1. Imagina que evalúas $h$ en un número concreto y anota, en orden, cada operación que haces.
2. La primera operación (o grupo de operaciones) es la función interna; la última es la función externa.
3. Escribe la función externa usando una variable auxiliar $u$ en lugar de lo que va adentro, y la función interna como la expresión que sustituye a $u$.
4. Comprueba: calcula $f(g(x))$ y verifica que da $h(x)$.

**Hallar una función conocida la otra.** Si se da $f$ y se pide $g$, se plantea $f(g(x)) = h(x)$ y se despeja $g(x)$. Si se da $g$ y se pide $f$, se llama $u = g(x)$, se reescribe $h$ en términos de $u$ y esa regla es $f(u)$.

**Notas.**

- La descomposición **no es única**: $h(x) = (2x + 1)^6$ se puede escribir con $g(x) = 2x + 1$ y $f(u) = u^6$, o con $g(x) = (2x + 1)^2$ y $f(u) = u^3$. Los ejercicios de este tema piden una descomposición que se pueda comprobar con las condiciones dadas.
- El orden importa: $\sqrt{x} + 4$ y $\sqrt{x + 4}$ son funciones distintas, con descomposiciones distintas.
- En una composición $f \circ g \circ k$ la función que actúa primero es la de la derecha ($k$).`,
      terms: [
        { term: 'Descomposición', def: r`Escribir una función $h$ como composición de funciones más simples: $h = f \circ g$.` },
        { term: 'Función interna', def: r`La que se aplica primero a $x$; en $f(g(x))$ es $g$.` },
        { term: 'Función externa', def: r`La última operación que se realiza al calcular $h$; en $f(g(x))$ es $f$.` },
        { term: 'Variable auxiliar', def: r`Letra (como $u$) que representa el resultado de la función interna al reescribir $h$.` },
      ],
    },

    kinesthetic: {
      activity: r`Elige valores para $a$ y $b$ y, **antes** de ver la gráfica, calcula a mano $h(x) = \sqrt{a x + b}$ para $x = 0$ y $x = 1$, anotando cada operación en orden. Luego mueve los deslizadores: la recta roja discontinua es la función interna $g(x) = ax + b$ y la curva azul es $h = f \circ g$ con $f(u) = \sqrt{u}$. Observa: 1) ¿en qué zona la curva azul no existe? ¿Qué tiene la recta roja en esa zona? 2) Pon $a = 0$: ¿por qué $h$ se vuelve una recta horizontal? 3) Escribe con tus palabras qué hace $g$ y qué hace $f$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          fns: [
            { expr: 'a*x+b', color: 'rojo', dashed: true, label: r`g(x)` },
            { expr: 'sqrt(a*x+b)', color: 'azul', label: r`h(x)` },
          ],
          alt: `Una recta roja discontinua g de equis igual a a equis más b, y una curva azul que es la raíz cuadrada de esa recta, definida solo donde la recta está sobre el eje horizontal.`,
        }),
        readouts: [
          { label: r`$g(1) = a + b$`, expr: 'a+b', decimals: 0 },
          { label: r`$g(0) = b$`, expr: 'b', decimals: 0 },
        ],
        prompt: r`La función interna \rojo{$g(x) = ax + b$} produce el radicando; la externa $f(u) = \sqrt{u}$ solo existe donde \rojo{$g$} es mayor o igual que cero.`,
      },
    },

    formulas: [
      r`h(x) = f\big(g(x)\big) \;\Longleftrightarrow\; h = f \circ g`,
      r`h(x) = f\Big(g\big(k(x)\big)\Big) \;\Longleftrightarrow\; h = f \circ g \circ k`,
      r`\text{última operación} \to f \qquad \text{primera operación} \to g`,
    ],

    mistakes: [
      {
        wrong: r`$h(x) = \sqrt{x^2 + 4}$: $f(x) = x^2 + 4$ y $g(x) = \sqrt{x}$.`,
        right: r`$g(x) = x^2 + 4$ y $f(x) = \sqrt{x}$.`,
        why: r`Se invierte el orden. La raíz es lo **último** que se hace, así que es la función externa $f$; lo que está dentro de la raíz es la función interna $g$.`,
      },
      {
        wrong: r`Con $f(x) = \sqrt{x + 3}$ y $h(x) = \sqrt{x^2 + 5}$: $g(x) = x^2 + 5$.`,
        right: r`$g(x) = x^2 + 2$, porque $f(g(x)) = \sqrt{(x^2 + 2) + 3} = \sqrt{x^2 + 5}$.`,
        why: r`Se ignora que $f$ también suma $3$ a su variable. Siempre sustituye $g(x)$ en $f$ y comprueba que obtienes exactamente $h(x)$.`,
      },
      {
        wrong: r`$h(x) = \sqrt{x} + 4$: $g(x) = x + 4$ y $f(x) = \sqrt{x}$.`,
        right: r`$g(x) = \sqrt{x}$ y $f(u) = u + 4$.`,
        why: r`Con $g(x) = x + 4$ se obtiene $\sqrt{x + 4}$, otra función. En $\sqrt{x} + 4$ lo último que se hace es sumar $4$, no sacar la raíz.`,
      },
    ],

    realWorld: r`Descomponer es la técnica detrás de la regla de la cadena para derivar funciones compuestas, y también se usa en programación: una canalización de datos aplica una función tras otra, y entenderla es descomponerla.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'externa':
        return externaProblem(rng, level);
      case 'tres-funciones':
        return tresProblem(rng, level);
      default:
        return internaProblem(rng, level);
    }
  },
});
