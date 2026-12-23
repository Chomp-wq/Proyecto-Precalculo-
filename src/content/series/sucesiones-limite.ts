/**
 * Límite de una sucesión: decidir si converge y hallar su límite (cocientes de polinomios,
 * diferencias de raíces, crecimientos relativos con L'Hôpital y clasificación de comportamientos).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['racional', 'raices', 'crecimiento', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

const NOTE_INF = r`Si la sucesión diverge a infinito, escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»). Si el límite es una fracción, simplifícala.`;
const NOTE_FRAC = r`Escribe el límite como entero o como fracción simplificada.`;

/** Respuesta finita (entero o fracción irreducible). */
const finite = (f: Frac): SimpleAnswer => ans.frac(f);

/** Un término de un polinomio ya dividido entre n^m, en LaTeX (sin signo). */
function dividedTerm(abs: number, k: number): string {
  if (k > 0) return `${abs === 1 ? '' : abs}n${k === 1 ? '' : `^{${k}}`}`;
  if (k === 0) return `${abs}`;
  return r`\frac{${abs}}{n${k === -1 ? '' : `^{${-k}}`}}`;
}

/** Polinomio en n dividido término a término entre n^m: `2 + \frac{3}{n} - \frac{5}{n^{2}}`. */
function dividedTex(p: Poly, m: number): string {
  let out = '';
  for (let j = p.degree; j >= 0; j--) {
    const c = p.coef(j).toNumber();
    if (c === 0) continue;
    const body = dividedTerm(Math.abs(c), j - m);
    if (out === '') out = c < 0 ? `-${body}` : body;
    else out += c < 0 ? ` - ${body}` : ` + ${body}`;
  }
  return out;
}

/** `n` o `n^{m}` (sin exponente 1). */
const powN = (m: number): string => (m === 1 ? 'n' : `n^{${m}}`);

/** ¿El polinomio es positivo para n = 1, 2, …, 80? */
function positiveOnN(p: Poly): boolean {
  for (let n = 1; n <= 80; n++) if (p.evalNum(n) <= 0) return false;
  return true;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cociente de polinomios                                         */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  const shapes: [number, number][] =
    level === 1 ? [[1, 1]] : level === 2 ? [[2, 2], [1, 2], [2, 3], [3, 3], [2, 2]] : [[2, 2], [3, 3], [2, 1], [3, 2], [3, 3], [2, 2]];
  const [dn, dd] = rng.pick(shapes);

  let N = Poly.of(1, 1);
  let D = Poly.of(1, 1);
  for (let i = 0; i < 200; i++) {
    const leadN = level === 1 ? rng.intNZ(-6, 6, [1]) : rng.intNZ(-6, 6);
    const leadD = rng.int(1, level === 1 ? 4 : 5);
    const cn: number[] = [leadN];
    for (let k = 1; k <= dn; k++) cn.push(rng.int(level === 1 ? -6 : -5, 6));
    const cd: number[] = [leadD];
    for (let k = 1; k <= dd; k++) cd.push(rng.int(level === 1 ? 0 : -3, 6));
    N = Poly.of(...cn);
    D = Poly.of(...cd);
    if (!positiveOnN(D)) continue;
    if (dn === dd && leadN === leadD && level === 1) continue;
    // Evita que el término de abajo domine solo por tener ceros en medio de forma trivial.
    if (dn === dd && cn.slice(1).every((c) => c === 0) && cd.slice(1).every((c) => c === 0)) continue;
    break;
  }

  const m = dd;
  const a = N.lead.toNumber();
  const c = D.lead.toNumber();
  const kind: 'igual' | 'menor' | 'mayor' = dn === dd ? 'igual' : dn < dd ? 'menor' : 'mayor';
  const L = kind === 'igual' ? F(a, c) : F(0);
  const answer: SimpleAnswer = kind === 'mayor' ? ans.special(a > 0 ? 'inf' : '-inf') : finite(L);
  const fTex = r`\frac{${N.toLatex('n')}}{${D.toLatex('n')}}`;
  const note = kind === 'mayor' ? NOTE_INF : NOTE_FRAC;
  const nDiv = dividedTex(N, m);
  const dDiv = dividedTex(D, m);

  const solution: SolutionStep[] = [
    step(
      r`El mayor exponente de $n$ en el denominador es $${m}$. Divide numerador y denominador entre $${powN(m)}$ (con $n > 0$ no cambia el valor) para que cada término quede como un número, una potencia positiva de $n$ o una fracción con $n$ abajo.`,
      dDiv === '1' ? r`a_n = ${nDiv}` : r`a_n = \frac{${nDiv}}{${dDiv}}`,
      { prompt: r`¿Cuál es el mayor exponente de $n$ en el denominador?`, answer: ans.num(m) },
    ),
    step(
      r`Cuando $n \to \infty$, toda fracción de la forma $\frac{c}{n^{k}}$ con $k > 0$ tiende a $0$.`,
      r`\lim_{n \to \infty} \frac{c}{n^{k}} = 0`,
    ),
    kind === 'mayor'
      ? step(
          r`En el denominador solo sobrevive el término constante $${c}$, que es positivo. En el numerador manda el término de mayor grado, $${fmt.coef(a, `n${dn - m === 1 ? '' : `^{${dn - m}}`}`)}$, que tiende a ${a > 0 ? '$\\infty$' : '$-\\infty$'}.`,
          r`\lim_{n \to \infty} a_n = ${a > 0 ? r`\infty` : r`-\infty`}`,
        )
      : step(
          kind === 'igual'
            ? r`En el numerador sobrevive solo el término constante $${a}$ y en el denominador solo $${c}$. Aplica el límite de un cociente (el del denominador no es cero).`
            : r`En el numerador sobrevive un término que tiende a $0$ y en el denominador queda la constante $${c}$, distinta de cero: el cociente tiende a $0$.`,
          kind === 'igual'
            ? c === 1
              ? r`\lim_{n \to \infty} a_n = ${a}`
              : r`\lim_{n \to \infty} a_n = \frac{${a}}{${c}} = ${fmt.num(L)}`
            : c === 1
              ? r`\lim_{n \to \infty} a_n = 0`
              : r`\lim_{n \to \infty} a_n = \frac{0}{${c}} = 0`,
        ),
    step(
      kind === 'mayor'
        ? r`La sucesión **diverge**: crece sin cota (con el signo del coeficiente principal).`
        : r`La sucesión **converge** a $${fmt.num(L)}$.`,
    ),
  ];

  return {
    variant: 'racional',
    statement: r`Calcula $\lim_{n \to \infty} a_n$ para $a_n = ${fTex}$. ${note}`,
    answer,
    oracle: { kind: 'limit', f: `(${N.toExpr('n')})/(${D.toExpr('n')})`, var: 'n', at: 'inf' },
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`Es un cociente de polinomios en $n$. Compara los grados: divide numerador y denominador entre la mayor potencia de $n$ que aparece en el denominador.`,
      kind === 'mayor'
        ? r`Si el numerador tiene mayor grado que el denominador, la fracción crece sin límite: decide el signo con los coeficientes principales.`
        : r`Después de dividir, todo término con $n$ en el denominador tiende a $0$. Mira qué queda arriba y abajo.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: raíces                                                         */
/* -------------------------------------------------------------------------- */

function raices(rng: Rng, level: Level): Problem {
  if (level === 1) return raizCociente(rng);
  return raizDiferencia(rng, level);
}

/** √(k²n² + b)/(c n + d)  →  k/c. */
function raizCociente(rng: Rng): Problem {
  let k = 1, c = 2;
  for (let i = 0; i < 50; i++) {
    k = rng.int(1, 3);
    c = rng.int(2, 4);
    if (k !== c) break;
  }
  const b = rng.intNZ(-3, 8);
  const d = rng.int(0, 5);
  const rad = Poly.of(k * k, 0, b);
  const den = Poly.of(c, d);
  const L = F(k, c);
  return {
    variant: 'raices',
    statement: r`Calcula $\lim_{n \to \infty} a_n$ para $a_n = \dfrac{\sqrt{${rad.toLatex('n')}}}{${den.toLatex('n')}}$. ${NOTE_FRAC}`,
    answer: finite(L),
    oracle: { kind: 'limit', f: `sqrt(${rad.toExpr('n')})/(${den.toExpr('n')})`, var: 'n', at: 'inf' },
    seconds: 70,
    hints: [
      r`Divide numerador y denominador entre $n$. Dentro de la raíz, eso equivale a dividir entre $n^{2}$, porque $n = \sqrt{n^{2}}$ para $n > 0$.`,
      r`Cuando $n \to \infty$, los términos con $n$ en el denominador tienden a $0$.`,
    ],
    solution: [
      step(
        r`Divide numerador y denominador entre $n$. Como $n > 0$, $\frac{\sqrt{u}}{n} = \sqrt{\frac{u}{n^{2}}}$, así que dentro de la raíz todo se divide entre $n^{2}$.`,
        r`a_n = \frac{\sqrt{${dividedTex(rad, 2)}}}{${dividedTex(den, 1)}}`,
      ),
      step(
        r`Los términos con $n$ en el denominador tienden a $0$. Dentro de la raíz queda $${k * k}$; abajo queda $${c}$.`,
        r`\lim_{n \to \infty} a_n = \frac{\sqrt{${k * k}}}{${c}}`,
        { prompt: r`¿Cuánto vale $\sqrt{${k * k}}$?`, answer: ans.num(k) },
      ),
      step(r`Simplifica. La raíz es continua, por eso podemos pasar el límite dentro de ella.`, r`\lim_{n \to \infty} a_n = ${gcd(k, c) === 1 && c !== 1 ? r`\frac{${k}}{${c}}` : r`\frac{${k}}{${c}} = ${fmt.num(L)}`}`),
    ],
  };
}

/** √(a²n² + p n + s) − √(a²n² + q n + t)  →  (p − q)/(2a), o con a n en lugar de la segunda raíz. */
function raizDiferencia(rng: Rng, level: Level): Problem {
  const a = level === 2 ? 1 : rng.pick([1, 2, 3]);
  const twoRoots = level === 3 && rng.bool(0.5);
  let p = 1, s = 0, q = 0, t = 0;
  for (let i = 0; i < 100; i++) {
    p = rng.intNZ(-9, 9);
    s = rng.int(-3, 6);
    q = twoRoots ? rng.int(-9, 9) : 0;
    t = twoRoots ? rng.int(-3, 6) : 0;
    if (twoRoots && q === p) continue;
    if (!positiveOnN(Poly.of(a * a, p, s))) continue;
    if (twoRoots && !positiveOnN(Poly.of(a * a, q, t))) continue;
    if (level === 2 && s === 0 && rng.bool(0.4)) continue;
    break;
  }
  const u = Poly.of(a * a, p, s);
  const v = Poly.of(a * a, q, t);
  const uTex = r`\sqrt{${u.toLatex('n')}}`;
  const vTex = twoRoots ? r`\sqrt{${v.toLatex('n')}}` : fmt.coef(a, 'n');
  const uExpr = `sqrt(${u.toExpr('n')})`;
  const vExpr = twoRoots ? `sqrt(${v.toExpr('n')})` : `${a}*n`;
  const dp = p - q;
  const ds = s - t;
  const L = F(dp, 2 * a);
  const numer = Poly.of(dp, ds);
  const sum = twoRoots ? r`\sqrt{${dividedTex(u, 2)}} + \sqrt{${dividedTex(v, 2)}}` : r`\sqrt{${dividedTex(u, 2)}} + ${a}`;

  return {
    variant: 'raices',
    statement: r`Calcula $\lim_{n \to \infty} a_n$ para $a_n = ${uTex} - ${twoRoots ? vTex : vTex}$. ${NOTE_FRAC}`,
    answer: finite(L),
    oracle: { kind: 'limit', f: `${uExpr} - ${twoRoots ? vExpr : `(${vExpr})`}`, var: 'n', at: 'inf' },
    seconds: level === 2 ? 110 : 150,
    hints: [
      r`Al sustituir queda $\infty - \infty$, que es indeterminado. Multiplica y divide por el conjugado: $(u - v)(u + v) = u^{2} - v^{2}$ elimina las raíces del numerador.`,
      r`Después de simplificar, el numerador es un polinomio de grado $1$ en $n$. Divide numerador y denominador entre $n$.`,
    ],
    solution: [
      step(
        r`Multiplica y divide por el conjugado para usar $(u - v)(u + v) = u^{2} - v^{2}$ y quitar las raíces del numerador.`,
        r`a_n = \frac{\left(${uTex}\right)^{2} - \left(${twoRoots ? vTex : fmt.coef(a, 'n')}\right)^{2}}{${uTex} + ${vTex}}`,
      ),
      step(
        r`Desarrolla y simplifica el numerador: los términos $${fmt.coef(a * a, 'n^{2}')}$ se cancelan.`,
        r`a_n = \frac{${numer.toLatex('n')}}{${uTex} + ${vTex}}`,
        { prompt: r`¿Cuál es el coeficiente de $n$ en el numerador ya simplificado?`, answer: ans.num(dp) },
      ),
      step(
        r`Divide numerador y denominador entre $n$ (dentro de las raíces, entre $n^{2}$).`,
        r`a_n = \frac{${dividedTex(numer, 1)}}{${sum}}`,
      ),
      step(
        r`Los términos con $n$ en el denominador tienden a $0$; cada raíz tiende a $\sqrt{${a * a}} = ${a}$.`,
        r`\lim_{n \to \infty} a_n = \frac{${dp}}{${a} + ${a}} = ${fmt.num(L)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: crecimiento relativo y límites especiales (L'Hôpital)           */
/* -------------------------------------------------------------------------- */

type Part = Pick<Problem, 'statement' | 'answer' | 'oracle' | 'solution' | 'hints'>;

/** (a n + b ln n)/(c n + d)  →  a/c  (en el nivel 3, con n² y n ln n). */
function tLog(rng: Rng, level: Level): Part {
  const big = level === 3;
  const a = rng.intNZ(-6, 6);
  const b = rng.intNZ(-6, 6);
  const c = rng.int(2, 4);
  const d = rng.int(0, 5);
  const num = big ? fmt.terms([[a, 'n^{2}'], [b, r`n \ln n`]]) : fmt.terms([[a, 'n'], [b, r`\ln n`]]);
  const den = big ? fmt.terms([[c, 'n^{2}'], [d, 'n']]) : fmt.linear(c, d, 'n');
  const numE = big ? ex.terms([[a, 'n^2'], [b, 'n*ln(n)']]) : ex.terms([[a, 'n'], [b, 'ln(n)']]);
  const denE = big ? ex.terms([[c, 'n^2'], [d, 'n']]) : ex.linear(c, d, 'n');
  const L = F(a, c);
  const pw = big ? 'n^{2}' : 'n';
  const afterDiv = r`\frac{${a}${b < 0 ? ' - ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}\frac{\ln n}{n}}{${c}${d === 0 ? '' : r` + \frac{${d}}{n}`}}`;
  return {
    statement: r`Calcula $\lim_{n \to \infty} \dfrac{${num}}{${den}}$. ${NOTE_FRAC}`,
    answer: finite(L),
    oracle: { kind: 'limit', f: `(${numE})/(${denE})`, var: 'n', at: 'inf' },
    hints: [
      r`Divide numerador y denominador entre $${pw}$. Te quedará un cociente $\frac{\ln n}{n}$, que es de la forma $\frac{\infty}{\infty}$.`,
      r`Para $\frac{\ln x}{x}$ usa L'Hôpital con la variable continua $x$: derivando arriba y abajo queda $\frac{1}{x}$, que tiende a $0$.`,
    ],
    solution: [
      step(r`Divide numerador y denominador entre $${pw}$.`, r`a_n = ${afterDiv}`),
      step(
        r`El único límite que no es evidente es $\frac{\ln n}{n}$ (forma $\frac{\infty}{\infty}$). La sucesión viene de la función $f(x) = \frac{\ln x}{x}$; aplica L'Hôpital a $f$.`,
        r`\lim_{x \to \infty} \frac{\ln x}{x} = \lim_{x \to \infty} \frac{1}{x} = 0`,
        { prompt: r`¿Cuánto vale $\lim_{n \to \infty} \frac{\ln n}{n}$?`, answer: ans.num(0) },
      ),
      step(
        r`Los demás términos con $n$ abajo también tienden a $0$. Queda un cociente de constantes.`,
        r`\lim_{n \to \infty} a_n = \frac{${a}}{${c}} = ${fmt.num(L)}`,
      ),
    ],
  };
}

/** (a eⁿ + b n²)/(c eⁿ + d n)  →  a/c. */
function tExp(rng: Rng, level: Level): Part {
  const a = rng.intNZ(-5, 5);
  const b = rng.intNZ(-6, 6);
  const c = rng.int(2, 4);
  const d = rng.int(1, 6);
  const pw = level === 3 ? 3 : 2;
  const L = F(a, c);
  const num = fmt.terms([[a, 'e^{n}'], [b, `n^{${pw}}`]]);
  const den = fmt.terms([[c, 'e^{n}'], [d, 'n']]);
  const numE = ex.terms([[a, 'exp(n)'], [b, `n^${pw}`]]);
  const denE = ex.terms([[c, 'exp(n)'], [d, 'n']]);
  const bTerm = r`${Math.abs(b) === 1 ? '' : Math.abs(b)}\frac{n^{${pw}}}{e^{n}}`;
  return {
    statement: r`Calcula $\lim_{n \to \infty} \dfrac{${num}}{${den}}$. ${NOTE_FRAC}`,
    answer: finite(L),
    oracle: { kind: 'limit', f: `(${numE})/(${denE})`, var: 'n', at: 'inf' },
    hints: [
      r`La exponencial $e^{n}$ crece mucho más rápido que cualquier potencia de $n$. Divide numerador y denominador entre $e^{n}$.`,
      r`Los cocientes $\frac{n^{k}}{e^{n}}$ se resuelven con L'Hôpital (varias veces si hace falta) y tienden a $0$.`,
    ],
    solution: [
      step(
        r`Divide numerador y denominador entre $e^{n}$, el término que más rápido crece.`,
        r`a_n = \frac{${a}${b < 0 ? ' - ' : ' + '}${bTerm}}{${c} + ${d === 1 ? '' : d}\frac{n}{e^{n}}}`,
      ),
      step(
        r`Cada $\frac{n^{k}}{e^{n}}$ es de la forma $\frac{\infty}{\infty}$. Con L'Hôpital sobre $\frac{x^{k}}{e^{x}}$, cada derivada baja el exponente de $x$ en una unidad hasta llegar a $\frac{k!}{e^{x}} \to 0$.`,
        r`\lim_{n \to \infty} \frac{n^{${pw}}}{e^{n}} = 0, \qquad \lim_{n \to \infty} \frac{n}{e^{n}} = 0`,
        { prompt: r`¿A qué tiende $\frac{n^{${pw}}}{e^{n}}$ cuando $n \to \infty$?`, answer: ans.num(0) },
      ),
      step(r`Quedan solo las constantes.`, r`\lim_{n \to \infty} a_n = \frac{${a}}{${c}} = ${fmt.num(L)}`),
    ],
  };
}

/** `1 + \frac{k}{v}` con el signo bien puesto. */
const onePlus = (k: number, v: string): string => r`1 ${k < 0 ? '-' : '+'} \frac{${Math.abs(k)}}{${v}}`;

/** (1 + k/n)^{m n}  →  e^{k m}. */
function tEuler(rng: Rng, level: Level): Part {
  const k = level === 1 ? rng.pick([1, 2, -1]) : rng.intNZ(-3, 3);
  const m = level === 1 ? 1 : rng.int(1, 3);
  const km = k * m;
  const base = onePlus(k, 'n');
  const expo = m === 1 ? 'n' : `${m}n`;
  const ansE = km === 1 ? 'e' : `e^(${km})`;
  const tail = km === 1 ? 'e' : `e^{${km}}`;
  const mLead = m === 1 ? '' : `${m}`;
  return {
    statement: r`Calcula $\lim_{n \to \infty} \left(${base}\right)^{${expo}}$. Escribe el valor exacto (con $e$).`,
    answer: ans.exact(ansE),
    oracle: { kind: 'limit', f: `(1 + (${k})/n)^(${m}*n)`, var: 'n', at: 'inf' },
    hints: [
      r`Es de la forma $1^{\infty}$. Llama $y_n$ a la expresión y toma logaritmo natural para bajar el exponente.`,
      r`Escribe $\ln y_n$ como un cociente $\frac{\ln(1 + k/n)}{1/n}$ (forma $\frac{0}{0}$), aplica L'Hôpital y al final regresa con $y_n = e^{\ln y_n}$.`,
    ],
    solution: [
      step(
        r`Al sustituir queda $1^{\infty}$, que es indeterminado. Sea $y_n$ la expresión y toma logaritmo natural para bajar el exponente; luego pon $\frac{1}{n}$ abajo.`,
        r`\ln y_n = ${mLead}n \ln\left(${base}\right) = ${mLead}\frac{\ln\left(${base}\right)}{\frac{1}{n}}`,
      ),
      step(
        r`El cociente es de la forma $\frac{0}{0}$. Aplica L'Hôpital a la función de variable continua $x$: la derivada del numerador es $\frac{-k/x^{2}}{1 + k/x}$ y la del denominador es $-\frac{1}{x^{2}}$ (aquí $k = ${k}$).`,
        r`\lim_{x \to \infty} \frac{\ln\left(${onePlus(k, 'x')}\right)}{\frac{1}{x}} = \lim_{x \to \infty} \frac{${k}}{${onePlus(k, 'x')}} = ${k}${m === 1 ? '' : r`, \qquad \ln y_n \to ${m} \cdot ${fmt.paren(k)} = ${km}`}`,
        { prompt: r`¿A qué valor tiende $\ln y_n$ cuando $n \to \infty$?`, answer: ans.num(km) },
      ),
      step(
        r`Si $\ln y_n \to ${km}$, entonces $y_n = e^{\ln y_n} \to ${tail}$, porque la exponencial es continua.`,
        r`\lim_{n \to \infty} \left(${base}\right)^{${expo}} = ${tail}`,
      ),
    ],
  };
}

/** a·n·sen(k/n), a·n·(e^{k/n} − 1) o a·n·ln(1 + k/n)  →  a k. */
function tSmall(rng: Rng, level: Level): Part {
  const form = rng.pick(['sen', 'exp', 'ln'] as const);
  const a = level === 2 ? 1 : rng.intNZ(-4, 4);
  const k = rng.intNZ(-4, 4);
  const val = a * k;
  const g =
    form === 'sen' ? { tex: r`\sen\frac{${k}}{n}`, ex: `sin(${k}/n)`, top: r`\sen\frac{${k}}{n}` }
    : form === 'exp' ? { tex: r`\left(e^{${k}/n} - 1\right)`, ex: `(exp(${k}/n) - 1)`, top: r`e^{${k}/n} - 1` }
    : { tex: r`\ln\left(${onePlus(k, 'n')}\right)`, ex: `ln(1 + ${k}/n)`, top: r`\ln\left(${onePlus(k, 'n')}\right)` };
  const lead = a === 1 ? '' : a === -1 ? '-' : `${a}`;
  const lhopital =
    form === 'sen'
      ? r`\lim_{x \to \infty} \frac{\sen\frac{${k}}{x}}{\frac{1}{x}} = \lim_{x \to \infty} \frac{\cos\frac{${k}}{x} \cdot \left(-\frac{${k}}{x^{2}}\right)}{-\frac{1}{x^{2}}} = \lim_{x \to \infty} ${fmt.coef(k, r`\cos\frac{${k}}{x}`)} = ${k}`
      : form === 'exp'
        ? r`\lim_{x \to \infty} \frac{e^{${k}/x} - 1}{\frac{1}{x}} = \lim_{x \to \infty} \frac{e^{${k}/x} \cdot \left(-\frac{${k}}{x^{2}}\right)}{-\frac{1}{x^{2}}} = \lim_{x \to \infty} ${fmt.coef(k, `e^{${k}/x}`)} = ${k}`
        : r`\lim_{x \to \infty} \frac{\ln\left(${onePlus(k, 'x')}\right)}{\frac{1}{x}} = \lim_{x \to \infty} \frac{${k}}{${onePlus(k, 'x')}} = ${k}`;
  return {
    statement: r`Calcula $\lim_{n \to \infty} ${lead}n\,${g.tex}$. ${NOTE_FRAC}`,
    answer: finite(F(val)),
    oracle: { kind: 'limit', f: `${a}*n*${g.ex}`, var: 'n', at: 'inf' },
    hints: [
      r`Es de la forma $\infty \cdot 0$. Escribe $n = \frac{1}{1/n}$ para convertir el producto en un cociente $\frac{0}{0}$.`,
      r`Aplica L'Hôpital a la función de variable continua $x$ y simplifica el cociente de derivadas.`,
    ],
    solution: [
      step(
        r`Al sustituir queda $\infty \cdot 0$. Convierte el producto en un cociente poniendo $n$ abajo como $\frac{1}{1/n}$${a === 1 ? '' : r`; el factor constante $${a}$ sale del límite`}.`,
        r`a_n = ${lead}\frac{${g.top}}{\frac{1}{n}}`,
      ),
      step(
        r`Ahora el cociente (sin el factor constante) es $\frac{0}{0}$. Aplica L'Hôpital a la función de variable continua $x$.`,
        lhopital,
        { prompt: r`¿A qué valor tiende el cociente (sin el factor constante)?`, answer: ans.num(k) },
      ),
      step(
        a === 1 ? r`El límite de la sucesión es el de la función.` : r`Multiplica por el factor constante $${a}$.`,
        a === 1 ? r`\lim_{n \to \infty} a_n = ${k}` : r`\lim_{n \to \infty} a_n = ${fmt.paren(a)} \cdot ${fmt.paren(k)} = ${val}`,
      ),
    ],
  };
}

function crecimiento(rng: Rng, level: Level): Problem {
  const kinds: ('log' | 'exp' | 'euler' | 'small')[] =
    level === 1 ? ['log', 'euler', 'log'] : level === 2 ? ['log', 'exp', 'euler', 'small'] : ['log', 'exp', 'euler', 'small', 'euler', 'small'];
  const kind = rng.pick(kinds);
  const part = kind === 'log' ? tLog(rng, level) : kind === 'exp' ? tExp(rng, level) : kind === 'euler' ? tEuler(rng, level) : tSmall(rng, level);
  return { variant: 'crecimiento', seconds: level === 1 ? 90 : 140, ...part };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: clasificar el comportamiento                                   */
/* -------------------------------------------------------------------------- */

const CLASSES = [r`Converge`, r`Diverge a $\infty$`, r`Diverge a $-\infty$`, r`Diverge porque oscila y no tiene límite`];

function clasificar(rng: Rng, level: Level): Problem {
  const types: ('geom' | 'alt-conv' | 'alt-osc' | 'infinito')[] =
    level === 1 ? ['geom', 'geom', 'alt-conv', 'infinito'] : ['geom', 'alt-conv', 'alt-osc', 'infinito', 'geom', 'alt-osc'];
  const type = rng.pick(types);

  if (type === 'geom') {
    const pool =
      level === 1
        ? [F(2), F(3), F(1, 2), F(1, 3), F(2, 3), F(3, 2)]
        : level === 2
          ? [F(2), F(-2), F(-3), F(1, 2), F(-1, 2), F(-1), F(3, 2), F(-2, 3), F(5, 4)]
          : [F(-1), F(-3, 2), F(3, 2), F(-1, 3), F(4, 3), F(-4, 3), F(5, 3), F(-3, 4), F(1, 4)];
    const base = rng.pick(pool);
    const cf = level === 1 ? 1 : level === 2 ? rng.pick([1, 1, -1, 2, 3]) : rng.pick([-1, 2, -3, 4, -2, 3]);
    const baseTex = base.isInt() && base.sign() > 0 ? `${base.n}` : base.isInt() ? fmt.paren(base) : r`\left(${fmt.num(base)}\right)`;
    const lead = cf === 1 ? '' : cf === -1 ? '-' : `${cf} \\cdot `;
    const absR = base.abs();
    let cls: 0 | 1 | 2 | 3;
    if (absR.cmp(F(1)) < 0) cls = 0;
    else if (base.sign() < 0) cls = 3;
    else cls = cf > 0 ? 1 : 2;
    const sol: SolutionStep[] = [
      step(
        r`Es una sucesión geométrica $a_n = c\,r^{n}$ con razón $r = ${fmt.num(base)}$${cf === 1 ? '' : r` y factor constante $c = ${cf}$`}. Todo depende del valor absoluto de $r$.`,
        r`|r| = ${fmt.num(absR)}`,
        { prompt: r`¿Cuánto vale $|r|$?`, answer: ans.frac(absR) },
      ),
      cls === 0
        ? step(r`Como $|r| < 1$, las potencias $r^{n}$ se acercan a $0$ (alternando signo o no), y multiplicar por una constante no cambia eso.`, r`\lim_{n \to \infty} a_n = 0`)
        : cls === 3
          ? step(
              base.equals(F(-1))
                ? r`Con $r = -1$ la sucesión alterna $${cf === 1 ? '-1, 1, -1, 1' : `${-cf}, ${cf}, ${-cf}, ${cf}`}, \ldots$ y nunca se acerca a un solo número.`
                : r`Como $r < -1$, las potencias $r^{n}$ crecen en tamaño y alternan de signo: los términos saltan entre valores positivos cada vez más grandes y negativos cada vez más grandes. No hay límite, ni finito ni infinito.`,
              r`\text{no existe } \lim_{n \to \infty} a_n`,
            )
          : step(
              r`Como $r > 1$, $r^{n}$ crece sin límite${cf > 0 ? '' : '; el factor negativo lo convierte en una caída sin límite'}.`,
              r`\lim_{n \to \infty} a_n = ${cls === 1 ? r`\infty` : r`-\infty`}`,
            ),
      step(
        cls === 0
          ? r`La sucesión **converge** (a $0$).`
          : cls === 3
            ? r`La sucesión **diverge por oscilación**.`
            : r`La sucesión **diverge** a ${cls === 1 ? r`$\infty$` : r`$-\infty$`}.`,
      ),
    ];
    return {
      variant: 'clasificar',
      statement: r`¿Cómo se comporta la sucesión $a_n = ${lead}${baseTex}^{n}$ cuando $n \to \infty$?`,
      answer: ans.choice(CLASSES, cls),
      seconds: 45,
      hints: [r`En una sucesión geométrica $r^{n}$ solo importa $r$: compara $|r|$ con $1$ y fíjate en su signo.`],
      solution: sol,
    };
  }

  if (type === 'alt-conv') {
    const b = rng.int(0, 5);
    const tail = rng.bool() && level > 1;
    const den = tail ? Poly.of(1, 0, b + 1) : Poly.of(rng.int(1, 4), b);
    const numTex = tail ? r`(-1)^{n}\,n` : r`(-1)^{n}`;
    const tex = r`\dfrac{${numTex}}{${den.toLatex('n')}}`;
    const absTex = tail ? r`\frac{n}{${den.toLatex('n')}}` : r`\frac{1}{${den.toLatex('n')}}`;
    return {
      variant: 'clasificar',
      statement: r`¿Cómo se comporta la sucesión $a_n = ${tex}$ cuando $n \to \infty$?`,
      answer: ans.choice(CLASSES, 0),
      seconds: 60,
      hints: [r`El factor $(-1)^{n}$ solo cambia el signo. Mira qué le pasa al valor absoluto $|a_n|$.`, r`Si $|a_n| \to 0$, entonces $a_n \to 0$.`],
      solution: [
        step(
          r`El factor $(-1)^{n}$ solo alterna el signo y tiene valor absoluto $1$, así que $|a_n|$ es lo que queda de la fracción.`,
          r`|a_n| = ${absTex}`,
        ),
        step(
          tail
            ? r`El denominador tiene mayor grado que el numerador, así que $|a_n| \to 0$.`
            : r`El numerador es constante y el denominador crece sin límite, así que $|a_n| \to 0$.`,
          r`\lim_{n \to \infty} |a_n| = 0`,
          { prompt: r`¿A qué tiende $|a_n|$?`, answer: ans.num(0) },
        ),
        step(
          r`Si $|a_n| \to 0$, entonces $a_n \to 0$ (porque $-|a_n| \le a_n \le |a_n|$). La sucesión **converge** a $0$, aunque sus términos alternen de signo.`,
          r`\lim_{n \to \infty} a_n = 0`,
        ),
      ],
    };
  }

  if (type === 'alt-osc') {
    const a = rng.intNZ(-5, 5, [0]);
    const c = rng.int(2, 4);
    const b = rng.int(0, 6);
    const d = rng.int(0, 5);
    const lim = F(a, c);
    return {
      variant: 'clasificar',
      statement: r`¿Cómo se comporta la sucesión $a_n = (-1)^{n}\,\dfrac{${Poly.of(a, b).toLatex('n')}}{${Poly.of(c, d).toLatex('n')}}$ cuando $n \to \infty$?`,
      answer: ans.choice(CLASSES, 3),
      seconds: 70,
      hints: [r`Calcula primero el límite de la fracción sin el factor $(-1)^{n}$.`, r`Si ese límite no es cero, los términos pares y los impares se acercan a números distintos.`],
      solution: [
        step(
          r`Separa $(-1)^{n}$ de la fracción y calcula el límite de la fracción (cociente de polinomios del mismo grado: coeficientes principales).`,
          r`\lim_{n \to \infty} \frac{${Poly.of(a, b).toLatex('n')}}{${Poly.of(c, d).toLatex('n')}} = \frac{${a}}{${c}} = ${fmt.num(lim)}`,
          { prompt: r`¿A qué número tiende la fracción?`, answer: ans.frac(lim) },
        ),
        step(
          r`Los términos de índice par se acercan a $${fmt.num(lim)}$ y los de índice impar se acercan a $${fmt.num(lim.neg())}$. Como son números distintos (y $${fmt.num(lim)} \neq 0$), la sucesión no se acerca a un solo valor.`,
          r`a_{2k} \to ${fmt.num(lim)}, \qquad a_{2k+1} \to ${fmt.num(lim.neg())}`,
        ),
        step(r`La sucesión **diverge por oscilación**: no tiene límite, ni finito ni infinito.`),
      ],
    };
  }

  // infinito: (a n² + b)/(c n + d) o similar
  const a = rng.intNZ(-4, 4);
  const c = rng.int(1, 3);
  const b = rng.int(0, 5);
  const d = rng.int(1, 5);
  const N = Poly.of(a, 0, b);
  const D = Poly.of(c, d);
  const cls = a > 0 ? 1 : 2;
  return {
    variant: 'clasificar',
    statement: r`¿Cómo se comporta la sucesión $a_n = \dfrac{${N.toLatex('n')}}{${D.toLatex('n')}}$ cuando $n \to \infty$?`,
    answer: ans.choice(CLASSES, cls),
    seconds: 60,
    hints: [r`Compara el grado del numerador con el del denominador.`],
    solution: [
      step(
        r`El numerador tiene grado $2$ y el denominador grado $1$. Divide numerador y denominador entre $n$ (la mayor potencia del denominador).`,
        r`a_n = \frac{${dividedTex(N, 1)}}{${dividedTex(D, 1)}}`,
        { prompt: r`¿Cuál es el grado del numerador?`, answer: ans.num(2) },
      ),
      step(
        r`El denominador tiende a la constante $${c}$ (positiva) y el numerador tiene un término $${fmt.coef(a, 'n')}$ que tiende a ${a > 0 ? '$\\infty$' : '$-\\infty$'}.`,
        r`\lim_{n \to \infty} a_n = ${a > 0 ? r`\infty` : r`-\infty`}`,
      ),
      step(r`La sucesión **diverge** a ${a > 0 ? r`$\infty$` : r`$-\infty$`}: tiende a ${a > 0 ? 'valores cada vez más grandes' : 'valores negativos cada vez más grandes en valor absoluto'}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

// Términos de a_n = (2n + 1)/(n + 1), para n = 1…12, en la figura de convergencia.
const CONV_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: `(2*${i + 1} + 1)/(${i + 1} + 1)`, color: 'azul' as const }));
const OSC_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: (i + 1) % 2 === 0 ? 1 : -1, color: 'rojo' as const }));
const EXPLORE_POINTS = Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: `p + k/${i + 1}`, color: 'azul' as const }));

export default defineTopic({
  id: 'series/sucesiones-limite',

  lesson: {
    intro: r`Una sucesión $a_n$ **converge** cuando, al avanzar $n$, sus términos se acercan tanto como quieras a un único número $L$, su límite. Si no se acercan a ningún número (porque crecen sin freno o porque oscilan), la sucesión **diverge**. Saber calcular este límite es el primer paso para decidir si una suma infinita tiene sentido.`,

    visual: {
      text: r`Cada punto \azul{azul} es un término $\azul{a_n}$ de la sucesión, colocado en la altura que le corresponde. La recta \verde{verde} marca el número \verde{$L$} al que se acercan. La franja \naranja{naranja} es una tolerancia \naranja{$\varepsilon$} alrededor de $L$: a partir de cierto término, todos los puntos caen dentro de ella, por angosta que la hagas.

$$\lim_{n \to \infty} \azul{a_n} = \verde{L}$$

En la segunda figura los puntos \rojo{rojos} saltan entre $1$ y $-1$ sin asentarse: ninguna franja angosta los atrapa a todos, así que no hay límite.`,
      figures: [
        {
          figure: graph({
            x: [0, 13],
            y: [0, 3],
            points: CONV_POINTS,
            hlines: [{ at: 2, color: 'verde', label: r`L = 2` }],
            areas: [{ expr: '2.2', expr2: '1.8', from: 0, to: 13, color: 'naranja' }],
            xLabel: 'n',
            alt: 'Doce puntos azules que suben de uno punto cinco hacia dos. Una recta verde horizontal en dos y una franja naranja entre uno punto ocho y dos punto dos. Desde el quinto punto, todos quedan dentro de la franja.',
          }),
          caption: r`$a_n = \frac{2n + 1}{n + 1}$ se acerca a \verde{$L = 2$}: desde $n = 5$ todos los puntos están dentro de la franja \naranja{$2 \pm 0.2$}.`,
        },
        {
          figure: graph({
            x: [0, 13],
            y: [-2, 2],
            points: OSC_POINTS,
            hlines: [{ at: 0, color: 'gris', dashed: true }],
            xLabel: 'n',
            alt: 'Doce puntos rojos que alternan entre uno y menos uno, uno arriba y otro abajo, sin acercarse a ningún valor.',
          }),
          caption: r`$a_n = (-1)^{n}$ alterna entre $1$ y $-1$: diverge, no tiene límite.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una sucesión como una fila de números que sigue y sigue. La pregunta es: si caminas por esa fila cada vez más lejos, ¿hacia dónde van los números? ' +
        'Si se van acercando a un número fijo, tan cerca como tú quieras, decimos que la sucesión converge, y ese número es su límite. ' +
        'Por ejemplo, uno entre n se acerca a cero. Cada vez es más pequeño, y cero es su límite. ' +
        'Pero hay dos maneras de no converger. Una: los números crecen sin freno, como los cuadrados, y entonces diverge a infinito. ' +
        'La otra: los números saltan de un lado a otro, como uno, menos uno, uno, menos uno. Ese vaivén nunca se asienta, así que no hay límite. ' +
        'Para calcular límites, en un cociente de polinomios mira qué término manda arriba y cuál abajo. ' +
        'Y si aparece una forma indeterminada, trata la sucesión como una función de equis y usa la regla de L\'Hôpital. ' +
        'Una potencia con base de valor absoluto menor que uno se hace pequeña; con base mayor que uno, crece.',
      mnemonic: 'Converge: se asienta en un número. Diverge: se va al infinito o se queda bailando.',
      selfTalk: '¿Por qué la sucesión uno, menos uno, uno, menos uno no converge, aunque sus términos nunca se alejen de cero más que una unidad?',
    },

    reading: {
      text: r`**Definición.** La sucesión $(a_n)$ **converge** a $L$, y se escribe $\lim_{n \to \infty} a_n = L$, si para todo $\varepsilon > 0$ existe un entero $N$ tal que $|a_n - L| < \varepsilon$ siempre que $n > N$. Si no existe tal $L$, la sucesión **diverge**. Si $a_n$ crece sin cota se escribe $\lim a_n = \infty$ (y es una divergencia).

**Propiedades.** Si $a_n \to A$ y $b_n \to B$, entonces $a_n \pm b_n \to A \pm B$, $c\,a_n \to cA$, $a_n b_n \to AB$ y, si $B \neq 0$, $\frac{a_n}{b_n} \to \frac{A}{B}$. Si $f$ es continua en $L$ y $a_n \to L$, entonces $f(a_n) \to f(L)$. Si $|a_n| \to 0$, entonces $a_n \to 0$.

**Procedimiento.**

1. Si $a_n = f(n)$ y existe $\lim_{x \to \infty} f(x) = L$, entonces $a_n \to L$. Por eso puedes usar L'Hôpital sobre $f(x)$ (la sucesión no es derivable, la función sí).
2. Cociente de polinomios: divide numerador y denominador entre la mayor potencia de $n$ del denominador.
3. Diferencia de raíces: multiplica y divide por el conjugado.
4. Formas $1^{\infty}$, $\infty \cdot 0$: toma logaritmo o conviértelas en un cociente y aplica L'Hôpital.

**Notas.**

- $r^{n} \to 0$ si $|r| < 1$; $r^{n} \to \infty$ si $r > 1$; diverge si $r \le -1$.
- $\frac{1}{n^{p}} \to 0$ si $p > 0$, y $\left(1 + \frac{k}{n}\right)^{n} \to e^{k}$.
- Que $|a_n|$ no crezca no basta para converger: $(-1)^{n}$ está acotada y diverge.`,
      terms: [
        { term: 'Sucesión convergente', def: r`Sucesión cuyos términos se acercan a un único número $L$ cuando $n \to \infty$.` },
        { term: 'Sucesión divergente', def: r`Sucesión que no converge: crece sin cota o no se asienta en ningún valor.` },
        { term: 'Límite de una sucesión', def: r`El número $L$ tal que $|a_n - L|$ se hace menor que cualquier $\varepsilon > 0$ para $n$ suficientemente grande.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa los deslizadores para construir la sucesión $a_n = L + \frac{k}{n}$. Antes de mover cada uno, **predice** a dónde irán los puntos. 1) Cambia $k$ y comprueba que el límite no cambia, solo la rapidez con que los puntos se acercan. 2) Pon $k = 0.5$ y reduce la tolerancia $\varepsilon$ hasta $0.1$: ¿desde qué término todos los puntos caben en la franja? 3) Pon $k = 0$: ¿qué sucesión resulta? 4) Anota cómo se relaciona el tamaño de $k$ con el número de términos fuera de la franja.`,
      explore: {
        params: [
          { name: 'p', label: 'L', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 0.5, value: 2 },
          { name: 'h', label: r`\varepsilon`, min: 0.1, max: 1, step: 0.1, value: 0.5 },
        ],
        graph: graph({
          x: [0, 11],
          y: [-6, 6],
          points: EXPLORE_POINTS,
          hlines: [{ at: 'p', color: 'verde', label: 'L' }],
          areas: [{ expr: 'p + h', expr2: 'p - h', from: 0, to: 11, color: 'naranja' }],
          xLabel: 'n',
          alt: 'Diez puntos azules que se acercan a una recta verde horizontal, el límite, dentro de una franja naranja cuyo ancho se controla con un deslizador.',
        }),
        readouts: [
          { label: r`Límite $L$`, expr: 'p', decimals: 1 },
          { label: r`$a_{10}$`, expr: 'p + k/10', decimals: 2 },
          { label: r`Distancia de $a_{10}$ al límite`, expr: 'abs(k)/10', decimals: 2 },
        ],
        prompt: r`Los puntos \azul{azules} son $a_n$; la recta \verde{verde} es $L$; la franja \naranja{naranja} mide $\varepsilon$. Busca el primer $n$ desde el cual todos los puntos quedan dentro.`,
      },
    },

    formulas: [
      r`\lim_{n \to \infty} r^{n} = 0 \quad \text{si } |r| < 1`,
      r`\lim_{n \to \infty} \frac{1}{n^{p}} = 0 \quad (p > 0)`,
      r`\lim_{n \to \infty} \left(1 + \frac{k}{n}\right)^{n} = e^{k}`,
      r`|a_n| \to 0 \;\Rightarrow\; a_n \to 0`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^{n} = 1^{\infty} = 1$`,
        right: r`$\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^{n} = e$`,
        why: r`$1^{\infty}$ es una forma **indeterminada**, no vale $1$: la base se acerca a $1$ pero el exponente crece y compensa. Se resuelve con logaritmo y L'Hôpital.`,
      },
      {
        wrong: r`$\lim_{n \to \infty} \frac{3n^{2} + 1}{n^{2} + 5} = \frac{\infty}{\infty} = 1$`,
        right: r`$\lim_{n \to \infty} \frac{3n^{2} + 1}{n^{2} + 5} = 3$`,
        why: r`$\frac{\infty}{\infty}$ no es un número: indica que hay que trabajar más. Divide entre $n^{2}$ y queda $\frac{3 + 1/n^{2}}{1 + 5/n^{2}} \to 3$.`,
      },
      {
        wrong: r`$(-1)^{n}$ oscila entre $-1$ y $1$, así que su límite es $0$ (el promedio).`,
        right: r`$(-1)^{n}$ no tiene límite: la sucesión diverge.`,
        why: r`El límite exige que los términos se acerquen a **un solo** número. Los pares valen $1$ y los impares $-1$; ninguna franja angosta alrededor de $0$ los atrapa.`,
      },
    ],

    realWorld: r`El límite de una sucesión describe a dónde tiende un proceso que se repite: la temperatura de un café que se enfría, la concentración de un medicamento tras cada dosis o el valor que un algoritmo iterativo (como el método de Newton) va aproximando.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'raices':
        return raices(rng, level);
      case 'crecimiento':
        return crecimiento(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      default:
        return racional(rng, level);
    }
  },
});
