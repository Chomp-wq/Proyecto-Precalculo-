/**
 * Área de una superficie de revolución: S = ∫ 2π (radio) ds, con ds = √(1 + (y′)²) dx.
 * Giro alrededor del eje x (radio = y) y alrededor del eje y (radio = x).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr, evaluate } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { fr } from './_mas-aplicaciones-integral';

const VARIANTS = ['cono', 'raiz', 'esfera', 'eje-y'] as const;
type Variant = (typeof VARIANTS)[number];

/** Integrando 2π·radio·√(1 + (y′)²), con la derivada simbólica de y (comprobación independiente). */
const surfIntegrand = (radius: string, y: string): string => `2*pi*(${radius})*sqrt(1 + (${toExpr(diff(y, 'x'))})^2)`;

const piEx = (c: Frac): string => ex.pi(c.n, c.d);
const piTex = (c: Frac): string => fmt.pi(c.n, c.d);

/** Figura de una curva y = f(x) y su reflejo, que gira alrededor del eje x. */
function revolveFigure(f: string, a: number, b: number, yMax: number, alt: string, extra: Partial<Parameters<typeof graph>[0]> = {}): Figure {
  const pad = Math.max(0.5, (b - a) * 0.15);
  const ym = Math.ceil(yMax + 1);
  return graph({
    x: [Math.floor(Math.min(0, a) - pad), Math.ceil(b + pad)],
    y: [-ym, ym],
    fns: [
      { expr: f, color: 'azul', domain: [a, b] },
      { expr: `-(${f})`, color: 'azul', dashed: true, domain: [a, b] },
    ],
    vlines: [
      { at: a, dashed: true, color: 'gris' },
      { at: b, dashed: true, color: 'gris' },
    ],
    alt,
    ...extra,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: segmento de recta (cono o tronco de cono)                      */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
];

function cono(rng: Rng, level: Level): Problem {
  const [p, q, h] = rng.pick(level === 3 ? TRIPLES.slice(0, 2) : level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
  let a = 0;
  let b = q;
  if (level === 1) {
    b = q * rng.pick([1, 2]);
  } else if (level === 2) {
    const t = rng.int(2, 3);
    const s = rng.int(0, t - 1);
    a = q * s;
    b = q * t;
  } else {
    for (let i = 0; i < 50; i++) {
      a = rng.int(0, 4);
      b = a + rng.int(2, 5);
      if ((b * b - a * a) % (q * q) !== 0) break;
    }
  }
  const k = fr(p, q);
  const S = fr(p * h * (b * b - a * a), q * q);
  const yEx = `(${p}/${q})*x`;
  const yTex = fmt.terms([[k, 'x']]);
  const sq = fr(h, q);
  const coefInt = fr(2 * p * h, q * q);
  const noRoot = fr(p * (b * b - a * a), q); // olvida √(1 + k²)
  const noTwo = S.div(2);
  const traps: { answer: string; message: string }[] = [];
  if (!noRoot.equals(S)) {
    traps.push({
      answer: piEx(noRoot),
      message: r`Olvidaste el factor $\sqrt{1 + (y')^{2}}$ (el $\dd s$): calculaste solo $\int 2\pi y\,\dd x$, que es el área de un cilindro de radio variable, no de la superficie inclinada.`,
    });
  }
  traps.push({
    answer: piEx(noTwo),
    message: r`Falta el factor $2$ de $2\pi$: el perímetro de la circunferencia de radio $y$ es $2\pi y$.`,
  });
  return {
    variant: 'cono',
    statement: r`El segmento de la recta $y = ${yTex}$ con $${a} \le x \le ${b}$ (con $x$ y $y$ en centímetros) se hace girar alrededor del eje $x$ y genera la superficie lateral de ${a === 0 ? 'un cono' : 'un tronco de cono'}. Calcula su área en términos de $\pi$.`,
    figure: revolveFigure(yEx, a, b, (p / q) * b, `Dos segmentos de recta simétricos respecto al eje horizontal, uno azul continuo arriba y su reflejo punteado abajo, entre las rectas verticales equis igual a ${a} y equis igual a ${b}.`),
    answer: ans.exact(piEx(S), { unit: 'cm²' }),
    oracle: { kind: 'integral', f: surfIntegrand(yEx, yEx), a, b },
    traps,
    calc: true,
    seconds: level === 1 ? 100 : level === 2 ? 130 : 160,
    hints: [
      r`Como gira alrededor del eje $x$, el radio de cada anillo es $y$: $S = \int_{a}^{b} 2\pi\,y\,\sqrt{1 + (y')^{2}}\,\dd x$.`,
      r`Aquí $y' = ${fmt.num(k)}$. Calcula $\sqrt{1 + \left(${fmt.num(k)}\right)^{2}}$: sale un número racional porque $${p}^{2} + ${q}^{2} = ${h}^{2}$.`,
    ],
    solution: [
      step(
        r`La superficie se genera al girar alrededor del eje $x$, así que el radio de cada anillo es $y$ y el ancho del anillo es $\dd s$.`,
        r`S = \int_{a}^{b} 2\pi\,y\,\sqrt{1 + (y')^{2}}\,\dd x`,
      ),
      step(
        r`Deriva y calcula la raíz. Como $${p}^{2} + ${q}^{2} = ${h}^{2}$, la raíz es exacta.`,
        r`y' = ${fmt.num(k)}, \qquad \sqrt{1 + (y')^{2}} = \sqrt{1 + \frac{${p * p}}{${q * q}}} = \sqrt{\frac{${h * h}}{${q * q}}} = ${fmt.num(sq)}`,
        { prompt: r`¿Cuánto vale $\sqrt{1 + (y')^{2}}$?`, answer: ans.frac(h, q) },
      ),
      step(
        r`Sustituye $y$ y la raíz en el integrando y junta las constantes.`,
        r`S = \int_{${a}}^{${b}} 2\pi\left(${yTex}\right)\left(${fmt.num(sq)}\right)\dd x = \int_{${a}}^{${b}} ${fmt.terms([[coefInt, r`\pi x`]])}\,\dd x`,
      ),
      step(
        r`Integra (la antiderivada de $x$ es $\frac{x^{2}}{2}$) y evalúa en los límites.`,
        r`S = ${fmt.terms([[coefInt.div(2), r`\pi`]])}\left[x^{2}\right]_{${a}}^{${b}} = ${fmt.terms([[coefInt.div(2), r`\pi`]])}\left(${b * b} - ${a * a}\right) = ${piTex(S)}\ \text{cm}^{2}`,
        { prompt: r`¿Cuánto vale $${b}^{2} - ${a}^{2}$?`, answer: ans.num(b * b - a * a) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: y = c√x                                                        */
/* -------------------------------------------------------------------------- */

function raiz(rng: Rng, level: Level): Problem {
  const c = level === 1 ? 2 : rng.pick([2, 4]);
  const shift = (c * c) / 4; // x + shift = m²
  const ms: number[] = [];
  for (let m = 1; m <= 8; m++) if (m * m - shift >= 0) ms.push(m);
  let mA = Math.sqrt(shift);
  const top = ms.filter((m) => m * m - shift >= 1 && m * m - shift <= 21);
  const mB = rng.pick(level === 1 ? top.slice(0, 2) : top);
  if (level === 3) {
    const lows = top.filter((m) => m < mB);
    if (lows.length && rng.bool(0.7)) mA = rng.pick(lows);
  }
  const a = mA * mA - shift;
  const b = mB * mB - shift;
  const coef = fr(4 * c, 3);
  const S = coef.mul(fr(mB ** 3 - mA ** 3));
  const yEx = `${c}*sqrt(x)`;
  const traps: { answer: string; message: string }[] = [
    { answer: piEx(S.div(2)), message: r`Falta el factor $2$ de $2\pi$: la circunferencia de radio $y$ mide $2\pi y$.` },
  ];
  const wTex = fmt.terms([[1, 'x'], [shift, '']]);
  return {
    variant: 'raiz',
    statement: r`Un reflector tiene forma de paraboloide: se obtiene al girar alrededor del eje $x$ el arco de la curva $y = ${c}\sqrt{x}$ (con $x$ y $y$ en centímetros) entre $x = ${a}$ y $x = ${b}$. Calcula el área de la superficie del reflector, exacta y en términos de $\pi$.`,
    figure: revolveFigure(yEx, a, b, c * Math.sqrt(b), `Arco de parábola azul que parte del eje horizontal y se abre hacia la derecha, con su reflejo punteado debajo del eje, entre las rectas verticales equis igual a ${a} y equis igual a ${b}.`),
    answer: ans.exact(piEx(S), { unit: 'cm²' }),
    oracle: { kind: 'integral', f: surfIntegrand(yEx, yEx), a, b },
    traps,
    calc: true,
    seconds: level === 1 ? 140 : level === 2 ? 160 : 190,
    hints: [
      r`Gira alrededor del eje $x$, así que el radio es $y = ${c}\sqrt{x}$. Deriva: $y' = \frac{${c / 2}}{\sqrt{x}}$.`,
      r`Al multiplicar $y\sqrt{1 + (y')^{2}}$, la raíz de $x$ se cancela y queda $${c}\sqrt{${wTex}}$. Integra con $u = ${wTex}$.`,
    ],
    solution: [
      step(
        r`Gira alrededor del eje $x$: el radio es $y$.`,
        r`S = \int_{${a}}^{${b}} 2\pi\,y\,\sqrt{1 + (y')^{2}}\,\dd x, \qquad y' = \frac{${c / 2}}{\sqrt{x}}`,
      ),
      step(
        r`Calcula $y\sqrt{1 + (y')^{2}}$ juntando todo bajo una sola raíz: $\sqrt{x}$ multiplica a $\sqrt{1 + \frac{${shift}}{x}} = \sqrt{\frac{x + ${shift}}{x}}$ y la $\sqrt{x}$ se cancela.`,
        r`y\sqrt{1 + (y')^{2}} = ${c}\sqrt{x}\cdot\sqrt{\frac{${wTex}}{x}} = ${c}\sqrt{${wTex}}`,
        { prompt: r`Después de simplificar, ¿cuánto vale $y\sqrt{1 + (y')^{2}}$? (escríbelo con $\sqrt{\ }$ en términos de $x$)`, answer: ans.expr(`${c}*sqrt(x + ${shift})`, { domain: { x: [0.1, 25] } }) },
      ),
      step(
        r`Plantea la integral con el factor $2\pi$ y usa $u = ${wTex}$ ($\dd u = \dd x$).`,
        r`S = ${fmt.terms([[2 * c, r`\pi`]])}\int_{${a}}^{${b}} \sqrt{${wTex}}\,\dd x = ${fmt.terms([[2 * c, r`\pi`]])}\cdot\frac{2}{3}\left[\left(${wTex}\right)^{3/2}\right]_{${a}}^{${b}}`,
      ),
      step(
        r`Evalúa: en $x = ${b}$ la base vale $${mB * mB}$ y $${mB * mB}^{3/2} = ${mB ** 3}$; en $x = ${a}$ vale $${mA * mA}$ y $${mA * mA}^{3/2} = ${mA ** 3}$.`,
        r`S = ${fmt.terms([[coef, r`\pi`]])}\left(${mB ** 3} - ${mA ** 3}\right) = ${piTex(S)}\ \text{cm}^{2}`,
        { prompt: r`¿Cuánto vale $${mB * mB}^{3/2}$?`, answer: ans.num(mB ** 3) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: zona esférica y = √(r² − x²)                                   */
/* -------------------------------------------------------------------------- */

function esfera(rng: Rng, level: Level): Problem {
  const R = level === 1 ? rng.int(2, 6) : rng.int(3, 9);
  let a: Frac;
  let b: Frac;
  let kind: 'total' | 'hemisferio' | 'zona';
  if (level === 1) {
    kind = rng.pick(['total', 'hemisferio', 'zona']);
  } else {
    kind = 'zona';
  }
  if (kind === 'total') {
    a = fr(-R);
    b = fr(R);
  } else if (kind === 'hemisferio') {
    a = fr(0);
    b = fr(R);
  } else {
    const half = level === 3;
    const step2 = half ? 2 : 1;
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < 80; i++) {
      lo = rng.int(-R * step2 + 1, R * step2 - 2);
      hi = lo + rng.int(1, 4) * (half ? 1 : step2);
      if (hi <= R * step2 - 1 && hi > lo) break;
    }
    a = fr(lo, step2);
    b = fr(hi, step2);
  }
  const width = b.sub(a);
  const S = width.mul(2 * R);
  const circle = `x^2 + y^2 - ${R * R}`;
  const top = `sqrt(${R * R} - x^2)`;
  const aN = a.toNumber();
  const bN = b.toNumber();
  const where =
    kind === 'total'
      ? r`la esfera completa (de $x = ${-R}$ a $x = ${R}$)`
      : kind === 'hemisferio'
        ? r`un hemisferio (de $x = 0$ a $x = ${R}$)`
        : r`la zona entre $x = ${fmt.num(a)}$ y $x = ${fmt.num(b)}$`;
  const stat = r`El arco de circunferencia $y = \sqrt{${R * R} - x^{2}}$ (con $x$ y $y$ en metros) se hace girar alrededor del eje $x$ y genera ${kind === 'zona' ? 'una zona esférica' : kind === 'total' ? 'una esfera' : 'un hemisferio'}. Calcula el área de ${where}. Da el valor exacto en términos de $\pi$.`;
  return {
    variant: 'esfera',
    statement: stat,
    figure: graph({
      x: [-R - 1, R + 1],
      y: [-R - 1, R + 1],
      equalAspect: true,
      implicit: [{ expr: circle, color: 'gris', dashed: true }],
      fns: [
        { expr: top, color: 'azul', domain: [aN, bN] },
        { expr: `-${top}`, color: 'azul', dashed: true, domain: [aN, bN] },
      ],
      vlines: [
        { at: aN, dashed: true, color: 'gris' },
        { at: bN, dashed: true, color: 'gris' },
      ],
      alt: `Circunferencia punteada de radio ${R} centrada en el origen; el arco azul superior, entre equis igual a ${aN} y equis igual a ${bN}, y su reflejo punteado inferior, son la parte que gira.`,
    }),
    answer: ans.exact(piEx(S), { unit: 'm²' }),
    oracle: { kind: 'integral', f: surfIntegrand(top, top), a: aN, b: bN },
    traps: [{ answer: piEx(S.div(2)), message: r`Falta el factor $2$ de $2\pi$: la circunferencia de radio $y$ mide $2\pi y$.` }],
    calc: true,
    seconds: level === 1 ? 90 : level === 2 ? 130 : 160,
    hints: [
      r`Radio $=y$ (gira alrededor del eje $x$). Deriva $y = \sqrt{${R * R} - x^{2}}$: $y' = \frac{-x}{\sqrt{${R * R} - x^{2}}} = -\frac{x}{y}$.`,
      r`Calcula $1 + (y')^{2} = 1 + \frac{x^{2}}{y^{2}} = \frac{x^{2} + y^{2}}{y^{2}}$ y recuerda que en la circunferencia $x^{2} + y^{2} = ${R * R}$.`,
    ],
    solution: [
      step(
        r`El radio es $y$ (giro alrededor del eje $x$). Deriva la función con la regla de la cadena.`,
        r`y' = \frac{-x}{\sqrt{${R * R} - x^{2}}} = -\frac{x}{y}`,
      ),
      step(
        r`Calcula $1 + (y')^{2}$ y usa que los puntos de la curva cumplen $x^{2} + y^{2} = ${R * R}$.`,
        r`1 + \frac{x^{2}}{y^{2}} = \frac{y^{2} + x^{2}}{y^{2}} = \frac{${R * R}}{y^{2}} \quad\Rightarrow\quad \sqrt{1 + (y')^{2}} = \frac{${R}}{y}`,
      ),
      step(
        r`Al multiplicar por el radio, la $y$ se cancela y el integrando es una constante.`,
        r`2\pi\,y\cdot\frac{${R}}{y} = ${2 * R}\pi`,
        { prompt: r`¿A qué constante se reduce $2\pi\,y\,\sqrt{1 + (y')^{2}}$? (exacto, en términos de $\pi$)`, answer: ans.exact(`${2 * R}pi`) },
      ),
      step(
        r`Integra la constante: el área es la constante por el ancho del intervalo.`,
        r`S = \int_{${aN}}^{${bN}} ${2 * R}\pi\,\dd x = ${2 * R}\pi\left(${fmt.num(b)} - ${fmt.paren(a)}\right) = ${piTex(S)}\ \text{m}^{2}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: giro alrededor del eje y (radio = x)                           */
/* -------------------------------------------------------------------------- */

function ejeY(rng: Rng, level: Level): Problem {
  const n = level === 3 && rng.bool(0.5) ? 2 : 1;
  const a = n === 1 && level === 3 ? 2 : 1;
  const b = n === 2 ? rng.pick([2, 3]) : level === 3 ? rng.pick([3, 4]) : rng.pick([2, 3, 4, 5]);
  const fEx = n === 1 ? (v: string) => `${v}^2/4 - ln(${v})/2` : (v: string) => `${v}^3/6 + 1/(2${v})`;
  const fTex = n === 1 ? r`\frac{x^{2}}{4} - \frac{1}{2}\ln x` : r`\frac{x^{3}}{6} + \frac{1}{2x}`;
  const root = n === 1 ? r`\frac{x}{2} + \frac{1}{2x}` : r`\frac{x^{2}}{2} + \frac{1}{2x^{2}}`;
  const dTex = n === 1 ? r`\frac{x}{2} - \frac{1}{2x}` : r`\frac{x^{2}}{2} - \frac{1}{2x^{2}}`;
  const integrandTex = n === 1 ? r`\pi\left(x^{2} + 1\right)` : r`\pi\left(x^{3} + \frac{1}{x}\right)`;
  const integrandEx = n === 1 ? 'pi*(x^2 + 1)' : 'pi*(x^3 + 1/x)';
  let answer;
  let valueTex: string;
  let S: Frac | null = null;
  let trapAns: string;
  if (n === 1) {
    S = fr(b ** 3 - a ** 3, 3).add(fr(b - a));
    answer = ans.exact(piEx(S), { unit: 'cm²' });
    valueTex = piTex(S);
    trapAns = piEx(S.div(2));
  } else {
    const q = fr(b ** 4 - 1, 4);
    answer = ans.exact(ex.terms([[q, 'pi'], [1, `pi*ln(${b})`]]), { unit: 'cm²' });
    valueTex = fmt.terms([[q, r`\pi`], [1, r`\pi\ln ${b}`]]);
    trapAns = ex.terms([[q.div(2), 'pi'], [fr(1, 2), `pi*ln(${b})`]]);
  }
  const antiTex = n === 1 ? r`\pi\left(\frac{x^{3}}{3} + x\right)` : r`\pi\left(\frac{x^{4}}{4} + \ln x\right)`;
  const evalTex =
    n === 1
      ? r`S = \pi\left[\left(\frac{${b ** 3}}{3} + ${b}\right) - \left(\frac{${a ** 3}}{3} + ${a}\right)\right] = ${valueTex}\ \text{cm}^{2}`
      : r`S = \pi\left[\left(\frac{${b ** 4}}{4} + \ln ${b}\right) - \left(\frac{1}{4} + \ln 1\right)\right] = ${valueTex}\ \text{cm}^{2}`;
  const tMax = b;
  const yMax = evaluate(fEx('x'), { x: tMax });
  return {
    variant: 'eje-y',
    statement: r`La curva $y = ${fTex}$ entre $x = ${a}$ y $x = ${b}$ (con $x$ y $y$ en centímetros) se hace girar alrededor del eje $y$. Calcula el área de la superficie que se genera. Da el valor exacto${n === 2 ? r` (con $\ln$)` : ''} en términos de $\pi$.`,
    figure: graph({
      x: [-b - 1, b + 1],
      y: [Math.min(0, Math.floor(evaluate(fEx('x'), { x: a })) - 1), Math.ceil(yMax) + 1],
      parametric: [
        { x: 't', y: fEx('t'), t: [a, b], color: 'azul' },
        { x: '-t', y: fEx('t'), t: [a, b], color: 'azul', dashed: true },
      ],
      alt: `Una curva azul a la derecha del eje vertical y su reflejo punteado a la izquierda; al girar alrededor del eje vertical forman una superficie, entre equis igual a ${a} y equis igual a ${b}.`,
    }),
    answer,
    oracle: { kind: 'integral', f: surfIntegrand('x', fEx('x')), a, b },
    traps: [{ answer: trapAns, message: r`Falta el factor $2$ de $2\pi$: la circunferencia de radio $x$ mide $2\pi x$.` }],
    calc: true,
    seconds: level === 1 ? 140 : level === 2 ? 160 : 200,
    hints: [
      r`Ahora el giro es alrededor del eje $y$, así que el radio de cada anillo es $x$: $S = \int_{a}^{b} 2\pi\,x\,\sqrt{1 + (y')^{2}}\,\dd x$.`,
      r`Deriva: $y' = ${dTex}$. Al calcular $1 + (y')^{2}$ sale un cuadrado perfecto (como en la longitud de arco): $\sqrt{1 + (y')^{2}} = ${root}$.`,
    ],
    solution: [
      step(
        r`Gira alrededor del eje $y$: la distancia de un punto de la curva al eje es $x$, así que el radio es $x$ (no $y$).`,
        r`S = \int_{${a}}^{${b}} 2\pi\,x\,\sqrt{1 + (y')^{2}}\,\dd x`,
      ),
      step(r`Deriva la función.`, r`y' = ${dTex}`, {
        prompt: r`¿Cuánto vale $y'$?`,
        answer: ans.expr(n === 1 ? 'x/2 - 1/(2x)' : 'x^2/2 - 1/(2x^2)', { domain: { x: [0.5, 6] } }),
      }),
      step(
        r`Al elevar al cuadrado y sumar $1$ queda un cuadrado perfecto, y la raíz es positiva para $x > 0$.`,
        r`1 + (y')^{2} = \left(${root}\right)^{2} \quad\Rightarrow\quad \sqrt{1 + (y')^{2}} = ${root}`,
      ),
      step(
        r`Multiplica por $2\pi x$ y simplifica: el integrando queda sencillo.`,
        r`2\pi\,x\left(${root}\right) = ${integrandTex}`,
        { prompt: r`¿Cuánto vale $2\pi\,x\left(${root}\right)$? (en términos de $x$ y $\pi$)`, answer: ans.expr(integrandEx, { domain: { x: [0.5, 6] } }) },
      ),
      step(r`Integra y evalúa en los límites.`, r`S = \left[${antiTex}\right]_{${a}}^{${b}}`),
      step(r`Sustituye y simplifica.`, evalTex),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/superficie-revolucion',

  lesson: {
    intro: r`Al girar una curva alrededor de un eje se forma una **superficie de revolución**: un cono, una esfera, un reflector parabólico. Su área se obtiene cortándola en cintas diminutas: cada cinta mide $2\pi\cdot(\text{radio})$ de largo por $\dd s$ de ancho, y sumarlas es una integral: $S = \int 2\pi\,(\text{radio})\,\dd s$. Se apoya en la fórmula de longitud de arco del tema anterior.`,

    visual: {
      text: r`Mira la curva \azul{azul} y su reflejo punteado: al girar alrededor del eje $x$ dibujan la superficie. Escoge una cinta pequeña en $x = 1.5$. El segmento \naranja{naranja} es su radio $y$: al girar, la cinta se convierte en un anillo de circunferencia $2\pi\naranja{y}$. El trocito de curva \verde{verde} es su ancho $\verde{\dd s}$, el mismo elemento de arco de la longitud de arco.

El área de la cinta es largo por ancho:

$$\dd S = 2\pi\,\naranja{y}\,\verde{\dd s} = 2\pi\,\naranja{y}\,\sqrt{1 + (y')^{2}}\,\dd x$$

La tabla de la segunda figura te dice qué poner como radio: depende del eje alrededor del cual giras.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4],
            y: [-5, 5],
            fns: [
              { expr: '2*sqrt(x)', color: 'azul', domain: [0, 3] },
              { expr: '-2*sqrt(x)', color: 'azul', dashed: true, domain: [0, 3] },
            ],
            segments: [
              { from: [1.5, 0], to: [1.5, '2*sqrt(1.5)'], color: 'naranja', label: r`y` },
              { from: [1.5, '2*sqrt(1.5)'], to: [1.9, '2*sqrt(1.9)'], color: 'verde', label: r`\dd s` },
            ],
            points: [{ x: 1.5, y: '2*sqrt(1.5)', color: 'rojo' }],
            alt: 'Curva azul tipo parábola que gira alrededor del eje horizontal con su reflejo punteado. Un segmento naranja vertical desde el eje hasta la curva en equis igual a uno y medio es el radio, y un trocito verde de curva a su derecha es el ancho de la cinta.',
          }),
          caption: r`Radio \naranja{$y$} y ancho \verde{$\dd s$}: la cinta mide $2\pi\naranja{y}\cdot\verde{\dd s}$.`,
        },
        {
          figure: table({
            headers: [r`Giro alrededor de…`, r`Radio`, r`Fórmula`],
            rows: [
              [r`el eje $x$`, r`$y = f(x)$`, r`$S = \int_{a}^{b} 2\pi\,f(x)\sqrt{1 + [f'(x)]^{2}}\,\dd x$`],
              [r`el eje $y$`, r`$x$`, r`$S = \int_{a}^{b} 2\pi\,x\sqrt{1 + [f'(x)]^{2}}\,\dd x$`],
            ],
            alt: 'Tabla con dos filas: si giras alrededor del eje equis el radio es ye, y si giras alrededor del eje ye el radio es equis; en ambos casos se multiplica por dos pi y por la raíz de uno más la derivada al cuadrado.',
          }),
          caption: r`El radio es la **distancia del punto de la curva al eje de giro**.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un torno de alfarero. Una curva gira alrededor de un eje y dibuja una vasija. ¿Cómo medimos la cáscara de esa vasija? La cortamos en cintas muy delgadas, como anillos. ' +
        'Cada anillo es una circunferencia: su largo es dos pi por el radio. Y su ancho es un pedacito de la curva, el mismo pedacito que usaste para medir longitudes: la raíz cuadrada de uno más la derivada al cuadrado, por diferencial de equis. ' +
        'Largo por ancho, y sumas todos los anillos con una integral. ' +
        'La pregunta clave es el radio. El radio es siempre la distancia desde la curva hasta el eje de giro. Si giras alrededor del eje horizontal, esa distancia es la altura, ye. Si giras alrededor del eje vertical, es equis. ' +
        'Y un consejo: igual que en longitud de arco, los ejercicios se arreglan para que la raíz se cancele o quede un cuadrado perfecto. Revisa eso antes de integrar.',
      mnemonic: 'Dos pi por radio, por el pedacito de curva: el radio es la distancia al eje.',
      selfTalk: '¿Cómo le explicarías a alguien por qué el radio es ye cuando giras alrededor del eje equis, pero es equis cuando giras alrededor del eje ye?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ con derivada continua en $[a, b]$. El **área de la superficie de revolución** que se genera al girar la curva $y = f(x)$, $a \le x \le b$:

- alrededor del eje $x$ (con $f(x) \ge 0$) es $\displaystyle S = \int_{a}^{b} 2\pi\,f(x)\sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x$;
- alrededor del eje $y$ (con $0 \le a < b$) es $\displaystyle S = \int_{a}^{b} 2\pi\,x\sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x$.

En general, $S = \int 2\pi\,r\,\dd s$, con $r$ la distancia al eje de giro y $\dd s = \sqrt{1 + [f'(x)]^{2}}\,\dd x$.

**Procedimiento.**

1. Identifica el eje de giro y decide el radio ($y$ o $x$).
2. Calcula $f'(x)$ y simplifica $\sqrt{1 + [f'(x)]^{2}}$.
3. Multiplica por $2\pi\cdot$radio y simplifica el integrando.
4. Integra y evalúa. Escribe el resultado en unidades cuadradas.

**Notas.**

- Comprobación: una recta $y = kx$ de $x = 0$ a $x = b$ da un cono de área $\pi\,r\,l$, con radio $r = kb$ y generatriz $l = b\sqrt{1 + k^{2}}$.
- Para una esfera de radio $R$, una zona entre dos planos paralelos separados una distancia $d$ tiene área $2\pi R\,d$ (teorema de Arquímedes).
- Si $f'$ no está definida en un extremo (como $\sqrt{x}$ en $x = 0$ o la circunferencia en $x = \pm R$), la integral es impropia; en estos ejemplos converge y se calcula con la misma fórmula.
- No confundas $S$ con el volumen del sólido (ese se calcula con discos o cascarones).`,
      terms: [
        { term: 'Superficie de revolución', def: r`Superficie que se genera al girar una curva alrededor de un eje.` },
        { term: 'Radio de giro', def: r`Distancia de un punto de la curva al eje de giro: $y$ si el eje es el $x$, $x$ si el eje es el $y$.` },
        { term: 'Elemento de arco', def: r`$\dd s = \sqrt{1 + [f'(x)]^{2}}\,\dd x$: el ancho de cada cinta de la superficie.` },
      ],
    },

    kinesthetic: {
      activity: r`Gira el segmento $y = m\,x$ alrededor del eje $x$ y mide el cono que se forma. Mueve $m$ y $b$. **Predice** antes de mover: si duplicas $b$ (la longitud en $x$) dejando $m$ igual, ¿el área se duplica, se triplica o se cuadruplica? Compruébalo con la lectura de $S$. Luego confirma que la fórmula de la integral coincide con $\pi\,r\,l$ (radio por generatriz) y busca un $m$ y un $b$ que den un área mayor que $60$.`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 0.5, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: 1, max: 3, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-0.5, 3.5],
          y: [-10, 10],
          segments: [
            { from: [0, 0], to: ['b', 'm*b'], color: 'azul' },
            { from: [0, 0], to: ['b', '-m*b'], color: 'azul', dashed: true },
            { from: ['b', '-m*b'], to: ['b', 'm*b'], color: 'naranja' },
          ],
          points: [{ x: 'b', y: 'm*b', color: 'rojo' }],
          alt: 'Un segmento azul que sube desde el origen y su reflejo punteado debajo del eje horizontal; un segmento naranja vertical en equis igual a b muestra el diámetro de la base del cono.',
        }),
        readouts: [
          { label: r`Radio de la base $r = m\,b$`, expr: 'm*b', decimals: 2 },
          { label: r`Generatriz $l = b\sqrt{1 + m^{2}}$`, expr: 'b*sqrt(1 + m^2)', decimals: 2 },
          { label: r`Área $S = \pi\,r\,l$`, expr: 'pi*m*b*b*sqrt(1 + m^2)', decimals: 2 },
        ],
        prompt: r`El segmento \naranja{naranja} es el diámetro de la base: su mitad es el radio que entra en $2\pi y$. Observa cómo crece $S$ al subir $b$.`,
      },
    },

    formulas: [
      r`S_{x} = \int_{a}^{b} 2\pi\,f(x)\sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x`,
      r`S_{y} = \int_{a}^{b} 2\pi\,x\sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x`,
      r`S = \int 2\pi\,(\text{radio})\,\dd s`,
    ],

    mistakes: [
      {
        wrong: r`Girar $y = \sqrt{x}$ alrededor del eje $x$ con $S = \int 2\pi\sqrt{1 + (y')^{2}}\,\dd x$`,
        right: r`$S = \int 2\pi\,y\,\sqrt{1 + (y')^{2}}\,\dd x$`,
        why: r`Falta el radio. Sin $y$ solo tienes la longitud multiplicada por $2\pi$. Cada cinta mide $2\pi\cdot\text{radio}\cdot\dd s$.`,
      },
      {
        wrong: r`Girar alrededor del eje $y$ usando $2\pi\,y$ como radio`,
        right: r`Radio $= x$: $S = \int 2\pi\,x\,\sqrt{1 + (y')^{2}}\,\dd x$`,
        why: r`El radio es la distancia del punto al **eje de giro**. Si el eje es el $y$, esa distancia es $x$. Dibuja el punto y mide.`,
      },
      {
        wrong: r`$S = \int 2\pi\,y\,\dd s$ con $\dd s = (1 + y')\,\dd x$`,
        right: r`$\dd s = \sqrt{1 + (y')^{2}}\,\dd x$`,
        why: r`El elemento de arco viene de Pitágoras: $\sqrt{\dd x^{2} + \dd y^{2}}$. La raíz no se distribuye sobre la suma, y la derivada va al cuadrado.`,
      },
    ],

    realWorld: r`Sirve para calcular cuánta pintura, chapa o recubrimiento necesita un depósito, un reflector parabólico, una cúpula o una pieza torneada, y la superficie de cuerpos redondos como globos o tanques.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const opts: Variant[] = level === 1 ? ['cono', 'raiz', 'esfera'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(opts);
    switch (v) {
      case 'raiz':
        return raiz(rng, level);
      case 'esfera':
        return esfera(rng, level);
      case 'eje-y':
        return ejeY(rng, level);
      default:
        return cono(rng, level);
    }
  },
});
