/**
 * Qué es una ecuación diferencial: orden, verificación de soluciones y condiciones iniciales.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, tex, diff, toExpr, evaluate, simplify } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { expEx, expTex, maxResidual, solves, toWork } from './_ecuaciones-diferenciales-a';

const VARIANTS = ['orden', 'verificar-solucion', 'constante', 'valor-inicial'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: orden de una ecuación diferencial                              */
/* -------------------------------------------------------------------------- */

/** Derivada de orden k en notación de primas (k = 0 es la función misma). */
function primeD(dep: string, k: number): string {
  if (k === 0) return dep;
  if (k <= 3) return `${dep}${"'".repeat(k)}`;
  return `${dep}^{(${k})}`;
}

/** Derivada de orden k en notación de Leibniz. */
function leibD(dep: string, ind: string, k: number): string {
  if (k === 0) return dep;
  return k === 1 ? String.raw`\frac{d${dep}}{d${ind}}` : String.raw`\frac{d^{${k}}${dep}}{d${ind}^{${k}}}`;
}

/** Potencia de un término (derivada o función) con paréntesis cuando hace falta. */
function powered(body: string, p: number, isDeriv: boolean): string {
  if (p === 1) return body;
  return isDeriv ? String.raw`\left(${body}\right)^{${p}}` : `${body}^{${p}}`;
}

function orden(rng: Rng, level: Level): Problem {
  const leibniz = level >= 2 && rng.bool(0.6);
  const [dep, ind] = leibniz ? rng.pick([['y', 'x'], ['y', 'x'], ['P', 't'], ['T', 't'], ['s', 't'], ['u', 'x']] as const) : (['y', 'x'] as const);
  const n = level === 1 ? rng.pick([1, 2]) : level === 2 ? rng.pick([1, 2, 3]) : rng.pick([2, 3, 3, 4]);
  const effN = leibniz && n === 4 ? 3 : n;
  const D = (k: number): string => (leibniz ? leibD(dep, ind, k) : primeD(dep, k));

  // Potencia de la derivada más alta: solo en el nivel 3 (aparece el distractor «el exponente»).
  const ph = level === 3 ? rng.pick([1, 2, 3, 3]) : 1;
  // Términos de menor orden (siempre al menos uno).
  const lowerOrders = [...Array(effN).keys()]; // 0 … effN-1
  const chosen = rng.pickN(lowerOrders, Math.min(lowerOrders.length, level === 1 ? 1 : rng.pick([1, 2])));
  if (level === 1 && effN === 2 && chosen[0] === 0 && rng.bool(0.5)) chosen[0] = 1;

  const top: [number, string] = [level === 1 ? rng.pick([1, 1, 2, 3]) : rng.pick([1, 2, 3, -1]), powered(D(effN), ph, true)];
  const lows: [number, string][] = chosen.map((k) => {
    const p = level >= 2 && rng.bool(0.4) ? rng.pick([2, 3]) : 1;
    const c = rng.pick([1, 2, 3, 4, -1, -2, -3]);
    return [c, powered(D(k), p, k > 0)];
  });
  // Un término con un producto de la función por una derivada (nivel 3).
  if (level === 3 && rng.bool(0.4)) lows.push([1, `${dep}${D(rng.pick(lowerOrders.filter((k) => k > 0) .concat([1])))}`]);
  let terms = [top, ...lows];
  terms = level === 1 ? terms : rng.shuffle(terms);
  // El primer término del lado izquierdo no debe ser negativo (más limpio).
  if (terms[0][0] < 0) terms[0] = [-terms[0][0], terms[0][1]];
  const rhs = rng.pick(['0', ind, `${ind}^{2}`, `e^{${ind}}`, String.raw`\sen ${ind}`, `${ind} + 1`]);
  const lhs = fmt.terms(terms.map(([c, b]) => [c, b] as [number, string]));

  const answerOrder = effN;
  const traps: Problem['traps'] = [];
  if (ph > 1) {
    if (ph !== answerOrder) traps.push({
      answer: String(ph),
      message: r`Ese $${ph}$ es el **exponente** de la derivada, no su orden. El orden cuenta cuántas veces se derivó la función.`,
    });
    if (ph * answerOrder !== answerOrder && ph * answerOrder !== ph) {
      traps.push({
        answer: String(ph * answerOrder),
        message: r`El exponente no se multiplica con el orden: el orden es solo el número de derivadas sucesivas de la derivada más alta.`,
      });
    }
  }

  // Derivada de menor orden (≥ 1) para el paso con pregunta; si no hay, la más alta.
  const lowDeriv = chosen.filter((k) => k > 0).sort((a, b) => a - b)[0];
  const askK = lowDeriv ?? effN;
  const orderList = [...new Set([...chosen.filter((k) => k > 0), effN])].sort((a, b) => a - b);
  const listTex = orderList.map((k) => String.raw`\text{orden}\ ${k}: ${D(k)}`).join(r`, \quad `);

  return {
    variant: 'orden',
    statement: r`Determina el orden de la ecuación diferencial $${lhs} = ${rhs}$.`,
    answer: ans.num(answerOrder),
    seconds: level === 1 ? 25 : level === 2 ? 35 : 50,
    traps,
    hints: [
      r`El orden es el de la **derivada más alta** que aparece: busca la que se deriva más veces.`,
      ph > 1 ? r`Un exponente sobre una derivada no cambia su orden: $\left(y'\right)^{2}$ sigue siendo de primer orden.` : r`Fíjate solo en las derivadas (primas o $d$ en el numerador), no en los demás términos.`,
    ],
    solution: [
      step(r`Busca todas las derivadas de la función que aparecen en la ecuación e identifica cuántas veces se deriva en cada una.`, listTex),
      step(
        r`El orden de la ecuación es el **mayor** de esos órdenes. Los exponentes y los coeficientes no cuentan${ph > 1 ? r`: aquí la derivada más alta está elevada a la $${ph}$, pero eso no cambia su orden` : ''}.`,
        r`\text{orden} = ${answerOrder}`,
        { prompt: r`¿De qué orden es la derivada $${D(askK)}$?`, answer: ans.num(askK) },
      ),
      step(r`La ecuación es de **${['', 'primer', 'segundo', 'tercer', 'cuarto'][answerOrder]} orden**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: elegir la función que es solución                              */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  ex: string;
}

interface Fam {
  odeTex: string;
  /** Lado izquierdo y derecho de la ecuación en sintaxis del motor (con y, y1, y2). */
  lhs: string;
  rhs: string;
  order: 1 | 2;
  correct: Cand;
  distractors: Cand[];
  /** Notas sobre el dominio para el enunciado. */
  domainNote?: string;
}

const C = (texS: string, exS: string): Cand => ({ tex: texS, ex: exS });

function famA(rng: Rng): Fam {
  const k = rng.pick([2, 3, 4, -1, -2, -3]);
  const c = rng.pick([1, 2, 3, 5, -2]);
  return {
    odeTex: `y' = ${fmt.coef(k, 'y')}`,
    lhs: 'y1',
    rhs: `(${k})*y`,
    order: 1,
    correct: C(fmt.coef(c, expTex(k)), `${c}*e^(${k}x)`),
    distractors: [
      C(fmt.coef(c, expTex(-k)), `${c}*e^(${-k}x)`),
      C(fmt.coef(k, 'e^{x}'), `${k}*e^x`),
      C(`${fmt.coef(c, expTex(k))} + 1`, `${c}*e^(${k}x) + 1`),
      C(fmt.coef(c, `x^{${Math.abs(k)}}`).replace('x^{1}', 'x'), `${c}*x^${Math.abs(k)}`),
      C(fmt.coef(c * k, 'x'), `${c * k}*x`),
    ],
  };
}

function famB(rng: Rng): Fam {
  const n = rng.pick([2, 3, 4]);
  const c = rng.pick([1, 2, 3, -2]);
  return {
    odeTex: `xy' = ${fmt.coef(n, 'y')}`,
    lhs: 'x*y1',
    rhs: `${n}*y`,
    order: 1,
    domainNote: r`para $x > 0$`,
    correct: C(fmt.coef(c, `x^{${n}}`), `${c}*x^${n}`),
    distractors: [
      C(fmt.coef(c, `x^{${n + 1}}`), `${c}*x^${n + 1}`),
      C(fmt.coef(c, `x^{${n - 1}}`).replace('x^{1}', 'x'), `${c}*x^${n - 1}`),
      C(fmt.coef(c, `e^{${n}x}`), `${c}*e^(${n}x)`),
      C(fmt.coef(c * n, 'x'), `${c * n}*x`),
    ],
  };
}

function famC(rng: Rng, level: Level): Fam {
  const k = rng.pick([2, 3, 4]);
  const a = rng.pick([1, 2, 3]);
  const b = rng.pick([1, 2, -1, -3]);
  const kind = level === 2 ? rng.pick(['sen', 'cos']) : rng.pick(['sen', 'cos', 'mix']);
  const sinT = String.raw`\sen(${k}x)`;
  const cosT = String.raw`\cos(${k}x)`;
  const sinE = `sin(${k}x)`;
  const cosE = `cos(${k}x)`;
  const correct =
    kind === 'sen' ? C(fmt.coef(a, sinT), `${a}*${sinE}`)
    : kind === 'cos' ? C(fmt.coef(a, cosT), `${a}*${cosE}`)
    : C(fmt.terms([[a, cosT], [b, sinT]]), `${a}*${cosE} + (${b})*${sinE}`);
  return {
    odeTex: `y'' + ${fmt.coef(k * k, 'y')} = 0`,
    lhs: 'y2 + ' + `${k * k}*y`,
    rhs: '0',
    order: 2,
    correct,
    distractors: [
      C(fmt.coef(a, String.raw`\sen(${k * k}x)`), `${a}*sin(${k * k}x)`),
      C(fmt.coef(a, `e^{${k}x}`), `${a}*e^(${k}x)`),
      C(fmt.coef(a, String.raw`\sen x`), `${a}*sin(x)`),
      C(`${fmt.coef(a, sinT)} + 1`, `${a}*${sinE} + 1`),
      C(fmt.coef(a, String.raw`\cos(${k * k}x)`), `${a}*cos(${k * k}x)`),
    ],
  };
}

function famD(rng: Rng): Fam {
  const k = rng.pick([2, 3, 4]);
  const a = rng.pick([1, 2, 3]);
  const b = rng.pick([1, 2, -1, -3]);
  const kind = rng.pick(['pos', 'neg', 'mix']);
  const correct =
    kind === 'pos' ? C(fmt.coef(a, `e^{${k}x}`), `${a}*e^(${k}x)`)
    : kind === 'neg' ? C(fmt.coef(a, `e^{-${k}x}`), `${a}*e^(-${k}x)`)
    : C(fmt.terms([[a, `e^{${k}x}`], [b, `e^{-${k}x}`]]), `${a}*e^(${k}x) + (${b})*e^(-${k}x)`);
  return {
    odeTex: `y'' - ${fmt.coef(k * k, 'y')} = 0`,
    lhs: 'y2',
    rhs: `${k * k}*y`,
    order: 2,
    correct,
    distractors: [
      C(fmt.coef(a, String.raw`\sen(${k}x)`), `${a}*sin(${k}x)`),
      C(fmt.coef(a, `e^{${k * k}x}`), `${a}*e^(${k * k}x)`),
      C(fmt.coef(a, `x^{${k}}`), `${a}*x^${k}`),
      C(fmt.coef(a, String.raw`\cos(${k}x)`), `${a}*cos(${k}x)`),
      C(fmt.coef(a, `e^{${k}x}`) + ' + 1', `${a}*e^(${k}x) + 1`),
    ],
  };
}

function famE(rng: Rng): Fam {
  const a = rng.pick([1, 2, 3]);
  const c = rng.pick([1, 2, 3, -1]);
  const gauss = (m: number, sign: string) => `e^{${sign}${m === 1 ? '' : m}x^{2}}`;
  return {
    odeTex: `y' + ${fmt.coef(2 * a, 'xy')} = 0`,
    lhs: 'y1',
    rhs: `-${2 * a}*x*y`,
    order: 1,
    correct: C(fmt.coef(c, gauss(a, '-')), `${c}*e^(-${a}x^2)`),
    distractors: [
      C(fmt.coef(c, gauss(2 * a, '-')), `${c}*e^(-${2 * a}x^2)`),
      C(fmt.coef(c, `e^{-${a === 1 ? '' : a}x}`), `${c}*e^(-${a}x)`),
      C(fmt.coef(c, gauss(a, '')), `${c}*e^(${a}x^2)`),
      C(fmt.coef(c, `x e^{-${a === 1 ? '' : a}x^{2}}`), `${c}*x*e^(-${a}x^2)`),
    ],
  };
}

function famF(rng: Rng): Fam {
  const a = rng.pick([1, 2, 3, -1, -2]);
  const c = rng.pick([1, 2, 3, -1]);
  return {
    odeTex: `y' = ${fmt.terms([[a, 'x'], [1, 'y']])}`,
    lhs: 'y1',
    rhs: `(${a})*x + y`,
    order: 1,
    correct: C(fmt.terms([[c, 'e^{x}'], [-a, 'x'], [-a, '']]), `${c}*e^x - (${a})*x - (${a})`),
    distractors: [
      C(fmt.terms([[c, 'e^{x}'], [a, 'x'], [a, '']]), `${c}*e^x + (${a})*x + (${a})`),
      C(fmt.terms([[c, 'e^{x}'], [-a, 'x']]), `${c}*e^x - (${a})*x`),
      C(fmt.terms([[c, 'e^{x}'], [-a, '']]), `${c}*e^x - (${a})`),
      C(fmt.coef(c, 'e^{x}'), `${c}*e^x`),
    ],
  };
}

function famG(rng: Rng): Fam {
  const a = rng.pick([1, 2, 3]);
  const c = rng.pick([1, 2, 3, 5, 7]);
  const rad = (p: number, q: number) => String.raw`\sqrt{${fmt.terms([[p, 'x^{2}'], [q, '']])}}`;
  return {
    odeTex: `y\\,y' = ${fmt.coef(a, 'x')}`,
    lhs: 'y*y1',
    rhs: `${a}*x`,
    order: 1,
    correct: C(rad(a, c), `sqrt(${a}x^2 + ${c})`),
    distractors: [
      C(rad(2 * a, c), `sqrt(${2 * a}x^2 + ${c})`),
      C(fmt.terms([[a, 'x^{2}'], [c, '']]), `${a}x^2 + ${c}`),
      C(String.raw`\sqrt{${fmt.terms([[a, 'x'], [c, '']])}}`, `sqrt(${a}x + ${c})`),
      C(String.raw`\sqrt{${fmt.terms([[a, 'x^{3}'], [c, '']])}}`, `sqrt(${a}x^3 + ${c})`),
    ],
  };
}

function verificarSolucion(rng: Rng, level: Level): Problem {
  const pool: ((r: Rng, l: Level) => Fam)[] =
    level === 1 ? [famA, famB] : level === 2 ? [famC, famD, famE, famA] : [famE, famF, famG, famC];
  let fam: Fam | undefined;
  let wrong: Cand[] = [];
  for (let i = 0; i < 40; i++) {
    const cand = rng.pick(pool)(rng, level);
    const residual = `(${cand.lhs}) - (${cand.rhs})`;
    if (!solves(residual, cand.correct.ex)) continue;
    const dist = cand.distractors.filter((d) => !solves(residual, d.ex) && d.tex !== cand.correct.tex);
    const uniq: Cand[] = [];
    for (const d of dist) if (!uniq.some((u) => u.tex === d.tex)) uniq.push(d);
    if (uniq.length < 3) continue;
    fam = cand;
    wrong = rng.pickN(uniq, 3);
    break;
  }
  if (!fam) throw new Error('verificar-solucion: no se pudo generar una familia válida');

  const options = [fam.correct, ...wrong].map((c) => r`$y = ${c.tex}$`);
  const residual = `(${fam.lhs}) - (${fam.rhs})`;
  const d1 = toExpr(diff(fam.correct.ex, 'x'));
  const d2 = toExpr(diff(d1, 'x'));

  // Una opción incorrecta para mostrar por qué falla (en un x donde sí se note).
  const bad = wrong[0];
  let xBad = 1;
  for (const x of [1, 2, 0.5, 1.5]) {
    if (maxResidual(residual, bad.ex, [x]) > 1e-3) {
      xBad = x;
      break;
    }
  }
  const dBad1 = toExpr(diff(bad.ex, 'x'));
  const dBad2 = toExpr(diff(dBad1, 'x'));
  const sc = (e: string, x: number): number => evaluate(e, { x });
  const scope = { x: xBad, u: sc(bad.ex, xBad), v: sc(dBad1, xBad), w: sc(dBad2, xBad) };
  const L = evaluate(toWork(fam.lhs), scope);
  const R = evaluate(toWork(fam.rhs), scope);
  const num = (v: number): string => fmt.num(Math.round(v * 1000) / 1000);
  const approx = (v: number): string => (Number.isInteger(v) ? '' : 'aproximadamente ');

  const dMath = fam.order === 1 ? r`y' = ${tex(simplify(d1))}` : r`y' = ${tex(simplify(d1))}, \qquad y'' = ${tex(simplify(d2))}`;
  const subst = (s: string): string => s.replace(/\by2\b/g, `(${d2})`).replace(/\by1\b/g, `(${d1})`).replace(/\by\b/g, `(${fam.correct.ex})`);
  const lhsTex = tex(simplify(subst(fam.lhs)));
  const rhsTex = tex(simplify(subst(fam.rhs)));

  return {
    variant: 'verificar-solucion',
    statement: r`¿Cuál de las siguientes funciones es solución de la ecuación diferencial $${fam.odeTex}$${fam.domainNote ? ` (${fam.domainNote})` : ''}?`,
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Una función es solución si, al sustituirla junto con sus derivadas en la ecuación, los dos lados quedan **iguales para todo $x$**.`,
      fam.order === 1 ? r`Deriva una opción, sustituye $y$ y $y'$ en la ecuación y revisa si se cumple.` : r`Esta ecuación es de segundo orden: necesitas $y'$ y $y''$ de cada candidata.`,
    ],
    solution: [
      step(
        r`Una función es solución si al sustituirla (a ella y a sus derivadas) en la ecuación se obtiene una igualdad verdadera para todo $x$. Hay que probar las candidatas.`,
      ),
      step(
        r`Deriva la candidata $y = ${fam.correct.tex}$ ${fam.order === 1 ? 'una vez' : 'dos veces'}.`,
        dMath,
        { prompt: r`¿Cuánto vale $y'$ para $y = ${fam.correct.tex}$?`, answer: ans.expr(d1, { vars: ['x'] }) },
      ),
      step(
        r`Sustituye $y$${fam.order === 1 ? r` y $y'$` : r`, $y'$ y $y''$`} en la ecuación $${fam.odeTex}$ y simplifica: los dos lados coinciden para todo $x$, así que **sí es solución**.`,
        r`\text{izquierdo: } ${lhsTex} \qquad \text{derecho: } ${rhsTex}`,
      ),
      step(
        r`Las otras no sirven: por ejemplo, con $y = ${bad.tex}$ y $x = ${xBad}$ el lado izquierdo de la ecuación vale ${approx(L)}$${num(L)}$ y el derecho vale ${approx(R)}$${num(R)}$; no coinciden.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: hallar la constante que hace que una función sea solución       */
/* -------------------------------------------------------------------------- */

function constante(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const b = rng.pick([2, 3, 4, 5, -2, -3, -4]);
    const k = -b;
    return {
      variant: 'constante',
      statement: r`Halla el valor de $k$ para que $y = e^{kx}$ sea solución de la ecuación diferencial $${fmt.terms([[1, "y'"], [b, 'y']])} = 0$.`,
      answer: ans.num(k),
      oracle: { kind: 'roots', lhs: `k + (${b})`, rhs: '0', var: 'k' },
      seconds: 60,
      hints: [r`Calcula $y'$ para $y = e^{kx}$ (regla de la cadena) y sustituye ambas en la ecuación.`, r`Al final podrás sacar $e^{kx}$ como factor común; recuerda que $e^{kx}$ nunca vale $0$.`],
      solution: [
        step(r`Deriva $y = e^{kx}$ con la regla de la cadena.`, r`y' = k\,e^{kx}`, { prompt: r`¿Cuánto vale $y'$? (usa $k$)`, answer: ans.expr('k*e^(k*x)', { vars: ['k', 'x'] }) }),
        step(r`Sustituye $y$ y $y'$ en la ecuación.`, r`${fmt.terms([[1, r`k\,e^{kx}`], [b, `e^{kx}`]])} = 0`),
        step(r`Saca $e^{kx}$ como factor común. Como $e^{kx} \neq 0$ para todo $x$, el otro factor debe ser $0$.`, r`e^{kx}\left(${fmt.linear(1, b, 'k')}\right) = 0 \;\Rightarrow\; ${fmt.linear(1, b, 'k')} = 0`),
        step(r`Despeja $k$.`, r`k = ${k}`),
      ],
    };
  }
  if (level === 2) {
    const m = rng.pick([2, 3, 4, 5]);
    return {
      variant: 'constante',
      statement: r`Halla todos los valores de $k$ para los que $y = \sen(kx)$ es solución no trivial (con $k \neq 0$, para que $y$ no sea la función cero) de $y'' + ${m * m}y = 0$. Si hay dos, sepáralos con comas.`,
      answer: ans.set([m, -m], { label: 'k' }),
      oracle: { kind: 'roots', lhs: `k^2 - ${m * m}`, rhs: '0', var: 'k' },
      seconds: 80,
      hints: [r`Deriva dos veces: $y' = k\cos(kx)$ y luego $y''$.`, r`Al sustituir queda un factor $\sen(kx)$ común; el otro factor es una ecuación en $k$ con **dos** soluciones.`],
      solution: [
        step(r`Deriva dos veces $y = \sen(kx)$ con la regla de la cadena.`, r`y' = k\cos(kx), \qquad y'' = -k^{2}\sen(kx)`, { prompt: r`¿Cuánto vale $y''$? (usa $k$)`, answer: ans.expr('-k^2*sin(k*x)', { vars: ['k', 'x'] }) }),
        step(r`Sustituye en la ecuación.`, r`-k^{2}\sen(kx) + ${m * m}\sen(kx) = 0`),
        step(r`Saca $\sen(kx)$ como factor común. La igualdad debe valer para todo $x$, así que el factor que queda debe ser $0$.`, r`\left(${m * m} - k^{2}\right)\sen(kx) = 0 \;\Rightarrow\; k^{2} = ${m * m}`),
        step(r`Toma la raíz en ambos signos.`, r`k = ${m} \quad\text{o}\quad k = ${-m}`),
      ],
    };
  }
  // Nivel 3: y = x^k en una ecuación de Cauchy-Euler con raíces enteras distintas y no nulas.
  let p = 1;
  let q = 2;
  for (let i = 0; i < 100; i++) {
    p = rng.int(-3, 5);
    q = rng.int(-3, 5);
    if (p !== 0 && q !== 0 && p !== q) break;
  }
  const b = p + q - 1;
  const c = p * q;
  const stmtOde = fmt.terms([[1, "x^{2}y''"], [-b, "xy'"], [c, 'y']]);
  return {
    variant: 'constante',
    statement: r`Halla todos los valores de $k$ para los que $y = x^{k}$ es solución de $${stmtOde} = 0$ en $x > 0$. Si hay dos, sepáralos con comas.`,
    answer: ans.set([p, q], { label: 'k' }),
    oracle: { kind: 'roots', lhs: `k*(k-1) - (${b})*k + (${c})`, rhs: '0', var: 'k' },
    seconds: 150,
    calc: false,
    hints: [r`Deriva dos veces: $y' = kx^{k-1}$ y $y'' = k(k-1)x^{k-2}$. Fíjate en que $x^{2}y''$, $xy'$ y $y$ quedan todas como múltiplos de $x^{k}$.`, r`Saca $x^{k}$ como factor común y resuelve la ecuación cuadrática en $k$.`],
    solution: [
      step(r`Deriva dos veces $y = x^{k}$.`, r`y' = kx^{k-1}, \qquad y'' = k(k-1)x^{k-2}`, { prompt: r`¿Cuánto vale $x^{2}y''$? (usa $k$)`, answer: ans.expr('k*(k-1)*x^k', { vars: ['k', 'x'], domain: { x: [0.5, 3], k: [-2, 4] } }) }),
      step(r`Sustituye. Las potencias de $x$ se juntan: $x^{2}\cdot x^{k-2} = x^{k}$ y $x\cdot x^{k-1} = x^{k}$.`, r`${fmt.terms([[1, 'k(k-1)x^{k}'], [-b, 'kx^{k}'], [c, 'x^{k}']])} = 0`),
      step(r`Saca $x^{k}$ como factor común. Como $x^{k} \neq 0$ en $x > 0$, queda una ecuación cuadrática en $k$.`, r`${fmt.terms([[1, 'k^{2}'], [-(b + 1), 'k'], [c, '']])} = 0`),
      step(r`Factoriza y resuelve.`, r`(k ${fmt.signed(-p)})(k ${fmt.signed(-q)}) = 0 \;\Rightarrow\; k = ${p} \ \text{o}\ k = ${q}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: solución particular a partir de la familia de soluciones        */
/* -------------------------------------------------------------------------- */

function valorInicial(rng: Rng, level: Level): Problem {
  type Spec = { fam: 'exp' | 'poly' | 'pot' | 'lineal' };
  const fam: Spec['fam'] = level === 1 ? rng.pick(['exp', 'poly']) : level === 2 ? rng.pick(['exp', 'pot', 'poly']) : rng.pick(['lineal', 'exp', 'pot']);

  if (fam === 'exp') {
    const k = rng.pick(level === 1 ? [1, 2, 3, -1, -2] : [2, 3, -1, -2, -3]);
    const x0 = level === 1 ? 0 : rng.pick([1, 2, -1]);
    const y0 = rng.pick([2, 3, 4, 5, -2, -3]);
    const kTex = fmt.coef(k, 'x');
    const eN = (n: number): string => (n === 1 ? 'e' : `e^{${n}}`);
    const inner = `x ${x0 > 0 ? '-' : '+'} ${Math.abs(x0)}`;
    const sol = x0 === 0 ? `${y0}*${expEx(k)}` : `${y0}*e^(${k === 1 ? '' : k === -1 ? '-' : `${k}*`}(${inner}))`;
    const C = x0 === 0 ? String(y0) : `${y0}*e^(${-k * x0})`;
    return {
      variant: 'valor-inicial',
      statement: r`Para cualquier constante $C$, la función $y = Ce^{${kTex}}$ es solución de $y' = ${fmt.coef(k, 'y')}$. Halla la solución que cumple $y(${x0}) = ${y0}$.`,
      answer: ans.expr(sol, { vars: ['x'] }),
      oracle: { kind: 'ode', residual: `y1 - (${k})*y`, order: 1, initial: [{ x: x0, order: 0, value: y0 }] },
      seconds: level === 1 ? 60 : 110,
      hints: [r`Sustituye $x = ${x0}$ y $y = ${y0}$ en la familia $y = Ce^{${kTex}}$ y despeja $C$.`, x0 === 0 ? r`Recuerda que $e^{0} = 1$.` : r`Obtendrás $C$ con una exponencial; déjala así, sin aproximar.`],
      solution: [
        step(r`Impón la condición inicial en la familia: cuando $x = ${x0}$, $y$ debe valer $${y0}$.`, x0 === 0 ? r`${y0} = C\,e^{0}` : r`${y0} = C\,${eN(k * x0)}`),
        step(
          r`Despeja $C$${x0 === 0 ? ' (con $e^{0} = 1$)' : ''}.`,
          x0 === 0 ? r`C = ${y0}` : r`C = ${fmt.coef(y0, eN(-k * x0))}`,
          { prompt: r`¿Cuánto vale $C$?`, answer: ans.expr(C) },
        ),
        step(
          x0 === 0 ? r`Sustituye $C$ en la familia.` : r`Sustituye $C$ en la familia y junta las exponenciales: $e^{a}e^{b} = e^{a+b}$.`,
          x0 === 0 ? r`y = ${fmt.coef(y0, `e^{${kTex}}`)}` : r`y = ${fmt.coef(y0, eN(-k * x0))}\,e^{${kTex}} = ${fmt.coef(y0, `e^{${fmt.coef(k, `(x ${fmt.signed(-x0)})`)}}`)}`,
        ),
      ],
    };
  }

  if (fam === 'poly') {
    const a = rng.pick([1, 2, 3, -1, -2]);
    const x0 = rng.pick(level === 1 ? [1, 2, 3] : [1, 2, -1, -2]);
    const y0 = rng.int(-5, 6);
    const C0 = y0 - a * x0 * x0;
    const sol = fmt.terms([[a, 'x^{2}'], [C0, '']]);
    return {
      variant: 'valor-inicial',
      statement: r`Para cualquier constante $C$, la función $y = ${fmt.terms([[a, 'x^{2}'], [1, 'C']])}$ es solución de $y' = ${fmt.coef(2 * a, 'x')}$. Halla la solución que cumple $y(${x0}) = ${y0}$.`,
      answer: ans.expr(ex.terms([[a, 'x^2'], [C0, '']]), { vars: ['x'] }),
      oracle: { kind: 'ode', residual: `y1 - ${2 * a}*x`, order: 1, initial: [{ x: x0, order: 0, value: y0 }] },
      seconds: 55,
      hints: [r`Sustituye $x = ${x0}$ y $y = ${y0}$ en la familia y despeja $C$.`],
      solution: [
        step(r`Impón la condición inicial: cuando $x = ${x0}$, $y = ${y0}$.`, r`${y0} = ${fmt.coef(a, `${fmt.paren(x0)}^{2}`)} + C`),
        step(r`Despeja $C$.`, r`C = ${y0} - ${fmt.paren(a * x0 * x0)} = ${C0}`, { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(C0) }),
        step(r`Sustituye $C$ en la familia.`, r`y = ${sol}`),
      ],
    };
  }

  if (fam === 'pot') {
    const n = rng.pick([2, 3]);
    const x0 = rng.pick([2, 3]);
    const c = rng.pick([2, 3, -1, -2, 4]);
    const y0 = c * x0 ** n;
    return {
      variant: 'valor-inicial',
      statement: r`Para cualquier constante $C$ y $x > 0$, la función $y = Cx^{${n}}$ es solución de $xy' = ${fmt.coef(n, 'y')}$. Halla la solución que cumple $y(${x0}) = ${y0}$.`,
      answer: ans.expr(ex.coef(c, `x^${n}`), { vars: ["x"] }),
      oracle: { kind: 'ode', residual: `x*y1 - ${n}*y`, order: 1, initial: [{ x: x0, order: 0, value: y0 }] },
      seconds: 60,
      hints: [r`Sustituye $x = ${x0}$ y $y = ${y0}$ en $y = Cx^{${n}}$ y despeja $C$.`],
      solution: [
        step(r`Impón la condición inicial: cuando $x = ${x0}$, $y = ${y0}$.`, r`${y0} = C\cdot ${x0}^{${n}} = ${x0 ** n}\,C`),
        step(r`Divide entre $${x0 ** n}$ para despejar $C$.`, r`C = \frac{${y0}}{${x0 ** n}} = ${c}`, { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(c) }),
        step(r`Sustituye $C$ en la familia.`, r`y = ${fmt.coef(c, `x^{${n}}`)}`),
      ],
    };
  }

  // lineal: y' = a x + y, familia y = C e^x - a x - a, y(0) = y0.
  const a = rng.pick([1, 2, 3, -1, -2]);
  let y0 = rng.int(-4, 5);
  if (y0 === -a) y0 = a + 3;
  const Cc = y0 + a;
  return {
    variant: 'valor-inicial',
    statement: r`Para cualquier constante $C$, la función $y = ${fmt.terms([[1, 'Ce^{x}'], [-a, 'x'], [-a, '']])}$ es solución de $y' = ${fmt.terms([[a, 'x'], [1, 'y']])}$. Halla la solución que cumple $y(0) = ${y0}$.`,
    answer: ans.expr(ex.terms([[Cc, "e^x"], [-a, "x"], [-a, ""]]), { vars: ["x"] }),
    oracle: { kind: 'ode', residual: `y1 - (${a})*x - y`, order: 1, initial: [{ x: 0, order: 0, value: y0 }] },
    seconds: 80,
    hints: [r`Sustituye $x = 0$ y $y = ${y0}$ en la familia; recuerda que $e^{0} = 1$.`],
    solution: [
      step(r`Impón la condición inicial: cuando $x = 0$, $y = ${y0}$.`, r`${y0} = C\,e^{0} ${fmt.signed(-a)}\cdot 0 ${fmt.signed(-a)} = C ${fmt.signed(-a)}`),
      step(r`Despeja $C$.`, r`C = ${y0} ${fmt.signed(a)} = ${Cc}`, { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(Cc) }),
      step(r`Sustituye $C$ en la familia.`, r`y = ${fmt.terms([[Cc, 'e^{x}'], [-a, 'x'], [-a, '']])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/concepto-edo',

  lesson: {
    intro: r`Una **ecuación diferencial** es una ecuación cuya incógnita es una función y que relaciona esa función con sus derivadas. Resolverla es encontrar las funciones que la cumplen. Su **orden** es el de la derivada más alta que aparece, y una función es **solución** si, al sustituirla junto con sus derivadas, la ecuación se vuelve verdadera para todo $x$ del dominio.`,

    visual: {
      text: r`La ecuación $y' = y$ dice: «en cada punto, la pendiente de la curva es igual a su altura». Las tres curvas de la figura la cumplen: la \azul{azul} es $y = \azul{e^{x}}$, la \verde{verde} es $y = \verde{2e^{x}}$ y la \naranja{naranja} es $y = \naranja{-e^{x}}$. Una sola ecuación tiene **toda una familia** de soluciones, $y = Ce^{x}$, una por cada valor de la constante $C$. Una **condición inicial**, como pasar por el punto \rojo{rojo} $(0, 2)$, elige una sola curva de la familia.

En la tabla, la derivada más alta de cada ecuación está pintada de color: ese color marca el **orden**. Fíjate en que el exponente de la tercera no cambia el orden.`,
      figures: [
        {
          figure: graph({
            x: [-2, 1.6],
            y: [-5, 8],
            fns: [
              { expr: 'e^x', color: 'azul' },
              { expr: '2e^x', color: 'verde' },
              { expr: '-e^x', color: 'naranja' },
            ],
            points: [{ x: 0, y: 2, color: 'rojo', label: r`(0, 2)` }],
            alt: `Tres curvas exponenciales que suben hacia la derecha: una azul que pasa por uno en el eje vertical, una verde que pasa por dos y una naranja reflejada hacia abajo que pasa por menos uno. Un punto rojo marca el dos en el eje vertical, sobre la curva verde.`,
          }),
          caption: r`Las curvas $y = Ce^{x}$ son soluciones de $y' = y$: \azul{$C = 1$}, \verde{$C = 2$}, \naranja{$C = -1$}. La condición $y(0) = 2$ elige la \verde{verde}.`,
        },
        {
          figure: table({
            headers: [r`Ecuación`, r`Derivada más alta`, r`Orden`],
            rows: [
              [r`$\azul{y'} + 2y = x$`, r`$\azul{y'}$`, r`1`],
              [r`$\rojo{y''} - 4y = 0$`, r`$\rojo{y''}$`, r`2`],
              [r`$\verde{\left(y'\right)^{3}} + y = 0$`, r`$\verde{y'}$ (elevada al cubo)`, r`1`],
            ],
            alt: `Tabla con tres ecuaciones diferenciales, su derivada más alta y su orden: la primera y la tercera son de orden uno y la segunda de orden dos.`,
          }),
          caption: r`El orden es el de la derivada más alta; el exponente de la tercera ecuación no lo cambia.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación diferencial es un acertijo donde lo que buscas no es un número, sino una función entera. La ecuación te da una pista sobre cómo cambia esa función: la relaciona con su rapidez de cambio, es decir, con sus derivadas. ' +
        'Por ejemplo: la rapidez con que crece una población es igual a la propia población. ' +
        'Lo primero es ponerle nombre a la ecuación. El orden es el de la derivada más alta que aparece. Si solo hay primeras derivadas, es de primer orden; si aparece una segunda derivada, es de segundo orden. ' +
        'Ojo: el orden cuenta cuántas veces se derivó, no la potencia. Una primera derivada elevada al cubo sigue siendo de primer orden. ' +
        'Para comprobar si una función es solución, no tienes que resolver nada: la pruebas. Calculas sus derivadas, las sustituyes en la ecuación y revisas que los dos lados queden iguales para todos los valores de equis. Si falla un solo valor, no es solución. ' +
        'Una ecuación suele tener muchas soluciones, una familia entera, y una condición inicial escoge una de ellas.',
      mnemonic: 'El orden es la derivada más alta, no la potencia más alta.',
      selfTalk: '¿Cómo le explicarías a un amigo qué significa que una función sea solución de una ecuación diferencial y cómo lo comprobarías?',
    },

    reading: {
      text: r`**Definición.** Una *ecuación diferencial ordinaria* (EDO) es una ecuación que relaciona una variable independiente $x$, una función desconocida $y = y(x)$ y una o más de sus derivadas $y', y'', \dots$

El **orden** de una EDO es el orden de la derivada más alta que aparece en ella. Por ejemplo, $y' + 2y = x$ es de primer orden y $y'' - 4y = 0$ es de segundo orden.

Una función $y = \varphi(x)$ es **solución** en un intervalo $I$ si es derivable las veces necesarias y, al sustituir $y$, $y'$, $y''$, … por $\varphi$, $\varphi'$, $\varphi''$, … la ecuación se cumple para **todo** $x \in I$.

**Procedimiento para verificar una solución.**

1. Calcula las derivadas de la función candidata hasta el orden de la ecuación.
2. Sustituye $y$ y sus derivadas en el lado izquierdo y en el derecho.
3. Simplifica. Si ambos lados son idénticos para todo $x$ del intervalo, es solución; si no, no lo es.

**Notas.**

- El orden se lee de la derivada más alta; el exponente de una derivada (en $(y')^{3} + y = 0$) no cambia el orden.
- Una EDO suele tener una **familia** de soluciones que depende de constantes arbitrarias (una por cada orden). Una **condición inicial** $y(x_0) = y_0$ fija una solución particular.
- Para comprobar una solución no se resuelve la ecuación: se sustituye. Que se cumpla en un solo punto no basta.`,
      terms: [
        { term: 'Ecuación diferencial', def: r`Ecuación que relaciona una función desconocida con una o más de sus derivadas.` },
        { term: 'Orden', def: r`Orden de la derivada más alta que aparece en la ecuación.` },
        { term: 'Solución', def: r`Función que, sustituida con sus derivadas, convierte la ecuación en una igualdad verdadera en todo un intervalo.` },
        { term: 'Condición inicial', def: r`Valor $y(x_0) = y_0$ que selecciona una solución particular dentro de la familia de soluciones.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $c$ y $k$: la curva es $y = ce^{kx}$, solución de $y' = ky$. Primero deja $k = 1$ y recorre varios valores de $c$: ¿cómo cambia la curva? Luego fija $c = 2$ y cambia $k$ a valores positivos, cero y negativos. **Predice** antes de mover. Mira las lecturas: calcula $y(0)$ y $y'(0)$ y comprueba que $y'(0)$ es siempre $k$ veces $y(0)$. Después busca los valores de $c$ y $k$ para que la curva pase por $(0, 2)$ y baje hacia la derecha. ¿Cuántas curvas distintas pasan por $(0, 2)$ si $k$ está fijo?`,
      explore: {
        params: [
          { name: 'c', label: 'c', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: -1.5, max: 1.5, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 2],
          y: [-6, 6],
          fns: [{ expr: 'c*e^(k*x)', color: 'azul' }],
          points: [{ x: 0, y: 'c', color: 'rojo' }],
          alt: `Curva exponencial azul y igual a c por e elevado a k por x, con un punto rojo sobre el eje vertical a la altura c.`,
        }),
        readouts: [
          { label: r`$y(0)$`, expr: 'c', decimals: 1 },
          { label: r`$y'(0) = k\,y(0)$`, expr: 'k*c', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} cumple $y' = ky$. El punto \rojo{rojo} es $(0, y(0))$: cambia $c$ y observa cómo cambia la solución sin cambiar la ecuación.`,
      },
    },

    formulas: [
      r`\text{orden} = \text{orden de la derivada más alta}`,
      r`y' = ky \;\Longrightarrow\; y = Ce^{kx}`,
      r`y = \varphi(x) \text{ es solución} \iff \text{la ecuación se cumple al sustituir } \varphi, \varphi', \varphi'' \text{ para todo } x`,
    ],

    mistakes: [
      {
        wrong: r`$\left(y'\right)^{3} + y = x$ es de orden $3$.`,
        right: r`Es de orden $1$.`,
        why: r`El $3$ es un **exponente**, no el número de derivadas. El orden solo cuenta cuántas veces se deriva $y$: aquí una sola vez.`,
      },
      {
        wrong: r`$y = x^{2}$ es solución de $y' = y$ porque en $x = 2$ ambos lados valen $4$.`,
        right: r`No es solución: en $x = 1$ se tiene $y' = 2 \neq 1 = y$.`,
        why: r`Una solución debe cumplir la ecuación en **todos** los puntos del intervalo, no en uno solo. Sustituye siempre con $x$ general y simplifica.`,
      },
      {
        wrong: r`Para $y = e^{2x}$: $y' = e^{2x}$.`,
        right: r`$y' = 2e^{2x}$.`,
        why: r`Se olvidó la regla de la cadena: hay que multiplicar por la derivada del exponente $2x$. Un error aquí hace que una solución parezca no serlo (o al revés).`,
      },
    ],

    realWorld: r`Casi todo modelo del mundo físico se escribe como ecuación diferencial: el enfriamiento de un café, el crecimiento de una población, la caída de un cuerpo o la corriente en un circuito. Comprobar una solución sustituyéndola es la prueba que usan ingenieros y científicos para validar un modelo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['orden', 'verificar-solucion', 'constante', 'valor-inicial'] : [...VARIANTS]);
    switch (v) {
      case 'verificar-solucion':
        return verificarSolucion(rng, level);
      case 'constante':
        return constante(rng, level);
      case 'valor-inicial':
        return valorInicial(rng, level);
      default:
        return orden(rng, level);
    }
  },
});
