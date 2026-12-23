/**
 * Área de la superficie z = f(x, y) sobre una región D: A = ∬_D √(1 + f_x² + f_y²) dA.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, val, valAns, mpTex, mpEx, mono, collect, type MP, type Surd } from './_integrales-multiples-b';

const VARIANTS = ['plano', 'integrando', 'polar', 'triangulo'] as const;
type Variant = (typeof VARIANTS)[number];

/** Raíz simplificada de un entero positivo, en LaTeX. */
const root = (n: number): string => val([[F(1), n]]).tex;

/* -------------------------------------------------------------------------- */
/*  Variante 1: planos                                                         */
/* -------------------------------------------------------------------------- */

function plano(rng: Rng, level: Level): Problem {
  const a = level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 4);
  const b = level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 4);
  const c = rng.int(-5, 8);
  const zTex = fmt.terms([[a, 'x'], [b, 'y'], [c, '']]);
  const n = 1 + a * a + b * b;
  const shape = level === 1 ? 'rect' : level === 2 ? rng.pick(['rect', 'triangulo', 'disco']) : rng.pick(['triangulo', 'disco', 'anillo']);
  const p = rng.int(2, 6);
  const q = rng.int(2, 6);
  const R = rng.int(2, 5);
  const R0 = rng.int(1, R - 1);

  let desc: string;
  let areaD: Frac;
  let pi = false;
  let why: string;
  let limits: [number | string, number | string][];
  let vars: string[] = ['y', 'x'];
  let jac = '';
  if (shape === 'rect') {
    desc = r`el rectángulo $0 \le x \le ${p}$, $0 \le y \le ${q}$`;
    areaD = F(p * q);
    why = r`Es un rectángulo: base por altura, $${p}\cdot ${q}$.`;
    limits = [[0, q], [0, p]];
  } else if (shape === 'triangulo') {
    desc = r`el triángulo con vértices $(0,0)$, $(${p}, 0)$ y $(0, ${q})$`;
    areaD = F(p * q, 2);
    why = r`Es un triángulo rectángulo: base por altura entre dos, $\frac{${p}\cdot ${q}}{2}$.`;
    limits = [[0, `${q}*(1 - x/${p})`], [0, p]];
  } else {
    pi = true;
    vars = ['r', 'theta'];
    jac = '*r';
    if (shape === 'disco') {
      desc = r`el disco $x^{2} + y^{2} \le ${R * R}$`;
      areaD = F(R * R);
      why = r`Es un disco de radio $${R}$: su área es $\pi\cdot ${R}^{2}$.`;
      limits = [[0, R], [0, '2pi']];
    } else {
      desc = r`el anillo $${R0 * R0} \le x^{2} + y^{2} \le ${R * R}$`;
      areaD = F(R * R - R0 * R0);
      why = r`Es un anillo: disco grande menos disco chico, $\pi\left(${R * R} - ${R0 * R0}\right)$.`;
      limits = [[R0, R], [0, '2pi']];
    }
  }
  const terms: Surd[] = [[areaD, n]];
  const res = val(terms, pi);
  const dVal = val([[areaD, 1]], pi);

  return {
    variant: 'plano',
    statement: r`Calcula el área de la parte del plano $z = ${zTex}$ que está sobre ${desc}. Da el valor exacto.`,
    answer: valAns(terms, pi),
    oracle: { kind: 'multi-integral', f: `sqrt(${n})${jac}`, vars, limits },
    traps: [
      { answer: dVal.expr, message: r`Esa es el área de la región $D$ en el plano $xy$. La superficie está inclinada: multiplica por $\sqrt{1 + f_x^{2} + f_y^{2}}$.` },
    ],
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Calcula $f_x$ y $f_y$; en un plano son constantes, así que la raíz sale de la integral.`,
      r`El área buscada es $\sqrt{1 + f_x^{2} + f_y^{2}}$ por el área de la región.`,
    ],
    solution: [
      step(r`Deriva $f(x,y) = ${zTex}$ respecto a cada variable.`, r`f_x = ${a}, \qquad f_y = ${b}`),
      step(r`Forma el factor que convierte área en el plano $xy$ en área sobre la superficie.`, r`\sqrt{1 + f_x^{2} + f_y^{2}} = \sqrt{1 + ${a * a} + ${b * b}} = ${root(n)}`, {
        prompt: r`¿Cuánto vale $\sqrt{1 + f_x^{2} + f_y^{2}}$?`,
        answer: valAns([[F(1), n]]),
      }),
      step(why, r`\text{área}(D) = ${dVal.tex}`),
      step(r`Como el factor es constante, $A = \iint_D ${root(n)}\,dA = ${root(n)}\cdot\text{área}(D)$.`, r`A = ${res.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: escribir el integrando                                         */
/* -------------------------------------------------------------------------- */

function integrando(rng: Rng, level: Level): Problem {
  const a = level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5);
  const b = level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5);
  let fx: MP;
  let fy: MP;
  let f: MP;
  if (level === 1) {
    f = [mono(a, 2), mono(b, 0, 2)];
    fx = [mono(2 * a, 1)];
    fy = [mono(2 * b, 0, 1)];
  } else if (level === 2) {
    if (rng.bool()) {
      f = [mono(a, 1, 1), mono(b, 0, 2)];
      fx = [mono(a, 0, 1)];
      fy = [mono(a, 1), mono(2 * b, 0, 1)];
    } else {
      f = [mono(a, 2), mono(b, 0, 1)];
      fx = [mono(2 * a, 1)];
      fy = [mono(b)];
    }
  } else {
    if (rng.bool()) {
      f = [mono(a, 3), mono(b, 1, 1)];
      fx = [mono(3 * a, 2), mono(b, 0, 1)];
      fy = [mono(b, 1)];
    } else {
      f = [mono(a, 2, 1), mono(b, 0, 1)];
      fx = [mono(2 * a, 1, 1)];
      fy = [mono(a, 2), mono(b)];
    }
  }
  f = collect(f);
  const sq = (p: MP): string => (p.length === 1 && p[0]!.e.every((k) => k === 0) ? r`${fmt.paren(p[0]!.c)}^{2}` : r`\left(${mpTex(p)}\right)^{2}`);
  const inside = `1 + (${mpEx(fx)})^2 + (${mpEx(fy)})^2`;
  const gTex = r`\sqrt{1 + ${sq(fx)} + ${sq(fy)}}`;
  return {
    variant: 'integrando',
    statement: r`El área de la superficie $z = ${mpTex(f)}$ sobre una región $D$ es $A = \iint_D g(x,y)\,dA$. Escribe la función $g(x,y)$.`,
    answer: ans.expr(`sqrt(${inside})`, { vars: ['x', 'y'] }),
    traps: [
      { answer: inside, message: r`Falta la raíz cuadrada: el integrando es $\sqrt{1 + f_x^{2} + f_y^{2}}$.` },
      { answer: `sqrt((${mpEx(fx)})^2 + (${mpEx(fy)})^2)`, message: r`Falta el $1$ dentro de la raíz: sin él, una superficie horizontal tendría área cero.` },
      { answer: `sqrt(1 + (${mpEx(f)})^2)`, message: r`Dentro de la raíz van las derivadas parciales $f_x$ y $f_y$, no la función.` },
    ],
    seconds: level === 1 ? 45 : 75,
    hints: [
      r`La fórmula es $g = \sqrt{1 + f_x^{2} + f_y^{2}}$.`,
      r`Al derivar respecto a una variable, trata la otra como constante.`,
    ],
    solution: [
      step(r`Deriva respecto a $x$ (con $y$ constante).`, r`f_x = ${mpTex(fx)}`, { prompt: r`Si la superficie es $z = f(x, y)$, ¿cuál es $f_x$?`, answer: ans.expr(mpEx(fx), { vars: ['x', 'y'] }) }),
      step(r`Deriva respecto a $y$ (con $x$ constante).`, r`f_y = ${mpTex(fy)}`, { prompt: r`Si la superficie es $z = f(x, y)$, ¿cuál es $f_y$?`, answer: ans.expr(mpEx(fy), { vars: ['x', 'y'] }) }),
      step(r`Sustituye en la fórmula. No se puede «sacar la raíz» término a término.`, r`g(x,y) = ${gTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: superficies sobre discos y anillos (coordenadas polares)       */
/* -------------------------------------------------------------------------- */

interface PolarCase {
  k: Frac;
  /** Radios al cuadrado. */
  s0: number;
  s1: number;
}

function polarCase(rng: Rng, level: Level): PolarCase {
  if (level === 1) {
    // k = 1/2: 1 + r²; R² + 1 cuadrado perfecto para que no queden radicales.
    return { k: F(1, 2), s0: 0, s1: rng.pick([3, 8, 15, 24, 35]) };
  }
  if (level === 2) {
    const k = rng.pick([F(1, 2), F(1), F(3, 2), F(2)]);
    return { k, s0: 0, s1: rng.pick([1, 2, 3, 4, 6, 9]) };
  }
  const k = rng.pick([F(1, 2), F(1)]);
  const s0 = rng.pick([1, 2, 3, 4]);
  return { k, s0, s1: s0 + rng.int(1, 8) };
}

function polar(rng: Rng, level: Level): Problem {
  const { k, s0, s1 } = polarCase(rng, level);
  const kind = level === 1 ? 'paraboloide' : rng.pick(['paraboloide', 'silla', 'xy']);
  const c = rng.int(0, 5);
  const twoK = k.mul(2);
  const q = twoK.mul(twoK); // 4k²: 1 + q r² bajo la raíz
  const qn = q.n; // q es entero para los k usados
  const M1 = 1 + qn * s1;
  const M0 = 1 + qn * s0;

  let zTex: string;
  let fx: string;
  let fy: string;
  if (kind === 'paraboloide') {
    zTex = fmt.terms([[k, 'x^{2}'], [k, 'y^{2}'], [c, '']]);
    fx = fmt.coef(twoK, 'x');
    fy = fmt.coef(twoK, 'y');
  } else if (kind === 'silla') {
    zTex = fmt.terms([[k, 'x^{2}'], [k.neg(), 'y^{2}'], [c, '']]);
    fx = fmt.coef(twoK, 'x');
    fy = fmt.coef(twoK.neg(), 'y');
  } else {
    zTex = fmt.terms([[twoK, 'xy'], [c, '']]);
    fx = fmt.coef(twoK, 'y');
    fy = fmt.coef(twoK, 'x');
  }

  const rad = (s: number): string => root(s);
  const desc =
    s0 === 0 ? r`el disco $x^{2} + y^{2} \le ${s1}$` : r`el anillo $${s0} \le x^{2} + y^{2} \le ${s1}$`;

  // A = 2π/(3q) (M1^{3/2} - M0^{3/2})
  const coef = F(2, 3 * qn);
  const terms: Surd[] = [
    [coef.mul(M1), M1],
    [coef.mul(M0).neg(), M0],
  ];
  const res = val(terms, true);
  const half: Surd[] = [
    [F(M1, 3 * qn), M1],
    [F(-M0, 3 * qn), M0],
  ];
  const radialInner = val(half);
  const pw = (M: number): string => (M === 1 ? '1' : r`${M}^{3/2}`);
  const g = r`\sqrt{1 + ${fmt.coef(q, 'r^{2}')}}`;

  return {
    variant: 'polar',
    statement: r`Calcula el área de la parte de la superficie $z = ${zTex}$ que está sobre ${desc}. Da el valor exacto.`,
    answer: valAns(terms, true),
    oracle: {
      kind: 'multi-integral',
      f: `r*sqrt(1 + ${qn}*r^2)`,
      vars: ['r', 'theta'],
      limits: [[s0 === 0 ? 0 : `sqrt(${s0})`, `sqrt(${s1})`], [0, '2pi']],
    },
    traps: [
      {
        answer: val(
          [
            [F(1, qn).mul(M1), M1],
            [F(-M0, qn), M0],
          ],
          true,
        ).expr,
        message: r`Al integrar $u^{1/2}$ queda $\frac{2}{3}u^{3/2}$: revisa ese $\frac{2}{3}$.`,
      },
    ],
    seconds: level === 1 ? 150 : 200,
    calc: false,
    hints: [
      r`Calcula $1 + f_x^{2} + f_y^{2}$: depende solo de $x^{2} + y^{2}$, así que conviene usar polares.`,
      r`Con $dA = r\,dr\,d\theta$, la sustitución $u = 1 + ${fmt.coef(q, 'r^{2}')}$ resuelve la integral en $r$.`,
    ],
    solution: [
      step(r`Deriva parcialmente y forma el integrando.`, r`f_x = ${fx}, \quad f_y = ${fy} \;\Rightarrow\; \sqrt{1 + f_x^{2} + f_y^{2}} = \sqrt{1 + ${fmt.coef(q, r`\left(x^{2} + y^{2}\right)`)}}`),
      step(
        r`La región es circular: cambia a polares, con $x^{2} + y^{2} = r^{2}$ y $dA = r\,dr\,d\theta$.`,
        r`A = \int_{0}^{2\pi}\int_{${s0 === 0 ? '0' : rad(s0)}}^{${rad(s1)}} ${g}\; r\,dr\,d\theta`,
      ),
      step(
        r`Sustituye $u = 1 + ${fmt.coef(q, 'r^{2}')}$, $du = ${2 * qn}r\,dr$. Los límites pasan a ser $u = ${M0}$ y $u = ${M1}$.`,
        r`\int ${g}\; r\,dr = \frac{1}{${2 * qn}}\int_{${M0}}^{${M1}} u^{1/2}\,du = \frac{1}{${3 * qn}}\left(${pw(M1)} - ${pw(M0)}\right) = ${radialInner.tex}`,
        { prompt: r`¿Cuánto vale la integral en $r$?`, answer: valAns(half) },
      ),
      step(r`La integral en $\theta$ solo multiplica por $2\pi$.`, r`A = ${res.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: cilindro parabólico sobre un triángulo                         */
/* -------------------------------------------------------------------------- */

function triangulo(rng: Rng, level: Level): Problem {
  // z = (c/2)x² + b y; 1 + f_x² + f_y² = N + c²x²; D: 0 ≤ y ≤ m x, 0 ≤ x ≤ a.
  const c = level === 1 ? rng.int(1, 4) : rng.int(1, 5);
  const b = level === 3 ? rng.intNZ(-3, 3) : 0;
  const m = level === 1 ? 1 : rng.int(1, 4);
  const a = level === 1 ? rng.int(1, 4) : rng.int(1, 3);
  const N = 1 + b * b;
  const M = N + c * c * a * a;
  const zTex = fmt.terms([[F(c, 2), 'x^{2}'], [b, 'y']]);
  const yTop = fmt.coef(m, 'x');
  const k = F(m, 3 * c * c);
  const terms: Surd[] = [
    [k.mul(M), M],
    [k.mul(-N), N],
  ];
  const res = val(terms);
  const inside = `${N} + ${c * c}x^2`;
  const insideTex = `${N} + ${fmt.coef(c * c, 'x^{2}')}`;
  return {
    variant: 'triangulo',
    statement: r`Calcula el área de la parte de la superficie $z = ${zTex}$ que está sobre el triángulo $0 \le x \le ${a}$, $0 \le y \le ${yTop}$. Da el valor exacto.`,
    answer: valAns(terms),
    oracle: {
      kind: 'multi-integral',
      f: `sqrt(${inside})`,
      vars: ['y', 'x'],
      limits: [[0, `${m}*x`], [0, a]],
    },
    seconds: level === 1 ? 160 : 210,
    hints: [
      r`El integrando solo depende de $x$: integra primero en $y$.`,
      r`La integral en $y$ deja un factor $${yTop}$ que sirve para sustituir $u = ${insideTex}$.`,
    ],
    solution: [
      step(r`Deriva parcialmente.`, r`f_x = ${fmt.coef(c, 'x')}, \qquad f_y = ${b}`),
      step(r`Plantea la integral con $y$ como variable interior.`, r`A = \int_{0}^{${a}}\int_{0}^{${yTop}} \sqrt{${insideTex}}\,dy\,dx`),
      step(r`Integra en $y$: la raíz es constante respecto a $y$.`, r`A = \int_{0}^{${a}} ${yTop}\sqrt{${insideTex}}\,dx`, {
        prompt: r`¿Qué función de $x$ queda para integrar?`,
        answer: ans.expr(`${ex.coef(m, 'x')}*sqrt(${inside})`, { vars: ['x'] }),
      }),
      step(
        r`Sustituye $u = ${insideTex}$, $du = ${2 * c * c}x\,dx$; los límites pasan de $u = ${N}$ a $u = ${M}$.`,
        r`A = \frac{${m}}{${2 * c * c}}\int_{${N}}^{${M}} u^{1/2}\,du = ${fmt.frac(m, 3 * c * c)}\left(${M}^{3/2} - ${N === 1 ? '1' : r`${N}^{3/2}`}\right)`,
      ),
      step(r`Simplifica los radicales.`, r`A = ${res.tex}`),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/area-superficie',
  lesson: {
    intro: r`El área de una superficie $z = f(x,y)$ es mayor o igual que el área de su sombra en el plano $xy$, porque la superficie puede estar inclinada. En cada pedacito, el factor $\sqrt{1 + f_x^{2} + f_y^{2}}$ mide cuánto se estira. Al integrar ese factor sobre la región se obtiene el área total.`,
    visual: {
      text: r`Imagina cortar la región en cuadritos. Sobre cada uno, la superficie se parece a un pedacito de su plano tangente. Los dos lados de ese pedacito son el vector \rojo{$\langle 1, 0, f_x\rangle\,\Delta x$} y el vector \verde{$\langle 0, 1, f_y\rangle\,\Delta y$}. El área del paralelogramo que forman es la longitud de su producto cruz:
$$\Delta A \approx \sqrt{1 + \rojo{f_x}^{2} + \verde{f_y}^{2}}\;\Delta x\,\Delta y$$
Si el pedacito es horizontal, el factor vale $1$; cuanto más inclinado, más grande.`,
      figures: [
        {
          figure: space({
            x: [0, 2],
            y: [0, 2],
            z: [0, 3],
            surfaces: [{ expr: 'x + 0.5y', color: 'azul' }, { expr: '0', color: 'gris' }],
            vectors: [
              { from: [0, 0, 0], to: [1, 0, 1], color: 'rojo', label: r`\vec a` },
              { from: [0, 0, 0], to: [0, 1, 0.5], color: 'verde', label: r`\vec b` },
            ],
            alt: 'Un plano azul inclinado sobre un piso gris, con un vector rojo y un vector verde que van por los bordes del plano.',
          }),
          caption: r`El plano azul cubre más área que su sombra gris. Sus lados son el vector \rojo{rojo} y el \verde{verde}.`,
        },
        {
          figure: table({
            headers: [r`plano $z$`, r`$f_x, f_y$`, r`factor $\sqrt{1 + f_x^{2} + f_y^{2}}$`],
            rows: [
              [r`$5$`, r`$0, 0$`, r`$1$`],
              [r`$x$`, r`$1, 0$`, r`$\sqrt{2} \approx 1.41$`],
              [r`$2x + 2y$`, r`$2, 2$`, r`$3$`],
            ],
            alt: 'Tabla de tres planos cada vez más inclinados y su factor de estiramiento: uno, raíz de dos y tres.',
          }),
          caption: r`Más pendiente, más estiramiento.`,
        },
      ],
    },
    auditory: {
      script:
        'Piensa en el techo de una casa. Si quieres saber cuántas tejas necesitas, no basta con medir el piso que está debajo. El techo está inclinado, así que tiene más superficie que su sombra. ' +
        'Con una superficie curva pasa lo mismo, solo que la inclinación cambia de un punto a otro. Por eso la partimos en pedacitos diminutos. Cada pedacito es casi plano. ' +
        'Su área es el área de su sombra, multiplicada por un factor de estiramiento. Ese factor es la raíz cuadrada de: uno, más la derivada respecto a equis al cuadrado, más la derivada respecto a ye al cuadrado. ' +
        'Si la superficie es horizontal, las derivadas valen cero y el factor vale uno: no se estira nada. Al final, sumas todos los pedacitos con una integral doble. Y si la región es redonda, usa coordenadas polares.',
      mnemonic: 'Uno, más las dos pendientes al cuadrado, y todo bajo la raíz.',
      selfTalk: '¿Por qué el factor vale exactamente uno cuando la superficie es un piso horizontal?',
    },
    reading: {
      text: r`**Definición.** Si $f$ tiene derivadas parciales continuas en una región $D$, el área de la superficie $z = f(x,y)$, con $(x,y) \in D$, es
$$A = \iint_D \sqrt{1 + \left(f_x(x,y)\right)^{2} + \left(f_y(x,y)\right)^{2}}\,dA$$

**Procedimiento.**

1. Identifica $f(x,y)$ y la región $D$ en el plano $xy$.
2. Calcula $f_x$ y $f_y$.
3. Simplifica $1 + f_x^{2} + f_y^{2}$.
4. Elige coordenadas (rectangulares o polares) y el orden de integración que hagan posible la integral.
5. Evalúa.

**Notas.**

- Si la superficie es un plano, el factor es constante y $A = \text{factor}\cdot\text{área}(D)$.
- Si $1 + f_x^{2} + f_y^{2}$ depende de $x^{2} + y^{2}$ y $D$ es un disco o un anillo, usa polares: el factor $r$ de $dA$ permite sustituir.
- Es la versión en dos variables de la longitud de arco $\int \sqrt{1 + f'(x)^{2}}\,dx$.`,
      terms: [
        { term: 'Región proyectada', def: r`La región $D$ del plano $xy$ sobre la que está la superficie.` },
        { term: 'Elemento de área', def: r`$dS = \sqrt{1 + f_x^{2} + f_y^{2}}\,dA$: el área de un pedacito de la superficie.` },
      ],
    },
    kinesthetic: {
      activity: r`Haz un corte: el plano $z = mx$ visto de lado es una recta. Mueve $m$ y compara el segmento \gris{gris} (la sombra, de longitud $1$) con el segmento \azul{azul} (sobre la superficie). Antes de mover, **predice** cuánto medirá el azul con $m = 0$ y con $m = 1$. Después, dobla una hoja de papel como techo y comprueba que necesita más papel que el piso que cubre.`,
      explore: {
        params: [{ name: 'm', label: 'm', min: 0, max: 3, step: 0.25, value: 1 }],
        graph: graph({
          x: [-0.5, 1.5],
          y: [-0.5, 3.5],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [1, 0], color: 'gris' },
            { from: [0, 0], to: [1, 'm'], color: 'azul' },
            { from: [1, 0], to: [1, 'm'], color: 'verde', dashed: true },
          ],
          alt: 'Segmento horizontal gris de longitud uno, segmento azul inclinado con pendiente m y segmento verde vertical que los une.',
        }),
        readouts: [{ label: r`Longitud azul $\sqrt{1 + m^{2}}$`, expr: 'sqrt(1 + m^2)', decimals: 2 }],
        prompt: r`¿Cuántas veces más largo es el segmento azul que su sombra?`,
      },
    },
    formulas: [r`A = \iint_D \sqrt{1 + f_x^{2} + f_y^{2}}\,dA`],
    mistakes: [
      {
        wrong: r`$A = \iint_D f(x,y)\,dA$`,
        right: r`$A = \iint_D \sqrt{1 + f_x^{2} + f_y^{2}}\,dA$`,
        why: r`$\iint_D f\,dA$ mide volumen bajo la superficie, no su área.`,
      },
      {
        wrong: r`$\sqrt{1 + 4x^{2} + 4y^{2}} = 1 + 2x + 2y$`,
        right: r`La raíz de una suma no es la suma de las raíces.`,
        why: r`Déjala como raíz y busca un cambio a polares o una sustitución.`,
      },
      {
        wrong: r`En polares: $\int\int \sqrt{1 + 4r^{2}}\,dr\,d\theta$`,
        right: r`$\int\int \sqrt{1 + 4r^{2}}\; r\,dr\,d\theta$`,
        why: r`Falta el factor $r$ de $dA$.`,
      },
    ],
    realWorld: r`Sirve para calcular cuánta lámina, pintura o tela se necesita para cubrir un techo curvo, una antena parabólica o una carpa.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'plano') return plano(rng, level);
    if (v === 'integrando') return integrando(rng, level);
    if (v === 'triangulo') return triangulo(rng, level);
    return polar(rng, level);
  },
});
