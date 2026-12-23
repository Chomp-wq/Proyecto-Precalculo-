/**
 * Rotación de ejes: hallar el ángulo que elimina el término xy y aplicar las
 * fórmulas de rotación (coordenadas y ecuación en los ejes girados).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['angulo', 'coordenadas', 'ecuacion-nueva'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Números de la forma  rat + rad·√ρ  (para cos y sen exactos)               */
/* -------------------------------------------------------------------------- */

interface R2 {
  rat: Frac;
  rad: Frac;
}

const mulF = (f: Frac, z: R2): R2 => ({ rat: z.rat.mul(f), rad: z.rad.mul(f) });
const addR = (a: R2, b: R2): R2 => ({ rat: a.rat.add(b.rat), rad: a.rad.add(b.rad) });
const subR = (a: R2, b: R2): R2 => ({ rat: a.rat.sub(b.rat), rad: a.rad.sub(b.rad) });
const isZeroR = (z: R2): boolean => z.rat.isZero() && z.rad.isZero();

const texR = (z: R2, rho: number): string => fmt.terms([[z.rad, String.raw`\sqrt{${rho}}`], [z.rat, '']]);
const exR = (z: R2, rho: number): string => ex.terms([[z.rad, `sqrt(${rho})`], [z.rat, '']]);

function askR(z: R2, rho: number): ReturnType<typeof ans.num> {
  if (z.rad.isZero()) return z.rat.isInt() ? ans.num(z.rat.toNumber()) : ans.frac(z.rat);
  return ans.exact(exR(z, rho));
}

const R0 = Frac.of(0);
const F = (n: number, d = 1): Frac => Frac.of(n, d);

interface Ang {
  /** Cómo se dice el ángulo en el enunciado. */
  stmt: string;
  cosTex: string;
  sinTex: string;
  cos: R2;
  sin: R2;
  /** Radicando (0 si no hay radical). */
  rho: number;
  /** cos², sen², cos·sen (exactos). */
  c2: Frac;
  s2: Frac;
  cs: Frac;
  /** Expresiones del motor de cos y sen (para oráculos). */
  cosEx: string;
  sinEx: string;
}

const ANGS: Record<'d30' | 'd45' | 'd60' | 'pa' | 'pb', Ang> = {
  d30: {
    stmt: r`$\theta = 30^\circ$`,
    cosTex: r`\frac{\sqrt{3}}{2}`,
    sinTex: r`\frac{1}{2}`,
    cos: { rat: R0, rad: F(1, 2) },
    sin: { rat: F(1, 2), rad: R0 },
    rho: 3,
    c2: F(3, 4),
    s2: F(1, 4),
    cs: F(0),
    cosEx: 'sqrt(3)/2',
    sinEx: '1/2',
  },
  d45: {
    stmt: r`$\theta = 45^\circ$`,
    cosTex: r`\frac{\sqrt{2}}{2}`,
    sinTex: r`\frac{\sqrt{2}}{2}`,
    cos: { rat: R0, rad: F(1, 2) },
    sin: { rat: R0, rad: F(1, 2) },
    rho: 2,
    c2: F(1, 2),
    s2: F(1, 2),
    cs: F(1, 2),
    cosEx: 'sqrt(2)/2',
    sinEx: 'sqrt(2)/2',
  },
  d60: {
    stmt: r`$\theta = 60^\circ$`,
    cosTex: r`\frac{1}{2}`,
    sinTex: r`\frac{\sqrt{3}}{2}`,
    cos: { rat: F(1, 2), rad: R0 },
    sin: { rat: R0, rad: F(1, 2) },
    rho: 3,
    c2: F(1, 4),
    s2: F(3, 4),
    cs: F(0),
    cosEx: '1/2',
    sinEx: 'sqrt(3)/2',
  },
  pa: {
    stmt: r`$\theta$ tal que $\cos\theta = \frac{4}{5}$ y $\sen\theta = \frac{3}{5}$ (unos $36.87^\circ$)`,
    cosTex: r`\frac{4}{5}`,
    sinTex: r`\frac{3}{5}`,
    cos: { rat: F(4, 5), rad: R0 },
    sin: { rat: F(3, 5), rad: R0 },
    rho: 0,
    c2: F(16, 25),
    s2: F(9, 25),
    cs: F(12, 25),
    cosEx: '4/5',
    sinEx: '3/5',
  },
  pb: {
    stmt: r`$\theta$ tal que $\cos\theta = \frac{3}{5}$ y $\sen\theta = \frac{4}{5}$ (unos $53.13^\circ$)`,
    cosTex: r`\frac{3}{5}`,
    sinTex: r`\frac{4}{5}`,
    cos: { rat: F(3, 5), rad: R0 },
    sin: { rat: F(4, 5), rad: R0 },
    rho: 0,
    c2: F(9, 25),
    s2: F(16, 25),
    cs: F(12, 25),
    cosEx: '3/5',
    sinEx: '4/5',
  },
};

/** (xi, yi) ↦ (xi·c − yi·s, xi·s + yi·c). */
function rotate(xi: Frac, yi: Frac, c: R2, s: R2): { x: R2; y: R2 } {
  return { x: subR(mulF(xi, c), mulF(yi, s)), y: addR(mulF(xi, s), mulF(yi, c)) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ángulo que elimina el término xy                               */
/* -------------------------------------------------------------------------- */

type AnguloKind = '45' | '225' | '675' | '30' | '60' | 'pit';

const PARES_PIT: [number, number][] = [[3, 4], [4, 3], [5, 12], [12, 5], [7, 24]];

function angulo(rng: Rng, level: Level): Problem {
  const kinds: AnguloKind[] =
    level === 1 ? ['45', '225', '675'] : level === 2 ? ['45', '225', '675', '30', '60'] : ['30', '60', 'pit', 'pit', '45'];
  const kind = rng.pick(kinds);
  const withLinear = level === 3;

  let A = 1;
  let B = 1;
  let C = 1;
  /** Coeficiente de √3·xy (solo en los casos de 30° y 60°). */
  let bk = 0;
  let theta = 45;
  let d = 0;
  const sq3 = kind === '30' || kind === '60';

  switch (kind) {
    case '45': {
      A = C = rng.int(-4, 4);
      B = rng.intNZ(-8, 8);
      theta = 45;
      break;
    }
    case '225':
    case '675': {
      C = rng.int(-4, 4);
      d = rng.intNZ(-4, 4);
      A = C + d;
      B = kind === '225' ? d : -d;
      theta = kind === '225' ? 22.5 : 67.5;
      break;
    }
    case '30':
    case '60': {
      C = rng.int(-3, 3);
      d = rng.intNZ(-3, 3);
      A = C + d;
      bk = kind === '30' ? d : -d;
      theta = kind === '30' ? 30 : 60;
      break;
    }
    default: {
      const [d0, b0] = rng.pick(PARES_PIT);
      C = rng.int(-4, 4);
      d = rng.sign() * d0;
      B = rng.sign() * b0;
      A = C + d;
      const dos = B > 0 ? Math.atan2(B, d) : Math.atan2(-B, -d);
      theta = (dos * 90) / Math.PI;
    }
  }
  d = A - C;
  const D = withLinear ? rng.intNZ(-6, 6) : 0;
  const E = withLinear ? rng.intNZ(-6, 6) : 0;
  const Fc = rng.intNZ(-9, 9);

  const bTerm: [number | Frac, string] = sq3 ? [bk, String.raw`\sqrt{3}xy`] : [B, 'xy'];
  const eq = `${fmt.terms([[A, 'x^{2}'], bTerm, [C, 'y^{2}'], [D, 'x'], [E, 'y'], [Fc, '']])} = 0`;

  // Respuesta, tolerancia y oráculo
  const exacto = kind !== 'pit';
  const thetaR = roundTo(theta, 1);
  const answer = exacto ? ans.num(theta, { unit: '°' }) : ans.rounded(theta, 1, { unit: '°' });
  const Bnum = sq3 ? `(${bk})*sqrt(3)` : `${B}`;
  let oracleExpr: string;
  if (d === 0) oracleExpr = '45';
  else if (sq3 ? bk / d > 0 : B / d > 0) oracleExpr = `0.5*atan((${Bnum})/(${d}))*180/pi`;
  else oracleExpr = `0.5*(pi + atan((${Bnum})/(${d})))*180/pi`;

  // Pasos
  const bShown = sq3 ? fmt.coef(bk, String.raw`\sqrt{3}`) : `${B}`;
  const cotMath = (() => {
    if (kind === '45') {
      return Math.abs(B) === 1 ? r`\cot 2\theta = ${A} - ${fmt.paren(C)} = 0` : r`\cot 2\theta = \frac{${A} - ${fmt.paren(C)}}{${B}} = \frac{0}{${B}} = 0`;
    }
    if ((kind === '225' || kind === '675') && Math.abs(B) === 1) {
      return B === 1 ? r`\cot 2\theta = ${A} - ${fmt.paren(C)} = ${d}` : r`\cot 2\theta = -\left(${A} - ${fmt.paren(C)}\right) = ${-d}`;
    }
    if (sq3) {
      const sg = (bk > 0) === (d > 0) ? '' : '-';
      return r`\cot 2\theta = \frac{${d}}{${bShown}} = ${sg}\frac{1}{\sqrt{3}}`;
    }
    if (kind === 'pit') return r`\cot 2\theta = ${fmt.frac(d, B)} \qquad\Longrightarrow\qquad \tan 2\theta = ${fmt.frac(B, d)}`;
    return r`\cot 2\theta = \frac{${d}}{${B}} = ${d === B ? '1' : '-1'}`;
  })();
  const dosTheta = ((): { text: string; math: string } => {
    switch (kind) {
      case '45':
        return { text: r`La cotangente vale $0$ cuando el ángulo mide $90^\circ$. Como $0^\circ < 2\theta < 180^\circ$, se tiene $2\theta = 90^\circ$.`, math: r`2\theta = 90^\circ \;\Rightarrow\; \theta = 45^\circ` };
      case '225':
        return { text: r`La cotangente vale $1$ cuando el ángulo mide $45^\circ$, así que $2\theta = 45^\circ$ (recuerda que $0^\circ < 2\theta < 180^\circ$).`, math: r`2\theta = 45^\circ \;\Rightarrow\; \theta = 22.5^\circ` };
      case '675':
        return { text: r`La cotangente vale $-1$ cuando el ángulo mide $135^\circ$ (el único entre $0^\circ$ y $180^\circ$), así que $2\theta = 135^\circ$.`, math: r`2\theta = 135^\circ \;\Rightarrow\; \theta = 67.5^\circ` };
      case '30':
        return { text: r`La cotangente vale $\frac{1}{\sqrt{3}}$ cuando el ángulo mide $60^\circ$, así que $2\theta = 60^\circ$.`, math: r`2\theta = 60^\circ \;\Rightarrow\; \theta = 30^\circ` };
      case '60':
        return { text: r`La cotangente vale $-\frac{1}{\sqrt{3}}$ cuando el ángulo mide $120^\circ$ (entre $0^\circ$ y $180^\circ$), así que $2\theta = 120^\circ$.`, math: r`2\theta = 120^\circ \;\Rightarrow\; \theta = 60^\circ` };
      default: {
        const dos = theta * 2;
        const neg = B / d < 0;
        return {
          text: r`Con la calculadora (en grados) halla $2\theta$ a partir de $\tan 2\theta$${neg ? r`. Como esa tangente es negativa, el $\arctan$ da un ángulo negativo: súmale $180^\circ$ para que $2\theta$ quede entre $0^\circ$ y $180^\circ$` : ''}. Después divide entre $2$.`,
          math: r`2\theta \approx ${roundTo(dos, 2)}^\circ \;\Rightarrow\; \theta \approx ${thetaR}^\circ`,
        };
      }
    }
  })();

  return {
    variant: 'angulo',
    statement: [
      r`Halla el ángulo de rotación $\theta$, con $0^\circ < \theta < 90^\circ$, que elimina el término $xy$ de la ecuación`,
      `$$${eq}$$`,
      exacto ? r`Escribe $\theta$ en grados.` : r`Escribe $\theta$ en grados, redondeado a un decimal.`,
    ].join('\n\n'),
    answer,
    oracle: { kind: 'value', expr: oracleExpr },
    calc: kind === 'pit',
    seconds: kind === 'pit' ? 120 : 70,
    hints: [
      r`El ángulo que elimina $xy$ cumple $\cot 2\theta = \frac{A - C}{B}$, donde $A$, $B$ y $C$ son los coeficientes de $x^{2}$, $xy$ y $y^{2}$.`,
      sq3
        ? r`Aquí $B = ${bShown}$ lleva $\sqrt{3}$. Los términos $x$, $y$ y el número no intervienen en el ángulo.`
        : r`Los términos con $x$, $y$ y el término independiente no intervienen en el ángulo. Al final, recuerda dividir entre $2$.`,
    ],
    solution: [
      step(
        r`Identifica los coeficientes de $x^{2}$, de $xy$ y de $y^{2}$; los términos lineales y el número no afectan al ángulo.`,
        r`A = ${A}, \qquad B = ${bShown}, \qquad C = ${C}`,
      ),
      step(
        r`Calcula $\cot 2\theta = \frac{A - C}{B}$.`,
        cotMath,
        { prompt: r`¿Cuánto vale $A - C$?`, answer: ans.num(d) },
      ),
      step(dosTheta.text, dosTheta.math),
      step(r`El ángulo de rotación es $\theta = ${exacto ? theta : thetaR}^\circ$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: coordenadas en los dos sistemas                                */
/* -------------------------------------------------------------------------- */

function coordenadas(rng: Rng, level: Level): Problem {
  const pool: (keyof typeof ANGS)[] = level === 1 ? ['d30', 'd60', 'd45'] : level === 2 ? ['d30', 'd45', 'd60', 'pa', 'pb'] : ['pa', 'pb'];
  const key = rng.pick(pool);
  const ang = ANGS[key];
  const nuevas = level === 1 ? true : rng.bool(); // true: (x', y') → (x, y)
  const sinS = nuevas ? ang.sin : { rat: ang.sin.rat.neg(), rad: ang.sin.rad.neg() };

  let xi = F(1);
  let yi = F(1);
  let out = rotate(xi, yi, ang.cos, sinS);
  for (let i = 0; i < 200; i++) {
    const mult = key === 'd30' || key === 'd60' ? 2 : key === 'd45' ? 1 : level === 3 ? 1 : 5;
    let a = rng.intNZ(-4, 4);
    let b = rng.intNZ(-4, 4);
    if (key === 'd45' && (a - b) % 2 !== 0) b += b < 4 ? 1 : -1; // misma paridad
    if (key === 'd45' && (b === 0 || a === b || a === -b)) continue;
    xi = F(a * mult);
    yi = F(b * mult);
    out = rotate(xi, yi, ang.cos, sinS);
    if (!isZeroR(out.x) && !isZeroR(out.y)) break;
  }

  const rho = ang.rho;
  const [nx, ny] = nuevas ? ['x', 'y'] : ["x'", "y'"];
  const [ix, iy] = nuevas ? ["x'", "y'"] : ['x', 'y'];
  const P = fmt.point(xi, yi);
  const xTex = texR(out.x, rho);
  const yTex = texR(out.y, rho);
  const xEx = exR(out.x, rho);
  const yEx = exR(out.y, rho);
  const c = ang.cosTex;
  const s = ang.sinTex;
  const px = fmt.paren(xi);
  const py = fmt.paren(yi);

  const statement = nuevas
    ? r`Los ejes coordenados se giran en sentido antihorario un ángulo ${ang.stmt}. Un punto tiene coordenadas $(x', y') = ${P}$ en los ejes girados. Halla sus coordenadas $(x, y)$ en los ejes originales. Escribe valores exactos.`
    : r`Los ejes coordenados se giran en sentido antihorario un ángulo ${ang.stmt}. Un punto tiene coordenadas $(x, y) = ${P}$ en los ejes originales. Halla sus coordenadas $(x', y')$ en los ejes girados. Escribe valores exactos.`;

  const f1 = nuevas ? r`x = x'\cos\theta - y'\sen\theta` : r`x' = x\cos\theta + y\sen\theta`;
  const f2 = nuevas ? r`y = x'\sen\theta + y'\cos\theta` : r`y' = -x\sen\theta + y\cos\theta`;
  const m1 = nuevas
    ? r`x = ${px}\left(${c}\right) - ${py}\left(${s}\right) = ${xTex}`
    : r`x' = ${px}\left(${c}\right) + ${py}\left(${s}\right) = ${xTex}`;
  const m2 = nuevas
    ? r`y = ${px}\left(${s}\right) + ${py}\left(${c}\right) = ${yTex}`
    : r`y' = -${px}\left(${s}\right) + ${py}\left(${c}\right) = ${yTex}`;

  return {
    variant: 'coordenadas',
    statement,
    answer: ans.tuple([xEx, yEx]),
    seconds: level === 3 ? 110 : 80,
    hints: [
      nuevas
        ? r`Usa $x = x'\cos\theta - y'\sen\theta$ y $y = x'\sen\theta + y'\cos\theta$.`
        : r`Para pasar de $(x, y)$ a $(x', y')$ usa $x' = x\cos\theta + y\sen\theta$ y $y' = -x\sen\theta + y\cos\theta$.`,
      key === 'pa' || key === 'pb'
        ? r`Ya conoces $\cos\theta$ y $\sen\theta$: sustitúyelos tal cual, sin buscar el ángulo.`
        : r`Recuerda los valores exactos de $\cos\theta$ y $\sen\theta$ para ese ángulo.`,
    ],
    solution: [
      step(
        nuevas
          ? r`Escribe las fórmulas de rotación que dan las coordenadas originales $(x, y)$ a partir de las nuevas $(x', y')$.`
          : r`Escribe las fórmulas de rotación que dan las coordenadas nuevas $(x', y')$ a partir de las originales $(x, y)$.`,
        `${f1}, \\qquad ${f2}`,
      ),
      step(
        key === 'pa' || key === 'pb' ? r`Toma los valores dados de $\cos\theta$ y $\sen\theta$.` : r`Recuerda los valores exactos de $\cos\theta$ y $\sen\theta$.`,
        r`\cos\theta = ${c}, \qquad \sen\theta = ${s}`,
      ),
      step(r`Sustituye $(${ix}, ${iy}) = ${P}$ para obtener $${nx}$.`, m1, {
        prompt: r`¿Cuánto vale $${nx}$?`,
        answer: askR(out.x, rho),
      }),
      step(r`Ahora obtén $${ny}$ con la segunda fórmula.`, m2),
      step(r`Las coordenadas en los ejes ${nuevas ? 'originales' : 'girados'} son $(${nx}, ${ny}) = \left(${xTex},\; ${yTex}\right)$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuación en los ejes girados                                   */
/* -------------------------------------------------------------------------- */

function ecuacionNueva(rng: Rng, level: Level): Problem {
  let A = 0;
  let B = 0;
  let C = 0;
  let a = 0;
  let b = 0;
  let key: keyof typeof ANGS = 'd45';
  const Fc = rng.intNZ(-12, 12);

  if (level < 3) {
    key = 'd45';
    for (let i = 0; i < 100; i++) {
      A = level === 1 ? 0 : rng.int(-5, 5);
      C = A;
      B = 2 * rng.intNZ(-4, 4);
      a = A + B / 2;
      b = A - B / 2;
      if (a !== 0 && b !== 0) break;
    }
  } else {
    key = rng.pick(['pa', 'pb'] as const);
    const tau = rng.sign();
    for (let i = 0; i < 100; i++) {
      b = rng.intNZ(-9, 9);
      a = b + 25 * tau;
      if (a !== 0) break;
    }
  }
  const ang = ANGS[key];
  if (level === 3) {
    A = F(a).mul(ang.c2).add(F(b).mul(ang.s2)).toNumber();
    C = F(a).mul(ang.s2).add(F(b).mul(ang.c2)).toNumber();
    B = F(2 * (a - b)).mul(ang.cs).toNumber();
  }
  // Coeficientes obtenidos al sustituir (deben coincidir con a y b).
  const aa = F(A).mul(ang.c2).add(F(B).mul(ang.cs)).add(F(C).mul(ang.s2));
  const bb = F(A).mul(ang.s2).sub(F(B).mul(ang.cs)).add(F(C).mul(ang.c2));
  const cross = F(2 * (C - A)).mul(ang.cs).add(F(B).mul(ang.c2.sub(ang.s2)));
  if (!aa.equals(a) || !bb.equals(b) || !cross.isZero()) throw new Error('rotacion-ejes: coeficientes inconsistentes');

  const lhs = fmt.terms([[A, 'x^{2}'], [B, 'xy'], [C, 'y^{2}']]);
  const c = ang.cosTex;
  const s = ang.sinTex;

  return {
    variant: 'ecuacion-nueva',
    statement: r`Los ejes se giran en sentido antihorario un ángulo ${ang.stmt} para eliminar el término $xy$ de la ecuación $${lhs} = ${Fc}$. En los ejes girados la ecuación queda $a\,x'^{2} + b\,y'^{2} = ${Fc}$. Halla $a$ y $b$.`,
    answer: ans.multi([
      [r`$a$`, ans.num(a)],
      [r`$b$`, ans.num(b)],
    ]),
    oracle: [
      { kind: 'value', expr: `(${A})*(${ang.cosEx})^2 + (${B})*(${ang.cosEx})*(${ang.sinEx}) + (${C})*(${ang.sinEx})^2`, part: 0 },
      { kind: 'value', expr: `(${A})*(${ang.sinEx})^2 - (${B})*(${ang.cosEx})*(${ang.sinEx}) + (${C})*(${ang.cosEx})^2`, part: 1 },
    ],
    seconds: level === 3 ? 180 : 110,
    hints: [
      r`Sustituye $x = x'\cos\theta - y'\sen\theta$ y $y = x'\sen\theta + y'\cos\theta$ en la ecuación y reúne los términos con $x'^{2}$ y con $y'^{2}$.`,
      r`El coeficiente de $x'^{2}$ es $A\cos^{2}\theta + B\sen\theta\cos\theta + C\sen^{2}\theta$; el de $y'^{2}$ es $A\sen^{2}\theta - B\sen\theta\cos\theta + C\cos^{2}\theta$.`,
    ],
    solution: [
      step(
        r`Escribe $x$ e $y$ en términos de $x'$ e $y'$ con las fórmulas de rotación y los valores de $\cos\theta$ y $\sen\theta$.`,
        r`x = ${c}\,x' - ${s}\,y', \qquad y = ${s}\,x' + ${c}\,y'`,
      ),
      step(
        r`Al sustituir en $Ax^{2} + Bxy + Cy^{2}$ y desarrollar, el coeficiente de $x'^{2}$ es $A\cos^{2}\theta + B\sen\theta\cos\theta + C\sen^{2}\theta$. Usa $\cos^{2}\theta = ${fmt.num(ang.c2)}$, $\sen^{2}\theta = ${fmt.num(ang.s2)}$ y $\sen\theta\cos\theta = ${fmt.num(ang.cs)}$.`,
        r`a = ${fmt.paren(A)}\cdot ${fmt.paren(ang.c2)} + ${fmt.paren(B)}\cdot ${fmt.paren(ang.cs)} + ${fmt.paren(C)}\cdot ${fmt.paren(ang.s2)} = ${a}`,
        { prompt: r`¿Cuánto vale el coeficiente de $x'^{2}$?`, answer: ans.num(a) },
      ),
      step(
        r`El coeficiente de $y'^{2}$ es $A\sen^{2}\theta - B\sen\theta\cos\theta + C\cos^{2}\theta$.`,
        r`b = ${fmt.paren(A)}\cdot ${fmt.paren(ang.s2)} - ${fmt.paren(B)}\cdot ${fmt.paren(ang.cs)} + ${fmt.paren(C)}\cdot ${fmt.paren(ang.c2)} = ${b}`,
        { prompt: r`¿Cuánto vale el coeficiente de $y'^{2}$?`, answer: ans.num(b) },
      ),
      step(
        r`Comprueba que el término $x'y'$ desaparece: su coeficiente $2(C - A)\sen\theta\cos\theta + B(\cos^{2}\theta - \sen^{2}\theta)$ vale $0$. El término independiente no cambia con el giro.`,
      ),
      step(r`La ecuación en los ejes girados es $${fmt.terms([[a, "x'^{2}"], [b, "y'^{2}"]])} = ${Fc}$, así que $a = ${a}$ y $b = ${b}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/rotacion-ejes',

  lesson: {
    intro: r`Cuando una ecuación de segundo grado tiene término $xy$, la cónica está inclinada respecto a los ejes. Si giras los ejes un ángulo $\theta$ bien elegido, la misma curva se describe con nuevas coordenadas $(x', y')$ en las que el término cruzado desaparece y la ecuación vuelve a ser una cónica «derecha». Este tema enseña a hallar ese ángulo y a pasar de unas coordenadas a otras.`,

    visual: {
      text: r`En la primera figura, la hipérbola \azul{$xy = 2$} está inclinada. Los ejes girados 45° están dibujados con líneas: el eje \naranja{$x'$} y el eje \verde{$y'$}. Respecto a ellos la hipérbola es «derecha», y su ecuación pasa a ser $x'^{2} - y'^{2} = 4$, sin término cruzado. El ángulo \morado{$\theta$} es lo que giraste.

En la segunda figura, el punto rojo $P$ tiene coordenadas originales \azul{$(x, y) = (3, 1)$}. Si te mueves sobre el eje \naranja{$x'$} y luego en perpendicular sobre el eje \verde{$y'$}, llegas al mismo punto con otras coordenadas: \naranja{$x' = 2\sqrt{2}$} y \verde{$y' = -\sqrt{2}$} (negativa porque hay que bajar respecto al eje $x'$).`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-5, 5],
            equalAspect: true,
            implicit: [{ expr: 'x*y - 2', color: 'azul' }],
            fns: [
              { expr: 'x', color: 'naranja', dashed: true, label: r`x'` },
              { expr: '-x', color: 'verde', dashed: true, label: r`y'` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.5, from: 0, to: 'pi/4', color: 'morado', label: r`\theta` }],
            alt: 'Una hipérbola azul con ramas en el primer y tercer cuadrantes, y dos líneas punteadas a 45 grados que son los ejes girados: una naranja que sube y una verde que baja. Un arco morado marca el ángulo de giro.',
          }),
          caption: r`Con $\theta = 45^\circ$, los ejes girados \naranja{$x'$} y \verde{$y'$} coinciden con los ejes de simetría de la hipérbola $xy = 2$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-3, 4],
            equalAspect: true,
            fns: [
              { expr: 'x', color: 'naranja', dashed: true, label: r`x'` },
              { expr: '-x', color: 'verde', dashed: true, label: r`y'` },
            ],
            segments: [
              { from: [0, 0], to: [3, 0], color: 'azul', label: r`x = 3` },
              { from: [3, 0], to: [3, 1], color: 'azul', label: r`y = 1` },
              { from: [0, 0], to: [2, 2], color: 'naranja' },
              { from: [2, 2], to: [3, 1], color: 'verde' },
            ],
            points: [{ x: 3, y: 1, color: 'rojo', label: r`P` }],
            alt: 'El punto P con coordenadas tres, uno. Se llega a él por dos caminos: tres a la derecha y uno arriba (azul), o dos raíz de dos a lo largo del eje girado naranja y luego raíz de dos hacia abajo en perpendicular (verde).',
          }),
          caption: r`Mismo punto, dos «direcciones»: en los ejes originales \azul{$(3, 1)$}; en los girados \naranja{$x' = 2\sqrt{2}$}, \verde{$y' = -\sqrt{2}$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una hoja con una elipse dibujada en diagonal. Si giras la hoja, la elipse se acuesta y queda derecha. Girar los ejes es lo mismo, pero al revés: dejas la curva quieta y giras los ejes hasta que queden alineados con ella. ' +
        'Cuando eso pasa, el término de equis por ye desaparece de la ecuación. ' +
        'El ángulo correcto sale de una sola regla: la cotangente del doble del ángulo es igual a la diferencia entre el coeficiente de equis al cuadrado y el de ye al cuadrado, dividida entre el coeficiente de equis por ye. ' +
        'Si esos dos coeficientes cuadráticos son iguales, la cotangente vale cero y el ángulo es de cuarenta y cinco grados. ' +
        'Después, para cambiar de coordenadas, usas coseno y seno del ángulo. La equis original es equis nueva por coseno, menos ye nueva por seno. ' +
        'Y la ye original es equis nueva por seno, más ye nueva por coseno. Recuerda siempre hallar el doble del ángulo y luego dividir entre dos.',
      mnemonic: 'Cotangente del doble: A menos C, sobre B. Después, mitad.',
      selfTalk: '¿Por qué el ángulo de giro es de cuarenta y cinco grados cuando los coeficientes de equis al cuadrado y de ye al cuadrado son iguales?',
    },

    reading: {
      text: r`**Definición.** Una **rotación de ejes** de ángulo $\theta$ (en sentido antihorario) cambia las coordenadas $(x, y)$ por $(x', y')$ mediante
$$x = x'\cos\theta - y'\sen\theta, \qquad y = x'\sen\theta + y'\cos\theta,$$
y la inversa es $x' = x\cos\theta + y\sen\theta$, $\;y' = -x\sen\theta + y\cos\theta$.

**Eliminar el término $xy$.** Si $Ax^{2} + Bxy + Cy^{2} + Dx + Ey + F = 0$ con $B \neq 0$, al sustituir se obtiene un término $x'y'$ con coeficiente $(C - A)\sen 2\theta + B\cos 2\theta$. Se anula cuando
$$\cot 2\theta = \frac{A - C}{B}, \qquad 0^\circ < \theta < 90^\circ.$$

**Procedimiento.**

1. Identifica $A$, $B$ y $C$.
2. Calcula $\cot 2\theta = \frac{A - C}{B}$ y halla $2\theta$ entre $0^\circ$ y $180^\circ$.
3. Divide entre $2$ para obtener $\theta$.
4. Sustituye $x$ e $y$ con las fórmulas de rotación y simplifica.

**Notas.**

- Si $A = C$, entonces $\cot 2\theta = 0$, $2\theta = 90^\circ$ y $\theta = 45^\circ$.
- Los nuevos coeficientes son $A' = A\cos^{2}\theta + B\sen\theta\cos\theta + C\sen^{2}\theta$ y $C' = A\sen^{2}\theta - B\sen\theta\cos\theta + C\cos^{2}\theta$; se cumple $A' + C' = A + C$.
- El discriminante $B^{2} - 4AC$ no cambia al rotar: el tipo de cónica es el mismo.`,
      terms: [
        { term: 'Rotación de ejes', def: r`Cambio de coordenadas que gira los ejes un ángulo $\theta$ alrededor del origen sin mover la curva.` },
        { term: 'Término cruzado', def: r`El término $Bxy$; indica que los ejes de la cónica no son paralelos a los de coordenadas.` },
        { term: 'Ángulo de rotación', def: r`El $\theta$ entre $0^\circ$ y $90^\circ$ con $\cot 2\theta = \frac{A - C}{B}$ que elimina el término cruzado.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $\theta$ (el ángulo de giro, en grados) y observa los ejes girados \naranja{$x'$} y \verde{$y'$} sobre la elipse $3x^{2} + 2xy + 3y^{2} = 8$. Antes de moverlo, **predice** qué ángulo alineará los ejes con la elipse. Luego mira la lectura «coeficiente de $x'y'$»: es el que debe valer $0$. Encuentra el ángulo donde se anula, ¿coincide con lo que da $\cot 2\theta = \frac{A - C}{B}$? Prueba también $\theta = 0^\circ$ y $\theta = 90^\circ$: ¿qué coeficiente tiene $x'y'$ en cada uno y por qué?`,
      explore: {
        params: [{ name: 'h', label: r`\theta\ (^\circ)`, min: 0, max: 90, step: 5, value: 0 }],
        graph: graph({
          x: [-3, 3],
          y: [-3, 3],
          equalAspect: true,
          implicit: [{ expr: '3x^2 + 2*x*y + 3y^2 - 8', color: 'azul' }],
          segments: [
            { from: ['-2.8*cos(h*pi/180)', '-2.8*sin(h*pi/180)'], to: ['2.8*cos(h*pi/180)', '2.8*sin(h*pi/180)'], color: 'naranja', arrow: true, label: r`x'` },
            { from: ['2.8*sin(h*pi/180)', '-2.8*cos(h*pi/180)'], to: ['-2.8*sin(h*pi/180)', '2.8*cos(h*pi/180)'], color: 'verde', arrow: true, label: r`y'` },
          ],
          alt: 'Una elipse azul inclinada a 45 grados y dos ejes con flecha, uno naranja y otro verde, que giran al mover el deslizador.',
        }),
        readouts: [
          { label: r`Ángulo $\theta$ (grados)`, expr: 'h', decimals: 0 },
          { label: r`Coeficiente de $x'y'$`, expr: '2*cos(2*h*pi/180)', decimals: 2 },
        ],
        prompt: r`Gira los ejes hasta que el coeficiente de $x'y'$ valga $0$: entonces \naranja{$x'$} y \verde{$y'$} quedan sobre los ejes de la elipse.`,
      },
    },

    formulas: [
      r`x = x'\cos\theta - y'\sen\theta, \qquad y = x'\sen\theta + y'\cos\theta`,
      r`x' = x\cos\theta + y\sen\theta, \qquad y' = -x\sen\theta + y\cos\theta`,
      r`\cot 2\theta = \frac{A - C}{B}, \qquad 0^\circ < \theta < 90^\circ`,
      r`A' = A\cos^{2}\theta + B\sen\theta\cos\theta + C\sen^{2}\theta`,
      r`C' = A\sen^{2}\theta - B\sen\theta\cos\theta + C\cos^{2}\theta`,
    ],

    mistakes: [
      {
        wrong: r`Para $2x^{2} + 4xy + 2y^{2} = 5$: $\cot 2\theta = 0$, así que $\theta = 90^\circ$.`,
        right: r`$2\theta = 90^\circ$, y entonces $\theta = 45^\circ$.`,
        why: r`La regla da el **doble** del ángulo. Después de encontrar $2\theta$ hay que dividir entre $2$.`,
      },
      {
        wrong: r`$\tan 2\theta = \dfrac{A - C}{B}$`,
        right: r`$\cot 2\theta = \dfrac{A - C}{B}$, es decir, $\tan 2\theta = \dfrac{B}{A - C}$.`,
        why: r`Se confunde la cotangente con la tangente. Si lo usas con la tangente, el cociente queda invertido y el ángulo sale mal (salvo en $45^\circ$).`,
      },
      {
        wrong: r`$x = x'\cos\theta + y'\sen\theta$`,
        right: r`$x = x'\cos\theta - y'\sen\theta$`,
        why: r`Los signos de las fórmulas no son intercambiables. Compruébalo con $\theta = 90^\circ$: el eje $x'$ apunta hacia arriba, así que el punto $(x', y') = (1, 0)$ debe ser $(x, y) = (0, 1)$.`,
      },
    ],

    realWorld: r`En ingeniería, los esfuerzos principales de un material se hallan girando los ejes hasta que desaparece el término cruzado; el mismo método simplifica cualquier ecuación cuadrática en dos variables.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'coordenadas':
        return coordenadas(rng, level);
      case 'ecuacion-nueva':
        return ecuacionNueva(rng, level);
      default:
        return angulo(rng, level);
    }
  },
});
