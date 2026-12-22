/**
 * Flujo de un campo vectorial: ∬_S F · n dS = ∬_D F(r(u,v)) · (r_u × r_v) du dv.
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { article, exact, vtex, sumT, sumE } from './_calculo-vectorial-b';

const VARIANTS = ['cara-plana', 'grafica', 'cilindro', 'esfera'] as const;
type Variant = (typeof VARIANTS)[number];

interface Case {
  F: [string, string, string];
  surface: string;
  param: string;
  normal: string;
  dotSym: string;
  integral: string;
  value: ReturnType<typeof exact>;
  oracle: { f: string; vars: string[]; limits: [string | number, string | number][] };
  ask: { prompt: string; expr: string; vars?: string[] };
  trapSign?: boolean;
  seconds: number;
  /** Texto del paso de integración. */
  note?: string;
}

function problem(variant: Variant, c: Case): Problem {
  const v = c.value;
  return {
    variant,
    statement: r`Calcula el flujo $\displaystyle\iint_S \mathbf{F}\cdot d\mathbf{S}$ del campo $\mathbf{F}(x,y,z) = ${vtex(...c.F)}$ a través ${article(c.surface)}. ${v.format}`,
    answer: v.answer,
    oracle: { kind: 'multi-integral', ...c.oracle },
    traps: c.trapSign && v.value !== 0 ? [{ answer: v.expr.startsWith('-') ? v.expr.slice(1) : `-${v.expr}`, message: r`Revisa la orientación: con el normal opuesto el flujo cambia de signo.` }] : [],
    seconds: c.seconds,
    hints: [
      r`El flujo es $\iint_D \mathbf{F}(\mathbf{r}(u,v))\cdot(\mathbf{r}_u\times\mathbf{r}_v)\,du\,dv$, con el normal en la orientación pedida.`,
      r`Calcula primero el producto punto $\mathbf{F}\cdot\mathbf{n}$ sobre la superficie y después integra.`,
    ],
    solution: [
      step(r`Parametriza la superficie.`, c.param),
      step(r`Elige el vector normal con la orientación pedida.`, c.normal),
      step(r`Evalúa $\mathbf{F}$ sobre la superficie y haz el producto punto con el normal.`, c.dotSym, {
        prompt: c.ask.prompt,
        answer: c.ask.vars ? ans.expr(c.ask.expr, { vars: c.ask.vars }) : ans.num(Number(c.ask.expr)),
      }),
      step(c.note ?? r`Integra sobre el dominio de los parámetros.`, `${c.integral} = ${v.tex}`),
    ],
  };
}

/* ------------------------------- cara plana ------------------------------- */

function caraPlana(rng: Rng, level: Level): Problem {
  const A = rng.int(1, 4);
  const B = rng.int(1, 4);
  const h = rng.int(1, 4);
  const down = level === 3 || (level === 2 && rng.bool(0.4));
  const sgn = down ? -1 : 1;
  const a = rng.intNZ(-4, 4);
  const b = rng.intNZ(-3, 3);
  const k = rng.intNZ(-4, 4);
  let R: string;
  let Rsurf: string;
  let Rexpr: string;
  let integral: Frac; // ∫∫ R dA (sin el signo)
  if (level === 1) {
    R = fmt.num(k); Rsurf = fmt.num(k); Rexpr = `(${k})`; integral = Frac.of(k * A * B);
  } else if (level === 2) {
    R = sumT([[a, 'x'], [b, 'z']]);
    Rsurf = sumT([[a, 'x'], [b * h, '']]);
    Rexpr = `(${sumE([[a, 'x'], [b * h, '']])})`;
    integral = Frac.of(a * A * A * B, 2).add(Frac.of(b * h * A * B));
  } else {
    R = sumT([[a, 'xy'], [b, 'z^{2}']]);
    Rsurf = sumT([[a, 'xy'], [b * h * h, '']]);
    Rexpr = `(${sumE([[a, 'x*y'], [b * h * h, '']])})`;
    integral = Frac.of(a * A * A * B * B, 4).add(Frac.of(b * h * h * A * B));
  }
  const P = level === 1 ? String(rng.intNZ(-5, 5)) : rng.pick(['yz', 'xz^{2}', 'x^{2}y']);
  const Q = level === 1 ? String(rng.intNZ(-5, 5)) : rng.pick(['xy', 'z^{3}', 'x + z']);
  const value = integral.mul(sgn);
  // F · n ya con el signo de la orientación.
  const dotTerms: [number, string, string][] = level === 1
    ? [[sgn * k, '', '']]
    : level === 2
      ? [[sgn * a, 'x', 'x'], [sgn * b * h, '', '']]
      : [[sgn * a, 'xy', 'x*y'], [sgn * b * h * h, '', '']];
  const dotTex = sumT(dotTerms.map(([c, t]) => [c, t]));
  const dotExpr = sumE(dotTerms.map(([c, , e]) => [c, e]));
  return problem('cara-plana', {
    F: [P, Q, R],
    surface: r`el rectángulo $0 \le x \le ${A}$, $0 \le y \le ${B}$ del plano $z = ${h}$, orientado hacia ${down ? 'abajo' : 'arriba'}`,
    param: r`\mathbf{r}(x,y) = \langle x,\; y,\; ${h} \rangle, \quad 0 \le x \le ${A},\; 0 \le y \le ${B}`,
    normal: r`\mathbf{n} = \langle 0, 0, ${sgn} \rangle, \qquad dS = dA`,
    dotSym: down ? r`\mathbf{F}\cdot\mathbf{n} = -\left(${Rsurf}\right) = ${dotTex}` : r`\mathbf{F}\cdot\mathbf{n} = ${dotTex}`,
    integral: r`\int_{0}^{${A}}\int_{0}^{${B}} \left(${dotTex}\right)\,dy\,dx`,
    value: exact(value),
    oracle: { f: `${sgn}*${Rexpr}`, vars: ['y', 'x'], limits: [[0, B], [0, A]] },
    ask: level === 1
      ? { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$?`, expr: String(sgn * k) }
      : { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$ sobre el rectángulo?`, expr: dotExpr, vars: ['x', 'y'] },
    trapSign: down,
    seconds: level === 1 ? 90 : 150,
  });
}

/* --------------------------------- gráfica -------------------------------- */

function grafica(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const R = rng.int(1, 3);
    const d = rng.intNZ(-3, 4, [-2]);
    const coef = Frac.of(R ** 4 * (d + 2), 2);
    const zComp = fmt.coef(d, 'z');
    const dTimes = Math.abs(d) === 1 ? (d > 0 ? '+ ' : '- ') : fmt.signed(d);
    return problem('grafica', {
      F: ['x', 'y', zComp],
      surface: r`la parte del paraboloide $z = ${R * R} - x^{2} - y^{2}$ con $z \ge 0$, orientada hacia arriba`,
      param: r`\mathbf{r}(x,y) = \langle x,\; y,\; ${R * R} - x^{2} - y^{2} \rangle, \quad x^{2}+y^{2} \le ${R * R}`,
      normal: r`\mathbf{r}_x\times\mathbf{r}_y = \langle 2x,\; 2y,\; 1 \rangle \quad (\text{tercera componente positiva: hacia arriba})`,
      dotSym: r`\mathbf{F}\cdot\mathbf{n} = 2x^{2} + 2y^{2} ${dTimes}\left(${R * R} - x^{2} - y^{2}\right) = 2r^{2} ${dTimes}\left(${R * R} - r^{2}\right)`,
      integral: r`\int_{0}^{2\pi}\int_{0}^{${R}} \left[2r^{2} ${dTimes}\left(${R * R} - r^{2}\right)\right] r\,dr\,d\theta`,
      value: exact(coef, { pi: true }),
      oracle: { f: `(2r^2 + (${d})*(${R * R} - r^2))*r`, vars: ['r', 't'], limits: [[0, R], [0, '2pi']] },
      ask: { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$ en términos de $r$?`, expr: `2r^2 + (${d})*(${R * R} - r^2)`, vars: ['r'] },
      seconds: 240,
    });
  }
  const p = rng.int(1, 3);
  const q = rng.int(1, 3);
  const A = rng.int(1, 3);
  const B = rng.int(1, 3);
  const c = rng.int(2, 8);
  const zS = sumT([[c, ''], [-p, 'x'], [-q, 'y']]);
  let F: [string, string, string];
  let dot: string;
  let dotE: string;
  let value: Frac;
  if (level === 1) {
    const [a, b, d] = [rng.intNZ(-3, 4), rng.intNZ(-3, 4), rng.intNZ(-3, 4)];
    F = [String(a), String(b), String(d)];
    const n = a * p + b * q + d;
    dot = r`\mathbf{F}\cdot\mathbf{n} = ${fmt.paren(a)}\cdot ${p} + ${fmt.paren(b)}\cdot ${q} + ${fmt.paren(d)} = ${n}`;
    dotE = `(${n})`;
    value = Frac.of(n * A * B);
  } else {
    const a = rng.intNZ(-2, 4);
    const b = rng.intNZ(-2, 4);
    const d = rng.intNZ(-3, 3);
    F = [fmt.coef(a, 'x'), fmt.coef(b, 'y'), fmt.coef(d, 'z')];
    const cx = (a - d) * p;
    const cy = (b - d) * q;
    const k = d * c;
    const s = sumT([[cx, 'x'], [cy, 'y'], [k, '']]);
    dot = r`\mathbf{F}\cdot\mathbf{n} = ${fmt.coef(a * p, 'x')} ${fmt.signed(b * q)}y ${fmt.signed(d)}\left(${zS}\right) = ${s}`;
    if (b * q === 1) dot = dot.replace(' + 1y', ' + y').replace(' - 1y', ' - y');
    if (b * q === -1) dot = dot.replace(' - 1y', ' - y');
    if (Math.abs(d) === 1) dot = dot.replace(r`${fmt.signed(d)}\left`, r`${d > 0 ? '+' : '-'} \left`);
    dotE = `(${sumE([[cx, 'x'], [cy, 'y'], [k, '']])})`;
    value = Frac.of(cx * A * A * B, 2).add(Frac.of(cy * A * B * B, 2)).add(Frac.of(k * A * B));
  }
  return problem('grafica', {
    F,
    surface: r`la parte del plano $z = ${zS}$ sobre el rectángulo $0 \le x \le ${A}$, $0 \le y \le ${B}$, orientada hacia arriba`,
    param: r`\mathbf{r}(x,y) = \langle x,\; y,\; ${zS} \rangle, \quad 0 \le x \le ${A},\; 0 \le y \le ${B}`,
    normal: r`\mathbf{r}_x\times\mathbf{r}_y = \langle -z_x,\; -z_y,\; 1 \rangle = \langle ${p},\; ${q},\; 1 \rangle`,
    dotSym: dot,
    integral: r`\int_{0}^{${A}}\int_{0}^{${B}} \mathbf{F}\cdot\mathbf{n}\,dy\,dx`,
    value: exact(value),
    oracle: { f: dotE, vars: ['y', 'x'], limits: [[0, B], [0, A]] },
    ask: level === 1
      ? { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$?`, expr: dotE.slice(1, -1) }
      : { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$ en términos de $x$ y $y$?`, expr: dotE, vars: ['x', 'y'] },
    seconds: level === 1 ? 120 : 210,
  });
}

/* -------------------------------- cilindro -------------------------------- */

function cilindro(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const h = rng.int(1, 5);
  const inward = level === 3 && rng.bool(0.5);
  const sgn = inward ? -1 : 1;
  const a = rng.intNZ(-3, 5);
  const b = level === 1 ? a : rng.intNZ(-3, 5, [-a, a]);
  const k = level === 3 ? rng.int(1, 4) : 0;
  const F: [string, string, string] = level === 3
    ? [sumT([[a, 'x'], [-k, 'y']]), sumT([[b, 'y'], [k, 'x']]), 'z^{2}']
    : [fmt.coef(a, 'x'), fmt.coef(b, 'y'), rng.pick(['z', 'z^{2}', 'xy', '5'])];
  // n = r_θ × r_z mide R, así que F·n lleva R².
  const dot = r`\mathbf{F}\cdot\mathbf{n} = ${fmt.coef(sgn * a * R * R, r`\cos^{2}\theta`)} ${fmt.signed(sgn * b * R * R)}\sen^{2}\theta`
    .replace(r` + 1\sen`, r` + \sen`).replace(r` - 1\sen`, r` - \sen`);
  const value = Frac.of(sgn * R * R * h * (a + b));
  return problem('cilindro', {
    F,
    surface: r`la superficie lateral del cilindro $x^{2}+y^{2} = ${R * R}$ con $0 \le z \le ${h}$, orientada hacia ${inward ? 'adentro (hacia el eje)' : 'afuera'}`,
    param: r`\mathbf{r}(\theta,z) = \langle ${fmt.coef(R, r`\cos\theta`)},\; ${fmt.coef(R, r`\sen\theta`)},\; z \rangle, \quad 0 \le \theta \le 2\pi,\; 0 \le z \le ${h}`,
    normal: r`\mathbf{r}_\theta\times\mathbf{r}_z = \langle ${fmt.coef(R, r`\cos\theta`)},\; ${fmt.coef(R, r`\sen\theta`)},\; 0 \rangle${inward ? r` \ \text{apunta afuera, así que usamos su opuesto}` : ''}`,
    dotSym: level === 3
      ? r`${dot} \quad (\text{los términos con } \sen\theta\cos\theta \text{ se cancelan})`
      : dot,
    note: r`Integra usando que $\int_{0}^{2\pi}\cos^{2}\theta\,d\theta = \int_{0}^{2\pi}\sen^{2}\theta\,d\theta = \pi$.`,
    integral: r`\int_{0}^{2\pi}\int_{0}^{${h}} \mathbf{F}\cdot\mathbf{n}\,dz\,d\theta = ${h === 1 ? '' : h}\pi\left(${sgn * a * R * R} ${fmt.signed(sgn * b * R * R)}\right)`,
    value: exact(value, { pi: true }),
    oracle: { f: `${sgn}*((${a * R})*cos(t)^2 + (${b * R})*sin(t)^2)*${R}`, vars: ['z', 't'], limits: [[0, h], [0, '2pi']] },
    ask: { prompt: r`Sobre el cilindro, ¿cuánto vale la primera componente de $\mathbf{n}$ en $\theta = 0$?`, expr: String(sgn * R) },
    trapSign: inward,
    seconds: level === 1 ? 180 : 240,
  });
}

/* --------------------------------- esfera --------------------------------- */

function esfera(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const hemi = level === 3 || (level === 1 && rng.bool());
  const top = hemi ? r`\frac{\pi}{2}` : r`\pi`;
  const surface = hemi
    ? r`el hemisferio superior $x^{2}+y^{2}+z^{2} = ${R * R}$, $z\ge 0$, orientado hacia afuera (hacia arriba)`
    : r`la esfera $x^{2}+y^{2}+z^{2} = ${R * R}$ orientada hacia afuera`;
  const param = r`\mathbf{r}(\varphi,\theta) = \langle ${fmt.coef(R, r`\sen\varphi\cos\theta`)},\; ${fmt.coef(R, r`\sen\varphi\sen\theta`)},\; ${fmt.coef(R, r`\cos\varphi`)} \rangle, \; 0\le\varphi\le ${top},\; 0\le\theta\le 2\pi`;
  const over = (body: string): string => (R === 1 ? body : r`\frac{1}{${R}}\left(${body}\right)`);
  const normal = r`\mathbf{n} = ${R === 1 ? '' : r`\tfrac{1}{${R}}`}\langle x, y, z\rangle, \qquad dS = ${fmt.coef(R * R, r`\sen\varphi`)}\,d\varphi\,d\theta`;
  const x = `${R}*sin(u)*cos(t)`;
  const y = `${R}*sin(u)*sin(t)`;
  const z = `${R}*cos(u)`;
  let F: [string, string, string];
  let dot: string;
  let coef: Frac;
  let oracleDot: string;
  let ask: Case['ask'];
  let integral: string;
  let note: string | undefined;
  if (level === 1) {
    const k = rng.intNZ(-3, 5);
    F = [fmt.coef(k, 'x'), fmt.coef(k, 'y'), fmt.coef(k, 'z')];
    dot = r`\mathbf{F}\cdot\mathbf{n} = ${over(sumT([[k, 'x^{2}'], [k, 'y^{2}'], [k, 'z^{2}']]))} = ${k * R}`;
    coef = Frac.of((hemi ? 2 : 4) * k * R ** 3);
    oracleDot = `${k * R}`;
    ask = { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$ sobre la superficie?`, expr: String(k * R) };
    integral = r`${k * R}\cdot A(S) = ${k * R}\cdot ${hemi ? 2 : 4}\pi\cdot ${R * R}`;
  } else if (level === 2) {
    const [a, b, c] = [rng.intNZ(-3, 5), rng.intNZ(-3, 5), rng.intNZ(-3, 5)];
    F = [fmt.coef(a, 'x'), fmt.coef(b, 'y'), fmt.coef(c, 'z')];
    dot = r`\mathbf{F}\cdot\mathbf{n} = ${over(sumT([[a, 'x^{2}'], [b, 'y^{2}'], [c, 'z^{2}']]))}`;
    coef = Frac.of(4 * R ** 3 * (a + b + c), 3);
    oracleDot = `((${a})*(${x})^2 + (${b})*(${y})^2 + (${c})*(${z})^2)/${R}`;
    ask = { prompt: r`Escribe $\mathbf{F}\cdot\mathbf{n}$ multiplicado por el radio $${R}$, en términos de $x, y, z$.`, expr: sumE([[a, 'x^2'], [b, 'y^2'], [c, 'z^2']]), vars: ['x', 'y', 'z'] };
    const lead = R === 1 ? fmt.paren(a + b + c) : r`\frac{${a + b + c}}{${R}}`;
    integral = r`\iint_S \mathbf{F}\cdot\mathbf{n}\,dS = ${lead}\iint_S x^{2}\,dS = ${lead}\cdot\frac{4\pi\cdot ${R ** 4}}{3}`;
    note = r`Integra. Por simetría, $x^{2}$, $y^{2}$ y $z^{2}$ tienen la misma integral sobre la esfera: cada una es un tercio de $\iint_S (x^{2}+y^{2}+z^{2})\,dS = ${R * R}\cdot 4\pi\cdot ${R * R}$.`;
  } else {
    const c = rng.intNZ(-4, 5);
    const k = rng.int(1, 5);
    F = [fmt.coef(k, 'y'), fmt.coef(-k, 'x'), fmt.coef(c, 'z')];
    dot = r`\mathbf{F}\cdot\mathbf{n} = ${over(r`${fmt.coef(k, 'xy')} - ${fmt.coef(k, 'xy')} ${sumT([[c, 'z^{2}']]).startsWith('-') ? '' : '+ '}${sumT([[c, 'z^{2}']])}`)} = ${over(sumT([[c, 'z^{2}']]))}`;
    coef = Frac.of(2 * c * R ** 3, 3);
    oracleDot = `(${c})*(${z})^2/${R}`;
    ask = { prompt: r`¿Cuánto vale $\mathbf{F}\cdot\mathbf{n}$ en términos de $z$?`, expr: `(${c})*z^2/${R}`, vars: ['z'] };
    integral = r`\int_{0}^{2\pi}\int_{0}^{\pi/2} ${fmt.coef(c * R ** 3, r`\cos^{2}\varphi\sen\varphi`)}\,d\varphi\,d\theta = 2\pi\cdot ${fmt.paren(c * R ** 3)}\cdot\frac{1}{3}`;
  }
  return problem('esfera', {
    F, surface, param, normal, dotSym: dot, integral, note,
    value: exact(coef, { pi: true }),
    oracle: { f: `${oracleDot}*${R * R}*sin(u)`, vars: ['u', 't'], limits: [[0, hemi ? 'pi/2' : 'pi'], [0, '2pi']] },
    ask,
    seconds: level === 1 ? 120 : 210,
  });
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/flujo',

  lesson: {
    intro: r`El **flujo** de un campo $\mathbf{F}$ a través de una superficie $S$ mide cuánto del campo la atraviesa. Si $\mathbf{F}$ es la velocidad de un fluido, es el volumen que cruza $S$ por unidad de tiempo. Se calcula como $\iint_S \mathbf{F}\cdot\mathbf{n}\,dS$, donde el normal unitario $\mathbf{n}$ fija el sentido que se cuenta como positivo.`,

    visual: {
      text: r`En la figura, las flechas \gris{grises} son un viento uniforme y el segmento \verde{verde} es una ventana. Solo la parte del viento perpendicular a la ventana la cruza: \naranja{$\mathbf{F}\cdot\mathbf{n}$}. Si la ventana está de canto, no entra nada; si el viento va contra $\mathbf{n}$, el flujo es negativo.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4], y: [-4, 4], equalAspect: true,
            vectorField: { p: '1', q: '0', color: 'gris' },
            segments: [
              { from: [0, -2], to: [0, 2], color: 'verde' },
              { from: [0, 0], to: [2, 0], color: 'naranja', arrow: true, label: 'n' },
            ],
            alt: 'Campo de flechas horizontales paralelas que atraviesan un segmento vertical verde, con un vector normal naranja hacia la derecha.',
          }),
          caption: r`Ventana de frente: todo el viento la cruza.`,
        },
        {
          figure: space({
            x: [-3, 3], y: [-3, 3], z: [-1, 4],
            surfaces: [{ expr: '2', color: 'azul' }],
            vectors: [
              { from: [0, 0, 2], to: [0, 0, 3.5], color: 'naranja', label: 'n' },
              { from: [0, 0, 2], to: [1.5, 0, 3], color: 'morado', label: 'F' },
            ],
            alt: 'Plano horizontal con un vector normal vertical y un vector de campo inclinado.',
          }),
          caption: r`Solo cuenta la componente de \morado{$\mathbf{F}$} en la dirección de \naranja{$\mathbf{n}$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una red de pesca dentro de un río. El flujo es cuánta agua pasa por la red cada segundo. ' +
        'No importa solo la rapidez del agua: también el ángulo. Si la corriente pega de frente, pasa mucha agua; si roza la red de lado, no pasa nada. ' +
        'Por eso, en cada punto tomas el campo y lo proyectas sobre la flecha perpendicular a la superficie, la normal. Ese producto punto mide lo que de verdad cruza. ' +
        'Después sumas sobre toda la superficie. Y ojo: la normal tiene dos sentidos posibles. Tienes que elegir uno, hacia arriba o hacia afuera, y eso decide el signo. Positivo significa que el agua cruza en el sentido elegido; negativo, en el contrario. ' +
        'La receta es corta: parametriza, cruza las derivadas para obtener la normal, haz el producto punto con el campo e integra.',
      mnemonic: 'Campo punto normal, y luego sumar.',
      selfTalk: '¿Qué pasaría con el flujo si cambiaras el sentido de la normal?',
    },

    reading: {
      text: r`**Definición.** Si $S$ es una superficie orientada por un normal unitario continuo $\mathbf{n}$, el flujo de $\mathbf{F}$ a través de $S$ es
$$\iint_S \mathbf{F}\cdot d\mathbf{S} = \iint_S \mathbf{F}\cdot\mathbf{n}\,dS = \pm\iint_D \mathbf{F}(\mathbf{r}(u,v))\cdot(\mathbf{r}_u\times\mathbf{r}_v)\,du\,dv,$$
con signo $+$ si $\mathbf{r}_u\times\mathbf{r}_v$ apunta como $\mathbf{n}$.

**Procedimiento.**

1. Parametriza $S$.
2. Calcula $\mathbf{r}_u\times\mathbf{r}_v$ y verifica su sentido.
3. Sustituye en $\mathbf{F}$ y haz el producto punto.
4. Integra sobre $D$.

**Notas.**

- Gráfica $z = g(x,y)$ hacia arriba: $\mathbf{r}_x\times\mathbf{r}_y = \langle -g_x, -g_y, 1\rangle$.
- En una esfera de radio $a$ hacia afuera, $\mathbf{n} = \tfrac1a\langle x,y,z\rangle$.
- En superficies cerradas, la orientación positiva es hacia afuera.`,
      terms: [
        { term: 'Superficie orientada', def: r`Superficie en la que se elige de forma continua un normal unitario.` },
        { term: 'Flujo', def: r`Integral de la componente normal de un campo sobre una superficie.` },
      ],
    },

    kinesthetic: {
      activity: r`El viento \gris{gris} es horizontal con rapidez 1 y la ventana \verde{verde} mide 4. Gira la ventana con el deslizador $a$ (ángulo del normal respecto al viento). **Predice** el flujo para $a = 0$, $a = \pi/2$ y $a = \pi$ antes de mover. ¿Cuándo es cero y cuándo negativo?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 3.14159, step: 0.26179, value: 0.78539 }],
        graph: graph({
          x: [-4, 4], y: [-4, 4], equalAspect: true,
          vectorField: { p: '1', q: '0', color: 'gris' },
          segments: [
            { from: ['2*sin(a)', '-2*cos(a)'], to: ['-2*sin(a)', '2*cos(a)'], color: 'verde' },
            { from: [0, 0], to: ['2*cos(a)', '2*sin(a)'], color: 'naranja', arrow: true },
          ],
          alt: 'Campo horizontal con una ventana verde que gira alrededor del origen y su vector normal naranja.',
        }),
        readouts: [
          { label: r`$\mathbf{F}\cdot\mathbf{n} = \cos a$`, expr: 'cos(a)', decimals: 3 },
          { label: r`Flujo $= 4\cos a$`, expr: '4*cos(a)', decimals: 3 },
        ],
        prompt: r`Encuentra el ángulo en el que la ventana deja pasar la mitad del flujo máximo.`,
      },
    },

    formulas: [r`\iint_S \mathbf{F}\cdot d\mathbf{S} = \iint_D \mathbf{F}\cdot(\mathbf{r}_u\times\mathbf{r}_v)\,du\,dv`, r`\mathbf{r}_x\times\mathbf{r}_y = \langle -g_x, -g_y, 1\rangle`],

    mistakes: [
      {
        wrong: r`$\iint_D \mathbf{F}\cdot(\mathbf{r}_u\times\mathbf{r}_v)\,\lVert\mathbf{r}_u\times\mathbf{r}_v\rVert\,du\,dv$`,
        right: r`$\iint_D \mathbf{F}\cdot(\mathbf{r}_u\times\mathbf{r}_v)\,du\,dv$`,
        why: r`El producto cruz ya incluye el factor de área: $\mathbf{n}\,dS = (\mathbf{r}_u\times\mathbf{r}_v)\,du\,dv$.`,
      },
      {
        wrong: r`Ignorar la orientación y usar cualquier normal.`,
        right: r`Comprobar que $\mathbf{r}_u\times\mathbf{r}_v$ apunta en el sentido pedido.`,
        why: r`Con el sentido contrario, el resultado cambia de signo.`,
      },
    ],

    realWorld: r`El flujo describe cuánta agua o aire atraviesa una compuerta y cuánto campo eléctrico cruza una superficie (ley de Gauss).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    const build = v === 'grafica' ? grafica : v === 'cilindro' ? cilindro : v === 'esfera' ? esfera : caraPlana;
    let p = build(rng, level);
    // Un flujo nulo sería una respuesta demasiado fácil de adivinar.
    for (let i = 0; i < 30 && p.answer.kind === 'number' && p.answer.value === 0; i++) p = build(rng, level);
    return p;
  },
});
