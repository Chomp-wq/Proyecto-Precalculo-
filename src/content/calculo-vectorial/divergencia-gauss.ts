/**
 * Teorema de la divergencia (Gauss): ∯_S F · n dS = ∭_E div F dV, con n hacia afuera.
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { article, exact, vtex, sumT, sumE } from './_calculo-vectorial-b';

const VARIANTS = ['caja', 'esfera', 'cilindro', 'cerrar-superficie'] as const;
type Variant = (typeof VARIANTS)[number];

const GAUSS = r`\iint_S \mathbf{F}\cdot d\mathbf{S} = \iiint_E \nabla\cdot\mathbf{F}\,dV`;

interface Case {
  F: [string, string, string];
  surface: string;
  div: string;
  divE: string;
  integral: string;
  value: ReturnType<typeof exact>;
  oracle: { f: string; vars: string[]; limits: [string | number, string | number][] };
  seconds: number;
}

function problem(variant: Variant, c: Case): Problem {
  return {
    variant,
    statement: r`Usa el teorema de la divergencia para calcular el flujo hacia afuera de $\mathbf{F} = ${vtex(...c.F)}$ a través ${article(c.surface)}. ${c.value.format}`,
    answer: c.value.answer,
    oracle: { kind: 'multi-integral', ...c.oracle },
    seconds: c.seconds,
    hints: [
      r`Como la superficie es cerrada, el flujo es $\iiint_E \nabla\cdot\mathbf{F}\,dV$: no integres cara por cara.`,
      r`Calcula $\nabla\cdot\mathbf{F} = P_x + Q_y + R_z$ e integra sobre el sólido.`,
    ],
    solution: [
      step(r`Calcula la divergencia: deriva cada componente respecto a su propia variable y suma.`, r`\nabla\cdot\mathbf{F} = ${c.div}`, {
        prompt: r`¿Cuánto vale $\nabla\cdot\mathbf{F}$?`,
        answer: ans.expr(c.divE, { vars: ['x', 'y', 'z'] }),
      }),
      step(r`Como la superficie es cerrada y el normal apunta hacia afuera, aplica Gauss.`, r`\iint_S \mathbf{F}\cdot d\mathbf{S} = \iiint_E \left(${c.div}\right)dV`),
      step(r`Integra sobre el sólido.`, `${c.integral} = ${c.value.tex}`),
    ],
  };
}

/** Término que no aporta a la divergencia: depende solo de las otras variables. */
function noise(rng: Rng, i: 0 | 1 | 2): string {
  return rng.pick([['yz', 'z^{2}', r`e^{y}`], ['xz', 'x^{2}', r`\sen z`], ['xy', 'y^{2}', r`\cos x`]][i]);
}

const join = (main: string, extra: string): string => `${main} + ${extra}`;

/* ---------------------------------- caja ---------------------------------- */

function caja(rng: Rng, level: Level): Problem {
  const a = rng.int(1, 4);
  const b = rng.int(1, 4);
  const c = rng.int(1, 4);
  let p = 1;
  let q = 1;
  let s = 1;
  for (let i = 0; i < 60; i++) {
    p = rng.intNZ(-3, 4);
    q = rng.intNZ(-3, 4);
    s = rng.intNZ(-3, 4);
    const v = level === 1 ? p + q + s : level === 2 ? p * a + q + s * c : p * b + q * c + s * a;
    if (v !== 0) break;
  }
  let F: [string, string, string];
  let div: string;
  let divE: string;
  let value: Frac;
  let integral: string;
  if (level === 1) {
    F = [join(fmt.coef(p, 'x'), noise(rng, 0)), join(fmt.coef(q, 'y'), noise(rng, 1)), join(fmt.coef(s, 'z'), noise(rng, 2))];
    div = String(p + q + s);
    divE = div;
    value = Frac.of((p + q + s) * a * b * c);
    integral = r`${fmt.paren(p + q + s)}\cdot \text{volumen} = ${fmt.paren(p + q + s)}\cdot ${a}\cdot ${b}\cdot ${c}`;
  } else if (level === 2) {
    F = [join(fmt.coef(p, 'x^{2}'), noise(rng, 0)), join(fmt.coef(q, 'y'), noise(rng, 1)), join(fmt.coef(s, 'z^{2}'), noise(rng, 2))];
    div = sumT([[2 * p, 'x'], [q, ''], [2 * s, 'z']]);
    divE = sumE([[2 * p, 'x'], [q, ''], [2 * s, 'z']]);
    value = Frac.of(a * b * c * (p * a + q + s * c));
    integral = r`\int_{0}^{${a}}\int_{0}^{${b}}\int_{0}^{${c}} \left(${div}\right)dz\,dy\,dx = ${a * b * c}\left(${p * a} ${fmt.signed(q)} ${fmt.signed(s * c)}\right)`;
  } else {
    F = [fmt.coef(p, 'xy'), fmt.coef(q, 'yz'), fmt.coef(s, 'zx')];
    div = sumT([[p, 'y'], [q, 'z'], [s, 'x']]);
    divE = sumE([[p, 'y'], [q, 'z'], [s, 'x']]);
    value = Frac.of(a * b * c * (p * b + q * c + s * a), 2);
    integral = r`\int_{0}^{${a}}\int_{0}^{${b}}\int_{0}^{${c}} \left(${div}\right)dz\,dy\,dx = \frac{${a * b * c}}{2}\left(${p * b} ${fmt.signed(q * c)} ${fmt.signed(s * a)}\right)`;
  }
  return problem('caja', {
    F,
    surface: r`la superficie de la caja $0\le x\le ${a}$, $0\le y\le ${b}$, $0\le z\le ${c}$`,
    div, divE, integral,
    value: exact(value),
    // La divergencia es afín en z: integrar en z equivale a evaluarla en z = c/2 y multiplicar por c.
    oracle: { f: `${c}*(${divE.replace(/z/g, `(${c}/2)`)})`, vars: ['y', 'x'], limits: [[0, b], [0, a]] },
    seconds: level === 1 ? 120 : 200,
  });
}

/* --------------------------------- esfera --------------------------------- */

function esfera(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const surface = r`la esfera $x^{2}+y^{2}+z^{2} = ${R * R}$`;
  let F: [string, string, string];
  let div: string;
  let divE: string;
  let coef: Frac;
  let integral: string;
  let f: string;
  if (level === 1) {
    let p = 1;
    let q = 1;
    let s = 1;
    for (let i = 0; i < 60; i++) {
      p = rng.intNZ(-3, 5);
      q = rng.intNZ(-3, 5);
      s = rng.intNZ(-3, 5);
      if (p + q + s !== 0) break;
    }
    F = [join(fmt.coef(p, 'x'), noise(rng, 0)), join(fmt.coef(q, 'y'), noise(rng, 1)), join(fmt.coef(s, 'z'), noise(rng, 2))];
    div = String(p + q + s);
    divE = div;
    coef = Frac.of(4 * (p + q + s) * R ** 3, 3);
    integral = r`${fmt.paren(p + q + s)}\cdot\frac{4}{3}\pi\cdot ${R}^{3}`;
    f = `(${p + q + s})*r^2*sin(u)`;
  } else if (level === 2) {
    const k = rng.intNZ(-4, 5);
    F = [join(fmt.coef(k, 'x^{3}'), noise(rng, 0)), join(fmt.coef(k, 'y^{3}'), noise(rng, 1)), join(fmt.coef(k, 'z^{3}'), noise(rng, 2))];
    div = sumT([[3 * k, 'x^{2}'], [3 * k, 'y^{2}'], [3 * k, 'z^{2}']]);
    divE = sumE([[3 * k, 'x^2'], [3 * k, 'y^2'], [3 * k, 'z^2']]);
    coef = Frac.of(12 * k * R ** 5, 5);
    integral = r`\int_{0}^{2\pi}\int_{0}^{\pi}\int_{0}^{${R}} ${fmt.coef(3 * k, r`\rho^{2}`)}\cdot\rho^{2}\sen\varphi\,d\rho\,d\varphi\,d\theta = ${fmt.paren(3 * k)}\cdot\frac{${R}^{5}}{5}\cdot 4\pi`;
    f = `(${3 * k})*r^4*sin(u)`;
  } else {
    const k = rng.intNZ(-4, 5);
    F = [fmt.coef(k, 'xz^{2}'), fmt.coef(k, 'yx^{2}'), fmt.coef(k, 'zy^{2}')];
    div = sumT([[k, 'x^{2}'], [k, 'y^{2}'], [k, 'z^{2}']]);
    divE = sumE([[k, 'x^2'], [k, 'y^2'], [k, 'z^2']]);
    coef = Frac.of(4 * k * R ** 5, 5);
    integral = r`\int_{0}^{2\pi}\int_{0}^{\pi}\int_{0}^{${R}} ${fmt.coef(k, r`\rho^{4}\sen\varphi`)}\,d\rho\,d\varphi\,d\theta = ${fmt.paren(k)}\cdot\frac{${R}^{5}}{5}\cdot 4\pi`;
    f = `(${k})*r^4*sin(u)`;
  }
  return problem('esfera', {
    F, surface, div, divE, integral,
    value: exact(coef, { pi: true }),
    // El integrando no depende de θ: esa integral vale 2π.
    oracle: { f: `2*pi*(${f})`, vars: ['r', 'u'], limits: [[0, R], [0, 'pi']] },
    seconds: level === 1 ? 120 : 210,
  });
}

/* -------------------------------- cilindro -------------------------------- */

function cilindro(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const h = rng.int(1, 5);
  const surface = r`la superficie cerrada del cilindro $x^{2}+y^{2}\le ${R * R}$, $0\le z\le ${h}$ (pared lateral y las dos tapas)`;
  let p = 1;
  let q = 1;
  let s = 1;
  for (let i = 0; i < 60; i++) {
    p = rng.intNZ(-3, 4);
    q = rng.intNZ(-3, 4);
    s = rng.intNZ(-3, 4);
    if ((level === 2 ? p + q + s * h : p + q + s) !== 0) break;
  }
  let F: [string, string, string];
  let div: string;
  let divE: string;
  let coef: Frac;
  let integral: string;
  let f: string;
  if (level === 1) {
    F = [join(fmt.coef(p, 'x'), noise(rng, 0)), join(fmt.coef(q, 'y'), noise(rng, 1)), join(fmt.coef(s, 'z'), noise(rng, 2))];
    div = String(p + q + s);
    divE = div;
    coef = Frac.of((p + q + s) * R * R * h);
    integral = r`${fmt.paren(p + q + s)}\cdot\pi\cdot ${R}^{2}\cdot ${h}`;
    f = `(${p + q + s})*r`;
  } else if (level === 2) {
    F = [join(fmt.coef(p, 'x'), noise(rng, 0)), join(fmt.coef(q, 'y'), noise(rng, 1)), join(fmt.coef(s, 'z^{2}'), noise(rng, 2))];
    div = sumT([[p + q, ''], [2 * s, 'z']]);
    divE = sumE([[p + q, ''], [2 * s, 'z']]);
    coef = Frac.of(R * R * h * (p + q + s * h));
    integral = r`\pi\cdot ${R}^{2}\int_{0}^{${h}} \left(${div}\right)dz = \pi\cdot ${R * R}\cdot\left(${(p + q) * h} ${fmt.signed(s * h * h)}\right)`;
    f = `(${divE})*r`;
  } else {
    const k = rng.intNZ(-3, 4);
    F = [join(fmt.coef(k, 'x^{3}'), noise(rng, 0)), join(fmt.coef(k, 'y^{3}'), noise(rng, 1)), 'x^{2} + y^{2}'];
    div = sumT([[3 * k, 'x^{2}'], [3 * k, 'y^{2}']]);
    divE = sumE([[3 * k, 'x^2'], [3 * k, 'y^2']]);
    coef = Frac.of(3 * k * R ** 4 * h, 2);
    integral = r`\int_{0}^{2\pi}\int_{0}^{${R}}\int_{0}^{${h}} ${fmt.coef(3 * k, 'r^{3}')}\,dz\,dr\,d\theta = 2\pi\cdot ${fmt.paren(3 * k)}\cdot\frac{${R}^{4}}{4}\cdot ${h}`;
    f = `(${3 * k})*r^3`;
  }
  return problem('cilindro', {
    F, surface, div, divE, integral,
    value: exact(coef, { pi: true }),
    oracle: { f: `2*pi*(${f})`, vars: ['z', 'r'], limits: [[0, h], [0, R]] },
    seconds: level === 1 ? 120 : 200,
  });
}

/* ---------------------------- cerrar superficie --------------------------- */

function cerrar(rng: Rng, level: Level): Problem {
  const paraboloid = level === 3;
  let R = 1;
  let m = 1;
  let p = 1;
  let q = 1;
  let s = 0;
  let divN = 0;
  let volTex = Frac.of(0);
  let disk = Frac.of(0);
  let coef = Frac.of(0);
  for (let i = 0; i < 60; i++) {
    R = rng.int(1, 4);
    m = rng.intNZ(-4, 5);
    p = rng.intNZ(-3, 4);
    q = level === 1 ? p : rng.intNZ(-3, 4);
    s = level === 1 ? p : level === 2 ? rng.intNZ(-3, 4) : 0;
    divN = p + q + s;
    const volume = paraboloid ? Frac.of(R ** 4, 2) : Frac.of(2 * R ** 3, 3);
    disk = paraboloid ? Frac.of(R ** 4, 4).add(Frac.of(m * R * R)) : Frac.of(m * R * R);
    volTex = volume.mul(divN);
    coef = volTex.add(disk);
    if (divN !== 0 && !coef.isZero() && !disk.isZero()) break;
  }
  const zComp = paraboloid ? sumT([[1, 'x^{2}'], [m, '']]) : sumT([[s, 'z'], [m, '']]);
  const F: [string, string, string] = [fmt.coef(p, 'x'), fmt.coef(q, 'y'), zComp];
  const surf = paraboloid
    ? r`la parte del paraboloide $z = ${R * R} - x^{2} - y^{2}$ con $z\ge0$ (sin la base), orientada hacia arriba`
    : r`el hemisferio $z = \sqrt{${R * R} - x^{2} - y^{2}}$ (sin la base), orientado hacia arriba`;
  // flujo(tapa) = ∭ div + ∬_disco F_z(x, y, 0) dA
  const e = exact(coef, { pi: true });
  const fz0 = paraboloid ? sumT([[1, 'x^{2}'], [m, '']]) : String(m);
  const volE = paraboloid ? `(${divN})*(${R * R} - r^2)*r` : `(${divN})*sqrt(${R * R} - r^2)*r`;
  const diskE = paraboloid ? `((r*cos(t))^2 + (${m}))*r` : `(${m})*r`;
  const vol = exact(volTex, { pi: true });
  const diskFlux = exact(disk.neg(), { pi: true });
  return {
    variant: 'cerrar-superficie',
    statement: r`Calcula el flujo de $\mathbf{F} = ${vtex(...F)}$ a través ${article(surf)}. Sugerencia: ciérrala con un disco en $z = 0$. ${e.format}`,
    answer: e.answer,
    oracle: { kind: 'multi-integral', f: `${volE} + ${diskE}`, vars: ['r', 't'], limits: [[0, R], [0, '2pi']] },
    seconds: 300,
    traps: [{ answer: vol.expr, message: r`Ese es el flujo por toda la superficie cerrada: falta restar el flujo por el disco de la base.` }],
    hints: [
      r`Agrega el disco $x^{2}+y^{2}\le ${R * R}$, $z = 0$, con normal hacia abajo. La superficie cerrada encierra un sólido $E$.`,
      r`El flujo por la superficie original es $\iiint_E \nabla\cdot\mathbf{F}\,dV$ menos el flujo por el disco, donde $\mathbf{n} = -\mathbf{k}$.`,
    ],
    solution: [
      step(r`Cierra la superficie con el disco $D$ (normal $-\mathbf{k}$) y aplica Gauss al sólido $E$.`, r`\Phi_S + \Phi_D = \iiint_E \nabla\cdot\mathbf{F}\,dV`),
      step(r`Calcula la divergencia y multiplícala por el volumen de $E$, que es $${paraboloid ? r`\tfrac{1}{2}\pi\cdot ${R}^{4}` : r`\tfrac{2}{3}\pi\cdot ${R}^{3}`}$.`, r`\nabla\cdot\mathbf{F} = ${divN}, \qquad \iiint_E \nabla\cdot\mathbf{F}\,dV = ${vol.tex}`, {
        prompt: r`¿Cuánto vale $\nabla\cdot\mathbf{F}$?`,
        answer: ans.num(divN),
      }),
      step(r`Calcula el flujo por el disco: en $z = 0$, $\mathbf{F}\cdot(-\mathbf{k})$ es menos la tercera componente.`, r`\Phi_D = -\iint_D \left(${fz0}\right)dA = ${diskFlux.tex}`),
      step(r`Resta el flujo del disco.`, r`\Phi_S = ${vol.tex} - \left(${diskFlux.tex}\right) = ${e.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/divergencia-gauss',

  lesson: {
    intro: r`El **teorema de la divergencia** (de Gauss) dice que el flujo hacia afuera de un campo a través de una superficie cerrada es igual a la suma de su divergencia en todo el sólido que encierra. Convierte una integral de superficie, a menudo con varias caras, en una integral triple.`,

    visual: {
      text: r`La divergencia mide cuánto **brota** campo en cada punto. En la figura, el campo \azul{azul} sale del origen: es una fuente. Lo que brota dentro del círculo \rojo{rojo} (una sección de la superficie cerrada) tiene que salir por él; por eso \naranja{$\iiint \nabla\cdot\mathbf{F}\,dV$} coincide con el flujo por el borde.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3], y: [-3, 3], equalAspect: true,
            vectorField: { p: 'x', q: 'y', color: 'azul' },
            implicit: [{ expr: 'x^2 + y^2 - 4', color: 'rojo' }],
            alt: 'Campo de flechas que salen radialmente del origen, con un círculo rojo de radio dos.',
          }),
          caption: r`Todas las flechas cruzan el borde hacia afuera: la divergencia es positiva adentro.`,
        },
        {
          figure: space({
            x: [-2, 2], y: [-2, 2], z: [0, 2.5],
            surfaces: [{ expr: 'sqrt(4 - x^2 - y^2)', color: 'azul' }, { expr: '0', color: 'naranja' }],
            alt: 'Hemisferio azul cerrado por debajo con un disco naranja.',
          }),
          caption: r`Un hemisferio no es cerrado: el disco \naranja{naranja} lo cierra para poder usar Gauss.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una habitación con llaves de agua y desagües repartidos por dentro. ' +
        'Si sumas todo lo que brota de las llaves y restas lo que se va por los desagües, obtienes exactamente el agua que sale por las paredes. No puede desaparecer. ' +
        'La divergencia es precisamente eso: cuánto brota en cada punto. Y el flujo es cuánto cruza la frontera. ' +
        'Gauss dice que las dos cosas son iguales. ' +
        'Para usarlo, la superficie tiene que estar cerrada, como una caja o una pelota, y la normal apunta hacia afuera. ' +
        'Si te dan solo una tapa abierta, ciérrala con una superficie sencilla, calcula con Gauss y al final resta lo que pasó por la pieza que agregaste. ' +
        'Primero deriva para obtener la divergencia, después integra en el volumen.',
      mnemonic: 'Lo que brota dentro, sale por la piel.',
      selfTalk: '¿Por qué, si la divergencia es cero en todo el sólido, el flujo por la superficie que lo encierra es nulo?',
    },

    reading: {
      text: r`**Teorema de la divergencia.** Sea $E$ un sólido simple cuya frontera $S$ se orienta hacia afuera, y sea $\mathbf{F} = \langle P, Q, R\rangle$ con derivadas parciales continuas en una región abierta que contiene a $E$. Entonces

$$\iint_S \mathbf{F}\cdot d\mathbf{S} = \iiint_E (P_x + Q_y + R_z)\,dV.$$

**Procedimiento.**

1. Verifica que $S$ sea cerrada y esté orientada hacia afuera.
2. Calcula $\nabla\cdot\mathbf{F}$.
3. Elige coordenadas (rectangulares, cilíndricas o esféricas) e integra.

**Notas.**

- Para una superficie abierta $S$, agrega una tapa $D$: el flujo por $S$ es $\iiint_E \nabla\cdot\mathbf{F}\,dV$ menos el flujo por $D$.
- Si la normal es hacia adentro, cambia el signo.
- El teorema no se puede aplicar así si $\mathbf{F}$ tiene singularidades dentro de $E$.`,
      terms: [
        { term: 'Divergencia', def: r`$\nabla\cdot\mathbf{F} = P_x + Q_y + R_z$, la tasa a la que brota el campo por unidad de volumen.` },
        { term: 'Superficie cerrada', def: r`La frontera de un sólido: no tiene borde.` },
      ],
    },

    kinesthetic: {
      activity: r`El campo \azul{azul} es $\langle ax, by\rangle$ y el círculo \rojo{rojo} tiene radio 2. Es la versión plana de Gauss: el flujo por el círculo es la divergencia $a+b$ por el área. **Predice** qué valores de $a$ y $b$ dan flujo cero, muévelos y encuentra un par no nulo que lo logre.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-3, 3], y: [-3, 3], equalAspect: true,
          vectorField: { p: 'a*x', q: 'b*y', color: 'azul' },
          implicit: [{ expr: 'x^2 + y^2 - 4', color: 'rojo' }],
          alt: 'Campo con componentes a por equis y b por ye, y un círculo rojo de radio dos.',
        }),
        readouts: [
          { label: r`Divergencia $a+b$`, expr: 'a + b', decimals: 2 },
          { label: r`Flujo $(a+b)\cdot 4\pi$`, expr: '(a + b)*4*pi', decimals: 3 },
        ],
        prompt: r`¿Cómo se ven las flechas cuando $b = -a$? ¿Cuánto entra y cuánto sale?`,
      },
    },

    formulas: [GAUSS, r`\nabla\cdot\mathbf{F} = P_x + Q_y + R_z`],

    mistakes: [
      {
        wrong: r`Aplicar Gauss a un hemisferio sin base.`,
        right: r`Cerrarlo con un disco y restar el flujo por ese disco.`,
        why: r`El teorema solo vale para superficies cerradas.`,
      },
      {
        wrong: r`$\nabla\cdot\mathbf{F} = \langle P_x, Q_y, R_z\rangle$`,
        right: r`$\nabla\cdot\mathbf{F} = P_x + Q_y + R_z$`,
        why: r`La divergencia es un número (un escalar), no un vector.`,
      },
    ],

    realWorld: r`En física, relaciona el flujo eléctrico a través de una superficie con la carga encerrada (ley de Gauss).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'esfera': return esfera(rng, level);
      case 'cilindro': return cilindro(rng, level);
      case 'cerrar-superficie': return cerrar(rng, level);
      default: return caja(rng, level);
    }
  },
});
