/**
 * Ecuaciones lineales no homogéneas a·y'' + b·y' + c·y = g(x):
 * y = y_h + y_p, con coeficientes indeterminados y variación de parámetros.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Homog, type Kind, eEx, eTex, exSum, f, generalForm, odeLhs, pickHomog, rateOf, residual, charLhs, trigArg,
} from './_edo-segundo-orden';

const VARIANTS = ['forma-particular', 'coeficientes-indeterminados', 'solucion-general', 'variacion-parametros'] as const;
type Variant = (typeof VARIANTS)[number];

const KINDS: Kind[] = ['reales', 'repetida', 'complejas'];

type Terms = [Frac, string][];
const T = (list: [number | Frac, string][]): Terms => list.map(([c, b]) => [c instanceof Frac ? c : f(c), b]);
const sumTex = (t: Terms): string => fmt.terms(t);
const cases = (rows: string[]): string => r`\begin{cases} ${rows.join(r` \\ `)} \end{cases}`;

/** Parte particular: términos en sintaxis del motor y en LaTeX, y los valores de y_p(0) y y_p'(0). */
interface Part {
  ex: Terms;
  ltx: Terms;
  y0: Frac;
  v0: Frac;
}

type UCType = 'P1' | 'P2' | 'E' | 'T' | 'R1' | 'R2';

interface UC {
  /** y_p con sus datos. */
  yp: Part;
  /** g(x) en LaTeX y en sintaxis del motor. */
  g: { ltx: string; ex: string };
  /** Forma propuesta en LaTeX, sin «y_p =». */
  form: string;
  /** Pasos de la determinación de los coeficientes. */
  steps: SolutionStep[];
  hints: string[];
}

interface Setup {
  h: Homog;
  k: number;
  w: number;
}

/** Elige la ecuación homogénea (y k o ω) compatible con el tipo de g(x). */
function setupFor(rng: Rng, level: Level, type: UCType): Setup {
  const lv: Level = level === 3 ? 2 : 1;
  for (let i = 0; i < 300; i++) {
    if (type === 'P1' || type === 'P2') return { h: pickHomog(rng, lv, rng.pick(KINDS)), k: 0, w: 0 };
    if (type === 'E') {
      const h = pickHomog(rng, lv, rng.pick(KINDS));
      const k = rng.intNZ(-3, 3);
      if (h.a * k * k + h.b * k + h.c !== 0) return { h, k, w: 0 };
    } else if (type === 'T') {
      const h = pickHomog(rng, lv, rng.pick(KINDS));
      const w = rng.int(1, 3);
      if (!(h.c - h.a * w * w === 0 && h.b === 0)) return { h, k: 0, w };
    } else if (type === 'R1') {
      const h = pickHomog(rng, 1, 'reales');
      return { h, k: rng.bool() ? h.r1.n : h.r2.n, w: 0 };
    } else {
      const h = pickHomog(rng, 1, 'repetida');
      return { h, k: h.r1.n, w: 0 };
    }
  }
  return { h: pickHomog(rng, 1, 'reales'), k: 1, w: 1 };
}

/** Construye el ejercicio «de atrás hacia adelante»: elige y_p y calcula g(x). */
function buildUC(rng: Rng, level: Level, type: UCType, s: Setup): UC {
  const { h, k, w } = s;
  const { a, b, c } = h;
  const kx = fmt.coef(k, 'x');
  const kxEx = ex.coef(k, 'x');
  const ek = r`e^{${kx}}`;

  if (type === 'P1' || type === 'P2') {
    const deg = type === 'P1' ? 1 : 2;
    const A = rng.intNZ(-3, 3);
    const B = rng.int(-4, 4);
    const C = rng.int(-4, 4);
    if (deg === 1) {
      const g1 = c * A;
      const g0 = b * A + c * B;
      const gT: Terms = T([[g1, 'x'], [g0, '']]);
      const gE: Terms = T([[g1, 'x'], [g0, '']]);
      return {
        yp: { ex: T([[A, 'x'], [B, '']]), ltx: T([[A, 'x'], [B, '']]), y0: f(B), v0: f(A) },
        g: { ltx: sumTex(gT), ex: exSum(gE) },
        form: 'Ax + B',
        hints: [
          r`$g(x)$ es un polinomio de grado $1$ y $0$ no es raíz de la ecuación característica: prueba $y_{p} = Ax + B$.`,
          r`Sustituye $y_{p}$, $y_{p}'$ y $y_{p}''$ y compara los coeficientes de $x$ y los términos constantes.`,
        ],
        steps: [
          step(r`Deriva la forma propuesta $y_{p} = Ax + B$.`, r`y_{p}' = A, \qquad y_{p}'' = 0`),
          step(
            r`Sustituye en la ecuación y agrupa por potencias de $x$.`,
            r`${fmt.terms([[b, 'A'], [c, r`\left(Ax + B\right)`]])} = ${fmt.coef(c, 'A')}x + \left(${fmt.terms([[b, 'A'], [c, 'B']])}\right) = ${sumTex(gT)}`,
          ),
          step(r`Iguala los coeficientes de $x$ y los términos constantes: queda un sistema para $A$ y $B$.`, cases([`${fmt.coef(c, 'A')} = ${g1}`, `${fmt.terms([[b, 'A'], [c, 'B']])} = ${g0}`]), {
            prompt: r`¿Cuánto vale $A$?`,
            answer: ans.num(A),
          }),
          step(r`De la primera ecuación sale $A$ y, sustituyéndolo en la segunda, $B$.`, r`A = ${A}, \qquad B = ${B}`),
        ],
      };
    }
    const g2 = c * A;
    const g1 = 2 * b * A + c * B;
    const g0 = 2 * a * A + b * B + c * C;
    const gT: Terms = T([[g2, 'x^{2}'], [g1, 'x'], [g0, '']]);
    const gE: Terms = T([[g2, 'x^2'], [g1, 'x'], [g0, '']]);
    return {
      yp: { ex: T([[A, 'x^2'], [B, 'x'], [C, '']]), ltx: T([[A, 'x^{2}'], [B, 'x'], [C, '']]), y0: f(C), v0: f(B) },
      g: { ltx: sumTex(gT), ex: exSum(gE) },
      form: 'Ax^{2} + Bx + C',
      hints: [
        r`$g(x)$ es un polinomio de grado $2$: propón un polinomio completo de grado $2$, $y_{p} = Ax^{2} + Bx + C$.`,
        r`Calcula $y_{p}'$ y $y_{p}''$, sustituye y compara los coeficientes de $x^{2}$, de $x$ y los términos constantes.`,
      ],
      steps: [
        step(r`Deriva la forma propuesta $y_{p} = Ax^{2} + Bx + C$ dos veces.`, r`y_{p}' = 2Ax + B, \qquad y_{p}'' = 2A`),
        step(
          r`Sustituye en la ecuación y agrupa por potencias de $x$.`,
          r`${fmt.coef(c, 'A')}x^{2} + \left(${fmt.terms([[2 * b, 'A'], [c, 'B']])}\right)x + \left(${fmt.terms([[2 * a, 'A'], [b, 'B'], [c, 'C']])}\right) = ${sumTex(gT)}`,
        ),
        step(
          r`Iguala los coeficientes de $x^{2}$, de $x$ y los términos constantes: es un sistema triangular, se resuelve de arriba hacia abajo.`,
          cases([`${fmt.coef(c, 'A')} = ${g2}`, `${fmt.terms([[2 * b, 'A'], [c, 'B']])} = ${g1}`, `${fmt.terms([[2 * a, 'A'], [b, 'B'], [c, 'C']])} = ${g0}`]),
          { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
        ),
        step(r`Con $A$ obtienes $B$ de la segunda ecuación, y con ambos, $C$ de la tercera.`, r`A = ${A}, \quad B = ${B}, \quad C = ${C}`),
      ],
    };
  }

  if (type === 'E') {
    const Pk = a * k * k + b * k + c;
    let A: Frac;
    let G: number;
    if (level === 3) {
      G = rng.intNZ(-9, 9);
      A = Frac.of(G, Pk);
    } else {
      const Ai = rng.intNZ(-4, 4);
      A = f(Ai);
      G = Ai * Pk;
    }
    const sub = r`${a}\cdot ${fmt.paren(k)}^{2} ${fmt.signed(b)}\cdot ${fmt.paren(k)} ${fmt.signed(c)}`;
    return {
      yp: { ex: [[A, eEx(rateOf(f(k)))]], ltx: [[A, ek]], y0: A, v0: A.mul(k) },
      g: { ltx: fmt.coef(G, ek), ex: exSum([[G, eEx(rateOf(f(k)))]]) },
      form: `Ae^{${kx}}`,
      hints: [
        r`$g(x)$ es una exponencial $e^{${kx}}$ y $${k}$ no es raíz de la ecuación característica: prueba $y_{p} = Ae^{${kx}}$.`,
        r`Al sustituir, $e^{${kx}}$ aparece en todos los términos: factorízalo y despeja $A$.`,
      ],
      steps: [
        step(r`Deriva la forma propuesta $y_{p} = Ae^{${kx}}$: cada derivada multiplica por $${k}$.`, r`y_{p}' = ${fmt.coef(k, 'A')}${ek}, \qquad y_{p}'' = ${fmt.coef(k * k, 'A')}${ek}`),
        step(
          r`Sustituye en la ecuación y saca factor común $Ae^{${kx}}$.`,
          r`A\left(${sub}\right)${ek} = ${fmt.coef(Pk, 'A')}${ek} = ${fmt.coef(G, ek)}`,
          { prompt: r`¿Cuánto vale $a k^{2} + b k + c$ con $a = ${a}$, $b = ${b}$, $c = ${c}$ y $k = ${k}$?`, answer: ans.num(Pk) },
        ),
        step(r`Compara los coeficientes de $${ek}$ y despeja $A$.`, r`${fmt.coef(Pk, 'A')} = ${G} \;\Rightarrow\; A = ${fmt.frac(G, Pk)}`),
      ],
    };
  }

  if (type === 'T') {
    const D = c - a * w * w;
    const A = rng.int(-3, 3);
    let B = rng.int(-3, 3);
    if (A === 0 && B === 0) B = 1;
    const p = D * A + b * w * B;
    const q = D * B - b * w * A;
    const arg = trigArg(f(w));
    const wx = w === 1 ? 'x' : `${w}x`;
    const gT: Terms = T([[p, r`\cos ${arg}`], [q, r`\sen ${arg}`]]);
    const gE: Terms = T([[p, `cos(${wx})`], [q, `sin(${wx})`]]);
    return {
      yp: { ex: T([[A, `cos(${wx})`], [B, `sin(${wx})`]]), ltx: T([[A, r`\cos ${arg}`], [B, r`\sen ${arg}`]]), y0: f(A), v0: f(w * B) },
      g: { ltx: sumTex(gT), ex: exSum(gE) },
      form: r`A\cos ${arg} + B\sen ${arg}`,
      hints: [
        r`$g(x)$ lleva seno y coseno de $${arg}$: aunque solo aparezca uno, propón siempre $y_{p} = A\cos ${arg} + B\sen ${arg}$ (al derivar, uno produce al otro).`,
        r`Agrupa lo que multiplica a $\cos ${arg}$ y lo que multiplica a $\sen ${arg}$, e iguala con $g(x)$.`,
      ],
      steps: [
        step(
          r`Deriva la forma propuesta $y_{p} = A\cos ${arg} + B\sen ${arg}$: el seno y el coseno se intercambian.`,
          r`y_{p}' = ${fmt.terms([[w, `B\\cos ${arg}`], [-w, `A\\sen ${arg}`]])}, \qquad y_{p}'' = ${fmt.terms([[-w * w, `A\\cos ${arg}`], [-w * w, `B\\sen ${arg}`]])}`,
        ),
        step(
          r`Sustituye, agrupa los términos en $\cos ${arg}$ y en $\sen ${arg}$ e iguala con $g(x)$. Los coeficientes forman un sistema de dos ecuaciones.`,
          cases([`${fmt.terms([[D, 'A'], [b * w, 'B']])} = ${p}`, `${fmt.terms([[-b * w, 'A'], [D, 'B']])} = ${q}`]),
          { prompt: r`¿Cuánto vale $c - a\omega^{2}$ con $a = ${a}$, $c = ${c}$ y $\omega = ${w}$?`, answer: ans.num(D) },
        ),
        step(r`Resuelve el sistema (por sustitución o eliminación).`, r`A = ${A}, \qquad B = ${B}`),
      ],
    };
  }

  // Resonancia: k es raíz de la ecuación característica.
  const A = rng.intNZ(-3, 3);
  if (type === 'R1') {
    const d1 = 2 * a * k + b;
    const G = A * d1;
    return {
      yp: { ex: [[f(A), `x*${eEx(rateOf(f(k)))}`]], ltx: [[f(A), `x${ek}`]], y0: f(0), v0: f(A) },
      g: { ltx: fmt.coef(G, ek), ex: exSum([[G, eEx(rateOf(f(k)))]]) },
      form: `Axe^{${kx}}`,
      hints: [
        r`$e^{${kx}}$ ya es solución de la ecuación homogénea (porque $${k}$ es raíz), así que $Ae^{${kx}}$ daría $0$. Multiplica por $x$: $y_{p} = Axe^{${kx}}$.`,
        r`Al sustituir, el término con $x$ se cancela porque $k$ es raíz; solo queda un múltiplo de $Ae^{${kx}}$.`,
      ],
      steps: [
        step(
          r`Como $${k}$ es raíz de la ecuación característica, $e^{${kx}}$ resuelve la ecuación homogénea y no sirve como $y_{p}$. Multiplica por $x$ y deriva.`,
          r`y_{p} = Axe^{${kx}}, \quad y_{p}' = A\left(${fmt.terms([[1, ''], [k, 'x']])}\right)${ek}, \quad y_{p}'' = A\left(${fmt.terms([[2 * k, ''], [k * k, 'x']])}\right)${ek}`,
        ),
        step(
          r`Sustituye: el coeficiente de $xe^{${kx}}$ es $a k^{2} + b k + c = 0$ (porque $k$ es raíz) y solo sobrevive $\left(2ak + b\right)Ae^{${kx}}$.`,
          r`${fmt.coef(d1, 'A')}${ek} = ${fmt.coef(G, ek)}`,
          { prompt: r`¿Cuánto vale $2ak + b$ con $a = ${a}$, $b = ${b}$ y $k = ${k}$?`, answer: ans.num(d1) },
        ),
        step(r`Despeja $A$.`, r`A = ${fmt.frac(G, d1)}`),
      ],
    };
  }
  const G = 2 * a * A;
  return {
    yp: { ex: [[f(A), `x^2*${eEx(rateOf(f(k)))}`]], ltx: [[f(A), `x^{2}${ek}`]], y0: f(0), v0: f(0) },
    g: { ltx: fmt.coef(G, ek), ex: exSum([[G, eEx(rateOf(f(k)))]]) },
    form: `Ax^{2}e^{${kx}}`,
    hints: [
      r`$${k}$ es una raíz repetida: tanto $e^{${kx}}$ como $xe^{${kx}}$ resuelven la ecuación homogénea. Hay que multiplicar por $x^{2}$: $y_{p} = Ax^{2}e^{${kx}}$.`,
      r`Al sustituir, los términos con $x^{2}$ y con $x$ se cancelan y solo queda $2aAe^{${kx}}$.`,
    ],
    steps: [
      step(
        r`La raíz $${k}$ es doble: $e^{${kx}}$ y $xe^{${kx}}$ ya resuelven la ecuación homogénea. Multiplica por $x^{2}$ y deriva.`,
        r`y_{p} = Ax^{2}e^{${kx}}, \quad y_{p}' = A\left(${fmt.terms([[2, 'x'], [k, 'x^{2}']])}\right)${ek}, \quad y_{p}'' = A\left(${fmt.terms([[2, ''], [4 * k, 'x'], [k * k, 'x^{2}']])}\right)${ek}`,
      ),
      step(
        r`Sustituye: como $${k}$ es raíz doble, los términos con $x^{2}$ y con $x$ se cancelan y solo queda $2aAe^{${kx}}$.`,
        r`${fmt.coef(2 * a, 'A')}${ek} = ${fmt.coef(G, ek)}`,
        { prompt: r`¿Cuánto vale $2a$, si $a = ${a}$ es el coeficiente de $y''$?`, answer: ans.num(2 * a) },
      ),
      step(r`Despeja $A$.`, r`A = ${fmt.frac(G, 2 * a)}`),
    ],
  };
}

const renderPart = (p: Part): { ex: string; ltx: string } => ({ ex: exSum(p.ex), ltx: sumTex(p.ltx) });

/* -------------------------------------------------------------------------- */
/*  Variante 1: forma de la solución particular                                */
/* -------------------------------------------------------------------------- */

interface FormCase {
  h: { a: number; b: number; c: number };
  g: string;
  correct: string;
  wrong: string[];
  /** y_h en LaTeX. */
  yh: string;
  why: string;
  /** ¿k (o 0) es raíz? Solo para la pregunta del paso. */
  rootQ: { prompt: string; value: boolean };
}

function formaCase(rng: Rng, level: Level): FormCase {
  const lv: Level = level === 3 ? 2 : 1;
  const types = level === 1 ? ['P1', 'E', 'T', 'E1'] : ['P1', 'P2', 'P0', 'E', 'E1', 'E2', 'T', 'T1', 'EP'];
  const type = rng.pick(types);
  const pm = (): number => rng.intNZ(-5, 5);
  const poly1 = (): string => fmt.terms([[rng.intNZ(-4, 4), 'x'], [pm(), '']]);

  if (type === 'P0') {
    // y'' + b·y' = polinomio: c = 0 y 0 es raíz.
    const b = rng.intNZ(-4, 4);
    return {
      h: { a: 1, b, c: 0 },
      g: poly1(),
      correct: 'Ax^{2} + Bx',
      wrong: ['Ax + B', 'A', `Ae^{x}`],
      yh: r`C_{1} + C_{2}e^{${fmt.coef(-b, 'x')}}`,
      why: r`$g(x)$ es un polinomio de grado $1$, así que la forma tentativa sería $Ax + B$. Pero la ecuación no tiene término en $y$ ($c = 0$) y $0$ es raíz de la ecuación característica: la constante $B$ ya es solución de la homogénea. Hay que multiplicar por $x$.`,
      rootQ: { prompt: r`¿El número $0$ es raíz de la ecuación característica?`, value: true },
    };
  }
  if (type === 'P1' || type === 'P2') {
    const two = type === 'P2';
    let h = setupFor(rng, lv, 'P1').h;
    let g1 = 1;
    let g0 = 1;
    let g2 = 1;
    for (let i = 0; i < 100; i++) {
      h = setupFor(rng, lv, 'P1').h;
      g2 = pm();
      g1 = rng.intNZ(-4, 4);
      g0 = rng.intNZ(-4, 4);
      // La forma incompleta «Ax» (grado 1) o «Ax²» (grado 2) no debe funcionar nunca.
      const incomplete = two ? g1 * h.c === 2 * h.b * g2 && g0 * h.c === 2 * h.a * g2 : h.c * g0 === h.b * g1;
      if (!incomplete) break;
    }
    return {
      h,
      g: two ? fmt.terms([[g2, 'x^{2}'], [g1, 'x'], [g0, '']]) : fmt.terms([[g1, 'x'], [g0, '']]),
      correct: two ? 'Ax^{2} + Bx + C' : 'Ax + B',
      wrong: two ? ['Ax^{2}', 'Ax + B', `Ae^{x}`] : ['Ax', 'A', `Ae^{x}`],
      yh: generalForm(h as Homog).ltx,
      why: r`$g(x)$ es un polinomio de grado $${two ? 2 : 1}$ y $0$ no es raíz de la ecuación característica (porque $c \neq 0$), así que la forma es un polinomio **completo** del mismo grado, con todos los términos.`,
      rootQ: { prompt: r`¿El número $0$ es raíz de la ecuación característica?`, value: false },
    };
  }
  if (type === 'E') {
    const { h, k } = setupFor(rng, lv, 'E');
    const kx = fmt.coef(k, 'x');
    return {
      h,
      g: fmt.coef(rng.intNZ(-5, 5), r`e^{${kx}}`),
      correct: r`Ae^{${kx}}`,
      wrong: [r`Axe^{${kx}}`, r`Ae^{${fmt.coef(-k, 'x')}}`, r`A\cos ${trigArg(f(Math.abs(k)))} + B\sen ${trigArg(f(Math.abs(k)))}`],
      yh: generalForm(h as Homog).ltx,
      why: r`$g(x)$ es una exponencial $e^{${kx}}$ y $${k}$ **no** es raíz de la ecuación característica, así que la forma es un múltiplo de esa misma exponencial.`,
      rootQ: { prompt: r`¿El número $${k}$ es raíz de la ecuación característica?`, value: false },
    };
  }
  if (type === 'E1' || type === 'E2') {
    const { h, k } = setupFor(rng, lv, type === 'E1' ? 'R1' : 'R2');
    const kx = fmt.coef(k, 'x');
    const double = type === 'E2';
    return {
      h,
      g: fmt.coef(rng.intNZ(-5, 5), r`e^{${kx}}`),
      correct: double ? r`Ax^{2}e^{${kx}}` : r`Axe^{${kx}}`,
      wrong: double ? [r`Ae^{${kx}}`, r`Axe^{${kx}}`, r`Ax^{3}e^{${kx}}`] : [r`Ae^{${kx}}`, r`Ax^{2}e^{${kx}}`, r`Ae^{${fmt.coef(-k, 'x')}}`],
      yh: generalForm(h as Homog).ltx,
      why: double
        ? r`$g(x)$ es $e^{${kx}}$, pero $${k}$ es una raíz **doble**: $e^{${kx}}$ y $xe^{${kx}}$ ya resuelven la ecuación homogénea. Hay que multiplicar por $x^{2}$.`
        : r`$g(x)$ es $e^{${kx}}$, pero $${k}$ es raíz (simple) de la ecuación característica: $e^{${kx}}$ ya resuelve la homogénea y daría $0$. Hay que multiplicar por $x$.`,
      rootQ: { prompt: r`¿El número $${k}$ es raíz de la ecuación característica?`, value: true },
    };
  }
  if (type === 'EP') {
    const { h, k } = setupFor(rng, lv, 'E');
    const kx = fmt.coef(k, 'x');
    return {
      h,
      g: r`\left(${poly1()}\right)e^{${kx}}`,
      correct: r`\left(Ax + B\right)e^{${kx}}`,
      wrong: [r`Ae^{${kx}}`, r`Ax^{2}e^{${kx}}`, r`\left(Ax + B\right)e^{${fmt.coef(-k, 'x')}}`],
      yh: generalForm(h as Homog).ltx,
      why: r`$g(x)$ es un polinomio de grado $1$ por $e^{${kx}}$, y $${k}$ no es raíz: la forma es un polinomio completo de grado $1$ por la misma exponencial.`,
      rootQ: { prompt: r`¿El número $${k}$ es raíz de la ecuación característica?`, value: false },
    };
  }
  if (type === 'T1') {
    // y'' + ω²y = p·cos + q·sen: resonancia.
    const w = rng.int(1, 3);
    const arg = trigArg(f(w));
    return {
      h: { a: 1, b: 0, c: w * w },
      g: fmt.terms([[pm(), r`\cos ${arg}`], [pm(), r`\sen ${arg}`]]),
      correct: r`Ax\cos ${arg} + Bx\sen ${arg}`,
      wrong: [r`A\cos ${arg} + B\sen ${arg}`, r`A\cos ${arg}`, r`Ax\cos ${arg}`],
      yh: r`C_{1}\cos ${arg} + C_{2}\sen ${arg}`,
      why: r`Las raíces de la ecuación característica son $\pm ${fmt.coef(w, 'i')}$, así que $\cos ${arg}$ y $\sen ${arg}$ ya resuelven la homogénea. Hay que multiplicar toda la forma por $x$.`,
      rootQ: { prompt: r`¿Las raíces de la ecuación característica son $\pm ${fmt.coef(w, 'i')}$?`, value: true },
    };
  }
  // T: seno y coseno sin resonancia.
  let { h, w } = setupFor(rng, lv, 'T');
  let pc = pm();
  let qs = pm();
  for (let i = 0; i < 100; i++) {
    ({ h, w } = setupFor(rng, lv, 'T'));
    pc = pm();
    qs = pm();
    // «A cos» solo daría g si q·D = −b·ω·p.
    if (qs * (h.c - h.a * w * w) !== -h.b * w * pc) break;
  }
  const arg = trigArg(f(w));
  return {
    h,
    g: fmt.terms([[pc, r`\cos ${arg}`], [qs, r`\sen ${arg}`]]),
    correct: r`A\cos ${arg} + B\sen ${arg}`,
    wrong: [r`A\cos ${arg}`, r`Ax\cos ${arg} + Bx\sen ${arg}`, r`Ae^{${fmt.coef(w, 'x')}}`],
    yh: generalForm(h as Homog).ltx,
    why: r`$g(x)$ es una combinación de $\cos ${arg}$ y $\sen ${arg}$ y $\pm ${fmt.coef(w, 'i')}$ **no** son raíces de la ecuación característica: se propone la combinación completa de seno y coseno (con ambas constantes).`,
    rootQ: { prompt: r`¿Las raíces de la ecuación característica son $\pm ${fmt.coef(w, 'i')}$?`, value: false },
  };
}

function formaParticular(rng: Rng, level: Level): Problem {
  const fc = formaCase(rng, level);
  const options = [r`$y_{p} = ${fc.correct}$`, ...fc.wrong.map((w) => r`$y_{p} = ${w}$`)];
  return {
    variant: 'forma-particular',
    statement: r`Para resolver $${odeLhs(fc.h.a, fc.h.b, fc.h.c)} = ${fc.g}$ con coeficientes indeterminados, ¿qué forma debes proponer para una solución particular $y_{p}$?`,
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Primero resuelve la ecuación homogénea asociada: la forma de $y_{p}$ se propone según $g(x)$, pero se corrige si coincide con términos de $y_{h}$.`,
      r`Mira si el número (o la oscilación) de $g(x)$ aparece entre las raíces de $${charLhs(fc.h.a, fc.h.b, fc.h.c)} = 0$.`,
    ],
    solution: [
      step(r`Resuelve la ecuación homogénea asociada $${odeLhs(fc.h.a, fc.h.b, fc.h.c)} = 0$ para saber qué términos ya son solución.`, r`y_{h} = ${fc.yh}`),
      step(r`Compara el tipo de $g(x)$ con las raíces de la ecuación característica.`, undefined, { prompt: fc.rootQ.prompt, answer: ans.trueFalse(fc.rootQ.value) }),
      step(fc.why, r`y_{p} = ${fc.correct}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: coeficientes indeterminados                                    */
/* -------------------------------------------------------------------------- */

function pickType(rng: Rng, level: Level): UCType {
  if (level === 1) return rng.pick<UCType>(['P1', 'E']);
  if (level === 2) return rng.pick<UCType>(['P1', 'P2', 'E', 'T']);
  return rng.pick<UCType>(['P2', 'E', 'T', 'R1', 'R2']);
}

function coeficientes(rng: Rng, level: Level): Problem {
  const type = pickType(rng, level);
  const s = setupFor(rng, level, type);
  const uc = buildUC(rng, level, type, s);
  const yp = renderPart(uc.yp);
  const { a, b, c } = s.h;
  const res = residual(a, b, c, uc.g.ex);
  return {
    variant: 'coeficientes-indeterminados',
    statement: r`Halla una solución particular de $${odeLhs(a, b, c)} = ${uc.g.ltx}$ de la forma $y_{p} = ${uc.form}$.`,
    answer: ans.expr(yp.ex),
    oracle: { kind: 'ode', residual: res, order: 2, initial: [{ x: 0, order: 0, value: uc.yp.y0.toNumber() }, { x: 0, order: 1, value: uc.yp.v0.toNumber() }] },
    seconds: level === 1 ? 100 : level === 2 ? 140 : 180,
    hints: uc.hints,
    solution: [...uc.steps, step(r`Sustituye los valores en la forma propuesta.`, r`y_{p} = ${yp.ltx}`)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: solución general y = y_h + y_p                                 */
/* -------------------------------------------------------------------------- */

function solucionGeneral(rng: Rng, level: Level): Problem {
  const type = level === 1 ? rng.pick<UCType>(['P1', 'E']) : level === 2 ? rng.pick<UCType>(['P1', 'P2', 'E', 'T']) : rng.pick<UCType>(['P2', 'E', 'T', 'R1']);
  const s = setupFor(rng, level, type);
  const { h } = s;
  const uc = buildUC(rng, level, type, s);
  const gen = generalForm(h);
  const hom: Terms = [[f(1), gen.ltx]];
  const homEx: Terms = [[f(1), gen.ex]];
  const full = fmt.terms([...hom, ...uc.yp.ltx]);
  const fullEx = exSum([...homEx, ...uc.yp.ex]);
  const yp = renderPart(uc.yp);
  const res = residual(h.a, h.b, h.c, uc.g.ex);
  const rootsNote =
    h.kind === 'reales'
      ? r`dos raíces reales distintas`
      : h.kind === 'repetida'
        ? r`una raíz repetida`
        : r`raíces complejas`;
  return {
    variant: 'solucion-general',
    statement: r`Halla la solución general de $${odeLhs(h.a, h.b, h.c)} = ${uc.g.ltx}$.`,
    answer: ans.odeGeneral(fullEx, res, 2),
    oracle: { kind: 'ode', residual: res, order: 2 },
    seconds: level === 1 ? 180 : level === 2 ? 240 : 300,
    hints: [
      r`La solución general es $y = y_{h} + y_{p}$: resuelve primero la ecuación homogénea (ecuación característica) y después busca una solución particular.`,
      ...uc.hints.slice(0, 1),
    ],
    solution: [
      step(r`Resuelve la ecuación homogénea asociada. Su ecuación característica $${charLhs(h.a, h.b, h.c)} = 0$ tiene ${rootsNote}, así que:`, r`y_{h} = ${gen.ltx}`, {
        prompt: r`¿Cuánto vale el discriminante $b^{2} - 4ac$ de $${charLhs(h.a, h.b, h.c)} = 0$?`,
        answer: ans.num(h.b * h.b - 4 * h.a * h.c),
      }),
      step(r`Propón una solución particular según $g(x) = ${uc.g.ltx}$: $y_{p} = ${uc.form}$.`),
      ...uc.steps,
      step(r`Con los coeficientes encontrados, la solución particular es $y_{p} = ${yp.ltx}$. La solución general es $y = y_{h} + y_{p}$.`, r`y = ${full}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: variación de parámetros                                        */
/* -------------------------------------------------------------------------- */

/** y'' + β²y = sec(βx) o csc(βx): se piden W, u₁' y u₂'. */
function variacionTrig(rng: Rng, level: Level): Problem {
  const beta = rng.int(1, level === 3 ? 4 : 3);
  const sec = rng.bool();
  const arg = trigArg(f(beta));
  const bx = beta === 1 ? 'x' : `${beta}x`;
  const gName = sec ? r`\sec ${arg}` : r`\csc ${arg}`;
  // u1' = -y2·g/W, u2' = y1·g/W con y1 = cos βx, y2 = sen βx y W = β.
  const u1Ex = exSum([[f(-1, beta), sec ? `tan(${bx})` : '']]);
  const u2Ex = exSum([[f(1, beta), sec ? '' : `cot(${bx})`]]);
  const u1Tex = fmt.coef(Frac.of(-1, beta), sec ? r`\tan ${arg}` : '');
  const u2Tex = fmt.coef(Frac.of(1, beta), sec ? '' : r`\cot ${arg}`);
  const domain: Record<string, [number, number]> = { x: [0.05, 0.7 / beta] };
  const gEx = sec ? `1/cos(${bx})` : `1/sin(${bx})`;
  const oracleU1 = `-sin(${bx})*(${gEx})/${beta}`;
  const oracleU2 = `cos(${bx})*(${gEx})/${beta}`;
  const wTex = r`W = y_{1}y_{2}' - y_{1}'y_{2}`;
  const over = (t: string): string => (beta === 1 ? t : r`\frac{${t}}{${beta}}`);
  const parts: [string, ReturnType<typeof ans.num> | ReturnType<typeof ans.expr>][] = [
    [r`$W$`, ans.num(beta)],
    [r`$u_{1}'$`, ans.expr(u1Ex, { domain })],
    [r`$u_{2}'$`, ans.expr(u2Ex, { domain })],
  ];
  return {
    variant: 'variacion-parametros',
    statement: r`Quieres resolver $${odeLhs(1, 0, beta * beta)} = ${gName}$ con variación de parámetros, usando las soluciones de la homogénea $y_{1} = \cos ${arg}$ y $y_{2} = \sen ${arg}$. Calcula el wronskiano $W$ y las derivadas $u_{1}'$ y $u_{2}'$.`,
    answer: ans.multi(parts),
    oracle: [
      { kind: 'value', expr: String(beta), part: 0 },
      { kind: 'equiv', expr: oracleU1, part: 1 },
      { kind: 'equiv', expr: oracleU2, part: 2 },
    ],
    seconds: 150,
    hints: [
      r`El wronskiano es $W = y_{1}y_{2}' - y_{1}'y_{2}$; las derivadas de los coeficientes son $u_{1}' = -\dfrac{y_{2}\,g}{W}$ y $u_{2}' = \dfrac{y_{1}\,g}{W}$ (con la ecuación escrita con $y''$ sin coeficiente).`,
      r`Recuerda que $\sec ${arg} = \dfrac{1}{\cos ${arg}}$ y $\csc ${arg} = \dfrac{1}{\sen ${arg}}$: el producto con $y_{1}$ o $y_{2}$ se simplifica mucho.`,
    ],
    solution: [
      step(r`Calcula el wronskiano con $y_{1} = \cos ${arg}$, $y_{2} = \sen ${arg}$ y sus derivadas.`, r`${wTex} = \cos ${arg}\cdot ${fmt.coef(beta, `\\cos ${arg}`)} - \left(${fmt.coef(-beta, `\\sen ${arg}`)}\right)\sen ${arg} = ${fmt.coef(beta, `\\left(\\cos^{2} ${arg} + \\sen^{2} ${arg}\\right)`)} = ${beta}`, {
        prompt: r`¿Cuánto vale el wronskiano $W = y_{1}y_{2}' - y_{1}'y_{2}$?`,
        answer: ans.num(beta),
      }),
      step(r`La ecuación ya tiene $y''$ con coeficiente $1$, así que $g(x) = ${gName}$. Aplica $u_{1}' = -\frac{y_{2}\,g}{W}$ y simplifica.`, sec
        ? r`u_{1}' = -${over(r`\sen ${arg}\cdot \sec ${arg}`)} = ${u1Tex}`
        : r`u_{1}' = -${over(r`\sen ${arg}\cdot \csc ${arg}`)} = ${u1Tex}`, {
        prompt: r`Si $y_{p} = u_{1}y_{1} + u_{2}y_{2}$, escribe $u_{1}'$.`,
        answer: ans.expr(u1Ex, { domain }),
      }),
      step(r`Aplica $u_{2}' = \frac{y_{1}\,g}{W}$ y simplifica.`, sec
        ? r`u_{2}' = ${over(r`\cos ${arg}\cdot \sec ${arg}`)} = ${u2Tex}`
        : r`u_{2}' = ${over(r`\cos ${arg}\cdot \csc ${arg}`)} = ${u2Tex}`, {
        prompt: r`Si $y_{p} = u_{1}y_{1} + u_{2}y_{2}$, escribe $u_{2}'$.`,
        answer: ans.expr(u2Ex, { domain }),
      }),
      step(r`Resumen: el siguiente paso sería integrar para obtener $u_{1}$ y $u_{2}$ y formar $y_{p} = u_{1}y_{1} + u_{2}y_{2}$.`, r`W = ${beta}, \quad u_{1}' = ${u1Tex}, \quad u_{2}' = ${u2Tex}`),
    ],
  };
}

/** y'' − 2k·y' + k²·y = xⁿ·e^{kx}: se pide y_p completo con variación de parámetros. */
function variacionRepetida(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 0 : level === 2 ? 1 : 2;
  const k = rng.intNZ(-3, 3);
  const kx = fmt.coef(k, 'x');
  const ek = r`e^{${kx}}`;
  const ekEx = eEx(rateOf(f(k)));
  const den = (n + 1) * (n + 2);
  const xp = (p: number): string => (p === 0 ? '1' : p === 1 ? 'x' : `x^{${p}}`);
  const xn = n === 0 ? '' : xp(n);
  const gTex = `${xn}${ek}`;
  const gEx = n === 0 ? ekEx : `x^${n}*${ekEx}`;
  const ypEx = exSum([[Frac.of(1, den), `x^${n + 2}*${ekEx}`]]);
  const ypTex = r`\frac{x^{${n + 2}}${ek}}{${den}}`;
  return {
    variant: 'variacion-parametros',
    statement: r`Usa variación de parámetros para hallar una solución particular de $${odeLhs(1, -2 * k, k * k)} = ${gTex}$, tomando las constantes de integración iguales a $0$.`,
    answer: ans.expr(ypEx),
    oracle: {
      kind: 'ode',
      residual: residual(1, -2 * k, k * k, gEx),
      order: 2,
      initial: [{ x: 0, order: 0, value: 0 }, { x: 0, order: 1, value: 0 }],
    },
    seconds: 200,
    hints: [
      r`La ecuación característica tiene la raíz doble $r = ${k}$: $y_{1} = ${ek}$ y $y_{2} = x${ek}$. Después usa $u_{1}' = -\frac{y_{2}\,g}{W}$ y $u_{2}' = \frac{y_{1}\,g}{W}$.`,
      r`Los factores exponenciales se cancelan al dividir entre $W$; lo que queda son potencias de $x$ fáciles de integrar.`,
    ],
    solution: [
      step(r`Resuelve la homogénea: la raíz doble $r = ${k}$ da dos soluciones independientes.`, r`y_{1} = ${ek}, \qquad y_{2} = x${ek}`),
      step(r`Calcula el wronskiano $W = y_{1}y_{2}' - y_{1}'y_{2}$.`, r`W = ${ek}\left(${fmt.terms([[1, ''], [k, 'x']])}\right)${ek} - \left(${fmt.coef(k, ek)}\right)\cdot x${ek} = e^{${fmt.coef(2 * k, 'x')}}`, {
        prompt: r`Escribe el wronskiano $W = y_{1}y_{2}' - y_{1}'y_{2}$.`,
        answer: ans.expr(`e^(${ex.coef(f(2 * k), 'x')})`),
      }),
      step(
        r`Con $g(x) = ${gTex}$ calcula $u_{1}'$ y $u_{2}'$; las exponenciales se cancelan.`,
        r`u_{1}' = -\frac{x${ek}\cdot ${gTex}}{e^{${fmt.coef(2 * k, 'x')}}} = -${xp(n + 1)}, \qquad u_{2}' = \frac{${ek}\cdot ${gTex}}{e^{${fmt.coef(2 * k, 'x')}}} = ${xp(n)}`,
        { prompt: r`Si $y_{p} = u_{1}y_{1} + u_{2}y_{2}$, escribe $u_{2}'$.`, answer: ans.expr(n === 0 ? '1' : `x^${n}`) },
      ),
      step(r`Integra (con constante $0$).`, r`u_{1} = -\frac{x^{${n + 2}}}{${n + 2}}, \qquad u_{2} = ${n === 0 ? 'x' : r`\frac{x^{${n + 1}}}{${n + 1}}`}`),
      step(r`Forma $y_{p} = u_{1}y_{1} + u_{2}y_{2}$ y junta los términos con el mismo factor $x^{${n + 2}}${ek}$.`, r`y_{p} = x^{${n + 2}}${ek}\left(-\frac{1}{${n + 2}} + ${fmt.frac(1, n + 1)}\right) = ${ypTex}`),
    ],
  };
}

function variacionParametros(rng: Rng, level: Level): Problem {
  return level === 1 || rng.bool() ? variacionRepetida(rng, level) : variacionTrig(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'edo-segundo-orden/no-homogeneas',

  lesson: {
    intro: r`Una ecuación **no homogénea** $ay'' + by' + cy = g(x)$ tiene un lado derecho que «empuja» al sistema. Su solución general es $y = y_{h} + y_{p}$: la solución general $y_{h}$ de la ecuación homogénea (con $g = 0$) más **cualquier** solución particular $y_{p}$. Para hallar $y_{p}$ hay dos métodos: **coeficientes indeterminados** (se propone la forma y se calculan los coeficientes) y **variación de parámetros** (funciona con cualquier $g$ continua).`,

    visual: {
      text: r`La primera figura es la tabla de coeficientes indeterminados: a cada tipo de $g(x)$ le corresponde una forma de $y_{p}$, con un color por tipo. La regla de oro está en \rojo{rojo}: si algún término de la forma ya es solución de la homogénea, se multiplica por $x$ (o $x^{2}$ si es raíz doble).

En la gráfica, la curva \verde{verde} es una solución particular, $y_{p} = 2$. La curva \azul{azul} es $y_{h}$: una combinación de exponenciales que se apaga. La curva \naranja{naranja} es la suma $y = y_{h} + y_{p}$: empieza lejos, pero se acerca a $y_{p}$ cuando $y_{h}$ desaparece.`,
      figures: [
        {
          figure: table({
            headers: [r`Si $g(x)$ es…`, r`Prueba $y_{p}$ =`],
            rows: [
              [r`\azul{polinomio de grado $n$}`, r`\azul{polinomio completo de grado $n$: $A_{n}x^{n} + \dots + A_{1}x + A_{0}$}`],
              [r`\verde{$e^{kx}$}`, r`\verde{$Ae^{kx}$}`],
              [r`\naranja{$\cos \omega x$, $\sen \omega x$ o una combinación}`, r`\naranja{$A\cos \omega x + B\sen \omega x$}`],
              [r`\morado{producto (por ejemplo, polinomio $\cdot\, e^{kx}$)}`, r`\morado{producto de las formas: $\left(Ax + B\right)e^{kx}$}`],
              [r`\rojo{si la forma ya es solución de la homogénea}`, r`\rojo{multiplica por $x^{s}$}, con $s$ la menor potencia que evita el choque`],
            ],
            alt: `Tabla con cinco filas: para un polinomio de grado n se propone un polinomio completo del mismo grado; para una exponencial, un múltiplo de ella; para seno o coseno, una combinación de ambos; para un producto, el producto de las formas; y si la forma coincide con una solución de la homogénea se multiplica por x elevada a la menor potencia necesaria.`,
          }),
          caption: r`Cada color es un tipo de $g(x)$; el \rojo{rojo} es la corrección por coincidencia con $y_{h}$.`,
        },
        {
          figure: graph({
            x: [0, 5],
            y: [-0.5, 5.5],
            fns: [
              { expr: '3e^(-x) - 2e^(-2x)', color: 'azul', label: r`y_{h}` },
              { expr: '3e^(-x) - 2e^(-2x) + 2', color: 'naranja', label: r`y = y_{h} + y_{p}` },
            ],
            hlines: [{ at: 2, color: 'verde', label: r`y_{p} = 2` }],
            alt: `Una curva azul que decae hacia cero, una recta horizontal verde en dos y una curva naranja, suma de las dos, que empieza cerca de tres y se acerca a la recta verde.`,
          }),
          caption: r`Para $y'' + 3y' + 2y = 4$: $y_{p} = 2$ (\verde{verde}), $y_{h} = 3e^{-x} - 2e^{-2x}$ (\azul{azul}) y la suma \naranja{naranja}.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación no homogénea es como una pelota que rebota por sí sola pero además alguien la empuja desde afuera. ' +
        'La solución general se arma en dos partes. Primero, lo que haría el sistema sin ningún empujón: es la solución de la ecuación homogénea. Segundo, una respuesta particular al empujón. ' +
        'Para encontrar esa respuesta particular puedes adivinar con método. Si el empuje es un polinomio, propones un polinomio completo del mismo grado. Si es una exponencial, propones esa misma exponencial. Si es un seno o un coseno, propones una combinación de ambos, siempre los dos. ' +
        'Pero hay una trampa: si lo que propones ya es solución de la ecuación homogénea, no sirve, porque al sustituirlo todo se vuelve cero. Entonces lo multiplicas por equis. ' +
        'Cuando adivinar no es práctico, existe un método general: la variación de parámetros, que usa las soluciones homogéneas y un par de integrales.',
      mnemonic: 'Solución general = homogénea + particular. Si tu propuesta choca con la homogénea, multiplícala por equis.',
      selfTalk: 'Explica en voz alta por qué, si propones algo que ya es solución de la ecuación homogénea, no puedes obtener el lado derecho, y qué haces para arreglarlo.',
    },

    reading: {
      text: r`**Definición.** Una ecuación lineal **no homogénea** con coeficientes constantes es $ay'' + by' + cy = g(x)$ con $a \neq 0$ y $g$ continua. Si $y_{p}$ es cualquier solución (particular) y $y_{h}$ es la solución general de $ay'' + by' + cy = 0$, entonces la solución general es
$$y = y_{h} + y_{p}.$$

**Coeficientes indeterminados** (para $g$ polinomio, exponencial, seno/coseno o productos de ellos).

1. Resuelve la ecuación homogénea para conocer $y_{h}$.
2. Propón $y_{p}$ con la forma de $g$, con coeficientes $A, B, \dots$ por determinar (tabla de la figura).
3. Si algún término de $y_{p}$ aparece en $y_{h}$, multiplica $y_{p}$ por $x^{s}$, con $s$ la menor potencia que lo evita.
4. Sustituye en la ecuación, iguala coeficientes y resuelve el sistema.
5. Escribe $y = y_{h} + y_{p}$.

**Variación de parámetros** (para cualquier $g$ continua). Con la ecuación escrita como $y'' + py' + qy = g(x)$ (el coeficiente de $y''$ debe ser $1$) y $y_{1}$, $y_{2}$ soluciones independientes de la homogénea:
$$W = y_{1}y_{2}' - y_{1}'y_{2}, \qquad u_{1}' = -\frac{y_{2}\,g}{W}, \qquad u_{2}' = \frac{y_{1}\,g}{W},$$
y $y_{p} = u_{1}y_{1} + u_{2}y_{2}$, donde $u_{1}$ y $u_{2}$ se obtienen integrando.

**Notas.**

- Aunque $g$ solo tenga $\cos \omega x$, la forma debe incluir también $\sen \omega x$.
- La solución particular no es única (puedes sumarle cualquier solución de la homogénea), pero la solución general sí.
- La constante de integración de $u_{1}$ y $u_{2}$ puede tomarse igual a $0$: las demás se absorben en $y_{h}$.`,
      terms: [
        { term: 'Solución particular', def: r`Cualquier solución de la ecuación no homogénea, sin constantes arbitrarias.` },
        { term: 'Coeficientes indeterminados', def: r`Método que propone una forma para $y_{p}$ con coeficientes desconocidos y los calcula al sustituir en la ecuación.` },
        { term: 'Wronskiano', def: r`$W = y_{1}y_{2}' - y_{1}'y_{2}$; nunca vale $0$ si $y_{1}$ y $y_{2}$ son independientes.` },
      ],
    },

    kinesthetic: {
      activity: r`Para $y'' + 3y' + 2y = 4$, una solución particular es $y_{p} = 2$ (compruébalo: $y_{p}' = y_{p}'' = 0$ y $2 \cdot 2 = 4$). Mueve los deslizadores $m$ y $n$, que son las constantes de $y_{h} = me^{-x} + ne^{-2x}$, y mira la curva $y = 2 + me^{-x} + ne^{-2x}$. **Predice** qué pasará con $y$ cuando $x$ sea grande antes de mover nada. Prueba con valores muy distintos de $m$ y $n$: ¿a dónde van todas las curvas? ¿Qué le pasa a $y(0)$? ¿Qué papel juega $y_{p}$ y cuál $y_{h}$?`,
      explore: {
        params: [
          { name: 'm', label: r`m`, min: -5, max: 5, step: 0.5, value: 3 },
          { name: 'n', label: r`n`, min: -5, max: 5, step: 0.5, value: -2 },
        ],
        graph: graph({
          x: [0, 5],
          y: [-8, 12],
          fns: [{ expr: '2 + m*e^(-x) + n*e^(-2x)', color: 'naranja' }],
          hlines: [{ at: 2, color: 'verde', label: r`y_{p} = 2` }],
          alt: `Curva naranja que depende de los deslizadores m y n y que siempre se acerca a la recta horizontal verde en dos cuando x crece.`,
        }),
        readouts: [
          { label: r`Valor inicial $y(0) = 2 + m + n$`, expr: '2 + m + n', decimals: 1 },
          { label: r`Valor en $x = 4$`, expr: '2 + m*e^(-4) + n*e^(-8)', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es $y_{p} = 2$; la curva \naranja{naranja} es $y = y_{p} + y_{h}$ con $y_{h} = me^{-x} + ne^{-2x}$. Cambia $m$ y $n$ y observa hacia dónde tienden todas las curvas.`,
      },
    },

    formulas: [
      r`y = y_{h} + y_{p}`,
      r`W = y_{1}y_{2}' - y_{1}'y_{2}`,
      r`u_{1}' = -\frac{y_{2}\,g}{W}, \quad u_{2}' = \frac{y_{1}\,g}{W}`,
      r`y_{p} = u_{1}y_{1} + u_{2}y_{2}`,
    ],

    mistakes: [
      {
        wrong: r`$y'' + 3y' + 2y = 4 \;\Rightarrow\; y = 2$`,
        right: r`$y = C_{1}e^{-x} + C_{2}e^{-2x} + 2$`,
        why: r`Una solución particular no es la solución general: falta $y_{h}$. La solución general siempre es $y = y_{h} + y_{p}$ y debe llevar dos constantes arbitrarias.`,
      },
      {
        wrong: r`Para $y'' - 3y' + 2y = e^{x}$ se prueba $y_{p} = Ae^{x}$`,
        right: r`Se prueba $y_{p} = Axe^{x}$`,
        why: r`$1$ es raíz de $r^{2} - 3r + 2 = 0$, así que $e^{x}$ ya resuelve la homogénea: al sustituir $Ae^{x}$ todo da $0 = e^{x}$, que es imposible. Hay que multiplicar por $x$.`,
      },
      {
        wrong: r`Para $y'' + 3y' + 2y = \cos x$ se prueba $y_{p} = A\cos x$`,
        right: r`Se prueba $y_{p} = A\cos x + B\sen x$`,
        why: r`Al derivar, el coseno produce senos (y viceversa). Con una sola de las dos funciones no hay forma de igualar todos los términos; incluye siempre ambas.`,
      },
    ],

    realWorld: r`Cuando algo empuja a un sistema (una fuerza sobre un resorte, un voltaje en un circuito), la respuesta es la parte homogénea que se apaga más una respuesta particular que sigue al empuje: es la base para estudiar vibraciones forzadas y resonancia.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'coeficientes-indeterminados':
        return coeficientes(rng, level);
      case 'solucion-general':
        return solucionGeneral(rng, level);
      case 'variacion-parametros':
        return variacionParametros(rng, level);
      default:
        return formaParticular(rng, level);
    }
  },
});
