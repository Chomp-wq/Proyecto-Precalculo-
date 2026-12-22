/**
 * Campos vectoriales: evaluarlos, relacionarlos con su gráfica y calcular campos gradiente.
 */
import { defineTopic, r, ans, step, fmt, graph, table } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { clean, evalP, exP, m, pd, rc, texP, vtex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['evaluar', 'grafica', 'gradiente', 'gradiente-punto'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const three = level === 3;
  let F: MP[] = [];
  let p = [0, 0, 0];
  let v: number[] = [];
  for (let i = 0; i < 100; i++) {
    const c = () => rc(rng, 4);
    if (level === 1) F = [clean([m(c(), 1), m(c(), 0, 1)]), clean([m(c(), 1), m(c(), 0, 1)])];
    else if (level === 2) F = [clean([m(c(), 1, 1), m(c(), 0, 0)]), clean([m(c(), 2), m(c(), 0, 1)])];
    else F = [clean([m(c(), 1, 1), m(c(), 0, 0, 1)]), clean([m(c(), 0, 2), m(c(), 1, 0, 1)]), clean([m(c(), 2), m(c(), 0, 1, 1)])];
    p = [rng.intNZ(-3, 3), rng.intNZ(-3, 3), three ? rng.intNZ(-3, 3) : 0];
    v = F.map((f) => evalP(f, p[0], p[1], p[2]));
    if (v.filter((n) => n !== 0).length >= 2) break;
  }
  const names = three ? ['P', 'Q', 'R'] : ['P', 'Q'];
  const args = three ? '(x, y, z)' : '(x, y)';
  const pt = three ? `(${p[0]}, ${p[1]}, ${p[2]})` : fmt.point(p[0], p[1]);
  return {
    variant: 'evaluar',
    statement: r`Sea $\mathbf{F}${args} = ${vtex(F.map(texP))}$. Calcula el vector del campo en el punto $${pt}$, es decir, $\mathbf{F}${pt}$.`,
    answer: ans.vector(v),
    solution: [
      step(r`Un campo vectorial asigna un vector a cada punto. Para evaluarlo, sustituye las coordenadas de $${pt}$ en cada componente.`),
      step(r`Primera componente.`, `${names[0]}${pt} = ${v[0]}`, { prompt: r`¿Cuánto vale la primera componente, $P = ${texP(F[0])}$, en $${pt}$?`, answer: ans.num(v[0]) }),
      step(
        three ? r`Segunda y tercera componentes.` : r`Segunda componente.`,
        three ? r`Q${pt} = ${v[1]}, \qquad R${pt} = ${v[2]}` : `Q${pt} = ${v[1]}`,
      ),
      step(r`Junta las componentes en un vector, que se dibuja con su cola en el punto $${pt}$.`, r`\mathbf{F}${pt} = ${vtex(v.map(String))}`),
    ],
    hints: ['Cada componente es una función del punto: sustituye todas las coordenadas en cada una.', 'Cuida los signos al sustituir números negativos: escríbelos entre paréntesis.'],
    seconds: three ? 90 : 60,
  };
}

/* -------------------------------------------------------------------------- */

interface FieldDef {
  p: string;
  q: string;
  tex: string;
  /** Qué se observa en la gráfica. */
  why: string;
}

const fd = (p: string, q: string, why: string): FieldDef => ({ p, q, tex: r`$\mathbf{F} = ${vtex([p, q])}$`, why });

const BASIC: FieldDef[] = [
  fd('x', 'y', 'las flechas salen del origen en línea recta y crecen al alejarse'),
  fd('-x', '-y', 'las flechas apuntan hacia el origen y crecen al alejarse'),
  fd('-y', 'x', 'las flechas giran alrededor del origen en sentido antihorario'),
  fd('y', '-x', 'las flechas giran alrededor del origen en sentido horario'),
];
const MIXED: FieldDef[] = [
  fd('y', 'x', 'las flechas van por hipérbolas: salen siguiendo la recta y = x y entran siguiendo y = −x'),
  fd('-y', '-x', 'las flechas entran siguiendo la recta y = x y salen siguiendo y = −x'),
  fd('x', '-y', 'las flechas se alejan a lo largo del eje x y se acercan a lo largo del eje y'),
  fd('-x', 'y', 'las flechas se acercan a lo largo del eje x y se alejan a lo largo del eje y'),
];
const SHEAR: FieldDef[] = [
  fd('1', 'x', 'todas avanzan a la derecha; suben donde x es positiva y bajan donde x es negativa'),
  fd('1', 'y', 'todas avanzan a la derecha; suben arriba del eje x y bajan abajo de él'),
  fd('x', '1', 'todas suben; van a la derecha donde x es positiva y a la izquierda donde es negativa'),
  fd('y', '1', 'todas suben; van a la derecha arriba del eje x y a la izquierda abajo de él'),
  fd('1', '-x', 'todas avanzan a la derecha; bajan donde x es positiva y suben donde es negativa'),
  fd('-y', '1', 'todas suben; van a la izquierda arriba del eje x y a la derecha abajo de él'),
];

function grafica(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? BASIC : level === 2 ? [...BASIC, ...MIXED] : [...MIXED, ...SHEAR];
  const opts = rng.pickN(pool, 4);
  const good = opts[0];
  const half = rng.pick([2, 2.5, 3]);
  const test: [number, number] = rng.pick([[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1]]);
  const value = (f: string): number => {
    const [x, y] = test;
    const table2: Record<string, number> = { x, y, '-x': -x, '-y': -y, '1': 1 };
    return table2[f];
  };
  const tv = [value(good.p), value(good.q)];
  return {
    variant: 'grafica',
    statement: r`¿Cuál de estos campos vectoriales corresponde a la gráfica?`,
    figure: graph({
      x: [-half, half],
      y: [-half, half],
      vectorField: { p: good.p, q: good.q, color: 'azul' },
      equalAspect: true,
      alt: `Campo de flechas en el plano: ${good.why}.`,
    }),
    answer: ans.choice(opts.map((o) => o.tex), 0),
    solution: [
      step(r`Observa el patrón general de las flechas: ${good.why}.`),
      step(
        r`Comprueba con un punto. En $${fmt.point(test[0], test[1])}$ el campo correcto vale $${vtex(tv.map(String))}$; busca en la gráfica una flecha con esa dirección cerca de ahí.`,
        r`\mathbf{F}${fmt.point(test[0], test[1])} = ${vtex(tv.map(String))}`,
      ),
      step(r`El único campo de la lista con ese patrón es el siguiente.`, r`\mathbf{F} = ${vtex([good.p, good.q])}`),
    ],
    hints: [r`Evalúa cada opción en puntos fáciles, como $(1, 0)$ y $(0, 1)$, y compara con la dirección de las flechas.`],
    seconds: 60,
  };
}

/* -------------------------------------------------------------------------- */

function potential(rng: Rng, level: Level): MP {
  const c = () => rc(rng, 5);
  if (level === 1) {
    return rng.pick([
      [m(c(), 2), m(c(), 0, 2)],
      [m(c(), 1, 1), m(c(), 2)],
      [m(c(), 2), m(c(), 0, 3)],
      [m(c(), 3), m(c(), 0, 1)],
    ]);
  }
  if (level === 2) {
    return rng.pick([
      [m(c(), 2, 1), m(c(), 0, 3)],
      [m(c(), 1, 2), m(c(), 2)],
      [m(c(), 3, 1), m(c(), 0, 1)],
      [m(c(), 2, 2), m(c(), 1)],
    ]);
  }
  return rng.pick([
    [m(c(), 2, 1), m(c(), 0, 1, 2)],
    [m(c(), 1, 1, 1), m(c(), 2), m(c(), 0, 0, 2)],
    [m(c(), 1, 2), m(c(), 0, 1, 3)],
    [m(c(), 3, 0, 1), m(c(), 0, 2, 1)],
  ]);
}

function gradiente(rng: Rng, level: Level): Problem {
  const f = potential(rng, level);
  const three = level === 3;
  const vs = three ? ['x', 'y', 'z'] : ['x', 'y'];
  const g = vs.map((_, i) => pd(f, i));
  const args = three ? '(x, y, z)' : '(x, y)';
  const fx = exP(f);
  return {
    variant: 'gradiente',
    statement: r`Calcula el campo gradiente $\mathbf{F} = \nabla f$ de $f${args} = ${texP(f)}$.`,
    answer: ans.vector(g.map(exP), { vars: vs }),
    // Una componente constante se lee como número y el oráculo de derivada no la admite.
    oracle: vs.flatMap((v, i) => (g[i].some((t) => t.e.some((e) => e > 0)) ? [{ kind: 'derivative' as const, f: fx, var: v, component: i }] : [])),
    solution: [
      step(r`El campo gradiente tiene como componentes las derivadas parciales de $f$.`, r`\nabla f = ${vtex(vs.map((v) => `f_{${v}}`))}`),
      step(r`Deriva respecto a $x$ tratando las demás variables como constantes.`, `f_x = ${texP(g[0])}`, { prompt: r`¿Cuál es $f_x$?`, answer: ans.expr(exP(g[0]), { vars: vs }) }),
      step(
        three ? r`Haz lo mismo respecto a $y$ y respecto a $z$.` : r`Haz lo mismo respecto a $y$.`,
        three ? r`f_y = ${texP(g[1])}, \qquad f_z = ${texP(g[2])}` : `f_y = ${texP(g[1])}`,
      ),
      step(r`Reúne las parciales en un vector: ese es el campo.`, r`\mathbf{F}${args} = ${vtex(g.map(texP))}`),
    ],
    hints: ['Cada componente del gradiente es la derivada parcial respecto a una variable.'],
    seconds: three ? 100 : 75,
  };
}

function gradientePunto(rng: Rng, level: Level): Problem {
  let f: MP = [];
  let p = [0, 0, 0];
  let v: number[] = [];
  const three = level === 3;
  for (let i = 0; i < 100; i++) {
    f = potential(rng, level);
    p = [rng.intNZ(-2, 2), rng.intNZ(-2, 2), three ? rng.intNZ(-2, 2) : 0];
    v = (three ? [0, 1, 2] : [0, 1]).map((k) => evalP(pd(f, k), p[0], p[1], p[2]));
    if (v.filter((n) => n !== 0).length >= 2) break;
  }
  const vs = three ? ['x', 'y', 'z'] : ['x', 'y'];
  const g = vs.map((_, i) => pd(f, i));
  const pt = three ? `(${p[0]}, ${p[1]}, ${p[2]})` : fmt.point(p[0], p[1]);
  const args = three ? '(x, y, z)' : '(x, y)';
  /** f como función de una sola variable, con las demás fijas en el punto. */
  const along = (k: number): string => {
    let s = exP(f);
    ['x', 'y', 'z'].forEach((n, i) => {
      if (i !== k) s = s.replace(new RegExp(n, 'g'), `(${p[i]})`);
    });
    return s;
  };
  return {
    variant: 'gradiente-punto',
    statement: r`Considera el campo gradiente $\mathbf{F} = \nabla f$, con $f${args} = ${texP(f)}$. Calcula el vector $\mathbf{F}${pt}$.`,
    answer: ans.vector(v),
    oracle: vs.map((n, i) => ({ kind: 'derivative' as const, f: along(i), var: n, at: p[i], component: i })),
    solution: [
      step(r`Primero halla el campo: sus componentes son las derivadas parciales de $f$.`, r`\nabla f = ${vtex(g.map(texP))}`, {
        prompt: r`¿Cuál es $f_x$?`,
        answer: ans.expr(exP(g[0]), { vars: vs }),
      }),
      step(r`Después sustituye el punto $${pt}$ en cada componente. Se deriva antes de sustituir, porque al sustituir primero quedaría una constante.`),
      step(r`El vector del campo en ese punto es el siguiente.`, r`\mathbf{F}${pt} = ${vtex(v.map(String))}`),
    ],
    hints: ['Primero deriva y después sustituye el punto.'],
    seconds: three ? 100 : 75,
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/campos-vectoriales',
  lesson: {
    intro: r`Un **campo vectorial** asigna un vector a cada punto del plano o del espacio: piensa en un mapa de vientos, donde en cada lugar hay una flecha con dirección e intensidad. Se escribe $\mathbf{F}(x, y) = \langle P(x, y), Q(x, y) \rangle$. Un caso muy importante es el **campo gradiente** $\nabla f$, que apunta hacia donde una función crece más rápido.`,
    visual: {
      text: r`Cada flecha nace en un punto y muestra el vector $\mathbf{F} = \langle \azul{P}, \rojo{Q} \rangle$ en él: $\azul{P}$ dice cuánto va a la derecha y $\rojo{Q}$ cuánto sube. No leas las flechas una por una: busca el **patrón** (¿salen del origen?, ¿entran?, ¿giran?). En la primera figura las flechas **azules** giran: es $\langle -y, x \rangle$. En la segunda, las **verdes** salen perpendiculares a las curvas de nivel **naranjas**: es un gradiente.`,
      figures: [
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: '-y', q: 'x', color: 'azul' }, alt: 'Flechas azules que giran en sentido antihorario alrededor del origen y crecen al alejarse.' }),
          caption: r`Campo de giro $\langle -y, x \rangle$: cada flecha es perpendicular al radio que va del origen a su punto.`,
        },
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'x', q: 'y', color: 'verde' }, contours: { expr: '(x^2 + y^2)/2', levels: [0.5, 2, 4], color: 'naranja' }, alt: 'Flechas verdes que salen del origen y cortan en ángulo recto a círculos naranjas.' }),
          caption: r`Para $f = \frac{x^2 + y^2}{2}$ se tiene $\nabla f = \langle x, y \rangle$: flechas verdes perpendiculares a las curvas de nivel naranjas.`,
        },
        {
          figure: table({ headers: ['Punto', r`$\mathbf{F} = \langle -y, x \rangle$`], rows: [['$(1, 0)$', r`$\langle 0, 1 \rangle$: sube`], ['$(0, 1)$', r`$\langle -1, 0 \rangle$: va a la izquierda`], ['$(-1, 0)$', r`$\langle 0, -1 \rangle$: baja`], ['$(0, -1)$', r`$\langle 1, 0 \rangle$: va a la derecha`]], alt: 'Tabla con cuatro puntos y el vector de giro en cada uno.' }),
          caption: 'Cuatro puntos bastan para descubrir el sentido del giro.',
        },
      ],
    },
    auditory: {
      script: 'Imagina el pronóstico del viento en un mapa. En cada ciudad hay una flecha: te dice hacia dónde sopla y con cuánta fuerza. Eso es un campo vectorial: una regla que a cada punto le entrega un vector. Para saber qué flecha toca en un lugar, sustituyes sus coordenadas en cada componente. La primera dice cuánto se mueve a los lados, la segunda cuánto sube o baja. Para reconocer su dibujo, prueba puntos fáciles y escucha el patrón: flechas que salen, que entran o que giran. Y hay un campo especial, el gradiente. Tomas una función, la derivas respecto a cada variable y juntas los resultados en un vector. Ese campo apunta siempre hacia donde la función sube más rápido, y cruza las curvas de nivel en ángulo recto. Repite conmigo: un punto, una flecha.',
      mnemonic: 'Un punto, una flecha. El gradiente apunta cuesta arriba.',
      selfTalk: '¿Cómo le explicarías a alguien qué es un campo vectorial usando el viento, y cómo se obtiene uno a partir de una función?',
    },
    reading: {
      text: r`**Definición.** Un campo vectorial en $\R^2$ es una función que asigna a cada punto $(x, y)$ de su dominio un vector $\mathbf{F}(x, y) = \langle P(x, y), Q(x, y) \rangle$. En $\R^3$ es $\mathbf{F} = \langle P, Q, R \rangle$. Las funciones $P$, $Q$, $R$ se llaman componentes.

**Gradiente.** Si $f$ es una función escalar con derivadas parciales, su campo gradiente es $\nabla f = \langle f_x, f_y \rangle$ (o $\langle f_x, f_y, f_z \rangle$). Si $\nabla f \neq \mathbf{0}$, apunta en la dirección de máximo crecimiento y es perpendicular a la curva (o superficie) de nivel que pasa por el punto.

**Procedimiento para reconocer una gráfica.**
1. Evalúa el campo en puntos sencillos, como $(1, 0)$ y $(0, 1)$.
2. Fíjate en los signos de cada componente en cada cuadrante.
3. Busca dónde una componente se anula: ahí las flechas son horizontales o verticales.

**Notas.** La longitud de la flecha representa la magnitud $\|\mathbf{F}\|$; en muchas gráficas se dibuja a escala reducida para que no se encimen.`,
      terms: [
        { term: 'Campo vectorial', def: 'Función que asigna un vector a cada punto de una región.' },
        { term: 'Campo gradiente', def: r`Campo formado por las derivadas parciales de una función: $\nabla f$.` },
      ],
    },
    kinesthetic: {
      activity: r`Toma papel cuadriculado y dibuja el campo $\langle y, x \rangle$ en los puntos $(\pm 1, 0)$, $(0, \pm 1)$ y $(\pm 1, \pm 1)$. Antes de dibujar cada flecha, di en voz alta hacia dónde crees que irá. Al terminar, une las flechas con curvas suaves: ¿qué forma aparece? Después prueba los deslizadores.`,
      explore: {
        params: [
          { name: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'b', min: -2, max: 2, step: 0.5, value: 0 },
        ],
        graph: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'a*x - b*y', q: 'b*x + a*y', color: 'morado' }, alt: 'Campo de flechas que mezcla una parte radial y una de giro según los deslizadores.' }),
        prompt: r`El campo es $\langle ax - by,\; bx + ay \rangle$. Deja $b = 0$ y cambia $a$; luego deja $a = 0$ y cambia $b$. ¿Qué controla cada uno?`,
      },
    },
    formulas: [r`\mathbf{F}(x, y) = \langle P(x, y),\; Q(x, y) \rangle`, r`\nabla f = \langle f_x,\; f_y,\; f_z \rangle`],
    mistakes: [
      { wrong: r`Sustituir el punto en $f$ y luego derivar para hallar $\nabla f$ en él.`, right: r`Primero deriva y después sustituye el punto.`, why: 'Al sustituir primero queda un número, y la derivada de un número es cero.' },
      { wrong: r`Creer que $\langle -y, x \rangle$ y $\langle y, -x \rangle$ giran igual.`, right: r`En $(1, 0)$ uno apunta hacia arriba y el otro hacia abajo: giran en sentidos opuestos.`, why: 'Comprueba siempre el sentido con un punto concreto.' },
    ],
    realWorld: 'Los mapas de viento y corrientes marinas, el campo gravitatorio y el campo eléctrico son campos vectoriales.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'evaluar') return evaluar(rng, level);
    if (v === 'grafica') return grafica(rng, level);
    if (v === 'gradiente') return gradiente(rng, level);
    return gradientePunto(rng, level);
  },
});
