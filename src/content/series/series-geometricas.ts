/**
 * Series geométricas: convergencia según la razón, suma a/(1 − r), valores de x para los que converge
 * y expresión de decimales periódicos como fracción.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, gcd, Frac } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['suma', 'clasificar', 'valores-x', 'periodico'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Pares (P, Q) coprimos con P < Q para razones propias. */
const PAIRS: [number, number][] = [
  [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [2, 7], [3, 7], [1, 8], [3, 8],
];

/** `P^{k n + e}` en LaTeX (`k` = multiplicador de n; sin 1 ni exponentes triviales). */
function powTex(base: number, k: number, e: number): string {
  const nPart = k === 1 ? 'n' : `${k}n`;
  const ePart = e === 0 ? '' : ` + ${e}`;
  return `${base}^{${nPart}${ePart}}`;
}

/** Misma potencia como expresión del motor. */
const powExpr = (base: number, k: number, e: number): string => `${base}^(${k}*n+${e})`;

/** Descripción de una serie `Σ c·s^n·P^{i n + e} / Q^{j n + f}`. */
interface GeoSpec {
  c: number;
  s: 1 | -1;
  P: number;
  i: number;
  e: number;
  Q: number;
  j: number;
  f: number;
}

const ratioOf = (g: GeoSpec): Frac => F(g.s * g.P ** g.i, g.Q ** g.j);

/** Término a_n en LaTeX. El signo (−1) se incorpora a la base del numerador: (−P)^{n+e}. */
function termTex(g: GeoSpec): string {
  const coef = g.c === 1 ? '' : `${g.c}${r`\cdot `}`;
  let pow: string;
  if (g.P === 1) pow = g.s === -1 ? '(-1)^{n}' : '';
  else pow = g.s === -1 ? `(-${g.P})^{${g.i === 1 ? 'n' : `${g.i}n`}${g.e === 0 ? '' : ` + ${g.e}`}}` : powTex(g.P, g.i, g.e);
  const num = `${coef}${pow}` || '1';
  return r`\frac{${num}}{${powTex(g.Q, g.j, g.f)}}`;
}

/** Término a_n como expresión del motor. */
function termExpr(g: GeoSpec): string {
  if (g.P === 1) return `${g.c}*${g.s === -1 ? '(-1)^n' : '1'}/${powExpr(g.Q, g.j, g.f)}`;
  return `${g.c}*(${g.s * g.P})^(${g.i}*n+${g.e})/${powExpr(g.Q, g.j, g.f)}`;
}

/** Primer término cuando n = m. */
function firstTerm(g: GeoSpec, m: number): Frac {
  const base = g.P === 1 ? g.s ** m : (g.s * g.P) ** (g.i * m + g.e);
  return F(g.c * base, g.Q ** (g.j * m + g.f));
}

/** Ofrece una mejor explicación de cómo se llega a a·rⁿ a partir de las potencias. */
function rewriteStep(g: GeoSpec, m: number, ratio: Frac): SolutionStep {
  const first = firstTerm(g, m);
  const needsWork = g.i !== 1 || g.j !== 1 || g.e !== 0 || g.f !== 0 || g.s === -1 || g.c !== 1;
  const text = needsWork
    ? r`Reescribe el término como $a \cdot r^{n}$: junta las potencias de $n$ (usa $b^{kn} = (b^{k})^{n}$ y $b^{n+e} = b^{e} b^{n}$). La razón $r$ es lo que se multiplica al pasar de un término al siguiente.`
    : r`El término ya tiene la forma $a \cdot r^{n}$ con $r = ${fmt.num(ratio)}$.`;
  return step(text, r`r = ${fmt.num(ratio)}`, { prompt: r`¿Cuánto vale la razón $r$?`, answer: ans.frac(ratio) });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma de una serie geométrica convergente                       */
/* -------------------------------------------------------------------------- */

function sumaGeometrica(rng: Rng, level: Level): Problem {
  const [P, Q] = rng.pick(PAIRS);
  let g: GeoSpec;
  let m: number;
  if (level === 1) {
    g = { c: rng.int(1, 5), s: 1, P, i: 1, e: 0, Q, j: 1, f: 0 };
    m = rng.pick([0, 0, 1]);
  } else if (level === 2) {
    g = { c: rng.int(1, 4), s: rng.bool(0.4) ? -1 : 1, P, i: 1, e: rng.int(0, 2), Q, j: 1, f: rng.int(0, 2), };
    m = rng.int(0, 2);
  } else {
    g = {
      c: rng.int(1, 4),
      s: rng.bool(0.5) ? -1 : 1,
      P: rng.pick([2, 3]),
      i: 1,
      e: rng.int(0, 2),
      Q: rng.pick([2, 3, 5].filter((q) => q !== 0)),
      j: 2,
      f: rng.int(0, 2),
      };
    m = rng.int(1, 3);
  }
  if (g.P === 1) g.e = 0;
  if (g.P === g.Q) return sumaGeometrica(rng, level);
  const ratio = ratioOf(g);
  if (ratio.abs().cmp(1) >= 0) return sumaGeometrica(rng, level);
  const first = firstTerm(g, m);
  const S = first.div(F(1).sub(ratio));
  const sumTex = r`\sum_{n=${m}}^{\infty} ${termTex(g)}`;
  return {
    variant: 'suma',
    statement: r`Calcula la suma de la serie geométrica $\displaystyle ${sumTex}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(S),
    oracle: { kind: 'sum', term: termExpr(g), from: m, to: 'inf' },
    seconds: level === 1 ? 80 : 130,
    hints: [
      r`Una serie geométrica $\sum_{n=m}^{\infty} a\,r^{n-m}$ converge a $\frac{a}{1-r}$ cuando $|r| < 1$, donde $a$ es el primer término.`,
      r`Calcula el primer término sustituyendo $n = ${m}$ y la razón dividiendo un término entre el anterior.`,
    ],
    solution: [
      rewriteStep(g, m, ratio),
      step(
        r`Como $|r| = ${fmt.num(ratio.abs())} < 1$, la serie **converge**. El primer término (en $n = ${m}$) es $a$.`,
        r`a = ${fmt.num(first)}`,
        { prompt: r`¿Cuánto vale el primer término $a$?`, answer: ans.frac(first) },
      ),
      step(r`Aplica la fórmula $S = \frac{a}{1 - r}$.`, r`S = \frac{${fmt.num(first)}}{1 - ${ratio.sign() < 0 ? `(${fmt.num(ratio)})` : fmt.num(ratio)}} = ${fmt.num(S)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: razón y clasificación                                          */
/* -------------------------------------------------------------------------- */

function clasificarGeometrica(rng: Rng, level: Level): Problem {
  let g: GeoSpec;
  const wantConverge = rng.bool(0.5);
  for (let tries = 0; ; tries++) {
    const P = rng.pick([2, 3, 4, 5, 7]);
    const Q = rng.pick([2, 3, 4, 5, 7, 8, 9]);
    if (P === Q) continue;
    const i = level === 1 ? 1 : rng.pick([1, 1, 2]);
    const j = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
    if (P === Q) continue;
    g = {
      c: level === 1 ? 1 : rng.int(1, 5),
      s: level >= 2 && i === 1 && rng.bool(0.4) ? -1 : 1,
      P, i, e: level === 1 ? 0 : rng.int(0, 2),
      Q, j, f: level === 1 ? 0 : rng.int(0, 1),
    };
    const ratio = ratioOf(g);
    const mag = ratio.abs();
    const ok = wantConverge ? mag.cmp(1) < 0 : mag.cmp(1) >= 0;
    if (ok && mag.d <= 600 && mag.n <= 600 && (level === 3 || mag.cmp(1) !== 0)) break;
    if (tries > 200) throw new Error('clasificar: sin candidato');
  }
  // Caso con |r| = 1 en nivel 3 (a veces): 4^n / 2^{2n}.
  if (level === 3 && rng.bool(0.15)) g = { c: rng.int(1, 4), s: rng.pick([1, -1] as const), P: 4, i: 1, e: 0, Q: 2, j: 2, f: rng.int(0, 1) };
  const ratio = ratioOf(g);
  const conv = ratio.abs().cmp(1) < 0;
  const m = level === 1 ? 0 : rng.int(0, 1);
  const reason = conv
    ? r`$|r| = ${fmt.num(ratio.abs())} < 1$, así que la serie **converge**.`
    : ratio.abs().equals(1)
      ? r`$|r| = 1$: los términos no tienden a $0$ (su valor absoluto es constante), así que la serie **diverge**.`
      : r`$|r| = ${fmt.num(ratio.abs())} > 1$, así que la serie **diverge**.`;
  const oracle: Oracle = { kind: 'value', expr: ratio.toExpr(), part: 0 };
  return {
    variant: 'clasificar',
    statement: r`Para la serie $\displaystyle\sum_{n=${m}}^{\infty} ${termTex(g)}$, halla la razón $r$ de la serie geométrica (como entero o fracción simplificada, con su signo) y decide si converge o diverge.`,
    answer: ans.multi([
      [r`Razón $r$`, ans.frac(ratio)],
      [r`La serie`, ans.choice([r`Converge`, r`Diverge`, r`No se puede decidir con el criterio de la serie geométrica`], conv ? 0 : 1, { fixedOrder: true })],
    ]),
    oracle,
    seconds: 100,
    hints: [
      r`Escribe el término como $a \cdot r^{n}$. La razón es el factor que se multiplica al pasar de $a_n$ a $a_{n+1}$.`,
      r`Una serie geométrica converge si y solo si $|r| < 1$.`,
    ],
    solution: [
      rewriteStep(g, m, ratio),
      step(r`Compara $|r|$ con $1$: la serie geométrica converge si y solo si $|r| < 1$.`, r`|r| = ${fmt.num(ratio.abs())}`),
      step(reason),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valores de x para los que converge                             */
/* -------------------------------------------------------------------------- */

function valoresX(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? 'x' : level === 2 ? rng.pick(['centro', 'centro', 'lineal']) : rng.pick(['lineal', 'inverso', 'inverso']);
  let tex: string;
  let hint: string;
  let answerStr: string;
  let signExpr: string;
  let sol: SolutionStep[];
  if (kind === 'x') {
    const R = rng.int(2, 9);
    tex = r`\sum_{n=0}^{\infty} \frac{x^{n}}{${R}^{n}}`;
    answerStr = ex.interval(-R, R);
    signExpr = `1 - (x/${R})^2`;
    sol = [
      step(r`Reescribe como serie geométrica: $\frac{x^{n}}{${R}^{n}} = \left(\frac{x}{${R}}\right)^{n}$, con razón $r = \frac{x}{${R}}$.`, r`\sum_{n=0}^{\infty} \left(\frac{x}{${R}}\right)^{n}`),
      step(r`Converge si y solo si $|r| < 1$.`, r`\left|\frac{x}{${R}}\right| < 1`),
      step(r`Multiplica por $${R}$ y quita el valor absoluto.`, r`|x| < ${R} \iff -${R} < x < ${R}`),
    ];
  } else if (kind === 'centro') {
    const a = rng.intNZ(-5, 5);
    const R = rng.int(2, 7);
    const base = a > 0 ? `x - ${a}` : `x + ${-a}`;
    tex = r`\sum_{n=0}^{\infty} \frac{(${base})^{n}}{${R}^{n}}`;
    answerStr = ex.interval(a - R, a + R);
    signExpr = `1 - ((x - (${a}))/${R})^2`;
    sol = [
      step(r`Reescribe como serie geométrica de razón $r = \frac{${base}}{${R}}$.`, r`\sum_{n=0}^{\infty} \left(\frac{${base}}{${R}}\right)^{n}`),
      step(r`Converge si y solo si $|r| < 1$.`, r`\left|\frac{${base}}{${R}}\right| < 1 \iff |${base}| < ${R}`),
      step(r`Quita el valor absoluto y despeja $x$ (${a > 0 ? `suma ${a}` : `resta ${-a}`} en cada parte).`, r`${a - R} < x < ${a + R}`, {
        prompt: r`¿Cuánto vale $${a} - ${R}$, el extremo izquierdo?`,
        answer: ans.num(a - R),
      }),
    ];
  } else if (kind === 'lineal') {
    let p = 2, q = 1, R = 2;
    do {
      p = rng.int(2, 4);
      q = rng.intNZ(-4, 4);
      R = rng.int(2, 8);
    } while (gcd(gcd(p, Math.abs(q)), R) !== 1);
    const lin = r`${p}x ${q > 0 ? '+' : '-'} ${Math.abs(q)}`;
    const lo = F(-R - q, p);
    const hi = F(R - q, p);
    tex = r`\sum_{n=0}^{\infty} \left(\frac{${lin}}{${R}}\right)^{n}`;
    answerStr = ex.interval(lo, hi);
    signExpr = `1 - ((${p}*x + (${q}))/${R})^2`;
    sol = [
      step(r`La serie ya es geométrica con razón $r = \frac{${lin}}{${R}}$. Converge si y solo si $|r| < 1$.`, r`\left|\frac{${lin}}{${R}}\right| < 1 \iff |${lin}| < ${R}`),
      step(r`Quita el valor absoluto: $-${R} < ${lin} < ${R}$.`, r`-${R} < ${lin} < ${R}`),
      step(
        r`${q > 0 ? `Resta ${q}` : `Suma ${-q}`} en las tres partes y divide entre $${p}$ (es positivo, no cambia el sentido de las desigualdades).`,
        r`${fmt.num(lo)} < x < ${fmt.num(hi)}`,
        { prompt: r`Del lado derecho queda $${p}x < ${R - q}$. ¿Cuánto vale el extremo derecho de $x$?`, answer: ans.frac(hi) },
      ),
    ];
  } else {
    const R = rng.int(2, 6);
    const a = rng.pick([0, 0, rng.intNZ(-3, 3)]);
    const base = a === 0 ? 'x' : a > 0 ? `x - ${a}` : `x + ${-a}`;
    tex = r`\sum_{n=0}^{\infty} \left(\frac{${R}}{${base}}\right)^{n}`;
    answerStr = `${ex.interval('-inf', a - R)} U ${ex.interval(a + R, 'inf')}`;
    signExpr = `1 - (${R}/(x - (${a})))^2`;
    sol = [
      step(r`La serie es geométrica con razón $r = \frac{${R}}{${base}}$ (definida si $${base} \ne 0$). Converge si y solo si $|r| < 1$.`, r`\left|\frac{${R}}{${base}}\right| < 1`),
      step(r`Multiplica por $|${base}|$ (positivo) y divide: la condición es $|${base}| > ${R}$.`, r`|${base}| > ${R}`),
      step(
        r`Un valor absoluto mayor que $${R}$ da dos casos: $${base} > ${R}$ o $${base} < -${R}$. Despeja $x$ en cada uno.`,
        r`x < ${a - R} \quad \text{o} \quad x > ${a + R}`,
        { prompt: r`¿Para qué valor de $x$ se cumple $${base} = ${R}$ (el extremo derecho)?`, answer: ans.num(a + R) },
      ),
    ];
  }
  return {
    variant: 'valores-x',
    statement: r`Halla todos los valores de $x$ para los que converge la serie $\displaystyle ${tex}$. Escribe la respuesta en notación de intervalos.`,
    answer: ans.interval(answerStr),
    oracle: { kind: 'sign', expr: signExpr, is: '>0' },
    seconds: level === 1 ? 70 : 140,
    hints: [
      r`Identifica la razón $r$ de la serie geométrica: converge si y solo si $|r| < 1$.`,
      r`Resuelve la desigualdad $|r| < 1$ para $x$. Recuerda que $|u| < c$ significa $-c < u < c$ y $|u| > c$ significa $u < -c$ o $u > c$.`,
    ],
    solution: sol,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: decimales periódicos                                           */
/* -------------------------------------------------------------------------- */

const pad = (n: number, k: number): string => String(n).padStart(k, '0');

function periodico(rng: Rng, level: Level): Problem {
  const k = level === 1 ? rng.int(1, 2) : level === 2 ? rng.int(1, 3) : rng.int(2, 3);
  const kind = level === 1 ? 'puro' : level === 2 ? rng.pick(['puro', 'entero']) : rng.pick(['prefijo', 'entero', 'prefijo']);
  let block = 1;
  for (let t = 0; t < 100; t++) {
    block = rng.int(1, 10 ** k - 2);
    if (String(block).length <= k) break;
  }
  const blockStr = pad(block, k);
  const base = 10 ** k;
  const prefix = rng.int(1, 9);
  const whole = rng.int(1, 5);
  const B = F(block, base - 1);
  let x = B;
  if (kind === 'prefijo') x = F(prefix, 10).add(B.div(10));
  if (kind === 'entero') x = B.add(whole);
  const pureDec = r`0.\overline{${blockStr}}`;
  const dec = kind === 'prefijo' ? r`0.${prefix}\overline{${blockStr}}` : kind === 'entero' ? r`${whole}.\overline{${blockStr}}` : pureDec;
  const decimals = (kind === 'prefijo' ? String(prefix) : '') + blockStr.repeat(Math.ceil(16 / k));
  const oracleExpr = `${kind === 'entero' ? whole : 0}.${decimals}`;
  const terms = (k === 3 ? [0, 1] : [0, 1, 2]).map((i) => `0.${'0'.repeat(k * i)}${blockStr}`).join(' + ');
  const aRaw = r`\frac{${block}}{${base}}`;
  const steps: SolutionStep[] = [];
  if (kind === 'prefijo') {
    steps.push(
      step(
        r`Separa la parte que no se repite. Lo que sigue al primer decimal es $${pureDec}$ corrido un lugar, es decir, dividido entre $10$.`,
        r`${dec} = \frac{${prefix}}{10} + \frac{1}{10} \cdot ${pureDec}`,
      ),
    );
  } else if (kind === 'entero') {
    steps.push(step(r`Separa la parte entera: $${dec} = ${whole} + ${pureDec}$.`, r`${dec} = ${whole} + ${pureDec}`));
  }
  steps.push(
    step(
      r`Escribe $${pureDec}$ como suma de infinitos términos: es una serie geométrica con primer término $a = ${aRaw}$ y razón $r = \frac{1}{${base}}$ (cada bloque se corre ${k} ${k === 1 ? 'lugar' : 'lugares'}).`,
      r`${pureDec} = ${terms} + \cdots`,
      { prompt: r`¿Cuánto vale la razón $r$ (como fracción)?`, answer: ans.frac(1, base) },
    ),
    step(
      r`Como $|r| < 1$ la serie converge a $\frac{a}{1 - r}$. Simplifica.`,
      r`${pureDec} = \frac{${aRaw}}{1 - \frac{1}{${base}}} = \frac{${block}}{${base - 1}}${F(block, base - 1).d === base - 1 ? '' : ` = ${fmt.num(B)}`}`,
    ),
  );
  if (kind === 'prefijo') {
    steps.push(
      step(
        r`Sustituye en la descomposición y suma las fracciones.`,
        r`${dec} = \frac{${prefix}}{10} + \frac{1}{10} \cdot ${fmt.num(B)} = ${fmt.num(x)}`,
      ),
    );
  } else if (kind === 'entero') {
    steps.push(step(r`Suma la parte entera.`, r`${dec} = ${whole} + ${fmt.num(B)} = ${fmt.num(x)}`));
  }
  return {
    variant: 'periodico',
    statement: r`Expresa el decimal periódico $${dec}$ como fracción simplificada usando una serie geométrica.`,
    answer: ans.frac(x),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: level === 1 ? 80 : 130,
    hints: [
      r`Escribe el decimal como una suma de infinitos términos: cada repetición del bloque vale lo mismo que la anterior dividida entre $${base}$.`,
      r`Usa $S = \frac{a}{1 - r}$ con $a$ el primer bloque y $r = \frac{1}{${base}}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const HALF_POINTS = Array.from({ length: 10 }, (_, i) => ({ x: i + 1, y: `(1 - 0.5^${i + 1})/(1 - 0.5)`, color: 'azul' as const }));
const BIG_POINTS = Array.from({ length: 8 }, (_, i) => ({ x: i + 1, y: `(1.5^${i + 1} - 1)/(1.5 - 1)`, color: 'rojo' as const }));
const EXPLORE_POINTS = Array.from({ length: 12 }, (_, i) => ({ x: i + 1, y: `a*(1 - r^${i + 1})/(1 - r)`, color: 'azul' as const }));

export default defineTopic({
  id: 'series/series-geometricas',

  lesson: {
    intro: r`Una **serie geométrica** es una suma $a + ar + ar^{2} + ar^{3} + \cdots$ donde cada término es el anterior multiplicado por la misma **razón** $r$. Es la serie infinita más importante porque se puede sumar de forma exacta: si $|r| < 1$, converge a $\frac{a}{1-r}$; si $|r| \ge 1$, diverge. Con ella también se convierte un decimal periódico en fracción.`,

    visual: {
      text: r`Cada punto es una suma parcial $S_N = a + ar + \cdots + ar^{N-1}$. Con \azul{$r = \frac{1}{2}$} los puntos azules suben cada vez menos y se pegan a la recta \verde{verde} $S = \frac{a}{1-r} = 2$. Con \rojo{$r = \frac{3}{2}$} los puntos rojos se disparan: la serie diverge.

$$S = \frac{\text{primer término}}{1 - \text{razón}} = \frac{a}{1 - r} \qquad (|r| < 1)$$

La fórmula sale de restar: $S - rS = a$, porque todo lo demás se cancela. Despeja $S$ y obtienes $\frac{a}{1-r}$.`,
      figures: [
        {
          figure: graph({
            x: [0, 11],
            y: [0, 2.4],
            points: HALF_POINTS,
            hlines: [{ at: 2, color: 'verde', label: r`S = 2` }],
            xLabel: 'N',
            alt: 'Diez puntos azules, las sumas parciales de uno más un medio más un cuarto y así sucesivamente, que suben y se acercan a una recta verde horizontal en dos sin cruzarla.',
          }),
          caption: r`\azul{$r = \frac{1}{2}$} y $a = 1$: las sumas parciales se acercan a \verde{$2$}.`,
        },
        {
          figure: graph({
            x: [0, 9],
            y: [0, 55],
            points: BIG_POINTS,
            xLabel: 'N',
            alt: 'Ocho puntos rojos, las sumas parciales con razón tres medios, que suben cada vez más rápido sin acercarse a ningún valor.',
          }),
          caption: r`\rojo{$r = \frac{3}{2}$}: las sumas parciales crecen cada vez más rápido; no hay límite.`,
        },
      ],
    },

    auditory: {
      script:
        'Una serie geométrica es una suma en la que cada término es el anterior multiplicado siempre por el mismo número. A ese número le llamamos razón. ' +
        'Piensa en una pelota que rebota: cada rebote alcanza una fracción fija de la altura anterior. Esa es la idea. ' +
        'Si la razón, sin importar su signo, es menor que uno en tamaño, los términos se encogen tan rápido que la suma total es finita. Ese valor es el primer término dividido entre uno menos la razón. ' +
        'Si la razón es uno o mayor en tamaño, los términos no se encogen lo suficiente y la serie diverge. ' +
        'Un truco muy útil es convertir decimales periódicos en fracciones. Cero punto treinta y tres treinta y tres y así siempre es una suma de treinta y tres centésimas, más treinta y tres diezmilésimas, y sigue. La razón es un centésimo, y el resultado es treinta y tres entre noventa y nueve, que se simplifica a un tercio.',
      mnemonic: 'Primero entre uno menos la razón, pero solo si la razón es chica.',
      selfTalk: '¿Cuánto vale la razón? ¿Es menor que uno en valor absoluto? Entonces sumo: primer término sobre uno menos la razón.',
    },

    reading: {
      text: r`**Definición.** Una serie geométrica es $\sum_{n=0}^{\infty} a\,r^{n} = a + ar + ar^{2} + \cdots$ con $a \ne 0$. La razón $r$ es el cociente de dos términos consecutivos.

**Teorema.** Si $|r| < 1$, la serie converge y $\sum_{n=0}^{\infty} a\,r^{n} = \dfrac{a}{1-r}$. Si $|r| \ge 1$, la serie diverge.

*Justificación.* Las sumas parciales cumplen $S_N = a\dfrac{1 - r^{N}}{1 - r}$ (si $r \ne 1$). Si $|r| < 1$, $r^{N} \to 0$ y $S_N \to \frac{a}{1-r}$. Si $|r| \ge 1$, los términos $a r^{n}$ no tienden a $0$, así que la serie no converge.

**Procedimiento.**

1. Escribe el término como $a\,r^{n}$ (usa $b^{kn} = (b^{k})^{n}$ y $b^{n+e} = b^{e}\,b^{n}$).
2. Identifica $r$ y comprueba $|r| < 1$.
3. Si la serie empieza en $n = m$, el primer término es $a_m$ y la suma es $\dfrac{a_m}{1-r}$.

**Valores de $x$.** $\sum u(x)^{n}$ converge exactamente cuando $|u(x)| < 1$; despeja $x$ en esa desigualdad.

**Decimales periódicos.** $0.\overline{d_1 \cdots d_k} = \sum_{j=1}^{\infty} \dfrac{D}{10^{kj}} = \dfrac{D}{10^{k} - 1}$, donde $D$ es el número formado por el bloque.

**Notas.** El primer término de la suma es el de **menor** índice, no el que vale $a$ en la fórmula con $n = 0$. Una serie con $r = -1$ o $r = 1$ diverge.`,
      terms: [
        { term: 'Razón', def: r`Factor $r$ por el que se multiplica un término para obtener el siguiente.` },
        { term: 'Serie geométrica', def: r`Serie cuyos términos forman una progresión geométrica, $\sum a r^{n}$.` },
        { term: 'Decimal periódico', def: r`Decimal cuyos dígitos se repiten indefinidamente; siempre es un número racional.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores, juega con la serie $\sum a\,r^{n-1}$ y sus sumas parciales $S_N = a\,\frac{1 - r^{N}}{1 - r}$. Antes de mover, **predice** y luego comprueba. 1) Con $a = 1$ y $r = 0.5$, ¿a qué número se acercan los puntos? 2) Sube $r$ a $0.8$: ¿se acercan al mismo número? ¿Más rápido o más lento? 3) Pon $r$ negativa, por ejemplo $-0.5$: ¿qué forma tienen los puntos? 4) Escribe en tu cuaderno una regla para predecir el valor de la recta verde sin mirar.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 1, value: 1 },
          { name: 'r', label: 'r', min: -0.8, max: 0.8, step: 0.1, value: 0.5 },
        ],
        graph: graph({
          x: [0, 13],
          y: [-3, 16],
          points: EXPLORE_POINTS,
          hlines: [{ at: 'a/(1 - r)', color: 'verde', label: 'S' }],
          xLabel: 'N',
          alt: 'Doce puntos azules, las sumas parciales de la serie geométrica, que se acercan a una recta verde horizontal que marca la suma.',
        }),
        readouts: [
          { label: r`Suma de la serie $S = \frac{a}{1 - r}$`, expr: 'a/(1 - r)', decimals: 3 },
          { label: r`Suma parcial $S_{12}$`, expr: 'a*(1 - r^12)/(1 - r)', decimals: 3 },
        ],
        prompt: r`Los puntos \azul{azules} son $S_N$ y la recta \verde{verde} es $S$. ¿Qué pasa con la distancia entre ellos cuando $|r|$ se acerca a $1$?`,
      },
    },

    formulas: [
      r`\sum_{n=0}^{\infty} a\,r^{n} = \frac{a}{1 - r} \quad (|r| < 1)`,
      r`S_N = a\,\frac{1 - r^{N}}{1 - r}`,
      r`0.\overline{d} = \frac{d}{9}, \qquad 0.\overline{d_1 d_2} = \frac{d_1 d_2}{99}`,
    ],

    mistakes: [
      {
        wrong: r`$\sum_{n=1}^{\infty} \frac{1}{2^{n}} = \frac{1}{1 - \frac{1}{2}} = 2$`,
        right: r`$\sum_{n=1}^{\infty} \frac{1}{2^{n}} = \frac{\frac{1}{2}}{1 - \frac{1}{2}} = 1$`,
        why: r`La fórmula usa el **primer término** de la serie. Si empieza en $n = 1$, el primer término es $\frac{1}{2}$, no $1$.`,
      },
      {
        wrong: r`$\sum_{n=0}^{\infty} \left(-\frac{3}{2}\right)^{n}$ converge porque $-\frac{3}{2} < 1$.`,
        right: r`Diverge: $|r| = \frac{3}{2} \ge 1$.`,
        why: r`La condición es sobre el **valor absoluto**: $|r| < 1$. Un número negativo grande en tamaño también hace diverger la serie.`,
      },
      {
        wrong: r`$0.\overline{27} = \frac{27}{100}$`,
        right: r`$0.\overline{27} = \frac{27}{99} = \frac{3}{11}$`,
        why: r`El decimal se repite infinitamente: es la suma de $\frac{27}{100} + \frac{27}{10000} + \cdots$, cuyo valor es $\frac{27}{99}$, no solo el primer término.`,
      },
    ],

    realWorld: r`Una pelota que rebota, un medicamento que se acumula en el cuerpo con cada dosis, los pagos de una renta perpetua o el modelo del multiplicador económico se calculan con series geométricas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'clasificar':
        return clasificarGeometrica(rng, level);
      case 'valores-x':
        return valoresX(rng, level);
      case 'periodico':
        return periodico(rng, level);
      default:
        return sumaGeometrica(rng, level);
    }
  },
});
