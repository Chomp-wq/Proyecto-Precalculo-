/**
 * Integrales triples en coordenadas esféricas (ρ, θ, φ), con φ medido desde el eje z positivo.
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SpaceSpec } from '@/core/types';
import { F, angTex, angEx, val, valAns, type Surd } from './_integrales-multiples-b';

const VARIANTS = ['plantear-limites', 'evaluar', 'desde-rectangulares', 'cono'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Regiones                                                                   */
/* -------------------------------------------------------------------------- */

/** Ángulo φ (fracción de π) con su coseno. */
interface Phi {
  f: Frac;
  cos: Surd[];
}

const PHI_0: Phi = { f: F(0), cos: [[F(1), 1]] };
const PHI_30: Phi = { f: F(1, 6), cos: [[F(1, 2), 3]] };
const PHI_45: Phi = { f: F(1, 4), cos: [[F(1, 2), 2]] };
const PHI_60: Phi = { f: F(1, 3), cos: [[F(1, 2), 1]] };
const PHI_90: Phi = { f: F(1, 2), cos: [] };
const PHI_180: Phi = { f: F(1), cos: [[F(-1), 1]] };

/** Cono z = k·√(x² + y²) para cada ángulo. */
const CONE: { phi: Phi; tex: string; expr: string }[] = [
  { phi: PHI_30, tex: r`z = \sqrt{3\left(x^{2} + y^{2}\right)}`, expr: 'sqrt(3(x^2 + y^2))' },
  { phi: PHI_45, tex: r`z = \sqrt{x^{2} + y^{2}}`, expr: 'sqrt(x^2 + y^2)' },
  { phi: PHI_60, tex: r`z = \sqrt{\frac{x^{2} + y^{2}}{3}}`, expr: 'sqrt((x^2 + y^2)/3)' },
];

const THETAS: { t1: Frac; cond: string }[] = [
  { t1: F(2), cond: '' },
  { t1: F(1), cond: r`y \ge 0` },
  { t1: F(1, 2), cond: r`x \ge 0,\ y \ge 0` },
];

interface Region {
  r0: number;
  r1: number;
  p0: Phi;
  p1: Phi;
  t1: Frac;
  desc: string;
}

const and = (cond: string): string => (cond ? r`, con $${cond}$` : '');

function ballRegion(rng: Rng, level: Level, noFull = false): Region {
  const th = level === 1 ? rng.pick(THETAS.slice(0, 2)) : rng.pick(THETAS);
  const R = rng.int(1, level === 1 ? 4 : 3);
  const shell = level === 1 ? false : rng.bool(0.4);
  const r0 = shell && R > 1 ? rng.int(1, R - 1) : 0;
  const upper = rng.bool(level === 1 ? 0.4 : 0.6) || noFull;
  const lower = level === 3 && !upper && rng.bool(0.5);
  const p0 = lower ? PHI_90 : PHI_0;
  const p1 = upper ? PHI_90 : PHI_180;
  const base =
    r0 > 0
      ? r`entre las esferas $x^{2} + y^{2} + z^{2} = ${r0 * r0}$ y $x^{2} + y^{2} + z^{2} = ${R * R}$`
      : r`dentro de la esfera $x^{2} + y^{2} + z^{2} = ${R * R}$`;
  const half = upper ? r`, arriba del plano $xy$` : lower ? r`, debajo del plano $xy$` : '';
  return { r0, r1: R, p0, p1, t1: th.t1, desc: `${base}${half}${and(th.cond)}` };
}

function coneRegion(rng: Rng, level: Level): Region & { cone: (typeof CONE)[number]; below: boolean } {
  const th = level === 1 ? THETAS[0]! : rng.pick(THETAS);
  const cone = level === 1 ? CONE[1]! : rng.pick(CONE);
  const R = rng.int(1, 4);
  const below = level === 3 && rng.bool(0.5);
  return {
    r0: 0,
    r1: R,
    p0: below ? cone.phi : PHI_0,
    p1: below ? PHI_90 : cone.phi,
    t1: th.t1,
    cone,
    below,
    desc: below
      ? r`dentro de la esfera $x^{2} + y^{2} + z^{2} = ${R * R}$, arriba del plano $xy$ y **debajo** del cono $${cone.tex}$${and(th.cond)}`
      : r`dentro de la esfera $x^{2} + y^{2} + z^{2} = ${R * R}$ y **arriba** del cono $${cone.tex}$${and(th.cond)}`,
  };
}

/* -------------------------------------------------------------------------- */
/*  Integrandos                                                                */
/* -------------------------------------------------------------------------- */

interface Integrand {
  k: number;
  /** Potencia de ρ del integrando. */
  m: number;
  ang: 'uno' | 'cos' | 'sen2';
  rect: string;
  rectEx: string;
  sph: string;
  sphEx: string;
}

function integrand(rng: Rng, level: Level, angles: Integrand['ang'][]): Integrand {
  const k = rng.int(1, 6);
  const kinds = level === 1 ? ['const', 'rho2'] : level === 2 ? ['const', 'rho2', 'rho', 'z'] : ['rho2', 'rho', 'z', 'xy'];
  let kind = rng.pick(kinds);
  if (kind === 'z' && !angles.includes('cos')) kind = 'rho2';
  if (kind === 'xy' && !angles.includes('sen2')) kind = 'rho';
  const P = (t: string) => fmt.coef(k, t);
  const E = (t: string) => (k === 1 ? t : `${k}*${t}`);
  if (kind === 'const') return { k, m: 0, ang: 'uno', rect: `${k}`, rectEx: `${k}`, sph: `${k}`, sphEx: `${k}` };
  if (kind === 'rho2')
    return { k, m: 2, ang: 'uno', rect: P(r`\left(x^{2} + y^{2} + z^{2}\right)`), rectEx: E('(x^2 + y^2 + z^2)'), sph: P(r`\rho^{2}`), sphEx: E('rho^2') };
  if (kind === 'rho')
    return { k, m: 1, ang: 'uno', rect: P(r`\sqrt{x^{2} + y^{2} + z^{2}}`), rectEx: E('sqrt(x^2 + y^2 + z^2)'), sph: P(r`\rho`), sphEx: E('rho') };
  if (kind === 'z') return { k, m: 1, ang: 'cos', rect: P('z'), rectEx: E('z'), sph: P(r`\rho\cos\phi`), sphEx: E('rho*cos(phi)') };
  return { k, m: 2, ang: 'sen2', rect: P(r`\left(x^{2} + y^{2}\right)`), rectEx: E('(x^2 + y^2)'), sph: P(r`\rho^{2}\sen^{2}\phi`), sphEx: E('rho^2*sin(phi)^2') };
}

/** ∫ del factor angular (incluido sen φ) entre p0 y p1. */
function angular(ang: Integrand['ang'], p0: Phi, p1: Phi): Surd[] {
  if (ang === 'uno') return [...p0.cos, ...p1.cos.map(([c, n]) => [c.neg(), n] as Surd)];
  // cos² y cos³ de los ángulos usados con estos integrandos (0, π/2, π).
  const cosVal = (p: Phi): Frac => (p.cos.length === 0 ? F(0) : p.cos[0]![0]);
  if (ang === 'cos') {
    // ∫ sen φ cos φ = (cos² p0 − cos² p1)/2
    const sq = (p: Phi): Frac => (p.cos.length === 0 ? F(0) : p.cos[0]![0].pow(2).mul(p.cos[0]![1]));
    return [[sq(p0).sub(sq(p1)).div(2), 1]];
  }
  // ∫ sen³ φ = [−cos φ + cos³ φ/3]
  const g = (p: Phi): Frac => cosVal(p).neg().add(cosVal(p).pow(3).div(3));
  return [[g(p1).sub(g(p0)), 1]];
}

const angularTex = (ang: Integrand['ang']): string =>
  ang === 'uno' ? r`\sen\phi` : ang === 'cos' ? r`\sen\phi\cos\phi` : r`\sen^{3}\phi`;

const angularAnti = (ang: Integrand['ang']): string =>
  ang === 'uno' ? r`-\cos\phi` : ang === 'cos' ? r`\frac{\sen^{2}\phi}{2}` : r`-\cos\phi + \frac{\cos^{3}\phi}{3}`;

interface Solved {
  terms: Surd[];
  setup: string;
  steps: Problem['solution'];
}

function solve(g: Region, f: Integrand): Solved {
  const n = f.m + 3;
  const radial = F(f.k * (g.r1 ** n - g.r0 ** n), n);
  const angTerms = angular(f.ang, g.p0, g.p1);
  const factor = radial.mul(g.t1);
  const terms: Surd[] = angTerms.map(([c, m]) => [c.mul(factor), m]);
  const rhoPow = `\\rho^{${f.m + 2}}`;
  const trig = angularTex(f.ang);
  const setup = r`\int_{0}^{${angTex(g.t1)}}\int_{${angTex(g.p0.f)}}^{${angTex(g.p1.f)}}\int_{${g.r0}}^{${g.r1}} ${fmt.coef(f.k, rhoPow)}\,${trig}\,d\rho\,d\phi\,d\theta`;
  const steps = [
    step(r`Los límites son constantes y el integrando se separa en factores, así que se puede integrar cada variable aparte. Empieza por $\rho$.`, r`\int_{${g.r0}}^{${g.r1}} ${fmt.coef(f.k, rhoPow)}\,d\rho = \left[${fmt.coef(F(f.k, n), `\\rho^{${n}}`)}\right]_{${g.r0}}^{${g.r1}} = ${fmt.num(radial)}`, {
      prompt: r`¿Cuánto vale la integral en $\rho$?`,
      answer: ans.frac(radial.n, radial.d),
    }),
    step(r`Ahora la parte en $\phi$.`, r`\int_{${angTex(g.p0.f)}}^{${angTex(g.p1.f)}} ${trig}\,d\phi = \left[${angularAnti(f.ang)}\right]_{${angTex(g.p0.f)}}^{${angTex(g.p1.f)}} = ${val(angTerms).tex}`, {
      prompt: r`¿Cuánto vale la integral en $\phi$?`,
      answer: valAns(angTerms),
    }),
    step(r`La integral en $\theta$ vale $${angTex(g.t1)}$. Multiplica los tres resultados.`, r`\left(${fmt.num(radial)}\right)\left(${val(angTerms).tex}\right)\left(${angTex(g.t1)}\right) = ${val(terms, true).tex}`),
  ];
  return { terms, setup, steps };
}

/* El integrando no depende de θ: el oráculo integra en ρ y φ y multiplica por el ancho en θ. */
const oracleOf = (g: Region, f: Integrand) => ({
  kind: 'multi-integral' as const,
  f: `(${f.sphEx})*rho^2*sin(phi)*(${angEx(g.t1)})`,
  vars: ['rho', 'phi'],
  limits: [[g.r0, g.r1], [angEx(g.p0.f), angEx(g.p1.f)]] as [number | string, number | string][],
});

const HINT_DV = r`Recuerda $x^{2} + y^{2} + z^{2} = \rho^{2}$, $z = \rho\cos\phi$ y $dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$.`;

/** Superficie de un sólido esférico (cono y/o esfera) para la figura. */
function coneFigure(R: number, expr: string): SpaceSpec {
  return space({
    x: [-R, R],
    y: [-R, R],
    z: [0, R * 1.05],
    surfaces: [
      { expr, color: 'verde' },
      { expr: `sqrt(${R * R} - x^2 - y^2)`, color: 'azul' },
    ],
    alt: 'Un casquete esférico azul y un cono verde con el vértice en el origen.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: plantear                                                       */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.35)) {
    const a = rng.int(1, 5);
    const rad = `${2 * a}*cos(phi)`;
    return {
      variant: 'plantear-limites',
      statement: r`El sólido $E$ está dentro de la esfera $x^{2} + y^{2} + (z - ${a})^{2} = ${a * a}$. Descríbelo en esféricas: $$0 \le \theta \le \alpha, \quad 0 \le \phi \le \beta, \quad 0 \le \rho \le g(\phi)$$`,
      answer: ans.multi([
        [r`$\alpha$`, ans.exact('2pi')],
        [r`$\beta$`, ans.exact('pi/2')],
        [r`$g(\phi)$`, ans.expr(rad, { vars: ['phi'] })],
      ]),
      seconds: 130,
      hints: [r`Desarrolla el cuadrado y usa $x^{2} + y^{2} + z^{2} = \rho^{2}$ y $z = \rho\cos\phi$.`, r`La esfera toca el origen y queda completa arriba del plano $xy$.`],
      solution: [
        step(r`Desarrolla la ecuación de la esfera.`, r`x^{2} + y^{2} + z^{2} = ${2 * a}z`),
        step(r`Pasa a esféricas y divide entre $\rho$.`, r`\rho^{2} = ${2 * a}\rho\cos\phi \;\Rightarrow\; \rho = ${2 * a}\cos\phi`, {
          prompt: r`¿Cuál es la ecuación esférica $\rho = g(\phi)$ de la esfera?`,
          answer: ans.expr(rad, { vars: ['phi'] }),
        }),
        step(r`Como $\rho \ge 0$, se necesita $\cos\phi \ge 0$, y por simetría alrededor del eje $z$ se da la vuelta completa.`, r`0 \le \phi \le \frac{\pi}{2}, \qquad 0 \le \theta \le 2\pi`),
      ],
    };
  }
  const g = level >= 2 && rng.bool(0.5) ? coneRegion(rng, level) : ballRegion(rng, level);
  return {
    variant: 'plantear-limites',
    statement: r`El sólido $E$ está ${g.desc}. Descríbelo en coordenadas esféricas: $$a \le \rho \le b, \quad c \le \phi \le d, \quad 0 \le \theta \le \alpha$$ ($\phi$ se mide desde el eje $z$ positivo).`,
    answer: ans.multi([
      [r`$(a, b)$`, ans.tuple([`${g.r0}`, `${g.r1}`])],
      [r`$(c, d)$`, ans.tuple([angEx(g.p0.f), angEx(g.p1.f)])],
      [r`$\alpha$`, ans.exact(angEx(g.t1))],
    ]),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`$x^{2} + y^{2} + z^{2} = \rho^{2}$. El plano $xy$ es $\phi = \frac{\pi}{2}$.`,
      r`El ángulo $\theta$ es el mismo de las coordenadas polares; las condiciones sobre $x$ y $y$ lo determinan.`,
    ],
    solution: [
      step(r`La distancia al origen llega hasta la esfera exterior; el valor $a$ es $${g.r0}$.`, r`${g.r0} \le \rho \le ${g.r1}`, { prompt: r`¿Cuál es el valor máximo de $\rho$?`, answer: ans.num(g.r1) }),
      step(
        'cone' in g
          ? r`El cono forma un ángulo constante con el eje $z$: en su semiplano, $\tan\phi = \frac{\sqrt{x^{2} + y^{2}}}{z}$, así que $\phi = ${angTex((g as { cone: (typeof CONE)[number] }).cone.phi.f)}$.`
          : r`Mide $\phi$ desde el eje $z$ positivo: arriba del plano $xy$ va de $0$ a $\frac{\pi}{2}$; abajo, de $\frac{\pi}{2}$ a $\pi$; la esfera completa, de $0$ a $\pi$.`,
        r`${angTex(g.p0.f)} \le \phi \le ${angTex(g.p1.f)}`,
      ),
      step(r`La condición sobre $x$ y $y$ (o su ausencia) da el ángulo $\theta$.`, r`0 \le \theta \le ${angTex(g.t1)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar en bolas, cascarones y sectores                        */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const f = integrand(rng, level, ['uno', 'cos', 'sen2']);
  // ∫z sobre una bola completa es 0: con z se usa media bola.
  const g = ballRegion(rng, level, f.ang === 'cos');
  const s = solve(g, f);
  const volume = f.sph === '1';
  return {
    variant: 'evaluar',
    statement: volume
      ? r`Calcula, con coordenadas esféricas, el volumen del sólido $E$ que está ${g.desc}. Da el valor exacto.`
      : r`Calcula $\displaystyle\iiint_E ${f.rect}\,dV$, donde $E$ está ${g.desc}. Usa coordenadas esféricas y da el valor exacto.`,
    answer: valAns(s.terms, true),
    oracle: oracleOf(g, f),
    seconds: level === 1 ? 130 : 180,
    hints: [HINT_DV, r`$\rho$ va de $${g.r0}$ a $${g.r1}$; decide $\phi$ y $\theta$ por las condiciones del enunciado.`],
    solution: [step(r`El integrando en esféricas es $${f.sph}$ y $dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$.`, s.setup), ...s.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: conos                                                          */
/* -------------------------------------------------------------------------- */

function cono(rng: Rng, level: Level): Problem {
  const g = coneRegion(rng, level);
  const f = integrand(rng, level === 3 ? 2 : level, ['uno']);
  const s = solve(g, f);
  const volume = f.sph === '1';
  const terms = s.terms;
  return {
    variant: 'cono',
    statement: volume
      ? r`Calcula el volumen del sólido $E$ que está ${g.desc}. Da el valor exacto.`
      : r`Calcula $\displaystyle\iiint_E ${f.rect}\,dV$, donde $E$ está ${g.desc}. Da el valor exacto.`,
    figure: coneFigure(g.r1, g.cone.expr),
    answer: valAns(terms, true),
    oracle: oracleOf(g, f),
    seconds: level === 1 ? 160 : 200,
    hints: [
      r`El cono es una superficie de $\phi$ constante: halla ese ángulo con $\tan\phi = \frac{\sqrt{x^{2} + y^{2}}}{z}$.`,
      HINT_DV,
    ],
    solution: [
      step(
        r`El cono $${g.cone.tex}$ es $\phi = ${angTex(g.cone.phi.f)}$. La región ${g.below ? 'bajo el cono y sobre el plano $xy$' : 'sobre el cono'} usa $${angTex(g.p0.f)} \le \phi \le ${angTex(g.p1.f)}$ con $0 \le \rho \le ${g.r1}$.`,
        s.setup,
      ),
      ...s.steps,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: convertir desde rectangulares                                  */
/* -------------------------------------------------------------------------- */

function desdeRect(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 3);
  const th = level === 1 ? rng.pick(THETAS.slice(1)) : rng.pick(THETAS);
  const g: Region = { r0: 0, r1: R, p0: PHI_0, p1: PHI_90, t1: th.t1, desc: '' };
  const f = integrand(rng, level, level === 1 ? ['uno'] : ['uno', 'cos', 'sen2']);
  const full = level === 3 && f.ang !== 'cos' && rng.bool(0.4);
  if (full) g.p1 = PHI_180;
  const s = solve(g, f);
  const root = r`\sqrt{${R * R} - x^{2}}`;
  const top = r`\sqrt{${R * R} - x^{2} - y^{2}}`;
  const xLo = th.t1.equals(F(1, 2)) ? '0' : `${-R}`;
  const yLo = th.t1.equals(2) ? `-${root}` : '0';
  const zLo = full ? `-${top}` : '0';
  return {
    variant: 'desde-rectangulares',
    statement: r`Calcula convirtiendo a coordenadas esféricas y da el valor exacto: $$\int_{${xLo}}^{${R}}\int_{${yLo}}^{${root}}\int_{${zLo}}^{${top}} ${f.rect}\,dz\,dy\,dx$$`,
    answer: valAns(s.terms, true),
    oracle: oracleOf(g, f),
    seconds: level === 1 ? 200 : 240,
    hints: [r`Los límites con raíces describen parte de una bola de radio $${R}$.`, HINT_DV],
    solution: [
      step(
        r`El límite de $z$ es la esfera $x^{2} + y^{2} + z^{2} = ${R * R}$. La sombra da $0 \le \theta \le ${angTex(th.t1)}$ y ${full ? r`$z$ toma ambos signos, así que $0 \le \phi \le \pi$` : r`como $z \ge 0$, $0 \le \phi \le \frac{\pi}{2}$`}.`,
        r`0 \le \rho \le ${R}, \quad 0 \le \phi \le ${angTex(g.p1.f)}, \quad 0 \le \theta \le ${angTex(th.t1)}`,
      ),
      step(r`Convierte integrando y volumen: el integrando es $${f.sph}$.`, s.setup),
      ...s.steps,
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/triples-esfericas',
  lesson: {
    intro: r`Las coordenadas esféricas describen un punto por su distancia al origen $\rho$, el giro $\theta$ y el ángulo $\phi$ que forma con el eje $z$ positivo. Son ideales para esferas y conos. Su elemento de volumen es $dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$.`,
    visual: {
      text: r`Piensa en un globo terráqueo. \rojo{$\rho$} es qué tan lejos estás del centro, \azul{$\theta$} la longitud (cuánto giras) y \verde{$\phi$} cuánto te inclinas desde el polo norte. En la figura, el cono fija un valor de \verde{$\phi$} y la esfera fija un valor de \rojo{$\rho$}: el sólido entre ambos tiene límites constantes, justo lo que las esféricas hacen fácil.`,
      figures: [
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 2.2],
            surfaces: [
              { expr: 'sqrt(x^2 + y^2)', color: 'verde' },
              { expr: 'sqrt(4 - x^2 - y^2)', color: 'azul' },
            ],
            vectors: [{ from: [0, 0, 0], to: [0.8, 0, 1.8], color: 'rojo', label: r`\rho` }],
            alt: 'Cono verde con el vértice en el origen, tapado por un casquete esférico azul, y una flecha roja que sale del origen.',
          }),
          caption: r`Cono: \verde{$\phi = \pi/4$}. Casquete: \rojo{$\rho = 2$}.`,
        },
        {
          figure: graph({
            x: [-2.3, 2.3],
            y: [-0.3, 2.3],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1.414, 1.414], color: 'verde' },
              { from: [0, 0], to: [-1.414, 1.414], color: 'verde' },
            ],
            parametric: [{ x: '2cos(t)', y: '2sin(t)', t: [0.7854, 2.3562], color: 'azul' }],
            arcs: [{ cx: 0, cy: 0, r: 0.6, from: 0.7854, to: 1.5708, color: 'rojo', label: r`\phi` }],
            alt: 'Corte vertical del sólido: un sector circular entre dos rectas verdes, cerrado por un arco azul, con el ángulo phi marcado desde el eje vertical.',
          }),
          caption: r`En el corte vertical se ve que \rojo{$\phi$} se mide desde el eje $z$.`,
        },
      ],
    },
    auditory: {
      script:
        'Imagina un satélite alrededor de la Tierra. Para ubicarlo dices a qué distancia está del centro, hacia qué lado del planeta gira y qué tan lejos está del polo norte. Eso son las coordenadas esféricas. ' +
        'La distancia al centro se llama ro. El giro es teta. Y la inclinación desde el polo norte es fi, que va desde cero hasta pi. ' +
        'Cuando calcules un volumen, no olvides que los pedacitos cambian de tamaño: son mayores lejos del centro y menores cerca de los polos. Por eso el elemento de volumen lleva ro al cuadrado por el seno de fi. ' +
        'Usa esféricas cuando veas esferas o conos, o la suma de los tres cuadrados. Los límites suelen quedar constantes y la integral se separa en tres partes sencillas.',
      mnemonic: 'Ro cuadrada seno de fi: la llave de las esféricas.',
      selfTalk: '¿Por qué el cono que sale del origen se describe con un solo valor del ángulo fi?',
    },
    reading: {
      text: r`**Cambio a esféricas.** Con
$$x = \rho\sen\phi\cos\theta,\quad y = \rho\sen\phi\sen\theta,\quad z = \rho\cos\phi$$
donde $\rho \ge 0$, $0 \le \theta \le 2\pi$ y $0 \le \phi \le \pi$, se tiene $dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$.

**Procedimiento.**

1. Dibuja el sólido y, si hace falta, un corte vertical.
2. Halla los límites de $\rho$ (siguiendo un rayo desde el origen: dónde entra al sólido y dónde sale), de $\phi$ y de $\theta$.
3. Convierte el integrando: $x^{2} + y^{2} + z^{2} = \rho^{2}$, $x^{2} + y^{2} = \rho^{2}\sen^{2}\phi$.
4. Multiplica por $\rho^{2}\sen\phi$ e integra.

**Notas.**

- Si los límites son constantes y el integrando se factoriza, la integral triple es un producto de tres integrales simples.
- El cono $z = \sqrt{x^{2} + y^{2}}$ es $\phi = \pi/4$; el plano $xy$ es $\phi = \pi/2$.
- La esfera $x^{2} + y^{2} + (z - a)^{2} = a^{2}$ es $\rho = 2a\cos\phi$.`,
      terms: [
        { term: 'Coordenadas esféricas', def: r`Terna $(\rho, \theta, \phi)$: distancia al origen, giro y ángulo desde el eje $z$.` },
        { term: 'Elemento de volumen', def: r`$dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$.` },
      ],
    },
    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para abrir o cerrar el cono en el corte vertical de una bola de radio $2$. Antes de mover, **predice** qué volumen tendrá el sólido sobre el cono cuando $a = \pi/2$. Luego calcula a mano $2\pi\cdot\frac{8}{3}\cdot(1 - \cos a)$ para $a = \pi/3$ y compara con la lectura.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: Math.PI / 12, max: Math.PI, step: Math.PI / 12, value: Math.PI / 4 }],
        graph: graph({
          x: [-2.4, 2.4],
          y: [-2.4, 2.4],
          equalAspect: true,
          parametric: [
            { x: '2cos(t)', y: '2sin(t)', t: [0, 6.2832], color: 'gris' },
            { x: '2sin(a*t)', y: '2cos(a*t)', t: [-1, 1], color: 'azul' },
          ],
          segments: [
            { from: [0, 0], to: ['2sin(a)', '2cos(a)'], color: 'verde' },
            { from: [0, 0], to: ['-2sin(a)', '2cos(a)'], color: 'verde' },
          ],
          alt: 'Circunferencia gris de radio dos con un sector limitado por dos radios verdes que se abren desde el eje vertical, y su arco azul.',
        }),
        readouts: [
          { label: r`Ángulo $a$ (radianes)`, expr: 'a', decimals: 2 },
          { label: r`Volumen $\frac{16\pi}{3}(1 - \cos a)$`, expr: '16pi/3*(1 - cos(a))', decimals: 2 },
        ],
        prompt: r`El sector girado alrededor del eje vertical es el sólido. ¿Cuándo llega a ser toda la bola?`,
      },
    },
    formulas: [
      r`x = \rho\sen\phi\cos\theta,\ y = \rho\sen\phi\sen\theta,\ z = \rho\cos\phi`,
      r`dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta`,
    ],
    mistakes: [
      { wrong: r`$dV = \rho^{2}\,d\rho\,d\phi\,d\theta$`, right: r`$dV = \rho^{2}\sen\phi\,d\rho\,d\phi\,d\theta$`, why: r`Cerca del eje $z$ las cajitas se achican; eso lo mide $\sen\phi$.` },
      { wrong: r`$0 \le \phi \le 2\pi$`, right: r`$0 \le \phi \le \pi$`, why: r`$\phi$ va del polo norte al polo sur; $\theta$ es quien da la vuelta.` },
      { wrong: r`Para la esfera de radio $3$: $0 \le \rho \le 9$`, right: r`$0 \le \rho \le 3$`, why: r`$x^{2} + y^{2} + z^{2} = \rho^{2}$: hay que sacar la raíz.` },
    ],
    realWorld: r`Se usan para calcular masas y campos gravitacionales de planetas y para describir la radiación de una antena.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'evaluar') return evaluar(rng, level);
    if (v === 'cono') return cono(rng, level);
    if (v === 'desde-rectangulares') return desdeRect(rng, level);
    return plantear(rng, level);
  },
});
