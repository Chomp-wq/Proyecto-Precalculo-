/** Extremos locales y puntos silla. */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { exP, partial, ptex, term, texP, evalP, type MPoly } from './_gradiente-extremos';

const VARIANTS = ['cuadratica', 'cubica-separable', 'cubica-mixta', 'criterio'] as const;
type Variant = (typeof VARIANTS)[number];

type Kind = 'min' | 'max' | 'silla' | 'nada';
const KINDS: Kind[] = ['min', 'max', 'silla', 'nada'];
const LABEL: Record<Kind, string> = {
  min: 'Mínimo local',
  max: 'Máximo local',
  silla: 'Punto silla',
  nada: 'El criterio no decide',
};
const OPTIONS = KINDS.map((k) => LABEL[k]);
const choice = (k: Kind) => ans.choice(OPTIONS, KINDS.indexOf(k), { fixedOrder: true });

const classify = (d: number, fxx: number): Kind => (d < 0 ? 'silla' : d === 0 ? 'nada' : fxx > 0 ? 'min' : 'max');

/** Explicación de la decisión a partir de D y f_xx. */
function reason(d: number, fxx: number): string {
  if (d < 0) return r`Como $D < 0$, es un **punto silla**.`;
  if (d === 0) return r`Como $D = 0$, el criterio **no decide**.`;
  return fxx > 0
    ? r`Como $D > 0$ y $f_{xx} > 0$, es un **mínimo local**.`
    : r`Como $D > 0$ y $f_{xx} < 0$, es un **máximo local**.`;
}

const HINT_TEST = r`Calcula $D = f_{xx} f_{yy} - (f_{xy})^{2}$ en el punto crítico y, si $D > 0$, mira el signo de $f_{xx}$.`;

/* -------------------------------------------------------------------------- */

function cuadratica(rng: Rng, level: Level): Problem {
  const wanted: Kind = rng.pick(['min', 'max', 'silla']);
  let a = 1, b = 0, c = 1, h = 1, k = 2, D = -2, E = -4;
  for (let i = 0; i < 300; i++) {
    a = rng.intNZ(-3, 3);
    c = rng.intNZ(-3, 3);
    b = level === 1 ? 0 : rng.intNZ(-4, 4);
    h = rng.int(-4, 4);
    k = rng.int(-4, 4);
    const d = 4 * a * c - b * b;
    if (d === 0 || classify(d, 2 * a) !== wanted || (h === 0 && k === 0)) continue;
    D = -(2 * a * h + b * k);
    E = -(b * h + 2 * c * k);
    if (level === 3 && (h === 0 || k === 0)) continue;
    break;
  }
  const d = 4 * a * c - b * b;
  const kind = classify(d, 2 * a);
  const extra = level === 3 ? rng.intNZ(-9, 9) : 0;
  const f: MPoly = [term(a, 2), term(b, 1, 1), term(c, 0, 2), term(D, 1), term(E, 0, 1), term(extra)].filter((t) => t.c !== 0);
  const fx = partial(f, 'x');
  const fy = partial(f, 'y');
  return {
    variant: 'cuadratica',
    statement: r`Halla el punto crítico de $f(x, y) = ${texP(f)}$ y clasifícalo.`,
    answer: ans.multi([
      ['Punto crítico', ans.tuple([h, k])],
      ['Clasificación', choice(kind)],
    ]),
    oracle: { kind: 'critical', f: exP(f), vars: ['x', 'y'], part: 0 },
    seconds: level === 1 ? 80 : 130,
    hints: [r`Un punto crítico cumple a la vez $f_x = 0$ y $f_y = 0$.`, HINT_TEST],
    solution: [
      step(r`Calcula las primeras parciales.`, r`f_x = ${texP(fx)}, \qquad f_y = ${texP(fy)}`),
      step(
        b === 0 ? r`Iguala cada parcial a cero: cada ecuación tiene una sola incógnita.` : r`Iguala ambas a cero y resuelve el sistema de dos ecuaciones lineales.`,
        r`(x, y) = ${ptex([h, k])}`,
        { prompt: r`¿Cuál es la coordenada $x$ del punto crítico?`, answer: ans.num(h) },
      ),
      step(
        r`Calcula las segundas parciales (aquí son constantes) y el discriminante $D = f_{xx} f_{yy} - (f_{xy})^{2}$.`,
        r`f_{xx} = ${2 * a}, \; f_{yy} = ${2 * c}, \; f_{xy} = ${b}, \qquad D = (${2 * a})(${2 * c}) - (${b})^{2} = ${d}`,
        { prompt: r`¿Cuánto vale $D$?`, answer: ans.num(d) },
      ),
      step(reason(d, 2 * a), r`${ptex([h, k])}: \text{ ${LABEL[kind].toLowerCase()}}`),
    ],
  };
}

function cubicaSeparable(rng: Rng, level: Level): Problem {
  const a = rng.int(1, level === 1 ? 3 : 4);
  const s = level === 1 ? 1 : rng.sign();
  const t = level === 1 ? rng.pick([1, 1, 2]) : rng.intNZ(-3, 3);
  const b = level === 1 ? rng.int(-3, 3) : rng.intNZ(-5, 5);
  const swap = level === 3 && rng.bool();
  const wanted: 'ext' | 'silla' = rng.bool(0.55) ? 'ext' : 'silla';
  // Antes de intercambiar variables: fxx = 6sx, fyy = 2t, D = 12 s t x.
  const x0 = wanted === 'ext' ? s * Math.sign(t) * a : -s * Math.sign(t) * a;
  const kind = classify(12 * s * t * x0, 6 * s * x0);
  const base: MPoly = [term(s, 3), term(-3 * s * a * a, 1), term(t, 0, 2), term(-2 * t * b, 0, 1)].filter((m) => m.c !== 0);
  const f = swap ? base.map((m) => ({ ...m, i: m.j, j: m.i })) : base;
  const point = swap ? [b, x0] : [x0, b];
  const other = swap ? [b, -x0] : [-x0, b];
  const value = evalP(f, point[0], point[1]);
  const fx = partial(f, 'x');
  const fy = partial(f, 'y');
  const fxx = partial(fx, 'x');
  const fyy = partial(fy, 'y');
  const fxxv = evalP(fxx, point[0], point[1]);
  const fyyv = evalP(fyy, point[0], point[1]);
  const d = fxxv * fyyv;
  const what = LABEL[kind].toLowerCase();
  const askValue = level === 3;
  const parts: Parameters<typeof ans.multi>[0] = [['Punto', ans.tuple(point)], ['Valor de $f$ ahí', ans.num(value)]];
  return {
    variant: 'cubica-separable',
    statement: r`La función $f(x, y) = ${texP(f)}$ tiene dos puntos críticos. Halla el punto donde $f$ tiene un **${what}**${askValue ? ' y el valor de la función en él' : ''}.`,
    answer: askValue ? ans.multi(parts) : ans.tuple(point),
    oracle: askValue ? { kind: 'critical', f: exP(f), vars: ['x', 'y'], part: 0 } : { kind: 'critical', f: exP(f), vars: ['x', 'y'] },
    seconds: level === 1 ? 120 : 170,
    hints: [r`Resuelve $f_x = 0$ y $f_y = 0$. Una de las ecuaciones tiene dos soluciones.`, HINT_TEST],
    solution: [
      step(r`Calcula las primeras parciales.`, r`f_x = ${texP(fx)}, \qquad f_y = ${texP(fy)}`),
      step(
        r`Iguala a cero. La ecuación cuadrática da $${swap ? 'y' : 'x'} = \pm ${a}$ y la lineal da $${swap ? 'x' : 'y'} = ${b}$.`,
        r`${ptex(point)} \quad \text{y} \quad ${ptex(other)}`,
        { prompt: r`¿Cuál es el valor de la coordenada que sale de la ecuación lineal?`, answer: ans.num(b) },
      ),
      step(
        r`Calcula las segundas parciales y el discriminante. La mixta es $f_{xy} = 0$.`,
        r`f_{xx} = ${texP(fxx)}, \; f_{yy} = ${texP(fyy)}, \qquad D = f_{xx}f_{yy}`,
      ),
      step(
        r`Evalúa en $${ptex(point)}$: $f_{xx} = ${fxxv}$, $f_{yy} = ${fyyv}$. ${reason(d, fxxv)} En el otro punto el resultado es distinto.`,
        r`D = (${fxxv})(${fyyv}) = ${d}`,
      ),
      ...(askValue ? [step(r`Sustituye el punto en la función.`, r`f${ptex(point)} = ${value}`)] : []),
    ],
  };
}

function cubicaMixta(rng: Rng, level: Level): Problem {
  if (level === 1) return cubicaSeparable(rng, level);
  // f = s(x³ + y³ − 3kxy) + C: puntos críticos (0, 0) y (k, k).
  const k = rng.intNZ(-5, 5);
  const s = level === 3 ? rng.sign() : 1;
  const C = rng.int(-9, 9);
  const f: MPoly = [term(s, 3), term(s, 0, 3), term(-3 * s * k, 1, 1), term(C)].filter((m) => m.c !== 0);
  const fxx = 6 * s * k;
  const fxy = -3 * s * k;
  const d = fxx * fxx - fxy * fxy;
  const kind = classify(d, fxx);
  const value = C - s * k ** 3;
  const fx = partial(f, 'x');
  const fy = partial(f, 'y');
  const parts: Parameters<typeof ans.multi>[0] = [
    ['Punto', ans.tuple([k, k])],
    ['Clasificación', choice(kind)],
  ];
  if (level === 3) parts.push(['Valor de $f$ en ese punto', ans.num(value)]);
  return {
    variant: 'cubica-mixta',
    statement: r`La función $f(x, y) = ${texP(f)}$ tiene dos puntos críticos: el origen y otro. Halla el **otro** punto crítico y clasifícalo${level === 3 ? '; da también el valor de la función ahí' : ''}.`,
    answer: ans.multi(parts),
    oracle: { kind: 'critical', f: exP(f), vars: ['x', 'y'], part: 0 },
    seconds: level === 2 ? 170 : 200,
    hints: [r`De $f_x = 0$ despeja $y$ y sustituye en $f_y = 0$.`, HINT_TEST],
    solution: [
      step(r`Calcula las primeras parciales.`, r`f_x = ${texP(fx)}, \qquad f_y = ${texP(fy)}`),
      step(
        r`De $f_x = 0$ se obtiene $y$ en términos de $x$; sustituye en $f_y = 0$.`,
        r`y = ${fmt.coef(Frac.of(1, k), 'x^{2}')}, \qquad x^{4} = ${fmt.coef(k ** 3, 'x')} \;\Longrightarrow\; x = 0 \text{ o } x = ${k}`,
        { prompt: r`¿Cuál es la solución distinta de cero para $x$?`, answer: ans.num(k) },
      ),
      step(r`Con $x = ${k}$ resulta $y = ${k}$. Calcula las segundas parciales en ese punto.`, r`f_{xx} = ${fxx}, \; f_{yy} = ${fxx}, \; f_{xy} = ${fxy}`),
      step(
        reason(d, fxx),
        r`D = (${fxx})(${fxx}) - (${fxy})^{2} = ${d}`,
        { prompt: r`¿Cuánto vale $D$ en el punto crítico distinto del origen?`, answer: ans.num(d) },
      ),
      ...(level === 3 ? [step(r`Sustituye el punto en la función.`, r`f(${k}, ${k}) = ${value}`)] : []),
    ],
  };
}

function criterio(rng: Rng, level: Level): Problem {
  const kind: Kind = rng.pick(level === 1 ? ['min', 'max', 'silla'] : KINDS);
  let fxx = 2, fyy = 2, fxy = 0;
  for (let i = 0; i < 500; i++) {
    fxx = rng.intNZ(-8, 8);
    fyy = rng.intNZ(-8, 8);
    fxy = level === 1 ? 0 : rng.intNZ(-6, 6);
    if (kind === 'nada') {
      const m = rng.int(1, 3);
      const n = rng.int(1, 3);
      const sg = rng.sign();
      fxx = sg * m * m;
      fyy = sg * n * n;
      fxy = rng.sign() * m * n;
    }
    // En el nivel 3 la silla aparece con f_xx y f_yy del mismo signo (la mixta domina).
    if (level === 3 && kind === 'silla' && fxx * fyy < 0) continue;
    if (classify(fxx * fyy - fxy * fxy, fxx) === kind) break;
  }
  const d = fxx * fyy - fxy * fxy;
  const real = classify(d, fxx);
  const P = [rng.int(-5, 5), rng.int(-5, 5)];
  return {
    variant: 'criterio',
    statement: r`La función $f$ tiene segundas derivadas continuas y un punto crítico en $${ptex(P)}$, donde $f_{xx} = ${fxx}$, $f_{yy} = ${fyy}$ y $f_{xy} = ${fxy}$. ¿Qué dice el criterio de las segundas derivadas?`,
    answer: choice(real),
    seconds: 45,
    hints: [HINT_TEST],
    solution: [
      step(r`Calcula el discriminante con los valores en el punto.`, r`D = (${fxx})(${fyy}) - (${fxy})^{2} = ${d}`, {
        prompt: r`¿Cuánto vale $D$?`,
        answer: ans.num(d),
      }),
      step(reason(d, fxx), r`\text{${LABEL[real]}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'gradiente-extremos/extremos-locales',

  lesson: {
    intro: r`En la cima de una loma o en el fondo de un hoyo la superficie queda plana: sus dos derivadas parciales valen cero. Esos son los **puntos críticos**. Pero un punto plano también puede ser un paso de montaña, que sube en una dirección y baja en otra: un **punto silla**. El criterio de las segundas derivadas distingue los tres casos.`,

    visual: {
      text: r`Observa las tres superficies. La \azul{azul} es un tazón: $\azul{x^{2} + y^{2}}$ tiene un mínimo en el origen. La \rojo{roja} es una loma: $\rojo{-x^{2} - y^{2}}$ tiene un máximo. La \verde{verde} es una silla de montar: $\verde{x^{2} - y^{2}}$ sube a lo largo del eje $x$ y baja a lo largo del eje $y$.

Las tres tienen $f_x = f_y = 0$ en $(0, 0)$. Lo que las distingue es la curvatura: en el mapa de contorno de la silla, las curvas de nivel se cruzan en el punto, en lugar de rodearlo.`,
      figures: [
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [0, 8],
            surfaces: [{ expr: 'x^2 + y^2', color: 'azul' }],
            points: [{ at: [0, 0, 0], color: 'gris' }],
            alt: 'Superficie azul en forma de tazón con su punto más bajo en el origen.',
          }),
          caption: r`Mínimo local: la superficie se abre hacia arriba en todas las direcciones.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [-8, 0],
            surfaces: [{ expr: '-x^2 - y^2', color: 'rojo' }],
            points: [{ at: [0, 0, 0], color: 'gris' }],
            alt: 'Superficie roja en forma de loma con su punto más alto en el origen.',
          }),
          caption: r`Máximo local: baja en todas las direcciones.`,
        },
        {
          figure: space({
            x: [-2, 2],
            y: [-2, 2],
            z: [-4, 4],
            surfaces: [{ expr: 'x^2 - y^2', color: 'verde' }],
            points: [{ at: [0, 0, 0], color: 'gris' }],
            alt: 'Superficie verde en forma de silla de montar, que sube en una dirección y baja en la otra.',
          }),
          caption: r`Punto silla: ni máximo ni mínimo.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            contours: { expr: 'x^2 - y^2', levels: [-4, -1, 0, 1, 4], color: 'verde' },
            points: [{ x: 0, y: 0, color: 'gris' }],
            alt: 'Curvas de nivel de la silla: hipérbolas y dos rectas que se cruzan en el origen.',
          }),
          caption: r`Curvas de nivel de la silla: se cruzan en el punto crítico.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas por un terreno y llegas a un punto donde el suelo está completamente plano. ¿Dónde estás? Puede que en la cima de un cerro, en el fondo de un hoyo o en un paso entre dos montañas. ' +
        'Para encontrar esos puntos, igualas a cero las dos derivadas parciales y resuelves. Son los puntos críticos. ' +
        'Para saber cuál es cuál, miras las segundas derivadas. Multiplica la segunda derivada en equis por la segunda en ye y resta el cuadrado de la mixta. A ese número le llamamos discriminante. ' +
        'Si es negativo, es una silla. Si es positivo, hay un máximo o un mínimo: la segunda derivada en equis lo decide. Positiva significa tazón, o sea, mínimo; negativa significa loma, o sea, máximo. ' +
        'Y si el discriminante vale cero, el criterio no alcanza y hay que estudiar la función de otra forma.',
      mnemonic: 'Discriminante negativo, silla; positivo, mira equis: más es mínimo, menos es máximo.',
      selfTalk: '¿Por qué no basta con que las dos derivadas parciales sean cero para asegurar que hay un máximo o un mínimo?',
    },

    reading: {
      text: r`**Definición.** $(a, b)$ es un punto crítico de $f$ si $f_x(a, b) = f_y(a, b) = 0$ o si alguna de las parciales no existe. Un **punto silla** es un punto crítico que no es máximo ni mínimo local y cerca del cual $f$ toma valores mayores y menores que $f(a, b)$.

**Criterio de las segundas derivadas.** Sea $f$ con segundas parciales continuas cerca de $(a, b)$, con $\nabla f(a, b) = \mathbf 0$, y sea

$$D = f_{xx}(a, b)\, f_{yy}(a, b) - \left[f_{xy}(a, b)\right]^{2}.$$

- Si $D > 0$ y $f_{xx} > 0$: mínimo local.
- Si $D > 0$ y $f_{xx} < 0$: máximo local.
- Si $D < 0$: punto silla.
- Si $D = 0$: el criterio no decide.

**Procedimiento.**

1. Resuelve el sistema $f_x = 0$, $f_y = 0$.
2. Calcula $f_{xx}$, $f_{yy}$ y $f_{xy}$.
3. Evalúa $D$ en **cada** punto crítico y clasifica.`,
      terms: [
        { term: 'Punto crítico', def: r`Punto donde el gradiente es cero o no existe.` },
        { term: 'Punto silla', def: r`Punto crítico que no es máximo ni mínimo local.` },
        { term: 'Discriminante', def: r`El número $D = f_{xx} f_{yy} - (f_{xy})^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`La función es $f(x, y) = x^{2} + y^{2} + c\,xy$. El origen siempre es punto crítico. **Predice** para qué valores de $c$ dejará de ser un mínimo; luego mueve el deslizador y observa las curvas de nivel: cerradas alrededor del punto indican un extremo; si se abren en hipérbolas, hay una silla. Calcula $D = 4 - c^{2}$ a mano y comprueba en qué valores cambia de signo. Fíjate en $c = \pm 2$: ahí $D = 0$ y las curvas de nivel son rectas paralelas; el criterio no decide, aunque $f = (x \pm y)^{2}$ todavía tiene un mínimo (no estricto) en el origen.`,
      explore: {
        params: [{ name: 'c', min: -4, max: 4, step: 0.5, value: 0 }],
        graph: graph({
          x: [-3, 3],
          y: [-3, 3],
          equalAspect: true,
          implicit: [
            { expr: 'x^2 + y^2 + c*x*y - 1', color: 'azul' },
            { expr: 'x^2 + y^2 + c*x*y - 3', color: 'verde' },
          ],
          points: [{ x: 0, y: 0, color: 'gris' }],
          alt: 'Curvas de nivel uno y tres de la función, que pasan de elipses a hipérbolas según el valor de c.',
        }),
        readouts: [{ label: r`$D = 4 - c^{2}$`, expr: '4 - c^2', decimals: 2 }],
        prompt: r`Niveles \azul{1} y \verde{3}. ¿Para qué valores de $c$ dejan de ser curvas cerradas?`,
      },
    },

    formulas: [r`f_x = 0, \; f_y = 0`, r`D = f_{xx} f_{yy} - (f_{xy})^{2}`],

    mistakes: [
      {
        wrong: r`$D < 0$, entonces es un máximo`,
        right: r`$D < 0$ es un punto silla`,
        why: r`El signo de $D$ no es el de la curvatura: el máximo y el mínimo necesitan $D > 0$, y es $f_{xx}$ quien los distingue.`,
      },
      {
        wrong: r`Resolver solo $f_x = 0$`,
        right: r`Resolver $f_x = 0$ **y** $f_y = 0$ a la vez`,
        why: r`Un punto crítico necesita que se anulen las dos parciales; una sola ecuación describe toda una curva.`,
      },
    ],

    realWorld: r`Al diseñar un envase o ajustar un modelo a datos se buscan los puntos donde un costo o un error es mínimo en varias variables.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(level === 1 ? (['cuadratica', 'cubica-separable', 'criterio'] as Variant[]) : [...VARIANTS]);
    switch (v) {
      case 'cuadratica':
        return cuadratica(rng, level);
      case 'cubica-separable':
        return cubicaSeparable(rng, level);
      case 'cubica-mixta':
        return cubicaMixta(rng, level);
      default:
        return criterio(rng, level);
    }
  },
});
