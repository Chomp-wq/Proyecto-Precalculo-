/**
 * Superficies paramétricas: parametrizar, hallar el vector normal y el plano tangente, y calcular el área.
 */
import { defineTopic, r, ans, step, fmt, graph, space, table, gcd, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { exact, vtex, sumT, sumE } from './_calculo-vectorial-b';

const VARIANTS = ['parametrizar', 'vector-normal', 'plano-tangente', 'area'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: reconocer la parametrización                                   */
/* -------------------------------------------------------------------------- */

function parametrizar(rng: Rng, level: Level): Problem {
  const a = rng.int(2, 7);
  const h = rng.int(2, 9);
  const kind = level === 1 ? rng.pick(['cilindro', 'paraboloide'] as const)
    : level === 2 ? rng.pick(['cono', 'esfera', 'cilindro'] as const)
    : rng.pick(['cilindro-x', 'esfera', 'elipse'] as const);
  const b = rng.int(2, 7) === a ? a + 1 : rng.int(8, 9);
  const P = (x: string, y: string, z: string): string => r`$\mathbf{r}(u,v) = ${vtex(x, y, z)}$`;
  let surface: string;
  let right: string;
  let wrong: string[];
  let why: string;
  let how: string;
  switch (kind) {
    case 'cilindro':
      surface = r`el cilindro $x^{2} + y^{2} = ${a * a}$, con $0 \le z \le ${h}$ ($0 \le u \le 2\pi$, $0 \le v \le ${h}$)`;
      right = P(r`${a}\cos u`, r`${a}\sen u`, 'v');
      wrong = [P(r`${a * a}\cos u`, r`${a * a}\sen u`, 'v'), P(r`v\cos u`, r`v\sen u`, `${a}`), P(r`${a}\cos u`, r`${a}\cos u`, 'v')];
      how = r`En un cilindro el radio es fijo ($${a}$, la raíz de $${a * a}$): los parámetros son el ángulo $u$ y la altura $v$.`;
      why = r`x^{2} + y^{2} = ${a * a}\cos^{2}u + ${a * a}\sen^{2}u = ${a * a}`;
      break;
    case 'paraboloide':
      surface = r`la parte del paraboloide $z = x^{2} + y^{2}$ con $z \le ${a * a}$ ($0 \le u \le ${a}$, $0 \le v \le 2\pi$)`;
      right = P(r`u\cos v`, r`u\sen v`, r`u^{2}`);
      wrong = [P(r`u\cos v`, r`u\sen v`, 'u'), P(r`u^{2}\cos v`, r`u^{2}\sen v`, 'u'), P(r`\cos v`, r`\sen v`, r`u^{2}`)];
      how = r`Usa polares: el radio es el parámetro $u$ y el ángulo es $v$. Como $z = x^{2}+y^{2} = u^{2}$, la altura queda determinada.`;
      why = r`x^{2} + y^{2} = u^{2}\cos^{2}v + u^{2}\sen^{2}v = u^{2} = z`;
      break;
    case 'cono':
      surface = r`la parte del cono $z = ${a}\sqrt{x^{2} + y^{2}}$ con $0 \le u \le ${h}$, $0 \le v \le 2\pi$, donde $u$ es la distancia al eje $z$`;
      right = P(r`u\cos v`, r`u\sen v`, `${a}u`);
      wrong = [P(r`u\cos v`, r`u\sen v`, r`u^{2}`), P(r`${a}u\cos v`, r`${a}u\sen v`, 'u'), P(r`u\cos v`, r`u\sen v`, `${a}`)];
      how = r`En un cono la altura es proporcional a la distancia al eje: $\sqrt{x^{2}+y^{2}} = u$, así que $z = ${a}u$.`;
      why = r`${a}\sqrt{x^{2} + y^{2}} = ${a}\sqrt{u^{2}} = ${a}u = z \quad (u \ge 0)`;
      break;
    case 'esfera':
      surface = r`la esfera $x^{2} + y^{2} + z^{2} = ${a * a}$, con $u = \varphi \in [0, \pi]$ (ángulo medido desde el eje $z$) y $v = \theta \in [0, 2\pi]$`;
      right = P(r`${a}\sen u\cos v`, r`${a}\sen u\sen v`, r`${a}\cos u`);
      wrong = [P(r`${a}\cos u\cos v`, r`${a}\cos u\sen v`, r`${a}\cos u`), P(r`${a}\sen u\cos v`, r`${a}\sen u\sen v`, r`${a}\sen u`), P(r`${a * a}\sen u\cos v`, r`${a * a}\sen u\sen v`, r`${a * a}\cos u`)];
      how = r`Son coordenadas esféricas con radio fijo $\rho = ${a}$: la distancia al eje es $\rho\sen\varphi$ y la altura es $\rho\cos\varphi$.`;
      why = r`x^{2}+y^{2}+z^{2} = ${a * a}\sen^{2}u + ${a * a}\cos^{2}u = ${a * a}`;
      break;
    case 'cilindro-x':
      surface = r`el cilindro $y^{2} + z^{2} = ${a * a}$, con $0 \le x \le ${h}$ ($0 \le u \le 2\pi$, $0 \le v \le ${h}$)`;
      right = P('v', r`${a}\cos u`, r`${a}\sen u`);
      wrong = [P(r`${a}\cos u`, r`${a}\sen u`, 'v'), P('v', r`${a * a}\cos u`, r`${a * a}\sen u`), P(r`${a}\cos u`, 'v', r`${a}\sen u`)];
      how = r`El eje del cilindro es el eje $x$ (es la variable que falta en la ecuación): el círculo va en $y$ y $z$.`;
      why = r`y^{2} + z^{2} = ${a * a}\cos^{2}u + ${a * a}\sen^{2}u = ${a * a}`;
      break;
    default:
      surface = r`el cilindro elíptico $\frac{x^{2}}{${a * a}} + \frac{y^{2}}{${b * b}} = 1$, con $0 \le z \le ${h}$ ($0 \le u \le 2\pi$, $0 \le v \le ${h}$)`;
      right = P(r`${a}\cos u`, r`${b}\sen u`, 'v');
      wrong = [P(r`${b}\cos u`, r`${a}\sen u`, 'v'), P(r`${a * a}\cos u`, r`${b * b}\sen u`, 'v'), P(r`${a}\cos u`, r`${a}\sen u`, 'v')];
      how = r`Para una elipse, cada coordenada se escala con su propio semieje: $a = ${a}$ en $x$ y $b = ${b}$ en $y$.`;
      why = r`\frac{(${a}\cos u)^{2}}{${a * a}} + \frac{(${b}\sen u)^{2}}{${b * b}} = \cos^{2}u + \sen^{2}u = 1`;
  }
  return {
    variant: 'parametrizar',
    statement: r`¿Cuál de estas parametrizaciones describe ${surface}?`,
    answer: ans.choiceFrom(right, wrong),
    seconds: 60,
    hints: [r`Sustituye las componentes $x, y, z$ de cada opción en la ecuación de la superficie: solo una la cumple para todos los valores de $u$ y $v$ y cubre la parte pedida.`],
    solution: [
      step(how, right.slice(1, -1)),
      step(r`Comprueba que las componentes cumplen la ecuación de la superficie.`, why),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: vector normal r_u × r_v                                        */
/* -------------------------------------------------------------------------- */

interface NormalCase {
  rTex: string;
  ru: [string, string, string];
  rv: [string, string, string];
  nTex: [string, string, string];
  u0: string;
  v0: string;
  n: number[];
}

/** cos y sen de un múltiplo de π/2. */
const QUAD = [
  { t: '0', c: 1, s: 0 },
  { t: r`\frac{\pi}{2}`, c: 0, s: 1 },
  { t: r`\pi`, c: -1, s: 0 },
  { t: r`\frac{3\pi}{2}`, c: 0, s: -1 },
];

function normalCase(rng: Rng, level: Level): NormalCase {
  if (level === 1) {
    const a = rng.intNZ(-3, 3);
    const b = rng.intNZ(-3, 3);
    const u = rng.intNZ(-3, 3);
    const v = rng.intNZ(-3, 3);
    const z = sumT([[a, 'u^{2}'], [b, 'v^{2}']]);
    return {
      rTex: vtex('u', 'v', z),
      ru: ['1', '0', fmt.coef(2 * a, 'u')],
      rv: ['0', '1', fmt.coef(2 * b, 'v')],
      nTex: [fmt.coef(-2 * a, 'u'), fmt.coef(-2 * b, 'v'), '1'],
      u0: String(u), v0: String(v),
      n: [-2 * a * u, -2 * b * v, 1],
    };
  }
  const q = rng.int(0, 3);
  const { t, c, s } = QUAD[q];
  if (level === 2) {
    const kind = rng.pick(['cilindro', 'silla', 'cono'] as const);
    if (kind === 'cilindro') {
      const a = rng.int(2, 6);
      const v = rng.intNZ(-4, 5);
      return {
        rTex: vtex(r`${a}\cos u`, r`${a}\sen u`, 'v'),
        ru: [r`-${a}\sen u`, r`${a}\cos u`, '0'],
        rv: ['0', '0', '1'],
        nTex: [r`${a}\cos u`, r`${a}\sen u`, '0'],
        u0: t, v0: String(v),
        n: [a * c, a * s, 0],
      };
    }
    if (kind === 'silla') {
      const u = rng.intNZ(-4, 4);
      const v = rng.intNZ(-4, 4, [u, -u]);
      return {
        rTex: vtex('u + v', 'u - v', 'uv'),
        ru: ['1', '1', 'v'],
        rv: ['1', '-1', 'u'],
        nTex: ['u + v', 'v - u', '-2'],
        u0: String(u), v0: String(v),
        n: [u + v, v - u, -2],
      };
    }
    const k = rng.int(1, 4);
    const u = rng.int(1, 5);
    return {
      rTex: vtex(r`u\cos v`, r`u\sen v`, fmt.coef(k, 'u')),
      ru: [r`\cos v`, r`\sen v`, String(k)],
      rv: [r`-u\sen v`, r`u\cos v`, '0'],
      nTex: [r`-${fmt.coef(k, 'u')}\cos v`, r`-${fmt.coef(k, 'u')}\sen v`, 'u'],
      u0: String(u), v0: t,
      n: [-k * u * c, -k * u * s, u],
    };
  }
  if (rng.bool()) {
    const u = rng.intNZ(-3, 3);
    const v = rng.intNZ(-4, 4);
    const k = rng.int(2, 4);
    return {
      rTex: vtex(r`u^{2}`, fmt.coef(k, 'v'), 'uv'),
      ru: ['2u', '0', 'v'],
      rv: ['0', String(k), 'u'],
      nTex: [fmt.coef(-k, 'v'), r`-2u^{2}`, fmt.coef(2 * k, 'u')],
      u0: String(u), v0: String(v),
      n: [-k * v, -2 * u * u, 2 * k * u],
    };
  }
  const k = rng.int(1, 3);
  const u = rng.int(1, 4);
  return {
    rTex: vtex(r`u\cos v`, r`u\sen v`, fmt.coef(k, r`u^{2}`)),
    ru: [r`\cos v`, r`\sen v`, fmt.coef(2 * k, 'u')],
    rv: [r`-u\sen v`, r`u\cos v`, '0'],
    nTex: [r`-${2 * k}u^{2}\cos v`, r`-${2 * k}u^{2}\sen v`, 'u'],
    u0: String(u), v0: t,
    n: [-2 * k * u * u * c, -2 * k * u * u * s, u],
  };
}

function vectorNormal(rng: Rng, level: Level): Problem {
  const k = normalCase(rng, level);
  // Pregunta intermedia sobre una componente que no sea siempre cero.
  const big = k.n.reduce((best, x, i) => (Math.abs(x) > Math.abs(k.n[best]) ? i : best), 0);
  const ordinal = ['primera', 'segunda', 'tercera'][big];
  return {
    variant: 'vector-normal',
    statement: r`Para la superficie $\mathbf{r}(u,v) = ${k.rTex}$, calcula el vector normal $\mathbf{r}_u \times \mathbf{r}_v$ (en ese orden) en el punto donde $u = ${k.u0}$ y $v = ${k.v0}$.`,
    answer: ans.vector(k.n),
    seconds: level === 1 ? 90 : 150,
    hints: [
      r`Primero deriva $\mathbf{r}$ respecto a $u$ (con $v$ fija) y respecto a $v$ (con $u$ fija).`,
      r`El producto cruz es $\mathbf{a}\times\mathbf{b} = ${vtex('a_2b_3 - a_3b_2', 'a_3b_1 - a_1b_3', 'a_1b_2 - a_2b_1')}$.`,
    ],
    traps: k.n.some((x) => x !== 0) ? [{ answer: k.n.map((x) => String(-x)), message: r`Calculaste $\mathbf{r}_v \times \mathbf{r}_u$: al invertir el orden cambia el signo del producto cruz.` }] : [],
    solution: [
      step(r`Deriva respecto a cada parámetro: estos dos vectores son tangentes a la superficie.`, r`\mathbf{r}_u = ${vtex(...k.ru)}, \qquad \mathbf{r}_v = ${vtex(...k.rv)}`),
      step(r`El producto cruz de dos vectores tangentes es perpendicular a la superficie.`, r`\mathbf{r}_u \times \mathbf{r}_v = ${vtex(...k.nTex)}`, {
        prompt: r`¿Cuál es la ${ordinal} componente de $\mathbf{r}_u \times \mathbf{r}_v$ en el punto?`,
        answer: ans.num(k.n[big]),
      }),
      step(r`Evalúa en $u = ${k.u0}$ y $v = ${k.v0}$.`, r`\mathbf{r}_u \times \mathbf{r}_v = ${vtex(...k.n.map(String))}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: plano tangente                                                 */
/* -------------------------------------------------------------------------- */

function planoTangente(rng: Rng, level: Level): Problem {
  let rTex: string;
  let ru: string[];
  let rv: string[];
  let n: number[];
  let p: number[];
  let u0: number;
  let v0: number;
  let surfaceExpr: string;
  if (level === 1) {
    const a = rng.pick([1, 1, 2, -1]);
    const b = rng.pick([1, 2, 3, -1]);
    u0 = rng.intNZ(-3, 3);
    v0 = rng.intNZ(-3, 3);
    rTex = vtex('u', 'v', sumT([[a, 'u^{2}'], [b, 'v^{2}']]));
    ru = ['1', '0', String(2 * a * u0)];
    rv = ['0', '1', String(2 * b * v0)];
    p = [u0, v0, a * u0 * u0 + b * v0 * v0];
    n = [-2 * a * u0, -2 * b * v0, 1];
    surfaceExpr = `z - (${a})*x^2 - (${b})*y^2`;
  } else if (level === 2) {
    u0 = rng.intNZ(-4, 4);
    v0 = rng.intNZ(-4, 4, [u0, -u0]);
    rTex = vtex('u + v', 'u - v', 'uv');
    ru = ['1', '1', String(v0)];
    rv = ['1', '-1', String(u0)];
    p = [u0 + v0, u0 - v0, u0 * v0];
    n = [u0 + v0, v0 - u0, -2];
    surfaceExpr = '4z - x^2 + y^2';
  } else {
    u0 = rng.intNZ(-4, 4);
    v0 = rng.intNZ(-4, 4, [u0]);
    rTex = vtex(r`u^{2}`, r`v^{2}`, 'uv');
    ru = [String(2 * u0), '0', String(v0)];
    rv = ['0', String(2 * v0), String(u0)];
    p = [u0 * u0, v0 * v0, u0 * v0];
    n = [-2 * v0 * v0, -2 * u0 * u0, 4 * u0 * v0];
    surfaceExpr = 'z^2 - x*y';
  }
  const g = gcd(gcd(Math.abs(n[0]), Math.abs(n[1])), Math.abs(n[2]));
  const lead = n.find((x) => x !== 0)!;
  const m = n.map((x) => (x / g) * (lead < 0 ? -1 : 1));
  const d = m[0] * p[0] + m[1] * p[1] + m[2] * p[2];
  const lhsT = sumT([[m[0], 'x'], [m[1], 'y'], [m[2], 'z']]);
  const lhsE = sumE([[m[0], 'x'], [m[1], 'y'], [m[2], 'z']]);
  return {
    variant: 'plano-tangente',
    statement: r`Halla la ecuación del plano tangente a la superficie $\mathbf{r}(u,v) = ${rTex}$ en el punto correspondiente a $u = ${u0}$, $v = ${v0}$. Escríbela como una ecuación en $x$, $y$, $z$.`,
    answer: ans.eq(lhsE, String(d), 'implicit', ['x', 'y', 'z']),
    oracle: { kind: 'tangent', implicit: surfaceExpr, at: { x: p[0], y: p[1], z: p[2] } },
    seconds: 180,
    hints: [
      r`El plano tangente pasa por $\mathbf{r}(u_0, v_0)$ y su vector normal es $\mathbf{r}_u \times \mathbf{r}_v$ evaluado ahí.`,
      r`Con normal $\langle A, B, C\rangle$ y punto $(x_0,y_0,z_0)$: $A(x-x_0) + B(y-y_0) + C(z-z_0) = 0$.`,
    ],
    solution: [
      step(r`Evalúa $\mathbf{r}$ para hallar el punto de contacto.`, r`\mathbf{r}(${u0}, ${v0}) = (${p.join(', ')})`),
      step(r`Deriva respecto a $u$ y a $v$ y evalúa en el punto.`, r`\mathbf{r}_u = ${vtex(...ru)}, \qquad \mathbf{r}_v = ${vtex(...rv)}`),
      step(r`El producto cruz da un vector normal. Puedes dividirlo entre un factor común, porque solo importa su dirección.`, r`\mathbf{r}_u \times \mathbf{r}_v = ${vtex(...n.map(String))} \parallel ${vtex(...m.map(String))}`, {
        prompt: r`¿Cuál es la primera componente de $\mathbf{r}_u \times \mathbf{r}_v$?`,
        answer: ans.num(n[0]),
      }),
      step(r`Usa el normal y el punto en la ecuación del plano, y simplifica.`, r`${lhsT} = ${d}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: área                                                           */
/* -------------------------------------------------------------------------- */

interface AreaCase {
  statement: string;
  value: ReturnType<typeof exact>;
  norm: string;
  cross: string;
  integral: string;
  oracle: { f: string; vars: string[]; limits: [string | number, string | number][] };
  seconds: number;
  normAsk: { prompt: string; expr: string; vars: string[] };
}

function areaCase(rng: Rng, level: Level): AreaCase {
  if (level === 1) {
    if (rng.bool()) {
      const [p, q] = rng.pick([[2, 2], [4, 8], [2, 3], [1, 2], [1, 1], [1, 3], [3, 3], [2, 4]]);
      const sp = rng.sign();
      const A = rng.int(1, 5);
      const B = rng.int(1, 5);
      const s = 1 + p * p + q * q;
      const root = exact(1, { root: s });
      return {
        statement: r`Calcula el área de la superficie $\mathbf{r}(u,v) = ${vtex('u', 'v', sumT([[sp * p, 'u'], [q, 'v']]))}$ con $0 \le u \le ${A}$ y $0 \le v \le ${B}$.`,
        value: exact(A * B, { root: s }),
        cross: vtex(String(-sp * p), String(-q), '1'),
        norm: r`\sqrt{${p * p} + ${q * q} + 1} = ${root.tex}`,
        integral: r`\int_{0}^{${B}}\int_{0}^{${A}} ${root.tex}\,du\,dv = ${A * B}\cdot ${root.tex}`,
        oracle: { f: `sqrt(${s})`, vars: ['u', 'v'], limits: [[0, A], [0, B]] },
        seconds: 120,
        normAsk: { prompt: r`¿Cuánto vale $\lVert \mathbf{r}_u\times\mathbf{r}_v \rVert$?`, expr: root.expr, vars: [] },
      };
    }
    const a = rng.int(2, 6);
    const h = rng.int(2, 7);
    const [num, den] = rng.pick([[1, 2], [1, 1], [3, 2], [2, 1]]);
    const top = fmt.pi(num, den);
    const topE = den === 1 ? (num === 1 ? 'pi' : `${num}pi`) : num === 1 ? `pi/${den}` : `${num}pi/${den}`;
    return {
      statement: r`Calcula el área de la porción de cilindro $\mathbf{r}(u,v) = ${vtex(r`${a}\cos u`, r`${a}\sen u`, 'v')}$ con $0 \le u \le ${top}$ y $0 \le v \le ${h}$.`,
      value: exact(Frac.of(a * h * num, den), { pi: true }),
      cross: vtex(r`${a}\cos u`, r`${a}\sen u`, '0'),
      norm: r`\sqrt{${a * a}\cos^{2}u + ${a * a}\sen^{2}u} = ${a}`,
      integral: r`\int_{0}^{${h}}\int_{0}^{${top}} ${a}\,du\,dv = ${a}\cdot ${top}\cdot ${h}`,
      oracle: { f: `${a}`, vars: ['u', 'v'], limits: [[0, topE], [0, h]] },
      seconds: 120,
      normAsk: { prompt: r`¿Cuánto vale $\lVert \mathbf{r}_u\times\mathbf{r}_v \rVert$?`, expr: String(a), vars: [] },
    };
  }
  if (level === 2) {
    if (rng.bool()) {
      const k = rng.int(1, 4);
      const R = rng.int(2, 6);
      const s = 1 + k * k;
      const root = exact(1, { root: s });
      return {
        statement: r`Calcula el área del cono $\mathbf{r}(u,v) = ${vtex(r`u\cos v`, r`u\sen v`, fmt.coef(k, 'u'))}$ con $0 \le u \le ${R}$ y $0 \le v \le 2\pi$.`,
        value: exact(R * R, { pi: true, root: s }),
        cross: vtex(r`-${fmt.coef(k, 'u')}\cos v`, r`-${fmt.coef(k, 'u')}\sen v`, 'u'),
        norm: r`\sqrt{${fmt.coef(k * k, 'u^{2}')} + u^{2}} = ${root.tex}\,u`,
        integral: r`\int_{0}^{2\pi}\int_{0}^{${R}} ${root.tex}\,u\,du\,dv = 2\pi\cdot ${root.tex}\cdot \frac{${R}^{2}}{2}`,
        oracle: { f: `sqrt(${s})*u`, vars: ['u', 'v'], limits: [[0, R], [0, '2pi']] },
        seconds: 180,
        normAsk: { prompt: r`¿Cuánto vale $\lVert \mathbf{r}_u\times\mathbf{r}_v \rVert$ (en términos de $u \ge 0$)?`, expr: `sqrt(${s})*u`, vars: ['u'] },
      };
    }
    const a = rng.int(2, 7);
    const cap = rng.pick([
      { tex: r`\frac{\pi}{3}`, e: 'pi/3', one: Frac.of(1, 2), cos: r`\frac{1}{2}` },
      { tex: r`\frac{\pi}{2}`, e: 'pi/2', one: Frac.of(1), cos: '0' },
      { tex: r`\frac{2\pi}{3}`, e: '2pi/3', one: Frac.of(3, 2), cos: r`\left(-\frac{1}{2}\right)` },
    ]);
    return {
      statement: r`Calcula el área del casquete de esfera $\mathbf{r}(\varphi,\theta) = ${vtex(r`${a}\sen\varphi\cos\theta`, r`${a}\sen\varphi\sen\theta`, r`${a}\cos\varphi`)}$ con $0 \le \varphi \le ${cap.tex}$ y $0 \le \theta \le 2\pi$.`,
      value: exact(cap.one.mul(2 * a * a), { pi: true }),
      cross: r`\mathbf{r}_\varphi \times \mathbf{r}_\theta = ${a}\sen\varphi\;\mathbf{r}(\varphi,\theta)`,
      norm: r`${a * a}\sen\varphi \quad (0 \le \varphi \le \pi)`,
      integral: r`\int_{0}^{2\pi}\int_{0}^{${cap.tex}} ${a * a}\sen\varphi\,d\varphi\,d\theta = 2\pi\cdot ${a * a}\left(1 - ${cap.cos}\right)`,
      oracle: { f: `${a * a}*sin(u)`, vars: ['u', 'v'], limits: [[0, cap.e], [0, '2pi']] },
      seconds: 180,
      normAsk: { prompt: r`Para esta esfera, ¿cuánto vale $\lVert \mathbf{r}_\varphi\times\mathbf{r}_\theta \rVert$? (escribe phi por $\varphi$)`, expr: `${a * a}*sin(phi)`, vars: ['phi'] },
    };
  }
  if (rng.bool(0.6)) {
    const k = rng.pick([Frac.of(1, 2), Frac.of(1), Frac.of(3, 2), Frac.of(2)]);
    const s = rng.pick([3, 8, 15, 24]);
    const root = Math.round(Math.sqrt(1 + s));
    const R2 = Frac.of(s).div(k.mul(k).mul(4));
    const rootR = exact(Frac.of(1, R2.d), { root: R2.n * R2.d });
    const K = k.mul(2);
    const K2 = K.mul(K);
    const zTex = fmt.coef(k, r`u^{2}`);
    return {
      statement: r`Calcula el área del paraboloide $\mathbf{r}(u,v) = ${vtex(r`u\cos v`, r`u\sen v`, zTex)}$ con $0 \le u \le ${rootR.tex}$ y $0 \le v \le 2\pi$.`,
      value: exact(Frac.of(root ** 3 - 1, 6).div(k.mul(k)), { pi: true }),
      cross: vtex(r`-${fmt.coef(K, r`u^{2}`)}\cos v`, r`-${fmt.coef(K, r`u^{2}`)}\sen v`, 'u'),
      norm: r`u\sqrt{1 + ${fmt.coef(K2, 'u^{2}')}}`,
      integral: r`2\pi\int_{0}^{${rootR.tex}} u\sqrt{1 + ${fmt.coef(K2, 'u^{2}')}}\,du = 2\pi\left[\frac{\left(1 + ${fmt.coef(K2, 'u^{2}')}\right)^{3/2}}{${K2.mul(3).toLatex()}}\right]_{0}^{${rootR.tex}} = \frac{2\pi\left(${root ** 3} - 1\right)}{${K2.mul(3).toLatex()}}`,
      oracle: { f: `u*sqrt(1 + (${K2.toExpr()})*u^2)`, vars: ['u', 'v'], limits: [[0, rootR.expr], [0, '2pi']] },
      seconds: 240,
      normAsk: { prompt: r`¿Cuánto vale $\lVert \mathbf{r}_u\times\mathbf{r}_v \rVert$ (con $u \ge 0$)?`, expr: `u*sqrt(1 + (${K2.toExpr()})*u^2)`, vars: ['u'] },
    };
  }
  const s = rng.pick([3, 8, 15, 24, 35, 48]);
  const root = Math.round(Math.sqrt(1 + s));
  const R = exact(1, { root: s });
  return {
    statement: r`Calcula el área de la silla $\mathbf{r}(u,v) = ${vtex(r`u\cos v`, r`u\sen v`, r`u^{2}\sen v\cos v`)}$ (es la parte de $z = xy$) con $0 \le u \le ${R.tex}$ y $0 \le v \le 2\pi$.`,
    value: exact(Frac.of(2 * (root ** 3 - 1), 3), { pi: true }),
    cross: vtex(r`-u^{2}\sen v`, r`-u^{2}\cos v`, 'u'),
    norm: r`\sqrt{u^{4} + u^{2}} = u\sqrt{1 + u^{2}}`,
    integral: r`2\pi\int_{0}^{${R.tex}} u\sqrt{1+u^{2}}\,du = 2\pi\left[\frac{(1+u^{2})^{3/2}}{3}\right]_{0}^{${R.tex}} = \frac{2\pi\left(${root ** 3} - 1\right)}{3}`,
    oracle: { f: 'u*sqrt(1 + u^2)', vars: ['u', 'v'], limits: [[0, R.expr], [0, '2pi']] },
    seconds: 200,
    normAsk: { prompt: r`¿Cuánto vale $\lVert \mathbf{r}_u\times\mathbf{r}_v \rVert$ (con $u \ge 0$)?`, expr: 'u*sqrt(1 + u^2)', vars: ['u'] },
  };
}

function area(rng: Rng, level: Level): Problem {
  const c = areaCase(rng, level);
  return {
    variant: 'area',
    statement: `${c.statement} ${c.value.format}`,
    answer: c.value.answer,
    oracle: { kind: 'multi-integral', ...c.oracle },
    seconds: c.seconds,
    hints: [
      r`El área es $\iint_D \lVert \mathbf{r}_u \times \mathbf{r}_v \rVert\,du\,dv$, donde $D$ es el dominio de los parámetros.`,
      r`Calcula primero el producto cruz y su magnitud; simplifica con $\cos^{2} + \sen^{2} = 1$ cuando aparezca.`,
    ],
    solution: [
      step(r`Calcula el vector normal de la parametrización.`, c.cross.startsWith('\\mathbf') ? c.cross : r`\mathbf{r}_u \times \mathbf{r}_v = ${c.cross}`),
      step(r`Su magnitud es el factor que convierte área de parámetros en área de superficie.`, r`\lVert \mathbf{r}_u \times \mathbf{r}_v \rVert = ${c.norm}`, {
        prompt: c.normAsk.prompt,
        answer: c.normAsk.vars.length ? ans.expr(c.normAsk.expr, { vars: c.normAsk.vars, domain: { u: [0.2, 3], phi: [0.2, 3] } }) : c.normAsk.expr.includes('sqrt') ? ans.exact(c.normAsk.expr) : ans.frac(Frac.from(c.normAsk.expr)),
      }),
      step(r`Integra sobre el dominio de los parámetros.`, c.integral),
      step(r`Simplifica.`, r`A = ${c.value.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/superficies-parametricas',

  lesson: {
    intro: r`Una curva necesita un parámetro; una superficie necesita dos. Una **superficie paramétrica** $\mathbf{r}(u,v) = \langle x(u,v),\, y(u,v),\, z(u,v)\rangle$ envía cada punto de una región plana $D$ a un punto del espacio. Con sus derivadas $\mathbf{r}_u$ y $\mathbf{r}_v$ obtienes el vector normal, el plano tangente y el área, incluso de superficies que no son gráficas de una función, como esferas y cilindros.`,

    visual: {
      text: r`Mira el paraboloide: la curva \azul{azul} sale de dejar fija $v$ y mover $u$; la curva \rojo{roja}, de dejar fija $u$ y mover $v$. En el punto marcado, los vectores \azul{$\mathbf{r}_u$} y \rojo{$\mathbf{r}_v$} son tangentes a esas curvas, y su producto cruz \verde{$\mathbf{n} = \mathbf{r}_u \times \mathbf{r}_v$} sale perpendicular a la superficie. La tabla resume las parametrizaciones que más se usan.`,
      figures: [
        {
          figure: space({
            x: [-3, 3], y: [-3, 3], z: [0, 5],
            surfaces: [{ expr: '0.5*(x^2 + y^2)', color: 'gris' }],
            curves: [
              { x: 't', y: '0', z: '0.5*t^2', t: [0, 2.8], color: 'azul' },
              { x: 'cos(t)', y: 'sin(t)', z: '0.5', t: [0, 6.283], color: 'rojo' },
            ],
            vectors: [
              { from: [1, 0, 0.5], to: [2, 0, 1.5], color: 'azul', label: 'r_u' },
              { from: [1, 0, 0.5], to: [1, 1, 0.5], color: 'rojo', label: 'r_v' },
              { from: [1, 0, 0.5], to: [0, 0, 1.5], color: 'verde', label: 'n' },
            ],
            points: [{ at: [1, 0, 0.5], color: 'morado' }],
            alt: 'Paraboloide con una curva azul que sube desde el vértice, una curva roja circular, dos vectores tangentes en un punto y un vector normal verde perpendicular a la superficie.',
          }),
          caption: r`Los dos vectores tangentes generan el plano tangente; el normal verde es perpendicular a él.`,
        },
        {
          figure: table({
            headers: ['Superficie', 'Parametrización'],
            rows: [
              [r`Cilindro de radio $a$`, r`$\langle a\cos u,\; a\sen u,\; v\rangle$`],
              [r`Esfera de radio $a$`, r`$\langle a\sen\varphi\cos\theta,\; a\sen\varphi\sen\theta,\; a\cos\varphi\rangle$`],
              [r`Gráfica $z = f(x,y)$`, r`$\langle u,\; v,\; f(u,v)\rangle$`],
              [r`Cono $z = k\sqrt{x^2+y^2}$`, r`$\langle u\cos v,\; u\sen v,\; ku\rangle$`],
            ],
            alt: 'Tabla con las parametrizaciones del cilindro, la esfera, una gráfica de función y el cono.',
          }),
          caption: r`Elige los parámetros según la simetría: ángulo y altura, o ángulo y radio.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una hoja de papel cuadriculado y que puedes doblarla y estirarla en el espacio. Cada punto de la hoja tiene dos coordenadas, u y ve, y va a parar a un punto del espacio. Eso es una superficie paramétrica. ' +
        'Las líneas de la cuadrícula se convierten en curvas sobre la superficie. Si derivas respecto a u, obtienes una flecha tangente a una de esas curvas. Si derivas respecto a ve, obtienes otra. ' +
        'Con dos flechas tangentes, el producto cruz te regala una flecha perpendicular: el vector normal. Con ese normal y el punto escribes el plano tangente. ' +
        'Y su longitud tiene un significado precioso: dice cuánto se agranda cada cuadrito diminuto de la hoja al pegarlo en el espacio. Por eso, para el área, integras la longitud del normal sobre toda la región de los parámetros. ' +
        'Primero parametriza, después deriva, cruza y mide.',
      mnemonic: 'Deriva dos veces, cruza, y la longitud del cruce mide el área.',
      selfTalk: '¿Cómo explicarías en voz alta por qué la longitud del producto cruz aparece al calcular el área de una superficie?',
    },

    reading: {
      text: r`**Definición.** Una superficie paramétrica es la imagen de $\mathbf{r}(u,v) = \langle x(u,v), y(u,v), z(u,v)\rangle$ con $(u,v) \in D$. Es **suave** en los puntos donde $\mathbf{r}_u \times \mathbf{r}_v \ne \mathbf{0}$.

**Plano tangente.** En $\mathbf{r}(u_0,v_0)$ tiene normal $\mathbf{n} = \mathbf{r}_u \times \mathbf{r}_v$ evaluado en $(u_0,v_0)$: $\mathbf{n}\cdot(\langle x,y,z\rangle - \mathbf{r}(u_0,v_0)) = 0$.

**Área.** Si la parametrización es inyectiva (salvo en el borde de $D$):
$$A(S) = \iint_D \lVert \mathbf{r}_u \times \mathbf{r}_v \rVert \, du\, dv.$$

**Procedimiento.**

1. Elige los parámetros y escribe $\mathbf{r}(u,v)$ y el dominio $D$.
2. Deriva: $\mathbf{r}_u$ y $\mathbf{r}_v$.
3. Calcula $\mathbf{r}_u \times \mathbf{r}_v$.
4. Para el plano, evalúa en el punto; para el área, integra la magnitud sobre $D$.

**Notas.** El orden del producto cruz fija el sentido del normal. Para $z = f(x,y)$ resulta $\mathbf{r}_x \times \mathbf{r}_y = \langle -f_x, -f_y, 1\rangle$. En la esfera de radio $a$, $\lVert \mathbf{r}_\varphi \times \mathbf{r}_\theta \rVert = a^2\sen\varphi$.`,
      terms: [
        { term: 'Parametrización', def: r`Función $\mathbf{r}(u,v)$ cuyos valores recorren la superficie.` },
        { term: 'Superficie suave', def: r`Aquella en la que $\mathbf{r}_u \times \mathbf{r}_v \ne \mathbf{0}$, de modo que hay plano tangente.` },
      ],
    },

    kinesthetic: {
      activity: r`Corta el paraboloide $z = x^{2} + y^{2}$ con el plano $y = 0$: queda la parábola $z = x^{2}$, y el plano tangente se ve como la recta \naranja{naranja}. **Predice** la pendiente de la recta en $a = 1$ antes de mover el deslizador. Luego mueve $a$ y comprueba que la pendiente siempre es $2a$, la derivada de la componente $z$ respecto a $u$. ¿Dónde queda horizontal el plano tangente?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 2, step: 0.25, value: 1 }],
        graph: graph({
          x: [-3, 3], y: [-5, 9],
          fns: [{ expr: 'x^2', color: 'azul' }, { expr: '2*a*x - a^2', color: 'naranja' }],
          points: [{ x: 'a', y: 'a^2', color: 'rojo' }],
          alt: 'Parábola azul z igual a equis al cuadrado con una recta naranja tangente en un punto rojo que se desliza.',
        }),
        readouts: [
          { label: r`Pendiente del corte`, expr: '2*a', decimals: 2 },
          { label: r`Altura del punto`, expr: 'a^2', decimals: 3 },
        ],
        prompt: r`Encuentra el valor de $a$ en el que la recta tangente es horizontal y el valor en el que su pendiente es $-3$.`,
      },
    },

    formulas: [r`\mathbf{n} = \mathbf{r}_u \times \mathbf{r}_v`, r`A = \iint_D \lVert \mathbf{r}_u \times \mathbf{r}_v \rVert\,du\,dv`, r`\mathbf{n}\cdot(\mathbf{x} - \mathbf{r}(u_0,v_0)) = 0`],

    mistakes: [
      {
        wrong: r`$A = \iint_D du\,dv$`,
        right: r`$A = \iint_D \lVert \mathbf{r}_u \times \mathbf{r}_v \rVert\,du\,dv$`,
        why: r`El área de la región de parámetros no es el área de la superficie: hay que multiplicar por el factor de estiramiento.`,
      },
      {
        wrong: r`En la esfera, $dS = a^{2}\,d\varphi\,d\theta$`,
        right: r`$dS = a^{2}\sen\varphi\,d\varphi\,d\theta$`,
        why: r`Cerca de los polos los círculos son pequeños; el factor $\sen\varphi$ lo mide.`,
      },
    ],

    realWorld: r`Los programas de diseño 3D y de videojuegos describen carrocerías y personajes como superficies paramétricas, y usan sus normales para iluminarlas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'parametrizar': return parametrizar(rng, level);
      case 'vector-normal': return vectorNormal(rng, level);
      case 'plano-tangente': return planoTangente(rng, level);
      default: return area(rng, level);
    }
  },
});
