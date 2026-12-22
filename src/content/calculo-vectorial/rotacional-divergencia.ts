/**
 * Rotacional y divergencia de un campo vectorial.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, diff, toExpr } from '@/content/kit';
import type { Level, Oracle, Problem, Rng } from '@/core/types';
import { exP, m, pd, rc, subst, texP, vtex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['divergencia', 'rotacional', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

/** Sumando: coeficiente y parte literal (en LaTeX y en sintaxis del motor; '' = constante). */
interface S {
  c: number;
  t: string;
  e: string;
}
type Sum = S[];

interface Comp {
  val: Sum;
  d: [Sum, Sum, Sum];
}

const combine = (...sums: Sum[]): Sum => {
  const out: Sum = [];
  for (const s of sums.flat()) {
    const same = out.find((u) => u.e === s.e);
    if (same) same.c += s.c;
    else out.push({ ...s });
  }
  return out.filter((s) => s.c !== 0);
};
const minus = (a: Sum): Sum => a.map((s) => ({ ...s, c: -s.c }));
const sTex = (s: Sum): string => (s.length ? fmt.terms(s.map((u) => [u.c, u.t])) : '0');
const sEx = (s: Sum): string => (s.length ? ex.terms(s.map((u) => [u.c, u.e])) : '0');

const fromMP = (p: MP): Sum =>
  p.map((term) => ({ c: term.c, t: texP([{ c: 1, e: term.e }]) === '1' ? '' : texP([{ c: 1, e: term.e }]), e: exP([{ c: 1, e: term.e }]) === '1' ? '' : exP([{ c: 1, e: term.e }]) }));

const polyComp = (p: MP): Comp => ({ val: fromMP(p), d: [fromMP(pd(p, 0)), fromMP(pd(p, 1)), fromMP(pd(p, 2))] });

/* Funciones para el nivel 3, con sus parciales escritas a mano. */
const u = (c: number, t: string, e: string): S => ({ c, t, e });
const ATOMS: Comp[] = [
  { val: [u(1, r`x e^{y}`, 'x*e^y')], d: [[u(1, r`e^{y}`, 'e^y')], [u(1, r`x e^{y}`, 'x*e^y')], []] },
  { val: [u(1, r`y\sen z`, 'y*sin(z)')], d: [[], [u(1, r`\sen z`, 'sin(z)')], [u(1, r`y\cos z`, 'y*cos(z)')]] },
  { val: [u(1, r`z\cos x`, 'z*cos(x)')], d: [[u(-1, r`z\sen x`, 'z*sin(x)')], [], [u(1, r`\cos x`, 'cos(x)')]] },
  { val: [u(1, r`e^{xz}`, 'e^(x*z)')], d: [[u(1, r`z e^{xz}`, 'z*e^(x*z)')], [], [u(1, r`x e^{xz}`, 'x*e^(x*z)')]] },
  { val: [u(1, r`\sen(xy)`, 'sin(x*y)')], d: [[u(1, r`y\cos(xy)`, 'y*cos(x*y)')], [u(1, r`x\cos(xy)`, 'x*cos(x*y)')], []] },
  { val: [u(1, r`z^{2}e^{x}`, 'z^2*e^x')], d: [[u(1, r`z^{2}e^{x}`, 'z^2*e^x')], [], [u(2, r`z e^{x}`, 'z*e^x')]] },
];

const scale = (a: Comp, k: number): Comp => ({
  val: a.val.map((s) => ({ ...s, c: s.c * k })),
  d: a.d.map((s) => s.map((v) => ({ ...v, c: v.c * k }))) as Comp['d'],
});

function monoPool(rng: Rng, level: 1 | 2): MP {
  const c = () => rc(rng, level === 1 ? 6 : 4);
  const list: MP[] =
    level === 1
      ? [[m(c(), 2)], [m(c(), 0, 2)], [m(c(), 0, 0, 2)], [m(c(), 1, 1)], [m(c(), 0, 1, 1)], [m(c(), 1, 0, 1)]]
      : [
          [m(c(), 2, 1)], [m(c(), 0, 2, 1)], [m(c(), 1, 0, 2)], [m(c(), 1, 1, 1)],
          [m(c(), 2, 0, 1), m(c(), 0, 2)], [m(c(), 0, 1, 2), m(c(), 2)], [m(c(), 1, 2), m(c(), 0, 0, 3)], [m(c(), 3), m(c(), 0, 1, 1)],
        ];
  return rng.pick(list);
}

function randomField(rng: Rng, level: Level): Comp[] {
  if (level < 3) return [0, 1, 2].map(() => polyComp(monoPool(rng, level as 1 | 2)));
  const atoms = rng.pickN(ATOMS, 3);
  return atoms.map((a) => scale(a, rc(rng, 4)));
}

const divOf = (F: Comp[]): Sum => combine(F[0].d[0], F[1].d[1], F[2].d[2]);
/** Componentes del rotacional como pares (positivo, negativo). */
const curlPairs = (F: Comp[]): [Sum, Sum][] => [
  [F[2].d[1], F[1].d[2]],
  [F[0].d[2], F[2].d[0]],
  [F[1].d[0], F[0].d[1]],
];
const curlOf = (F: Comp[]): Sum[] => curlPairs(F).map(([a, b]) => combine(a, minus(b)));

const fieldTex = (F: Comp[]) => r`\mathbf{F}(x, y, z) = ${vtex(F.map((c) => sTex(c.val)))}`;
const hasVar = (s: Sum): boolean => s.some((v) => v.e !== '');
const engineDiff = (F: Comp[], i: number, v: string): string => `(${toExpr(diff(sEx(F[i].val), v))})`;
const VS = ['x', 'y', 'z'];

/* -------------------------------------------------------------------------- */

function divergencia(rng: Rng, level: Level): Problem {
  let F = randomField(rng, level);
  for (let i = 0; i < 100; i++) {
    F = randomField(rng, level);
    if (divOf(F).length >= (level === 1 ? 1 : 2)) break;
  }
  const div = divOf(F);
  const parts = [F[0].d[0], F[1].d[1], F[2].d[2]];
  return {
    variant: 'divergencia',
    statement: r`Calcula la divergencia del campo $${fieldTex(F)}$.`,
    answer: ans.expr(sEx(div), { vars: VS }),
    oracle: { kind: 'equiv', expr: [0, 1, 2].map((i) => engineDiff(F, i, VS[i])).join(' + '), vars: VS },
    solution: [
      step(r`La divergencia es un **escalar**: se deriva cada componente respecto a su propia variable y se suman.`, r`\operatorname{div}\mathbf{F} = P_x + Q_y + R_z`),
      step(r`Deriva las tres componentes.`, r`P_x = ${sTex(parts[0])}, \qquad Q_y = ${sTex(parts[1])}, \qquad R_z = ${sTex(parts[2])}`, {
        prompt: r`¿Cuál es $P_x$?`,
        answer: ans.expr(sEx(parts[0]), { vars: VS }),
      }),
      step(r`Suma los tres resultados.`, r`\operatorname{div}\mathbf{F} = ${sTex(div)}`),
    ],
    hints: ['Cada componente se deriva solo respecto a la variable que le corresponde: la primera respecto a equis, la segunda respecto a ye y la tercera respecto a zeta.'],
    seconds: 90,
  };
}

/* -------------------------------------------------------------------------- */

function rotacional(rng: Rng, level: Level): Problem {
  let F = randomField(rng, level);
  for (let i = 0; i < 100; i++) {
    F = randomField(rng, level);
    if (curlOf(F).filter((c) => c.length > 0).length >= 2) break;
  }
  const curl = curlOf(F);
  const pairs = curlPairs(F);
  const [P, Q, R] = F;
  const negated = curl.map((c) => sEx(minus(c)));
  const wrongJ = curl.map((c, i) => sEx(i === 1 ? minus(c) : c));
  const same = (a: string[]) => a.every((v, i) => v === sEx(curl[i]));
  // Cada componente del rotacional, derivada por el motor, sirve de comprobación independiente.
  const terms: [number, string, number, string][] = [
    [2, 'y', 1, 'z'],
    [0, 'z', 2, 'x'],
    [1, 'x', 0, 'y'],
  ];
  const oracle: Oracle[] = terms.flatMap(([i, v, j, w], k) =>
    hasVar(curl[k]) ? [{ kind: 'equiv' as const, expr: `${engineDiff(F, i, v)} - ${engineDiff(F, j, w)}`, vars: VS, component: k }] : [],
  );
  const compStep = (k: number, name: string, lhs: string, text: string, withAsk: boolean) =>
    step(
      text,
      r`${name} = ${lhs} = \left(${sTex(pairs[k][0])}\right) - \left(${sTex(pairs[k][1])}\right) = ${sTex(curl[k])}`,
      withAsk ? { prompt: r`¿Cuánto vale la primera componente, $${lhs}$?`, answer: ans.expr(sEx(curl[k]), { vars: VS }) } : undefined,
    );
  return {
    variant: 'rotacional',
    statement: r`Calcula el rotacional del campo $${fieldTex(F)}$.`,
    answer: ans.vector(curl.map(sEx), { vars: VS }),
    oracle: oracle.length ? oracle : undefined,
    solution: [
      step(r`El rotacional es un **vector**: $\nabla \times \mathbf{F}$. Aquí $P = ${sTex(P.val)}$, $Q = ${sTex(Q.val)}$ y $R = ${sTex(R.val)}$.`, r`\nabla \times \mathbf{F} = \left\langle R_y - Q_z,\; P_z - R_x,\; Q_x - P_y \right\rangle`),
      compStep(0, r`\text{Componente 1}`, 'R_y - Q_z', r`Primera componente: derivadas cruzadas de $R$ y $Q$.`, true),
      compStep(1, r`\text{Componente 2}`, 'P_z - R_x', r`Segunda componente: cuida el orden, primero $P_z$.`, false),
      compStep(2, r`\text{Componente 3}`, 'Q_x - P_y', r`Tercera componente.`, false),
      step(r`Reúne las tres componentes.`, r`\nabla \times \mathbf{F} = ${vtex(curl.map(sTex))}`),
    ],
    hints: [r`Escribe el determinante con $\mathbf{i}, \mathbf{j}, \mathbf{k}$ en la primera fila, las derivadas en la segunda y $P, Q, R$ en la tercera.`],
    seconds: 180,
    traps: [
      ...(same(wrongJ) ? [] : [{ answer: wrongJ, message: r`La segunda componente es $P_z - R_x$; revisa su signo.` }]),
      ...(same(negated) || negated.join() === wrongJ.join() ? [] : [{ answer: negated, message: r`Todas las componentes salieron con el signo contrario: el orden es $R_y - Q_z$, $P_z - R_x$, $Q_x - P_y$.` }]),
    ],
  };
}

/* -------------------------------------------------------------------------- */

function puntoField(rng: Rng, level: Level): MP[] {
  return [0, 1, 2].map(() => monoPool(rng, level === 1 ? 1 : 2));
}

function enUnPunto(rng: Rng, level: Level): Problem {
  const askCurl = level === 3 ? true : level === 2 ? rng.bool(0.5) : false;
  let F: MP[] = [];
  let p = [1, 1, 1];
  let value: number[] = [];
  for (let i = 0; i < 200; i++) {
    F = puntoField(rng, level);
    p = [rng.intNZ(-2, 2), rng.intNZ(-2, 2), rng.intNZ(-2, 2)];
    const comps = F.map(polyComp);
    const sums = askCurl ? curlOf(comps) : [divOf(comps)];
    value = sums.map((s) =>
      s.reduce((acc, v) => {
        const f = v.e === '' ? 1 : evalMono(v.e, p);
        return acc + v.c * f;
      }, 0),
    );
    if (askCurl ? value.filter((n) => n !== 0).length >= 2 : value[0] !== 0) break;
  }
  const comps = F.map(polyComp);
  const pt = `(${p[0]}, ${p[1]}, ${p[2]})`;
  const shift = (i: number, v: number): string => {
    const by = { x: `${p[0]}`, y: `${p[1]}`, z: `${p[2]}` };
    const key = VS[v] as 'x' | 'y' | 'z';
    by[key] = `${p[v]} + t`;
    return `(${subst(exP(F[i]), by)})`;
  };
  const statement = r`Sea $${fieldTex(comps)}$. Calcula ${askCurl ? 'el rotacional' : 'la divergencia'} de $\mathbf{F}$ en el punto $${pt}$.`;
  if (!askCurl) {
    const div = divOf(comps);
    return {
      variant: 'en-un-punto',
      statement,
      answer: ans.num(value[0]),
      // Derivada en t = 0 de la suma de cada componente desplazada en su propia variable.
      oracle: { kind: 'derivative', f: [0, 1, 2].map((i) => shift(i, i)).join(' + '), var: 't', at: 0 },
      solution: [
        step(r`Primero calcula la divergencia en general, $P_x + Q_y + R_z$, y solo al final sustituye el punto.`, r`\operatorname{div}\mathbf{F} = ${sTex(div)}`, {
          prompt: r`Calcula $\operatorname{div}\mathbf{F}$ como función de $x, y, z$.`,
          answer: ans.expr(sEx(div), { vars: VS }),
        }),
        step(r`Sustituye $x = ${p[0]}$, $y = ${p[1]}$, $z = ${p[2]}$.`, r`\operatorname{div}\mathbf{F}${pt} = ${value[0]}`),
      ],
      hints: ['Deriva primero y sustituye después.'],
      seconds: 100,
    };
  }
  const curl = curlOf(comps);
  const terms: [number, number, number, number][] = [
    [2, 1, 1, 2],
    [0, 2, 2, 0],
    [1, 0, 0, 1],
  ];
  return {
    variant: 'en-un-punto',
    statement,
    answer: ans.vector(value),
    oracle: terms.map(([i, v, j, w], k) => ({ kind: 'derivative' as const, f: `${shift(i, v)} - ${shift(j, w)}`, var: 't', at: 0, component: k })),
    solution: [
      step(r`Primero calcula el rotacional en general, con la fórmula de derivadas cruzadas.`, r`\nabla \times \mathbf{F} = \left\langle R_y - Q_z,\; P_z - R_x,\; Q_x - P_y \right\rangle`),
      step(r`Deriva y resta.`, r`\nabla \times \mathbf{F} = ${vtex(curl.map(sTex))}`, { prompt: r`¿Cuál es la tercera componente, $Q_x - P_y$?`, answer: ans.expr(sEx(curl[2]), { vars: VS }) }),
      step(r`Sustituye $x = ${p[0]}$, $y = ${p[1]}$, $z = ${p[2]}$.`, r`(\nabla \times \mathbf{F})${pt} = ${vtex(value.map(String))}`),
    ],
    hints: [r`La segunda componente es $P_z - R_x$.`, 'Deriva primero y sustituye después.'],
    seconds: 180,
  };
}

/** Valor de un monomio como `x^2*y` en el punto p. */
function evalMono(e: string, p: number[]): number {
  return e.split('*').reduce((acc, f) => {
    const [name, k] = f.split('^');
    return acc * p[VS.indexOf(name)] ** Number(k ?? 1);
  }, 1);
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/rotacional-divergencia',
  lesson: {
    intro: r`La **divergencia** y el **rotacional** describen cómo se comporta un campo cerca de cada punto. La divergencia es un número: mide si el campo «sale» (como de una fuente) o «entra» (como en un sumidero). El rotacional es un vector: mide cuánto y alrededor de qué eje giraría una rueda diminuta puesta ahí. Ambos salen de derivadas parciales.`,
    visual: {
      text: r`En la figura **azul** las flechas se abren desde cada punto: salen más de lo que entran, así que la divergencia $\azul{P_x + Q_y}$ es positiva. En la figura **roja** dan vueltas: nada se acumula, pero una ruedita giraría. Ese giro lo mide la componente $\rojo{Q_x - P_y}$ del rotacional.`,
      figures: [
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'x', q: 'y', color: 'azul' }, alt: 'Flechas azules que se alejan del origen y crecen.' }),
          caption: r`$\langle x, y, 0 \rangle$: $\azul{\operatorname{div}\mathbf{F} = 2}$ y rotacional cero.`,
        },
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: '-y', q: 'x', color: 'rojo' }, alt: 'Flechas rojas que giran en sentido antihorario.' }),
          caption: r`$\langle -y, x, 0 \rangle$: divergencia cero y $\rojo{\nabla\times\mathbf{F} = \langle 0, 0, 2 \rangle}$.`,
        },
        {
          figure: table({ headers: ['Operador', 'Resultado', 'Fórmula'], rows: [[r`$\operatorname{div}\mathbf{F}$`, 'número', r`$P_x + Q_y + R_z$`], [r`$\nabla\times\mathbf{F}$`, 'vector', r`$\langle R_y - Q_z, P_z - R_x, Q_x - P_y \rangle$`]], alt: 'Tabla con la divergencia, que es un número, y el rotacional, que es un vector.' }),
          caption: 'Uno da un número y el otro un vector.',
        },
      ],
    },
    auditory: {
      script: 'Imagina que pones una esponja diminuta en una corriente de agua. Si de ese punto sale más agua de la que llega, hay una fuente, y decimos que la divergencia es positiva. Si llega más de la que sale, es un sumidero y la divergencia es negativa. Ahora pon una ruedita con aspas. Si gira, hay rotacional, y su eje apunta según la regla de la mano derecha. Para calcular la divergencia, deriva cada componente respecto a su propia variable y suma: sale un número. El rotacional usa derivadas cruzadas: cada componente del resultado combina las otras dos componentes, derivadas respecto a las otras dos variables, con una resta. Recuerda: divergencia da un número, rotacional da un vector.',
      mnemonic: 'Divergencia: derechas y suma. Rotacional: cruzadas y resta.',
      selfTalk: '¿Cómo distinguirías a simple vista un campo con divergencia de uno con rotacional?',
    },
    reading: {
      text: r`**Definiciones.** Sea $\mathbf{F} = \langle P, Q, R \rangle$ con derivadas parciales continuas.

La **divergencia** es la función escalar
$$\operatorname{div}\mathbf{F} = \nabla \cdot \mathbf{F} = P_x + Q_y + R_z.$$

El **rotacional** es el campo vectorial
$$\nabla \times \mathbf{F} = \left\langle R_y - Q_z,\; P_z - R_x,\; Q_x - P_y \right\rangle.$$

**Procedimiento para el rotacional.**
1. Identifica $P$, $Q$ y $R$.
2. Calcula las seis derivadas cruzadas.
3. Arma cada componente como diferencia, respetando el orden.

**Notas.** Se puede recordar como el determinante con $\mathbf{i}, \mathbf{j}, \mathbf{k}$, los operadores $\partial_x, \partial_y, \partial_z$ y $P, Q, R$; al desarrollarlo, el término en $\mathbf{j}$ lleva signo menos. Si las segundas derivadas son continuas, $\nabla \times (\nabla f) = \mathbf{0}$ y $\operatorname{div}(\nabla \times \mathbf{F}) = 0$. Para un campo plano, solo sobrevive la tercera componente, $Q_x - P_y$.`,
      terms: [
        { term: 'Fuente', def: 'Punto con divergencia positiva.' },
        { term: 'Campo irrotacional', def: 'Campo cuyo rotacional es cero.' },
      ],
    },
    kinesthetic: {
      activity: r`Antes de calcular, predice la divergencia y el giro de $\langle x, -y \rangle$, $\langle y, x \rangle$ y $\langle x - y, x + y \rangle$ dibujando ocho flechas de cada uno. Después calcula con las fórmulas y comprueba tus predicciones. Luego mueve los deslizadores para combinar fuente y remolino.`,
      explore: {
        params: [
          { name: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'b', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: 'a*x - b*y', q: 'b*x + a*y', color: 'morado' }, alt: 'Campo de flechas que combina expansión y giro según los deslizadores.' }),
        readouts: [
          { label: 'Divergencia', expr: '2a', decimals: 1 },
          { label: 'Tercera componente del rotacional', expr: '2b', decimals: 1 },
        ],
        prompt: r`Con $\langle ax - by,\; bx + ay \rangle$, ¿cómo consigues un campo que gire sin expandirse? ¿Y uno que se contraiga sin girar?`,
      },
    },
    formulas: [r`\operatorname{div}\mathbf{F} = P_x + Q_y + R_z`, r`\nabla \times \mathbf{F} = \left\langle R_y - Q_z,\; P_z - R_x,\; Q_x - P_y \right\rangle`],
    mistakes: [
      { wrong: r`$\operatorname{div}\mathbf{F} = \langle P_x, Q_y, R_z \rangle$`, right: r`$\operatorname{div}\mathbf{F} = P_x + Q_y + R_z$`, why: 'La divergencia es un número, no un vector.' },
      { wrong: r`Poner $R_x - P_z$ en la segunda componente.`, right: r`$P_z - R_x$`, why: 'En el determinante, el término de en medio lleva signo menos.' },
    ],
    realWorld: 'En el estudio de fluidos y del electromagnetismo, la divergencia detecta fuentes y cargas, y el rotacional, remolinos y corrientes.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'divergencia') return divergencia(rng, level);
    if (v === 'rotacional') return rotacional(rng, level);
    return enUnPunto(rng, level);
  },
});
