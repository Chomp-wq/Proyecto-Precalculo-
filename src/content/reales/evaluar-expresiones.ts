/**
 * Evaluar expresiones algebraicas: sustituir valores (enteros y fracciones, positivos y negativos)
 * en expresiones con una o varias variables, y en fórmulas de uso común.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { joinTokens, monoEx, monoTex, type Mono, type Token } from './_reales-b';

const VARIANTS = ['una-variable', 'varias-variables', 'con-fracciones', 'formula'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Modelo de expresiones                                                      */
/* -------------------------------------------------------------------------- */

interface Term {
  c: Frac;
  vars: Mono;
}
type Env = Record<string, Frac>;

const T = (c: number | Frac, vars: Mono = []): Term => ({ c: c instanceof Frac ? c : Frac.of(c), vars });

const exprTex = (ts: Term[]): string => fmt.terms(ts.map((t) => [t.c, monoTex(t.vars)] as [Frac, string]));
const exprEx = (ts: Term[]): string =>
  ts.map((t) => (t.vars.length ? `(${t.c.toExpr()})*${monoEx(t.vars)}` : `(${t.c.toExpr()})`)).join(' + ');

const termValue = (t: Term, env: Env): Frac => t.vars.reduce((acc, [v, e]) => acc.mul(env[v]!.pow(e)), t.c);
const totalValue = (ts: Term[], env: Env): Frac => ts.reduce((acc, t) => acc.add(termValue(t, env)), Frac.ZERO);

const needsParen = (v: Frac): boolean => v.sign() < 0 || !v.isInt();

/** Valor sustituido como factor: entre paréntesis si es negativo o fracción con exponente. */
function factorSub(val: Frac, e: number): string {
  if (e === 1) return fmt.paren(val);
  return needsParen(val) ? String.raw`\left(${fmt.num(val)}\right)^{${e}}` : `${fmt.num(val)}^{${e}}`;
}

/** Término con las variables sustituidas (potencias sin calcular). */
function tokenSub(t: Term, env: Env): Token {
  const parts: string[] = [];
  if (t.vars.length === 0) parts.push(fmt.num(t.c.abs()));
  else {
    if (!t.c.abs().equals(1)) parts.push(fmt.num(t.c.abs()));
    for (const [v, e] of t.vars) parts.push(factorSub(env[v]!, e));
  }
  return { neg: t.c.sign() < 0, text: parts.join(String.raw` \cdot `) };
}

/** Término con las potencias ya calculadas. */
function tokenPow(t: Term, env: Env): Token {
  const parts: string[] = [];
  if (t.vars.length === 0) parts.push(fmt.num(t.c.abs()));
  else {
    if (!t.c.abs().equals(1)) parts.push(fmt.num(t.c.abs()));
    for (const [v, e] of t.vars) parts.push(fmt.paren(env[v]!.pow(e)));
  }
  return { neg: t.c.sign() < 0, text: parts.join(String.raw` \cdot `) };
}

const frAns = (v: Frac) => ans.frac(v.n, v.d);

/** Pasos de la solución de una evaluación. */
function evalSteps(terms: Term[], env: Env, lhs?: string, unit?: string): SolutionStep[] {
  const prefix = lhs ? `${lhs} = ` : '';
  const total = totalValue(terms, env);
  const values = terms.map((t) => termValue(t, env));
  const hasPow = terms.some((t) => t.vars.some(([, e]) => e > 1));

  const s1 = joinTokens(terms.map((t) => tokenSub(t, env)));
  const s2 = joinTokens(terms.map((t) => tokenPow(t, env)));
  const s3 = fmt.terms(values.map((v) => [v, ''] as [Frac, string]));
  const nonZero = values.filter((v) => !v.isZero()).length;

  const out: SolutionStep[] = [];
  out.push(
    step(
      r`Sustituye cada variable por su valor, escrito entre paréntesis para no perder ningún signo.`,
      `${prefix}${s1}`,
    ),
  );

  let last = s1;
  let askDone = false;
  if (hasPow) {
    const first = terms.flatMap((t) => t.vars).find(([, e]) => e > 1)!;
    const val = env[first[0]]!;
    out.push(
      step(
        r`Calcula primero las potencias: el exponente se aplica antes de multiplicar y solo afecta a su base (si la base está entre paréntesis, incluye su signo).`,
        `${prefix}${s2}`,
        { prompt: r`¿Cuánto vale $${factorSub(val, first[1])}$?`, answer: frAns(val.pow(first[1])) },
      ),
    );
    askDone = true;
    last = s2;
  }

  if (s3 !== last && nonZero > 0) {
    const firstProd = terms.findIndex((t) => t.vars.length > 0 && !(t.c.abs().equals(1) && t.vars.length === 1 && t.vars[0]![1] === 1));
    out.push(
      step(
        r`Haz las multiplicaciones de cada término.`,
        `${prefix}${s3}`,
        !askDone && firstProd >= 0 && terms.length > 1
          ? {
              prompt: r`¿Cuánto vale el término $${joinTokens([tokenPow(terms[firstProd]!, env)])}$?`,
              answer: frAns(values[firstProd]!),
            }
          : undefined,
      ),
    );
    last = s3;
  }

  if (s3 !== fmt.num(total)) {
    out.push(step(r`Suma y resta de izquierda a derecha.`, `${prefix}${s3} = ${fmt.num(total)}`));
  }
  if (out.length < 2) out.push(step(r`Este es el valor de la expresión.`, `${prefix}${fmt.num(total)}`));
  if (unit) {
    const lastStep = out[out.length - 1]!;
    lastStep.text = `${lastStep.text} El resultado está en ${unit}.`;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Utilidades de enunciado                                                    */
/* -------------------------------------------------------------------------- */

const valuesTex = (names: string[], env: Env): string => fmt.list(names.map((v) => `$${v} = ${fmt.num(env[v]!)}$`));

function hintsFor(terms: Term[], env: Env): string[] {
  const vals = Object.values(env);
  const hasNeg = vals.some((v) => v.sign() < 0);
  const hasFrac = vals.some((v) => !v.isInt());
  const hasPow = terms.some((t) => t.vars.some(([, e]) => e > 1));
  const out: string[] = [r`Reemplaza cada variable por su valor, entre paréntesis, y después sigue el orden de las operaciones: potencias, multiplicaciones y, al final, sumas y restas.`];
  if (hasNeg && hasPow) out.push(r`Con un valor negativo, el paréntesis importa: $(-3)^2 = 9$, pero $-3^2 = -9$.`);
  else if (hasNeg) out.push(r`Con un valor negativo, escríbelo entre paréntesis: restar un negativo equivale a sumar, $a - (-b) = a + b$, y un positivo por un negativo da negativo.`);
  else if (hasFrac) out.push(r`Una fracción elevada a una potencia se calcula elevando numerador y denominador: $\left(\frac{a}{b}\right)^2 = \frac{a^2}{b^2}$.`);
  else out.push(r`Al sustituir en un producto no pegues los números: $2x$ con $x = 5$ es $2 \cdot 5 = 10$, no $25$.`);
  return out;
}

function finish(
  variant: Variant,
  statement: string,
  terms: Term[],
  env: Env,
  opts: { lhs?: string; unit?: string; seconds: number; hints?: string[] },
): Problem {
  const total = totalValue(terms, env);
  const at: Record<string, number> = Object.fromEntries(Object.entries(env).map(([k, v]) => [k, v.toNumber()]));
  return {
    variant,
    statement,
    answer: opts.unit ? ans.frac(total.n, total.d, { unit: opts.unit }) : frAns(total),
    oracle: { kind: 'value', expr: exprEx(terms), at },
    seconds: opts.seconds,
    hints: opts.hints ?? hintsFor(terms, env),
    solution: evalSteps(terms, env, opts.lhs, opts.unit),
  };
}

const polyTerms = (coefs: number[], v: string): Term[] =>
  coefs
    .map((c, i) => {
      const e = coefs.length - 1 - i;
      return c === 0 ? null : T(c, e === 0 ? [] : [[v, e]]);
    })
    .filter((t): t is Term => t !== null);

const LEAD = ['Evalúa', 'Calcula el valor de'] as const;

/* -------------------------------------------------------------------------- */
/*  Variante 1: una variable                                                   */
/* -------------------------------------------------------------------------- */

function unaVariable(rng: Rng, level: Level): Problem {
  const v = rng.pick(['x', 'x', 'x', 't', 'n', 'm', 'p']);
  for (let i = 0; i < 200; i++) {
    let terms: Term[];
    let x: number;
    if (level === 1) {
      if (rng.bool(0.7)) {
        terms = polyTerms([rng.int(2, 9), rng.intNZ(-9, 9)], v);
        x = rng.int(2, 7);
      } else {
        terms = polyTerms([rng.int(1, 4), 0, rng.intNZ(-9, 9)], v);
        x = rng.int(2, 5);
      }
    } else if (level === 2) {
      terms = polyTerms([rng.intNZ(-4, 4), rng.intNZ(-6, 6), rng.intNZ(-9, 9)], v);
      x = rng.bool(0.7) ? -rng.int(1, 5) : rng.int(1, 5);
    } else {
      terms = polyTerms([rng.intNZ(-3, 3), rng.intNZ(-5, 5), rng.intNZ(-6, 6), rng.intNZ(-9, 9)], v);
      x = rng.bool(0.65) ? -rng.int(2, 3) : rng.int(2, 3);
    }
    const env: Env = { [v]: Frac.of(x) };
    const total = totalValue(terms, env);
    if (total.isZero() || total.abs().cmp(level === 3 ? 150 : 120) > 0) continue;
    if (level === 1 && total.sign() < 0 && rng.bool(0.6)) continue;
    return finish(
      'una-variable',
      r`${rng.pick(LEAD)} $${exprTex(terms)}$ cuando $${v} = ${x}$.`,
      terms,
      env,
      { seconds: level === 1 ? 40 : level === 2 ? 70 : 110 },
    );
  }
  throw new Error('una-variable: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: varias variables                                               */
/* -------------------------------------------------------------------------- */

function variasVariables(rng: Rng, level: Level): Problem {
  const pairs = [
    ['x', 'y'],
    ['a', 'b'],
    ['m', 'n'],
    ['p', 'q'],
  ];
  const triples = [
    ['x', 'y', 'z'],
    ['a', 'b', 'c'],
  ];
  for (let i = 0; i < 300; i++) {
    const three = level === 3 && rng.bool(0.5);
    const names = three ? rng.pick(triples) : rng.pick(pairs);
    const [u, w, z] = names as [string, string, string?];
    let terms: Term[];
    let lo = 1;
    let hi = 5;
    if (level === 1) {
      terms = [T(rng.int(2, 6), [[u, 1]]), T(rng.intNZ(-6, 6), [[w, 1]])];
      if (rng.bool(0.5)) terms.push(T(rng.intNZ(-9, 9)));
      lo = 1;
      hi = 6;
    } else {
      const pool: Mono[] = three
        ? [[[u, 1], [w, 1]], [[w, 1], [z!, 1]], [[u, 1], [z!, 1]], [[u, 2]], [[w, 2]], [[z!, 2]], [[u, 1]], [[w, 1]], [[z!, 1]]]
        : [[[u, 1]], [[w, 1]], [[u, 1], [w, 1]], [[u, 2]], [[w, 2]]];
      const picked = rng.pickN(pool, three ? 3 : level === 2 ? 3 : 4);
      terms = picked.map((m) => T(rng.intNZ(-5, 5), m));
      if (rng.bool(level === 2 ? 0.4 : 0.5)) terms.push(T(rng.intNZ(-9, 9)));
      lo = 1;
      hi = level === 2 ? 4 : 5;
    }
    const env: Env = {};
    for (const name of names) env[name] = Frac.of(level === 1 ? rng.int(lo, hi) : rng.intNZ(-hi, hi));
    if (level > 1 && Object.values(env).every((e) => e.sign() > 0)) continue;
    const total = totalValue(terms, env);
    if (total.isZero() || total.abs().cmp(120) > 0) continue;
    // Que cada variable aparezca en la expresión.
    if (!names.every((n) => terms.some((t) => t.vars.some(([v]) => v === n)))) continue;
    return finish(
      'varias-variables',
      r`${rng.pick(LEAD)} $${exprTex(terms)}$ cuando ${valuesTex(names, env)}.`,
      terms,
      env,
      { seconds: level === 1 ? 50 : level === 2 ? 80 : 120 },
    );
  }
  throw new Error('varias-variables: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: con fracciones                                                 */
/* -------------------------------------------------------------------------- */

function randFrac(rng: Rng, maxDen: number, positiveOnly: boolean): Frac {
  for (let i = 0; i < 100; i++) {
    const q = rng.int(2, maxDen);
    const p = rng.int(1, q + 2);
    if (gcd(p, q) !== 1 || p === q) continue;
    return Frac.of(positiveOnly || rng.bool(0.4) ? p : -p, q);
  }
  return Frac.of(1, 2);
}

function conFracciones(rng: Rng, level: Level): Problem {
  const note = r` Escribe el resultado como entero o como fracción simplificada.`;
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      const v = rng.pick(['x', 'x', 'n', 't']);
      const q = rng.int(2, 5);
      const p = q === 2 ? 1 : rng.int(1, q - 1);
      if (gcd(p, q) !== 1) continue;
      const a = q * rng.int(1, 5) * rng.sign();
      const terms = polyTerms([a, rng.intNZ(-9, 9)], v);
      const env: Env = { [v]: Frac.of(p, q) };
      const total = totalValue(terms, env);
      if (total.isZero()) continue;
      return finish('con-fracciones', r`${rng.pick(LEAD)} $${exprTex(terms)}$ cuando $${v} = ${fmt.num(env[v]!)}$.${note}`, terms, env, { seconds: 60 });
    }
    if (level === 2) {
      const v = rng.pick(['x', 'x', 'n', 't']);
      const terms = polyTerms([rng.intNZ(-4, 4), rng.intNZ(-6, 6), rng.intNZ(-8, 8)], v);
      const env: Env = { [v]: randFrac(rng, 3, false) };
      const total = totalValue(terms, env);
      if (total.isZero() || total.d > 9 || total.abs().cmp(40) > 0) continue;
      if (total.isInt() && rng.bool(0.7)) continue;
      return finish('con-fracciones', r`${rng.pick(LEAD)} $${exprTex(terms)}$ cuando $${v} = ${fmt.num(env[v]!)}$.${note}`, terms, env, { seconds: 100 });
    }
    // Nivel 3: dos variables fraccionarias.
    const names = rng.pick([
      ['x', 'y'],
      ['a', 'b'],
      ['m', 'n'],
    ]);
    const [u, w] = names as [string, string];
    const pool: Mono[] = [[[u, 1], [w, 1]], [[u, 2]], [[w, 2]], [[u, 1]], [[w, 1]]];
    const picked = rng.pickN(pool, 3);
    const terms = picked.map((m) => T(rng.intNZ(-6, 6), m));
    if (rng.bool(0.5)) terms.push(T(rng.intNZ(-6, 6)));
    const env: Env = { [u]: randFrac(rng, 4, false), [w]: randFrac(rng, 4, false) };
    if (!names.every((n) => terms.some((t) => t.vars.some(([vv]) => vv === n)))) continue;
    const total = totalValue(terms, env);
    if (total.isZero() || total.d > 48 || total.abs().cmp(60) > 0) continue;
    return finish('con-fracciones', r`${rng.pick(LEAD)} $${exprTex(terms)}$ cuando ${valuesTex(names, env)}.${note}`, terms, env, { seconds: 150 });
  }
  throw new Error('con-fracciones: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: fórmulas                                                       */
/* -------------------------------------------------------------------------- */

interface Built {
  lhs: string;
  terms: Term[];
  env: Env;
  intro: string;
  /** Texto de los datos: «cuando ...». */
  given: string;
  unit: string;
}

type FormulaMaker = (rng: Rng) => Built;

const FORMULAS: Record<string, FormulaMaker> = {
  perimetro(rng) {
    const l = rng.int(6, 20);
    const a = rng.int(3, l - 1);
    const terms = [T(2, [['l', 1]]), T(2, [['a', 1]])];
    return {
      lhs: 'P',
      terms,
      env: { l: Frac.of(l), a: Frac.of(a) },
      intro: r`El perímetro $P$ de un rectángulo de largo $l$ y ancho $a$ es $P = ${exprTex(terms)}$.`,
      given: r`un rectángulo mide $l = ${l}$ cm de largo y $a = ${a}$ cm de ancho`,
      unit: 'cm',
    };
  },
  triangulo(rng) {
    const b = 2 * rng.int(2, 9);
    const h = rng.int(3, 15);
    const terms = [T(Frac.of(1, 2), [['b', 1], ['h', 1]])];
    return {
      lhs: 'A',
      terms,
      env: { b: Frac.of(b), h: Frac.of(h) },
      intro: r`El área $A$ de un triángulo de base $b$ y altura $h$ es $A = ${exprTex(terms)}$.`,
      given: r`un triángulo tiene base $b = ${b}$ cm y altura $h = ${h}$ cm`,
      unit: 'cm²',
    };
  },
  temperatura(rng) {
    const c = 5 * rng.intNZ(-6, 8);
    const terms = [T(Frac.of(9, 5), [['C', 1]]), T(32)];
    return {
      lhs: 'F',
      terms,
      env: { C: Frac.of(c) },
      intro: r`Para pasar de grados Celsius ($C$) a grados Fahrenheit ($F$) se usa la fórmula $F = ${exprTex(terms)}$.`,
      given: r`la temperatura es $C = ${c}$ grados Celsius`,
      unit: '°F',
    };
  },
  energia(rng) {
    const m = 2 * rng.int(1, 6);
    const v = rng.int(2, 9);
    const terms = [T(Frac.of(1, 2), [['m', 1], ['v', 2]])];
    return {
      lhs: 'E',
      terms,
      env: { m: Frac.of(m), v: Frac.of(v) },
      intro: r`La energía cinética $E$ de un objeto de masa $m$ (en kg) que se mueve con rapidez $v$ (en m/s) es $E = ${exprTex(terms)}$, en joules.`,
      given: r`un objeto tiene masa $m = ${m}$ kg y rapidez $v = ${v}$ m/s`,
      unit: 'J',
    };
  },
  recorrido(rng) {
    let v = 10;
    let t = 4;
    let a = 2;
    for (let i = 0; i < 100; i++) {
      v = rng.int(4, 25);
      t = rng.int(2, 6);
      a = rng.intNZ(-6, 6);
      if ((a * t * t) % 2 === 0 && v * t + (a * t * t) / 2 > 0) break;
    }
    const terms = [T(1, [['v', 1], ['t', 1]]), T(Frac.of(1, 2), [['a', 1], ['t', 2]])];
    return {
      lhs: 's',
      terms,
      env: { v: Frac.of(v), t: Frac.of(t), a: Frac.of(a) },
      intro: r`La distancia $s$ (en metros) que recorre un objeto con rapidez inicial $v$ (en m/s) y aceleración constante $a$ (en m/s²) durante $t$ segundos es $s = ${exprTex(terms)}$.`,
      given: r`$v = ${v}$, $a = ${a}$ y $t = ${t}$`,
      unit: 'm',
    };
  },
  altura(rng) {
    let h0 = 20;
    let v = 20;
    let t = 2;
    for (let i = 0; i < 100; i++) {
      h0 = 5 * rng.int(2, 16);
      v = 5 * rng.int(2, 8);
      t = rng.int(2, 4);
      if (h0 + v * t - 5 * t * t > 0) break;
    }
    const terms = [T(h0), T(v, [['t', 1]]), T(-5, [['t', 2]])];
    return {
      lhs: 'h',
      terms,
      env: { t: Frac.of(t) },
      intro: r`Un objeto lanzado hacia arriba está a una altura $h$ (en metros) dada por $h = ${exprTex(terms)}$, donde $t$ es el tiempo en segundos.`,
      given: r`han pasado $t = ${t}$ segundos`,
      unit: 'm',
    };
  },
};

const FORMULA_BY_LEVEL: Record<Level, string[]> = {
  1: ['perimetro', 'triangulo'],
  2: ['triangulo', 'temperatura', 'energia', 'altura'],
  3: ['temperatura', 'energia', 'recorrido', 'altura'],
};

function formula(rng: Rng, level: Level): Problem {
  const key = rng.pick(FORMULA_BY_LEVEL[level]);
  const b = FORMULAS[key]!(rng);
  return finish(
    'formula',
    r`${b.intro} Calcula $${b.lhs}$ cuando ${b.given}.`,
    b.terms,
    b.env,
    {
      lhs: b.lhs,
      unit: b.unit,
      seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    },
  );
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/evaluar-expresiones',

  lesson: {
    intro: r`Evaluar una expresión algebraica es **sustituir** cada variable por un número y calcular con el orden de las operaciones. Así una fórmula como $\frac{9}{5}C + 32$ se convierte en un resultado concreto para cada temperatura. El truco para no fallar con los signos es escribir siempre el valor sustituido **entre paréntesis**.`,

    visual: {
      text: r`La tabla muestra la expresión $3x^{2} - 2x + 5$ evaluada en $x = -2$. Fíjate en tres cosas: el valor sustituido, \azul{$(-2)$}, siempre va entre paréntesis; los resultados de cada operación van en \verde{verde}; y el orden es siempre el mismo: sustituir, potencias, multiplicaciones y, al final, sumas y restas.

La gráfica da otra mirada: evaluar $x^{2} - 2x - 3$ en $x = -2$ es leer la \verde{altura} de la curva sobre $x = -2$. Sustituyendo, $\azul{(-2)}^{2} - 2\azul{(-2)} - 3 = 4 + 4 - 3 = \verde{5}$, y ese es el punto rojo.`,
      figures: [
        {
          figure: table({
            headers: ['Paso', 'Lo que escribes'],
            rows: [
              ['Expresión', r`$3x^{2} - 2x + 5$`],
              ['Sustituir $x = -2$', r`$3\azul{(-2)}^{2} - 2\azul{(-2)} + 5$`],
              ['Potencias', r`$3 \cdot \verde{4} - 2(-2) + 5$`],
              ['Multiplicar', r`$\verde{12} + \verde{4} + 5$`],
              ['Sumar', r`$\verde{21}$`],
            ],
            alt: 'Tabla con los pasos para evaluar tres equis al cuadrado menos dos equis más cinco cuando equis vale menos dos: sustituir, calcular la potencia, multiplicar y sumar; el resultado es veintiuno.',
          }),
          caption: r`Cada renglón es un paso: el valor sustituido (\azul{azul}) va entre paréntesis y cada resultado parcial (\verde{verde}) reemplaza al anterior.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-6, 14],
            fns: [{ expr: 'x^2 - 2x - 3', color: 'azul' }],
            segments: [{ from: [-2, 0], to: [-2, 5], color: 'verde', dashed: true }],
            points: [{ x: -2, y: 5, color: 'rojo', label: r`(-2, 5)` }],
            alt: 'Parábola azul que abre hacia arriba. Sobre la posición menos 2 del eje horizontal, una línea verde punteada sube hasta el punto rojo de altura 5.',
          }),
          caption: r`Evaluar $x^{2} - 2x - 3$ en $x = -2$ da $5$: la altura de la curva sobre $x = -2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Evaluar una expresión es como seguir una receta con ingredientes que te dan. La receta es la expresión, y los ingredientes son los valores de las letras. ' +
        'El primer paso es cambiar cada letra por su número, y te recomiendo escribir cada número entre paréntesis. Así no se pierde ningún signo. ' +
        'Después sigues el orden de siempre: primero las potencias, luego las multiplicaciones y divisiones, y al final las sumas y restas. ' +
        'Presta atención a los negativos. Menos dos, entre paréntesis y elevado al cuadrado, da cuatro positivo. En cambio, menos dos al cuadrado sin paréntesis, que significa el opuesto de dos al cuadrado, da menos cuatro. ' +
        'Si el valor es una fracción, también va entre paréntesis, y al elevarla se elevan el numerador y el denominador. ' +
        'Por último, cuando una letra está pegada a un número, como tres equis, significa multiplicar, no escribir los dos números juntos.',
      mnemonic: 'Sustituyo entre paréntesis, resuelvo en orden y reviso los signos.',
      selfTalk: 'Explica con tus palabras por qué menos tres al cuadrado, con paréntesis, da nueve, pero menos tres al cuadrado sin paréntesis da menos nueve.',
    },

    reading: {
      text: r`**Definición.** Una expresión algebraica combina números y variables mediante operaciones. **Evaluarla** en unos valores dados significa reemplazar cada variable por su valor y calcular el número que resulta.

**Procedimiento.**

1. Sustituye cada variable por su valor, escrito entre paréntesis (sobre todo si es negativo o fracción).
2. Calcula las potencias.
3. Efectúa las multiplicaciones y divisiones, de izquierda a derecha.
4. Efectúa las sumas y restas, de izquierda a derecha.
5. Simplifica el resultado; si es una fracción, escríbela reducida.

**Notas.**

- La notación $3x$ significa $3 \cdot x$: con $x = 5$ vale $3 \cdot 5 = 15$, no $35$.
- Hay que distinguir $(-a)^{2} = a^{2}$ de $-a^{2} = -(a^{2})$: la potencia solo afecta a lo que está pegado al exponente.
- Con fracciones, $\left(\frac{a}{b}\right)^{n} = \frac{a^{n}}{b^{n}}$ para $b \neq 0$.
- Restar un valor negativo equivale a sumar su opuesto: $a - (-b) = a + b$.
- Si una variable aparece varias veces, se sustituye el mismo valor en todas.`,
      terms: [
        { term: 'Expresión algebraica', def: r`Combinación de números, variables y operaciones, como $3x^{2} - 2x + 5$.` },
        { term: 'Evaluar', def: r`Sustituir las variables por valores dados y calcular el resultado numérico.` },
        { term: 'Sustitución', def: r`Reemplazo de una variable por un número (o expresión) en toda la expresión.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para elegir el valor que vas a sustituir en $a^{2} - 2a - 3$. Antes de cada movimiento, **calcula a mano** el resultado escribiendo el valor entre paréntesis, y luego compáralo con la lectura. Haz esto: 1) evalúa con $a = -2$, $a = 0$ y $a = 4$; 2) busca dos valores de $a$ para los que la expresión valga exactamente $0$; 3) prueba con valores negativos y fraccionarios como $a = -1.5$: ¿cuánto valen por separado $a^{2}$ y $-2a$?; 4) encuentra el valor de $a$ donde la expresión es la más pequeña. Anota qué paso te hace fallar más seguido.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 5, step: 0.5, value: -2 }],
        graph: graph({
          x: [-4, 6],
          y: [-6, 14],
          fns: [{ expr: 'x^2 - 2x - 3', color: 'azul' }],
          segments: [{ from: ['a', 0], to: ['a', 'a^2 - 2a - 3'], color: 'verde', dashed: true }],
          points: [{ x: 'a', y: 'a^2 - 2a - 3', color: 'rojo' }],
          alt: 'Parábola azul con un punto rojo que se mueve sobre ella al cambiar el valor de a; una línea verde punteada une el punto con el eje horizontal y muestra el valor de la expresión.',
        }),
        readouts: [
          { label: r`$a^{2}$`, expr: 'a^2', decimals: 2 },
          { label: r`$-2a$`, expr: '-2a', decimals: 2 },
          { label: r`Valor de $a^{2} - 2a - 3$`, expr: 'a^2 - 2a - 3', decimals: 2 },
        ],
        prompt: r`El punto \rojo{rojo} está a la altura que da la expresión para el valor $a$ elegido. Predice el resultado antes de mover el deslizador.`,
      },
    },

    formulas: [
      r`(-a)^{2} = a^{2} \qquad -a^{2} = -(a^{2})`,
      r`\left(\frac{a}{b}\right)^{n} = \frac{a^{n}}{b^{n}}, \quad b \neq 0`,
      r`a - (-b) = a + b`,
    ],

    mistakes: [
      {
        wrong: r`$3x^{2}$ con $x = -2$: $3 \cdot -2^{2} = -12$`,
        right: r`$3(-2)^{2} = 3 \cdot 4 = 12$`,
        why: r`Sin paréntesis, el exponente solo afecta al $2$ y se pierde el signo. Cuando sustituyas un negativo, escríbelo siempre entre paréntesis.`,
      },
      {
        wrong: r`$2x$ con $x = 5$: $25$`,
        right: r`$2 \cdot 5 = 10$`,
        why: r`Al sustituir en un producto, los números no se pegan: $2x$ significa $2$ por $x$, así que hay que multiplicar.`,
      },
      {
        wrong: r`$5 - x$ con $x = -3$: $5 - 3 = 2$`,
        right: r`$5 - (-3) = 5 + 3 = 8$`,
        why: r`Se perdió el signo del valor sustituido. Restar un número negativo equivale a sumar su opuesto.`,
      },
    ],

    realWorld: r`Cada fórmula —convertir temperaturas, calcular áreas, la altura de un objeto lanzado— es una expresión que evalúas con tus datos. Más adelante evaluarás funciones todo el tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'varias-variables':
        return variasVariables(rng, level);
      case 'con-fracciones':
        return conFracciones(rng, level);
      case 'formula':
        return formula(rng, level);
      default:
        return unaVariable(rng, level);
    }
  },
});
