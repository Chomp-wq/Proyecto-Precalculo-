/**
 * Coordenadas cilíndricas y esféricas: convertir puntos y ecuaciones.
 * Convención: esféricas (ρ, θ, φ) con φ medido desde el eje z positivo.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, table, Frac, simplifySqrt } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['a-rectangulares', 'desde-rectangulares', 'ecuaciones', 'superficies'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Valores exactos c·√s y ángulos notables                                    */
/* -------------------------------------------------------------------------- */

interface Rad {
  c: Frac;
  s: number;
}

const rad = (c: Frac | number, s = 1): Rad => {
  const { coef, radicand } = simplifySqrt(s);
  const k = (c instanceof Frac ? c : Frac.of(c)).mul(coef);
  return { c: k, s: k.isZero() ? 1 : radicand };
};
const mul = (a: Rad, b: Rad): Rad => rad(a.c.mul(b.c), a.s * b.s);

function radTex(v: Rad): string {
  if (v.s === 1) return v.c.toLatex();
  const p = Math.abs(v.c.n);
  const top = `${p === 1 ? '' : p}\\sqrt{${v.s}}`;
  return `${v.c.sign() < 0 ? '-' : ''}${v.c.d === 1 ? top : `\\frac{${top}}{${v.c.d}}`}`;
}

function radExpr(v: Rad): string {
  if (v.s === 1) return v.c.toExpr();
  const p = Math.abs(v.c.n);
  const top = `${p === 1 ? '' : p}sqrt(${v.s})`;
  return `${v.c.sign() < 0 ? '-' : ''}${top}${v.c.d === 1 ? '' : `/${v.c.d}`}`;
}

/** Coseno y seno exactos de un ángulo múltiplo de 30° o de 45°. */
function cosSin(deg: number): { cos: Rad; sin: Rad } {
  const d = ((deg % 360) + 360) % 360;
  const ref = d <= 90 ? d : d <= 180 ? 180 - d : d <= 270 ? d - 180 : 360 - d;
  const half = Frac.of(1, 2);
  const table_: Record<number, [Rad, Rad]> = {
    0: [rad(1), rad(0)],
    30: [rad(half, 3), rad(half)],
    45: [rad(half, 2), rad(half, 2)],
    60: [rad(half), rad(half, 3)],
    90: [rad(0), rad(1)],
  };
  const [co, si] = table_[ref];
  const cosNeg = d > 90 && d < 270;
  const sinNeg = d > 180;
  return {
    cos: cosNeg ? rad(co.c.neg(), co.s) : co,
    sin: sinNeg ? rad(si.c.neg(), si.s) : si,
  };
}

const angTex = (deg: number): string => fmt.pi(deg, 180);
const angEx = (deg: number): string => ex.pi(deg, 180);

const AZIMUTHS = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
const POLARS = [30, 45, 60, 90, 120, 135, 150];

const CYL = r`(r, \theta, z)`;
const SPH = r`(\rho, \theta, \phi)`;
const RANGES_CYL = r`$r \ge 0$ y $0 \le \theta < 2\pi$`;
const RANGES_SPH = r`$\rho \ge 0$, $0 \le \theta < 2\pi$ y $0 \le \phi \le \pi$ ($\phi$ medido desde el eje $z$ positivo)`;

const pointTex = (items: string[]): string => `\\left(${items.join(', ')}\\right)`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: a rectangulares (o de esféricas a cilíndricas)                  */
/* -------------------------------------------------------------------------- */

function aRectangulares(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const th = rng.pick([30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 270, 315]);
    const radius = 2 * rng.int(1, 5);
    const z = rng.intNZ(-6, 6);
    const { cos, sin } = cosSin(th);
    const x = mul(rad(radius), cos);
    const y = mul(rad(radius), sin);
    return {
      variant: 'a-rectangulares',
      statement: r`Convierte el punto en coordenadas cilíndricas $${CYL} = ${pointTex([`${radius}`, angTex(th), `${z}`])}$ a coordenadas rectangulares $(x, y, z)$. Da valores exactos.`,
      answer: ans.tuple([radExpr(x), radExpr(y), `${z}`]),
      seconds: 80,
      hints: [r`Las cilíndricas son polares en el plano $xy$ más la altura: $x = r\cos\theta$, $y = r\,\sen\theta$, $z = z$.`],
      solution: [
        step(r`La coordenada $x$ es la proyección horizontal de $r$.`, r`x = r\cos\theta = ${radius}\cos ${angTex(th)} = ${radTex(x)}`, {
          prompt: r`¿Cuánto vale $x$?`,
          answer: ans.exact(radExpr(x)),
        }),
        step(r`La coordenada $y$ usa el seno.`, r`y = r\,\sen\theta = ${radius}\,\sen ${angTex(th)} = ${radTex(y)}`),
        step(r`La altura $z$ no cambia.`, r`(x, y, z) = ${pointTex([radTex(x), radTex(y), `${z}`])}`),
      ],
    };
  }

  const rho = 2 * rng.int(1, 5);
  const th = rng.pick(AZIMUTHS);
  const phi = rng.pick(level === 2 ? [30, 45, 60, 90, 120, 135, 150] : [30, 45, 60, 120, 135, 150]);
  const p = cosSin(phi);
  const t = cosSin(th);
  const rr = mul(rad(rho), p.sin);
  const z = mul(rad(rho), p.cos);
  const given = pointTex([`${rho}`, angTex(th), angTex(phi)]);

  if (level === 3) {
    return {
      variant: 'a-rectangulares',
      statement: r`Convierte el punto en coordenadas esféricas $${SPH} = ${given}$ a coordenadas **cilíndricas** $${CYL}$, con ${RANGES_CYL}. Aquí $\phi$ se mide desde el eje $z$ positivo. Da valores exactos.`,
      answer: ans.tuple([radExpr(rr), angEx(th), radExpr(z)]),
      seconds: 120,
      hints: [r`En el semiplano vertical que contiene al punto, $\rho$ es la hipotenusa: $r = \rho\,\sen\phi$ y $z = \rho\cos\phi$.`],
      solution: [
        step(r`La distancia al eje $z$ es el cateto opuesto al ángulo $\phi$.`, r`r = \rho\,\sen\phi = ${rho}\,\sen ${angTex(phi)} = ${radTex(rr)}`, {
          prompt: r`¿Cuánto vale $r$?`,
          answer: ans.exact(radExpr(rr)),
        }),
        step(r`La altura es el cateto junto a $\phi$. Si $\phi > \frac{\pi}{2}$ sale negativa: el punto está debajo del plano $xy$.`, r`z = \rho\cos\phi = ${rho}\cos ${angTex(phi)} = ${radTex(z)}`),
        step(r`El ángulo $\theta$ es el mismo en los dos sistemas.`, r`(r, \theta, z) = ${pointTex([radTex(rr), angTex(th), radTex(z)])}`),
      ],
    };
  }

  const x = mul(rr, t.cos);
  const y = mul(rr, t.sin);
  return {
    variant: 'a-rectangulares',
    statement: r`Convierte el punto en coordenadas esféricas $${SPH} = ${given}$ a coordenadas rectangulares $(x, y, z)$. Aquí $\phi$ se mide desde el eje $z$ positivo. Da valores exactos.`,
    answer: ans.tuple([radExpr(x), radExpr(y), radExpr(z)]),
    seconds: 130,
    hints: [
      r`Primero halla la distancia al eje $z$, $r = \rho\,\sen\phi$, y la altura $z = \rho\cos\phi$.`,
      r`Después usa polares en el plano $xy$: $x = r\cos\theta$, $y = r\,\sen\theta$.`,
    ],
    solution: [
      step(r`Empieza por la sombra del punto en el plano $xy$: su distancia al origen es $r = \rho\,\sen\phi$.`, r`r = ${rho}\,\sen ${angTex(phi)} = ${radTex(rr)}`, {
        prompt: r`¿Cuánto vale $r = \rho\,\sen\phi$?`,
        answer: ans.exact(radExpr(rr)),
      }),
      step(r`La altura se obtiene con el coseno de $\phi$.`, r`z = ${rho}\cos ${angTex(phi)} = ${radTex(z)}`),
      step(r`Ahora convierte $(r, \theta)$ como coordenadas polares.`, r`x = r\cos\theta = ${radTex(x)}, \qquad y = r\,\sen\theta = ${radTex(y)}`),
      step(r`Junta las tres coordenadas.`, r`(x, y, z) = ${pointTex([radTex(x), radTex(y), radTex(z)])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: desde rectangulares                                            */
/* -------------------------------------------------------------------------- */

/** `x^{2}` de un valor exacto, como número (siempre racional). */
const sqVal = (v: Rad): Frac => v.c.mul(v.c).mul(v.s);

/** Paso que determina θ a partir del cuadrante. */
function thetaStep(x: Rad, y: Rad, th: number): SolutionStep {
  const onAxis = x.c.isZero() || y.c.isZero();
  const where = onAxis
    ? x.c.isZero()
      ? r`el punto $(x, y)$ está sobre el eje $y$ (lado ${y.c.sign() > 0 ? 'positivo' : 'negativo'})`
      : r`el punto $(x, y)$ está sobre el eje $x$ (lado ${x.c.sign() > 0 ? 'positivo' : 'negativo'})`
    : r`el punto $(x, y)$ está en el cuadrante ${th < 90 ? 'I' : th < 180 ? 'II' : th < 270 ? 'III' : 'IV'}`;
  const { cos, sin } = cosSin(th);
  return step(
    r`Para $\theta$ mira dónde cae la sombra en el plano $xy$: ${where}. Busca el ángulo con ese coseno y ese seno; la tangente sola no distingue cuadrantes opuestos.`,
    r`\cos\theta = ${radTex(cos)}, \quad \sen\theta = ${radTex(sin)} \quad\Longrightarrow\quad \theta = ${angTex(th)}`,
  );
}

function desdeRectangulares(rng: Rng, level: Level): Problem {
  if (level < 3) {
    let th: number;
    let radius: Rad;
    if (level === 1) {
      th = rng.pick([45, 90, 135, 180, 225, 270, 315]);
      radius = th % 90 === 0 ? rad(rng.int(2, 9)) : rad(rng.int(1, 6), 2);
    } else {
      th = rng.pick([30, 60, 120, 150, 210, 240, 300, 330]);
      radius = rad(2 * rng.int(1, 5));
    }
    const z = rng.intNZ(-7, 7);
    const { cos, sin } = cosSin(th);
    const x = mul(radius, cos);
    const y = mul(radius, sin);
    const r2 = sqVal(radius);
    const wrongTheta = th >= 180 ? th - 180 : th + 180;
    return {
      variant: 'desde-rectangulares',
      statement: r`Convierte el punto $(x, y, z) = ${pointTex([radTex(x), radTex(y), `${z}`])}$ a coordenadas cilíndricas $${CYL}$, con ${RANGES_CYL}. Da valores exactos, con $\theta$ en radianes.`,
      answer: ans.tuple([radExpr(radius), angEx(th), `${z}`]),
      seconds: level === 1 ? 90 : 110,
      hints: [
        r`Usa $r = \sqrt{x^2 + y^2}$ y deja $z$ igual.`,
        r`Para $\theta$, ubica primero el cuadrante de $(x, y)$.`,
      ],
      solution: [
        step(r`El radio es la distancia del punto al eje $z$.`, r`r = \sqrt{x^2 + y^2} = \sqrt{${fmt.num(sqVal(x))} + ${fmt.num(sqVal(y))}} = ${radTex(radius)}`, {
          prompt: r`¿Cuánto vale $r^2 = x^2 + y^2$?`,
          answer: ans.frac(r2.n, r2.d),
        }),
        thetaStep(x, y, th),
        step(r`La coordenada $z$ se conserva.`, r`(r, \theta, z) = ${pointTex([radTex(radius), angTex(th), `${z}`])}`),
      ],
      traps: [
        {
          answer: [radExpr(radius), angEx(wrongTheta), `${z}`],
          message: r`Ese $\theta$ apunta al lado contrario. Revisa en qué cuadrante está $(x, y)$: la tangente se repite cada $\pi$.`,
        },
      ],
    };
  }

  const rho = 4 * rng.int(1, 2) - (rng.bool(0.5) ? 2 : 0);
  const th = rng.pick(AZIMUTHS);
  const phi = rng.pick(POLARS);
  const p = cosSin(phi);
  const t = cosSin(th);
  const rr = mul(rad(rho), p.sin);
  const x = mul(rr, t.cos);
  const y = mul(rr, t.sin);
  const z = mul(rad(rho), p.cos);
  return {
    variant: 'desde-rectangulares',
    statement: r`Convierte el punto $(x, y, z) = ${pointTex([radTex(x), radTex(y), radTex(z)])}$ a coordenadas esféricas $${SPH}$, con ${RANGES_SPH}. Da valores exactos, en radianes.`,
    answer: ans.tuple([`${rho}`, angEx(th), angEx(phi)]),
    seconds: 180,
    hints: [
      r`$\rho = \sqrt{x^2 + y^2 + z^2}$ y $\cos\phi = \frac{z}{\rho}$.`,
      r`Para $\theta$, ubica el cuadrante de $(x, y)$.`,
    ],
    solution: [
      step(r`$\rho$ es la distancia al origen.`, r`\rho = \sqrt{${fmt.num(sqVal(x))} + ${fmt.num(sqVal(y))} + ${fmt.num(sqVal(z))}} = ${rho}`, {
        prompt: r`¿Cuánto vale $\rho$?`,
        answer: ans.num(rho),
      }),
      step(
        r`$\phi$ es el ángulo con el eje $z$ positivo: sale del coseno, y entre $0$ y $\pi$ no hay ambigüedad.`,
        r`\cos\phi = \frac{z}{\rho} = ${radTex(p.cos)} \quad\Longrightarrow\quad \phi = ${angTex(phi)}`,
      ),
      thetaStep(x, y, th),
      step(r`Escribe las coordenadas en el orden $${SPH}$.`, r`(\rho, \theta, \phi) = ${pointTex([`${rho}`, angTex(th), angTex(phi)])}`),
    ],
    traps:
      th === phi
        ? []
        : [{ answer: [`${rho}`, angEx(phi), angEx(th)], message: r`Intercambiaste los ángulos: el orden aquí es $${SPH}$, con $\phi$ medido desde el eje $z$.` }],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: convertir ecuaciones                                           */
/* -------------------------------------------------------------------------- */

const VARS_RECT = ['x', 'y', 'z'];

/** z = k(x² + y²) → cilíndricas. */
function paraboloide(rng: Rng): Problem {
  const k = rng.intNZ(-6, 6);
  const h = rng.int(-6, 6);
  const rect = fmt.terms([[k, 'x^{2}'], [k, 'y^{2}'], [h, '']]);
  const expr = ex.terms([[k, 'r^2'], [h, '']]);
  return {
    variant: 'ecuaciones',
    statement: r`Escribe la superficie $z = ${rect}$ en coordenadas cilíndricas, en la forma $z = f(r)$.`,
    answer: ans.expr(expr, { vars: ['r'] }),
    oracle: { kind: 'equiv', expr: ex.terms([[k, '(r*cos(1))^2'], [k, '(r*sin(1))^2'], [h, '']]), vars: ['r'] },
    seconds: 60,
    hints: [r`En cilíndricas, $x^2 + y^2 = r^2$.`],
    solution: [
      step(r`Factoriza la suma de cuadrados.`, r`z = ${fmt.terms([[k, r`\left(x^{2} + y^{2}\right)`], [h, '']])}`),
      step(r`Sustituye $x^2 + y^2$ por $r^2$.`, r`z = ${fmt.terms([[k, 'r^{2}'], [h, '']])}`),
    ],
  };
}

/** Cilindro x² + y² = a² o esfera x² + y² + z² = a². */
function radioConstante(rng: Rng): Problem {
  const a = rng.int(2, 12);
  const sphere = rng.bool();
  const m = rng.pick([1, 2, 3, 5]);
  const letter = sphere ? r`\rho` : 'r';
  const eq = sphere
    ? r`${fmt.terms([[m, 'x^{2}'], [m, 'y^{2}'], [m, 'z^{2}']])} = ${m * a * a}`
    : r`${fmt.terms([[m, 'x^{2}'], [m, 'y^{2}']])} = ${m * a * a}`;
  return {
    variant: 'ecuaciones',
    statement: sphere
      ? r`En coordenadas esféricas, la superficie $${eq}$ se escribe $\rho = c$, con $c$ constante. ¿Cuánto vale $c$?`
      : r`En coordenadas cilíndricas, la superficie $${eq}$ se escribe $r = c$, con $c$ constante no negativa. ¿Cuánto vale $c$?`,
    answer: ans.num(a),
    oracle: { kind: 'value', expr: `sqrt(${m * a * a}/${m})` },
    seconds: 45,
    hints: [sphere ? r`$x^2 + y^2 + z^2 = \rho^2$.` : r`$x^2 + y^2 = r^2$.`],
    solution: [
      step(
        sphere
          ? r`La suma de los tres cuadrados es $\rho^2$, la distancia al origen al cuadrado.`
          : r`La suma $x^2 + y^2$ es $r^2$, la distancia al eje $z$ al cuadrado.`,
        r`${fmt.coef(m, `${letter}^{2}`)} = ${m * a * a}`,
      ),
      step(r`Despeja y toma la raíz positiva, porque $${letter} \ge 0$.`, r`${letter} = ${a}`),
    ],
    traps: [{ answer: String(a * a), message: r`Ese es $${letter}^2$. Falta sacar la raíz cuadrada.` }],
  };
}

/** x² + y² = 2a x (o y) → r = 2a cos θ. */
function cilindroDesplazado(rng: Rng): Problem {
  const k = rng.intNZ(-12, 12, [1, -1]);
  const useY = rng.bool();
  const v = useY ? 'y' : 'x';
  const fnTex = useY ? r`\sen` : r`\cos`;
  const fn = useY ? 'sin' : 'cos';
  const expr = ex.terms([[k, `${fn}(theta)`]]);
  return {
    variant: 'ecuaciones',
    statement: r`Escribe la superficie $x^{2} + y^{2} = ${fmt.coef(k, v)}$ en coordenadas cilíndricas, en la forma $r = f(\theta)$.`,
    answer: ans.expr(expr, { vars: ['theta'] }),
    oracle: { kind: 'equiv', expr: `(${k})*${fn}(theta)`, vars: ['theta'] },
    seconds: 80,
    hints: [r`Sustituye $x^2 + y^2 = r^2$ y $${v} = r\,${fnTex}\,\theta$.`],
    solution: [
      step(r`Sustituye las fórmulas de cilíndricas.`, r`r^{2} = ${fmt.coef(k, r`r\,${fnTex}\,\theta`)}`),
      step(
        r`Divide entre $r$. No se pierde nada: el eje $z$ ($r = 0$) sigue incluido, porque $${fnTex}\,\theta$ vale $0$ para algún $\theta$.`,
        r`r = ${fmt.coef(k, r`${fnTex}\,\theta`)}`,
      ),
      step(r`Como $r \ge 0$, solo se usan los ángulos $\theta$ en los que $${fmt.coef(k, r`${fnTex}\,\theta`)} \ge 0$; con ellos ya se obtiene el cilindro completo.`),
    ],
  };
}

/** Semiconos z = ±√(c(x² + y²)) → φ constante. */
function cono(rng: Rng): Problem {
  const [zc, phi] = rng.pick([
    ['', 45],
    ['-', 135],
    ['3', 30],
    ['-3', 150],
    ['1/3', 60],
    ['-1/3', 120],
  ] as const);
  const negative = zc.startsWith('-');
  const c = zc.replace('-', '') || '1';
  const m = rng.pick([1, 2, 3, 4]);
  const inside = r`x^{2} + y^{2}`;
  const under = c === '1' ? inside : c === '3' ? r`3\left(${inside}\right)` : r`\frac{${inside}}{3}`;
  const root = r`${negative ? '-' : ''}\sqrt{${under}}`;
  const lhs = fmt.coef(m, 'z');
  const rhs = fmt.coef(negative ? -m : m, r`\sqrt{${under}}`);
  const slope = c === '1' ? '1' : c === '3' ? r`\sqrt{3}` : r`\frac{1}{\sqrt{3}}`;
  const tanTex = c === '1' ? (negative ? '-1' : '1') : c === '3' ? (negative ? r`-\frac{1}{\sqrt{3}}` : r`\frac{1}{\sqrt{3}}`) : negative ? r`-\sqrt{3}` : r`\sqrt{3}`;
  return {
    variant: 'ecuaciones',
    statement: r`En coordenadas esféricas, el semicono $${lhs} = ${rhs}$ se escribe $\phi = c$. ¿Cuánto vale $c$ (en radianes, con $0 \le \phi \le \pi$)?`,
    answer: ans.exact(angEx(phi)),
    oracle: {
      kind: 'value',
      expr: negative ? `pi - atan(1/sqrt(${c}))` : `atan(1/sqrt(${c}))`,
    },
    seconds: 100,
    hints: [r`Usa $z = \rho\cos\phi$ y $\sqrt{x^2 + y^2} = \rho\,\sen\phi$.`],
    solution: [
      step(r`Deja $z$ sola.`, `z = ${root}`),
      step(
        r`Sustituye: $z = \rho\cos\phi$ y $\sqrt{x^2 + y^2} = \rho\,\sen\phi$ (con $\sen\phi \ge 0$).`,
        r`\rho\cos\phi = ${negative ? '-' : ''}${slope === '1' ? '' : slope}\,\rho\,\sen\phi`,
      ),
      step(r`Para $\rho \neq 0$, despeja la tangente de $\phi$.`, r`\tan\phi = ${tanTex}`, {
        prompt: r`¿Cuánto vale $\tan\phi$?`,
        answer: ans.exact(c === '1' ? (negative ? '-1' : '1') : c === '3' ? (negative ? '-sqrt(3)/3' : 'sqrt(3)/3') : negative ? '-sqrt(3)' : 'sqrt(3)'),
      }),
      step(
        negative
          ? r`Como $z \le 0$, el semicono está abajo: $\phi$ es obtuso.`
          : r`Como $z \ge 0$, el semicono está arriba: $\phi$ es agudo.`,
        r`\phi = ${angTex(phi)}`,
      ),
    ],
  };
}

/** Plano z = k → ρ = k / cos φ. */
function planoHorizontal(rng: Rng): Problem {
  const k = rng.intNZ(-9, 9);
  const expr = `${k}/cos(phi)`;
  return {
    variant: 'ecuaciones',
    statement: r`Escribe el plano $z = ${k}$ en coordenadas esféricas, en la forma $\rho = f(\phi)$.`,
    answer: ans.expr(expr, { vars: ['phi'], domain: { phi: k > 0 ? [0.1, 1.4] : [1.75, 3] } }),
    oracle: { kind: 'equiv', expr: `(${k})*sec(phi)`, vars: ['phi'] },
    seconds: 60,
    hints: [r`$z = \rho\cos\phi$.`],
    solution: [
      step(r`Sustituye $z = \rho\cos\phi$.`, r`\rho\cos\phi = ${k}`),
      step(
        k > 0
          ? r`Despeja $\rho$. Como el plano está arriba, $0 \le \phi < \frac{\pi}{2}$ y $\cos\phi > 0$.`
          : r`Despeja $\rho$. Como el plano está abajo, $\frac{\pi}{2} < \phi \le \pi$ y $\cos\phi < 0$, así que $\rho$ resulta positivo.`,
        r`\rho = \frac{${k}}{\cos\phi}`,
      ),
    ],
  };
}

/** x² + y² + z² = 2a z → ρ = 2a cos φ. */
function esferaDesplazada(rng: Rng): Problem {
  const k = rng.intNZ(-12, 12, [1, -1]);
  return {
    variant: 'ecuaciones',
    statement: r`Escribe la esfera $x^{2} + y^{2} + z^{2} = ${fmt.coef(k, 'z')}$ en coordenadas esféricas, en la forma $\rho = f(\phi)$.`,
    answer: ans.expr(ex.terms([[k, 'cos(phi)']]), { vars: ['phi'] }),
    oracle: { kind: 'equiv', expr: `(${k})*cos(phi)`, vars: ['phi'] },
    seconds: 80,
    hints: [r`$x^2 + y^2 + z^2 = \rho^2$ y $z = \rho\cos\phi$.`],
    solution: [
      step(r`Sustituye las dos fórmulas.`, r`\rho^{2} = ${fmt.coef(k, r`\rho\cos\phi`)}`),
      step(r`Divide entre $\rho$. El origen no se pierde, porque se obtiene con $\phi = \frac{\pi}{2}$.`, r`\rho = ${fmt.coef(k, r`\cos\phi`)}`),
      step(r`Como $\rho \ge 0$, solo se usan los ángulos $\phi$ en los que $${fmt.coef(k, r`\cos\phi`)} \ge 0$; con ellos ya se obtiene la esfera completa.`),
    ],
  };
}

/** De cilíndricas o esféricas a rectangulares. */
function aEcuacionRectangular(rng: Rng): Problem {
  const k = rng.intNZ(-12, 12, [1, -1]);
  const kind = rng.pick(['r-cos', 'r-sen', 'rho-cos', 'rho-sen', 'plano', 'silla'] as const);
  if (kind === 'silla') {
    const m = rng.intNZ(-6, 6);
    return {
      variant: 'ecuaciones',
      statement: r`La superficie $z = ${fmt.coef(m, r`r^{2}\cos 2\theta`)}$ está en coordenadas cilíndricas. Escríbela en rectangulares, en la forma $z = f(x, y)$.`,
      answer: ans.expr(ex.terms([[m, 'x^2'], [-m, 'y^2']]), { vars: ['x', 'y'] }),
      oracle: { kind: 'equiv', expr: `(${m})*(x^2 + y^2)*cos(2*atan(y/x))`, vars: ['x', 'y'] },
      seconds: 100,
      hints: [r`Usa la identidad $\cos 2\theta = \cos^2\theta - \sen^2\theta$.`],
      solution: [
        step(r`Abre el coseno del ángulo doble.`, r`z = ${fmt.coef(m, r`\left(r^{2}\cos^{2}\theta - r^{2}\,\sen^{2}\theta\right)`)}`),
        step(r`Reconoce $r\cos\theta = x$ y $r\,\sen\theta = y$.`, r`z = ${fmt.terms([[m, 'x^{2}'], [-m, 'y^{2}']])}`),
      ],
    };
  }
  if (kind === 'plano') {
    const c = rng.intNZ(-9, 9);
    return {
      variant: 'ecuaciones',
      statement: r`La superficie $\rho\cos\phi = ${c}$ está en coordenadas esféricas. Escribe su ecuación en rectangulares.`,
      answer: ans.eq('z', `${c}`, 'implicit', VARS_RECT),
      seconds: 45,
      hints: [r`¿A qué coordenada rectangular es igual $\rho\cos\phi$?`],
      solution: [
        step(r`En esféricas, $\rho\cos\phi$ es la altura $z$.`, r`z = \rho\cos\phi`),
        step(r`La superficie es el plano horizontal:`, `z = ${c}`),
      ],
    };
  }
  if (kind === 'rho-sen') {
    const a = rng.int(2, 9);
    return {
      variant: 'ecuaciones',
      statement: r`La superficie $\rho\,\sen\phi = ${a}$ está en coordenadas esféricas. Escribe su ecuación en rectangulares.`,
      answer: ans.eq('x^2 + y^2', `${a * a}`, 'implicit', VARS_RECT),
      seconds: 70,
      hints: [r`$\rho\,\sen\phi$ es la distancia al eje $z$.`],
      solution: [
        step(r`$\rho\,\sen\phi$ es la distancia al eje $z$, es decir, $r$.`, r`r = ${a}`),
        step(r`Eleva al cuadrado y usa $r^2 = x^2 + y^2$: es un cilindro.`, r`x^{2} + y^{2} = ${a * a}`),
      ],
    };
  }
  if (kind === 'rho-cos') {
    return {
      variant: 'ecuaciones',
      statement: r`La superficie $\rho = ${fmt.coef(k, r`\cos\phi`)}$ está en coordenadas esféricas. Escribe su ecuación en rectangulares.`,
      answer: ans.eq('x^2 + y^2 + z^2', ex.terms([[k, 'z']]), 'implicit', VARS_RECT),
      seconds: 80,
      hints: [r`Multiplica ambos lados por $\rho$ para que aparezcan $\rho^2$ y $\rho\cos\phi$.`],
      solution: [
        step(r`Multiplica por $\rho$ para formar expresiones conocidas.`, r`\rho^{2} = ${fmt.coef(k, r`\rho\cos\phi`)}`),
        step(r`Sustituye $\rho^2 = x^2 + y^2 + z^2$ y $\rho\cos\phi = z$. Es una esfera.`, r`x^{2} + y^{2} + z^{2} = ${fmt.coef(k, 'z')}`),
      ],
    };
  }
  const useY = kind === 'r-sen';
  const v = useY ? 'y' : 'x';
  const fnTex = useY ? r`\sen` : r`\cos`;
  return {
    variant: 'ecuaciones',
    statement: r`La superficie $r = ${fmt.coef(k, r`${fnTex}\,\theta`)}$ está en coordenadas cilíndricas. Escribe su ecuación en rectangulares.`,
    answer: ans.eq('x^2 + y^2', ex.terms([[k, v]]), 'implicit', VARS_RECT),
    seconds: 80,
    hints: [r`Multiplica ambos lados por $r$ para que aparezcan $r^2$ y $r\,${fnTex}\,\theta$.`],
    solution: [
      step(r`Multiplica por $r$ para formar expresiones conocidas.`, r`r^{2} = ${fmt.coef(k, r`r\,${fnTex}\,\theta`)}`),
      step(r`Sustituye $r^2 = x^2 + y^2$ y $r\,${fnTex}\,\theta = ${v}$. Es un cilindro que no está centrado en el eje $z$.`, r`x^{2} + y^{2} = ${fmt.coef(k, v)}`),
    ],
  };
}

function ecuaciones(rng: Rng, level: Level): Problem {
  if (level === 1) return rng.pick([paraboloide, radioConstante])(rng);
  if (level === 2) return rng.pick([cilindroDesplazado, cono, planoHorizontal, aEcuacionRectangular, aEcuacionRectangular])(rng);
  return rng.pick([cono, planoHorizontal, esferaDesplazada, aEcuacionRectangular, cilindroDesplazado])(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la superficie                                        */
/* -------------------------------------------------------------------------- */

const S = {
  cylinder: 'Un cilindro circular con eje en el eje z',
  offCylinder: 'Un cilindro circular cuyo eje no es el eje z',
  sphere: 'Una esfera con centro en el origen',
  offSphere: 'Una esfera que no está centrada en el origen',
  coneUp: 'Un semicono que abre hacia arriba',
  coneDown: 'Un semicono que abre hacia abajo',
  halfPlane: 'Un semiplano vertical que sale del eje z',
  horizontal: 'Un plano horizontal',
} as const;
type Surf = keyof typeof S;

interface Item {
  system: 'cilíndricas' | 'esféricas';
  eq: string;
  is: Surf;
  why: string;
  rect: string;
}

function surfaceItem(rng: Rng, level: Level): Item {
  const a = rng.int(2, 9);
  const basic: (() => Item)[] = [
    () => ({ system: 'cilíndricas', eq: `r = ${a}`, is: 'cylinder', why: r`Todos los puntos a distancia $${a}$ del eje $z$, a cualquier altura.`, rect: r`x^{2} + y^{2} = ${a * a}` }),
    () => ({ system: 'esféricas', eq: r`\rho = ${a}`, is: 'sphere', why: r`Todos los puntos a distancia $${a}$ del origen.`, rect: r`x^{2} + y^{2} + z^{2} = ${a * a}` }),
    () => {
      const th = rng.pick([30, 45, 60, 120, 135, 210, 300]);
      const { cos, sin } = cosSin(th);
      return { system: rng.pick(['cilíndricas', 'esféricas'] as const), eq: r`\theta = ${angTex(th)}`, is: 'halfPlane', why: r`El ángulo alrededor del eje $z$ está fijo y la distancia al eje no puede ser negativa: solo se obtiene medio plano.`, rect: r`(x, y) = r\left(${radTex(cos)},\ ${radTex(sin)}\right),\quad r \ge 0` };
    },
    () => {
      const phi = rng.pick([30, 45, 60, 120, 135, 150]);
      const up = phi < 90;
      return { system: 'esféricas', eq: r`\phi = ${angTex(phi)}`, is: up ? 'coneUp' : 'coneDown', why: up ? r`El ángulo con el eje $z$ positivo es fijo y agudo: los puntos quedan arriba del plano $xy$.` : r`El ángulo con el eje $z$ positivo es fijo y obtuso: los puntos quedan debajo del plano $xy$.`, rect: phi === 45 ? r`z = \sqrt{x^{2} + y^{2}}` : phi === 135 ? r`z = -\sqrt{x^{2} + y^{2}}` : r`\cos\phi = \frac{z}{\sqrt{x^{2} + y^{2} + z^{2}}} = ${radTex(cosSin(phi).cos)}` };
    },
    () => {
      const c = rng.intNZ(-9, 9);
      return { system: 'cilíndricas', eq: `z = ${c}`, is: 'horizontal', why: r`La altura es fija y $r$, $\theta$ son libres.`, rect: `z = ${c}` };
    },
  ];
  const advanced: (() => Item)[] = [
    () => ({ system: 'esféricas', eq: r`\rho\,\sen\phi = ${a}`, is: 'cylinder', why: r`$\rho\,\sen\phi$ es la distancia al eje $z$.`, rect: r`x^{2} + y^{2} = ${a * a}` }),
    () => ({ system: 'esféricas', eq: r`\rho\cos\phi = ${a}`, is: 'horizontal', why: r`$\rho\cos\phi$ es la altura $z$.`, rect: `z = ${a}` }),
    () => ({ system: 'cilíndricas', eq: r`r^{2} + z^{2} = ${a * a}`, is: 'sphere', why: r`$r^2 + z^2$ es la distancia al origen al cuadrado.`, rect: r`x^{2} + y^{2} + z^{2} = ${a * a}` }),
    () => ({ system: 'cilíndricas', eq: r`r = ${2 * a}\cos\theta`, is: 'offCylinder', why: r`Al multiplicar por $r$ y completar el cuadrado queda un círculo centrado en $(${a}, 0)$, repetido a toda altura.`, rect: r`(x - ${a})^{2} + y^{2} = ${a * a}` }),
    () => ({ system: 'esféricas', eq: r`\rho = ${2 * a}\cos\phi`, is: 'offSphere', why: r`Al multiplicar por $\rho$ y completar el cuadrado queda una esfera con centro en $(0, 0, ${a})$.`, rect: r`x^{2} + y^{2} + (z - ${a})^{2} = ${a * a}` }),
    () => ({ system: 'cilíndricas', eq: `z = ${a}r`, is: 'coneUp', why: r`La altura crece en proporción a la distancia al eje, y $r \ge 0$ obliga a que $z \ge 0$.`, rect: r`z = ${a}\sqrt{x^{2} + y^{2}}` }),
    () => ({ system: 'cilíndricas', eq: `z = -${a}r`, is: 'coneDown', why: r`La altura baja en proporción a la distancia al eje: $z \le 0$.`, rect: r`z = -${a}\sqrt{x^{2} + y^{2}}` }),
  ];
  const pool = level === 1 ? basic : level === 2 ? [...basic, ...advanced] : advanced;
  return rng.pick(pool)();
}

function superficies(rng: Rng, level: Level): Problem {
  const item = surfaceItem(rng, level);
  const pool = (Object.keys(S) as Surf[]).filter((k) => k !== item.is);
  const options = [item.is, ...rng.pickN(pool, 3)].map((k) => S[k]);
  return {
    variant: 'superficies',
    statement: r`En coordenadas ${item.system}, ¿qué superficie describe la ecuación $${item.eq}$?${item.system === 'cilíndricas' ? r` (Se toma $r \ge 0$.)` : r` (Se toma $\rho \ge 0$ y $\phi$ desde el eje $z$ positivo.)`}`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [r`Piensa qué coordenada queda fija y cuáles pueden variar libremente.`],
    solution: [
      step(r`Interpreta la ecuación. ${item.why}`),
      step(r`En rectangulares se ve así:`, item.rect),
      step(r`Por lo tanto, es: **${S[item.is]}**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'espacio/cilindricas-esfericas',

  lesson: {
    intro: r`Un punto del espacio se puede ubicar de otras formas además de $(x, y, z)$. Las coordenadas **cilíndricas** son polares más altura; las **esféricas** usan la distancia al origen y dos ángulos. Sirven para que superficies redondas, como cilindros, conos y esferas, tengan ecuaciones muy cortas.`,

    visual: {
      text: r`En la primera figura, para llegar al \rojo{punto} avanzas sobre el piso una distancia \naranja{$r$} en la dirección que marca $\theta$ y luego subes \verde{$z$}. Eso son las cilíndricas.

En la segunda, mira el corte vertical: \azul{$\rho$} va directo del origen al punto y $\phi$ se abre desde el eje $z$. De ese triángulo salen $\naranja{r} = \azul{\rho}\,\sen\phi$ y $\verde{z} = \azul{\rho}\cos\phi$.`,
      figures: [
        {
          figure: space({
            x: [-1, 4],
            y: [-1, 4],
            z: [0, 4],
            vectors: [
              { from: [0, 0, 0], to: [2, 2, 0], color: 'naranja', label: r`r` },
              { from: [2, 2, 0], to: [2, 2, 3], color: 'verde', label: r`z` },
              { from: [0, 0, 0], to: [2, 2, 3], color: 'azul', label: r`\rho` },
            ],
            points: [{ at: [2, 2, 3], color: 'rojo' }],
            alt: 'Un punto rojo en el espacio. Una flecha naranja recorre el piso hasta quedar debajo del punto, una flecha verde sube hasta él y una azul va directo desde el origen.',
          }),
          caption: r`Cilíndricas: \naranja{$r$} en el piso y \verde{$z$} hacia arriba. \azul{$\rho$} es el camino directo.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 0], color: 'naranja', label: r`r` },
              { from: [3, 0], to: [3, 4], color: 'verde', label: r`z` },
              { from: [0, 0], to: [3, 4], color: 'azul', label: r`\rho` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.2, from: 0.9273, to: 1.5708, color: 'morado', label: r`\phi` }],
            points: [{ x: 3, y: 4, color: 'rojo' }],
            xLabel: 'r',
            yLabel: 'z',
            alt: 'Triángulo rectángulo en un corte vertical: cateto horizontal r, cateto vertical z, hipotenusa rho y el ángulo fi medido desde el eje vertical.',
          }),
          caption: r`$\phi$ se mide desde el eje $z$: el cateto **junto** a $\phi$ es \verde{$z$}.`,
        },
        {
          figure: table({
            headers: ['Se fija', 'Superficie'],
            rows: [
              [r`$r = c$`, 'Cilindro'],
              [r`$\theta = c$`, 'Semiplano vertical'],
              [r`$\rho = c$`, 'Esfera'],
              [r`$\phi = c$, con $0 < c < \pi$`, r`Semicono (el plano $xy$, si $c = \frac{\pi}{2}$)`],
            ],
            alt: 'Tabla con la superficie que se obtiene al fijar cada coordenada.',
          }),
          caption: r`Fijar una coordenada dibuja una superficie (para $r = c$ y $\rho = c$ se toma $c > 0$).`,
        },
      ],
    },

    auditory: {
      script:
        'Para decirle a alguien dónde está un dron puedes usar tres caminos. El primero: tanto al este, tanto al norte y tanto de altura. Son las rectangulares. ' +
        'El segundo: gira hacia este ángulo, camina esta distancia y sube. Son las cilíndricas, o sea, las polares con altura. ' +
        'El tercero: apunta con el brazo. Di cuánto hay en línea recta desde el origen, que se llama ro; cuánto giras alrededor, que es teta; ' +
        'y cuánto te inclinas desde la vertical, que es fi. Esas son las esféricas. ' +
        'Para pasar de un sistema a otro, imagina un triángulo parado. La línea directa es la hipotenusa. La distancia en el piso usa el seno de fi ' +
        'y la altura usa el coseno de fi. Y recuerda: fi se mide desde arriba, desde el eje zeta, no desde el piso.',
      mnemonic: 'La altura va con coseno; el piso va con seno.',
      selfTalk: '¿Qué figura se forma si dejas fijo el ángulo fi y dejas libres las otras dos coordenadas? ¿Por qué?',
    },

    reading: {
      text: r`**Cilíndricas** $(r, \theta, z)$, con $r \ge 0$:

$$x = r\cos\theta, \quad y = r\,\sen\theta, \quad z = z, \qquad r^2 = x^2 + y^2.$$

**Esféricas** $(\rho, \theta, \phi)$, con $\rho \ge 0$ y $0 \le \phi \le \pi$; $\phi$ se mide desde el eje $z$ positivo:

$$x = \rho\,\sen\phi\cos\theta, \quad y = \rho\,\sen\phi\,\sen\theta, \quad z = \rho\cos\phi.$$

Además $\rho^2 = x^2 + y^2 + z^2$, $\cos\phi = \frac{z}{\rho}$ (si $\rho > 0$) y $r = \rho\,\sen\phi$.

**Procedimiento para un punto.**

1. Calcula las distancias ($r$ o $\rho$).
2. Para $\theta$, usa el cuadrante de $(x, y)$; $\tan\theta = \frac{y}{x}$ sola no basta.
3. Para $\phi$, usa $\arccos\frac{z}{\rho}$.

**Para una ecuación**, sustituye las fórmulas; a veces conviene multiplicar por $r$ o por $\rho$.

**Nota.** Algunos libros de física intercambian los nombres de $\theta$ y $\phi$. Aquí $\theta$ es siempre el ángulo del plano $xy$.`,
      terms: [
        { term: 'Coordenadas cilíndricas', def: r`$(r, \theta, z)$: polares en el plano $xy$ y la altura.` },
        { term: 'Coordenadas esféricas', def: r`$(\rho, \theta, \phi)$: distancia al origen, ángulo en el plano $xy$ y ángulo con el eje $z$.` },
      ],
    },

    kinesthetic: {
      activity: r`Apunta con el brazo: súbelo vertical ($\phi = 0$) y ve inclinándolo. **Predice** cuánto miden la sombra $r$ y la altura $z$ cuando $\phi$ es $\frac{\pi}{2}$ y cuando pasa de ahí. Luego mueve los deslizadores para comprobarlo. Mantén $\phi$ fijo y cambia $\rho$: ¿qué figura recorre el punto? Ahora fija $\rho$ y cambia $\phi$: ¿y ahora?`,
      explore: {
        params: [
          { name: 'p', label: r`\rho`, min: 1, max: 4, step: 0.5, value: 3 },
          { name: 'f', label: r`\phi`, min: 0, max: 3.1416, step: 0.2618, value: 0.7854 },
        ],
        graph: graph({
          x: [-1, 5],
          y: [-5, 5],
          equalAspect: true,
          xLabel: 'r',
          yLabel: 'z',
          segments: [
            { from: [0, 0], to: ['p*sin(f)', 'p*cos(f)'], color: 'azul' },
            { from: [0, 0], to: ['p*sin(f)', 0], color: 'naranja' },
            { from: ['p*sin(f)', 0], to: ['p*sin(f)', 'p*cos(f)'], color: 'verde' },
          ],
          points: [{ x: 'p*sin(f)', y: 'p*cos(f)', color: 'rojo' }],
          alt: 'Corte vertical con el segmento rho desde el origen, su sombra r en horizontal y su altura z.',
        }),
        readouts: [
          { label: r`$r = \rho\,\sen\phi$`, expr: 'p*sin(f)', decimals: 2 },
          { label: r`$z = \rho\cos\phi$`, expr: 'p*cos(f)', decimals: 2 },
        ],
        prompt: r`Este es un corte vertical por el eje $z$. Cambia \azul{$\rho$} y $\phi$ y observa \naranja{$r$} y \verde{$z$}.`,
      },
    },

    formulas: [
      r`x = r\cos\theta,\ y = r\,\sen\theta`,
      r`x = \rho\,\sen\phi\cos\theta,\ y = \rho\,\sen\phi\,\sen\theta,\ z = \rho\cos\phi`,
      r`\rho^2 = x^2 + y^2 + z^2 = r^2 + z^2`,
    ],

    mistakes: [
      {
        wrong: r`$z = \rho\,\sen\phi$`,
        right: r`$z = \rho\cos\phi$`,
        why: r`Como $\phi$ se mide desde el eje $z$, la altura es el cateto adyacente.`,
      },
      {
        wrong: r`Para $(-1, -1, 0)$: $\theta = \arctan 1 = \frac{\pi}{4}$`,
        right: r`$\theta = \frac{5\pi}{4}$`,
        why: r`El punto está en el tercer cuadrante; la función arcotangente solo da ángulos entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$.`,
      },
      {
        wrong: r`$r = 2$ es una circunferencia.`,
        right: r`En el espacio es un cilindro de radio $2$.`,
        why: r`La coordenada $z$ queda libre, así que la circunferencia se repite a todas las alturas.`,
      },
    ],

    realWorld: r`La latitud y la longitud de la Tierra son casi coordenadas esféricas, y los brazos robóticos y los tornos describen sus movimientos en cilíndricas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'desde-rectangulares':
        return desdeRectangulares(rng, level);
      case 'ecuaciones':
        return ecuaciones(rng, level);
      case 'superficies':
        return superficies(rng, level);
      default:
        return aRectangulares(rng, level);
    }
  },
});
