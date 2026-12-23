/**
 * Exponentes racionales: convertir entre radicales y exponentes fraccionarios, evaluar potencias
 * como 8^(2/3) y simplificar con las leyes de los exponentes.
 */
import { defineTopic, r, ans, step, graph, table, Frac, gcd, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { monoL } from './_exponentes-b';

const VARIANTS = ['radical-a-exponente', 'exponente-a-radical', 'evaluar', 'leyes'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades de formato                                                      */
/* -------------------------------------------------------------------------- */

/** LaTeX de la raíz de índice n (sin índice si n = 2) de un radicando LaTeX. */
function rootL(n: number, radicand: string): string {
  return n === 2 ? r`\sqrt{${radicand}}` : r`\sqrt[${n}]{${radicand}}`;
}

/** `base^{exponente}` omitiendo el exponente 1. */
function powL(base: string, e: Frac): string {
  return e.equals(1) ? base : `${base}^{${e.toLatex()}}`;
}

/** `base^(exponente)` en sintaxis del motor. */
function powE(base: string, e: Frac): string {
  if (e.equals(1)) return base;
  return e.isInt() ? `${base}^(${e.toExpr()})` : `${base}^(${e.toExpr()})`;
}

/** Base de una potencia en LaTeX (con paréntesis si es negativa o fracción). */
function baseL(b: Frac): string {
  return b.d === 1 && b.n > 0 ? `${b.n}` : `\\left(${b.toLatex()}\\right)`;
}

/** Base de una potencia en sintaxis del motor. */
function baseE(b: Frac): string {
  return b.d === 1 && b.n > 0 ? `${b.n}` : `(${b.toExpr()})`;
}

/** Fracción con signo al frente: `-\frac{1}{2}`; entera si el denominador es 1. */
function sf(n: number, d: number): string {
  if (d === 1) return `${n}`;
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}

/** Segundo operando: entre paréntesis si es negativo. */
function sfp(n: number, d: number): string {
  return n < 0 ? `(${sf(n, d)})` : sf(n, d);
}

/** Operación entre dos fracciones mostrando el denominador común. */
function fracOpL(a: Frac, b: Frac, op: '+' | '-'): string {
  const res = op === '+' ? a.add(b) : a.sub(b);
  const L = lcm(a.d, b.d);
  const an = a.n * (L / a.d);
  const bn = b.n * (L / b.d);
  const sym = op === '+' ? '+' : '-';
  const parts: string[] = [`${sf(a.n, a.d)} ${sym} ${sfp(b.n, b.d)}`];
  if (a.d !== b.d) parts.push(`${sf(an, L)} ${sym} ${sfp(bn, L)}`);
  const rawN = op === '+' ? an + bn : an - bn;
  parts.push(sf(rawN, L));
  parts.push(res.toLatex());
  return parts.filter((p, i) => i === 0 || p !== parts[i - 1]).join(' = ');
}

/** Producto de dos fracciones. */
function fracMulL(a: Frac, b: Frac): string {
  const res = a.mul(b);
  const parts = [`${sf(a.n, a.d)}\\cdot ${sfp(b.n, b.d)}`, sf(a.n * b.n, a.d * b.d), res.toLatex()];
  return parts.filter((p, i) => i === 0 || p !== parts[i - 1]).join(' = ');
}

/** ¿m/n es irreducible con n ≥ 2? */
const coprime = (m: number, n: number): boolean => gcd(Math.abs(m), n) === 1;

/* -------------------------------------------------------------------------- */
/*  Variante 1: de radical a exponente racional                                */
/* -------------------------------------------------------------------------- */

function radicalAExponente(rng: Rng, level: Level): Problem {
  type Kind = 'raiz' | 'potencia-de-raiz' | 'reciproco' | 'producto';
  const kind: Kind =
    level === 1 ? 'raiz' : level === 2 ? rng.pick<Kind>(['raiz', 'potencia-de-raiz']) : rng.pick<Kind>(['reciproco', 'producto', 'potencia-de-raiz']);
  let n = 3, m = 1;
  for (let i = 0; i < 100; i++) {
    n = level === 1 ? rng.pick([2, 3, 3, 4, 5]) : rng.pick([2, 3, 4, 5, 6, 7]);
    m = level === 1 ? (rng.bool(0.5) ? 1 : rng.int(2, 3)) : rng.int(kind === 'producto' ? 1 : 2, 8);
    if (!coprime(m, n)) continue;
    if (kind === 'potencia-de-raiz' && m < 2) continue;
    if (kind === 'producto' && m >= n) continue;
    break;
  }
  const xm = m === 1 ? 'x' : `x^{${m}}`;
  let shown = '';
  let expr = '';
  let p = Frac.of(m, n);
  const radical = rootL(n, xm);
  if (kind === 'raiz') {
    shown = radical;
    expr = `root(${n}, ${m === 1 ? 'x' : `x^${m}`})`;
  } else if (kind === 'potencia-de-raiz') {
    shown = r`\left(${rootL(n, 'x')}\right)^{${m}}`;
    expr = `root(${n}, x)^${m}`;
  } else if (kind === 'reciproco') {
    shown = r`\frac{1}{${radical}}`;
    expr = `1/root(${n}, ${m === 1 ? 'x' : `x^${m}`})`;
    p = Frac.of(-m, n);
  } else {
    shown = r`x\,${radical}`;
    expr = `x*root(${n}, ${m === 1 ? 'x' : `x^${m}`})`;
    p = Frac.of(n + m, n);
  }

  const solution: SolutionStep[] = [];
  if (kind === 'producto') {
    solution.push(
      step(
        r`Escribe el radical como potencia: la raíz de índice $n$ de $x^{m}$ es $x^{m/n}$, donde el **índice** es el denominador y la **potencia** del radicando es el numerador.`,
        r`${radical} = ${powL('x', Frac.of(m, n))}`,
        { prompt: r`¿Cuál es el índice de la raíz?`, answer: ans.num(n) },
      ),
      step(
        r`Ahora el producto tiene la misma base en los dos factores (el primer factor es $x$, con exponente uno): se suman los exponentes.`,
        r`x\cdot ${powL('x', Frac.of(m, n))} = x^{1 + \frac{${m}}{${n}}} = x^{\frac{${n}}{${n}} + \frac{${m}}{${n}}} = x^{\frac{${n + m}}{${n}}}`,
      ),
    );
  } else if (kind === 'reciproco') {
    solution.push(
      step(
        r`Escribe el radical del denominador como potencia: la raíz de índice $n$ de $x^{m}$ es $x^{m/n}$.`,
        r`\frac{1}{${radical}} = \frac{1}{${powL('x', Frac.of(m, n))}}`,
        { prompt: r`¿Cuál es el índice de la raíz?`, answer: ans.num(n) },
      ),
      step(
        r`Una potencia en el denominador pasa al numerador con el exponente de signo contrario: $\dfrac{1}{x^{a}} = x^{-a}$.`,
        r`\frac{1}{${powL('x', Frac.of(m, n))}} = ${powL('x', p)}`,
      ),
    );
  } else {
    solution.push(
      step(
        r`El **índice** de la raíz es el denominador del exponente y la **potencia** de $x$ es el numerador. Aquí el índice es $${n}$ y la potencia es $${m}$.`,
        undefined,
        { prompt: r`¿Cuál es el índice de la raíz?`, answer: ans.num(n) },
      ),
      step(
        r`Aplica $\sqrt[n]{x^{m}} = \left(\sqrt[n]{x}\right)^{m} = x^{m/n}$.`,
        r`${shown} = ${powL('x', p)}`,
      ),
    );
  }
  solution.push(step(r`El exponente es $p = ${p.toLatex()}$.`));

  return {
    variant: 'radical-a-exponente',
    statement: r`Suponiendo $x > 0$, escribe $${shown}$ como una potencia de $x$: $${shown} = x^{p}$. ¿Cuánto vale el exponente $p$? Respóndelo como entero o fracción simplificada.`,
    answer: ans.frac(p),
    oracle: { kind: 'value', expr: `ln(${expr})/ln(x)`, at: { x: 3 } },
    seconds: level === 1 ? 40 : 70,
    hints: [
      r`Recuerda que $\sqrt[n]{x^{m}} = x^{m/n}$: el índice de la raíz va en el denominador del exponente.`,
      kind === 'reciproco'
        ? r`Un cociente $\dfrac{1}{x^{a}}$ equivale a $x^{-a}$.`
        : kind === 'producto'
          ? r`Recuerda que el factor $x$ tiene exponente uno, y suma los exponentes de la misma base.`
          : r`La potencia a la que está elevada $x$ (dentro o fuera de la raíz) es el numerador del exponente.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de exponente racional a radical                                */
/* -------------------------------------------------------------------------- */

function exponenteARadical(rng: Rng, level: Level): Problem {
  let n = 3, m = 1;
  for (let i = 0; i < 100; i++) {
    n = level === 1 ? rng.pick([2, 3, 4, 5]) : rng.pick([2, 3, 4, 5, 6, 7]);
    m = level === 1 ? 1 : rng.int(2, 8);
    if (level === 1 && rng.bool(0.4)) m = rng.int(2, 3);
    if (coprime(m, n)) break;
  }
  const neg = level === 3 && rng.bool(0.6);
  const p = Frac.of(neg ? -m : m, n);
  const blank = r`\square`;
  const target = neg ? r`\dfrac{1}{\sqrt[${blank}]{x^{${blank}}}}` : r`\sqrt[${blank}]{x^{${blank}}}`;

  const solution: SolutionStep[] = [
    step(
      r`El **denominador** del exponente es el índice de la raíz y el **numerador** es la potencia de $x$ dentro del radical.${neg ? ' El signo negativo manda la potencia al denominador de una fracción.' : ''}`,
      r`x^{${neg ? '-' : ''}\frac{\azul{${m}}}{\rojo{${n}}}}${neg ? r` = \frac{1}{x^{\frac{${m}}{${n}}}}` : ''}`,
      { prompt: r`¿Cuál es el denominador del exponente, que será el índice de la raíz?`, answer: ans.num(n) },
    ),
    step(
      r`Escribe el radical con índice $${n}$ y el numerador $${m}$ como exponente del radicando.`,
      neg ? r`\frac{1}{${rootL(n, m === 1 ? 'x' : `x^{${m}}`)}}` : rootL(n, m === 1 ? 'x' : `x^{${m}}`),
    ),
    step(r`Índice: $${n}$. Exponente dentro de la raíz: $${m}$.`),
  ];

  return {
    variant: 'exponente-a-radical',
    statement: r`Suponiendo $x > 0$, escribe $${powL('x', p)}$ como un radical, en la forma $${target}$. Indica el índice de la raíz y el exponente dentro de la raíz (en el segundo caso, sin el signo).`,
    answer: ans.multi([
      [r`Índice de la raíz`, ans.num(n)],
      [r`Exponente dentro de la raíz`, ans.num(m)],
    ]),
    seconds: 50,
    hints: [
      r`En $x^{m/n}$, el denominador $n$ es el índice de la raíz.`,
      neg ? r`Un exponente negativo significa «uno entre la potencia positiva».` : r`El numerador $m$ es el exponente de $x$ dentro del radical.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar potencias con exponente racional                       */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  type Kind = 'entera' | 'fraccion' | 'negativa';
  const kind: Kind = level < 3 ? 'entera' : rng.pick<Kind>(['fraccion', 'fraccion', 'negativa', 'entera']);
  let n = 3, mAbs = 2, neg = false, root = Frac.of(2);
  for (let i = 0; i < 300; i++) {
    n = level === 1 ? rng.pick([2, 3]) : kind === 'negativa' ? rng.pick([3, 5]) : rng.pick([2, 3, 3, 4, 5]);
    mAbs = rng.int(1, level === 1 ? 3 : 4);
    if (level === 1 && n === 3 && mAbs === 3) continue;
    if (!coprime(mAbs, n)) continue;
    neg = level >= 2 && rng.bool(0.5);
    if (kind === 'fraccion') {
      const q = rng.int(2, 4);
      const pnum = rng.pick([1, 2, 3, 4, 5].filter((x) => x !== q && gcd(x, q) === 1));
      root = Frac.of(pnum, q);
    } else {
      const maxB = n === 2 ? (level === 1 ? 10 : 12) : n === 3 ? (level === 1 ? 4 : 5) : n === 4 ? 3 : 3;
      let b = rng.int(2, maxB);
      if (kind === 'negativa') b = -b;
      root = Frac.of(b);
    }
    const value = root.n === 0 ? Frac.of(0) : neg ? root.inv().pow(mAbs) : root.pow(mAbs);
    if (Math.abs(value.n) > 2000 || value.d > 2000) continue;
    if (kind === 'negativa' && mAbs === 1 && !neg && rng.bool(0.5)) continue;
    break;
  }
  const B = root.pow(n);
  const m = neg ? -mAbs : mAbs;
  const E = Frac.of(m, n);
  const value = neg ? root.inv().pow(mAbs) : root.pow(mAbs);
  const shown = `${baseL(B)}^{${E.toLatex()}}`;
  const exprStr = `${baseE(B)}^(${E.toExpr()})`;

  // Pasos: la base efectiva B' y su raíz r' (invertidas si el exponente es negativo)
  const Bp = neg ? B.inv() : B;
  const rp = neg ? root.inv() : root;
  const EpL = Frac.of(mAbs, n).toLatex();
  const rootStep = (): string => {
    if (Bp.d === 1) return r`\sqrt[${n}]{${Bp.n}} = ${rp.toLatex()}`;
    const bn = Bp.n;
    const bd = Bp.d;
    const sign = bn < 0 ? '-' : '';
    const rn = rp.n;
    const rd = rp.d;
    return r`\sqrt[${n}]{${Bp.toLatex()}} = \frac{\sqrt[${n}]{${sign}${Math.abs(bn)}}}{\sqrt[${n}]{${bd}}} = ${rp.toLatex()}`;
  };

  const solution: SolutionStep[] = [];
  if (neg) {
    solution.push(
      step(
        r`El exponente es negativo: invierte la base y cambia el signo del exponente, porque $a^{-p} = \left(\dfrac{1}{a}\right)^{p}$.`,
        r`${shown} = ${baseL(Bp)}^{${EpL}}`,
      ),
    );
  }
  solution.push(
    step(
      r`${mAbs === 1 ? r`El exponente $\frac{1}{${n}}$ es simplemente una raíz de índice $${n}$.` : r`Escribe la potencia con un radical: el denominador $${n}$ es el índice y el numerador $${mAbs}$ es la potencia.`}${n % 2 === 0 || B.n > 0 ? '' : ' Como el índice es impar, la raíz de un número negativo existe y es negativa.'}`,
      r`${baseL(Bp)}^{${EpL}} = ${mAbs === 1 ? rootL(n, Bp.d === 1 ? `${Bp.n}` : Bp.toLatex()) : r`\left(${rootL(n, Bp.d === 1 ? `${Bp.n}` : Bp.toLatex())}\right)^{${mAbs}}`}`,
    ),
    step(
      r`Calcula la raíz exacta (conviene hacerlo antes de elevar, para trabajar con números pequeños).`,
      rootStep(),
      { prompt: r`¿Cuánto vale $${rootL(n, Bp.d === 1 ? `${Bp.n}` : Bp.toLatex())}$?`, answer: ans.frac(rp) },
    ),
  );
  if (mAbs > 1) {
    solution.push(step(r`Eleva el resultado a la potencia $${mAbs}$.`, r`\left(${rp.toLatex()}\right)^{${mAbs}} = ${value.toLatex()}`));
  } else {
    solution.push(step(r`La potencia es $1$, así que el valor es la raíz que ya calculaste.`, r`${shown} = ${value.toLatex()}`));
  }

  return {
    variant: 'evaluar',
    statement: r`Evalúa $${shown}$. Escribe la respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: exprStr },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: [
      r`Usa $a^{m/n} = \left(\sqrt[n]{a}\right)^{m}$: primero la raíz, después la potencia.`,
      neg
        ? r`Un exponente negativo se convierte en positivo invirtiendo la base.`
        : r`Calcula primero la raíz (el denominador del exponente es el índice); los números quedan más pequeños.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: simplificar con las leyes de los exponentes                    */
/* -------------------------------------------------------------------------- */

function leyes(rng: Rng, level: Level): Problem {
  type Kind = 'producto' | 'cociente' | 'potencia' | 'monomio' | 'dos-variables' | 'monomio-dos';
  const kinds: Kind[] =
    level === 1 ? ['producto', 'cociente'] : level === 2 ? ['producto', 'cociente', 'potencia', 'monomio'] : ['dos-variables', 'monomio-dos', 'potencia', 'monomio'];
  const kind = rng.pick(kinds);
  const fr = (n: number, d: number): Frac => Frac.of(n, d);

  /* ---------- una variable: producto, cociente, potencia ---------- */
  if (kind === 'producto' || kind === 'cociente' || kind === 'potencia') {
    let a = fr(1, 2), b = fr(1, 3), res = fr(5, 6);
    for (let i = 0; i < 200; i++) {
      if (level === 1) {
        const d = rng.pick([2, 3, 4]);
        const i1 = rng.int(1, 5);
        const i2 = rng.int(1, 5);
        a = fr(i1, d);
        b = fr(i2, d);
      } else {
        a = fr(rng.int(1, 5), rng.pick([2, 3, 4, 6]));
        b = fr(rng.int(1, 5), rng.pick([2, 3, 4, 6]));
      }
      if (kind === 'cociente' && a.cmp(b) <= 0 && level < 3) continue;
      if (kind === 'cociente' && a.equals(b)) continue;
      if (a.d === 1 || b.d === 1 || (kind !== 'potencia' && level > 1 && a.d === b.d)) continue;
      res = kind === 'producto' ? a.add(b) : kind === 'cociente' ? a.sub(b) : a.mul(b);
      if (res.isZero() || res.equals(1)) continue;
      break;
    }
    const shown =
      kind === 'producto'
        ? r`x^{${a.toLatex()}}\cdot x^{${b.toLatex()}}`
        : kind === 'cociente'
          ? r`\frac{x^{${a.toLatex()}}}{x^{${b.toLatex()}}}`
          : r`\left(x^{${a.toLatex()}}\right)^{${b.toLatex()}}`;
    const expr =
      kind === 'producto'
        ? `x^(${a.toExpr()})*x^(${b.toExpr()})`
        : kind === 'cociente'
          ? `x^(${a.toExpr()})/x^(${b.toExpr()})`
          : `(x^(${a.toExpr()}))^(${b.toExpr()})`;
    const law =
      kind === 'producto'
        ? r`Misma base: **se suman** los exponentes, $x^{a}\cdot x^{b} = x^{a+b}$.`
        : kind === 'cociente'
          ? r`Misma base: **se restan** los exponentes, $\dfrac{x^{a}}{x^{b}} = x^{a-b}$.`
          : r`Potencia de una potencia: **se multiplican** los exponentes, $\left(x^{a}\right)^{b} = x^{ab}$.`;
    const opMath =
      kind === 'producto' ? fracOpL(a, b, '+') : kind === 'cociente' ? fracOpL(a, b, '-') : fracMulL(a, b);
    return {
      variant: 'leyes',
      statement: r`Simplifica $${shown}$ suponiendo $x > 0$. El resultado es $x^{p}$: ¿cuánto vale $p$? Respóndelo como entero o fracción simplificada.`,
      answer: ans.frac(res),
      oracle: { kind: 'value', expr: `ln(${expr})/ln(x)`, at: { x: 3 } },
      seconds: level === 1 ? 50 : 80,
      hints: [law, kind === 'potencia' ? r`Multiplica las dos fracciones: numerador por numerador y denominador por denominador.` : r`Para sumar o restar fracciones, busca primero un denominador común.`],
      solution: [
        step(law, r`${shown} = x^{${a.toLatex()} ${kind === 'producto' ? '+' : kind === 'cociente' ? '-' : r`\cdot`} ${b.n < 0 ? `(${b.toLatex()})` : b.toLatex()}}`),
        step(kind === 'potencia' ? r`Multiplica las fracciones (numerador por numerador, denominador por denominador) y simplifica.` : r`Suma o resta las fracciones con un denominador común y simplifica.`, opMath, {
          prompt: r`¿Cuánto vale el exponente resultante?`,
          answer: ans.frac(res),
        }),
        step(r`El resultado es $x^{${res.toLatex()}}$, es decir, $p = ${res.toLatex()}$.`),
      ],
    };
  }

  /* ---------- monomios con coeficiente: (c·x^e·y^f)^(m/n) ---------- */
  if (kind === 'monomio' || kind === 'monomio-dos') {
    const two = kind === 'monomio-dos';
    let n = 3, m = 1, t = 2, u = 2, w = 1;
    for (let i = 0; i < 200; i++) {
      n = rng.pick([2, 3, 4]);
      m = level === 2 ? rng.pick([1, 1, 2, 3]) : rng.int(1, 3);
      if (!coprime(m, n)) continue;
      t = n === 2 ? rng.int(2, 5) : n === 3 ? rng.int(2, 3) : 2;
      u = rng.int(1, 4);
      w = rng.pick([1, 2, 3, -1, -2]);
      break;
    }
    const negExp = level === 3 && rng.bool(0.4);
    const rr = Frac.of(negExp ? -m : m, n);
    const c = t ** n;
    const e = n * u;
    const f = n * w;
    const coefRes = negExp ? Frac.of(1, t ** m) : Frac.of(t ** m);
    const xRes = Frac.of(u * (negExp ? -m : m));
    const yRes = Frac.of(w * (negExp ? -m : m));
    const vars: [string, number][] = two ? [['x', e], ['y', f]] : [['x', e]];
    const inside = monoL(c, vars);
    const insideE = (xv: number, yv: number): string => `(${c}*${xv}^${e}${two ? `*${yv}^(${f})` : ''})`;
    const shown = r`\left(${inside}\right)^{${rr.toLatex()}}`;
    const rrE = `(${rr.toExpr()})`;
    const parts: [string, import('@/core/types').SimpleAnswer][] = [
      [r`Coeficiente`, ans.frac(coefRes)],
      [r`Exponente de $x$`, ans.frac(xRes)],
    ];
    if (two) parts.push([r`Exponente de $y$`, ans.frac(yRes)]);
    const oracles: import('@/core/types').Oracle[] = [
      { kind: 'value', expr: `${insideE(1, 1)}^${rrE}`, part: 0 },
      { kind: 'value', expr: `ln((${insideE(3, 1)}^${rrE})/(${insideE(1, 1)}^${rrE}))/ln(3)`, part: 1 },
    ];
    if (two) oracles.push({ kind: 'value', expr: `ln((${insideE(1, 3)}^${rrE})/(${insideE(1, 1)}^${rrE}))/ln(3)`, part: 2 });
    const answerTex = `${coefRes.d === 1 ? (coefRes.n === 1 ? '' : coefRes.n) : coefRes.toLatex()}${powL('x', xRes)}${two ? powL('y', yRes) : ''}`;

    return {
      variant: 'leyes',
      statement: r`Simplifica $${shown}$ suponiendo que las variables son positivas. Escribe el resultado como $c\,x^{p}${two ? r`\,y^{q}` : ''}$ e indica ${two ? 'el coeficiente $c$ y los exponentes $p$ y $q$' : 'el coeficiente $c$ y el exponente $p$'} (enteros o fracciones simplificadas).`,
      answer: ans.multi(parts),
      oracle: oracles,
      seconds: two ? 160 : 110,
      hints: [
        r`El exponente de fuera se reparte entre todos los factores: $(ab)^{r} = a^{r}b^{r}$, y $\left(x^{a}\right)^{r} = x^{ar}$.`,
        r`Para el número, escribe $${c}$ como una potencia (por ejemplo, $${c} = ${t}^{${n}}$) y multiplica los exponentes.`,
      ],
      solution: [
        step(
          r`Reparte el exponente $${rr.toLatex()}$ a cada factor del paréntesis.`,
          r`${shown} = ${c}^{${rr.toLatex()}}\cdot \left(x^{${e}}\right)^{${rr.toLatex()}}${two ? r`\cdot \left(y^{${f}}\right)^{${rr.toLatex()}}` : ''}`,
        ),
        step(
          r`Para el número, escribe $${c} = ${t}^{${n}}$ y multiplica los exponentes: $\left(${t}^{${n}}\right)^{${rr.toLatex()}} = ${t}^{${n}\cdot ${rr.n < 0 ? `(${rr.toLatex()})` : rr.toLatex()}}$.`,
          r`${c}^{${rr.toLatex()}} = ${negExp ? r`${t}^{-${m}} = ` : m === 1 ? '' : r`${t}^{${m}} = `}${coefRes.toLatex()}`,
          { prompt: r`¿Cuánto vale $${c}^{${rr.toLatex()}}$?`, answer: ans.frac(coefRes) },
        ),
        step(
          r`Para cada variable, multiplica el exponente por $${rr.toLatex()}$.`,
          r`x^{${e}\cdot ${rr.n < 0 ? `(${rr.toLatex()})` : rr.toLatex()}} = ${powL('x', xRes)}${two ? r`, \qquad y^{${f}\cdot ${rr.n < 0 ? `(${rr.toLatex()})` : rr.toLatex()}} = ${powL('y', yRes)}` : ''}`,
        ),
        step(r`Junta todo: $c = ${coefRes.toLatex()}$, $p = ${xRes.toLatex()}$${two ? r` y $q = ${yRes.toLatex()}$` : ''}.`, answerTex),
      ],
    };
  }

  /* ---------- dos variables: producto o cociente ---------- */
  let a1 = fr(1, 2), b1 = fr(1, 3), a2 = fr(1, 2), b2 = fr(1, 3);
  const quotient = rng.bool();
  let rx = fr(1, 1), ry = fr(1, 1);
  for (let i = 0; i < 300; i++) {
    const g = (): Frac => fr(rng.intNZ(-5, 5), rng.pick([2, 3, 4, 6]));
    a1 = g();
    b1 = g();
    a2 = g();
    b2 = g();
    rx = quotient ? a1.sub(a2) : a1.add(a2);
    ry = quotient ? b1.sub(b2) : b1.add(b2);
    if (rx.isZero() || ry.isZero()) continue;
    if (a1.d === 1 || a2.d === 1 || b1.d === 1 || b2.d === 1) continue;
    break;
  }
  const num = r`x^{${a1.toLatex()}}y^{${b1.toLatex()}}`;
  const den = r`x^{${a2.toLatex()}}y^{${b2.toLatex()}}`;
  const shown = quotient ? r`\frac{${num}}{${den}}` : r`\left(${num}\right)\left(${den}\right)`;
  const E = (xv: number, yv: number): string =>
    `(x^(${a1.toExpr()})*y^(${b1.toExpr()}))${quotient ? '/' : '*'}(x^(${a2.toExpr()})*y^(${b2.toExpr()}))`
      .replace(/\bx\b/g, `${xv}`)
      .replace(/\by\b/g, `${yv}`);
  const opx = quotient ? fracOpL(a1, a2, '-') : fracOpL(a1, a2, '+');
  const opy = quotient ? fracOpL(b1, b2, '-') : fracOpL(b1, b2, '+');
  return {
    variant: 'leyes',
    statement: r`Simplifica $${shown}$ suponiendo que $x$ e $y$ son positivos. El resultado es $x^{p}y^{q}$: indica $p$ y $q$ (enteros o fracciones simplificadas, pueden ser negativos).`,
    answer: ans.multi([
      [r`Exponente de $x$`, ans.frac(rx)],
      [r`Exponente de $y$`, ans.frac(ry)],
    ]),
    oracle: [
      { kind: 'value', expr: `ln((${E(3, 1)})/(${E(1, 1)}))/ln(3)`, part: 0 },
      { kind: 'value', expr: `ln((${E(1, 3)})/(${E(1, 1)}))/ln(3)`, part: 1 },
    ],
    seconds: 130,
    hints: [
      quotient
        ? r`Con la misma base se **restan** los exponentes: hazlo por separado para $x$ y para $y$.`
        : r`Con la misma base se **suman** los exponentes: hazlo por separado para $x$ y para $y$.`,
      r`Usa un denominador común para sumar o restar las fracciones.`,
    ],
    solution: [
      step(
        quotient
          ? r`Agrupa las potencias de la misma base. En un cociente, los exponentes de la misma base se **restan**.`
          : r`Agrupa las potencias de la misma base. En un producto, los exponentes de la misma base se **suman**.`,
        r`x^{${a1.toLatex()} ${quotient ? '-' : '+'} ${a2.n < 0 ? `(${a2.toLatex()})` : a2.toLatex()}}\;y^{${b1.toLatex()} ${quotient ? '-' : '+'} ${b2.n < 0 ? `(${b2.toLatex()})` : b2.toLatex()}}`,
      ),
      step(r`Calcula el exponente de $x$.`, opx, { prompt: r`¿Cuánto vale el exponente de $x$?`, answer: ans.frac(rx) }),
      step(r`Calcula el exponente de $y$.`, opy),
      step(r`El resultado es $${powL('x', rx)}${powL('y', ry)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/exponentes-racionales',

  lesson: {
    intro: r`Una raíz es una potencia con exponente fraccionario: $\sqrt[n]{a} = a^{1/n}$. Esta idea une los radicales con las leyes de los exponentes, de modo que todo lo que sabes de potencias se puede usar con raíces. Por ejemplo, $8^{2/3}$ significa «raíz cúbica de $8$, elevada al cuadrado», que vale $4$.`,

    visual: {
      text: r`Cada curva de la primera figura es una potencia con exponente racional. La \azul{azul} es $x^{1/2} = \sqrt{x}$ y pasa por $(4, 2)$; la \verde{verde} es $x^{1/3} = \sqrt[3]{x}$ y pasa por $(8, 2)$; la \naranja{naranja} es $x^{2/3}$ y pasa por $(8, 4)$, porque $8^{2/3} = \left(\sqrt[3]{8}\right)^{2} = 2^{2} = 4$.

En la tabla, los colores conectan el exponente con el radical: el denominador \rojo{$n$} es el **índice** de la raíz y el numerador \azul{$m$} es la **potencia** del radicando:

$$x^{\azul{m}/\rojo{n}} = \sqrt[\rojo{n}]{x^{\azul{m}}} = \left(\sqrt[\rojo{n}]{x}\right)^{\azul{m}}$$`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [0, 5],
            fns: [
              { expr: 'x^(1/2)', color: 'azul', label: r`x^{1/2}` },
              { expr: 'x^(1/3)', color: 'verde', label: r`x^{1/3}` },
              { expr: 'x^(2/3)', color: 'naranja', label: r`x^{2/3}` },
            ],
            points: [
              { x: 4, y: 2, color: 'azul', label: r`(4,\,2)` },
              { x: 8, y: 2, color: 'verde', label: r`(8,\,2)` },
              { x: 8, y: 4, color: 'naranja', label: r`(8,\,4)` },
            ],
            alt: `Tres curvas crecientes que parten del origen: la raíz cuadrada, la raíz cúbica y la potencia dos tercios. Pasan por los puntos cuatro coma dos, ocho coma dos y ocho coma cuatro, respectivamente.`,
          }),
          caption: r`En $x = 8$: $8^{1/3} = 2$ (verde) y $8^{2/3} = 4$ (naranja).`,
        },
        {
          figure: table({
            headers: [r`Exponente racional`, r`Radical`, r`Ejemplo`],
            rows: [
              [r`$x^{\azul{1}/\rojo{n}}$`, r`$\sqrt[\rojo{n}]{x}$`, r`$25^{1/2} = \sqrt{25} = 5$`],
              [r`$x^{\azul{m}/\rojo{n}}$`, r`$\sqrt[\rojo{n}]{x^{\azul{m}}} = \left(\sqrt[\rojo{n}]{x}\right)^{\azul{m}}$`, r`$8^{2/3} = \left(\sqrt[3]{8}\right)^{2} = 4$`],
              [r`$x^{-\azul{m}/\rojo{n}}$`, r`$\dfrac{1}{\sqrt[\rojo{n}]{x^{\azul{m}}}}$`, r`$27^{-2/3} = \dfrac{1}{9}$`],
            ],
            alt: `Tabla que traduce exponentes racionales a radicales: el denominador del exponente es el índice y el numerador es la potencia; un exponente negativo invierte la expresión.`,
          }),
          caption: r`Índice \rojo{abajo}, potencia \azul{arriba}; un signo menos invierte.`,
        },
      ],
    },

    auditory: {
      script:
        'Un exponente fraccionario es una raíz disfrazada. Elevar a un medio es sacar raíz cuadrada. Elevar a un tercio es sacar raíz cúbica. En general, el número de abajo de la fracción dice qué raíz sacas, el índice, y el número de arriba dice a qué potencia elevas. ' +
        'Veamos ocho elevado a dos tercios. El tres de abajo me dice: raíz cúbica. La raíz cúbica de ocho es dos. El dos de arriba me dice: elévalo al cuadrado. Dos al cuadrado es cuatro. Así que ocho a la dos tercios es cuatro. ' +
        'Conviene sacar la raíz primero, porque los números quedan pequeños. ' +
        'Si el exponente es negativo, primero invierte: veintisiete a la menos dos tercios es uno entre veintisiete a la dos tercios. La raíz cúbica de veintisiete es tres, al cuadrado nueve, y la respuesta es uno entre nueve. ' +
        'Y todas las leyes de exponentes siguen funcionando: si multiplicas potencias de la misma base, sumas los exponentes.',
      mnemonic: 'Abajo, la raíz; arriba, la potencia. Primero raíz, luego potencia.',
      selfTalk: 'Explica en voz alta cómo calcularías dieciséis a las tres cuartas, y por qué conviene sacar la raíz antes de elevar.',
    },

    reading: {
      text: r`**Definición.** Sea $n \ge 2$ entero. Para $a \ge 0$ (y para cualquier $a$ real si $n$ es impar),

$$a^{1/n} = \sqrt[n]{a}.$$

Para $m/n$ en forma irreducible con $n \ge 2$:

$$a^{m/n} = \left(\sqrt[n]{a}\right)^{m} = \sqrt[n]{a^{m}}, \qquad a^{-m/n} = \frac{1}{a^{m/n}} \quad (a \neq 0).$$

**Leyes.** Para $a, b > 0$ y exponentes racionales $r, s$ valen las mismas leyes que con enteros:

- $a^{r}\cdot a^{s} = a^{r+s}$
- $\dfrac{a^{r}}{a^{s}} = a^{r-s}$
- $\left(a^{r}\right)^{s} = a^{rs}$
- $(ab)^{r} = a^{r}b^{r}$ y $\left(\dfrac{a}{b}\right)^{r} = \dfrac{a^{r}}{b^{r}}$

**Procedimiento para evaluar $a^{m/n}$.**

1. Si el exponente es negativo, invierte la base y usa el exponente positivo.
2. Calcula la raíz $n$-ésima de la base (el denominador es el índice).
3. Eleva el resultado a la potencia $m$ (el numerador).

**Notas.**

- El resultado no depende del orden, pero calcular primero la raíz mantiene los números pequeños: $16^{3/4} = 2^{3} = 8$ en lugar de $\sqrt[4]{16^{3}} = \sqrt[4]{4096}$.
- Con $a < 0$ solo se definen estas potencias si $n$ es impar: $(-8)^{1/3} = -2$, pero $(-4)^{1/2}$ no es un número real.
- Reduce siempre la fracción $m/n$ antes de interpretar: $x^{2/4} = x^{1/2}$.`,
      terms: [
        { term: 'Índice', def: r`Número $n$ de $\sqrt[n]{a}$; en $a^{m/n}$ es el denominador del exponente.` },
        { term: 'Exponente racional', def: r`Exponente que es una fracción $m/n$ de enteros, con $n \ge 2$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $p$ y mira cómo cambia la curva $y = x^{p}$. **Predice** antes de cada movimiento: ¿la curva queda por encima o por debajo de la recta $y = x$ (discontinua)? Anota el valor de $4^{p}$ para $p = 0.5$, $1$ y $1.5$ y comprueba a mano que $4^{0.5} = \sqrt{4}$ y que $4^{1.5} = 4\sqrt{4} = 8$. Después, sin calculadora, evalúa $8^{2/3}$, $16^{3/4}$ y $27^{-2/3}$ escribiendo cada paso (raíz, potencia, inversión) y compáralo con una calculadora.`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 0.25, max: 1.5, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [0, 9],
          y: [0, 10],
          fns: [
            { expr: 'x^p', color: 'azul', label: r`x^{p}` },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          points: [{ x: 4, y: '4^p', color: 'rojo' }],
          alt: `Gráfica de la función x elevada a p, una curva que parte del origen, junto a la recta punteada y igual a x. El punto rojo marca el valor de la curva en x igual a cuatro.`,
        }),
        readouts: [
          { label: r`$4^{p}$`, expr: '4^p', decimals: 3 },
          { label: r`$\sqrt[4]{4^{4p}}$ (comprobación)`, expr: 'root(4, 4^(4p))', decimals: 3 },
        ],
        prompt: r`Para $p < 1$ la curva \azul{azul} queda por encima de la recta gris entre $0$ y $1$ y por debajo después de $x = 1$; para $p > 1$ pasa lo contrario. El punto \rojo{rojo} es $\left(4,\, 4^{p}\right)$.`,
      },
    },

    formulas: [
      r`a^{1/n} = \sqrt[n]{a}`,
      r`a^{m/n} = \left(\sqrt[n]{a}\right)^{m} = \sqrt[n]{a^{m}}`,
      r`a^{-m/n} = \frac{1}{a^{m/n}}`,
      r`a^{r}\cdot a^{s} = a^{r+s} \qquad \frac{a^{r}}{a^{s}} = a^{r-s} \qquad \left(a^{r}\right)^{s} = a^{rs}`,
    ],

    mistakes: [
      {
        wrong: r`$x^{2/3} = \sqrt{x^{3}}$`,
        right: r`$x^{2/3} = \sqrt[3]{x^{2}}$`,
        why: r`Se intercambiaron índice y potencia. El **denominador** del exponente es el índice de la raíz y el **numerador** es la potencia del radicando.`,
      },
      {
        wrong: r`$27^{-1/3} = -3$`,
        right: r`$27^{-1/3} = \dfrac{1}{27^{1/3}} = \dfrac{1}{3}$`,
        why: r`Un exponente negativo no vuelve negativo el resultado: lo **invierte**. Primero pasa la potencia al otro lado de la fracción y luego calcula.`,
      },
      {
        wrong: r`$x^{1/2}\cdot x^{1/3} = x^{1/6}$`,
        right: r`$x^{1/2}\cdot x^{1/3} = x^{5/6}$`,
        why: r`En un producto de la misma base los exponentes se **suman**; se multiplican solo en una potencia de potencia, $\left(x^{a}\right)^{b}$. Para sumar fracciones usa un denominador común.`,
      },
    ],

    realWorld: r`La tercera ley de Kepler dice que el período de un planeta es proporcional a $a^{3/2}$, con $a$ la distancia media al Sol, y muchas leyes de escala en biología y en ingeniería tienen exponentes fraccionarios como $3/4$ o $2/3$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'exponente-a-radical':
        return exponenteARadical(rng, level);
      case 'evaluar':
        return evaluar(rng, level);
      case 'leyes':
        return leyes(rng, level);
      default:
        return radicalAExponente(rng, level);
    }
  },
});
