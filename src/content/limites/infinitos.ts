/**
 * Límites infinitos y asíntotas verticales.
 * Determinar si un límite es +∞ o −∞ (laterales y bilateral) y hallar asíntotas verticales.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { factorEx, factorTex, infName, infTex, linTex, powSign } from './_limites-b';

const VARIANTS = ['lateral', 'bilateral', 'asintotas', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Modelo: función racional c·Π(x − z)^m / Π(x − p)^m                         */
/* -------------------------------------------------------------------------- */

interface Fac {
  root: number;
  mult: number;
}

interface RF {
  c: number;
  zeros: Fac[];
  poles: Fac[];
}

const expand = (fs: Fac[]): number[] => fs.flatMap((f) => Array.from({ length: f.mult }, () => f.root));
const numPoly = (f: RF): Poly => Poly.fromRoots(expand(f.zeros), f.c);
const denPoly = (f: RF): Poly => Poly.fromRoots(expand(f.poles), 1);
/** Expresión factorizada (evita la cancelación numérica cerca de los polos). */
const denEx = (poles: Fac[]): string => poles.map((p) => factorEx(p.root, p.mult)).join('*');
const rfExpr = (f: RF): string => {
  const top = [`(${f.c})`, ...f.zeros.map((z) => factorEx(z.root, z.mult))].join('*');
  return `(${top})/(${denEx(f.poles)})`;
};

/** Producto de factores; si es un solo factor simple, sin paréntesis (`x - 3`). */
function bareTex(fs: Fac[]): string {
  if (fs.length === 1 && fs[0]!.mult === 1) return linTex(fs[0]!.root);
  return fs.map((z) => factorTex(z.root, z.mult)).join('');
}

/** Numerador factorizado en LaTeX: `-2(x - 1)`, `x(x + 3)`, `5`. */
function numFactoredTex(c: number, zeros: Fac[]): string {
  const body = zeros.map((z) => factorTex(z.root, z.mult)).join('');
  if (!body) return `${c}`;
  if (c === 1) return bareTex(zeros);
  if (c === -1) return `-${body}`;
  return `${c}${body}`;
}

const denFactoredTex = (poles: Fac[]): string => bareTex(poles);

const factoredTex = (f: RF): string => r`\frac{${numFactoredTex(f.c, f.zeros)}}{${denFactoredTex(f.poles)}}`;
const expandedTex = (f: RF): string => r`\frac{${numPoly(f).toLatex()}}{${denPoly(f).toLatex()}}`;

/** Valor de la función en x (los factores del denominador no deben anularse). */
function evalRF(f: RF, x: number): Frac {
  let v = Frac.of(f.c);
  for (const z of f.zeros) v = v.mul(Frac.of(x - z.root).pow(z.mult));
  for (const p of f.poles) v = v.div(Frac.of(x - p.root).pow(p.mult));
  return v;
}

/** Cancela los factores comunes (huecos). */
function cancel(f: RF): RF {
  const zeros = f.zeros.map((z) => ({ ...z }));
  const poles = f.poles.map((p) => ({ ...p }));
  for (const z of zeros) {
    const p = poles.find((q) => q.root === z.root);
    if (!p) continue;
    const m = Math.min(z.mult, p.mult);
    z.mult -= m;
    p.mult -= m;
  }
  return { c: f.c, zeros: zeros.filter((z) => z.mult > 0), poles: poles.filter((p) => p.mult > 0) };
}

/** K = valor de «todo lo demás» en x = a, donde f(x) = K / (x − a)^k. */
function restValue(f: RF, a: number): Frac {
  let v = Frac.of(f.c);
  for (const z of f.zeros) v = v.mul(Frac.of(a - z.root).pow(z.mult));
  for (const p of f.poles) if (p.root !== a) v = v.div(Frac.of(a - p.root).pow(p.mult));
  return v;
}

/** «Todo lo demás» R(x) en LaTeX. */
function restTex(f: RF, a: number): string {
  const others = f.poles.filter((p) => p.root !== a);
  const top = numFactoredTex(f.c, f.zeros);
  return others.length ? r`\frac{${top}}{${denFactoredTex(others)}}` : top;
}

/** R(a) sustituyendo, sin evaluar. */
function restSubstTex(f: RF, a: number): string {
  const nums: string[] = [];
  if (f.c !== 1 || f.zeros.length === 0) nums.push(fmt.paren(f.c));
  for (const z of f.zeros) nums.push(`(${a} - ${fmt.paren(z.root)})${z.mult > 1 ? `^{${z.mult}}` : ''}`);
  const dens = f.poles
    .filter((p) => p.root !== a)
    .map((p) => `(${a} - ${fmt.paren(p.root)})${p.mult > 1 ? `^{${p.mult}}` : ''}`);
  const top = nums.join(r` \cdot `);
  return dens.length ? r`\frac{${top}}{${dens.join(r` \cdot `)}}` : top;
}

const signWord = (s: number): string => (s > 0 ? 'positivo' : 'negativo');
const sideWord = (s: number): string => (s > 0 ? 'derecha' : 'izquierda');
const sideMark = (s: number): string => (s > 0 ? '+' : '-');

/** Signo de f(x) cuando x → a por el lado s (−1 izquierda, +1 derecha), con a polo de multiplicidad k. */
const sideSign = (K: Frac, k: number, s: number): number => K.sign() * powSign(s, k);

/* -------------------------------------------------------------------------- */
/*  Generación                                                                 */
/* -------------------------------------------------------------------------- */

interface Built {
  f: RF;
  a: number;
  k: number;
  expanded: boolean;
}

/** Función con un polo de interés `a` (de multiplicidad k) y numerador que no se anula en a. */
function build(rng: Rng, level: Level, kForce?: number): Built {
  if (level === 1) {
    const k = kForce ?? rng.pick([1, 2]);
    const a = rng.int(-5, 5);
    const c = rng.intNZ(-4, 4);
    return { f: { c, zeros: [], poles: [{ root: a, mult: k }] }, a, k, expanded: false };
  }
  if (level === 2) {
    const k = kForce ?? rng.pick([1, 2]);
    const [a, p, z] = rng.distinctInts(3, -5, 5);
    const c = rng.pick([1, -1, 2, -2, 3, -3]);
    const zeros = rng.bool(0.7) ? [{ root: z!, mult: 1 }] : [];
    return { f: { c, zeros, poles: [{ root: a!, mult: k }, { root: p!, mult: 1 }] }, a: a!, k, expanded: false };
  }
  const [a, p, z] = rng.distinctInts(3, -6, 6);
  const c = rng.pick([1, -1, 2, -2, 3, -3]);
  const expanded = (kForce === undefined || kForce === 1) && rng.bool(0.6);
  const k = expanded ? 1 : (kForce ?? rng.pick([2, 3]));
  const zeros = [{ root: z!, mult: 1 }];
  return { f: { c, zeros, poles: [{ root: a!, mult: k }, { root: p!, mult: 1 }] }, a: a!, k, expanded };
}

const FORMAT_NOTE = r`Si el límite es infinito, escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»).`;
const FORMAT_NOTE_DNE = r`Si el límite es infinito, escribe $\infty$ o $-\infty$; si no existe, escribe «DNE» (en el teclado, «inf», «-inf» o «dne»).`;

/** Pasos comunes: factorizar (si hace falta), reconocer la forma k/0 y aislar K. */
function analysisSteps(b: Built): SolutionStep[] {
  const { f, a, k, expanded } = b;
  const steps: SolutionStep[] = [];
  const aTex = fmt.num(a);
  const K = restValue(f, a);
  const N = numPoly(f);
  const Na = N.eval(a);

  if (expanded) {
    steps.push(
      step(
        r`Factoriza el numerador y el denominador para ver qué factor se anula en $x = ${aTex}$.`,
        r`f(x) = ${factoredTex(f)}`,
      ),
    );
  }
  steps.push(
    step(
      r`Sustituye $x = ${aTex}$. El denominador vale $0$ porque contiene el factor $${factorTex(a, k)}$; el numerador vale $${fmt.num(Na)}$, que no es $0$. Un número distinto de cero entre algo que tiende a $0$ crece sin límite en valor absoluto: el límite es $\infty$ o $-\infty$, y falta decidir el signo.`,
    ),
  );
  const others = f.poles.filter((p) => p.root !== a);
  const onlyConst = f.zeros.length === 0 && others.length === 0;
  steps.push(
    step(
      onlyConst
        ? r`Aísla el factor que se anula, $${factorTex(a, k)}$. Lo que queda es la constante $K$, que fija el signo: cerca de $${aTex}$ se tiene $f(x) = \dfrac{K}{${bareTex([{ root: a, mult: k }])}}$.`
        : r`Aísla el factor que se anula, $${factorTex(a, k)}$, y evalúa todo lo demás en $x = ${aTex}$. Ese valor $K$ fija el signo y cerca de $${aTex}$ se tiene $f(x) \approx \dfrac{K}{${bareTex([{ root: a, mult: k }])}}$.`,
      onlyConst ? r`K = ${fmt.num(K)}` : r`K = ${restTex(f, a)}\Big|_{x = ${aTex}} = ${restSubstTex(f, a)} = ${fmt.num(K)}`,
      { prompt: onlyConst ? r`Cerca de $x = ${aTex}$, $f(x) = \dfrac{K}{${bareTex([{ root: a, mult: k }])}}$. ¿Cuánto vale $K$?` : r`Cerca de $x = ${aTex}$, $f(x) \approx \dfrac{K}{${bareTex([{ root: a, mult: k }])}}$. ¿Cuánto vale $K$, es decir, todo lo demás evaluado en $x = ${aTex}$?`, answer: ans.frac(K.n, K.d) },
    ),
  );
  return steps;
}

/** Texto del signo del factor que se anula, por el lado s. */
function powerSignText(a: number, k: number, s: number): string {
  const aTex = fmt.num(a);
  const base = linTex(a);
  const baseSign = s > 0 ? 'positivo' : 'negativo';
  const pow = powSign(s, k);
  const tail =
    k === 1
      ? ''
      : s > 0
        ? r`, y sigue siendo positivo al elevarlo a la $${k}$`
        : k % 2 === 0
          ? r`, pero al elevarlo a la $${k}$ (par) se vuelve positivo`
          : r`, y al elevarlo a la $${k}$ (impar) sigue siendo negativo`;
  return r`Por la ${sideWord(s)} de $${aTex}$, $${s > 0 ? 'x > ' : 'x < '}${aTex}$, así que $${base}$ es ${baseSign}${tail}: $${factorTex(a, k)}$ es ${signWord(pow)}.`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: límite lateral                                                 */
/* -------------------------------------------------------------------------- */

function lateral(rng: Rng, level: Level): Problem {
  const b = build(rng, level);
  const { f, a, k, expanded } = b;
  const s = rng.pick([-1, 1]);
  const aTex = fmt.num(a);
  const K = restValue(f, a);
  const sign = sideSign(K, k, s);
  const pow = powSign(s, k);
  const shown = expanded ? expandedTex(f) : factoredTex(f);
  const lim = r`\lim_{x \to ${aTex}^{${sideMark(s)}}}`;

  return {
    variant: 'lateral',
    statement: r`Calcula $${lim} ${shown}$. ${FORMAT_NOTE}`,
    answer: ans.special(infName(sign)),
    oracle: { kind: 'limit', f: rfExpr(f), at: a, side: s > 0 ? 'right' : 'left' },
    seconds: level === 1 ? 45 : level === 2 ? 80 : 110,
    hints: [
      r`Al sustituir $x = ${aTex}$ el denominador se anula y el numerador no, así que el resultado es $\infty$ o $-\infty$. Lo único que falta es el signo.`,
      r`Fíjate en el signo de cada factor cuando $x$ está un poquito ${s > 0 ? 'a la derecha' : 'a la izquierda'} de $${aTex}$: los factores que no se anulan conservan el signo que tienen en $x = ${aTex}$.`,
    ],
    solution: [
      ...analysisSteps(b),
      step(powerSignText(a, k, s), undefined, {
        prompt: r`Verdadero o falso: $${factorTex(a, k)}$ es positivo por la ${sideWord(s)} de $${aTex}$.`,
        answer: ans.trueFalse(pow > 0),
      }),
      step(
        r`Como $K$ es ${signWord(K.sign())} y $${factorTex(a, k)}$ es ${signWord(pow)}, el cociente $\dfrac{K}{${bareTex([{ root: a, mult: k }])}}$ es ${signWord(sign)}, y su valor absoluto crece sin límite.`,
        r`${lim} f(x) = ${infTex(sign)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: límite bilateral                                               */
/* -------------------------------------------------------------------------- */

function bilateral(rng: Rng, level: Level): Problem {
  // Mitad de las veces la multiplicidad es impar (el límite no existe).
  const odd = rng.bool(0.5);
  const kForce = level === 3 && !odd ? 2 : odd ? (level === 3 ? rng.pick([1, 3]) : 1) : 2;
  const b = build(rng, level, kForce);
  const { f, a, k, expanded } = b;
  const aTex = fmt.num(a);
  const K = restValue(f, a);
  const sL = sideSign(K, k, -1);
  const sR = sideSign(K, k, 1);
  const exists = sL === sR;
  const shown = expanded ? expandedTex(f) : factoredTex(f);
  const lim = r`\lim_{x \to ${aTex}}`;
  const limL = r`\lim_{x \to ${aTex}^{-}}`;
  const limR = r`\lim_{x \to ${aTex}^{+}}`;

  return {
    variant: 'bilateral',
    statement: r`Calcula $${lim} ${shown}$. ${FORMAT_NOTE_DNE}`,
    answer: ans.special(exists ? infName(sL) : 'dne'),
    oracle: { kind: 'limit', f: rfExpr(f), at: a },
    seconds: level === 1 ? 55 : level === 2 ? 90 : 120,
    hints: [
      r`Calcula por separado el límite por la izquierda y por la derecha de $${aTex}$. El límite bilateral solo existe (como $\infty$ o $-\infty$) si los dos lados dan lo mismo.`,
      r`Todo factor que no se anula conserva su signo cerca de $${aTex}$; el que se anula, $${factorTex(a, k)}$, es el único que puede cambiar de signo según el lado.`,
    ],
    solution: [
      ...analysisSteps(b),
      step(
        r`${powerSignText(a, k, -1)} Con $K$ ${signWord(K.sign())}, el cociente es ${signWord(sL)}.`,
        r`${limL} f(x) = ${infTex(sL)}`,
        { prompt: r`¿Cuánto vale el límite por la izquierda? Responde $\infty$ o $-\infty$.`, answer: ans.special(infName(sL)) },
      ),
      step(
        r`${powerSignText(a, k, 1)} Con $K$ ${signWord(K.sign())}, el cociente es ${signWord(sR)}.`,
        r`${limR} f(x) = ${infTex(sR)}`,
      ),
      step(
        exists
          ? r`Los dos límites laterales coinciden, así que el límite bilateral existe en el sentido infinito.`
          : r`Los límites laterales son distintos (uno va a $\infty$ y el otro a $-\infty$): el límite bilateral **no existe**.`,
        exists ? r`${lim} f(x) = ${infTex(sL)}` : r`${lim} f(x) \text{ no existe}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: asíntotas verticales                                           */
/* -------------------------------------------------------------------------- */

interface AsymBuilt {
  f: RF;
  expanded: boolean;
}

function buildAsym(rng: Rng, level: Level): AsymBuilt {
  const c = rng.pick([1, -1, 2, -2, 3, -3]);
  if (level === 1) {
    if (rng.bool(0.25)) {
      const [p, z] = rng.distinctInts(2, -5, 5);
      return { f: { c, zeros: [{ root: z!, mult: 1 }], poles: [{ root: p!, mult: 2 }] }, expanded: false };
    }
    const [p, q, z] = rng.distinctInts(3, -5, 5);
    const zeros = rng.bool(0.6) ? [{ root: z!, mult: 1 }] : [];
    return { f: { c, zeros, poles: [{ root: p!, mult: 1 }, { root: q!, mult: 1 }] }, expanded: false };
  }
  if (level === 2) {
    // Con un hueco (factor común), uno o dos polos.
    const [h, p, q, z] = rng.distinctInts(4, -5, 5);
    const twoPoles = rng.bool(0.5);
    const zeros: Fac[] = [{ root: h!, mult: 1 }];
    if (!twoPoles && rng.bool(0.7)) zeros.push({ root: z!, mult: 1 });
    const poles: Fac[] = [{ root: h!, mult: 1 }, { root: p!, mult: rng.pick([1, 2]) }];
    if (twoPoles) poles.push({ root: q!, mult: 1 });
    return { f: { c, zeros, poles }, expanded: false };
  }
  // Nivel 3: cuadráticas desarrolladas, hay que factorizar.
  const [h, p, q, z] = rng.distinctInts(4, -6, 6);
  const kind = rng.pick(['hueco-doble', 'hueco-simple', 'dos-polos']);
  if (kind === 'hueco-doble') {
    return { f: { c, zeros: [{ root: h!, mult: 1 }, { root: z!, mult: 1 }], poles: [{ root: h!, mult: 1 }, { root: p!, mult: 1 }] }, expanded: true };
  }
  if (kind === 'hueco-simple') {
    return { f: { c, zeros: [{ root: h!, mult: 1 }], poles: [{ root: h!, mult: 1 }, { root: p!, mult: 1 }] }, expanded: true };
  }
  return { f: { c, zeros: [{ root: z!, mult: 1 }], poles: [{ root: p!, mult: 1 }, { root: q!, mult: 1 }] }, expanded: true };
}

const sortedRoots = (fs: Fac[]): number[] => [...new Set(fs.map((p) => p.root))].sort((x, y) => x - y);

function asintotas(rng: Rng, level: Level): Problem {
  const { f, expanded } = buildAsym(rng, level);
  const reduced = cancel(f);
  const candidates = sortedRoots(f.poles);
  const vas = sortedRoots(reduced.poles);
  const holes = candidates.filter((x) => !vas.includes(x));
  const shown = expanded ? expandedTex(f) : factoredTex(f);
  const list = (xs: number[]): string => fmt.list(xs.map((x) => fmt.num(x)));
  const eqList = (xs: number[]): string => xs.map((x) => `x = ${fmt.num(x)}`).join(r`,\ `);

  const steps: SolutionStep[] = [];
  if (expanded) {
    steps.push(
      step(
        r`Factoriza el numerador y el denominador: las asíntotas dependen de los factores del denominador que no se cancelan.`,
        r`f(x) = ${factoredTex(f)}`,
      ),
    );
  }
  steps.push(
    step(
      r`Una asíntota vertical solo puede estar donde el denominador vale $0$. Iguala a cero cada factor del denominador para obtener los candidatos.`,
      r`\text{Candidatos: } ${eqList(candidates)}`,
      { prompt: r`¿Qué valores de $x$ anulan el denominador? Escribe todos.`, answer: ans.set(candidates, { label: 'x' }) },
    ),
  );
  for (const h of holes) {
    const v = evalRF(reduced, h);
    steps.push(
      step(
        r`En $x = ${fmt.num(h)}$ el factor $${factorTex(h)}$ aparece arriba y abajo y se cancela. Para $x \neq ${fmt.num(h)}$ la función es igual a la que queda, y esa sí tiene un valor finito en $${fmt.num(h)}$: no hay asíntota, solo un hueco.`,
        r`\lim_{x \to ${fmt.num(h)}} f(x) = ${fmt.num(v)}`,
      ),
    );
  }
  for (const p of vas) {
    const m = reduced.poles.find((q) => q.root === p)!.mult;
    steps.push(
      step(
        r`En $x = ${fmt.num(p)}$ el factor $${factorTex(p, m)}$ sigue en el denominador y el numerador no se anula: el valor absoluto de $f$ crece sin límite al acercarse a $${fmt.num(p)}$. Hay una asíntota vertical.`,
        r`x = ${fmt.num(p)}`,
      ),
    );
  }
  steps.push(
    step(
      vas.length === 1
        ? r`Reúne el resultado: la función tiene una sola asíntota vertical.`
        : r`Reúne los resultados: la función tiene ${vas.length} asíntotas verticales.`,
      r`${eqList(vas)}`,
    ),
  );

  return {
    variant: 'asintotas',
    statement: r`Halla las asíntotas verticales de $f(x) = ${shown}$. Escribe los valores de $x$ separados por comas.`,
    answer: ans.set(vas, { label: 'x' }),
    oracle: { kind: 'roots', lhs: denEx(reduced.poles), rhs: '0' },
    seconds: level === 1 ? 50 : level === 2 ? 90 : 130,
    hints: [
      r`Busca los valores de $x$ que anulan el denominador. Luego revisa si el numerador también se anula ahí: en ese caso el factor se cancela.`,
      holes.length
        ? r`En esta función hay un factor que aparece arriba y abajo. Donde se cancela, el límite es un número y no hay asíntota.`
        : r`Verifica en cada candidato que el numerador no vale $0$: entonces el límite es infinito.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: límites leídos de una gráfica                                  */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const b = build(rng, level === 3 ? 3 : level);
  // En la gráfica siempre se muestra la forma factorizada: la lectura no necesita álgebra.
  const { f, a, k } = b;
  const aTex = fmt.num(a);
  const K = restValue(f, a);
  const sL = sideSign(K, k, -1);
  const sR = sideSign(K, k, 1);
  const exists = sL === sR;
  const roots = [...f.poles.map((p) => p.root), ...f.zeros.map((z) => z.root)];
  const lo = Math.min(...roots) - 3;
  const hi = Math.max(...roots) + 3;
  const xWin: [number, number] = [Math.min(lo, a - 4), Math.max(hi, a + 4)];
  const lim = r`\lim_{x \to ${aTex}}`;
  const limL = r`\lim_{x \to ${aTex}^{-}}`;
  const limR = r`\lim_{x \to ${aTex}^{+}}`;
  const dir = (s: number): string => (s > 0 ? 'sube' : 'baja');
  const poleList = sortedRoots(f.poles);

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una función $f$ y sus asíntotas verticales (rectas punteadas). Úsala para hallar los límites en $x = ${aTex}$. ${FORMAT_NOTE_DNE}`,
    figure: graph({
      x: xWin,
      y: [-8, 8],
      fns: [{ expr: rfExpr(f), color: 'azul' }],
      vlines: poleList.map((p) => ({ at: p, color: 'rojo', dashed: true })),
      alt: `Gráfica de una función con ${poleList.length === 1 ? 'una asíntota vertical punteada' : 'dos asíntotas verticales punteadas'}. La curva se aleja de la ventana hacia arriba o hacia abajo al acercarse a cada asíntota.`,
    }),
    answer: ans.multi([
      [r`$${limL} f(x) =$`, ans.special(infName(sL))],
      [r`$${limR} f(x) =$`, ans.special(infName(sR))],
      [r`$${lim} f(x) =$`, ans.special(exists ? infName(sL) : 'dne')],
    ]),
    answerLatex: r`${limL} f(x) = ${infTex(sL)};\quad ${limR} f(x) = ${infTex(sR)};\quad ${lim} f(x) ${exists ? `= ${infTex(sL)}` : r`\text{ no existe}`}`,
    oracle: [
      { kind: 'limit', f: rfExpr(f), at: a, side: 'left', part: 0 },
      { kind: 'limit', f: rfExpr(f), at: a, side: 'right', part: 1 },
      { kind: 'limit', f: rfExpr(f), at: a, part: 2 },
    ],
    seconds: 60,
    hints: [
      r`Coloca el dedo sobre la curva a la izquierda de la recta $x = ${aTex}$ y desplázalo hacia la recta: ¿la curva sube o baja? Repite por la derecha.`,
      r`Si la curva sube de un lado y baja del otro, el límite bilateral no existe. Si va al mismo lado de la gráfica por ambos lados, existe y es infinito.`,
    ],
    solution: [
      step(
        r`La recta punteada $x = ${aTex}$ es una asíntota vertical: al acercarse a ella la curva se aleja de la ventana. Hay que mirar qué hace en cada lado.`,
      ),
      step(
        r`Por la izquierda de $${aTex}$ la curva ${dir(sL)}: los valores de $f$ ${sL > 0 ? 'crecen' : 'decrecen'} sin límite.`,
        r`${limL} f(x) = ${infTex(sL)}`,
        { prompt: r`¿Cuánto vale el límite por la izquierda? Responde $\infty$ o $-\infty$.`, answer: ans.special(infName(sL)) },
      ),
      step(r`Por la derecha de $${aTex}$ la curva ${dir(sR)}.`, r`${limR} f(x) = ${infTex(sR)}`),
      step(
        exists
          ? r`Los dos lados van en la misma dirección, así que el límite bilateral existe en el sentido infinito.`
          : r`Un lado sube y el otro baja: los límites laterales son distintos y el límite bilateral **no existe**.`,
        exists ? r`${lim} f(x) = ${infTex(sL)}` : r`${lim} f(x) \text{ no existe}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/infinitos',

  lesson: {
    intro: r`A veces, al acercarte a un valor $a$, los valores de $f(x)$ se disparan: crecen sin tope hacia arriba o se hunden sin tope hacia abajo. Entonces se escribe $\lim_{x \to a} f(x) = \infty$ (o $-\infty$). El infinito no es un número: es la forma de describir *cómo* falla el límite. Cuando esto ocurre, la gráfica se pega a una recta vertical $x = a$ llamada **asíntota vertical**.`,

    visual: {
      text: r`Mira la gráfica de $f(x) = \dfrac{1}{x - 1}$. La recta \verde{punteada verde} es $x = 1$. Al acercarte a ella por la izquierda sigues la rama \rojo{roja}, que se hunde; por la derecha sigues la rama \azul{azul}, que se dispara:

$$\lim_{x \to 1^{-}} \frac{1}{x - 1} = \rojo{-\infty}, \qquad \lim_{x \to 1^{+}} \frac{1}{x - 1} = \azul{\infty}$$

Como los dos lados no coinciden, el límite bilateral **no existe**. En la segunda figura, $\dfrac{1}{(x + 2)^2}$ sube por los dos lados: el cuadrado nunca es negativo y por eso ambos lados coinciden. La tabla confirma la primera figura con números.`,
      figures: [
        {
          figure: graph({
            x: [-3, 5],
            y: [-8, 8],
            fns: [
              { expr: '1/(x-1)', color: 'rojo', domain: [-3, 0.95] },
              { expr: '1/(x-1)', color: 'azul', domain: [1.05, 5] },
            ],
            vlines: [{ at: 1, color: 'verde', dashed: true, label: r`x = 1` }],
            alt: `Gráfica de uno entre equis menos uno. La rama roja, a la izquierda de la recta vertical punteada x igual a uno, baja hacia menos infinito. La rama azul, a la derecha, sube hacia más infinito.`,
          }),
          caption: r`Rama \rojo{roja}: $-\infty$. Rama \azul{azul}: $\infty$. La recta \verde{$x = 1$} es la asíntota.`,
        },
        {
          figure: graph({
            x: [-6, 2],
            y: [-2, 10],
            fns: [{ expr: '1/(x+2)^2', color: 'morado' }],
            vlines: [{ at: -2, color: 'verde', dashed: true, label: r`x = -2` }],
            alt: `Gráfica de uno entre el cuadrado de equis más dos. Las dos ramas, a cada lado de la recta vertical punteada x igual a menos dos, suben hacia más infinito.`,
          }),
          caption: r`Aquí los dos lados suben: $\lim_{x \to -2} \dfrac{1}{(x + 2)^2} = \infty$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, '0.9', '0.99', '0.999', '1.001', '1.01', '1.1'],
            rows: [[r`$\dfrac{1}{x - 1}$`, '-10', '-100', '-1000', '1000', '100', '10']],
            alt: 'Tabla de valores de uno entre equis menos uno. Para equis igual a cero punto nueve, cero punto noventa y nueve y cero punto novecientos noventa y nueve da menos diez, menos cien y menos mil. Para uno punto cero cero uno, uno punto cero uno y uno punto uno da mil, cien y diez.',
          }),
          caption: r`Cuanto más cerca de $1$, más grande es el valor absoluto, y el signo depende del lado.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas hacia un número, digamos el tres, y que una función te dice a qué altura está la curva en cada paso. A veces, mientras más te acercas al tres, más se dispara la altura: mil, un millón, mil millones. Si crece sin tope, decimos que el límite es infinito. Si se hunde sin tope, es menos infinito. ' +
        'Cuidado: infinito no es un número, es una manera de contar cómo se comporta la función. ' +
        'Para saber hacia dónde se va, revisa el signo. Primero acércate por la izquierda, con valores un poquito menores que el tres; luego por la derecha, con valores un poquito mayores. ' +
        'Si el factor que se vuelve cero cambia de signo al cruzar, un lado sube y el otro baja, y el límite completo no existe. Si ese factor está elevado a una potencia par, nunca es negativo y los dos lados coinciden. ' +
        'La recta vertical a la que se pega la gráfica se llama asíntota vertical.',
      mnemonic: 'Abajo cero, arriba no cero: infinito. Y el signo lo decide cada lado.',
      selfTalk: '¿Por qué un uno entre equis al cuadrado se dispara hacia arriba por los dos lados, pero un uno entre equis sube por un lado y baja por el otro?',
    },

    reading: {
      text: r`**Definición.** Se escribe $\lim_{x \to a} f(x) = \infty$ cuando $f(x)$ crece sin cota al acercarse $x$ a $a$ (con $x \neq a$); análogamente, $\lim_{x \to a} f(x) = -\infty$ cuando decrece sin cota. Lo mismo vale para los límites laterales $x \to a^{+}$ y $x \to a^{-}$. Estrictamente, estos límites **no existen** como número real: el símbolo $\pm\infty$ describe la manera en que divergen.

**Asíntota vertical.** La recta $x = a$ es una asíntota vertical de $f$ si al menos uno de los límites $\lim_{x \to a^{\pm}} f(x)$ es $\infty$ o $-\infty$.

**Procedimiento** para $\lim_{x \to a} \dfrac{N(x)}{D(x)}$ cuando $D(a) = 0$ y $N(a) \neq 0$:

1. Factoriza y escribe $f(x) = \dfrac{R(x)}{(x - a)^{k}}$, con $R(a) = K \neq 0$.
2. Para $x$ cerca de $a$, $R(x)$ conserva el signo de $K$.
3. El signo de $(x - a)^{k}$ es negativo si $x < a$ y $k$ es impar; en cualquier otro caso es positivo.
4. El signo de $f$ es el de $K$ por el de $(x - a)^{k}$, y $|f(x)|$ crece sin límite.

**Notas.**

- Si $k$ es par, los dos lados coinciden y el límite bilateral es $\infty$ o $-\infty$; si $k$ es impar, los laterales son opuestos y el límite bilateral no existe.
- Si $N(a) = 0$ y $D(a) = 0$, el factor $(x - a)$ aparece en ambos y la situación es otra (forma $0/0$): primero hay que cancelar. No siempre queda una asíntota.`,
      terms: [
        { term: 'Límite infinito', def: r`Descripción de una función que crece o decrece sin cota cuando $x$ se acerca a $a$: $\lim_{x \to a} f(x) = \pm\infty$.` },
        { term: 'Asíntota vertical', def: r`Recta $x = a$ a la que la gráfica se acerca sin tocarla porque algún límite lateral en $a$ es $\pm\infty$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = \dfrac{c}{(x - a)^{k}}$. Antes de mover cada deslizador, **predice** qué pasará con la curva. 1) Deja $k = 1$ y mueve $a$: ¿qué sigue a la recta punteada? 2) Cambia el signo de $c$: ¿qué rama se invierte? 3) Pon $k = 2$ y repite: ¿qué cambió en los dos lados? Después completa: con $k = 1$ los lados son ____ y con $k = 2$ los lados son ____. Mira también las lecturas de $f$ muy cerca de $a$ por cada lado.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'c', label: 'c', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: 1, max: 2, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-8, 8],
          fns: [{ expr: 'c/(x-a)^k', color: 'azul' }],
          vlines: [{ at: 'a', color: 'rojo', dashed: true }],
          alt: `Gráfica de c entre equis menos a elevado a k, con una recta vertical punteada roja en x igual a a. La curva se dispara hacia arriba o hacia abajo cerca de esa recta.`,
        }),
        readouts: [
          { label: r`Asíntota vertical: $x =$`, expr: 'a', decimals: 1 },
          { label: r`$f$ un poco a la izquierda ($x = a - 0.01$)`, expr: 'c/((-0.01)^k)', decimals: 0 },
          { label: r`$f$ un poco a la derecha ($x = a + 0.01$)`, expr: 'c/(0.01^k)', decimals: 0 },
        ],
        prompt: r`Observa cómo cambian los signos de las dos lecturas al pasar de $k = 1$ a $k = 2$, y qué pasa con la recta \rojo{punteada} al mover $a$.`,
      },
    },

    formulas: [
      r`\lim_{x \to a^{+}} \frac{1}{x - a} = \infty, \qquad \lim_{x \to a^{-}} \frac{1}{x - a} = -\infty`,
      r`\lim_{x \to a} \frac{1}{(x - a)^{2}} = \infty`,
      r`\lim_{x \to a^{\pm}} \frac{N(x)}{D(x)} \text{ es } \infty \text{ o } -\infty \quad \text{si } D(a) = 0 \text{ y } N(a) \neq 0 \text{ (se decide el signo en cada lado)}`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to 0} \dfrac{1}{x} = \infty$`,
        right: r`$\lim_{x \to 0^{+}} \dfrac{1}{x} = \infty$, $\lim_{x \to 0^{-}} \dfrac{1}{x} = -\infty$, y el límite bilateral no existe`,
        why: r`Se mira un solo lado. Si el factor que se anula está a una potencia impar, cambia de signo al cruzar $a$ y los dos lados van a infinitos opuestos. Calcula siempre los dos laterales.`,
      },
      {
        wrong: r`«$x = 1$ es una asíntota vertical de $\dfrac{x^2 - 1}{x - 1}$ porque el denominador vale $0$»`,
        right: r`$\dfrac{x^2 - 1}{x - 1} = x + 1$ para $x \neq 1$, así que $\lim_{x \to 1} = 2$: hay un hueco, no una asíntota`,
        why: r`El denominador en cero no basta: si el numerador también se anula, el factor se cancela. Comprueba que el numerador **no** valga $0$ en ese punto.`,
      },
      {
        wrong: r`$\dfrac{5}{0} = \infty$`,
        right: r`$\dfrac{5}{0}$ no está definido; lo que sí vale es $\lim_{x \to 0^{+}} \dfrac{5}{x} = \infty$`,
        why: r`Dividir entre cero no da infinito. Lo que ocurre es que el cociente crece sin cota cuando el denominador *tiende* a $0$. Escribe siempre el límite, no la fracción.`,
      },
    ],

    realWorld: r`En un modelo de costos, el costo de eliminar un porcentaje $p$ de un contaminante, $C = \dfrac{k\,p}{100 - p}$, se dispara cuando $p \to 100$: la asíntota vertical indica un valor que el modelo nunca puede alcanzar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'bilateral':
        return bilateral(rng, level);
      case 'asintotas':
        return asintotas(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return lateral(rng, level);
    }
  },
});
