/**
 * Notación y evaluación de funciones: f(a), f(expresión), f(a + h), f(2x) y hallar la entrada que da un valor.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, comb } from '@/content/kit';
import type { Level, Oracle, Problem, Rng } from '@/core/types';

const VARIANTS = ['numero', 'expresion', 'a-mas-h', 'entrada-desconocida'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades: sustituir en polinomios                                        */
/* -------------------------------------------------------------------------- */

/** Argumento de una sustitución: un número (se encierra entre paréntesis si hace falta) o una expresión. */
type Arg = { kind: 'num'; value: Frac } | { kind: 'sym'; tex: string; ex: string };

const numPar = (a: Frac): string => (a.isInt() ? (a.n < 0 ? `(${a.n})` : `${a.n}`) : `\\left(${fmt.num(a)}\\right)`);

/** `p(arg)` en LaTeX sin desarrollar: cada `x` se reemplaza por el argumento, entre paréntesis. */
function subTex(p: Poly, arg: Arg): string {
  const items: [number, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    const mag = c.abs();
    const sg = c.n < 0 ? -1 : 1;
    if (k === 0) {
      items.push([sg, fmt.num(mag)]);
      continue;
    }
    const base = arg.kind === 'num' ? numPar(arg.value) : arg.tex === 'x' ? 'x' : `(${arg.tex})`;
    const pow = k === 1 ? base : `${base}^{${k}}`;
    const body = mag.equals(1) ? pow : arg.kind === 'num' ? `${fmt.num(mag)}\\cdot ${pow}` : `${fmt.num(mag)}${pow}`;
    items.push([sg, body]);
  }
  return fmt.terms(items);
}

/** `p(arg)` en sintaxis del motor (sin desarrollar). */
function subEx(p: Poly, argEx: string): string {
  const items: [Frac, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    items.push([c, k === 0 ? '' : k === 1 ? `(${argEx})` : `(${argEx})^${k}`]);
  }
  return ex.terms(items);
}

/** Valores de cada término c·a^k (para el paso «calcula potencias y productos»). */
function termValues(p: Poly, a: Frac): Frac[] {
  const out: Frac[] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    out.push(c.mul(a.pow(k)));
  }
  return out;
}

const answerOf = (v: Frac) => (v.isInt() ? ans.num(v.n) : ans.frac(v));

/** Pares de nombre de función y variable. */
const FN_NAMES = ['f', 'g', 'h'] as const;

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar en un número                                           */
/* -------------------------------------------------------------------------- */

interface NumFn {
  /** Regla en LaTeX: lado derecho de f(x) = … */
  rule: string;
  /** Regla en sintaxis del motor. */
  eng: string;
  /** Sustitución de x por `a` (LaTeX). */
  sub: (a: Frac) => string;
  /** Línea intermedia: potencias y productos ya calculados. */
  mid: (a: Frac) => string;
  /** Pregunta guiada sobre el paso intermedio. */
  ask: (a: Frac) => { prompt: string; answer: ReturnType<typeof ans.num> };
  value: (a: Frac) => Frac | null;
}

function polyFn(p: Poly): NumFn {
  return {
    rule: p.toLatex('x'),
    eng: p.toExpr('x'),
    sub: (a) => subTex(p, { kind: 'num', value: a }),
    mid: (a) => fmt.terms(termValues(p, a).map((v): [Frac, string] => [v, ''])),
    ask: (a) =>
      p.degree >= 2
        ? { prompt: r`¿Cuánto vale $${numPar(a)}^{${p.degree}}$?`, answer: ans.frac(a.pow(p.degree)) }
        : { prompt: r`¿Cuánto vale el producto $${fmt.num(p.coef(1))}\cdot ${numPar(a)}$?`, answer: ans.frac(p.coef(1).mul(a)) },
    value: (a) => p.eval(a),
  };
}

function rationalFn(N: Poly, D: Poly): NumFn {
  return {
    rule: r`\frac{${N.toLatex('x')}}{${D.toLatex('x')}}`,
    eng: `(${N.toExpr('x')})/(${D.toExpr('x')})`,
    sub: (a) => r`\frac{${subTex(N, { kind: 'num', value: a })}}{${subTex(D, { kind: 'num', value: a })}}`,
    mid: (a) => r`\frac{${fmt.num(N.eval(a))}}{${fmt.num(D.eval(a))}}`,
    ask: (a) => ({ prompt: r`¿Cuánto vale el denominador al sustituir?`, answer: ans.frac(D.eval(a)) }),
    value: (a) => (D.eval(a).isZero() || D.eval(a).abs().equals(1) ? null : N.eval(a).div(D.eval(a))),
  };
}

function radicalFn(inner: Poly, k: number): NumFn {
  const tail = (v: number) => (v === 0 ? '' : ` ${fmt.signed(v)}`);
  return {
    rule: r`\sqrt{${inner.toLatex('x')}}${tail(k)}`,
    eng: `sqrt(${inner.toExpr('x')})${k === 0 ? '' : k > 0 ? ` + ${k}` : ` - ${-k}`}`,
    sub: (a) => r`\sqrt{${subTex(inner, { kind: 'num', value: a })}}${tail(k)}`,
    mid: (a) => r`\sqrt{${fmt.num(inner.eval(a))}}${tail(k)}`,
    ask: (a) => ({ prompt: r`¿Cuánto vale el radicando al sustituir?`, answer: ans.frac(inner.eval(a)) }),
    value: (a) => {
      const v = inner.eval(a);
      const s = Math.sqrt(v.toNumber());
      return Number.isInteger(s) ? Frac.of(s + k) : null;
    },
  };
}

function absFn(inner: Poly, k: number): NumFn {
  const tail = (v: number) => (v === 0 ? '' : ` ${fmt.signed(v)}`);
  return {
    rule: r`\left| ${inner.toLatex('x')} \right|${tail(k)}`,
    eng: `abs(${inner.toExpr('x')})${k === 0 ? '' : k > 0 ? ` + ${k}` : ` - ${-k}`}`,
    sub: (a) => r`\left| ${subTex(inner, { kind: 'num', value: a })} \right|${tail(k)}`,
    mid: (a) => r`\left| ${fmt.num(inner.eval(a))} \right|${tail(k)}`,
    ask: (a) => ({ prompt: r`¿Cuánto vale la expresión dentro del valor absoluto?`, answer: ans.frac(inner.eval(a)) }),
    value: (a) => Frac.of(Math.abs(inner.eval(a).toNumber()) + k),
  };
}

function numero(rng: Rng, level: Level): Problem {
  const name = rng.pick(FN_NAMES);
  let fn: NumFn = polyFn(Poly.of(1, 0));
  let a = Frac.of(2);
  let result: Frac = Frac.of(0);
  let found = false;
  for (let i = 0; i < 300; i++) {
    const kind =
      level === 1 ? rng.pick(['lineal', 'cuadratica-simple', 'lineal']) : level === 2 ? rng.pick(['cuadratica', 'cubica', 'racional', 'radical', 'abs']) : rng.pick(['cuadratica-frac', 'cubica-frac', 'racional', 'cuadratica-frac']);
    let p: Poly;
    switch (kind) {
      case 'lineal':
        p = Poly.of(rng.intNZ(-5, 5, [1, -1]), rng.intNZ(-9, 9));
        fn = polyFn(p);
        a = Frac.of(rng.intNZ(-3, 5));
        break;
      case 'cuadratica-simple':
        p = Poly.of(1, rng.int(-4, 4), rng.intNZ(-9, 9));
        fn = polyFn(p);
        a = Frac.of(rng.intNZ(-3, 4));
        break;
      case 'cuadratica':
        p = Poly.of(rng.intNZ(-3, 3), rng.intNZ(-6, 6), rng.intNZ(-9, 9));
        fn = polyFn(p);
        a = Frac.of(rng.intNZ(-5, 5));
        break;
      case 'cubica':
        p = Poly.of(rng.pick([1, -1, 2]), rng.pick([0, 0, 1, -2, 3]), rng.int(-5, 5), rng.intNZ(-9, 9));
        fn = polyFn(p);
        a = Frac.of(rng.intNZ(-3, 3));
        break;
      case 'racional': {
        const N = level === 3 ? Poly.of(rng.pick([1, 1, 2]), rng.int(-3, 3), rng.intNZ(-6, 6)) : Poly.of(rng.intNZ(-5, 5), rng.intNZ(-9, 9));
        const D = Poly.of(rng.pick([1, 2, 3, -1, -2]), rng.intNZ(-8, 8));
        fn = rationalFn(N, D);
        a = Frac.of(rng.intNZ(-5, 5));
        break;
      }
      case 'radical': {
        const t = rng.int(0, 5);
        const m = rng.intNZ(-3, 3, [0]);
        const x0 = rng.intNZ(-5, 5);
        const b = t * t - m * x0;
        if (Math.abs(b) > 14) continue;
        p = Poly.of(m, b);
        fn = radicalFn(p, rng.pick([0, 0, 1, -2, 3]));
        a = Frac.of(x0);
        break;
      }
      case 'abs': {
        p = Poly.of(rng.intNZ(-4, 4), rng.intNZ(-8, 8));
        fn = absFn(p, rng.pick([0, 0, 2, -3, 1]));
        a = Frac.of(rng.intNZ(-5, 5));
        break;
      }
      default: {
        // Niveles 3: entradas fraccionarias.
        const cubic = kind === 'cubica-frac';
        p = cubic ? Poly.of(rng.pick([1, -1, 2]), rng.pick([0, 1, -1]), rng.intNZ(-3, 3), rng.intNZ(-5, 5)) : Poly.of(rng.intNZ(-3, 3, [0]), rng.intNZ(-5, 5), rng.intNZ(-6, 6));
        fn = polyFn(p);
        const den = cubic ? 2 : rng.pick([2, 2, 3, 4]);
        a = Frac.of(rng.pick([1, -1, 3, -3, 5]), den);
        if (a.isInt()) a = Frac.of(rng.pick([1, -1]), den);
        break;
      }
    }
    const v = fn.value(a);
    if (v === null) continue;
    if (v.isZero() && rng.bool(0.7)) continue;
    if (v.d > 16 || Math.abs(v.n) > 400) continue;
    result = v;
    found = true;
    break;
  }
  if (!found) {
    fn = polyFn(Poly.of(2, 1));
    a = Frac.of(3);
    result = Frac.of(7);
  }

  const aTex = fmt.num(a);
  const exprAt = fn.eng;
  const oracle: Oracle = { kind: 'value', expr: exprAt, at: { x: a.toNumber() } };
  const mid = fn.mid(a);
  const ask = fn.ask(a);

  return {
    variant: 'numero',
    statement: r`Sea $${name}(x) = ${fn.rule}$. Calcula $${name}(${aTex})$.${result.isInt() ? '' : ' Escribe la respuesta como fracción simplificada.'}`,
    answer: answerOf(result),
    oracle,
    seconds: level === 1 ? 40 : level === 2 ? 70 : 100,
    hints: [
      r`Reemplaza cada $x$ de la regla por ${a.n < 0 || !a.isInt() ? `$${aTex}$, entre paréntesis` : `$${aTex}$`}.`,
      r`Respeta el orden de las operaciones: primero potencias, luego productos, al final sumas y restas.`,
    ],
    solution: [
      step(
        r`Sustituye cada $x$ de la regla por $${aTex}$ (entre paréntesis si es negativo o fracción, para no perder el signo).`,
        r`${name}(${aTex}) = ${fn.sub(a)}`,
      ),
      step(r`Calcula las potencias y los productos.`, r`${name}(${aTex}) = ${mid}`, ask),
      step(r`Termina con las sumas y restas${fn.rule.includes('frac') ? ', y simplifica la fracción' : ''}.`, r`${name}(${aTex}) = ${fmt.num(result)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar en una expresión                                       */
/* -------------------------------------------------------------------------- */

interface ArgSpec {
  tex: string;
  ex: string;
  poly: Poly;
}

function expresion(rng: Rng, level: Level): Problem {
  const name = rng.pick(FN_NAMES);
  let p: Poly;
  let argSpec: ArgSpec;
  const lin = (m: number, b: number): ArgSpec => ({ tex: fmt.linear(m, b), ex: ex.linear(m, b), poly: Poly.of(m, b) });
  if (level === 1) {
    p = rng.bool() ? Poly.of(rng.intNZ(-4, 4, [1, -1]), rng.intNZ(-7, 7)) : Poly.of(1, 0, rng.intNZ(-6, 6));
    argSpec = rng.pick([lin(2, 0), lin(3, 0), lin(1, rng.pick([1, 2, 3, -1, -2])), lin(-1, 0)]);
  } else if (level === 2) {
    p = Poly.of(rng.pick([1, 1, 2, -1, 3]), rng.intNZ(-5, 5), rng.intNZ(-6, 6));
    argSpec = rng.pick([lin(2, 0), lin(1, rng.intNZ(-3, 3)), lin(-1, 0), lin(3, 0), lin(2, rng.pick([1, -1, 3, -3])), lin(1, rng.pick([1, 2, 3]))]);
  } else {
    p = Poly.of(rng.pick([1, 2, -1, -2]), rng.int(-4, 4), rng.intNZ(-5, 5));
    argSpec = rng.pick([
      lin(2, rng.intNZ(-3, 3)),
      lin(-1, rng.intNZ(1, 4)),
      lin(-2, rng.intNZ(-3, 3)),
      { tex: 'x^{2}', ex: 'x^2', poly: Poly.of(1, 0, 0) },
      { tex: 'x^{2}', ex: 'x^2', poly: Poly.of(1, 0, 0) },
      lin(3, rng.intNZ(-2, 2)),
    ]);
  }
  // Aseguramos que la regla no sea trivial (grado ≥ 1 y término líder no nulo).
  const result = p.compose(argSpec.poly);
  const lead = result.coef(result.degree);
  const sub = subTex(p, { kind: 'sym', tex: argSpec.tex, ex: argSpec.ex });
  const partItems: [Frac, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    if (k === 0) partItems.push([c, '']);
    else partItems.push([Frac.of(1), `(${argSpec.poly.pow(k).scale(c).toLatex('x')})`]);
  }
  const expanded = fmt.terms(partItems);
  const leadPow = result.degree === 1 ? 'x' : `x^{${result.degree}}`;
  const target = argSpec.tex;

  return {
    variant: 'expresion',
    statement: r`Sea $${name}(x) = ${p.toLatex('x')}$. Halla $${name}(${target})$ y escribe el resultado desarrollado y simplificado.`,
    answer: ans.expr(result.toExpr('x'), { form: 'expanded' }),
    oracle: { kind: 'equiv', expr: subEx(p, argSpec.ex) },
    seconds: level === 1 ? 60 : level === 2 ? 100 : 130,
    hints: [
      r`Donde aparezca $x$ en la regla, escribe $(${target})$ entre paréntesis.`,
      p.degree >= 2
        ? r`Desarrolla con cuidado: $(a + b)^2 = a^2 + 2ab + b^2$, y un coeficiente dentro del paréntesis también se eleva: $(2x)^2 = 4x^2$.`
        : r`Distribuye el coeficiente sobre cada término del paréntesis y reduce términos semejantes.`,
    ],
    solution: [
      step(
        r`Reemplaza **cada** $x$ de la regla por la expresión $${target}$, siempre entre paréntesis: la expresión entera es la entrada.`,
        r`${name}(${target}) = ${sub}`,
      ),
      step(
        r`Desarrolla las potencias y distribuye los coeficientes, término por término.`,
        r`${name}(${target}) = ${expanded}`,
        { prompt: r`¿Cuál será el coeficiente del término de mayor grado ($${leadPow}$) del resultado?`, answer: ans.frac(lead) },
      ),
      step(r`Reduce los términos semejantes.`, r`${name}(${target}) = ${result.toLatex('x')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: f(a + h)                                                       */
/* -------------------------------------------------------------------------- */

/** (x + h)^k en LaTeX, desarrollado. */
function binomTex(k: number): string {
  const items: [number, string][] = [];
  for (let j = 0; j <= k; j++) {
    const px = k - j;
    const body = `${px === 0 ? '' : px === 1 ? 'x' : `x^{${px}}`}${j === 0 ? '' : j === 1 ? 'h' : `h^{${j}}`}`;
    items.push([comb(k, j), body]);
  }
  return fmt.terms(items);
}

function aMasH(rng: Rng, level: Level): Problem {
  // Sin «h» como nombre de función: aquí h es la variable del incremento.
  const name = rng.pick(['f', 'g']);
  const numeric = level === 1 || (level === 3 && rng.bool(0.4));

  if (numeric) {
    const p = level === 1 ? Poly.of(rng.pick([1, 2, -1]), rng.intNZ(-5, 5), rng.int(-6, 6)) : Poly.of(rng.pick([1, 2, -1, -2]), rng.int(-5, 5), rng.intNZ(-6, 6));
    const a = rng.intNZ(level === 1 ? 1 : -4, level === 1 ? 4 : 4);
    const arg = Poly.of(1, a); // h + a, con la variable h
    const result = p.compose(arg);
    const argTex = fmt.terms([[a, ''], [1, 'h']]);
    const argEx = ex.terms([[a, ''], [1, 'h']]);
    const partItems: [Frac, string][] = [];
    for (let k = p.degree; k >= 0; k--) {
      const c = p.coef(k);
      if (c.isZero()) continue;
      partItems.push([c, k === 0 ? '' : `(${arg.pow(k).toLatex('h')})`]);
    }
    const partsTex = fmt.terms(partItems);
    const fa = p.eval(a);
    return {
      variant: 'a-mas-h',
      statement: r`Sea $${name}(x) = ${p.toLatex('x')}$. Halla $${name}(${argTex})$ y escribe el resultado desarrollado, como polinomio en $h$.`,
      answer: ans.expr(result.toExpr('h'), { form: 'expanded', vars: ['h'] }),
      oracle: { kind: 'equiv', expr: subEx(p, argEx), vars: ['h'] },
      seconds: level === 1 ? 80 : 120,
      hints: [
        r`Reemplaza cada $x$ por $(${argTex})$ y desarrolla los paréntesis.`,
        r`El término sin $h$ del resultado debe ser exactamente $${name}(${a})$: sirve para comprobar.`,
      ],
      solution: [
        step(r`Reemplaza cada $x$ de la regla por $(${argTex})$.`, r`${name}(${argTex}) = ${subTex(p, { kind: 'sym', tex: argTex, ex: argEx })}`),
        step(
          r`Desarrolla cada potencia y multiplica por su coeficiente.`,
          r`${name}(${argTex}) = ${partsTex}`,
        ),
        step(
          r`Reduce los términos semejantes. El término sin $h$ debe ser exactamente $${name}(${a}) = ${fmt.num(fa)}$.`,
          r`${name}(${argTex}) = ${result.toLatex('h')}`,
          { prompt: r`¿Cuánto vale el término constante del resultado (es decir, $${name}(${a})$)?`, answer: answerOf(fa) },
        ),
      ],
    };
  }

  // f(x + h) simbólica.
  const cubic = level === 3 && rng.bool(0.5);
  const p = cubic ? Poly.of(rng.pick([1, 1, 2, -1]), 0, rng.int(-4, 4), rng.int(-5, 5)) : Poly.of(rng.pick([1, 1, 2, 3, -1, -2]), rng.int(-5, 5), rng.int(-6, 6));
  const deg = p.degree;
  // Mapa (px, ph) -> coeficiente.
  const map = new Map<string, { px: number; ph: number; c: Frac }>();
  for (let k = 0; k <= deg; k++) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    for (let j = 0; j <= k; j++) {
      const px = k - j;
      const key = `${px},${j}`;
      const prev = map.get(key);
      map.set(key, { px, ph: j, c: (prev ? prev.c : Frac.of(0)).add(c.mul(comb(k, j))) });
    }
  }
  const terms = [...map.values()].filter((t) => !t.c.isZero()).sort((u, v) => v.px + v.ph - (u.px + u.ph) || v.px - u.px);
  const bodyTex = (t: { px: number; ph: number }) => `${t.px === 0 ? '' : t.px === 1 ? 'x' : `x^{${t.px}}`}${t.ph === 0 ? '' : t.ph === 1 ? 'h' : `h^{${t.ph}}`}`;
  const bodyEx = (t: { px: number; ph: number }) => [t.px === 0 ? '' : t.px === 1 ? 'x' : `x^${t.px}`, t.ph === 0 ? '' : t.ph === 1 ? 'h' : `h^${t.ph}`].filter(Boolean).join('*');
  const answerEx = ex.terms(terms.map((t): [Frac, string] => [t.c, bodyEx(t)]));
  const answerTex = fmt.terms(terms.map((t): [Frac, string] => [t.c, bodyTex(t)]));

  const expandedItems: [Frac, string][] = [];
  for (let k = deg; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    expandedItems.push([c, k === 0 ? '' : `(${binomTex(k)})`]);
  }
  const expandedTex = fmt.terms(expandedItems);
  const mixed = deg * p.coef(deg).n; // coeficiente de x^{deg-1}·h
  const mixedBody = deg === 2 ? 'xh' : r`x^{2}h`;

  return {
    variant: 'a-mas-h',
    statement: r`Sea $${name}(x) = ${p.toLatex('x')}$. Halla $${name}(x + h)$ y escribe el resultado desarrollado, en términos de $x$ y $h$.`,
    answer: ans.expr(answerEx, { form: 'expanded', vars: ['x', 'h'] }),
    answerLatex: answerTex,
    oracle: { kind: 'equiv', expr: subEx(p, 'x + h'), vars: ['x', 'h'] },
    seconds: cubic ? 170 : 130,
    hints: [
      r`Reemplaza cada $x$ de la regla por $(x + h)$, entre paréntesis.`,
      deg === 2
        ? r`$(x + h)^2 = x^2 + 2xh + h^2$. No olvides el término del medio.`
        : r`$(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3$. Los coeficientes de cada potencia del binomio vienen del triángulo de Pascal.`,
    ],
    solution: [
      step(
        r`Reemplaza **cada** $x$ de la regla por $(x + h)$.`,
        r`${name}(x + h) = ${subTex(p, { kind: 'sym', tex: 'x + h', ex: 'x+h' })}`,
      ),
      step(
        r`Desarrolla las potencias del binomio: $(x + h)^2 = x^2 + 2xh + h^2$${deg === 3 ? r` y $(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3$` : ''}.`,
        r`${name}(x + h) = ${expandedTex}`,
        { prompt: r`¿Cuál es el coeficiente de $${mixedBody}$ en el resultado?`, answer: ans.num(mixed) },
      ),
      step(r`Distribuye los coeficientes y reduce los términos semejantes.`, r`${name}(x + h) = ${answerTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: hallar la entrada que da un valor                              */
/* -------------------------------------------------------------------------- */

function entradaDesconocida(rng: Rng, level: Level): Problem {
  const name = rng.pick(FN_NAMES);

  if (level === 1) {
    const m = rng.intNZ(-5, 5, [1, -1]);
    const b = rng.intNZ(-9, 9);
    const x0 = rng.intNZ(-6, 6);
    const k = m * x0 + b;
    return {
      variant: 'entrada-desconocida',
      statement: r`Sea $${name}(x) = ${fmt.linear(m, b)}$. ¿Para qué valor de $x$ se cumple $${name}(x) = ${k}$?`,
      answer: ans.num(x0),
      oracle: { kind: 'roots', lhs: ex.linear(m, b), rhs: String(k), var: 'x' },
      seconds: 60,
      hints: [r`Escribe la ecuación $${fmt.linear(m, b)} = ${k}$ y despeja $x$.`, r`Primero pasa el término sin $x$ al otro lado; luego divide entre el coeficiente de $x$.`],
      solution: [
        step(r`La condición $${name}(x) = ${k}$ significa que la regla debe dar ${k}. Iguala la regla a ${k}.`, r`${fmt.linear(m, b)} = ${k}`),
        step(r`Pasa el término independiente al otro lado.`, r`${fmt.terms([[m, 'x']])} = ${k - b}`, { prompt: r`¿Cuánto vale $${k} ${fmt.signed(-b)}$?`, answer: ans.num(k - b) }),
        step(r`Divide entre $${m}$ para despejar $x$.`, r`x = \frac{${k - b}}{${m}} = ${x0}`),
      ],
    };
  }

  if (level === 2 && rng.bool(0.5)) {
    // Respuesta fraccionaria con función lineal.
    let m = 2, b = 1, k = 0, v = Frac.of(1, 2);
    for (let i = 0; i < 100; i++) {
      m = rng.intNZ(-5, 5, [1, -1]);
      b = rng.intNZ(-8, 8);
      k = rng.intNZ(-8, 8);
      v = Frac.of(k - b, m);
      if (!v.isInt() && !v.isZero()) break;
    }
    return {
      variant: 'entrada-desconocida',
      statement: r`Sea $${name}(x) = ${fmt.linear(m, b)}$. Halla el valor de $x$ para el que $${name}(x) = ${k}$. Escribe la respuesta como fracción simplificada.`,
      answer: ans.frac(v),
      oracle: { kind: 'roots', lhs: ex.linear(m, b), rhs: String(k), var: 'x' },
      seconds: 75,
      hints: [r`Iguala la regla a $${k}$ y despeja $x$.`, r`Al final simplifica la fracción dividiendo numerador y denominador entre su divisor común.`],
      solution: [
        step(r`Iguala la regla al valor pedido.`, r`${fmt.linear(m, b)} = ${k}`),
        step(r`Pasa el término independiente al otro lado.`, r`${fmt.terms([[m, 'x']])} = ${k - b}`, { prompt: r`¿Cuánto vale $${k} ${fmt.signed(-b)}$?`, answer: ans.num(k - b) }),
        step(r`Divide entre $${m}$ y simplifica.`, r`x = \frac{${k - b}}{${m}} = ${fmt.num(v)}`),
      ],
    };
  }

  if (level === 2) {
    // f(x) = a x^2 + c = k  →  x = ±t
    const t = rng.int(2, 6);
    const a = rng.pick([1, 2, 3, -1, -2]);
    const c = rng.intNZ(-9, 9);
    const k = a * t * t + c;
    return {
      variant: 'entrada-desconocida',
      statement: r`Sea $${name}(x) = ${fmt.terms([[a, 'x^{2}'], [c, '']])}$. Halla **todos** los valores de $x$ para los que $${name}(x) = ${k}$.`,
      answer: ans.set([t, -t], { label: 'x' }),
      oracle: { kind: 'roots', lhs: ex.terms([[a, 'x^2'], [c, '']]), rhs: String(k), var: 'x' },
      seconds: 90,
      hints: [r`Iguala la regla a $${k}$ y deja $x^2$ solo en un lado.`, r`Si $x^2 = n$ con $n > 0$, hay **dos** soluciones: $x = \sqrt{n}$ y $x = -\sqrt{n}$.`],
      solution: [
        step(r`Iguala la regla al valor pedido.`, r`${fmt.terms([[a, 'x^{2}'], [c, '']])} = ${k}`),
        step(
          r`Deja $x^2$ solo: pasa el término independiente y divide entre el coeficiente.`,
          r`x^{2} = ${t * t}`,
          { prompt: r`¿Cuánto vale $x^2$?`, answer: ans.num(t * t) },
        ),
        step(r`Saca raíz cuadrada en ambos lados: hay dos soluciones, una positiva y otra negativa.`, r`x = ${t} \quad \text{o} \quad x = ${-t}`),
      ],
    };
  }

  // Nivel 3: x² − Sx + Q = k con dos raíces enteras distintas.
  const [r1, r2] = rng.distinctInts(2, -6, 6, [0]);
  const k = rng.intNZ(-6, 8);
  const S = r1 + r2;
  const Q = r1 * r2 + k;
  const rule = fmt.terms([[1, 'x^{2}'], [-S, 'x'], [Q, '']]);
  return {
    variant: 'entrada-desconocida',
    statement: r`Sea $${name}(x) = ${rule}$. Halla **todos** los valores de $x$ para los que $${name}(x) = ${k}$.`,
    answer: ans.set([r1, r2], { label: 'x' }),
    oracle: { kind: 'roots', lhs: ex.terms([[1, 'x^2'], [-S, 'x'], [Q, '']]), rhs: String(k), var: 'x' },
    seconds: 150,
    hints: [
      r`Iguala la regla a $${k}$ y pasa todo a un lado para que la ecuación quede igualada a cero.`,
      r`Factoriza el trinomio que queda y usa que un producto es cero solo si algún factor es cero.`,
    ],
    solution: [
      step(r`Iguala la regla al valor pedido.`, r`${rule} = ${k}`),
      step(
        r`Pasa ${k} al lado izquierdo para igualar a cero.`,
        r`${fmt.terms([[1, 'x^{2}'], [-S, 'x'], [Q - k, '']])} = 0`,
        { prompt: r`¿Cuánto vale el término independiente después de pasar $${k}$ al otro lado?`, answer: ans.num(Q - k) },
      ),
      step(r`Factoriza buscando dos números que multiplicados den $${Q - k}$ y sumados den $${-S}$.`, r`(${fmt.terms([[1, 'x'], [-r1, '']])})(${fmt.terms([[1, 'x'], [-r2, '']])}) = 0`),
      step(r`Cada factor puede ser cero.`, r`x = ${r1} \quad \text{o} \quad x = ${r2}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/evaluar',

  lesson: {
    intro: r`La notación $f(x)$ se lee «f de x» y representa el valor que la función $f$ asigna a la entrada $x$. **Evaluar** una función es sustituir la entrada en la regla, sea un número, como en $f(3)$, o una expresión, como en $f(a + h)$ o $f(2x)$, y luego simplificar. Es una destreza que se usa en todo el cálculo.`,

    visual: {
      text: r`En la gráfica de $f(x) = x^2 - 2x - 1$, la entrada \naranja{$3$} está sobre el eje horizontal y la salida \verde{$2$} es la altura de la curva sobre ese punto. En la fórmula pasa lo mismo: cada $x$ se cambia por la entrada, y todo lo demás se queda igual:

$$f(\naranja{3}) = \naranja{3}^2 - 2\cdot\naranja{3} - 1 = \verde{2}$$

Cuando la entrada es una expresión, se copia **completa y entre paréntesis**: $f(\naranja{a + h}) = (\naranja{a + h})^2 - 2(\naranja{a + h}) - 1$. La tabla resume tres evaluaciones del mismo ejemplo.`,
      figures: [
        {
          figure: graph({
            x: [-2, 5],
            y: [-3, 7],
            fns: [{ expr: 'x^2 - 2x - 1', color: 'azul' }],
            segments: [
              { from: [3, 0], to: [3, 2], color: 'naranja', dashed: true },
              { from: [3, 2], to: [0, 2], color: 'verde', dashed: true },
            ],
            points: [{ x: 3, y: 2, color: 'rojo', label: r`(3, 2)` }],
            alt: `Parábola azul que abre hacia arriba. Desde el punto tres en el eje horizontal sube una línea punteada naranja hasta el punto rojo tres coma dos de la curva, y de allí sale una línea punteada verde horizontal hacia el eje vertical, a la altura dos.`,
          }),
          caption: r`Entrada \naranja{$x = 3$} (se sube hasta la curva) y salida \verde{$f(3) = 2$} (se lee en el eje vertical).`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$f(x) = x^2 - 2x - 1$`],
            rows: [
              [r`$\naranja{-1}$`, r`$(-1)^2 - 2(-1) - 1 = \verde{2}$`],
              [r`$\naranja{0}$`, r`$0^2 - 2\cdot 0 - 1 = \verde{-1}$`],
              [r`$\naranja{3}$`, r`$3^2 - 2\cdot 3 - 1 = \verde{2}$`],
            ],
            alt: `Tabla de tres filas con la entrada x y el resultado de sustituir en la regla: menos uno da dos, cero da menos uno y tres da dos.`,
          }),
          caption: r`Cada fila sustituye la entrada \naranja{naranja} en la regla y obtiene la salida \verde{verde}. Nota que los negativos van entre paréntesis.`,
        },
      ],
    },

    auditory: {
      script:
        'Una función es como una receta con huecos. La regla dice, por ejemplo: efe de equis es equis al cuadrado menos tres equis. Cada vez que aparece la equis, hay un hueco donde va la entrada. ' +
        'Para calcular efe de cuatro, pones un cuatro en cada hueco: cuatro al cuadrado menos tres por cuatro, que da dieciséis menos doce, o sea, cuatro. ' +
        'Si la entrada es negativa, ponla entre paréntesis para no perder el signo: menos dos, entre paréntesis, al cuadrado, es cuatro, no menos cuatro. ' +
        'Y si la entrada es una expresión, como dos equis, la pones completa en cada hueco, siempre entre paréntesis. Efe de dos equis es dos equis, entre paréntesis, al cuadrado, menos tres por dos equis. ' +
        'Eso da cuatro equis al cuadrado menos seis equis. Ojo: efe de a más hache no es efe de a más efe de hache. Se sustituye, no se reparte.',
      mnemonic: 'Cada equis, un hueco; en el hueco, la entrada completa y entre paréntesis.',
      selfTalk: 'Explica en voz alta por qué efe de dos equis, con efe de equis igual a equis al cuadrado, vale cuatro equis al cuadrado y no dos equis al cuadrado.',
    },

    reading: {
      text: r`**Definición.** Si $f$ es una función y $a$ está en su dominio, $f(a)$ es el valor que $f$ asigna a $a$. Evaluar $f$ en $a$ consiste en reemplazar cada aparición de la variable en la regla por $a$.

**Procedimiento.** Para calcular $f(\square)$, donde $\square$ es un número o una expresión:

1. Escribe la regla y sustituye **cada** $x$ por $\square$, encerrado entre paréntesis.
2. Calcula (o desarrolla) las potencias según el orden de las operaciones.
3. Efectúa productos y, al final, sumas y restas; reduce términos semejantes.

**Ejemplo.** Si $f(x) = x^2 - 3x$, entonces $f(a + h) = (a + h)^2 - 3(a + h) = a^2 + 2ah + h^2 - 3a - 3h$.

**Notas.**

- Los paréntesis son obligatorios con entradas negativas o con varios términos: $f(-2) = (-2)^2 - 3(-2) = 10$.
- En general $f(a + b) \neq f(a) + f(b)$ y $f(2x) \neq 2f(x)$: la función no «se reparte».
- Si la sustitución obliga a dividir entre $0$ o a sacar la raíz par de un negativo, $f(a)$ no está definida: $a$ no pertenece al dominio.
- El nombre de la variable no importa: $f(x) = x^2$ y $f(t) = t^2$ son la misma función.`,
      terms: [
        { term: 'Evaluar', def: r`Sustituir la entrada en la regla de la función y simplificar para obtener la salida.` },
        { term: 'Argumento', def: r`La entrada de la función: lo que va dentro del paréntesis en $f(\ )$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con papel y lápiz, toma $f(x) = x^2 - 2x - 1$. Dibuja la regla con huecos, $f(\square) = \square^2 - 2\cdot\square - 1$, y calcula $f(3)$, $f(-1)$ y $f(0)$. Después **predice**: ¿$f(2a)$ será igual a $2f(a)$? Mueve el deslizador $a$ y compara las lecturas de $f(2a)$ y $2f(a)$ para varios valores. Por último calcula a mano $f(a + 1)$, desarrollando el cuadrado, y comprueba con $a = 2$ que coincide con $f(3)$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 4, step: 0.5, value: 3 }],
        graph: graph({
          x: [-3, 5],
          y: [-3, 8],
          fns: [{ expr: 'x^2 - 2x - 1', color: 'azul' }],
          segments: [
            { from: ['a', 0], to: ['a', 'a^2 - 2a - 1'], color: 'naranja', dashed: true },
            { from: ['a', 'a^2 - 2a - 1'], to: [0, 'a^2 - 2a - 1'], color: 'verde', dashed: true },
          ],
          points: [{ x: 'a', y: 'a^2 - 2a - 1', color: 'rojo' }],
          alt: `Parábola azul y un punto rojo sobre ella cuya posición horizontal es el valor del deslizador a; una línea naranja lo une con el eje horizontal y una línea verde con el eje vertical.`,
        }),
        readouts: [
          { label: r`$f(a)$`, expr: 'a^2 - 2a - 1', decimals: 2 },
          { label: r`$f(2a)$`, expr: '(2a)^2 - 2(2a) - 1', decimals: 2 },
          { label: r`$2f(a)$`, expr: '2(a^2 - 2a - 1)', decimals: 2 },
        ],
        prompt: r`Mueve \naranja{$a$}: el punto \rojo{rojo} muestra $(a, f(a))$ y la línea \verde{verde} marca la salida. Compara $f(2a)$ con $2f(a)$: ¿alguna vez coinciden?`,
      },
    },

    formulas: [
      r`f(x) = x^{2} - 3x \;\Rightarrow\; f(a) = a^{2} - 3a`,
      r`f(\text{expresión}): \text{ sustituye cada } x \text{ por la expresión entre paréntesis}`,
      r`(a + h)^{2} = a^{2} + 2ah + h^{2}`,
      r`f(a + b) \neq f(a) + f(b) \quad \text{(en general)}`,
    ],

    mistakes: [
      {
        wrong: r`Si $f(x) = x^2 - 3x$: $f(-2) = -2^2 - 3(-2) = -4 + 6 = 2$`,
        right: r`$f(-2) = (-2)^2 - 3(-2) = 4 + 6 = 10$`,
        why: r`Sin paréntesis, el exponente solo afecta al $2$ y el signo queda fuera. Al sustituir un número negativo, escríbelo siempre entre paréntesis.`,
      },
      {
        wrong: r`Si $f(x) = x^2$: $f(a + h) = a^2 + h^2$`,
        right: r`$f(a + h) = (a + h)^2 = a^2 + 2ah + h^2$`,
        why: r`Se confunde elevar un binomio al cuadrado con repartir el exponente. Falta el término cruzado $2ah$. Desarrolla siempre $(a + h)(a + h)$.`,
      },
      {
        wrong: r`Si $f(x) = x^2 + 1$: $f(2x) = 2x^2 + 1$`,
        right: r`$f(2x) = (2x)^2 + 1 = 4x^2 + 1$`,
        why: r`La entrada $2x$ completa va entre paréntesis y todo se eleva al cuadrado, también el $2$. Por eso $f(2x) \neq 2f(x)$ en general.`,
      },
    ],

    realWorld: r`Si $C(d)$ es el costo de un viaje de $d$ kilómetros, evaluar $C(12)$ da el costo de un viaje de $12$ km, y resolver $C(d) = 150$ dice hasta dónde puedes llegar con $\$150$: toda predicción con una fórmula es una evaluación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'expresion':
        return expresion(rng, level);
      case 'a-mas-h':
        return aMasH(rng, level);
      case 'entrada-desconocida':
        return entradaDesconocida(rng, level);
      default:
        return numero(rng, level);
    }
  },
});
