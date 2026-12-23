/**
 * Integrales de superficie de funciones escalares: ∬_S f dS = ∬_D f(r(u,v)) |r_u × r_v| du dv.
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { exact, sumT, sumE } from './_calculo-vectorial-b';

const VARIANTS = ['plano', 'cilindro', 'esfera', 'cono-paraboloide'] as const;
type Variant = (typeof VARIANTS)[number];

interface Case {
  surface: string;
  f: string;
  param: string;
  ds: string;
  integrand: string;
  integral: string;
  value: ReturnType<typeof exact>;
  oracle: { f: string; vars: string[]; limits: [string | number, string | number][] };
  dsAsk: { prompt: string; expr: string; vars: string[] };
  seconds: number;
  note?: string;
}

function problem(variant: Variant, c: Case): Problem {
  return {
    variant,
    statement: r`Calcula $\displaystyle\iint_S ${c.f}\,dS$, donde $S$ es ${c.surface}. ${c.value.format}`,
    answer: c.value.answer,
    oracle: { kind: 'multi-integral', ...c.oracle },
    seconds: c.seconds,
    hints: [
      r`Parametriza $S$ y usa $dS = \lVert \mathbf{r}_u \times \mathbf{r}_v \rVert\,du\,dv$.`,
      r`Sustituye la parametrización en la función antes de integrar.`,
    ],
    solution: [
      step(r`Parametriza la superficie.`, c.param),
      step(r`Calcula el elemento de área $dS$.`, c.ds, {
        prompt: c.dsAsk.prompt,
        answer: c.dsAsk.vars.length ? ans.expr(c.dsAsk.expr, { vars: c.dsAsk.vars, domain: { r: [0.2, 3], phi: [0.2, 3] } }) : c.dsAsk.expr.includes('sqrt') ? ans.exact(c.dsAsk.expr) : ans.num(Number(c.dsAsk.expr)),
      }),
      step(r`Sustituye $x$, $y$, $z$ en la función y escribe la integral doble.`, c.integrand),
      step(c.note ?? r`Integra.`, `${c.integral} = ${c.value.tex}`),
    ],
  };
}

/* ---------------------------------- plano --------------------------------- */

function plano(rng: Rng, level: Level): Problem {
  const [p, q] = rng.pick([[2, 2], [2, 3], [1, 1], [1, 2], [1, 3], [4, 8], [2, 4]]);
  const s = 1 + p * p + q * q;
  const root = exact(1, { root: s });
  const rootE = root.expr;
  if (level === 3) {
    // Triángulo del primer octante: z = c - px - qy
    const m = rng.int(1, 3);
    const c = p * q * m;
    const X = c / p;
    const Y = c / q;
    const which = rng.pick(['x', 'y', 'z'] as const);
    const area = Frac.of(X * Y, 2);
    const coef = which === 'x' ? area.mul(Frac.of(X, 3)) : which === 'y' ? area.mul(Frac.of(Y, 3)) : area.mul(Frac.of(c, 3));
    const zS = sumT([[c, ''], [-p, 'x'], [-q, 'y']]);
    const zE = sumE([[c, ''], [-p, 'x'], [-q, 'y']]);
    const integrand = which === 'z' ? zS : which;
    return problem('plano', {
      surface: r`la parte del plano $${sumT([[p, 'x'], [q, 'y'], [1, 'z']])} = ${c}$ en el primer octante`,
      f: which,
      param: r`\mathbf{r}(x,y) = \left\langle x,\; y,\; ${zS} \right\rangle, \quad 0 \le x \le ${X},\; 0 \le y \le ${q === 1 ? r`${c} - ${fmt.coef(p, 'x')}` : r`\frac{${c} - ${fmt.coef(p, 'x')}}{${q}}`}`,
      ds: r`dS = \sqrt{1 + z_x^{2} + z_y^{2}}\,dA = ${root.tex}\,dA`,
      note: r`Integra. Para una función lineal, la integral es su valor en el centroide del triángulo (el promedio de los vértices) por el área $A_D$.`,
      integrand: r`\iint_D ${root.tex}\cdot ${which === 'z' ? r`\left(${integrand}\right)` : integrand}\,dA, \quad D \text{ el triángulo con vértices } (0,0),\,(${X},0),\,(0,${Y})`,
      integral: r`${root.tex}\cdot \bar{${which}}\cdot A_D = ${root.tex}\cdot ${which === 'x' ? Frac.of(X, 3).toLatex() : which === 'y' ? Frac.of(Y, 3).toLatex() : Frac.of(c, 3).toLatex()}\cdot ${area.toLatex()}`,
      value: exact(coef, { root: s }),
      oracle: { f: `(${which === 'z' ? zE : which})*${rootE}`, vars: ['y', 'x'], limits: [[0, `(${c} - ${p}*x)/${q}`], [0, X]] },
      dsAsk: { prompt: r`¿Cuál es el factor de $dA$ en $dS$?`, expr: rootE, vars: [] },
      seconds: 240,
    });
  }
  const c = rng.int(2, 9);
  const A = rng.int(1, 4);
  const B = rng.int(1, 4);
  const zS = sumT([[c, ''], [-p, 'x'], [-q, 'y']]);
  const zE = sumE([[c, ''], [-p, 'x'], [-q, 'y']]);
  const kind = level === 1 ? rng.pick(['x', 'y', 'suma'] as const) : rng.pick(['xy', 'xz', 'z'] as const);
  const AB = A * B;
  let f: string;
  let sub: string;
  let subE: string;
  let inner: Frac;
  if (kind === 'x') { f = 'x'; sub = 'x'; subE = 'x'; inner = Frac.of(A * AB, 2); }
  else if (kind === 'y') { f = 'y'; sub = 'y'; subE = 'y'; inner = Frac.of(B * AB, 2); }
  else if (kind === 'suma') { f = r`(x + y)`; sub = r`(x + y)`; subE = '(x+y)'; inner = Frac.of(AB * (A + B), 2); }
  else if (kind === 'xy') { f = 'xy'; sub = 'xy'; subE = 'x*y'; inner = Frac.of(A * A * B * B, 4); }
  else if (kind === 'z') {
    f = 'z'; sub = r`\left(${zS}\right)`; subE = `(${zE})`;
    inner = Frac.of(c * AB).sub(Frac.of(p * A * AB, 2)).sub(Frac.of(q * B * AB, 2));
  } else {
    f = r`(x + z)`; sub = r`(x + ${zS})`; subE = `(x+${zE})`;
    inner = Frac.of(c * AB).sub(Frac.of((p - 1) * A * AB, 2)).sub(Frac.of(q * B * AB, 2));
  }
  return problem('plano', {
    surface: r`la parte del plano $z = ${zS}$ sobre el rectángulo $0 \le x \le ${A}$, $0 \le y \le ${B}$`,
    f,
    param: r`\mathbf{r}(x,y) = \left\langle x,\; y,\; ${zS} \right\rangle, \quad 0 \le x \le ${A},\; 0 \le y \le ${B}`,
    ds: r`dS = \sqrt{1 + z_x^{2} + z_y^{2}}\,dA = \sqrt{1 + ${p * p} + ${q * q}}\,dA = ${root.tex}\,dA`,
    integrand: r`\int_{0}^{${A}}\int_{0}^{${B}} ${sub}\cdot ${root.tex}\,dy\,dx`,
    integral: r`${root.tex}\int_{0}^{${A}}\int_{0}^{${B}} ${sub}\,dy\,dx = ${root.tex}\cdot ${fmt.paren(inner)}`,
    value: exact(inner, { root: s }),
    oracle: { f: `${subE}*${rootE}`, vars: ['y', 'x'], limits: [[0, B], [0, A]] },
    dsAsk: { prompt: r`¿Cuál es el factor de $dA$ en $dS$?`, expr: rootE, vars: [] },
    seconds: level === 1 ? 120 : 180,
  });
}

/* -------------------------------- cilindro -------------------------------- */

function cilindro(rng: Rng, level: Level): Problem {
  const a = rng.int(2, 5);
  const h = rng.int(1, 6);
  const kind = level === 1 ? rng.pick(['z', 'uno-z'] as const) : level === 2 ? rng.pick(['x2', 'z2', 'y2'] as const) : rng.pick(['x2z', 'mix'] as const);
  const m = rng.int(1, 4);
  let f: string;
  let sub: string;
  let subE: string;
  let coef: Frac;
  let integral: string;
  const cos = `${a}*cos(t)`;
  const sin = `${a}*sin(t)`;
  if (kind === 'z') {
    f = fmt.coef(m, 'z'); sub = fmt.coef(m, 'z'); subE = `${m}*z`;
    coef = Frac.of(m * a * h * h);
    integral = r`2\pi\cdot ${a}\cdot ${m}\cdot\frac{${h}^{2}}{2}`;
  } else if (kind === 'uno-z') {
    f = r`(z + ${m})`; sub = r`(z + ${m})`; subE = `(z+${m})`;
    coef = Frac.of(2 * a * h * (h + 2 * m), 2);
    integral = r`2\pi\cdot ${a}\left(\frac{${h}^{2}}{2} + ${m}\cdot ${h}\right)`;
  } else if (kind === 'x2' || kind === 'y2') {
    const v = kind === 'x2' ? 'x' : 'y';
    const tr = kind === 'x2' ? r`\cos` : r`\sen`;
    f = `${v}^{2}`; sub = r`${a * a}${tr}^{2}\theta`; subE = `(${kind === 'x2' ? cos : sin})^2`;
    coef = Frac.of(a ** 3 * h);
    integral = r`${a ** 3}\left(\int_{0}^{2\pi}${tr}^{2}\theta\,d\theta\right)\left(\int_{0}^{${h}}dz\right) = ${a ** 3}\cdot\pi\cdot ${h}`;
  } else if (kind === 'z2') {
    f = 'z^{2}'; sub = 'z^{2}'; subE = 'z^2';
    coef = Frac.of(2 * a * h ** 3, 3);
    integral = r`2\pi\cdot ${a}\cdot\frac{${h}^{3}}{3}`;
  } else if (kind === 'x2z') {
    f = r`x^{2}z`; sub = r`${a * a}\cos^{2}\theta\,z`; subE = `(${cos})^2*z`;
    coef = Frac.of(a ** 3 * h * h, 2);
    integral = r`${a ** 3}\cdot\pi\cdot\frac{${h}^{2}}{2}`;
  } else {
    f = r`(x^{2} + z)`; sub = r`(${a * a}\cos^{2}\theta + z)`; subE = `((${cos})^2 + z)`;
    coef = Frac.of(a ** 3 * h).add(Frac.of(a * h * h));
    integral = r`${a}\left(${a * a}\cdot\pi\cdot ${h} + 2\pi\cdot\frac{${h}^{2}}{2}\right)`;
  }
  return problem('cilindro', {
    surface: r`la superficie lateral del cilindro $x^{2} + y^{2} = ${a * a}$ con $0 \le z \le ${h}$`,
    f,
    param: r`\mathbf{r}(\theta,z) = \langle ${a}\cos\theta,\; ${a}\sen\theta,\; z \rangle, \quad 0 \le \theta \le 2\pi,\; 0 \le z \le ${h}`,
    ds: r`dS = \lVert \mathbf{r}_\theta \times \mathbf{r}_z \rVert\,d\theta\,dz = ${a}\,d\theta\,dz`,
    integrand: r`\int_{0}^{2\pi}\int_{0}^{${h}} ${sub}\cdot ${a}\,dz\,d\theta`,
    integral,
    value: exact(coef, { pi: true }),
    oracle: { f: `${subE}*${a}`, vars: ['z', 't'], limits: [[0, h], [0, '2pi']] },
    dsAsk: { prompt: r`¿Cuál es el factor de $d\theta\,dz$ en $dS$?`, expr: String(a), vars: [] },
    seconds: level === 1 ? 120 : 180,
  });
}

/* --------------------------------- esfera --------------------------------- */

function esfera(rng: Rng, level: Level): Problem {
  const a = rng.int(1, 4);
  const kind = level === 1 ? 'z-hemi' : level === 2 ? rng.pick(['z2', 'rho-xy', 'z2-hemi'] as const) : rng.pick(['xy-hemi', 'x2z-hemi'] as const);
  const m = rng.int(1, 5);
  const x = `${a}*sin(u)*cos(t)`;
  const y = `${a}*sin(u)*sin(t)`;
  const z = `${a}*cos(u)`;
  let f: string;
  let sub: string;
  let subE: string;
  let coef: Frac;
  let integral: string;
  const hemi = kind !== 'z2' && kind !== 'rho-xy';
  const top = hemi ? r`\frac{\pi}{2}` : r`\pi`;
  if (kind === 'z-hemi') {
    f = fmt.coef(m, 'z'); sub = r`${fmt.coef(m * a, r`\cos\varphi`)}`; subE = `${m}*(${z})`;
    coef = Frac.of(m * a ** 3);
    integral = r`2\pi\cdot ${m * a ** 3}\int_{0}^{\pi/2}\sen\varphi\cos\varphi\,d\varphi = 2\pi\cdot ${m * a ** 3}\cdot\frac{1}{2}`;
  } else if (kind === 'z2' || kind === 'z2-hemi') {
    f = fmt.coef(m, 'z^{2}'); sub = r`${fmt.coef(m * a * a, r`\cos^{2}\varphi`)}`; subE = `${m}*(${z})^2`;
    coef = Frac.of((hemi ? 2 : 4) * m * a ** 4, 3);
    integral = r`2\pi\cdot ${m * a ** 4}\int_{0}^{${top}}\cos^{2}\varphi\sen\varphi\,d\varphi = 2\pi\cdot ${m * a ** 4}\cdot ${hemi ? r`\frac{1}{3}` : r`\frac{2}{3}`}`;
  } else if (kind === 'rho-xy' || kind === 'xy-hemi') {
    f = fmt.coef(m, r`(x^{2} + y^{2})`); sub = r`${fmt.coef(m * a * a, r`\sen^{2}\varphi`)}`; subE = `${m}*((${x})^2 + (${y})^2)`;
    coef = Frac.of((hemi ? 4 : 8) * m * a ** 4, 3);
    integral = r`2\pi\cdot ${m * a ** 4}\int_{0}^{${top}}\sen^{3}\varphi\,d\varphi = 2\pi\cdot ${m * a ** 4}\cdot ${hemi ? r`\frac{2}{3}` : r`\frac{4}{3}`}`;
  } else {
    f = r`(x^{2} + ${fmt.coef(m, 'z')})`; sub = r`\left(${fmt.coef(a * a, r`\sen^{2}\varphi\cos^{2}\theta`)} + ${fmt.coef(m * a, r`\cos\varphi`)}\right)`; subE = `((${x})^2 + ${m}*(${z}))`;
    coef = Frac.of(2 * a ** 4, 3).add(Frac.of(m * a ** 3));
    integral = r`${a * a}\left(${a * a}\cdot\pi\cdot\frac{2}{3} + ${m * a}\cdot 2\pi\cdot\frac{1}{2}\right)`;
  }
  const inequality = hemi ? r`el hemisferio superior $x^{2}+y^{2}+z^{2} = ${a * a}$, $z \ge 0$` : r`la esfera $x^{2}+y^{2}+z^{2} = ${a * a}$`;
  return problem('esfera', {
    surface: inequality,
    f,
    param: r`\mathbf{r}(\varphi,\theta) = \langle ${fmt.coef(a, r`\sen\varphi\cos\theta`)},\; ${fmt.coef(a, r`\sen\varphi\sen\theta`)},\; ${fmt.coef(a, r`\cos\varphi`)} \rangle, \quad 0 \le \varphi \le ${top},\; 0 \le \theta \le 2\pi`,
    ds: r`dS = ${fmt.coef(a * a, r`\sen\varphi`)}\,d\varphi\,d\theta`,
    integrand: r`\int_{0}^{2\pi}\int_{0}^{${top}} ${sub}\cdot ${fmt.coef(a * a, r`\sen\varphi`)}\,d\varphi\,d\theta`,
    integral,
    value: exact(coef, { pi: true }),
    oracle: { f: `${subE}*${a * a}*sin(u)`, vars: ['u', 't'], limits: [[0, hemi ? 'pi/2' : 'pi'], [0, '2pi']] },
    dsAsk: { prompt: r`¿Qué factor acompaña a $d\varphi\,d\theta$ en $dS$? (escribe phi por $\varphi$)`, expr: `${a * a}*sin(phi)`, vars: ['phi'] },
    seconds: level === 1 ? 180 : 240,
  });
}

/* ----------------------------- cono y paraboloide ------------------------- */

function cono(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const m = rng.int(1, 5);
  if (level === 3) {
    const Rp = rng.int(1, 5);
    const coef = Frac.of(m * Rp * Rp * (1 + 2 * Rp * Rp));
    return problem('cono-paraboloide', {
      surface: r`la parte del paraboloide $z = x^{2} + y^{2}$ con $x^{2}+y^{2} \le ${Rp * Rp}$`,
      f: fmt.coef(m, r`\sqrt{1 + 4x^{2} + 4y^{2}}`),
      param: r`\mathbf{r}(r,\theta) = \langle r\cos\theta,\; r\sen\theta,\; r^{2} \rangle, \quad 0 \le r \le ${Rp},\; 0 \le \theta \le 2\pi`,
      ds: r`dS = r\sqrt{1 + 4r^{2}}\,dr\,d\theta`,
      integrand: r`\int_{0}^{2\pi}\int_{0}^{${Rp}} ${fmt.coef(m, r`\sqrt{1+4r^{2}}`)}\cdot r\sqrt{1+4r^{2}}\,dr\,d\theta = \int_{0}^{2\pi}\int_{0}^{${Rp}} ${fmt.coef(m, r`(r + 4r^{3})`)}\,dr\,d\theta`,
      integral: r`2\pi\cdot ${m}\left(\frac{${Rp}^{2}}{2} + ${Rp}^{4}\right)`,
      value: exact(coef, { pi: true }),
      oracle: { f: `${m}*r*(1 + 4r^2)`, vars: ['r', 't'], limits: [[0, Rp], [0, '2pi']] },
      dsAsk: { prompt: r`¿Cuál es el factor de $dr\,d\theta$ en $dS$?`, expr: 'r*sqrt(1 + 4r^2)', vars: ['r'] },
      seconds: 240,
    });
  }
  const kind = level === 1 ? 'z' : rng.pick(['xy2', 'z2'] as const);
  const f = kind === 'z' ? fmt.coef(m, 'z') : kind === 'z2' ? fmt.coef(m, 'z^{2}') : fmt.coef(m, r`(x^{2} + y^{2})`);
  const power = kind === 'z' ? 1 : 2;
  const coef = kind === 'z' ? Frac.of(2 * m * R ** 3, 3) : Frac.of(m * R ** 4, 2);
  return problem('cono-paraboloide', {
    surface: r`la parte del cono $z = \sqrt{x^{2} + y^{2}}$ con $0 \le z \le ${R}$`,
    f,
    param: r`\mathbf{r}(r,\theta) = \langle r\cos\theta,\; r\sen\theta,\; r \rangle, \quad 0 \le r \le ${R},\; 0 \le \theta \le 2\pi`,
    ds: r`dS = \sqrt{2}\,r\,dr\,d\theta`,
    integrand: r`\int_{0}^{2\pi}\int_{0}^{${R}} ${fmt.coef(m, power === 1 ? 'r' : 'r^{2}')}\cdot\sqrt{2}\,r\,dr\,d\theta`,
    integral: r`${fmt.coef(m, r`\sqrt{2}`)}\cdot 2\pi\cdot\frac{${R}^{${power + 2}}}{${power + 2}}`,
    value: exact(coef, { pi: true, root: 2 }),
    oracle: { f: `${m}*r^${power}*sqrt(2)*r`, vars: ['r', 't'], limits: [[0, R], [0, '2pi']] },
    dsAsk: { prompt: r`¿Cuál es el factor de $dr\,d\theta$ en $dS$?`, expr: 'sqrt(2)*r', vars: ['r'] },
    seconds: level === 1 ? 150 : 180,
  });
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/superficie-escalares',

  lesson: {
    intro: r`La integral de superficie $\iint_S f\,dS$ suma los valores de $f$ sobre una superficie, pesando cada trocito por su área. Si $f$ es una densidad (masa por unidad de área), el resultado es la masa de una lámina curva; si $f = 1$, es el área. Para calcularla se parametriza $S$ y se convierte en una integral doble.`,

    visual: {
      text: r`Divide la superficie en parches diminutos. Cada parche tiene un área \verde{$dS$} y un valor \naranja{$f$}; la integral suma los productos $f\,dS$. En un plano inclinado, el parche \verde{inclinado} es más grande que su sombra \azul{$dA$} en el plano $xy$: la figura muestra el corte y el factor $\sqrt{1+m^{2}}$, donde $m$ es la pendiente del plano.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 5], y: [-0.5, 3.5], axes: false, grid: false, equalAspect: true,
            segments: [
              { from: [0, 0], to: [4, 0], color: 'azul', label: 'dA' },
              { from: [0, 0], to: [4, 3], color: 'verde', label: 'dS' },
              { from: [4, 0], to: [4, 3], color: 'gris', dashed: true },
            ],
            alt: 'Un segmento azul horizontal y un segmento verde inclinado de mayor longitud sobre él, unidos por una línea punteada vertical.',
          }),
          caption: r`Con pendiente $\tfrac{3}{4}$, el parche inclinado mide $\tfrac{5}{4}$ de su sombra: $dS = \sqrt{1+(3/4)^{2}}\,dA$.`,
        },
        {
          figure: space({
            x: [-2, 2], y: [-2, 2], z: [0, 3],
            surfaces: [{ expr: 'sqrt(x^2 + y^2)', color: 'azul' }],
            alt: 'Cono circular que abre hacia arriba desde el origen.',
          }),
          caption: r`En el cono $z = \sqrt{x^{2}+y^{2}}$ cada trocito es $\sqrt{2}$ veces su sombra.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una tela curva con pintura de distinto grosor en cada punto. Quieres saber cuánta pintura hay en total. ' +
        'Cortas la tela en parches muy pequeños, multiplicas el grosor de cada uno por su área y sumas todo. Eso es la integral de superficie de una función. ' +
        'El problema es que la tela está curvada, así que no puedes medir áreas directamente. La solución es parametrizar: describes cada punto con dos números. ' +
        'Entonces el área de un parche es el área del rectangulito de parámetros por un factor de estiramiento, la longitud del producto cruz de las derivadas. ' +
        'Tres pasos: sustituye el punto en la función, multiplica por el factor de estiramiento e integra sobre la región de los parámetros. ' +
        'No olvides el factor: sin él, estarías midiendo la sombra y no la tela. Y si la función vale uno, lo que obtienes es simplemente el área.',
      mnemonic: 'Sustituye, estira e integra.',
      selfTalk: '¿Por qué la integral de la función uno sobre una superficie da su área?',
    },

    reading: {
      text: r`**Definición.** Si $S$ está parametrizada por $\mathbf{r}(u,v)$, $(u,v)\in D$, y $f$ es continua en $S$:
$$\iint_S f\,dS = \iint_D f(\mathbf{r}(u,v))\,\lVert \mathbf{r}_u \times \mathbf{r}_v \rVert\,du\,dv.$$

**Procedimiento.**

1. Parametriza $S$ y describe $D$.
2. Calcula $\lVert \mathbf{r}_u \times \mathbf{r}_v \rVert$.
3. Sustituye $x$, $y$, $z$ en $f$.
4. Resuelve la integral doble.

**Fórmulas útiles.**

- Gráfica $z = g(x,y)$: $dS = \sqrt{1+g_x^{2}+g_y^{2}}\,dA$.
- Cilindro de radio $a$: $dS = a\,d\theta\,dz$.
- Esfera de radio $a$: $dS = a^{2}\sen\varphi\,d\varphi\,d\theta$.

**Notas.** El valor no depende de la parametrización ni de la orientación. Con densidad $\rho$, la masa es $\iint_S \rho\,dS$.`,
      terms: [
        { term: 'Elemento de área', def: r`$dS = \lVert \mathbf{r}_u\times\mathbf{r}_v\rVert\,du\,dv$, el área de un parche diminuto de la superficie.` },
        { term: 'Lámina', def: r`Superficie delgada a la que se le asigna una densidad de masa por unidad de área.` },
      ],
    },

    kinesthetic: {
      activity: r`Inclina la recta \verde{verde} con el deslizador $m$: es el corte de un plano sobre una base de ancho 4. **Predice** cuánto medirá el lado inclinado cuando $m = 0$ y cuando $m = 1$. Compara las dos lecturas y comprueba que el cociente entre la longitud inclinada y la base es siempre $\sqrt{1+m^{2}}$: ese es el factor de $dS$.`,
      explore: {
        params: [{ name: 'm', label: 'm', min: 0, max: 1.5, step: 0.25, value: 0.25 }],
        graph: graph({
          x: [-0.5, 5], y: [-0.5, 6.5], equalAspect: true,
          segments: [
            { from: [0, 0], to: [4, 0], color: 'azul' },
            { from: [0, 0], to: [4, '4*m'], color: 'verde' },
          ],
          alt: 'Segmento azul horizontal de base y segmento verde inclinado cuya pendiente se controla con un deslizador.',
        }),
        readouts: [
          { label: r`Longitud inclinada`, expr: '4*sqrt(1 + m^2)', decimals: 3 },
          { label: r`Factor $\sqrt{1+m^{2}}$`, expr: 'sqrt(1 + m^2)', decimals: 3 },
        ],
        prompt: r`Busca la pendiente con la que el lado inclinado mide $5$.`,
      },
    },

    formulas: [r`\iint_S f\,dS = \iint_D f(\mathbf{r}(u,v))\,\lVert\mathbf{r}_u\times\mathbf{r}_v\rVert\,du\,dv`, r`dS = \sqrt{1+g_x^{2}+g_y^{2}}\,dA`],

    mistakes: [
      {
        wrong: r`$\iint_S f\,dS = \iint_D f(x,y,g(x,y))\,dA$`,
        right: r`$\iint_S f\,dS = \iint_D f(x,y,g(x,y))\sqrt{1+g_x^{2}+g_y^{2}}\,dA$`,
        why: r`Falta el factor de área: la superficie es más grande que su proyección.`,
      },
      {
        wrong: r`En el cilindro de radio $a$, $dS = d\theta\,dz$`,
        right: r`$dS = a\,d\theta\,dz$`,
        why: r`El arco que recorre el ángulo $d\theta$ mide $a\,d\theta$.`,
      },
    ],

    realWorld: r`Con integrales de superficie se calcula la masa de una cúpula de espesor variable o la carga eléctrica repartida sobre una superficie metálica.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'cilindro': return cilindro(rng, level);
      case 'esfera': return esfera(rng, level);
      case 'cono-paraboloide': return cono(rng, level);
      default: return plano(rng, level);
    }
  },
});
