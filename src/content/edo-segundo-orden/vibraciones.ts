/**
 * Aplicaciones: vibraciones libres, amortiguadas y forzadas de un resorte, y circuitos RLC en serie.
 * Modelo: m·x'' + c·x' + k·x = F(t)   (circuito: L·q'' + R·q' + q/C = E(t)).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Homog, charLhs, cplxTex, f, generalForm, initialValues, mkComplejas, mkRepetida, mkReales, odeLhs, particularForm,
  rootsTex,
} from './_edo-segundo-orden';

const VARIANTS = ['libre', 'amortiguado', 'forzada', 'circuito'] as const;
type Variant = (typeof VARIANTS)[number];

/** Las ayudas compartidas usan `x` como variable; aquí el tiempo es `t`. */
const tv = (s: string): string => s.replace(/x/g, 't');
const num = (x: Frac): string => fmt.num(x);
const fracAns = (x: Frac) => ans.frac(x.n, x.d);
const unitTxt = (u: string): string => r`\ \text{${u}}`;

/** Decimal con a lo más 2 cifras. */
const isNiceDec = (x: number): boolean => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;
const tidy = (x: number): number => Math.round(x * 1e6) / 1e6;

/* -------------------------------------------------------------------------- */
/*  Solución de un PVI para (m, c, k) = (mult·a, mult·b, mult·c)               */
/* -------------------------------------------------------------------------- */

type Regime = 'sobre' | 'critico' | 'sub';

/** Ecuación con raíces de parte real negativa, del régimen pedido. */
function dampedHomog(rng: Rng, regime: Regime, level: Level): Homog {
  if (regime === 'sobre') {
    const [p1, p2] = rng.distinctInts(2, 1, level === 1 ? 4 : 6);
    return mkReales(f(-p1), f(-p2));
  }
  if (regime === 'critico') return mkRepetida(f(-rng.int(1, level === 1 ? 4 : 5)));
  return mkComplejas(f(-rng.int(1, 3)), f(rng.int(1, 4)));
}

/** Pasos para fijar C₁ y C₂ en x(0) = x0, x'(0) = v0 (en la variable t). */
function constantSteps(h: Homog, C1: Frac, C2: Frac, x0: Frac, v0: Frac): SolutionStep[] {
  const lin = (c1: Frac, c2: Frac): string => fmt.terms([[c1, 'C_{1}'], [c2, 'C_{2}']]);
  const [a1, a2, b1, b2] =
    h.kind === 'reales' ? [f(1), f(1), h.r1, h.r2] : h.kind === 'repetida' ? [f(1), f(0), h.r1, f(1)] : [f(1), f(0), h.alpha, h.beta];
  const out: SolutionStep[] = [
    step(
      r`Impón las dos condiciones iniciales. Evaluar $x(t)$ en $t = 0$ da la primera ecuación; derivar y evaluar da la segunda (recuerda que $e^{0} = 1$, $\cos 0 = 1$ y $\sen 0 = 0$).`,
      r`\begin{cases} ${lin(a1, a2)} = ${num(x0)} \\ ${lin(b1, b2)} = ${num(v0)} \end{cases}`,
    ),
    step(
      h.kind === 'reales'
        ? r`Despeja $C_{1}$ de la primera ecuación y sustitúyelo en la segunda para hallar $C_{2}$ y luego $C_{1}$.`
        : r`La primera ecuación da $C_{1}$ directamente; con él, la segunda da $C_{2}$.`,
      r`C_{1} = ${num(C1)}, \qquad C_{2} = ${num(C2)}`,
      { prompt: r`¿Cuánto vale $C_{2}$?`, answer: fracAns(C2) },
    ),
  ];
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: vibración libre sin amortiguamiento                            */
/* -------------------------------------------------------------------------- */

function libre(rng: Rng, level: Level): Problem {
  const w = rng.int(2, level === 1 ? 4 : 6);
  const m = rng.int(1, level === 1 ? 2 : 4);
  const k = m * w * w;
  const amplitude = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.55);

  if (amplitude) {
    const u = rng.int(1, 2);
    const [p, q] = rng.bool() ? [3 * u, 4 * u] : [4 * u, 3 * u];
    const A = 5 * u;
    const sgn1 = rng.sign();
    const x0 = sgn1 * p;
    const v0 = w * q * rng.sign();
    const Tex = fmt.pi(2, w);
    return {
      variant: 'libre',
      statement: r`Una masa de $${m}\ \text{kg}$ cuelga de un resorte de constante $k = ${k}\ \text{N/m}$ y se mueve sin amortiguamiento. En $t = 0$ se desplaza $${Math.abs(x0)}\ \text{cm}$ ${x0 > 0 ? 'hacia abajo' : 'hacia arriba'} de su posición de equilibrio y se le da una velocidad de $${Math.abs(v0)}\ \text{cm/s}$ ${v0 > 0 ? 'hacia abajo' : 'hacia arriba'} (positivo = hacia abajo). Halla la amplitud del movimiento y su periodo.`,
      answer: ans.multi([
        [r`Amplitud (cm)`, ans.num(A, { unit: 'cm' })],
        [r`Periodo (s)`, ans.exact(ex.pi(2, w), { unit: 's' })],
      ]),
      oracle: [
        { kind: 'value', expr: String(A), part: 0 },
        { kind: 'value', expr: `2*pi/${w}`, part: 1 },
      ],
      seconds: 150,
      hints: [
        r`El modelo es $${odeLhs(m, 0, k, 'x')} = 0$. La frecuencia angular es $\omega = \sqrt{k/m}$ y el periodo es $T = \frac{2\pi}{\omega}$.`,
        r`Con $x(t) = C_{1}\cos \omega t + C_{2}\sen \omega t$, la amplitud es $\sqrt{C_{1}^{2} + C_{2}^{2}}$, donde $C_{1} = x(0)$ y $C_{2} = x'(0)/\omega$.`,
      ],
      solution: [
        step(r`Plantea el modelo: la fuerza del resorte es $-kx$ y, por la segunda ley de Newton, $mx'' = -kx$.`, r`${odeLhs(m, 0, k, 'x')} = 0`),
        step(r`La frecuencia angular es $\omega = \sqrt{k/m}$.`, r`\omega = \sqrt{${fmt.frac(k, m)}} = ${w}\ \text{rad/s}`, {
          prompt: r`¿Cuánto vale $\omega$ (en rad/s)?`,
          answer: ans.num(w),
        }),
        step(
          r`La solución es $x(t) = C_{1}\cos ${w}t + C_{2}\sen ${w}t$ con $C_{1} = x(0)$ y $C_{2} = \dfrac{x'(0)}{\omega}$.`,
          r`C_{1} = ${x0}, \qquad C_{2} = \frac{${v0}}{${w}} = ${v0 / w}`,
        ),
        step(
          r`La amplitud es la «hipotenusa» $A = \sqrt{C_{1}^{2} + C_{2}^{2}}$: $C_{1}\cos \omega t + C_{2}\sen \omega t$ es una sola onda de ese tamaño.`,
          r`A = \sqrt{${fmt.paren(x0)}^{2} + ${fmt.paren(v0 / w)}^{2}} = \sqrt{${p * p + q * q}} = ${A}\ \text{cm}`,
          { prompt: r`¿Cuánto vale $C_{1}^{2} + C_{2}^{2}$?`, answer: ans.num(p * p + q * q) },
        ),
        step(r`El periodo es el tiempo de una oscilación completa.`, r`T = \frac{2\pi}{\omega} = ${fmt.pi(2, w)}\ \text{s}`),
      ],
    };
  }

  // Posición x(t) con condiciones iniciales (en cm); a veces k se deduce de la ley de Hooke.
  const C1 = rng.intNZ(-5, 5);
  const C2 = rng.intNZ(-4, 4);
  const x0 = C1;
  const v0 = w * C2;
  let hooke: { F: number; s: number } | null = null;
  if (level >= 2 && rng.bool(0.5)) {
    for (const s of rng.shuffle([0.1, 0.2, 0.25, 0.4, 0.5])) {
      const F = tidy(k * s);
      if (Number.isInteger(F) && F > 0) {
        hooke = { F, s };
        break;
      }
    }
  }
  const spring = hooke
    ? r`Una fuerza de $${hooke.F}\ \text{N}$ estira un resorte $${fmt.num(hooke.s)}\ \text{m}$. Una masa de $${m}\ \text{kg}$ se cuelga de ese resorte (sin amortiguamiento)`
    : r`Una masa de $${m}\ \text{kg}$ cuelga de un resorte de constante $k = ${k}\ \text{N/m}$ y se mueve sin amortiguamiento`;
  const sol = particularForm(mkComplejas(f(0), f(w)), f(C1), f(C2));
  const solSteps: SolutionStep[] = [
    hooke
      ? step(r`Por la ley de Hooke, $F = ks$, así que $k = F/s$.`, r`k = \frac{${hooke.F}}{${fmt.num(hooke.s)}} = ${k}\ \text{N/m}`)
      : step(r`Plantea el modelo: la fuerza del resorte es $-kx$ y, por la segunda ley de Newton, $mx'' = -kx$.`, r`${odeLhs(m, 0, k, 'x')} = 0`),
    ...(hooke ? [step(r`Plantea el modelo con la segunda ley de Newton, $mx'' = -kx$.`, r`${odeLhs(m, 0, k, 'x')} = 0`)] : []),
    step(r`La ecuación característica $${m === 1 ? '' : m}r^{2} + ${k} = 0$ tiene raíces imaginarias puras $r = \pm \omega i$ con $\omega = \sqrt{k/m}$.`, r`\omega = \sqrt{${fmt.frac(k, m)}} = ${w}, \qquad x = C_{1}\cos ${w}t + C_{2}\sen ${w}t`, {
      prompt: r`¿Cuánto vale $\omega$?`,
      answer: ans.num(w),
    }),
    step(r`Impón $x(0) = ${x0}$ y $x'(0) = ${v0}$. Como $x'(t) = ${fmt.terms([[w * C2, `\\cos ${w}t`], [-w * C1, `\\sen ${w}t`]])}$, en $t = 0$ queda $${w}C_{2} = ${v0}$.`, r`C_{1} = ${x0}, \qquad C_{2} = \frac{${v0}}{${w}} = ${C2}`, {
      prompt: r`¿Cuánto vale $C_{2}$?`,
      answer: ans.num(C2),
    }),
    step(r`Sustituye las constantes. (Con $x$ en centímetros y $t$ en segundos.)`, r`x(t) = ${tv(sol.ltx)}`),
  ];
  return {
    variant: 'libre',
    statement: r`${spring}. En $t = 0$ se desplaza $${Math.abs(x0)}\ \text{cm}$ ${x0 > 0 ? 'hacia abajo' : 'hacia arriba'} de su posición de equilibrio y se le da una velocidad de $${Math.abs(v0)}\ \text{cm/s}$ ${v0 > 0 ? 'hacia abajo' : v0 < 0 ? 'hacia arriba' : ''} (positivo = hacia abajo). Halla la posición $x(t)$ en centímetros, con $t$ en segundos.`,
    answer: ans.expr(tv(sol.ex), { vars: ['t'] }),
    oracle: {
      kind: 'ode',
      residual: `${m}*y2 + ${k}*y`,
      order: 2,
      indep: 't',
      initial: [{ x: 0, order: 0, value: x0 }, { x: 0, order: 1, value: v0 }],
    },
    seconds: level === 1 ? 120 : 160,
    hints: [
      r`El modelo es $mx'' + kx = 0$; su solución es $x(t) = C_{1}\cos \omega t + C_{2}\sen \omega t$ con $\omega = \sqrt{k/m}$.`,
      r`$C_{1} = x(0)$ y $\omega C_{2} = x'(0)$, porque $x'(0) = \omega C_{2}$.`,
    ],
    solution: solSteps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: vibración amortiguada                                          */
/* -------------------------------------------------------------------------- */

const REGIME_TXT: Record<Regime, string> = {
  sub: 'Subamortiguado (oscila y se apaga)',
  critico: 'Críticamente amortiguado',
  sobre: 'Sobreamortiguado (no oscila)',
};

function amortiguado(rng: Rng, level: Level): Problem {
  const regime = rng.pick<Regime>(['sub', 'critico', 'sobre']);
  const h = dampedHomog(rng, regime, level);
  const mult = rng.int(1, level === 1 ? 2 : 4);
  const m = mult * h.a;
  const c = mult * h.b;
  const k = mult * h.c;
  const D = c * c - 4 * m * k;
  const eq = odeLhs(m, c, k, 'x');

  if (level === 1 && rng.bool(0.4)) {
    // Valor de c para amortiguamiento crítico.
    let mm = 1;
    let kk = 1;
    let s = 1;
    for (let i = 0; i < 100; i++) {
      mm = rng.pick([1, 2, 3, 4, 8]);
      s = rng.int(2, 8);
      if ((s * s) % mm === 0) break;
    }
    kk = (s * s) / mm;
    if (!Number.isInteger(kk) || kk === mm) {
      mm = 1;
      kk = s * s;
    }
    const cc = 2 * s;
    return {
      variant: 'amortiguado',
      statement: r`Una masa de $${mm}\ \text{kg}$ se une a un resorte de constante $k = ${kk}\ \text{N/m}$ y a un amortiguador con coeficiente $c$ (en $\text{N·s/m}$). ¿Qué valor de $c$ produce amortiguamiento crítico?`,
      answer: ans.num(cc, { unit: 'N·s/m' }),
      oracle: { kind: 'value', expr: `2*sqrt(${mm}*${kk})` },
      seconds: 90,
      hints: [
        r`El modelo es $mx'' + cx' + kx = 0$. El amortiguamiento es crítico cuando la ecuación característica tiene una raíz doble: $c^{2} - 4mk = 0$.`,
      ],
      solution: [
        step(r`Plantea el modelo: masa por aceleración $=$ fuerza del resorte más fuerza del amortiguador.`, r`${fmt.coef(mm, "x''")} + cx' + ${fmt.coef(kk, 'x')} = 0`),
        step(r`La ecuación característica es $${mm === 1 ? '' : mm}r^{2} + cr + ${kk} = 0$. Tiene raíz doble cuando su discriminante vale $0$.`, r`c^{2} - 4\cdot ${mm}\cdot ${kk} = 0 \;\Rightarrow\; c^{2} = ${4 * mm * kk}`, {
          prompt: r`¿Cuánto vale $4mk$?`,
          answer: ans.num(4 * mm * kk),
        }),
        step(r`Como $c > 0$, toma la raíz positiva.`, r`c = \sqrt{${4 * mm * kk}} = ${cc}\ \text{N·s/m}`),
      ],
    };
  }

  if (level === 1) {
    // Clasificar el movimiento.
    const options = [REGIME_TXT.sub, REGIME_TXT.critico, REGIME_TXT.sobre, 'Sin amortiguamiento (oscilación constante)'];
    const idx = regime === 'sub' ? 0 : regime === 'critico' ? 1 : 2;
    return {
      variant: 'amortiguado',
      statement: r`Una masa de $${m}\ \text{kg}$ se mueve en un resorte con $k = ${k}\ \text{N/m}$ y un amortiguador con $c = ${c}\ \text{N·s/m}$, de modo que $${eq} = 0$. ¿Cómo es el movimiento?`,
      answer: ans.choice(options, idx),
      seconds: 70,
      hints: [r`Compara $c^{2}$ con $4mk$: el signo del discriminante $c^{2} - 4mk$ decide el tipo de movimiento.`],
      solution: [
        step(r`La ecuación característica es $${charLhs(m, c, k)} = 0$; su discriminante es $\Delta = c^{2} - 4mk$.`, r`\Delta = ${c}^{2} - 4\cdot ${m}\cdot ${k} = ${D}`, {
          prompt: r`¿Cuánto vale $\Delta = c^{2} - 4mk$?`,
          answer: ans.num(D),
        }),
        step(
          D < 0
            ? r`Como $\Delta < 0$ las raíces son complejas: la masa **oscila** con amplitud que decrece (subamortiguado).`
            : D === 0
              ? r`Como $\Delta = 0$ hay una raíz doble: es el caso límite, **críticamente amortiguado** (regresa al equilibrio lo más rápido sin oscilar).`
              : r`Como $\Delta > 0$ hay dos raíces reales negativas: la masa regresa al equilibrio sin oscilar (**sobreamortiguado**).`,
        ),
      ],
    };
  }

  if (level === 3 && rng.bool(0.3)) {
    // Intervalo de c para el que el movimiento oscila.
    let mm = 1;
    let s = 1;
    for (let i = 0; i < 100; i++) {
      mm = rng.int(1, 4);
      s = rng.int(2, 9);
      if ((s * s) % mm === 0) break;
    }
    const kk = (s * s) / mm;
    const ok = Number.isInteger(kk);
    const m2 = ok ? mm : 1;
    const k2 = ok ? kk : s * s;
    const cc = 2 * s;
    return {
      variant: 'amortiguado',
      statement: r`Una masa de $${m2}\ \text{kg}$ se une a un resorte con $k = ${k2}\ \text{N/m}$ y a un amortiguador con coeficiente $c > 0$. ¿Para qué valores de $c$ el movimiento es oscilatorio (subamortiguado)? Escribe tu respuesta como un intervalo.`,
      answer: ans.interval(`(0, ${cc})`),
      seconds: 120,
      hints: [r`El movimiento oscila cuando las raíces de la ecuación característica son complejas: $c^{2} - 4mk < 0$.`],
      solution: [
        step(r`La ecuación característica es $${m2 === 1 ? '' : m2}r^{2} + cr + ${k2} = 0$. Hay oscilación cuando su discriminante es negativo.`, r`c^{2} - 4\cdot ${m2}\cdot ${k2} < 0 \;\Rightarrow\; c^{2} < ${4 * m2 * k2}`, {
          prompt: r`¿Cuánto vale $4mk$?`,
          answer: ans.num(4 * m2 * k2),
        }),
        step(r`Como $c > 0$, de $c^{2} < ${4 * m2 * k2}$ resulta $c < ${cc}$.`, r`0 < c < ${cc}`),
        step(r`En $c = ${cc}$ el movimiento es críticamente amortiguado y para $c > ${cc}$ es sobreamortiguado; en ambos casos no oscila.`, r`c \in \left(0, ${cc}\right)`),
      ],
    };
  }

  // PVI con x(0) y x'(0).
  const C1 = rng.intNZ(-5, 5);
  const C2 = rng.intNZ(-5, 5);
  const { y0: x0, v0 } = initialValues(h, f(C1), f(C2));
  const sol = particularForm(h, f(C1), f(C2));
  const gen = generalForm(h);
  const regimeStep =
    regime === 'sub'
      ? step(
          r`Como $\Delta = ${D} < 0$, las raíces son complejas, $r = ${cplxTex(h.alpha, h.beta, '\\pm')}$: movimiento **subamortiguado**. La parte real $${num(h.alpha)}$ apaga la oscilación.`,
          r`x = ${tv(gen.ltx)}`,
        )
      : regime === 'critico'
        ? step(r`Como $\Delta = 0$, hay una raíz doble $r = ${num(h.r1)}$: movimiento **críticamente amortiguado**.`, r`x = ${tv(gen.ltx)}`)
        : step(r`Como $\Delta = ${D} > 0$, hay dos raíces reales negativas, $r = ${rootsTex(h)[0]}$ y $r = ${rootsTex(h)[1]}$: movimiento **sobreamortiguado**.`, r`x = ${tv(gen.ltx)}`);
  return {
    variant: 'amortiguado',
    statement: r`Una masa de $${m}\ \text{kg}$ está unida a un resorte con $k = ${k}\ \text{N/m}$ y a un amortiguador con $c = ${c}\ \text{N·s/m}$. En $t = 0$ está en $x(0) = ${num(x0)}\ \text{cm}$ con velocidad $x'(0) = ${num(v0)}\ \text{cm/s}$. Halla la posición $x(t)$ en centímetros.`,
    answer: ans.expr(tv(sol.ex), { vars: ['t'] }),
    oracle: {
      kind: 'ode',
      residual: `${m}*y2 + ${c}*y1 + ${k}*y`,
      order: 2,
      indep: 't',
      initial: [{ x: 0, order: 0, value: x0.toNumber() }, { x: 0, order: 1, value: v0.toNumber() }],
    },
    seconds: level === 2 ? 200 : 240,
    hints: [
      r`El modelo es $mx'' + cx' + kx = 0$. Resuelve su ecuación característica y mira el signo de $c^{2} - 4mk$.`,
      r`Después, deriva la solución general para usar $x'(0)$ y resuelve el sistema para $C_{1}$ y $C_{2}$.`,
    ],
    solution: [
      step(r`Plantea el modelo con la segunda ley de Newton: $mx'' = -cx' - kx$.`, r`${eq} = 0`),
      step(r`La ecuación característica es $${charLhs(m, c, k)} = 0$; calcula su discriminante.`, r`\Delta = ${c}^{2} - 4\cdot ${m}\cdot ${k} = ${D}`, {
        prompt: r`¿Cuánto vale $\Delta = c^{2} - 4mk$?`,
        answer: ans.num(D),
      }),
      regimeStep,
      ...constantSteps(h, f(C1), f(C2), x0, v0),
      step(r`Sustituye las constantes en la solución general.`, r`x(t) = ${tv(sol.ltx)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: vibración forzada                                              */
/* -------------------------------------------------------------------------- */

const cosT = (w: number): string => (w === 1 ? 'cos(t)' : `cos(${w}t)`);
const sinT = (w: number): string => (w === 1 ? 'sin(t)' : `sin(${w}t)`);
const cosL = (w: number): string => r`\cos ${w === 1 ? 't' : `${w}t`}`;
const sinL = (w: number): string => r`\sen ${w === 1 ? 't' : `${w}t`}`;

/** Sin amortiguamiento, x(0) = x'(0) = 0, fuerza F₀·cos(γt); resonancia si γ = ω. */
function forzadaLibre(rng: Rng, level: Level, resonant: boolean): Problem {
  for (let i = 0; i < 400; i++) {
    const m = rng.int(1, 3);
    const w = rng.int(2, 5);
    const g = resonant ? w : rng.pick([1, 2, 3, 4, 5, 6]);
    if (!resonant && g === w) continue;
    const k = m * w * w;
    const F0 = rng.int(1, 40);
    const D = k - m * g * g;
    const q = resonant ? F0 / (2 * m * w) : F0 / D;
    if (!isNiceDec(q) || q === 0 || Math.abs(q) > 20) continue;
    const eq = r`${odeLhs(m, 0, k, 'x')} = ${F0}${cosL(g)}`;
    const resid = `${m}*y2 + ${k}*y - ${F0}*${cosT(g)}`;
    if (resonant) {
      const qs = tidy(q);
      const answerEx = ex.terms([[qs, `t*${sinT(w)}`]]);
      return {
        variant: 'forzada',
        statement: r`Una masa de $${m}\ \text{kg}$ en un resorte con $k = ${k}\ \text{N/m}$ (sin amortiguamiento) parte del reposo en la posición de equilibrio y recibe una fuerza externa $F(t) = ${F0}${cosL(g)}\ \text{N}$. Halla $x(t)$ en metros, con $t$ en segundos.`,
        answer: ans.expr(answerEx, { vars: ['t'] }),
        oracle: { kind: 'ode', residual: resid, order: 2, indep: 't', initial: [{ x: 0, order: 0, value: 0 }, { x: 0, order: 1, value: 0 }] },
        seconds: 240,
        hints: [
          r`La frecuencia natural es $\omega = \sqrt{k/m} = ${w}$ y la fuerza oscila con la misma frecuencia: hay **resonancia**. Prueba $x_{p} = t\left(A\cos ${w}t + B\sen ${w}t\right)$.`,
          r`Impón $x(0) = 0$ y $x'(0) = 0$ sobre la solución general $x = x_{h} + x_{p}$.`,
        ],
        solution: [
          step(r`Plantea el modelo con la segunda ley de Newton: $mx'' = -kx + F(t)$.`, eq),
          step(r`La homogénea es una oscilación libre con $\omega = \sqrt{k/m} = ${w}$.`, r`x_{h} = C_{1}${cosL(w)} + C_{2}${sinL(w)}`, {
            prompt: r`¿Cuánto vale $\omega = \sqrt{k/m}$?`,
            answer: ans.num(w),
          }),
          step(r`La fuerza tiene la misma frecuencia que $x_{h}$ (resonancia): la forma normal $A\cos ${w}t + B\sen ${w}t$ ya es solución de la homogénea, así que se multiplica por $t$. Al sustituir solo sobrevive el término con $\sen$.`, r`x_{p} = ${fmt.coef(qs, `t${sinL(w)}`)}`, {
            prompt: r`¿Cuánto vale $\dfrac{F_{0}}{2m\omega}$?`,
            answer: ans.num(qs),
          }),
          step(r`Con $x = x_{h} + x_{p}$, la condición $x(0) = 0$ da $C_{1} = 0$ y $x'(0) = ${w}C_{2} = 0$ da $C_{2} = 0$ (el término $t\sen ${w}t$ vale $0$ y su derivada también en $t = 0$).`, r`x(t) = ${fmt.coef(qs, `t${sinL(w)}`)}`),
          step(r`La amplitud $${fmt.num(Math.abs(qs))}\,t$ **crece sin límite**: eso es la resonancia.`),
        ],
      };
    }
    const qs = tidy(q);
    const answerEx = ex.terms([[qs, cosT(g)], [-qs, cosT(w)]]);
    return {
      variant: 'forzada',
      statement: r`Una masa de $${m}\ \text{kg}$ en un resorte con $k = ${k}\ \text{N/m}$ (sin amortiguamiento) parte del reposo en la posición de equilibrio y recibe una fuerza externa $F(t) = ${F0}${cosL(g)}\ \text{N}$. Halla $x(t)$ en metros, con $t$ en segundos.`,
      answer: ans.expr(answerEx, { vars: ['t'] }),
      oracle: { kind: 'ode', residual: resid, order: 2, indep: 't', initial: [{ x: 0, order: 0, value: 0 }, { x: 0, order: 1, value: 0 }] },
      seconds: level === 2 ? 200 : 240,
      hints: [
        r`La solución es $x = x_{h} + x_{p}$. Como $${g}$ no es la frecuencia natural, prueba $x_{p} = A\cos ${g === 1 ? '' : g}t$ (no hay término en $x'$, así que no aparece el seno).`,
        r`Con $x(0) = 0$ y $x'(0) = 0$ se determinan $C_{1}$ y $C_{2}$ de $x_{h} = C_{1}\cos ${w}t + C_{2}\sen ${w}t$.`,
      ],
      solution: [
        step(r`Plantea el modelo con la segunda ley de Newton: $mx'' = -kx + F(t)$.`, eq),
        step(r`La homogénea es una oscilación libre con $\omega = \sqrt{k/m} = ${w}$.`, r`x_{h} = C_{1}${cosL(w)} + C_{2}${sinL(w)}`, {
          prompt: r`¿Cuánto vale $\omega = \sqrt{k/m}$?`,
          answer: ans.num(w),
        }),
        step(
          r`Como $${g}$ no es $\omega$, propón $x_{p} = A${cosL(g)}$. Al sustituir, $x_{p}'' = ${fmt.coef(-g * g, `A${cosL(g)}`)}$ y queda $\left(k - m\cdot ${g}^{2}\right)A = F_{0}$.`,
          r`\left(${k} - ${m}\cdot ${g * g}\right)A = ${D}A = ${F0} \;\Rightarrow\; A = ${fmt.num(qs)}`,
          { prompt: r`¿Cuánto vale $k - m\gamma^{2}$ con $\gamma = ${g}$?`, answer: ans.num(D) },
        ),
        step(r`Impón $x(0) = 0$ para $C_{1}$ y $x'(0) = 0$ para $C_{2}$ en $x = x_{h} + x_{p}$.`, r`C_{1} = ${fmt.num(-qs)}, \qquad C_{2} = 0`),
        step(r`Sustituye las constantes.`, r`x(t) = ${fmt.terms([[qs, cosL(g)], [-qs, cosL(w)]])}`),
      ],
    };
  }
  return forzadaLibre(rng, level, !resonant);
}

/** Estado estacionario de m·x'' + c·x' + k·x = F₀·cos(γt). */
function estacionario(rng: Rng): Problem {
  for (let i = 0; i < 2000; i++) {
    const m = rng.int(1, 3);
    const g = rng.int(1, 4);
    const c = rng.int(1, 6);
    const cg = c * g;
    const D = rng.int(-20, 20);
    if (D === 0) continue;
    const R2 = D * D + cg * cg;
    const R = Math.round(Math.sqrt(R2));
    if (R * R !== R2) continue;
    const k = D + m * g * g;
    if (k <= 0) continue;
    const F0 = rng.int(1, 60);
    const A = (F0 * D) / R2;
    const B = (F0 * cg) / R2;
    if (!isNiceDec(A) || !isNiceDec(B) || (A === 0 && B === 0)) continue;
    const As = tidy(A);
    const Bs = tidy(B);
    const eq = r`${odeLhs(m, c, k, 'x')} = ${F0}${cosL(g)}`;
    return {
      variant: 'forzada',
      statement: r`Una masa de $${m}\ \text{kg}$ está unida a un resorte con $k = ${k}\ \text{N/m}$ y a un amortiguador con $c = ${c}\ \text{N·s/m}$, y recibe la fuerza externa $F(t) = ${F0}${cosL(g)}\ \text{N}$. Con el tiempo, la parte transitoria se apaga y queda el **estado estacionario** $x_{p}(t)$. Hállalo (en metros, con $t$ en segundos).`,
      answer: ans.expr(ex.terms([[As, cosT(g)], [Bs, sinT(g)]]), { vars: ['t'] }),
      oracle: {
        kind: 'ode',
        residual: `${m}*y2 + ${c}*y1 + ${k}*y - ${F0}*${cosT(g)}`,
        order: 2,
        indep: 't',
        initial: [{ x: 0, order: 0, value: As }, { x: 0, order: 1, value: tidy(g * Bs) }],
      },
      seconds: 260,
      hints: [
        r`La homogénea se apaga porque tiene amortiguamiento ($c > 0$): el estado estacionario es la solución particular $x_{p} = A\cos ${g === 1 ? '' : g}t + B\sen ${g === 1 ? '' : g}t$. Ahora **sí** aparecen seno y coseno, por el término en $x'$.`,
        r`Sustituye y compara los coeficientes de $\cos ${g === 1 ? '' : g}t$ y de $\sen ${g === 1 ? '' : g}t$: queda un sistema de dos ecuaciones en $A$ y $B$.`,
      ],
      solution: [
        step(r`Plantea el modelo: $mx'' = -cx' - kx + F(t)$.`, eq),
        step(r`Propón $x_{p} = A${cosL(g)} + B${sinL(g)}$, con $x_{p}' = ${fmt.terms([[g, `B${cosL(g)}`], [-g, `A${sinL(g)}`]])}$ y $x_{p}'' = ${fmt.terms([[-g * g, `A${cosL(g)}`], [-g * g, `B${sinL(g)}`]])}$.`),
        step(
          r`Sustituye y agrupa. Con $D = k - m\gamma^{2} = ${D}$ y $c\gamma = ${cg}$, los coeficientes de $\cos$ y de $\sen$ dan el sistema:`,
          r`\begin{cases} ${fmt.terms([[D, 'A'], [cg, 'B']])} = ${F0} \\ ${fmt.terms([[-cg, 'A'], [D, 'B']])} = 0 \end{cases}`,
          { prompt: r`¿Cuánto vale $k - m\gamma^{2}$ con $\gamma = ${g}$?`, answer: ans.num(D) },
        ),
        step(r`Resuelve el sistema: de la segunda ecuación $B = \dfrac{${cg}}{${D}}A$; sustituyendo en la primera, $A = \dfrac{${F0}\cdot ${D}}{${D}^{2} + ${cg}^{2}} = \dfrac{${F0 * D}}{${R2}}$.`, r`A = ${fmt.num(As)}, \qquad B = ${fmt.num(Bs)}`),
        step(r`El estado estacionario es una oscilación con la frecuencia de la fuerza y amplitud $\sqrt{A^{2} + B^{2}} = \dfrac{F_{0}}{\sqrt{D^{2} + (c\gamma)^{2}}} = \dfrac{${F0}}{${R}}$.`, r`x_{p}(t) = ${fmt.terms([[As, cosL(g)], [Bs, sinL(g)]])}`),
      ],
    };
  }
  return forzadaLibre(rng, 2, false);
}

function forzada(rng: Rng, level: Level): Problem {
  if (level === 1) return forzadaLibre(rng, level, false);
  if (level === 2) return forzadaLibre(rng, level, rng.bool(0.4));
  return rng.bool(0.5) ? estacionario(rng) : forzadaLibre(rng, level, rng.bool(0.5));
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: circuito RLC en serie                                          */
/* -------------------------------------------------------------------------- */

function circuito(rng: Rng, level: Level): Problem {
  const L = rng.int(1, level === 1 ? 1 : 2);
  const p = rng.int(1, 3);
  const beta = rng.int(1, 4);
  const R = 2 * p * L;
  const k = L * (p * p + beta * beta); // 1/C
  const Cap = r`\frac{1}{${k}}\ \text{F}`;
  const h = mkComplejas(f(-p), f(beta));
  const dc = level === 3;
  const eq = r`${odeLhs(L, R, k, 'q')}`;
  const base = r`En un circuito en serie, un inductor de $L = ${L}\ \text{H}$, una resistencia de $R = ${R}\ \Omega$ y un capacitor de $C = ${Cap}$`;

  if (!dc) {
    const C1 = rng.intNZ(-4, 4);
    const C2 = rng.intNZ(-4, 4);
    const { y0: q0, v0: i0 } = initialValues(h, f(C1), f(C2));
    const sol = particularForm(h, f(C1), f(C2));
    return {
      variant: 'circuito',
      statement: r`${base} están conectados sin fuente de voltaje. Al cerrar el circuito, el capacitor tiene una carga $q(0) = ${num(q0)}\ \text{C}$ y la corriente inicial es $i(0) = q'(0) = ${num(i0)}\ \text{A}$. Halla la carga $q(t)$ en coulombs, con $t$ en segundos.`,
      answer: ans.expr(tv(sol.ex), { vars: ['t'] }),
      oracle: {
        kind: 'ode',
        residual: `${L}*y2 + ${R}*y1 + ${k}*y`,
        order: 2,
        indep: 't',
        initial: [{ x: 0, order: 0, value: q0.toNumber() }, { x: 0, order: 1, value: i0.toNumber() }],
      },
      seconds: 220,
      hints: [
        r`La ley de voltajes de Kirchhoff da $L\,q'' + R\,q' + \dfrac{1}{C}q = E(t)$, con $E(t) = 0$ aquí.`,
        r`Resuelve la ecuación característica, escribe la solución general y usa $q(0)$ y $q'(0) = i(0)$ para las constantes.`,
      ],
      solution: [
        step(r`Aplica la ley de voltajes de Kirchhoff: la suma de caídas $L\,q'' + R\,q' + \frac{1}{C}q$ iguala al voltaje de la fuente, que es $0$. Con $\frac{1}{C} = ${k}$:`, r`${eq} = 0`),
        step(r`Su ecuación característica es $${charLhs(L, R, k)} = 0$.`, r`\Delta = ${R}^{2} - 4\cdot ${L}\cdot ${k} = ${R * R - 4 * L * k}`, {
          prompt: r`¿Cuánto vale el discriminante de la ecuación característica?`,
          answer: ans.num(R * R - 4 * L * k),
        }),
        step(r`Como $\Delta < 0$, las raíces son complejas, $r = ${cplxTex(h.alpha, h.beta, '\\pm')}$: la carga **oscila** y se apaga (circuito subamortiguado).`, r`q = ${tv(generalForm(h).ltx)}`),
        ...constantSteps(h, f(C1), f(C2), q0, i0),
        step(r`Sustituye las constantes.`, r`q(t) = ${tv(sol.ltx)}`),
      ],
    };
  }

  // Con fuente de voltaje continua E₀: q_p = E₀/k; q(0) = 0, i(0) = 0.
  const s = rng.int(1, 2);
  const qp = beta * s; // C₂ entera
  const E0 = k * qp;
  const C1 = f(-qp);
  const C2 = f(-p * qp, beta);
  const part = particularForm(h, C1, C2);
  const answerEx = `${qp} + ${tv(part.ex)}`;
  return {
    variant: 'circuito',
    statement: r`${base} están conectados a una batería de $E_{0} = ${E0}\ \text{V}$. En $t = 0$ el capacitor está descargado y no hay corriente ($q(0) = 0$ e $i(0) = 0$). Halla la carga $q(t)$ en coulombs, con $t$ en segundos.`,
    answer: ans.expr(answerEx, { vars: ['t'] }),
    oracle: {
      kind: 'ode',
      residual: `${L}*y2 + ${R}*y1 + ${k}*y - ${E0}`,
      order: 2,
      indep: 't',
      initial: [{ x: 0, order: 0, value: 0 }, { x: 0, order: 1, value: 0 }],
    },
    seconds: 300,
    hints: [
      r`La ecuación es $L\,q'' + R\,q' + \dfrac{1}{C}q = E_{0}$. La solución es $q = q_{h} + q_{p}$; como $E_{0}$ es constante, prueba $q_{p} = A$.`,
      r`Con $q(0) = 0$ y $q'(0) = 0$ se fijan las dos constantes de $q_{h}$.`,
    ],
    solution: [
      step(r`Aplica la ley de voltajes de Kirchhoff con $\frac{1}{C} = ${k}$.`, r`${eq} = ${E0}`),
      step(r`Solución particular: prueba una constante $q_{p} = A$. Como $q_{p}' = q_{p}'' = 0$, queda $${k}A = ${E0}$.`, r`q_{p} = \frac{${E0}}{${k}} = ${qp}`, {
        prompt: r`¿Cuánto vale la solución particular constante $q_{p}$?`,
        answer: ans.num(qp),
      }),
      step(r`Solución homogénea: la ecuación característica $${charLhs(L, R, k)} = 0$ tiene raíces $r = ${cplxTex(h.alpha, h.beta, '\\pm')}$.`, r`q_{h} = ${tv(generalForm(h).ltx)}`),
      step(
        r`Impón $q(0) = 0$ (da $C_{1} = -q_{p}$) y $q'(0) = 0$ en $q = q_{p} + q_{h}$ (da $${fmt.terms([[-p, 'C_{1}'], [beta, 'C_{2}']])} = 0$).`,
        r`C_{1} = ${num(C1)}, \qquad C_{2} = ${num(C2)}`,
        { prompt: r`¿Cuánto vale $C_{2}$?`, answer: fracAns(C2) },
      ),
      step(r`Sustituye: la carga oscila alrededor de $q_{p}$ y se estabiliza en $${qp}\ \text{C}$.`, r`q(t) = ${qp} + ${tv(part.ltx)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'edo-segundo-orden/vibraciones',

  lesson: {
    intro: r`Una masa en un resorte sigue $mx'' + cx' + kx = F(t)$: la inercia $mx''$, el amortiguador $cx'$ y el resorte $kx$ equilibran la fuerza externa. Es la misma ecuación del circuito RLC en serie, $Lq'' + Rq' + \frac{1}{C}q = E(t)$. El signo de $c^{2} - 4mk$ dice si el movimiento oscila o no, y una fuerza que vibra a la frecuencia natural provoca **resonancia**.`,

    visual: {
      text: r`En la primera figura, el mismo resorte con tres cantidades de amortiguamiento. La curva \verde{verde} es **subamortiguada**: oscila, pero la envolvente punteada la va aplastando. La \naranja{naranja} es **críticamente amortiguada**: regresa al equilibrio lo más rápido posible sin cruzarlo. La \azul{azul} es **sobreamortiguada**: vuelve despacio, sin oscilar.

La segunda figura muestra la resonancia: la fuerza empuja a la frecuencia natural y la amplitud (la envolvente \rojo{roja}) crece sin límite. La tabla compara el sistema mecánico con el eléctrico, fila por fila y con el mismo color.`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [-1.2, 1.4],
            fns: [
              { expr: 'e^(-x/4)*(cos(sqrt(15)*x/4) + sin(sqrt(15)*x/4)/sqrt(15))', color: 'verde', label: r`\text{sub}` },
              { expr: '(1 + x)*e^(-x)', color: 'naranja', label: r`\text{crítico}` },
              { expr: '(4*e^(-x/2) - e^(-2x))/3', color: 'azul', label: r`\text{sobre}` },
              { expr: '4/sqrt(15)*e^(-x/4)', color: 'verde', dashed: true },
              { expr: '-4/sqrt(15)*e^(-x/4)', color: 'verde', dashed: true },
            ],
            alt: `Tres curvas que parten de uno y tienden a cero: una verde que oscila entre dos curvas punteadas que se acercan al eje, una naranja que baja sin oscilar y una azul que baja más lento sin oscilar.`,
          }),
          caption: r`\verde{Subamortiguado} ($c^{2} - 4mk < 0$), \naranja{crítico} ($= 0$) y \azul{sobreamortiguado} ($> 0$).`,
        },
        {
          figure: graph({
            x: [0, 20],
            y: [-11, 11],
            fns: [
              { expr: '(x/2)*sin(x)', color: 'azul' },
              { expr: 'x/2', color: 'rojo', dashed: true },
              { expr: '-x/2', color: 'rojo', dashed: true },
            ],
            alt: `Una oscilación azul cuya amplitud crece linealmente con el tiempo, encerrada entre dos rectas punteadas rojas que se abren hacia la derecha.`,
          }),
          caption: r`Resonancia: $x(t) = \frac{t}{2}\sen t$. La amplitud \rojo{$\pm \frac{t}{2}$} crece sin cota.`,
        },
        {
          figure: table({
            headers: [r`Resorte`, r`Circuito RLC`, r`Papel`],
            rows: [
              [r`\azul{masa $m$}`, r`\azul{inductancia $L$}`, r`inercia (se opone a cambios)`],
              [r`\verde{amortiguamiento $c$}`, r`\verde{resistencia $R$}`, r`disipa energía`],
              [r`\naranja{rigidez $k$}`, r`\naranja{$\frac{1}{C}$ (inverso de la capacitancia)}`, r`restaura hacia el equilibrio`],
              [r`\morado{posición $x$, fuerza $F(t)$}`, r`\morado{carga $q$, voltaje $E(t)$}`, r`variable y fuente`],
            ],
            alt: `Tabla que compara el resorte con el circuito: masa con inductancia, amortiguamiento con resistencia, rigidez con el inverso de la capacitancia, y posición y fuerza con carga y voltaje.`,
          }),
          caption: r`Un mismo modelo matemático, dos sistemas físicos.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una masa colgada de un resorte. Si la sueltas, sube y baja una y otra vez. Esa es la vibración libre, y su rapidez natural es la raíz cuadrada de la rigidez dividida entre la masa. ' +
        'Ahora agrega un amortiguador, como los de un coche. Hay tres posibilidades. Si el amortiguamiento es débil, la masa sigue oscilando, pero cada vez más pequeño. Si es muy fuerte, la masa regresa despacio al equilibrio sin oscilar. Y justo en medio hay un valor crítico donde regresa lo más rápido posible sin pasarse. ' +
        'Para saber en cuál estás, comparas el cuadrado del amortiguamiento con cuatro veces la masa por la rigidez. ' +
        'Si además alguien empuja el resorte periódicamente, la respuesta tiene dos partes: la que se apaga y la que sigue al empuje. Y si empuja justo a la rapidez natural, la oscilación crece y crece: eso es resonancia. ' +
        'Un circuito eléctrico con bobina, resistencia y capacitor se comporta exactamente igual.',
      mnemonic: 'Discriminante negativo, oscila; cero, crítico; positivo, se arrastra. Misma frecuencia que el empuje: resonancia.',
      selfTalk: 'Explica en voz alta qué sucede con la masa en los tres tipos de amortiguamiento y por qué una fuerza a la frecuencia natural hace que la amplitud crezca.',
    },

    reading: {
      text: r`**Modelo.** Una masa $m$ en un resorte de constante $k$, con amortiguamiento viscoso $c$ y fuerza externa $F(t)$, tiene posición $x(t)$ que satisface (segunda ley de Newton)
$$mx'' + cx' + kx = F(t).$$
Un circuito en serie con inductancia $L$, resistencia $R$, capacitancia $C$ y voltaje $E(t)$ cumple, para la carga $q(t)$, $Lq'' + Rq' + \frac{1}{C}q = E(t)$ (corriente $i = q'$).

**Vibración libre** ($c = 0$, $F = 0$): $x = C_{1}\cos \omega t + C_{2}\sen \omega t$ con $\omega = \sqrt{k/m}$. Periodo $T = \frac{2\pi}{\omega}$ y amplitud $\sqrt{C_{1}^{2} + C_{2}^{2}}$.

**Vibración amortiguada** ($F = 0$, $c > 0$). Según $\Delta = c^{2} - 4mk$:

1. $\Delta < 0$ (subamortiguado): $x = e^{-\frac{c}{2m}t}\left(C_{1}\cos \omega_{d}t + C_{2}\sen \omega_{d}t\right)$ con $\omega_{d} = \frac{\sqrt{4mk - c^{2}}}{2m}$.
2. $\Delta = 0$ (críticamente amortiguado): $x = \left(C_{1} + C_{2}t\right)e^{-\frac{c}{2m}t}$.
3. $\Delta > 0$ (sobreamortiguado): dos exponenciales decrecientes.

**Vibración forzada.** $x = x_{h} + x_{p}$. Si $c > 0$, $x_{h} \to 0$ (transitorio) y $x_{p}$ es el **estado estacionario**. Sin amortiguamiento y con $F(t) = F_{0}\cos \gamma t$: si $\gamma \neq \omega$, $x_{p} = \frac{F_{0}}{k - m\gamma^{2}}\cos \gamma t$; si $\gamma = \omega$ hay **resonancia** y $x_{p} = \frac{F_{0}}{2m\omega}\,t\sen \omega t$ (amplitud creciente).

**Notas.**

- Todas las unidades deben ser coherentes (SI: kg, m, s, N).
- La ecuación $mx'' + cx' + kx = 0$ no depende de la unidad de longitud elegida para $x$.`,
      terms: [
        { term: 'Amortiguamiento crítico', def: r`Caso $c^{2} = 4mk$ en que el sistema regresa al equilibrio lo más rápido posible sin oscilar.` },
        { term: 'Resonancia', def: r`Fenómeno en que una fuerza periódica con la frecuencia natural del sistema produce una amplitud que crece con el tiempo.` },
        { term: 'Estado estacionario', def: r`Parte de la respuesta que sobrevive cuando el transitorio se apaga; sigue la frecuencia de la fuerza.` },
        { term: 'Circuito RLC', def: r`Circuito en serie con inductor, resistor y capacitor; su carga cumple la misma ecuación que un resorte amortiguado.` },
      ],
    },

    kinesthetic: {
      activity: r`La gráfica muestra $x(t)$ para una masa de $1\ \text{kg}$ con $k = 4\ \text{N/m}$ que se suelta desde $x(0) = 1$ en reposo, con amortiguamiento $c$ ajustable (con $c = 0$ oscila sin parar). **Predice** antes de mover: ¿qué pasa con la oscilación cuando $c$ crece? Sube $c$ poco a poco hasta $3.8$ y observa la envolvente punteada. Luego responde: ¿a qué valor de $c$ pasaría el movimiento de oscilar a no oscilar (fíjate en la lectura de $\omega_{d}$)? Verifica con $c^{2} - 4mk = 0$.`,
      explore: {
        params: [{ name: 'c', label: r`c`, min: 0, max: 3.8, step: 0.2, value: 1 }],
        graph: graph({
          x: [0, 10],
          y: [-3.5, 3.5],
          fns: [
            { expr: 'e^(-c*x/2)*(cos(sqrt(4 - c^2/4)*x) + (c/(2*sqrt(4 - c^2/4)))*sin(sqrt(4 - c^2/4)*x))', color: 'verde' },
            { expr: '(2/sqrt(4 - c^2/4))*e^(-c*x/2)', color: 'naranja', dashed: true },
            { expr: '-(2/sqrt(4 - c^2/4))*e^(-c*x/2)', color: 'naranja', dashed: true },
          ],
          alt: `Curva verde que oscila desde uno entre dos curvas naranjas punteadas que decaen más rápido cuanto mayor es el amortiguamiento c.`,
        }),
        readouts: [
          { label: r`Frecuencia amortiguada $\omega_{d} = \sqrt{4 - c^{2}/4}$`, expr: 'sqrt(4 - c^2/4)', decimals: 2 },
          { label: r`Rapidez de apagado $\frac{c}{2}$`, expr: 'c/2', decimals: 2 },
          { label: r`Discriminante $c^{2} - 4mk$`, expr: 'c^2 - 16', decimals: 2 },
        ],
        prompt: r`La curva \verde{verde} es $x(t)$ con $m = 1$ y $k = 4$; las curvas \naranja{punteadas} son la envolvente $\pm \frac{2}{\omega_{d}}e^{-ct/2}$. El eje horizontal es el tiempo $t$.`,
      },
    },

    formulas: [
      r`mx'' + cx' + kx = F(t)`,
      r`\omega = \sqrt{\frac{k}{m}}, \qquad T = \frac{2\pi}{\omega}`,
      r`c^{2} - 4mk \;\;<\; 0 \text{ sub}, \;\; = 0 \text{ crítico}, \;\; > 0 \text{ sobre}`,
      r`Lq'' + Rq' + \frac{1}{C}q = E(t)`,
    ],

    mistakes: [
      {
        wrong: r`$\omega = \dfrac{k}{m}$`,
        right: r`$\omega = \sqrt{\dfrac{k}{m}}$`,
        why: r`De $mx'' + kx = 0$ sale la ecuación característica $mr^{2} + k = 0$, es decir $r = \pm i\sqrt{k/m}$. Falta la raíz cuadrada; revisa las unidades: $\omega$ debe medirse en rad/s.`,
      },
      {
        wrong: r`Para $x'' + 4x = \cos 2t$ se prueba $x_{p} = A\cos 2t + B\sen 2t$`,
        right: r`$x_{p} = t\left(A\cos 2t + B\sen 2t\right)$`,
        why: r`La frecuencia de la fuerza ($2$) coincide con la natural ($\sqrt{4} = 2$): hay resonancia y $\cos 2t$ ya resuelve la homogénea. Hay que multiplicar por $t$.`,
      },
      {
        wrong: r`Con amortiguamiento débil, la frecuencia de oscilación sigue siendo $\sqrt{k/m}$`,
        right: r`$\omega_{d} = \dfrac{\sqrt{4mk - c^{2}}}{2m} < \sqrt{k/m}$`,
        why: r`Las raíces son $-\frac{c}{2m} \pm \omega_{d}i$ y la parte imaginaria depende de $c$: con amortiguamiento, la oscilación es un poco más lenta.`,
      },
    ],

    realWorld: r`Los amortiguadores de un coche se diseñan cerca del amortiguamiento crítico para que no rebote; los edificios en zonas sísmicas evitan la resonancia con el temblor, y los radios se sintonizan con circuitos RLC para resonar con una sola estación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'amortiguado':
        return amortiguado(rng, level);
      case 'forzada':
        return forzada(rng, level);
      case 'circuito':
        return circuito(rng, level);
      default:
        return libre(rng, level);
    }
  },
});
