/**
 * Curvatura y vectores unitarios tangente, normal y binormal.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, diff, toExpr, Frac, isPerfectSquare } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { BR, type F3, f3, vCross, vNorm2, vScale, vTex, vExpr, exactRoot, angTex, sumSqTex, monoTex, monoExpr } from './_funciones-vectoriales';

const VARIANTS = ['curvatura', 'unitarios', 'binormal'] as const;
type Variant = (typeof VARIANTS)[number];

interface Curve {
  tex: string[];
  expr: string[];
  d1Tex: string[];
  d2Tex: string[];
  /** Valores en t0. */
  v: F3;
  a: F3;
  t0: { expr: string; tex: string; value: number };
}

const PERMS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

interface Part {
  tex: (s: number) => string;
  expr: (s: number) => string;
  d1: (s: number) => string;
  d2: (s: number) => string;
  v: number;
  a: number;
}

/** Permuta las coordenadas y cambia signos al azar. */
function arrange(rng: Rng, parts: Part[], t0: Curve['t0']): Curve {
  const perm = rng.pick(PERMS);
  const signs = [rng.sign(), rng.sign(), rng.sign()];
  const chosen = perm.map((i) => parts[i]!);
  return {
    tex: chosen.map((p, i) => p.tex(signs[i]!)),
    expr: chosen.map((p, i) => p.expr(signs[i]!)),
    d1Tex: chosen.map((p, i) => p.d1(signs[i]!)),
    d2Tex: chosen.map((p, i) => p.d2(signs[i]!)),
    v: f3(...(chosen.map((p, i) => p.v * signs[i]!) as [number, number, number])),
    a: f3(...(chosen.map((p, i) => p.a * signs[i]!) as [number, number, number])),
    t0,
  };
}

/** Monomio c·t^n como componente. */
function mono(c: number, n: number, t: number): Part {
  return {
    tex: (s) => monoTex(s * c, n),
    expr: (s) => monoExpr(s * c, n),
    d1: (s) => monoTex(s * c * n, n - 1),
    d2: (s) => (n === 1 ? '0' : monoTex(s * c * n * (n - 1), n - 2)),
    v: c * n * t ** (n - 1),
    a: n === 1 ? 0 : c * n * (n - 1) * t ** (n - 2),
  };
}

const tInfo = (t: number): Curve['t0'] => ({ expr: `${t}`, tex: `${t}`, value: t });

/** k⟨3t, 3t², 2t³⟩: rapidez 3k(1 + 2t²), así que T, N y B son racionales. */
function twisted(rng: Rng, k: number, t: number): Curve {
  return arrange(rng, [mono(3 * k, 1, t), mono(3 * k, 2, t), mono(2 * k, 3, t)], tInfo(t));
}

/** Hélice ⟨R cos t, R sen t, c t⟩ en t0 = q·π/2. */
function helix(rng: Rng, R: number, c: number, q: number): Curve {
  const cs = [1, 0, -1, 0][q % 4]!;
  const sn = [0, 1, 0, -1][q % 4]!;
  const cosP: Part = {
    tex: (s) => fmt.coef(s * R, r`\cos t`),
    expr: (s) => ex.coef(s * R, 'cos(t)'),
    d1: (s) => fmt.coef(-s * R, r`\sen t`),
    d2: (s) => fmt.coef(-s * R, r`\cos t`),
    v: -R * sn,
    a: -R * cs,
  };
  const senP: Part = {
    tex: (s) => fmt.coef(s * R, r`\sen t`),
    expr: (s) => ex.coef(s * R, 'sen(t)'),
    d1: (s) => fmt.coef(s * R, r`\cos t`),
    d2: (s) => fmt.coef(-s * R, r`\sen t`),
    v: R * cs,
    a: -R * sn,
  };
  const t0 = q === 0 ? tInfo(0) : { expr: ex.pi(q, 2), tex: fmt.pi(q, 2), value: (q * Math.PI) / 2 };
  return arrange(rng, [cosP, senP, mono(c, 1, 0)], t0);
}

const TRIPLES: [number, number][] = [
  [3, 4],
  [4, 3],
  [6, 8],
  [8, 6],
  [5, 12],
  [12, 5],
  [8, 15],
];

/* -------------------------------------------------------------------------- */
/*  Oráculos independientes (derivadas simbólicas)                             */
/* -------------------------------------------------------------------------- */

interface Exprs {
  T: string[];
  N: string[];
  B: string[];
  kappa: string;
}

function oracleExprs(c: Curve): Exprs {
  const d1 = c.expr.map((e) => `(${toExpr(diff(e, 't'))})`);
  const d2 = d1.map((e) => `(${toExpr(diff(e, 't'))})`);
  const cr = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    return `(${d1[j]}*${d2[k]} - ${d1[k]}*${d2[j]})`;
  });
  const n1 = `sqrt(${d1.map((e) => `${e}^2`).join(' + ')})`;
  const nc = `sqrt(${cr.map((e) => `${e}^2`).join(' + ')})`;
  const T = d1.map((e) => `(${e}/${n1})`);
  const B = cr.map((e) => `(${e}/${nc})`);
  const N = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    return `(${B[j]}*${T[k]} - ${B[k]}*${T[j]})`;
  });
  return { T, N, B, kappa: `${nc}/(${n1})^3` };
}

const valueOracle = (expr: string, c: Curve, component: number, part?: number): Oracle => ({
  kind: 'value',
  expr,
  at: { t: c.t0.value },
  component,
  ...(part === undefined ? {} : { part }),
});

/* -------------------------------------------------------------------------- */
/*  Pasos comunes                                                              */
/* -------------------------------------------------------------------------- */

const rDef = (c: Curve): string => r`${BR}(t) = ${angTex(c.tex)}`;

function derivSteps(c: Curve): SolutionStep[] {
  return [
    step(r`Deriva dos veces.`, r`${BR}'(t) = ${angTex(c.d1Tex)}, \qquad ${BR}''(t) = ${angTex(c.d2Tex)}`),
    step(r`Evalúa en $t = ${c.t0.tex}$ antes de operar: así trabajas solo con números.`, r`${BR}'(${c.t0.tex}) = ${vTex(c.v)}, \qquad ${BR}''(${c.t0.tex}) = ${vTex(c.a)}`, {
      prompt: r`Escribe $${BR}'(${c.t0.tex})$.`,
      answer: ans.vector(vExpr(c.v)),
    }),
  ];
}

const speedOf = (c: Curve): Frac => exactRoot(vNorm2(c.v));

function crossStep(c: Curve): SolutionStep {
  const cr = vCross(c.v, c.a);
  return step(r`Calcula el producto cruz $${BR}' \times ${BR}''$ en ese instante.`, r`${BR}' \times ${BR}'' = ${vTex(cr)}`, {
    prompt: r`Calcula $${BR}'(${c.t0.tex}) \times ${BR}''(${c.t0.tex})$.`,
    answer: ans.vector(vExpr(cr)),
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: curvatura                                                      */
/* -------------------------------------------------------------------------- */

function curvaturaCurve(rng: Rng, level: Level): Curve {
  if (level === 1) {
    if (rng.bool(0.6)) {
      const [R, c] = rng.pick(TRIPLES);
      return helix(rng, R, c, rng.int(0, 3));
    }
    const a = rng.int(1, 6);
    const h = rng.int(1, 6);
    const flat: Part = { tex: () => `${h}`, expr: () => `${h}`, d1: () => '0', d2: () => '0', v: 0, a: 0 };
    return arrange(rng, [mono(1, 1, 0), mono(a, 2, 0), flat], tInfo(0));
  }
  if (level === 2) {
    if (rng.bool()) return twisted(rng, rng.int(1, 3), rng.pick([0, 1, -1]));
    return helix(rng, rng.int(1, 7), rng.int(1, 6), rng.int(0, 3));
  }
  const a = rng.int(1, 3);
  const b = rng.int(1, 3);
  const t = rng.pick([1, -1]);
  return arrange(rng, [mono(rng.int(1, 3), 1, t), mono(a, 2, t), mono(b, 3, t)], tInfo(t));
}

function curvatura(rng: Rng, level: Level): Problem {
  const c = curvaturaCurve(rng, level);
  const cr = vCross(c.v, c.a);
  const s2 = vNorm2(c.v);
  const n2 = vNorm2(cr);
  // κ² = n2 / s2³
  const k2 = n2.div(s2.mul(s2).mul(s2));
  const rational = isPerfectSquare(k2.n) && isPerfectSquare(k2.d);
  const exprK = ex.sqrtFrac(k2.n, k2.d);
  const texK = fmt.sqrtFrac(k2.n, k2.d);
  const answer: SimpleAnswer = rational ? ans.frac(exactRoot(k2)) : ans.exact(exprK);
  const speedTex = fmt.sqrt(s2.toNumber());
  const crossNormTex = fmt.sqrt(n2.toNumber());

  const traps: { answer: string; message: string }[] = [];
  const noCube = n2.div(s2);
  if (!noCube.equals(k2)) {
    traps.push({
      answer: ex.sqrtFrac(noCube.n, noCube.d),
      message: r`El denominador es la rapidez **al cubo**, $|${BR}'|^{3}$, no la rapidez sin exponente.`,
    });
  }

  return {
    variant: 'curvatura',
    statement: r`Calcula la curvatura $\kappa$ de la curva $${rDef(c)}$ en $t = ${c.t0.tex}$. Da el valor exacto.`,
    answer,
    oracle: { kind: 'value', expr: oracleExprs(c).kappa, at: { t: c.t0.value } },
    traps,
    seconds: level === 1 ? 110 : level === 2 ? 150 : 180,
    hints: [r`Usa $\kappa = \dfrac{|${BR}' \times ${BR}''|}{|${BR}'|^{3}}$.`, r`Evalúa las derivadas en el punto antes de hacer el producto cruz.`],
    solution: [
      ...derivSteps(c),
      crossStep(c),
      step(r`Calcula las dos magnitudes.`, r`|${BR}' \times ${BR}''| = \sqrt{${sumSqTex(cr)}} = ${crossNormTex}, \qquad |${BR}'| = \sqrt{${sumSqTex(c.v)}} = ${speedTex}`),
      step(r`Sustituye en la fórmula de la curvatura y simplifica.`, r`\kappa = \frac{${crossNormTex}}{\left(${speedTex}\right)^{3}} = ${texK}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: T, N y B                                                  */
/* -------------------------------------------------------------------------- */

function frameCurve(rng: Rng, level: Level): Curve {
  if (level === 1) {
    const [R, c] = rng.pick(TRIPLES);
    return helix(rng, R, c, rng.pick([0, 0, 1, 2, 3]));
  }
  if (level === 2) {
    if (rng.bool(0.4)) {
      const [R, c] = rng.pick(TRIPLES);
      return helix(rng, R, c, rng.int(1, 3));
    }
    return twisted(rng, rng.int(1, 3), rng.pick([0, 1, -1]));
  }
  return twisted(rng, rng.int(1, 3), rng.pick([1, -1, 2, -2]));
}

interface Frame {
  T: F3;
  N: F3;
  B: F3;
  cr: F3;
  speed: Frac;
  crNorm: Frac;
}

function frameOf(c: Curve): Frame {
  const speed = speedOf(c);
  const cr = vCross(c.v, c.a);
  const crNorm = exactRoot(vNorm2(cr));
  const T = vScale(speed.inv(), c.v);
  const B = vScale(crNorm.inv(), cr);
  return { T, B, N: vCross(B, T), cr, speed, crNorm };
}

function tStep(c: Curve, f: Frame): SolutionStep {
  return step(
    r`El tangente unitario es la derivada dividida entre su magnitud, $|${BR}'| = ${f.speed.toLatex()}$.`,
    r`\mathbf{T} = \frac{${BR}'}{|${BR}'|} = ${vTex(f.T)}`,
    { prompt: r`¿Cuánto vale $|${BR}'(${c.t0.tex})|$?`, answer: ans.frac(f.speed) },
  );
}

const bStep = (f: Frame): SolutionStep =>
  step(r`El binormal es el producto cruz dividido entre su magnitud, $|${BR}' \times ${BR}''| = ${f.crNorm.toLatex()}$.`, r`\mathbf{B} = \frac{${BR}' \times ${BR}''}{|${BR}' \times ${BR}''|} = ${vTex(f.B)}`);

function unitarios(rng: Rng, level: Level): Problem {
  const c = frameCurve(rng, level);
  const f = frameOf(c);
  const E = oracleExprs(c);
  return {
    variant: 'unitarios',
    statement: r`Para la curva $${rDef(c)}$, halla el tangente unitario $\mathbf{T}$ y el normal principal unitario $\mathbf{N}$ en $t = ${c.t0.tex}$.`,
    answer: ans.multi([
      [r`$\mathbf{T}(${c.t0.tex})$`, ans.vector(vExpr(f.T))],
      [r`$\mathbf{N}(${c.t0.tex})$`, ans.vector(vExpr(f.N))],
    ]),
    oracle: [0, 1, 2].flatMap((i) => [valueOracle(E.T[i]!, c, i, 0), valueOracle(E.N[i]!, c, i, 1)]),
    seconds: level === 1 ? 180 : 240,
    hints: [
      r`$\mathbf{T} = ${BR}'/|${BR}'|$.`,
      r`Para $\mathbf{N}$ puedes calcular $\mathbf{B}$ con $${BR}' \times ${BR}''$ y luego usar $\mathbf{N} = \mathbf{B} \times \mathbf{T}$. (No basta normalizar $${BR}''$, que en general tiene parte tangencial.)`,
    ],
    solution: [
      ...derivSteps(c),
      tStep(c, f),
      crossStep(c),
      bStep(f),
      step(r`Los tres vectores forman una base ortonormal orientada, así que $\mathbf{N} = \mathbf{B} \times \mathbf{T}$.`, r`\mathbf{N} = \mathbf{B} \times \mathbf{T} = ${vTex(f.N)}`),
    ],
  };
}

function binormal(rng: Rng, level: Level): Problem {
  const c = frameCurve(rng, level);
  const f = frameOf(c);
  const E = oracleExprs(c);
  const flipped = vScale(-1, f.B);
  return {
    variant: 'binormal',
    statement: r`Halla el vector binormal unitario $\mathbf{B}$ de la curva $${rDef(c)}$ en $t = ${c.t0.tex}$.`,
    answer: ans.vector(vExpr(f.B)),
    oracle: [0, 1, 2].map((i) => valueOracle(E.B[i]!, c, i)),
    traps: [
      { answer: vExpr(flipped), message: r`El orden importa: es $${BR}' \times ${BR}''$, no $${BR}'' \times ${BR}'$.` },
      { answer: vExpr(f.cr), message: r`Ese vector tiene la dirección correcta pero no es unitario: divídelo entre su magnitud.` },
    ].filter((t) => t.answer.join() !== vExpr(f.B).join()),
    seconds: level === 1 ? 140 : 170,
    hints: [r`$\mathbf{B} = \mathbf{T} \times \mathbf{N}$, y tiene la misma dirección que $${BR}' \times ${BR}''$.`, r`Evalúa las derivadas en el punto y normaliza el producto cruz.`],
    solution: [...derivSteps(c), crossStep(c), bStep(f)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/curvatura',

  lesson: {
    intro: r`La **curvatura** $\kappa$ mide qué tan rápido cambia de dirección una curva: una recta tiene curvatura cero y una circunferencia pequeña tiene mucha. En cada punto de una curva se colocan tres vectores unitarios perpendiculares: el **tangente** $\mathbf{T}$, el **normal** $\mathbf{N}$ y el **binormal** $\mathbf{B}$.`,

    visual: {
      text: r`En la hélice \morado{morada} mira los tres vectores del punto rojo: \azul{$\mathbf{T}$} apunta hacia donde avanzas, \verde{$\mathbf{N}$} apunta hacia donde la curva está doblando (aquí, hacia el eje) y \naranja{$\mathbf{B}$} sale del plano de los otros dos.

$$\azul{\mathbf{T}} = \frac{${BR}'}{|${BR}'|}, \qquad \naranja{\mathbf{B}} = \frac{${BR}' \times ${BR}''}{|${BR}' \times ${BR}''|}, \qquad \verde{\mathbf{N}} = \naranja{\mathbf{B}} \times \azul{\mathbf{T}}$$

En la segunda figura, la circunferencia \rojo{roja} es la que mejor «abraza» a la parábola en su vértice: su radio es $1/\kappa$.`,
      figures: [
        {
          figure: space({
            x: [-2.5, 2.5],
            y: [-2.5, 2.5],
            z: [-0.5, 3],
            curves: [{ x: '2*cos(t)', y: '2*sin(t)', z: 't/3', t: [-1, 5], color: 'morado' }],
            vectors: [
              { from: [2, 0, 0], to: [2, 0.986, 0.164], color: 'azul', label: r`\mathbf{T}` },
              { from: [2, 0, 0], to: [1, 0, 0], color: 'verde', label: r`\mathbf{N}` },
              { from: [2, 0, 0], to: [2, -0.164, 0.986], color: 'naranja', label: r`\mathbf{B}` },
            ],
            points: [{ at: [2, 0, 0], color: 'rojo' }],
            alt: 'Hélice morada con tres vectores unitarios perpendiculares en un punto: tangente azul, normal verde que apunta al eje y binormal naranja.',
          }),
          caption: r`Tres vectores unitarios perpendiculares entre sí que viajan con el punto.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-0.5, 3],
            equalAspect: true,
            fns: [{ expr: 'x^2/2', color: 'azul' }],
            parametric: [{ x: 'cos(t)', y: '1 + sin(t)', t: [0, 6.2832], color: 'rojo', dashed: true }],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            alt: 'Parábola azul y una circunferencia roja punteada de radio uno que se ajusta a ella en el vértice.',
          }),
          caption: r`En el vértice de $y = x^{2}/2$ la curvatura es $1$: la circunferencia tiene radio $1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que vas en bicicleta por un camino. En las rectas casi no mueves el manubrio; en una curva cerrada lo giras mucho. La curvatura mide justo eso, cuánto hay que girar por cada metro recorrido. ' +
        'Una vuelta pequeña tiene curvatura grande; una vuelta enorme tiene curvatura pequeña. En un círculo la curvatura es uno entre el radio. ' +
        'Ahora piensa en tres flechas de tamaño uno que viajan contigo. La primera, la tangente, apunta hacia adelante. La segunda, la normal, apunta hacia el lado al que estás girando. La tercera, la binormal, sale perpendicular a las dos, como un asta de bandera sobre tu manubrio. ' +
        'Para calcular la curvatura, cruza la primera derivada con la segunda, mide ese vector y divídelo entre la rapidez elevada al cubo.',
      mnemonic: 'Cruz arriba, rapidez al cubo abajo.',
      selfTalk: '¿Por qué una circunferencia grande tiene menos curvatura que una pequeña, y cuánto vale la curvatura de una recta?',
    },

    reading: {
      text: r`**Definiciones.** Sea $${BR}$ dos veces derivable con $${BR}' \neq \mathbf{0}$. El tangente unitario es $\mathbf{T} = ${BR}'/|${BR}'|$ y la curvatura es
$$\kappa = \left|\frac{d\mathbf{T}}{ds}\right| = \frac{|\mathbf{T}'(t)|}{|${BR}'(t)|} = \frac{|${BR}'(t) \times ${BR}''(t)|}{|${BR}'(t)|^{3}}.$$
Si $\mathbf{T}'(t) \neq \mathbf{0}$, el normal principal es $\mathbf{N} = \mathbf{T}'/|\mathbf{T}'|$ y el binormal es $\mathbf{B} = \mathbf{T} \times \mathbf{N}$.

**Procedimiento práctico en un punto.**

1. Calcula $${BR}'$ y $${BR}''$ y evalúa en el punto.
2. $\mathbf{T} = ${BR}'/|${BR}'|$.
3. $\mathbf{B} = (${BR}' \times ${BR}'')/|${BR}' \times ${BR}''|$.
4. $\mathbf{N} = \mathbf{B} \times \mathbf{T}$.

**Notas.**

- Una circunferencia de radio $R$ tiene $\kappa = 1/R$; una recta, $\kappa = 0$.
- Para $y = f(x)$: $\kappa = \dfrac{|f''(x)|}{\left(1 + f'(x)^{2}\right)^{3/2}}$.
- El **radio de curvatura** es $\rho = 1/\kappa$.
- $\mathbf{N}$ y $\mathbf{B}$ no están definidos donde $\kappa = 0$.`,
      terms: [
        { term: 'Curvatura', def: r`Rapidez con que cambia la dirección por unidad de longitud recorrida.` },
        { term: 'Normal principal', def: r`Vector unitario perpendicular a $\mathbf{T}$ que apunta hacia donde dobla la curva.` },
        { term: 'Binormal', def: r`Vector unitario $\mathbf{T} \times \mathbf{N}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la parábola $y = a x^{2}$ y la circunferencia que la abraza en el origen. Antes de mover $a$, **predice**: si la parábola se cierra (crece $a$), ¿la circunferencia crece o se encoge? Comprueba con el deslizador. Después calcula a mano $\kappa(0)$ con $${BR}(t) = \langle t,\ a t^{2},\ 0\rangle$ y compara con el radio mostrado.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.25, max: 2, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [-3, 3],
          y: [-0.5, 4.5],
          equalAspect: true,
          fns: [{ expr: 'a*x^2', color: 'azul' }],
          parametric: [{ x: 'cos(t)/(2a)', y: '1/(2a) + sin(t)/(2a)', t: [0, 6.2832], color: 'rojo', dashed: true }],
          alt: 'Parábola azul que se abre o se cierra, con la circunferencia roja que mejor se ajusta a ella en el origen.',
        }),
        readouts: [
          { label: r`Curvatura en el origen $2a$`, expr: '2a', decimals: 2 },
          { label: r`Radio $1/\kappa$`, expr: '1/(2a)', decimals: 2 },
        ],
        prompt: r`Más curvatura significa una circunferencia más \rojo{pequeña}.`,
      },
    },

    formulas: [
      r`\kappa = \frac{|\mathbf{r}' \times \mathbf{r}''|}{|\mathbf{r}'|^{3}}`,
      r`\mathbf{T} = \frac{\mathbf{r}'}{|\mathbf{r}'|}`,
      r`\mathbf{B} = \frac{\mathbf{r}' \times \mathbf{r}''}{|\mathbf{r}' \times \mathbf{r}''|}`,
      r`\mathbf{N} = \mathbf{B} \times \mathbf{T}`,
    ],

    mistakes: [
      {
        wrong: r`$\kappa = \dfrac{|${BR}' \times ${BR}''|}{|${BR}'|}$`,
        right: r`$\kappa = \dfrac{|${BR}' \times ${BR}''|}{|${BR}'|^{3}}$`,
        why: r`El exponente tres compensa que $${BR}'$ y $${BR}''$ dependen de la rapidez con que se recorre la curva.`,
      },
      {
        wrong: r`$\mathbf{N} = ${BR}''/|${BR}''|$`,
        right: r`$\mathbf{N} = \mathbf{T}'/|\mathbf{T}'|$, o bien $\mathbf{B} \times \mathbf{T}$`,
        why: r`$${BR}''$ suele tener una parte en la dirección de $\mathbf{T}$, así que en general no es perpendicular a la curva.`,
      },
      {
        wrong: r`$\mathbf{B} = \mathbf{N} \times \mathbf{T}$`,
        right: r`$\mathbf{B} = \mathbf{T} \times \mathbf{N}$`,
        why: r`El producto cruz no es conmutativo: cambiar el orden cambia el signo.`,
      },
    ],

    realWorld: r`Ingenieros de carreteras y de montañas rusas limitan la curvatura para que el giro no sea demasiado brusco.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'unitarios':
        return unitarios(rng, level);
      case 'binormal':
        return binormal(rng, level);
      default:
        return curvatura(rng, level);
    }
  },
});
