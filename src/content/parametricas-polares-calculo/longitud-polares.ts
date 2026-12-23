/**
 * Longitud de una curva polar: L = ∫ √(r² + (dr/dθ)²) dθ.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { fitWindow, linspace } from './_parametricas-polares-calculo';

const VARIANTS = ['integrando', 'arco-circular', 'cardioide', 'espiral-exponencial'] as const;
type Variant = (typeof VARIANTS)[number];

const TWO_PI = 2 * Math.PI;
const SQ2 = String.raw`\sqrt{2}`;

/** Figura con una curva polar (la ventana se ajusta a la curva y al origen). */
function polarFigure(
  expr: string,
  f: (th: number) => number,
  theta: [number, number],
  alt: string,
  extra: Partial<GraphSpec> = {},
): GraphSpec {
  const xs: number[] = [0];
  const ys: number[] = [0];
  for (const t of linspace(theta[0], theta[1], 240)) {
    const rr = f(t);
    xs.push(rr * Math.cos(t));
    ys.push(rr * Math.sin(t));
  }
  const w = fitWindow(xs, ys, { minSpan: 4, square: true });
  return graph({
    x: w.x,
    y: w.y,
    equalAspect: true,
    polar: [{ r: expr, theta, color: 'azul' }],
    alt,
    ...extra,
  });
}

const deg = (d: number): number => (d * Math.PI) / 180;

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar el integrando en un punto                              */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [6, 8, 10],
  [8, 6, 10],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [9, 12, 15],
];

function integrando(rng: Rng): Problem {
  const [a, b, c] = rng.pick(TRIPLES);
  const trig = rng.pick(['cos', 'sin'] as const);
  const cos = trig === 'cos';
  const T = cos ? String.raw`\cos\theta` : String.raw`\sen\theta`;
  const rTex = fmt.terms([[a, ''], [b, T]]);
  const rEx = `${a} + ${b}*${trig}(theta)`;
  // cos: en π/2, r = a y r' = −b. sen: en 0, r = a y r' = b.
  const thTex = cos ? String.raw`\frac{\pi}{2}` : '0';
  const rp = cos ? -b : b;
  const fig = polarFigure(
    rEx,
    (t) => a + b * (cos ? Math.cos(t) : Math.sin(t)),
    [0, TWO_PI],
    'Caracol azul: una curva polar cerrada que rodea el origen.',
  );
  return {
    variant: 'integrando',
    statement: r`Para la curva $r = ${rTex}$, la longitud de arco es $L = \int_{\alpha}^{\beta}\sqrt{r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2}}\,d\theta$. Calcula el valor del integrando $\sqrt{r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2}}$ cuando $\theta = ${thTex}$.`,
    figure: fig,
    answer: ans.num(c),
    oracle: { kind: 'value', expr: `sqrt((${rEx})^2 + (${cos ? `-${b}*sin(theta)` : `${b}*cos(theta)`})^2)`, at: { theta: cos ? Math.PI / 2 : 0 } },
    seconds: 100,
    hints: [
      r`Primero deriva: $\dfrac{dr}{d\theta} = ${cos ? fmt.coef(-b, String.raw`\sen\theta`) : fmt.coef(b, String.raw`\cos\theta`)}$.`,
      r`Evalúa $r$ y $\dfrac{dr}{d\theta}$ en $\theta = ${thTex}$ (con $\sen ${cos ? String.raw`\frac{\pi}{2}` : '0'} = ${cos ? 1 : 0}$ y $\cos ${cos ? String.raw`\frac{\pi}{2}` : '0'} = ${cos ? 0 : 1}$) y usa el teorema de Pitágoras.`,
    ],
    solution: [
      step(r`Deriva $r$ respecto a $\theta$.`, r`\frac{dr}{d\theta} = ${cos ? fmt.coef(-b, String.raw`\sen\theta`) : fmt.coef(b, String.raw`\cos\theta`)}`),
      step(
        r`Evalúa $r$ y $\frac{dr}{d\theta}$ en $\theta = ${thTex}$.`,
        r`r = ${a}, \qquad \frac{dr}{d\theta} = ${rp}`,
        { prompt: r`¿Cuánto vale $\dfrac{dr}{d\theta}$ en $\theta = ${thTex}$?`, answer: ans.num(rp) },
      ),
      step(r`Sustituye en el integrando.`, r`\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}} = \sqrt{${a}^{2} + (${rp})^{2}} = \sqrt{${a * a + b * b}} = ${c}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: arcos de circunferencia                                        */
/* -------------------------------------------------------------------------- */

function arcoCircular(rng: Rng, level: Level): Problem {
  const a = rng.int(2, 9);
  if (level === 1) {
    const [d1, d2] = rng.pick([[0, 90], [0, 60], [30, 90], [0, 120], [45, 135], [0, 45], [60, 180], [0, 270]] as [number, number][]);
    const L = Frac.of(a * (d2 - d1), 180);
    const t1 = d1 === 0 ? '0' : fmt.pi(Frac.of(d1, 180));
    const t2 = fmt.pi(Frac.of(d2, 180));
    return {
      variant: 'arco-circular',
      statement: r`Calcula la longitud de la curva $r = ${a}$ entre $\theta = ${t1}$ y $\theta = ${t2}$. Da el valor exacto.`,
      figure: polarFigure(`${a}`, () => a, [deg(d1), deg(d2)], 'Arco azul de una circunferencia con centro en el origen.'),
      answer: ans.exact(ex.coef(L, 'pi')),
      oracle: { kind: 'integral', f: `sqrt((${a})^2 + 0^2)`, var: 'theta', a: d1 === 0 ? 0 : `${d1}pi/180`, b: `${d2}pi/180` },
      seconds: 90,
      hints: [
        r`Aquí $r = ${a}$ es constante, así que $\dfrac{dr}{d\theta} = 0$.`,
        r`El integrando queda $\sqrt{${a}^{2} + 0^{2}} = ${a}$: integra una constante.`,
      ],
      solution: [
        step(r`Usa la fórmula de longitud en polares.`, r`L = \int_{\alpha}^{\beta}\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}}\,d\theta`),
        step(
          r`Como $r = ${a}$ es constante, $\frac{dr}{d\theta} = 0$ y el integrando es constante.`,
          r`\sqrt{${a}^{2} + 0^{2}} = ${a}`,
          { prompt: r`¿Cuánto vale $\dfrac{dr}{d\theta}$?`, answer: ans.num(0) },
        ),
        step(r`Integra: constante por la longitud del intervalo.`, r`L = \int_{${t1}}^{${t2}} ${a}\,d\theta = ${a}\left(${t2} - ${d1 === 0 ? '0' : String.raw`\left(${t1}\right)`}\right) = ${fmt.terms([[L, String.raw`\pi`]])}`),
        step(r`Comprobación: es la longitud de un arco de circunferencia, radio por ángulo en radianes.`),
      ],
    };
  }
  // r = 2a cos θ entre dos ángulos (la circunferencia pasa por el origen).
  const [d1, d2] = rng.pick([[-90, 90], [0, 90], [0, 60], [-60, 60], [-90, 0], [0, 30], [-45, 45]] as [number, number][]);
  const L = Frac.of(2 * a * (d2 - d1), 180);
  const t1 = d1 === 0 ? '0' : fmt.pi(Frac.of(d1, 180));
  const t2 = d2 === 0 ? '0' : fmt.pi(Frac.of(d2, 180));
  const R = `${2 * a}`;
  return {
    variant: 'arco-circular',
    statement: r`Calcula la longitud de la curva $r = ${R}\cos\theta$ entre $\theta = ${t1}$ y $\theta = ${t2}$. Da el valor exacto.`,
    figure: polarFigure(`${R}*cos(theta)`, (t) => 2 * a * Math.cos(t), [deg(d1), deg(d2)], 'Arco azul de una circunferencia que pasa por el origen y se extiende hacia la derecha.'),
    answer: ans.exact(ex.coef(L, 'pi')),
    oracle: { kind: 'integral', f: `sqrt((${R}*cos(theta))^2 + (-${R}*sin(theta))^2)`, var: 'theta', a: d1 === 0 ? 0 : `${d1}pi/180`, b: d2 === 0 ? 0 : `${d2}pi/180` },
    seconds: 130,
    hints: [
      r`Deriva: $\dfrac{dr}{d\theta} = -${R}\sen\theta$. Luego forma $r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2}$.`,
      r`Saca factor común $${4 * a * a}$ y usa $\sen^{2}\theta + \cos^{2}\theta = 1$: el integrando es constante.`,
    ],
    solution: [
      step(r`Deriva $r$ respecto a $\theta$.`, r`\frac{dr}{d\theta} = -${R}\sen\theta`),
      step(
        r`Calcula $r^{2} + \left(\frac{dr}{d\theta}\right)^{2}$ y usa la identidad pitagórica.`,
        r`${4 * a * a}\cos^{2}\theta + ${4 * a * a}\sen^{2}\theta = ${4 * a * a}\left(\cos^{2}\theta + \sen^{2}\theta\right) = ${4 * a * a}`,
        { prompt: r`¿Cuánto vale $\sqrt{${4 * a * a}}$?`, answer: ans.num(2 * a) },
      ),
      step(r`El integrando es la constante $${R}$.`, r`L = \int_{${t1}}^{${t2}} ${R}\,d\theta = ${R}\left(${t2} - ${d1 === 0 ? '0' : String.raw`\left(${t1}\right)`}\right) = ${fmt.terms([[L, String.raw`\pi`]])}`),
      step(r`Comprobación: la circunferencia $r = ${R}\cos\theta$ tiene diámetro $${R}$ y radio $${a}$; el arco mide $${a}$ por el ángulo central, que es el doble de la variación de $\theta$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cardioide                                                      */
/* -------------------------------------------------------------------------- */

type Piece = 'full' | 'half' | 'q1' | 'q2';

function cardioide(rng: Rng, level: Level): Problem {
  const a = rng.int(1, 8);
  const plus = level === 2 ? true : rng.bool();
  const s = plus ? 1 : -1;
  const piece: Piece = level === 2 ? rng.pick(['half', 'full', 'full'] as Piece[]) : rng.pick(['q1', 'q2', 'half', 'q1', 'q2'] as Piece[]);
  const aTex = a === 1 ? '' : String(a);
  const factor = `1 ${plus ? '+' : '-'} \\cos\\theta`;
  const rTex = a === 1 ? factor : `${a}(${factor})`;
  const rEx = `${a}*(1 ${plus ? '+' : '-'} cos(theta))`;
  const rpEx = `${plus ? '-' : ''}${a}*sin(theta)`;
  const rpTex = fmt.coef(plus ? -a : a, String.raw`\sen\theta`);
  const half = plus ? String.raw`\cos\frac{\theta}{2}` : String.raw`\sen\frac{\theta}{2}`;
  const iden = plus ? r`1 + \cos\theta = 2\cos^{2}\frac{\theta}{2}` : r`1 - \cos\theta = 2\sen^{2}\frac{\theta}{2}`;
  const anti = plus ? String.raw`${4 * a}\sen\frac{\theta}{2}` : String.raw`-${4 * a}\cos\frac{\theta}{2}`;
  // F(θ) con F(0), F(π/2), F(π) en forma (entero, coef de √2)
  const F: Record<string, [number, number]> = plus
    ? { '0': [0, 0], h: [0, 2 * a], p: [4 * a, 0] }
    : { '0': [-4 * a, 0], h: [0, -2 * a], p: [0, 0] };
  const diff = (x: string, y: string): [number, number] => [F[y][0] - F[x][0], F[y][1] - F[x][1]];
  let val: [number, number];
  let lim: [string, string];
  let limTex: [string, string];
  let desc: string;
  if (piece === 'half') {
    val = diff('0', 'p');
    lim = ['0', 'pi'];
    limTex = ['0', String.raw`\pi`];
    desc = r`entre $\theta = 0$ y $\theta = \pi$`;
  } else if (piece === 'q1') {
    val = diff('0', 'h');
    lim = ['0', 'pi/2'];
    limTex = ['0', String.raw`\frac{\pi}{2}`];
    desc = r`entre $\theta = 0$ y $\theta = \frac{\pi}{2}$`;
  } else if (piece === 'q2') {
    val = diff('h', 'p');
    lim = ['pi/2', 'pi'];
    limTex = [String.raw`\frac{\pi}{2}`, String.raw`\pi`];
    desc = r`entre $\theta = \frac{\pi}{2}$ y $\theta = \pi$`;
  } else {
    const [i, k] = diff('0', 'p');
    val = [2 * i, 2 * k];
    lim = ['0', '2pi'];
    limTex = ['0', String.raw`2\pi`];
    desc = r`completa`;
  }
  const answer = ans.exact(ex.terms([[val[0], ''], [val[1], 'sqrt(2)']]));
  const valTex = fmt.terms([[val[0], ''], [val[1], SQ2]]);
  const fig = polarFigure(
    rEx,
    (t) => a * (1 + s * Math.cos(t)),
    [0, TWO_PI],
    `Cardioide azul con la punta en el origen y el cuerpo extendido hacia ${plus ? 'la derecha' : 'la izquierda'}.`,
  );
  const sub = piece === 'full'
    ? r`Para $\pi \le \theta \le 2\pi$ la curva es simétrica a la de $0 \le \theta \le \pi$ respecto al eje horizontal, así que $L = 2\int_{0}^{\pi}$ y trabajamos con $0 \le \theta \le \pi$, donde $\frac{\theta}{2}\in\left[0, \frac{\pi}{2}\right]$.`
    : r`En este tramo $\frac{\theta}{2}$ está entre $0$ y $\frac{\pi}{2}$, donde ${plus ? r`$\cos\frac{\theta}{2}\ge 0$` : r`$\sen\frac{\theta}{2}\ge 0$`}, así que la raíz de su cuadrado es el propio valor.`;
  return {
    variant: 'cardioide',
    statement: r`Calcula la longitud ${piece === 'full' ? 'total ' : ''}de la cardioide $r = ${rTex}$${piece === 'full' ? '' : r` ${desc}`}. Da el valor exacto.`,
    figure: fig,
    answer,
    oracle: { kind: 'integral', f: `sqrt((${rEx})^2 + (${rpEx})^2)`, var: 'theta', a: lim[0] === '0' ? 0 : lim[0], b: lim[1] },
    seconds: level === 2 ? 180 : 220,
    hints: [
      r`Deriva: $\dfrac{dr}{d\theta} = ${rpTex}$. Al sumar $r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2}$ aparece $2 ${plus ? '+' : '-'} 2\cos\theta$ multiplicado por $${a * a}$.`,
      r`Usa la identidad $${iden}$ para que la raíz cuadrada se pueda calcular.`,
    ],
    solution: [
      step(r`Deriva $r$ respecto a $\theta$.`, r`\frac{dr}{d\theta} = ${rpTex}`),
      step(
        r`Calcula $r^{2} + \left(\frac{dr}{d\theta}\right)^{2}$: desarrolla y usa $\sen^{2}\theta + \cos^{2}\theta = 1$.`,
        r`${a * a === 1 ? '' : a * a}(1 ${plus ? '+' : '-'} \cos\theta)^{2} + ${a * a === 1 ? '' : a * a}\sen^{2}\theta = ${a * a === 1 ? '' : a * a}\left(2 ${plus ? '+' : '-'} 2\cos\theta\right)`,
        { prompt: r`¿Cuánto vale el término constante dentro del paréntesis, antes de $\cos\theta$?`, answer: ans.num(2) },
      ),
      step(
        r`Con la identidad $${iden}$, la expresión es un cuadrado perfecto.`,
        r`r^{2} + \left(\frac{dr}{d\theta}\right)^{2} = ${4 * a * a}${plus ? String.raw`\cos^{2}` : String.raw`\sen^{2}`}\frac{\theta}{2} \;\Longrightarrow\; \sqrt{\cdots} = ${2 * a}${plus ? String.raw`\left|\cos\frac{\theta}{2}\right|` : String.raw`\left|\sen\frac{\theta}{2}\right|`}`,
      ),
      step(sub, r`\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}} = ${2 * a}${half}`),
      step(
        r`Integra: $\int ${half}\,d\theta = ${plus ? String.raw`2\sen\frac{\theta}{2}` : String.raw`-2\cos\frac{\theta}{2}`}$.`,
        piece === 'full'
          ? r`L = 2\int_{0}^{\pi} ${2 * a}${half}\,d\theta = 2\left[${anti}\right]_{0}^{\pi}`
          : r`L = \int_{${limTex[0]}}^{${limTex[1]}} ${2 * a}${half}\,d\theta = \left[${anti}\right]_{${limTex[0]}}^{${limTex[1]}}`,
      ),
      step(r`Evalúa en los límites.`, r`L = ${valTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: espiral exponencial                                            */
/* -------------------------------------------------------------------------- */

function espiralExp(rng: Rng, level: Level): Problem {
  const a = rng.int(1, 4);
  type K = { kTex: string; kEx: string; root: Frac; sq: Frac; b: Frac; bTex: string; bEx: string; expTex: string };
  // [k, b, √(1 + k²), k·b]
  const options: K[] = [
    { kTex: '', kEx: '1', root: Frac.of(0, 1), sq: Frac.of(0, 1), b: Frac.of(1, 1), bTex: '1', bEx: '1', expTex: 'e' },
    { kTex: '', kEx: '1', root: Frac.of(0, 1), sq: Frac.of(0, 1), b: Frac.of(2, 1), bTex: '2', bEx: '2', expTex: 'e^{2}' },
    { kTex: String.raw`\frac{3}{4}`, kEx: '3/4', root: Frac.of(5, 3), sq: Frac.of(5, 4), b: Frac.of(4, 3), bTex: String.raw`\frac{4}{3}`, bEx: '4/3', expTex: 'e' },
    { kTex: String.raw`\frac{4}{3}`, kEx: '4/3', root: Frac.of(5, 4), sq: Frac.of(5, 3), b: Frac.of(3, 4), bTex: String.raw`\frac{3}{4}`, bEx: '3/4', expTex: 'e' },
  ];
  const o = level === 2 ? rng.pick(options.slice(0, 2)) : rng.pick(options);
  const unit = o.kEx === '1';
  const kk = unit ? 1 : o.kEx === '3/4' ? 0.75 : 4 / 3;
  const bb = Number(o.b.n) / Number(o.b.d);
  const expK = unit ? 'theta' : `${o.kEx}*theta`;
  const rEx = `${a}*e^(${expK})`;
  const rTex = `${a === 1 ? '' : a}e^{${unit ? '' : o.kTex}\\theta}`;
  const rpEx = `${a}*${o.kEx}*e^(${expK})`;
  const kF = unit ? Frac.of(1, 1) : o.kEx === '3/4' ? Frac.of(3, 4) : Frac.of(4, 3);
  const derivTex = fmt.coef(Frac.of(a, 1).mul(kF), `e^{${unit ? '' : o.kTex}\\theta}`);
  const eb = o.expTex; // e^{kb}
  // L = a√(1+k²)/k · (e^{kb} − 1)
  const coef = unit ? null : Frac.of(a, 1).mul(o.root);
  const ebEx = eb === 'e' ? 'e' : 'e^2';
  const answerExpr = unit ? `${a === 1 ? '' : `${a}*`}sqrt(2)*(${ebEx} - 1)` : `(${coef!.toExpr()})*(${ebEx} - 1)`;
  const ansTex = unit ? r`${a === 1 ? '' : a}\sqrt{2}\left(${eb} - 1\right)` : r`${fmt.coef(coef!, String.raw`\left(${eb} - 1\right)`)}`;
  const fig = polarFigure(rEx, (t) => a * Math.exp(kk * t), [0, bb], 'Espiral azul que sale del eje horizontal y se aleja del origen girando en sentido contrario a las manecillas del reloj.');
  const rootTex = unit ? SQ2 : fmt.num(o.sq);
  return {
    variant: 'espiral-exponencial',
    statement: r`Calcula la longitud de la espiral $r = ${rTex}$ entre $\theta = 0$ y $\theta = ${o.bTex}$. Da el valor exacto.`,
    figure: fig,
    answer: ans.exact(answerExpr),
    oracle: { kind: 'integral', f: `sqrt((${rEx})^2 + (${rpEx})^2)`, var: 'theta', a: 0, b: o.bEx },
    seconds: 200,
    hints: [
      r`Deriva: $\dfrac{dr}{d\theta} = ${derivTex}$ (la derivada de $e^{k\theta}$ es $k\,e^{k\theta}$).`,
      r`Saca factor común $r^{2}$: $r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2} = r^{2}\left(1 + ${unit ? '1' : String.raw`\left(${o.kTex}\right)^{2}`}\right)$.`,
    ],
    solution: [
      step(r`Deriva $r$ respecto a $\theta$.`, r`\frac{dr}{d\theta} = ${derivTex}`),
      step(
        r`Como $\frac{dr}{d\theta} = k\,r$, factoriza $r^{2}$ en el integrando.`,
        unit
          ? r`r^{2} + \left(\frac{dr}{d\theta}\right)^{2} = r^{2}\left(1 + 1\right) = 2r^{2} \;\Longrightarrow\; \sqrt{\cdots} = ${SQ2}\,r = ${a === 1 ? '' : a}${SQ2}\,e^{\theta}`
          : r`r^{2} + \left(\frac{dr}{d\theta}\right)^{2} = r^{2}\left(1 + \frac{${o.kEx.split('/')[0] === '3' ? 9 : 16}}{${o.kEx.split('/')[0] === '3' ? 16 : 9}}\right) = r^{2}\cdot\frac{25}{${o.kEx.split('/')[0] === '3' ? 16 : 9}} \;\Longrightarrow\; \sqrt{\cdots} = ${rootTex}\,r`,
        { prompt: r`¿Cuánto vale $1 + k^{2}$ cuando $k = ${unit ? 1 : o.kTex}$?`, answer: unit ? ans.num(2) : ans.frac(o.kEx === '3/4' ? 25 : 25, o.kEx === '3/4' ? 16 : 9) },
      ),
      step(
        r`Integra la exponencial: $\int e^{k\theta}\,d\theta = \frac{e^{k\theta}}{k}$.`,
        unit
          ? r`L = ${a === 1 ? '' : a}${SQ2}\int_{0}^{${o.bTex}} e^{\theta}\,d\theta = ${a === 1 ? '' : a}${SQ2}\left[e^{\theta}\right]_{0}^{${o.bTex}}`
          : r`L = ${fmt.coef(Frac.of(a, 1).mul(o.sq), '')}\int_{0}^{${o.bTex}} e^{${o.kTex}\theta}\,d\theta = ${fmt.coef(Frac.of(a, 1).mul(o.sq), '')}\left[\frac{e^{${o.kTex}\theta}}{${o.kTex}}\right]_{0}^{${o.bTex}}`,
      ),
      step(r`Evalúa con $e^{0} = 1$ y simplifica.`, r`L = ${ansTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'parametricas-polares-calculo/longitud-polares',

  lesson: {
    intro: r`Una curva polar $r = f(\theta)$ también es paramétrica: $x = r\cos\theta$, $y = r\sen\theta$. Al calcular $\sqrt{(dx/d\theta)^{2} + (dy/d\theta)^{2}}$ y simplificar, se obtiene la fórmula de longitud $L = \int_{\alpha}^{\beta}\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}}\,d\theta$. Todo el reto es que la expresión dentro de la raíz se convierta en un cuadrado perfecto.`,

    visual: {
      text: r`Al avanzar $d\theta$, el punto de la curva se mueve en dos direcciones perpendiculares: a lo largo del círculo, una distancia $\naranja{r\,d\theta}$, y hacia afuera, una distancia $\verde{dr}$. Esos dos movimientos forman un triángulo rectángulo diminuto cuya hipotenusa $\rojo{ds}$ es la longitud del pedacito de curva:

$$\rojo{ds} = \sqrt{\naranja{(r\,d\theta)}^{2} + \verde{(dr)}^{2}} = \sqrt{\naranja{r^{2}} + \verde{\left(\frac{dr}{d\theta}\right)^{2}}}\;d\theta.$$

Sumar todos los $\rojo{ds}$ da $L$. La segunda figura muestra el caso estrella: la cardioide, donde el integrando se vuelve $2a\cos\frac{\theta}{2}$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 4],
            y: [-2, 4],
            equalAspect: true,
            polar: [{ r: '1 + 0.5*theta', theta: [0, 3.5], color: 'azul' }],
            segments: [
              { from: [0, 0], to: [1, 0], color: 'gris', dashed: true },
              { from: [1, 0], to: [1, 0.8], color: 'naranja', label: 'r dθ' },
              { from: [1, 0.8], to: [1.4, 0.8], color: 'verde', label: 'dr' },
              { from: [1, 0], to: [1.4, 0.8], color: 'rojo', label: 'ds' },
            ],
            alt: 'Espiral azul que sale del origen. En el punto de la espiral sobre el eje horizontal se dibuja, muy ampliado, un triángulo rectángulo: un cateto naranja perpendicular al radio, otro cateto verde a lo largo del radio y la hipotenusa roja que sigue la curva.',
          }),
          caption: r`$\rojo{ds}^{2} = \naranja{(r\,d\theta)}^{2} + \verde{(dr)}^{2}$.`,
        },
        {
          figure: graph({
            x: [-1, 3],
            y: [-2, 2],
            equalAspect: true,
            polar: [
              { r: '1 + cos(theta)', theta: [0, 6.2832], color: 'azul' },
              { r: '1 + cos(theta)', theta: [0, 1.5708], color: 'rojo' },
            ],
            alt: 'Cardioide azul con la punta en el origen y el cuerpo extendido hacia la derecha; el tramo de la parte superior derecha, de cero a noventa grados, está resaltado en rojo.',
          }),
          caption: r`Cardioide $r = 1 + \cos\theta$: el tramo \rojo{rojo} ($0 \le \theta \le \frac{\pi}{2}$) mide $2\sqrt{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para medir la longitud de una curva en coordenadas polares, piensa en un caracol que recorre la curva. En un instante muy corto se desplaza en dos direcciones que son perpendiculares entre sí: una a lo largo del arco de circunferencia, que mide el radio por el cambio de ángulo, y otra hacia afuera, que mide el cambio del radio. ' +
        'Con el teorema de Pitágoras, el pedacito de curva es la raíz de la suma de los cuadrados de esas dos distancias. Así, la longitud es la integral de la raíz cuadrada del radio al cuadrado más la derivada del radio al cuadrado. ' +
        'Casi siempre la raíz parece imposible, pero al desarrollar aparece una identidad. En una cardioide, uno más coseno se convierte en dos veces el coseno al cuadrado del ángulo medio, y la raíz desaparece. En una espiral exponencial, el radio sale como factor común. ' +
        'Un último cuidado: si la raíz te deja un valor absoluto, revisa en qué intervalo estás para decidir el signo.',
      mnemonic: 'Pitágoras en miniatura: erre de theta, de erre, y la hipotenusa es la longitud.',
      selfTalk: '¿Qué dos movimientos forman el triángulo diminuto? Y al simplificar la raíz, ¿qué identidad la vuelve un cuadrado perfecto?',
    },

    reading: {
      text: r`**Teorema.** Si $r = f(\theta)$ tiene derivada continua en $[\alpha, \beta]$ y la curva se recorre una sola vez cuando $\theta$ va de $\alpha$ a $\beta$, su longitud es

$$L = \int_{\alpha}^{\beta}\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}}\,d\theta.$$

**Deducción.** Con $x = r\cos\theta$ y $y = r\sen\theta$ se tiene $\frac{dx}{d\theta} = r'\cos\theta - r\sen\theta$ y $\frac{dy}{d\theta} = r'\sen\theta + r\cos\theta$. Al elevar al cuadrado y sumar, los términos cruzados se cancelan y $\left(\frac{dx}{d\theta}\right)^{2} + \left(\frac{dy}{d\theta}\right)^{2} = r^{2} + (r')^{2}$. Se sustituye en $L = \int\sqrt{(dx/d\theta)^{2} + (dy/d\theta)^{2}}\,d\theta$.

**Casos que se integran con facilidad.**

- Circunferencia $r = a$: $r' = 0$ y el integrando es $|a|$. Para $r = 2a\cos\theta$ el integrando es la constante $2|a|$.
- Cardioide $r = a(1 \pm \cos\theta)$: $r^{2} + (r')^{2} = 2a^{2}(1 \pm \cos\theta)$, que vale $4a^{2}\cos^{2}\frac{\theta}{2}$ con el signo $+$ y $4a^{2}\sen^{2}\frac{\theta}{2}$ con el signo $-$. La longitud total es $8a$.
- Espiral exponencial $r = a e^{k\theta}$: $r' = k\,r$ y el integrando es $a\sqrt{1 + k^{2}}\,e^{k\theta}$.

**Condiciones.** Al simplificar $\sqrt{\cos^{2}\frac{\theta}{2}} = \left|\cos\frac{\theta}{2}\right|$ hay que quitar el valor absoluto según el signo en el intervalo. Si la curva se recorre más de una vez en $[\alpha, \beta]$ (por ejemplo $r = \cos\theta$ con $\theta \in [0, 2\pi]$), la fórmula cuenta la longitud repetida.`,
      terms: [
        { term: 'Diferencial de arco en polares', def: r`$ds = \sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}}\,d\theta$.` },
        { term: 'Cardioide', def: r`Curva $r = a(1 \pm \cos\theta)$ o $r = a(1 \pm \sen\theta)$, con una punta en el polo; mide $8a$ de longitud.` },
        { term: 'Espiral exponencial (logarítmica)', def: r`Curva $r = a e^{k\theta}$; su longitud es proporcional al cambio de $r$.` },
      ],
    },

    kinesthetic: {
      activity: r`Recorre la cardioide $r = a(1 + \cos\theta)$ con el deslizador $\theta$ y observa la longitud acumulada. 1) Con $a = 2$, mueve $\theta$ hasta $\pi$ y compara la lectura con el valor que predices con $4a$. 2) Con $\theta = \frac{\pi}{2}$, predice la longitud recorrida con $4a\sen\frac{\theta}{2}$ y verifica. 3) Duplica $a$: ¿cómo cambia la longitud recorrida?`,
      explore: {
        params: [
          { name: 'k', label: r`\theta`, min: 0, max: Math.PI, step: Math.PI / 24, value: Math.PI / 3 },
          { name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-2, 9],
          y: [-5.5, 5.5],
          equalAspect: true,
          polar: [{ r: 'a*(1 + cos(theta))', theta: [0, 6.2832], color: 'azul' }],
          segments: [{ from: [0, 0], to: ['a*(1 + cos(k))*cos(k)', 'a*(1 + cos(k))*sin(k)'], color: 'naranja' }],
          points: [{ x: 'a*(1 + cos(k))*cos(k)', y: 'a*(1 + cos(k))*sin(k)', color: 'rojo' }],
          alt: 'Cardioide azul con la punta en el origen. Un segmento naranja une el origen con un punto rojo sobre la curva, que se mueve al cambiar el ángulo.',
        }),
        readouts: [
          { label: r`Longitud recorrida de $0$ a $\theta$: $4a\sen\frac{\theta}{2}$`, expr: '4*a*sin(k/2)', decimals: 3 },
          { label: r`Longitud de media cardioide: $4a$`, expr: '4*a', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} recorre la curva desde el polo. Compara la lectura con la fórmula.`,
      },
    },

    formulas: [
      r`L = \int_{\alpha}^{\beta}\sqrt{r^{2} + \left(\frac{dr}{d\theta}\right)^{2}}\,d\theta`,
      r`1 + \cos\theta = 2\cos^{2}\frac{\theta}{2}, \qquad 1 - \cos\theta = 2\sen^{2}\frac{\theta}{2}`,
      r`r = a e^{k\theta}\;\Longrightarrow\; L = \frac{a\sqrt{1 + k^{2}}}{k}\left(e^{k\beta} - e^{k\alpha}\right) \quad (k \neq 0,\ a > 0)`,
    ],

    mistakes: [
      {
        wrong: r`$L = \displaystyle\int_{\alpha}^{\beta} \sqrt{r^{2}}\,d\theta$ (olvidar el término $dr/d\theta$)`,
        right: r`$L = \displaystyle\int_{\alpha}^{\beta} \sqrt{r^{2} + \left(\dfrac{dr}{d\theta}\right)^{2}}\,d\theta$`,
        why: r`La curva se mueve también hacia afuera ($dr$), no solo a lo largo del círculo ($r\,d\theta$). Si $r$ no es constante, sin $r'$ la longitud sale demasiado corta.`,
      },
      {
        wrong: r`$\sqrt{r^{2} + (r')^{2}} = r + r'$`,
        right: r`Primero se suma dentro de la raíz y luego se simplifica con una identidad.`,
        why: r`La raíz de una suma no es la suma de las raíces: $\sqrt{a^{2} + b^{2}} \ne a + b$. Por ejemplo $\sqrt{3^{2} + 4^{2}} = 5$, no $7$.`,
      },
      {
        wrong: r`$\sqrt{4a^{2}\cos^{2}\frac{\theta}{2}} = 2a\cos\frac{\theta}{2}$ para todo $\theta\in[0, 2\pi]$`,
        right: r`$\sqrt{4a^{2}\cos^{2}\frac{\theta}{2}} = 2a\left|\cos\frac{\theta}{2}\right|$`,
        why: r`Para $\pi < \theta < 2\pi$ el coseno de $\frac{\theta}{2}$ es negativo y quitar el valor absoluto restaría ese tramo en lugar de sumarlo (la integral de $0$ a $2\pi$ saldría $0$). Por eso la cardioide completa se calcula como el doble de la mitad.`,
      },
    ],

    realWorld: r`La longitud de una curva polar sirve para medir la distancia que recorre un robot o un dron que sigue una trayectoria en espiral, la longitud de un cable enrollado, o el trazo de una antena helicoidal.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] =
      level === 1 ? ['integrando', 'arco-circular'] : level === 2 ? ['arco-circular', 'cardioide', 'espiral-exponencial'] : ['cardioide', 'espiral-exponencial', 'cardioide'];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'arco-circular':
        return arcoCircular(rng, level);
      case 'cardioide':
        return cardioide(rng, level);
      case 'espiral-exponencial':
        return espiralExp(rng, level);
      default:
        return integrando(rng);
    }
  },
});
