/**
 * Operaciones con funciones: f + g, f − g, fg y f/g, con sus dominios.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['operar-dominio', 'cociente-dominio', 'evaluar', 'tabla'] as const;
type Variant = (typeof VARIANTS)[number];

const numAns = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));

/* -------------------------------------------------------------------------- */
/*  Dominios: un intervalo (posiblemente infinito) menos algunos puntos        */
/* -------------------------------------------------------------------------- */

interface Dom {
  lo: Frac | null;
  hi: Frac | null;
  loC: boolean;
  hiC: boolean;
  excl: Frac[];
}
const WHOLE: Dom = { lo: null, hi: null, loC: false, hiC: false, excl: [] };

function normalize(d: Dom): Dom {
  let { loC, hiC } = d;
  const excl: Frac[] = [];
  for (const e of d.excl) {
    if (d.lo && e.cmp(d.lo) < 0) continue;
    if (d.hi && e.cmp(d.hi) > 0) continue;
    if (d.lo && e.equals(d.lo)) {
      loC = false;
      continue;
    }
    if (d.hi && e.equals(d.hi)) {
      hiC = false;
      continue;
    }
    if (!excl.some((q) => q.equals(e))) excl.push(e);
  }
  excl.sort((a, b) => a.cmp(b));
  return { lo: d.lo, hi: d.hi, loC, hiC, excl };
}

function intersect(a: Dom, b: Dom): Dom {
  let lo = a.lo;
  let loC = a.loC;
  if (b.lo && (!lo || b.lo.cmp(lo) > 0)) {
    lo = b.lo;
    loC = b.loC;
  } else if (b.lo && lo && b.lo.equals(lo)) loC = a.loC && b.loC;
  let hi = a.hi;
  let hiC = a.hiC;
  if (b.hi && (!hi || b.hi.cmp(hi) < 0)) {
    hi = b.hi;
    hiC = b.hiC;
  } else if (b.hi && hi && b.hi.equals(hi)) hiC = a.hiC && b.hiC;
  return normalize({ lo, hi, loC, hiC, excl: [...a.excl, ...b.excl] });
}

interface Piece {
  a: Frac | null;
  b: Frac | null;
  aC: boolean;
  bC: boolean;
}
function pieces(d: Dom): Piece[] {
  const out: Piece[] = [];
  let a = d.lo;
  let aC = d.loC;
  for (const e of d.excl) {
    out.push({ a, b: e, aC, bC: false });
    a = e;
    aC = false;
  }
  out.push({ a, b: d.hi, aC, bC: d.hiC });
  return out;
}
const isWhole = (d: Dom): boolean => d.lo === null && d.hi === null && d.excl.length === 0;

function domEx(d: Dom): string {
  if (isWhole(d)) return 'R';
  return pieces(d)
    .map((p) => ex.interval(p.a ? ex.num(p.a) : '-inf', p.b ? ex.num(p.b) : 'inf', p.aC, p.bC))
    .join(' U ');
}
function domTex(d: Dom): string {
  if (isWhole(d)) return r`\R`;
  return fmt.union(...pieces(d).map((p) => fmt.interval(p.a ?? '-inf', p.b ?? 'inf', p.aC, p.bC)));
}
/** Intervalo de muestreo dentro del dominio, para respuestas con raíces. */
function sampleWindow(d: Dom): [number, number] {
  const lo = d.lo ? d.lo.toNumber() + 0.05 : d.hi ? d.hi.toNumber() - 10 : -10;
  const hi = d.hi ? d.hi.toNumber() - 0.05 : d.lo ? d.lo.toNumber() + 10 : 10;
  return [lo, hi];
}

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

interface FObj {
  tex: string;
  ex: string;
  dom: Dom;
  /** Por qué el dominio es ese (para la solución). */
  why: string;
  /** Es una suma (hay que usar paréntesis al restar o multiplicar). */
  sum: boolean;
  at(x: number): Frac | null;
  /** Ceros de la función (solo se usan en el divisor). */
  zeros: Frac[];
  poly?: Poly;
}

function polyObj(p: Poly, zeros: Frac[] = []): FObj {
  const nz = Array.from({ length: p.degree + 1 }, (_, k) => p.coef(k)).filter((c) => !c.isZero()).length;
  return {
    tex: p.toLatex('x'),
    ex: p.toExpr('x'),
    dom: WHOLE,
    why: r`es un polinomio y se puede evaluar con cualquier número real.`,
    sum: nz > 1,
    at: (x) => p.eval(x),
    zeros,
    poly: p,
  };
}

function randomLinear(rng: Rng): FObj {
  const a = rng.int(1, 3);
  const b = rng.intNZ(-6, 6);
  const p = Poly.of(a, b);
  return polyObj(p, [Frac.of(-b, a)]);
}

function randomPoly(rng: Rng): FObj {
  if (rng.bool(0.35)) return randomLinear(rng);
  return polyObj(Poly.of(rng.pick([1, 1, 2]), rng.intNZ(-5, 5), rng.intNZ(-6, 6)));
}

/** x² − c²: ceros ±c. */
function diffSquares(rng: Rng): FObj {
  const c = rng.int(1, 4);
  return polyObj(Poly.of(1, 0, -c * c), [Frac.of(c), Frac.of(-c)]);
}

/** √(x + b): x ≥ −b. */
function sqrtR(b: number): FObj {
  const rad = fmt.terms([[1, 'x'], [b, '']]);
  const radE = ex.terms([[1, 'x'], [b, '']]);
  return {
    tex: r`\sqrt{${rad}}`,
    ex: `sqrt(${radE})`,
    dom: { lo: Frac.of(-b), hi: null, loC: true, hiC: false, excl: [] },
    why: b === 0 ? r`el radicando no puede ser negativo: $x \geq 0$.` : r`el radicando no puede ser negativo: $${rad} \geq 0$, es decir, $x \geq ${-b}$.`,
    sum: false,
    at: (x) => {
      const q = x + b;
      if (q < 0) return null;
      const s = Math.round(Math.sqrt(q));
      return s * s === q ? Frac.of(s) : null;
    },
    zeros: [Frac.of(-b)],
  };
}

/** √(a − x): x ≤ a. */
function sqrtL(a: number): FObj {
  const rad = fmt.terms([[a, ''], [-1, 'x']]);
  const radE = ex.terms([[a, ''], [-1, 'x']]);
  return {
    tex: r`\sqrt{${rad}}`,
    ex: `sqrt(${radE})`,
    dom: { lo: null, hi: Frac.of(a), loC: false, hiC: true, excl: [] },
    why: r`el radicando no puede ser negativo: $${rad} \geq 0$, es decir, $x \leq ${a}$.`,
    sum: false,
    at: (x) => {
      const q = a - x;
      if (q < 0) return null;
      const s = Math.round(Math.sqrt(q));
      return s * s === q ? Frac.of(s) : null;
    },
    zeros: [Frac.of(a)],
  };
}

/** c / (x − a): x ≠ a. */
function inv(c: number, a: number): FObj {
  const den = fmt.terms([[1, 'x'], [-a, '']]);
  const denE = ex.terms([[1, 'x'], [-a, '']]);
  return {
    tex: r`\frac{${c}}{${den}}`,
    ex: `${c}/(${denE})`,
    dom: { lo: null, hi: null, loC: false, hiC: false, excl: [Frac.of(a)] },
    why: r`el denominador no puede ser $0$: $${den} \neq 0$, es decir, $x \neq ${a}$.`,
    sum: false,
    at: (x) => (x === a ? null : Frac.of(c, x - a)),
    zeros: [],
  };
}

const randInv = (rng: Rng): FObj => inv(rng.int(1, 4), rng.intNZ(-5, 5));
const randSqrtR = (rng: Rng): FObj => sqrtR(rng.int(-4, 4));
const randSqrtL = (rng: Rng): FObj => sqrtL(rng.int(-2, 6));

type Op = '+' | '-' | '*' | '/';
const opTex: Record<Op, string> = { '+': '+', '-': '-', '*': r`\cdot`, '/': '/' };
const opName = (op: Op): string => (op === '+' ? 'f + g' : op === '-' ? 'f - g' : op === '*' ? r`f \cdot g` : r`\dfrac{f}{g}`);

const wrapT = (f: FObj): string => (f.sum ? `\\left(${f.tex}\\right)` : f.tex);
const wrapE = (f: FObj): string => (f.sum ? `(${f.ex})` : f.ex);

/** Expresión (LaTeX y motor) de (f op g)(x) sin simplificar. */
function combined(f: FObj, g: FObj, op: Op): { tex: string; ex: string } {
  switch (op) {
    case '+':
      return { tex: `${f.tex} + ${g.tex}`, ex: `${f.ex} + ${g.ex}` };
    case '-':
      return { tex: `${f.tex} - ${wrapT(g)}`, ex: `${f.ex} - ${wrapE(g)}` };
    case '*':
      return { tex: `${wrapT(f)} \\cdot ${wrapT(g)}`, ex: `${wrapE(f)}*${wrapE(g)}` };
    default:
      return { tex: `\\frac{${f.tex}}{${g.tex}}`, ex: `(${f.ex})/(${g.ex})` };
  }
}

function domainOf(f: FObj, g: FObj, op: Op): Dom {
  let d = intersect(f.dom, g.dom);
  if (op === '/') d = normalize({ ...d, excl: [...d.excl, ...g.zeros] });
  return d;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: operar y hallar el dominio                                     */
/* -------------------------------------------------------------------------- */

function pickPair(rng: Rng, level: Level): [FObj, FObj] {
  if (level === 1) {
    return rng.bool() ? [randomPoly(rng), randomPoly(rng)] : rng.shuffle([randomPoly(rng), randSqrtR(rng)]) as [FObj, FObj];
  }
  if (level === 2) {
    const k = rng.int(0, 2);
    if (k === 0) return rng.shuffle([randomPoly(rng), randInv(rng)]) as [FObj, FObj];
    if (k === 1) return rng.shuffle([randSqrtR(rng), randInv(rng)]) as [FObj, FObj];
    for (let i = 0; i < 50; i++) {
      const b = rng.int(-3, 3);
      const a = rng.int(-2, 6);
      if (a + b >= 2) return [sqrtR(b), sqrtL(a)];
    }
    return [sqrtR(0), sqrtL(4)];
  }
  const k = rng.int(0, 3);
  if (k === 0) {
    // raíz y cociente con el polo dentro del dominio de la raíz
    for (let i = 0; i < 50; i++) {
      const b = rng.int(-3, 3);
      const a = rng.intNZ(-4, 5);
      if (a > -b) return rng.shuffle([sqrtR(b), inv(rng.int(1, 4), a)]) as [FObj, FObj];
    }
  }
  if (k === 1) {
    for (let i = 0; i < 50; i++) {
      const a1 = rng.intNZ(-5, 5);
      const a2 = rng.intNZ(-5, 5);
      if (a1 !== a2) return [inv(rng.int(1, 4), a1), inv(rng.int(1, 4), a2)];
    }
  }
  if (k === 2) {
    for (let i = 0; i < 50; i++) {
      const a = rng.int(0, 6);
      const p = rng.intNZ(-4, 4);
      if (p < a) return rng.shuffle([sqrtL(a), inv(rng.int(1, 4), p)]) as [FObj, FObj];
    }
  }
  return [randomPoly(rng), randSqrtL(rng)];
}

function operarDominio(rng: Rng, level: Level): Problem {
  const [f, g] = pickPair(rng, level);
  const op = rng.pick<Op>(['+', '-', '*']);
  const dom = domainOf(f, g, op);
  const bothPoly = !!f.poly && !!g.poly;
  const c = combined(f, g, op);
  const name = opName(op);

  let resultEx = c.ex;
  let resultTex = c.tex;
  if (bothPoly) {
    const p = op === '+' ? f.poly!.add(g.poly!) : op === '-' ? f.poly!.sub(g.poly!) : f.poly!.mul(g.poly!);
    resultEx = p.toExpr('x');
    resultTex = p.toLatex('x');
  }
  const win = sampleWindow(dom);
  const exprAns = bothPoly ? ans.expr(resultEx, { form: 'expanded' }) : ans.expr(resultEx, { domain: { x: win } });

  const sName = op === '+' ? r`(f + g)(x)` : op === '-' ? r`(f - g)(x)` : r`(f \cdot g)(x)`;
  const verb = op === '+' ? 'Suma' : op === '-' ? 'Resta' : 'Multiplica';
  const solution = [
    step(
      r`${verb} las funciones según la definición: se opera con sus valores, $${sName} = f(x) ${opTex[op]} g(x)$. ${op === '-' ? 'Al restar, los paréntesis cambian el signo de **todos** los términos de $g$.' : ''}`,
      r`${sName} = ${c.tex}`,
    ),
  ];
  if (bothPoly) {
    solution.push(
      step(
        op === '*' ? r`Desarrolla el producto y reduce los términos semejantes.` : r`Reduce los términos semejantes.`,
        r`${sName} = ${resultTex}`,
        { prompt: r`¿Cuál es el término constante del resultado?`, answer: numAns(op === '+' ? f.poly!.coef(0).add(g.poly!.coef(0)) : op === '-' ? f.poly!.coef(0).sub(g.poly!.coef(0)) : f.poly!.coef(0).mul(g.poly!.coef(0))) },
      ),
    );
    solution.push(step(r`Los dos son polinomios, así que el dominio es todos los reales.`, r`\text{Dominio: } \R`));
  } else {
    solution.push(
      step(r`Dominio de $f$: ${f.why}`, r`\text{dom } f = ${domTex(f.dom)}`, { prompt: r`¿Cuál es el dominio de $f$? (notación de intervalos)`, answer: ans.interval(domEx(f.dom)) }),
      step(r`Dominio de $g$: ${g.why}`, r`\text{dom } g = ${domTex(g.dom)}`),
      step(
        r`El dominio ${op === '+' ? 'de la suma' : op === '-' ? 'de la resta' : 'del producto'} es la **intersección**: los $x$ donde existen $f(x)$ y $g(x)$ a la vez.`,
        r`\text{dom}(${name}) = ${domTex(dom)}`,
      ),
    );
  }

  return {
    variant: 'operar-dominio',
    statement: r`Sean $f(x) = ${f.tex}$ y $g(x) = ${g.tex}$. Halla $${sName}$ y su dominio en notación de intervalos.${bothPoly ? ' Escribe la expresión desarrollada y simplificada.' : ''}`,
    answer: ans.multi([
      [r`$${sName} =$`, exprAns],
      [r`Dominio`, ans.interval(domEx(dom))],
    ]),
    answerLatex: r`${resultTex}; \quad ${domTex(dom)}`,
    oracle: { kind: 'equiv', expr: `(${f.ex}) ${op === '*' ? '*' : op} (${g.ex})`, part: 0 },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`$${sName}$ se obtiene operando $f(x)$ y $g(x)$. ${op === '-' ? 'Al restar, cada término de $g$ cambia de signo.' : ''}`,
      r`El dominio de la ${op === '+' ? 'suma' : op === '-' ? 'resta' : 'multiplicación'} es la intersección de los dominios de $f$ y de $g$: busca raíces con radicando negativo y denominadores que valgan cero.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: dominio de un cociente                                         */
/* -------------------------------------------------------------------------- */

function pairForQuotient(rng: Rng, level: Level): [FObj, FObj] {
  if (level === 1) {
    const g = rng.bool() ? randomLinear(rng) : diffSquares(rng);
    return [randomPoly(rng), g];
  }
  if (level === 2) {
    for (let i = 0; i < 50; i++) {
      const b = rng.int(-3, 3);
      const g = rng.pick([randomLinear(rng), randomLinear(rng), diffSquares(rng)]);
      const d = domainOf(sqrtR(b), g, '/');
      if (d.excl.length > 0) return [sqrtR(b), g];
    }
    return [sqrtR(0), randomLinear(rng)];
  }
  const k = rng.int(0, 2);
  if (k === 0) return [randSqrtL(rng), rng.bool() ? randomLinear(rng) : diffSquares(rng)];
  if (k === 1) return [randInv(rng), rng.pick([randSqrtR(rng), randomLinear(rng), diffSquares(rng)])];
  return [randSqrtR(rng), randSqrtL(rng)];
}

function cocienteDominio(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 100; i++) {
    const [f, g] = pairForQuotient(rng, level);
    const dom = domainOf(f, g, '/');
    // El dominio no puede ser vacío ni un solo punto.
    if (dom.lo === null || dom.hi === null || dom.hi.cmp(dom.lo) > 0) return build(f, g, dom);
  }
  const f0 = randomPoly(rng);
  const g0 = randomLinear(rng);
  return build(f0, g0, domainOf(f0, g0, '/'));

  function build(F: FObj, G: FObj, D: Dom): Problem {
    const zerosInside = G.zeros.filter((z) => {
      const inF = intersect(F.dom, G.dom);
      const lo = inF.lo ? z.cmp(inF.lo) > 0 || (z.equals(inF.lo) && inF.loC) : true;
      const hi = inF.hi ? z.cmp(inF.hi) < 0 || (z.equals(inF.hi) && inF.hiC) : true;
      return lo && hi;
    });
    return {
      variant: 'cociente-dominio',
      statement: r`Sean $f(x) = ${F.tex}$ y $g(x) = ${G.tex}$. Halla el dominio de $\dfrac{f}{g}$ en notación de intervalos.`,
      answer: ans.interval(domEx(D)),
      answerLatex: domTex(D),
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`Para que exista $\frac{f}{g}(x)$ deben existir $f(x)$ y $g(x)$, y además $g(x) \neq 0$.`,
        r`Resuelve $g(x) = 0$ y quita esos valores del conjunto donde $f$ y $g$ están definidas.`,
      ],
      solution: [
        step(r`Dominio de $f$: ${F.why}`, r`\text{dom } f = ${domTex(F.dom)}`),
        step(r`Dominio de $g$: ${G.why}`, r`\text{dom } g = ${domTex(G.dom)}`),
        step(
          r`En un cociente hay una condición más: el denominador $g(x)$ no puede ser $0$. Resuelve $g(x) = 0$.`,
          G.zeros.length === 0 ? r`g(x) \neq 0 \text{ siempre que } g(x) \text{ existe}` : r`g(x) = 0 \;\Longrightarrow\; x = ${G.zeros.map((z) => fmt.num(z)).join(r`\text{ o }`)}`,
          G.zeros.length === 0
            ? undefined
            : { prompt: r`¿Para qué valor o valores de $x$ vale $0$ el denominador $g$? (si son dos, sepáralos con coma)`, answer: ans.set(G.zeros.map((z) => z.toExpr()), { label: 'x' }) },
        ),
        step(
          r`Intersecta los dominios de $f$ y $g$${zerosInside.length ? ' y excluye los ceros de $g$ que quedan dentro' : ' (los ceros de $g$ no están dentro de esa intersección, así que no quitan nada más)'}.`,
          r`\text{dom}\left(\frac{f}{g}\right) = ${domTex(D)}`,
        ),
      ],
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar combinaciones en un punto                              */
/* -------------------------------------------------------------------------- */

function evaluarCombinacion(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 200; attempt++) {
    let f: FObj;
    let g: FObj;
    if (level === 1) [f, g] = [randomPoly(rng), randomPoly(rng)];
    else if (level === 2) [f, g] = rng.shuffle([randomPoly(rng), rng.bool() ? randSqrtR(rng) : randInv(rng)]) as [FObj, FObj];
    else [f, g] = rng.pick([[randSqrtR(rng), randInv(rng)], [randInv(rng), randomPoly(rng)], [randSqrtL(rng), randomPoly(rng)], [randomPoly(rng), randInv(rng)]]) as [FObj, FObj];
    const op = rng.pick<Op>(level === 1 ? ['+', '-', '*', '/'] : ['+', '-', '*', '/', '/']);
    const a = rng.int(-5, 7);
    const fv = f.at(a);
    const gv = g.at(a);
    if (!fv || !gv) continue;
    if (op === '/' && (gv.isZero() || gv.abs().equals(1))) continue;
    const value = op === '+' ? fv.add(gv) : op === '-' ? fv.sub(gv) : op === '*' ? fv.mul(gv) : fv.div(gv);
    if (Math.abs(value.n) > 80 || value.d > 40) continue;
    const label = op === '+' ? r`(f + g)(${a})` : op === '-' ? r`(f - g)(${a})` : op === '*' ? r`(f \cdot g)(${a})` : r`\left(\frac{f}{g}\right)(${a})`;
    const symbol = op === '*' ? r`\cdot` : op === '/' ? '' : op;
    const oracleExpr = `(${f.ex}) ${op} (${g.ex})`;
    const plainRatio = fv.isInt() && gv.isInt() && gv.n > 0 && gcd(Math.abs(fv.n), gv.n) === 1;
    const concl =
      op === '/'
        ? fv.isInt() && gv.isInt()
          ? plainRatio
            ? r`\frac{f(${a})}{g(${a})} = \frac{${fmt.num(fv)}}{${fmt.num(gv)}}`
            : r`\frac{f(${a})}{g(${a})} = \frac{${fmt.num(fv)}}{${fmt.num(gv)}} = ${fmt.num(value)}`
          : r`f(${a}) \div g(${a}) = ${fmt.num(fv)} \div ${fmt.paren(gv)} = ${fmt.num(value)}`
        : r`f(${a}) ${symbol} g(${a}) = ${fmt.paren(fv)} ${symbol} ${fmt.paren(gv)} = ${fmt.num(value)}`;
    return {
      variant: 'evaluar',
      statement: r`Sean $f(x) = ${f.tex}$ y $g(x) = ${g.tex}$. Calcula $${label}$. Escribe el resultado como entero o como fracción simplificada.`,
      answer: numAns(value),
      oracle: { kind: 'value', expr: oracleExpr, at: { x: a } },
      seconds: level === 1 ? 60 : 90,
      hints: [
        r`Por definición, $${label} = ${op === '/' ? r`\frac{f(${a})}{g(${a})}` : r`f(${a}) ${symbol} g(${a})`}$: primero evalúa cada función en $${a}$.`,
        op === '/' ? r`Comprueba que $g(${a}) \neq 0$ y simplifica la fracción.` : r`Cuida los signos al sustituir $${a}$ en cada función.`,
      ],
      solution: [
        step(r`Por definición, para evaluar la operación se evalúa cada función en $x = ${a}$ y luego se opera.`, r`${label} = ${op === '/' ? r`\frac{f(${a})}{g(${a})}` : r`f(${a}) ${symbol} g(${a})`}`),
        step(r`Evalúa $f(${a})$.`, r`f(${a}) = ${fmt.num(fv)}`, { prompt: r`¿Cuánto vale $f(${a})$?`, answer: numAns(fv) }),
        step(r`Evalúa $g(${a})$.`, r`g(${a}) = ${fmt.num(gv)}`, { prompt: r`¿Cuánto vale $g(${a})$?`, answer: numAns(gv) }),
        step(op === '/' ? r`Divide (con $g(${a}) \neq 0$) y simplifica.` : r`Opera los dos valores.`, concl),
      ],
    };
  }
  throw new Error('algebra-funciones: no se pudo generar la combinación');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: con tablas de valores                                          */
/* -------------------------------------------------------------------------- */

function conTabla(rng: Rng, level: Level): Problem {
  const xs = [-2, -1, 0, 1, 2];
  const fVals = xs.map(() => rng.int(-6, 6));
  const gVals = xs.map(() => rng.intNZ(-6, 6, [1, -1]));
  const idx = (x: number): number => xs.indexOf(x);
  const F = (x: number): number => fVals[idx(x)];
  const G = (x: number): number => gVals[idx(x)];
  const pickX = (): number => rng.pick(xs);
  const fig = table({
    headers: [r`$x$`, ...xs.map((x) => `$${x}$`)],
    rows: [[r`$f(x)$`, ...fVals.map((v) => `$${v}$`)], [r`$g(x)$`, ...gVals.map((v) => `$${v}$`)]],
    alt: `Tabla de valores de f y g para x igual a ${xs.join(', ')}. Los valores de f son ${fVals.join(', ')} y los de g son ${gVals.join(', ')}.`,
  });

  if (level === 1) {
    const op = rng.pick<Op>(['+', '-', '*']);
    const a = pickX();
    const value = op === '+' ? F(a) + G(a) : op === '-' ? F(a) - G(a) : F(a) * G(a);
    const label = op === '+' ? r`(f + g)(${a})` : op === '-' ? r`(f - g)(${a})` : r`(f \cdot g)(${a})`;
    const symbol = op === '*' ? r`\cdot` : op;
    return {
      variant: 'tabla',
      statement: r`La tabla muestra algunos valores de $f$ y $g$. Calcula $${label}$.`,
      figure: fig,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `(${F(a)}) ${op} (${G(a)})` },
      seconds: 35,
      hints: [r`Busca en la tabla $f(${a})$ y $g(${a})$ y opera: $${label} = f(${a}) ${symbol} g(${a})$.`],
      solution: [
        step(r`Lee en la tabla los valores en $x = ${a}$.`, r`f(${a}) = ${F(a)}, \qquad g(${a}) = ${G(a)}`),
        step(r`Opera con la definición.`, r`${label} = ${fmt.paren(F(a))} ${symbol} ${fmt.paren(G(a))} = ${value}`),
      ],
    };
  }

  // Niveles 2 y 3: combinación de dos operaciones en puntos distintos.
  let a = pickX();
  let b = pickX();
  for (let i = 0; i < 30 && (a === b || G(a) === 0 || G(b) === 0); i++) {
    a = pickX();
    b = pickX();
  }
  if (a === b) b = a === 2 ? -2 : a + 1;
  const quotient = level === 3;
  const first = quotient
    ? { tex: r`\left(\frac{f}{g}\right)(${a})`, v: Frac.of(F(a), G(a)), sol: r`\frac{f(${a})}{g(${a})} = \frac{${F(a)}}{${G(a)}} = ${fmt.frac(F(a), G(a))}` }
    : { tex: r`(f - g)(${a})`, v: Frac.of(F(a) - G(a)), sol: r`f(${a}) - g(${a}) = ${fmt.paren(F(a))} - ${fmt.paren(G(a))} = ${F(a) - G(a)}` };
  const second = { tex: r`(f \cdot g)(${b})`, v: Frac.of(F(b) * G(b)), sol: r`f(${b}) \cdot g(${b}) = ${fmt.paren(F(b))} \cdot ${fmt.paren(G(b))} = ${F(b) * G(b)}` };
  const total = first.v.add(second.v);
  return {
    variant: 'tabla',
    statement: r`La tabla muestra algunos valores de $f$ y $g$. Calcula $${first.tex} + ${second.tex}$.${quotient ? ' Escribe el resultado como entero o fracción simplificada.' : ''}`,
    figure: fig,
    answer: numAns(total),
    oracle: {
      kind: 'value',
      expr: quotient ? `(${F(a)})/(${G(a)}) + (${F(b)})*(${G(b)})` : `(${F(a)}) - (${G(a)}) + (${F(b)})*(${G(b)})`,
    },
    seconds: 80,
    hints: [
      r`Calcula cada operación por separado leyendo los valores en la tabla y después suma los resultados.`,
      quotient ? r`En el cociente, divide $f(${a})$ entre $g(${a})$ y simplifica la fracción.` : r`Recuerda: $(f - g)(x) = f(x) - g(x)$ y $(f \cdot g)(x) = f(x) \cdot g(x)$.`,
    ],
    solution: [
      step(r`Primera operación, con los valores de la tabla en $x = ${a}$.`, first.sol, { prompt: r`¿Cuánto vale $${first.tex}$?`, answer: numAns(first.v) }),
      step(r`Segunda operación, con los valores de la tabla en $x = ${b}$.`, second.sol),
      step(r`Suma los dos resultados.`, r`${fmt.num(first.v)} ${fmt.signed(second.v)} = ${fmt.num(total)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/algebra-funciones',

  lesson: {
    intro: r`Dos funciones se pueden sumar, restar, multiplicar y dividir **valor por valor**: $(f + g)(x) = f(x) + g(x)$, y así con las demás. La parte delicada es el dominio: solo puedes operar en los $x$ donde existen $f(x)$ y $g(x)$ a la vez, y en un cociente, además, donde $g(x) \neq 0$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $f(x) = \sqrt{x}$ y la recta \verde{verde} es $g(x) = \frac{x}{2} - 1$. En $x = 4$ las alturas son \azul{2} y \verde{1}; la curva \rojo{roja}, $f + g$, está a la altura \rojo{$2 + 1 = 3$}: se **suman las alturas** en cada $x$.

Las otras tres figuras muestran el dominio con $f(x) = \sqrt{x + 1}$ y $g(x) = \frac{1}{x - 2}$. El dominio de $f$ (\azul{azul}) empieza en $-1$ y llega hasta el infinito; el de $g$ (\morado{morado}) es todo menos $2$; el de $f + g$ (\rojo{rojo}) es lo que **tienen en común**: desde $-1$, sin el $2$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 9],
            y: [-3, 6],
            fns: [
              { expr: 'sqrt(x)', color: 'azul', label: r`f` },
              { expr: 'x/2 - 1', color: 'verde', label: r`g` },
              { expr: 'sqrt(x) + x/2 - 1', color: 'rojo', label: r`f+g` },
            ],
            points: [
              { x: 4, y: 2, color: 'azul', label: r`f(4) = 2` },
              { x: 4, y: 1, color: 'verde', label: r`g(4) = 1` },
              { x: 4, y: 3, color: 'rojo', label: r`(f+g)(4) = 3` },
            ],
            alt: `Curva azul de raíz cuadrada, recta verde y su suma en rojo. Para x igual a cuatro, la azul vale dos, la verde vale uno y la roja vale tres.`,
          }),
          caption: r`En cada $x$ se suman las alturas: $\azul{2} + \verde{1} = \rojo{3}$.`,
        },
        {
          figure: numberline({
            range: [-4, 6],
            intervals: [{ from: -1, to: 'inf', fromClosed: true, color: 'azul' }],
            points: [{ x: -1, label: r`-1`, color: 'azul' }],
            alt: 'Recta numérica con un intervalo azul que empieza en menos uno, cerrado, y continúa hacia la derecha.',
          }),
          caption: r`Dominio de $f$: $x + 1 \geq 0$, es decir, $[-1, \infty)$.`,
        },
        {
          figure: numberline({
            range: [-4, 6],
            intervals: [
              { from: '-inf', to: 2, color: 'morado' },
              { from: 2, to: 'inf', color: 'morado' },
            ],
            points: [{ x: 2, label: r`2`, open: true, color: 'morado' }],
            alt: 'Recta numérica con todo coloreado de morado excepto el número dos, que es un punto abierto.',
          }),
          caption: r`Dominio de $g$: $x \neq 2$, es decir, $(-\infty, 2) \cup (2, \infty)$.`,
        },
        {
          figure: numberline({
            range: [-4, 6],
            intervals: [
              { from: -1, to: 2, fromClosed: true, color: 'rojo' },
              { from: 2, to: 'inf', color: 'rojo' },
            ],
            points: [
              { x: -1, label: r`-1`, color: 'rojo' },
              { x: 2, label: r`2`, open: true, color: 'rojo' },
            ],
            alt: 'Recta numérica con un intervalo rojo desde menos uno, cerrado, hasta dos, abierto, y otro desde dos, abierto, hacia la derecha.',
          }),
          caption: r`Dominio de $f + g$: la intersección, $[-1, 2) \cup (2, \infty)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que efe y ge son dos máquinas. Tú les das el mismo número y cada una te devuelve su resultado. Para sumar las funciones, sumas lo que devuelven las dos máquinas. Para restar, restas; y para multiplicar, multiplicas. Es todo. ' +
        'Para dividir, divides lo que devuelve efe entre lo que devuelve ge. ' +
        'Lo que importa es el dominio, que son los números permitidos. Una operación solo funciona si las dos máquinas aceptan el número. Por eso el dominio de la suma, la resta y el producto es la parte que tienen en común las dos funciones. ' +
        'Y en una división hay una prohibición más: ge no puede devolver cero, porque no se puede dividir entre cero. ' +
        'Un detalle importante: el dominio se decide con las funciones originales, antes de simplificar. Si simplificas un cociente y desaparece un factor, el número prohibido sigue prohibido.',
      mnemonic: 'Operar es fácil; lo difícil es el dominio: lo que comparten, y sin ceros abajo.',
      selfTalk: 'Explica con tus palabras por qué el dominio de efe entre ge necesita una condición más que el de efe más ge.',
    },

    reading: {
      text: r`**Definición.** Sean $f$ y $g$ funciones con dominios $D_f$ y $D_g$. Se definen:

$$(f + g)(x) = f(x) + g(x), \qquad (f - g)(x) = f(x) - g(x), \qquad (fg)(x) = f(x)\,g(x),$$
$$\left(\frac{f}{g}\right)(x) = \frac{f(x)}{g(x)}.$$

Dominios: $D_{f \pm g} = D_{fg} = D_f \cap D_g$, y $D_{f/g} = \{x \in D_f \cap D_g : g(x) \neq 0\}$.

**Procedimiento.**

1. Escribe la operación con la definición y sustituye las fórmulas. Al restar, usa paréntesis: $f(x) - \big(g(x)\big)$.
2. Simplifica (reduce términos semejantes o desarrolla el producto).
3. Halla $D_f$ y $D_g$: excluye los $x$ que vuelven negativo un radicando de índice par y los que anulan un denominador.
4. Intersecta los dominios. En un cociente, quita además los ceros de $g$.

**Notas.**

- El dominio se halla con las funciones **originales**, antes de simplificar: $\frac{x^2 - 4}{x - 2} = x + 2$, pero el dominio del cociente excluye $x = 2$.
- La composición y la inversa son otras operaciones (se verán después); aquí las cuatro operaciones aritméticas actúan valor por valor.
- Si $g(a) = 0$, el cociente $\left(\frac{f}{g}\right)(a)$ no está definido.`,
      terms: [
        { term: 'Suma, resta y producto de funciones', def: r`Funciones que, en cada $x$ del dominio común, valen $f(x) + g(x)$, $f(x) - g(x)$ y $f(x)\,g(x)$.` },
        { term: 'Cociente de funciones', def: r`Función $\frac{f(x)}{g(x)}$, definida donde existen $f(x)$ y $g(x)$ y además $g(x) \neq 0$.` },
        { term: 'Intersección de dominios', def: r`Conjunto de los $x$ que pertenecen a los dos dominios a la vez.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, $f(x) = ax + 1$ (azul) y $g(x) = x^2 - k$ (verde); la roja es $f + g$. Los puntos marcan las alturas en $x = 2$. **Predice** y comprueba: 1) Con $a = 1$ y $k = 1$, ¿cuánto vale $(f + g)(2)$? Verifícalo en las lecturas. 2) Mueve $a$: ¿qué le pasa a la curva roja respecto a la verde? 3) Mueve $k$ para que $g(2) = 0$: ¿qué le pasa a la roja en $x = 2$? ¿Y al producto $(f \cdot g)(2)$? 4) Escribe con tus palabras cómo se relacionan las tres alturas del $x = 2$ en la suma y en el producto.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: 0, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-12, 12],
          fns: [
            { expr: 'a*x + 1', color: 'azul', label: r`f` },
            { expr: 'x^2 - k', color: 'verde', label: r`g` },
            { expr: 'a*x + 1 + x^2 - k', color: 'rojo', label: r`f+g` },
          ],
          points: [
            { x: 2, y: '2*a + 1', color: 'azul' },
            { x: 2, y: '4 - k', color: 'verde' },
            { x: 2, y: '2*a + 1 + 4 - k', color: 'rojo' },
          ],
          alt: `Recta azul f, parábola verde g y su suma en rojo, con tres puntos marcados sobre la vertical x igual a dos que muestran las alturas de f, de g y de f más g.`,
        }),
        readouts: [
          { label: r`$f(2)$`, expr: '2*a + 1', decimals: 1 },
          { label: r`$g(2)$`, expr: '4 - k', decimals: 1 },
          { label: r`$(f + g)(2)$`, expr: '2*a + 1 + 4 - k', decimals: 1 },
          { label: r`$(f \cdot g)(2)$`, expr: '(2*a + 1)*(4 - k)', decimals: 1 },
        ],
        prompt: r`Compara las tres alturas sobre $x = 2$: la roja es la suma de la \azul{azul} y la \verde{verde}. ¿Y el producto?`,
      },
    },

    formulas: [
      r`(f \pm g)(x) = f(x) \pm g(x), \qquad (fg)(x) = f(x)\,g(x), \qquad \left(\tfrac{f}{g}\right)(x) = \tfrac{f(x)}{g(x)}`,
      r`D_{f \pm g} = D_{fg} = D_f \cap D_g`,
      r`D_{f/g} = \{x \in D_f \cap D_g : g(x) \neq 0\}`,
    ],

    mistakes: [
      {
        wrong: r`El dominio de $\frac{f}{g}$ es $D_f \cap D_g$.`,
        right: r`El dominio de $\frac{f}{g}$ es $D_f \cap D_g$ **sin** los $x$ donde $g(x) = 0$.`,
        why: r`Un cociente no existe cuando el denominador vale cero. Resuelve $g(x) = 0$ y excluye esos valores.`,
      },
      {
        wrong: r`Con $f(x) = x^2 + 1$ y $g(x) = 3x - 2$: $(f - g)(x) = x^2 + 1 - 3x - 2$.`,
        right: r`$(f - g)(x) = x^2 + 1 - (3x - 2) = x^2 - 3x + 3$.`,
        why: r`El signo menos afecta a **todo** $g(x)$. Escribe $g(x)$ entre paréntesis antes de restar.`,
      },
      {
        wrong: r`$\frac{f}{g}(x) = \frac{x^2 - 4}{x - 2} = x + 2$, así que el dominio es $\R$.`,
        right: r`El dominio es $\R \setminus \{2\}$, aunque la expresión simplificada $x + 2$ esté definida en $2$.`,
        why: r`El dominio se decide con las funciones originales: $g(2) = 0$ en el denominador, y simplificar después no le devuelve el $2$ al dominio.`,
      },
    ],

    realWorld: r`Si $R(x)$ es el ingreso y $C(x)$ el costo de vender $x$ productos, la utilidad es $(R - C)(x)$, y el ingreso por unidad es $\left(\frac{R}{x}\right)$, definido solo para $x \neq 0$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'cociente-dominio':
        return cocienteDominio(rng, level);
      case 'evaluar':
        return evaluarCombinacion(rng, level);
      case 'tabla':
        return conTabla(rng, level);
      default:
        return operarDominio(rng, level);
    }
  },
});
