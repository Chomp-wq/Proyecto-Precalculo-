/**
 * Polinomios de Taylor y error: construir Tₙ(x) centrado en a, aproximar valores, acotar el error con la
 * desigualdad de Taylor y hallar el grado necesario para una precisión dada.
 */
import { defineTopic, r, ans, step, fmt, ex, tex, diff, toExpr, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { F, fact, numAns, taylorOracleOk } from './_series-potencias-b';

const VARIANTS = ['polinomio', 'aproximar', 'cota-error', 'grado-necesario'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Funciones con derivadas «amables»                                          */
/* -------------------------------------------------------------------------- */

/** Potencia entera (positiva o negativa) de una fracción. */
function fpow(b: Frac, e: number): Frac {
  return e >= 0 ? b.pow(e) : b.pow(-e).inv();
}

/** Coeficiente binomial generalizado C(k, j). */
function binom(k: Frac, j: number): Frac {
  let p = Frac.ONE;
  for (let i = 0; i < j; i++) p = p.mul(k.sub(i));
  return p.div(fact(j));
}

interface Fn {
  /** Función en x, LaTeX y motor. */
  tex: string;
  ex: string;
  /** Función evaluada en un argumento ya escrito (`4.2`), LaTeX. */
  texAt(arg: string): string;
  /** Centro: valor para el oráculo y escritura de (x − a). */
  atOracle: number | string;
  xa: { tex: string; ex: string };
  aTex: string;
  /** Coeficientes de Taylor c_j = f^(j)(a) / j!; el término constante puede ser especial (ln 2). */
  coefs(n: number): Frac[];
  /** Valores f^(j)(a) en LaTeX. */
  derivTex(j: number): string;
  /** Término constante especial (si lo hay). */
  c0?: { tex: string; ex: string };
  /** Solo sirve para aproximar si el centro y los coeficientes son racionales. */
  rational: boolean;
  /** Valor exacto de f en un punto (número). */
  value(x: number): number;
  /** Centro numérico (si es racional). */
  a: Frac | null;
}

/** Potencia de una fracción con paréntesis cuando hace falta: `3^{2}`, `\left(\frac{1}{2}\right)^{4}`. */
function pwrTex(f: Frac, k: number): string {
  return f.isInt() && f.sign() > 0 ? `${fmt.num(f)}^{${k}}` : `\\left(${fmt.num(f)}\\right)^{${k}}`;
}

const wrapArg = (arg: string): string => (/^[a-z0-9.]+$/.test(arg) ? arg : `(${arg})`);

function powerTexAt(rr: Frac, arg: string): string {
  const key = rr.toString();
  const p = wrapArg(arg);
  switch (key) {
    case '1/2': return r`\sqrt{${arg}}`;
    case '-1/2': return r`\frac{1}{\sqrt{${arg}}}`;
    case '1/3': return r`\sqrt[3]{${arg}}`;
    case '-1': return r`\frac{1}{${arg}}`;
    case '-2': return r`\frac{1}{${p}^{2}}`;
    default: return r`${p}^{${fmt.num(rr)}}`;
  }
}

/** Centro a y la expresión (x − a). */
function xMinus(a: Frac): { tex: string; ex: string } {
  const abs = a.abs();
  const sign = a.sign() > 0 ? '-' : '+';
  return { tex: `x ${sign} ${fmt.num(abs)}`, ex: `x ${sign} ${ex.num(abs)}` };
}

const POWERS: { rr: Frac; bs: number[] }[] = [
  { rr: F(1, 2), bs: [1, 2, 3] },
  { rr: F(-1, 2), bs: [1, 2, 3] },
  { rr: F(1, 3), bs: [1, 2, 3] },
  { rr: F(-1), bs: [1, 2, 3, -1, -2] },
  { rr: F(-2), bs: [1, 2] },
  { rr: F(3, 2), bs: [1, 2] },
  { rr: F(2, 3), bs: [1, 2] },
];

function powerFn(rr: Frac, b: number): Fn {
  const q = rr.d;
  const pNum = rr.n;
  const a = fpow(F(b), q);
  const exStr = `x^${ex.paren(rr)}`;
  const xa = xMinus(a);
  return {
    tex: powerTexAt(rr, 'x'),
    ex: exStr,
    texAt: (arg) => powerTexAt(rr, arg),
    atOracle: a.toNumber(),
    xa,
    aTex: fmt.num(a),
    coefs: (n) => Array.from({ length: n + 1 }, (_, j) => binom(rr, j).mul(fpow(F(b), pNum - j * q))),
    derivTex: (j) => fmt.num(binom(rr, j).mul(fact(j)).mul(fpow(F(b), pNum - j * q))),
    rational: true,
    value: (x) => x ** rr.toNumber(),
    a,
  };
}

function lnFn(aInt: number): Fn {
  const a = F(aInt);
  const xa = xMinus(a);
  return {
    tex: r`\ln x`,
    ex: 'ln(x)',
    texAt: (arg) => r`\ln(${arg})`,
    atOracle: aInt,
    xa,
    aTex: String(aInt),
    coefs: (n) => Array.from({ length: n + 1 }, (_, j) => (j === 0 ? Frac.ZERO : Frac.of(j % 2 === 1 ? 1 : -1, j * aInt ** j))),
    derivTex: (j) => (j === 0 ? (aInt === 1 ? '0' : r`\ln ${aInt}`) : fmt.num(Frac.of(j % 2 === 1 ? fact(j - 1) : -fact(j - 1), aInt ** j))),
    c0: aInt === 1 ? undefined : { tex: r`\ln ${aInt}`, ex: `ln(${aInt})` },
    rational: aInt === 1,
    value: (x) => Math.log(x),
    a,
  };
}

function trigFn(kind: 'sen' | 'cos', aKey: 'pi/2' | 'pi'): Fn {
  // Valores de sen a y cos a.
  const sinA = aKey === 'pi/2' ? 1 : 0;
  const cosA = aKey === 'pi/2' ? 0 : -1;
  // Derivadas de orden j en a, ciclo de longitud 4.
  const derivs = (j: number): number => {
    const s = [sinA, cosA, -sinA, -cosA];
    const c = [cosA, -sinA, -cosA, sinA];
    return kind === 'sen' ? s[j % 4] : c[j % 4];
  };
  const aTex = aKey === 'pi/2' ? r`\frac{\pi}{2}` : r`\pi`;
  return {
    tex: kind === 'sen' ? r`\sen x` : r`\cos x`,
    ex: kind === 'sen' ? 'sin(x)' : 'cos(x)',
    texAt: (arg) => (kind === 'sen' ? r`\sen(${arg})` : r`\cos(${arg})`),
    atOracle: aKey,
    xa: { tex: `x - ${aTex}`, ex: `x - ${aKey}` },
    aTex,
    coefs: (n) => Array.from({ length: n + 1 }, (_, j) => Frac.of(derivs(j), fact(j))),
    derivTex: (j) => String(derivs(j)),
    rational: false,
    value: (x) => (kind === 'sen' ? Math.sin(x) : Math.cos(x)),
    a: null,
  };
}

/** Polinomio de Taylor en LaTeX y en motor. */
function polyOf(fn: Fn, n: number): { tex: string; ex: string } {
  const cs = fn.coefs(n);
  const texItems: [Frac | number, string][] = [];
  const exItems: [Frac | number, string][] = [];
  cs.forEach((c, j) => {
    if (j === 0 && fn.c0) {
      texItems.push([1, fn.c0.tex]);
      exItems.push([1, fn.c0.ex]);
      return;
    }
    texItems.push([c, j === 0 ? '' : j === 1 ? `(${fn.xa.tex})` : `(${fn.xa.tex})^{${j}}`]);
    exItems.push([c, j === 0 ? '' : j === 1 ? `(${fn.xa.ex})` : `(${fn.xa.ex})^${j}`]);
  });
  return { tex: fmt.terms(texItems), ex: ex.terms(exItems) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: construir el polinomio                                         */
/* -------------------------------------------------------------------------- */

function pickFn(rng: Rng, level: Level): { fn: Fn; n: number } {
  for (let i = 0; i < 100; i++) {
    const kindRoll = rng.int(1, 100);
    let fn: Fn;
    let n: number;
    if (level === 1) {
      const t = rng.pick(POWERS.filter((p) => ['1/2', '1/3', '-1'].includes(p.rr.toString())));
      fn = powerFn(t.rr, rng.pick(t.bs.filter((b) => b > 0)));
      if (kindRoll <= 15) fn = lnFn(1);
      n = 2;
    } else if (level === 2) {
      if (kindRoll <= 20) {
        fn = lnFn(1);
        n = rng.pick([2, 3]);
      } else if (kindRoll <= 35) {
        fn = trigFn(rng.pick(['sen', 'cos'] as const), 'pi/2');
        n = 3;
      } else {
        const t = rng.pick(POWERS.filter((p) => !['3/2', '2/3'].includes(p.rr.toString())));
        fn = powerFn(t.rr, rng.pick(t.bs));
        n = rng.pick([2, 3]);
      }
    } else if (kindRoll <= 20) {
      fn = lnFn(2);
      n = 3;
    } else if (kindRoll <= 40) {
      fn = trigFn(rng.pick(['sen', 'cos'] as const), rng.pick(['pi/2', 'pi'] as const));
      n = 4;
    } else {
      const t = rng.pick(POWERS);
      fn = powerFn(t.rr, rng.pick(t.bs));
      n = 3;
    }
    if (taylorOracleOk(fn.ex, n)) return { fn, n };
  }
  throw new Error('polinomio: no se pudo elegir la función');
}

function polinomio(rng: Rng, level: Level): Problem {
  const { fn, n } = pickFn(rng, level);
  const cs = fn.coefs(n);
  const T = polyOf(fn, n);
  const aTex = fn.aTex;
  const fOrd = (j: number): string => (j === 0 ? 'f' : j <= 3 ? `f${"'".repeat(j)}` : `f^{(${j})}`);
  // Derivadas simbólicas para el paso 2.
  const derivFormulas: string[] = [];
  let e = fn.ex;
  for (let j = 1; j <= n; j++) {
    e = toExpr(diff(e, 'x'));
    derivFormulas.push(r`${fOrd(j)}(x) &= ${tex(e)}`);
  }
  const askJ = [2, 3, 1, 4].find((j) => j <= n && !cs[j].isZero()) ?? 1;
  const values = Array.from({ length: n + 1 }, (_, j) => r`${fOrd(j)}(${aTex}) &= ${fn.derivTex(j)}`);
  const coefLines = Array.from({ length: n + 1 }, (_, j) => {
    const c = j === 0 && fn.c0 ? fn.c0.tex : fmt.num(cs[j]);
    return j === 0 ? r`c_{0} &= f(${aTex}) = ${c}` : r`c_{${j}} &= \frac{${fOrd(j)}(${aTex})}{${j}!} = ${c}`;
  });
  const traps: NonNullable<Problem['traps']> = [];
  // Error 1: sin dividir entre j!
  const noFact = fn.coefs(n).map((c, j) => c.mul(fact(j)));
  const noFactPoly = fn.c0 ? null : polyOfCoefs(fn, noFact);
  if (noFactPoly && noFactPoly !== T.ex) {
    traps.push({
      answer: noFactPoly,
      message: r`Olvidaste dividir entre el factorial: el coeficiente de $(x - a)^{j}$ es $\frac{f^{(j)}(a)}{j!}$, no solo $f^{(j)}(a)$.`,
    });
  }
  // Error 2: usar potencias de x en lugar de (x − a)
  if (!fn.c0) {
    const asMac = ex.terms(cs.map((c, j) => [c, j === 0 ? '' : j === 1 ? 'x' : `x^${j}`] as const));
    traps.push({
      answer: asMac,
      message: r`Los términos del polinomio son potencias de $(x - a)$, con $a = ${aTex}$, no potencias de $x$: el polinomio está centrado en $a$.`,
    });
  }
  const steps: SolutionStep[] = [
    step(
      r`El polinomio de Taylor de grado ${n} centrado en $a = ${aTex}$ tiene esta forma; solo faltan los coeficientes $c_{j} = \frac{f^{(j)}(a)}{j!}$.`,
      r`T_{${n}}(x) = ${Array.from({ length: n + 1 }, (_, j) => (j === 0 ? 'c_{0}' : j === 1 ? r`c_{1}(x - a)` : r`c_{${j}}(x - a)^{${j}}`)).join(' + ')}`,
    ),
    step(
      r`Deriva $f(x) = ${fn.tex}$ ${n === 1 ? 'una vez' : n === 2 ? 'dos veces' : n === 3 ? 'tres veces' : 'cuatro veces'}.`,
      r`\begin{aligned} ${derivFormulas.join(' \\\\ ')} \end{aligned}`,
    ),
    step(
      r`Evalúa $f$ y sus derivadas en $a = ${aTex}$.`,
      r`\begin{aligned} ${values.join(' \\\\ ')} \end{aligned}`,
      { prompt: r`¿Cuánto vale $${fOrd(askJ)}(${aTex})$?`, answer: numAns(cs[askJ].mul(fact(askJ))) },
    ),
    step(r`Divide cada derivada entre $j!$ para obtener los coeficientes.`, r`\begin{aligned} ${coefLines.join(' \\\\ ')} \end{aligned}`),
    step(r`Sustituye los coeficientes en la forma del polinomio y omite los términos con coeficiente $0$.`, r`T_{${n}}(x) = ${T.tex}`),
  ];
  return {
    variant: 'polinomio',
    statement: r`Halla el polinomio de Taylor de grado ${n} de $f(x) = ${fn.tex}$ centrado en $a = ${aTex}$. Escríbelo en potencias de $(x - a)$ o en la forma que prefieras.`,
    answer: ans.expr(T.ex),
    oracle: { kind: 'taylor', f: fn.ex, at: fn.atOracle, degree: n },
    solution: steps,
    hints: [
      r`$T_{${n}}(x) = \sum_{j=0}^{${n}} \frac{f^{(j)}(a)}{j!}(x - a)^{j}$ con $a = ${aTex}$. Calcula $f(a)$, $f'(a)$${n >= 2 ? r`, $f''(a)$` : ''}${n >= 3 ? ' y las siguientes' : ''}.`,
      fn.c0
        ? r`El primer término es $f(a) = ${fn.c0.tex}$: déjalo con el logaritmo, sin convertirlo a decimal.`
        : r`El primer término es $f(${aTex}) = ${fn.derivTex(0)}$.`,
    ],
    traps,
    seconds: level === 1 ? 150 : level === 2 ? 210 : 270,
  };
}

/** Polinomio (motor) a partir de coeficientes sueltos. */
function polyOfCoefs(fn: Fn, cs: Frac[]): string {
  return ex.terms(cs.map((c, j) => [c, j === 0 ? '' : j === 1 ? `(${fn.xa.ex})` : `(${fn.xa.ex})^${j}`] as const));
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: aproximar un valor                                             */
/* -------------------------------------------------------------------------- */

function aproximar(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    let fn: Fn;
    if (rng.bool(0.2)) fn = lnFn(1);
    else {
      const pool = level === 1 ? POWERS.filter((p) => ['1/2', '-1', '1/3'].includes(p.rr.toString())) : POWERS;
      const t = rng.pick(pool);
      fn = powerFn(t.rr, rng.pick(t.bs.filter((b) => b > 0)));
    }
    const n = level === 1 ? 2 : rng.pick([2, 3]);
    const a = fn.a!;
    const deltas = level === 1 ? [F(1, 10), F(-1, 10), F(1, 5), F(-1, 5)] : [F(1, 10), F(-1, 10), F(1, 5), F(-1, 5), F(3, 10), F(-3, 10), F(1, 2), F(-1, 5)];
    const d = rng.pick(deltas);
    const xv = a.add(d);
    if (xv.sign() <= 0) continue;
    const cs = fn.coefs(n);
    let T = Frac.ZERO;
    cs.forEach((c, j) => {
      T = T.add(c.mul(d.pow(j)));
    });
    const exact = fn.value(xv.toNumber());
    if (!Number.isFinite(exact) || Math.abs(T.toNumber() - exact) < 3e-5) continue;
    const xs = fmt.num(xv.toNumber());
    const dTex = fmt.num(d.toNumber());
    const poly = polyOf(fn, n);
    const terms = cs
      .map((c, j) => ({ c, j }))
      .filter((t) => !t.c.isZero())
      .map((t, idx) => {
        const body = t.j === 0 ? '' : r`\cdot ${fmt.paren(d.toNumber())}${t.j === 1 ? '' : `^{${t.j}}`}`;
        const head = idx === 0 ? fmt.num(t.c) : fmt.signed(t.c);
        return `${head}${body}`;
      })
      .join(' ');
    const sumTex = fmt.terms(cs.map((c, j) => [c.mul(d.pow(j)), ''] as const));
    return {
      variant: 'aproximar',
      statement: r`Usa el polinomio de Taylor de grado ${n} de $f(x) = ${fn.tex}$ centrado en $a = ${fn.aTex}$ para aproximar $${fn.texAt(xs)}$. Redondea a 5 decimales.`,
      answer: ans.rounded(T.toNumber(), 5),
      oracle: { kind: 'value', expr: ex.terms(cs.map((c, j) => [c, j === 0 ? '' : j === 1 ? 'd' : `d^${j}`] as const)), at: { d: d.toNumber() } },
      solution: [
        step(
          r`Calcula los coeficientes $c_{j} = \frac{f^{(j)}(a)}{j!}$ del polinomio de grado ${n} centrado en $a = ${fn.aTex}$.`,
          r`T_{${n}}(x) = ${poly.tex}`,
          { prompt: r`¿Cuál es el coeficiente de $(x - ${fn.aTex})^{2}$ en el polinomio?`, answer: numAns(cs[2]) },
        ),
        step(r`El número $${xs}$ está a $${dTex}$ unidades del centro: $x - a = ${xs} - ${fmt.paren(a)} = ${dTex}$.`),
        step(r`Sustituye $x - a = ${dTex}$ en el polinomio y suma.`, r`T_{${n}}(${xs}) = ${terms} = ${sumTex} = ${fmt.num(T)}`),
        step(r`Redondea a 5 decimales.`, r`${fn.texAt(xs)} \approx ${fmt.dec(T.toNumber(), 5)}`),
      ],
      hints: [
        r`Construye $T_{${n}}$ con $f(a)$, $f'(a)$${n >= 2 ? r`, $\frac{f''(a)}{2}$` : ''}${n >= 3 ? r` y $\frac{f'''(a)}{6}$` : ''}. Después evalúa en $x = ${xs}$.`,
        r`Evalúa $T_{${n}}$ en $x - a = ${dTex}$: cada término es $c_{j}\,(${dTex})^{j}$.`,
      ],
      seconds: level === 1 ? 150 : 210,
      calc: true,
    };
  }
  throw new Error('aproximar: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cota del error con la desigualdad de Taylor                    */
/* -------------------------------------------------------------------------- */

const INEQ = r`|R_{n}(x)| \le \frac{M}{(n+1)!}\,|x - a|^{n+1}`;

function cotaError(rng: Rng, level: Level): Problem {
  const kind: 'dada' | 'funcion' = level === 1 ? 'dada' : level === 2 ? (rng.bool(0.5) ? 'dada' : 'funcion') : rng.bool(0.3) ? 'dada' : 'funcion';
  if (kind === 'dada') {
    const n = level === 1 ? rng.pick([2, 3]) : rng.pick([2, 3, 4]);
    const M = level === 1 ? rng.pick([2, 3, 4, 6]) : rng.pick([3, 5, 8, 10, 12, 20]);
    const a = rng.pick([0, 1, 2, 3, -1, 4]);
    const delta = level === 1 ? rng.pick([F(1, 2), F(1), F(-1, 2), F(1)]) : rng.pick([F(1, 2), F(1, 3), F(3, 2), F(-1, 2), F(-1, 3), F(2, 3), F(1, 4)]);
    const x = F(a).add(delta);
    const d = delta.abs();
    const dMax = Math.ceil(d.toNumber());
    const bound = Frac.of(M).mul(d.pow(n + 1)).div(fact(n + 1));
    const wrongNoFact = Frac.of(M).mul(d.pow(n + 1));
    const wrongFact = Frac.of(M).mul(d.pow(n + 1)).div(fact(n));
    const lo = a - dMax;
    const hi = a + dMax;
    const traps: NonNullable<Problem['traps']> = [];
    traps.push({ answer: wrongFact.toExpr(), message: r`Usaste $${n}!$ en el denominador. La desigualdad lleva $(n+1)! = ${n + 1}! = ${fact(n + 1)}$, porque la derivada que se acota es la de orden $n + 1$.` });
    traps.push({ answer: wrongNoFact.toExpr(), message: r`Falta dividir entre $(n+1)! = ${fact(n + 1)}$.` });
    return {
      variant: 'cota-error',
      statement: r`Sea $f$ una función con derivadas de todos los órdenes tal que $\left|f^{(${n + 1})}(t)\right| \le ${M}$ para todo $t$ en $[${lo}, ${hi}]$. Se aproxima $f(${fmt.num(x)})$ con el polinomio de Taylor $T_{${n}}$ de $f$ centrado en $a = ${a}$. Usa la desigualdad de Taylor para hallar una cota de $\left|R_{${n}}(${fmt.num(x)})\right|$. Escríbela como entero o fracción simplificada.`,
      answer: numAns(bound),
      oracle: { kind: 'value', expr: `${M}*${ex.paren(d)}^${n + 1}/${fact(n + 1)}`, at: {} },
      solution: [
        step(r`La desigualdad de Taylor dice que, si $|f^{(n+1)}(t)| \le M$ entre $a$ y $x$, entonces`, INEQ),
        step(
          r`Identifica los datos: $n = ${n}$, $M = ${M}$ (la cota de $f^{(${n + 1})}$), $a = ${a}$ y $x = ${fmt.num(x)}$, así que $|x - a| = ${fmt.num(d)}$. El valor $x$ está dentro de $[${lo}, ${hi}]$, donde vale la cota.`,
          r`n + 1 = ${n + 1}, \qquad |x - a|^{${n + 1}} = ${pwrTex(d, n + 1)} = ${fmt.num(d.pow(n + 1))}`,
          { prompt: r`¿Cuánto vale $${n + 1}!$?`, answer: ans.num(fact(n + 1)) },
        ),
        step(r`Sustituye en la desigualdad y simplifica.`, r`\left|R_{${n}}(${fmt.num(x)})\right| \le \frac{${M}}{${n + 1}!}\cdot ${fmt.paren(d.pow(n + 1))} = ${fmt.num(bound)}`),
      ],
      hints: [
        r`Usa $|R_{n}(x)| \le \frac{M}{(n+1)!}|x - a|^{n+1}$. Aquí $M$ acota la derivada de orden $n + 1 = ${n + 1}$.`,
        r`Calcula primero $|x - a| = |${fmt.num(x)} - ${fmt.paren(a)}|$ y elévalo a la potencia ${n + 1}.`,
      ],
      traps,
      seconds: level === 1 ? 90 : 130,
    };
  }
  // kind === 'funcion'
  const fk = rng.pick(['sen', 'cos', 'exp'] as const);
  const k = level === 2 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
  const n = level === 2 ? rng.pick([2, 3, 4]) : rng.pick([3, 4, 5]);
  const c = level === 2 ? rng.pick([F(1, 2), F(1), F(1, 3)]) : rng.pick([F(1, 2), F(1, 3), F(1, 4), F(2, 3), F(1)]);
  const kc = c.mul(k);
  const bound = kc.pow(n + 1).div(fact(n + 1));
  const M = k ** (n + 1);
  const fTex = fk === 'sen' ? (k === 1 ? r`\sen x` : r`\sen(${k}x)`) : fk === 'cos' ? (k === 1 ? r`\cos x` : r`\cos(${k}x)`) : k === 1 ? r`e^{-x}` : r`e^{-${k}x}`;
  const fEx = fk === 'sen' ? `sin(${k}x)` : fk === 'cos' ? `cos(${k}x)` : `e^(-${k}x)`;
  const justif =
    fk === 'exp'
      ? r`Las derivadas de $e^{-${k === 1 ? '' : k}x}$ son $\pm ${k === 1 ? '' : `${k}^{j}`}e^{-${k === 1 ? '' : k}x}$, y para $t \ge 0$ se cumple $e^{-${k === 1 ? '' : k}t} \le 1$.`
      : r`Las derivadas de $${fTex}$ son $\pm ${k === 1 ? '' : `${k}^{j}`}\sen$ o $\pm ${k === 1 ? '' : `${k}^{j}`}\cos$ de $${k === 1 ? '' : k}x$, y seno y coseno nunca pasan de $1$ en valor absoluto.`;
  const traps: NonNullable<Problem['traps']> = [];
  const noK = c.pow(n + 1).div(fact(n + 1));
  if (k > 1) traps.push({ answer: noK.toExpr(), message: r`Al derivar $${fTex}$ aparece un factor ${k} por cada derivada (regla de la cadena), así que $M = ${k}^{${n + 1}} = ${M}$, no $1$.` });
  traps.push({ answer: kc.pow(n + 1).div(fact(n)).toExpr(), message: r`El denominador es $(n+1)! = ${fact(n + 1)}$, no $${n}!$: la derivada que se acota es la de orden $n + 1$.` });
  return {
    variant: 'cota-error',
    statement: r`Se aproxima $f(x) = ${fTex}$ con su polinomio de Taylor de grado ${n} centrado en $a = 0$. Usa la desigualdad de Taylor para acotar el error $\left|R_{${n}}(${fmt.num(c)})\right|$${fk === 'exp' ? r` (para $t$ entre $0$ y $${fmt.num(c)}$)` : ''}. Escribe la cota como fracción simplificada.`,
    answer: numAns(bound),
    oracle: { kind: 'value', expr: `(${k}*${ex.paren(c)})^${n + 1}/${fact(n + 1)}`, at: {} },
    solution: [
      step(r`Para la desigualdad de Taylor necesitas una cota $M$ de $|f^{(${n + 1})}(t)|$. ${justif} Por tanto $M = ${k === 1 ? '1' : `${k}^{${n + 1}}`}${k === 1 ? '' : ` = ${M}`}$.`, INEQ, {
        prompt: r`En la desigualdad de Taylor, ¿cuál es la menor cota $M$ de $|f^{(${n + 1})}(t)|$ que vale para todo ${fk === 'exp' ? r`$t \ge 0$` : r`número real $t$`}?`,
        answer: ans.num(M),
      }),
      step(r`Con $a = 0$ y $x = ${fmt.num(c)}$ se tiene $|x - a| = ${fmt.num(c)}$ y $(n+1)! = ${n + 1}! = ${fact(n + 1)}$.`, r`|x - a|^{${n + 1}} = ${pwrTex(c, n + 1)} = ${fmt.num(c.pow(n + 1))}`),
      step(r`Sustituye y simplifica.`, r`\left|R_{${n}}(${fmt.num(c)})\right| \le \frac{${M}}{${fact(n + 1)}}\cdot ${fmt.paren(c.pow(n + 1))} = ${fmt.num(bound)}`),
    ],
    hints: [
      r`Deriva ${n + 1} veces y mira qué factor se acumula: ¿cuánto vale como máximo $|f^{(${n + 1})}(t)|$?`,
      r`Usa $|R_{n}(x)| \le \frac{M}{(n+1)!}|x - a|^{n+1}$ con $n = ${n}$.`,
    ],
    traps,
    seconds: 150,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: grado necesario                                                */
/* -------------------------------------------------------------------------- */

function gradoNecesario(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const fk = rng.pick(['sen', 'cos', 'exp'] as const);
    const c = level === 1 ? F(1) : level === 2 ? rng.pick([F(1, 2), F(1), F(3, 2), F(2)]) : rng.pick([F(2), F(3), F(3, 2), F(5, 2), F(1)]);
    const tolExp = level === 1 ? rng.pick([2, 3]) : level === 2 ? rng.pick([3, 4, 5]) : rng.pick([4, 5, 6]);
    const tol = Frac.of(1, 10 ** tolExp);
    // Menor n ≥ 1 con c^(n+1)/(n+1)! < tol.
    let n = 0;
    for (let t = 1; t <= 30; t++) {
      if (c.pow(t + 1).div(fact(t + 1)).cmp(tol) < 0) {
        n = t;
        break;
      }
    }
    if (n < 2 || n > 12) continue;
    const bnd = (t: number): number => c.pow(t + 1).div(fact(t + 1)).toNumber();
    const fTex = fk === 'sen' ? r`\sen x` : fk === 'cos' ? r`\cos x` : r`e^{-x}`;
    const cs = fmt.num(c);
    const lines: string[] = [];
    for (let t = Math.max(1, n - 2); t <= n; t++) {
      lines.push(r`n = ${t}: \quad \frac{${c.equals(1) ? '1' : c.isInt() ? cs : `\\left(${cs}\\right)`}^{${t + 1}}}{${t + 1}!} = ${fmtSci(bnd(t))} ${bnd(t) < tol.toNumber() ? r`< ${fmtDec(tol.toNumber())}` : r`\ge ${fmtDec(tol.toNumber())}`}`);
    }
    const traps: NonNullable<Problem['traps']> = [
      { answer: String(n + 1), message: r`Con $n = ${n}$ ya se cumple: el $n + 1$ solo aparece en el exponente y en el factorial. No hace falta subir el grado.` },
    ];
    if (n - 1 >= 1) traps.push({ answer: String(n - 1), message: r`Con $n = ${n - 1}$ la cota es $\frac{${c.equals(1) ? '1' : c.isInt() ? cs : `\\left(${cs}\\right)`}^{${n}}}{${n}!} = ${fmtSci(bnd(n - 1))}$, que todavía no es menor que $${fmtSci(tol.toNumber())}$.` });
    return {
      variant: 'grado-necesario',
      statement: r`Se aproxima $f(x) = ${fTex}$ con su polinomio de Taylor de grado $n$ centrado en $a = 0$, para $x = ${cs}$. ${fk === 'exp' ? r`Para $t \ge 0$` : r`Para todo $t$`}, $\left|f^{(k)}(t)\right| \le 1$, así que puedes tomar $M = 1$ en la desigualdad de Taylor. ¿Cuál es el menor grado $n$ con el que la desigualdad garantiza $\left|R_{n}(${cs})\right| < ${fmtDec(tol.toNumber())}$?`,
      answer: ans.num(n),
      solution: [
        step(r`Con $M = 1$ y $a = 0$, la desigualdad de Taylor da la cota:`, r`\left|R_{n}(${cs})\right| \le \frac{1}{(n+1)!}\,${c.isInt() ? cs : `\\left(${cs}\\right)`}^{n+1}`),
        step(
          r`Busca el primer $n$ para el que esa cota baje de $${fmtDec(tol.toNumber())}$. Prueba valores consecutivos de $n$.`,
          r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`,
          { prompt: r`¿Cuánto vale $${Math.min(n + 1, 10)}!$?`, answer: ans.num(fact(Math.min(n + 1, 10))) },
        ),
        step(r`El primer valor de $n$ que cumple la condición es el grado buscado.`, r`n = ${n}`),
      ],
      hints: [
        r`La cota es $\frac{M\,|x-a|^{n+1}}{(n+1)!}$ con $M = 1$ y $|x - a| = ${cs}$. Calcula su valor para $n = 1, 2, 3, \ldots$ hasta que sea menor que $${fmtDec(tol.toNumber())}$.`,
        r`El factorial crece mucho más rápido que la potencia, así que la cota baja pronto.`,
      ],
      traps,
      seconds: 120,
      calc: true,
    };
  }
  throw new Error('grado-necesario: no se pudo generar');
}

/** Decimal sin ceros sobrantes (para tolerancias como 0.0001). */
function fmtDec(x: number): string {
  return x.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
}

/** Valor pequeño con 3 cifras significativas en LaTeX (p. ej. 4.17\times 10^{-2}). */
function fmtSci(x: number): string {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2) {
    const dec = Math.max(0, 2 - e + 1);
    return x.toFixed(Math.min(dec, 6)).replace(/0+$/, '').replace(/\.$/, '');
  }
  const m = x / 10 ** e;
  return `${Number(m.toFixed(2))}\\times 10^{${e}}`;
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/polinomios-taylor',

  lesson: {
    intro: r`El **polinomio de Taylor** de grado $n$ de una función $f$ centrado en $a$ es la suma de los primeros $n+1$ términos de su serie de Taylor: el polinomio que mejor imita a $f$ cerca de $a$. Como solo es una aproximación, hay que saber cuánto se equivoca. La **desigualdad de Taylor** acota ese error $R_{n}(x) = f(x) - T_{n}(x)$ con una cota $M$ de la derivada de orden $n + 1$.`,

    visual: {
      text: r`La curva \azul{azul} es $\ln x$ y el punto \morado{morado} es el centro $a = 1$. El polinomio de grado 1, \rojo{$(x-1)$}, es la recta tangente: solo imita a la curva muy cerca del centro. Con el de grado 2, \verde{$(x-1) - \frac{(x-1)^{2}}{2}$}, la curva y el polinomio se separan más tarde, y con el de grado 3, \naranja{$(x-1) - \frac{(x-1)^{2}}{2} + \frac{(x-1)^{3}}{3}$}, más tarde todavía. Cada grado extra amplía la zona donde la aproximación es buena.

La tabla muestra lo mismo con números: aproximamos $\sen 1$ con polinomios de grado 1, 3 y 5. El error real siempre queda por debajo de la cota $\frac{1}{(n+1)!}$ que da la desigualdad de Taylor, y ambos se encogen muy rápido al subir el grado.`,
      figures: [
        {
          figure: graph({
            x: [0, 3],
            y: [-2, 1.5],
            fns: [
              { expr: 'ln(x)', color: 'azul', label: r`\ln x` },
              { expr: 'x - 1', color: 'rojo' },
              { expr: '(x - 1) - (x - 1)^2/2', color: 'verde' },
              { expr: '(x - 1) - (x - 1)^2/2 + (x - 1)^3/3', color: 'naranja' },
            ],
            points: [{ x: 1, y: 0, color: 'morado' }],
            alt: 'La curva azul del logaritmo natural, con tres polinomios de Taylor centrados en x igual a uno: una recta roja, una parábola verde y una cúbica naranja. Todos pasan por el punto morado en uno, cero y se separan de la curva al alejarse de él.',
          }),
          caption: r`Polinomios de grado \rojo{1}, \verde{2} y \naranja{3} centrados en \morado{$a = 1$}: cada grado extra se pega más a \azul{$\ln x$}.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`$T_{n}(1)$`, r`Error real $\left|\sen 1 - T_{n}(1)\right|$`, r`Cota $\frac{1}{(n+1)!}$`],
            rows: [
              [r`$1$`, r`$1$`, r`$\approx 0.1585$`, r`$\frac{1}{2} = 0.5$`],
              [r`$3$`, r`$\frac{5}{6} \approx 0.8333$`, r`$\approx 0.0081$`, r`$\frac{1}{24} \approx 0.0417$`],
              [r`$5$`, r`$\frac{101}{120} \approx 0.8417$`, r`$\approx 0.0002$`, r`$\frac{1}{720} \approx 0.0014$`],
            ],
            alt: 'Tabla con tres polinomios de Taylor de seno de uno, de grados uno, tres y cinco. Muestra el valor aproximado, el error real y la cota de la desigualdad de Taylor, que siempre es mayor que el error real.',
          }),
          caption: r`El error real (columna 3) nunca supera la cota (columna 4), y ambos bajan rápido al aumentar $n$.`,
        },
      ],
    },

    auditory: {
      script:
        'Un polinomio de Taylor es una copia barata de una función: usa solo sumas y productos, pero imita a la función cerca de un punto llamado centro. ' +
        'Para armarlo necesitas el valor de la función en el centro, y también el de sus derivadas. Cada derivada se divide entre su factorial, y se multiplica por la distancia al centro elevada a ese mismo orden. ' +
        'Así, el primer término es el valor en el centro, el segundo es la derivada por equis menos a, el tercero es la segunda derivada entre dos por equis menos a al cuadrado, y así sucesivamente. ' +
        'Pero toda copia tiene un error. La desigualdad de Taylor lo acota. Buscas un número eme que no sea superado por la derivada de orden uno más que el grado. Luego calculas eme, entre el factorial de ese orden, por la distancia al centro elevada a ese mismo orden. ' +
        'Ese resultado es una garantía: el error real nunca lo supera. Y como el factorial crece muy rápido, al subir el grado la garantía mejora muchísimo.',
      mnemonic: 'Derivada entre factorial, por la distancia al centro elevada al mismo orden.',
      selfTalk: 'Explica en voz alta por qué el error de un polinomio de Taylor se vuelve más pequeño al aumentar el grado, y qué papel juega la derivada de orden uno más que el grado.',
    },

    reading: {
      text: r`**Definición.** Si $f$ tiene derivadas hasta el orden $n$ en $a$, su *polinomio de Taylor de grado $n$ centrado en $a$* es

$$T_{n}(x) = \sum_{j=0}^{n} \frac{f^{(j)}(a)}{j!}(x - a)^{j} = f(a) + f'(a)(x - a) + \frac{f''(a)}{2!}(x - a)^{2} + \cdots + \frac{f^{(n)}(a)}{n!}(x - a)^{n}.$$

El *residuo* o error de la aproximación es $R_{n}(x) = f(x) - T_{n}(x)$.

**Desigualdad de Taylor.** Si $\left|f^{(n+1)}(t)\right| \le M$ para todo $t$ entre $a$ y $x$, entonces

$$\left|R_{n}(x)\right| \le \frac{M}{(n+1)!}\,|x - a|^{n+1}.$$

**Procedimiento para construir $T_{n}$.**

1. Calcula $f(a), f'(a), \ldots, f^{(n)}(a)$.
2. Divide cada $f^{(j)}(a)$ entre $j!$.
3. Escribe los términos $c_{j}(x - a)^{j}$ y súmalos; omite los que valgan cero.

**Procedimiento para acotar el error.**

1. Fija $n$, $a$ y el punto $x$ donde aproximas.
2. Halla $M$, una cota de $|f^{(n+1)}|$ en el intervalo entre $a$ y $x$.
3. Calcula $\frac{M}{(n+1)!}|x - a|^{n+1}$.

**Notas.**

- Para $\sen x$ y $\cos x$ se toma $M = 1$, porque sus derivadas nunca superan $1$ en valor absoluto; para $\sen(kx)$ y $\cos(kx)$ con $k > 0$ se toma $M = k^{n+1}$.
- La derivada que se acota es la de orden $n + 1$, no la de orden $n$.
- Si la aproximación viene de una serie alternante con términos decrecientes, el error también está acotado por el primer término omitido.
- El polinomio es exacto en $a$ ($T_{n}(a) = f(a)$) y su calidad empeora al alejarse del centro.`,
      terms: [
        { term: 'Polinomio de Taylor', def: r`Polinomio $T_{n}(x) = \sum_{j=0}^{n}\frac{f^{(j)}(a)}{j!}(x-a)^{j}$ que aproxima a $f$ cerca de $a$.` },
        { term: 'Residuo', def: r`El error $R_{n}(x) = f(x) - T_{n}(x)$ de la aproximación.` },
        { term: 'Desigualdad de Taylor', def: r`Cota $|R_{n}(x)| \le \frac{M}{(n+1)!}|x-a|^{n+1}$ si $|f^{(n+1)}| \le M$ entre $a$ y $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: la curva azul es $\sen x$ y la roja es su polinomio de grado 3 centrado en $c$ (el punto morado). 1) **Predice**: con $c = 0$, ¿hasta dónde se pegan las curvas? Muévete y comprueba. 2) Mueve $c$ a $1.5$ y mira qué zona queda bien aproximada; ¿es simétrica alrededor del centro? 3) Con $c = 0$ calcula a mano $T_{3}(0.5)$ y compáralo con $\sen 0.5 \approx 0.4794$; luego halla la cota de Taylor con $M = 1$: $\frac{1}{4!}(0.5)^{4}$. ¿El error real queda dentro de la cota?`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -3, max: 3, step: 0.5, value: 0 }],
        graph: graph({
          x: [-6, 6],
          y: [-2, 2],
          fns: [
            { expr: 'sin(x)', color: 'azul' },
            { expr: 'sin(c) + cos(c)*(x - c) - sin(c)/2*(x - c)^2 - cos(c)/6*(x - c)^3', color: 'rojo' },
          ],
          points: [{ x: 'c', y: 'sin(c)', color: 'morado' }],
          alt: 'La curva azul del seno y, en rojo, su polinomio de Taylor de grado tres centrado en el punto morado, que se pega a la curva cerca de ese punto y se separa lejos de él.',
        }),
        readouts: [
          { label: r`$f(c) = \sen c$`, expr: 'sin(c)', decimals: 3 },
          { label: r`$f'(c) = \cos c$`, expr: 'cos(c)', decimals: 3 },
          { label: r`Coeficiente de $(x-c)^{3}$: $-\frac{\cos c}{6}$`, expr: '-cos(c)/6', decimals: 4 },
        ],
        prompt: r`Mueve el centro $c$ y observa en qué zona se pegan la curva \azul{azul} y el polinomio \rojo{rojo}.`,
      },
    },

    formulas: [
      r`T_{n}(x) = \sum_{j=0}^{n} \frac{f^{(j)}(a)}{j!}(x - a)^{j}`,
      r`R_{n}(x) = f(x) - T_{n}(x)`,
      r`\left|R_{n}(x)\right| \le \frac{M}{(n+1)!}\,|x - a|^{n+1}, \quad \left|f^{(n+1)}(t)\right| \le M`,
    ],

    mistakes: [
      {
        wrong: r`El polinomio de Taylor de $\sqrt{x}$ de grado 2 en $a = 4$: $2 + \frac{1}{4}x - \frac{1}{64}x^{2}$`,
        right: r`$2 + \frac{1}{4}(x - 4) - \frac{1}{64}(x - 4)^{2}$`,
        why: r`Los términos son potencias de $(x - a)$, no de $x$. Solo cuando $a = 0$ (Maclaurin) coinciden.`,
      },
      {
        wrong: r`Coeficiente del término cuadrático de $\sqrt{x}$ en $a = 4$: $f''(4) = -\frac{1}{32}$`,
        right: r`$\frac{f''(4)}{2!} = -\frac{1}{64}$`,
        why: r`El coeficiente de $(x-a)^{j}$ es $\frac{f^{(j)}(a)}{j!}$. Olvidar el factorial es el error más común al armar el polinomio.`,
      },
      {
        wrong: r`Para $T_{3}$: $\left|R_{3}(x)\right| \le \frac{M}{3!}|x-a|^{3}$ con $M$ cota de $f'''$`,
        right: r`$\left|R_{3}(x)\right| \le \frac{M}{4!}|x-a|^{4}$ con $M$ cota de $f^{(4)}$`,
        why: r`La cota del error de $T_{n}$ usa la derivada de orden $n + 1$, el factorial $(n+1)!$ y el exponente $n + 1$: las tres cosas se mueven juntas.`,
      },
    ],

    realWorld: r`Las calculadoras y los programas obtienen valores de $\sen$, $\ln$ o $e^{x}$ sumando polinomios de Taylor, y la desigualdad de Taylor les dice cuántos términos bastan para garantizar el número de cifras correctas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'aproximar':
        return aproximar(rng, level);
      case 'cota-error':
        return cotaError(rng, level);
      case 'grado-necesario':
        return gradoNecesario(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
