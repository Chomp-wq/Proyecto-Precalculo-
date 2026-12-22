/** Derivadas direccionales y gradiente. */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { evalP, exP, partial, ptex, surd, term, texP, vtex, type MPoly } from './_gradiente-extremos';

const VARIANTS = ['gradiente-punto', 'direccional-vector', 'hacia-un-punto', 'con-angulo'] as const;
type Variant = (typeof VARIANTS)[number];

interface Setup {
  f: MPoly;
  p: number[];
  g: number[];
}

/** Función polinomial y punto con gradiente sin componentes nulas. */
function setup(rng: Rng, level: Level, three: boolean): Setup {
  const c = (): number => rng.intNZ(-4, 4);
  for (let n = 0; n < 200; n++) {
    let f: MPoly;
    if (three) {
      f = rng.pick([
        [term(c(), 2, 1), term(c(), 0, 1, 2)],
        [term(c(), 1, 1), term(c(), 0, 0, 2), term(c(), 1, 0, 1)],
        [term(c(), 1, 1, 1), term(c(), 2), term(c(), 0, 0, 1)],
      ]);
    } else if (level === 1) {
      f = rng.pick([
        [term(c(), 2), term(c(), 0, 2)],
        [term(c(), 2), term(c(), 1, 1)],
        [term(c(), 1, 1), term(c(), 0, 2)],
      ]);
    } else {
      f = rng.pick([
        [term(c(), 2, 1), term(c(), 0, 2)],
        [term(c(), 3), term(c(), 1, 2), term(c(), 0, 1)],
        [term(c(), 2), term(c(), 1, 1), term(c(), 0, 3)],
        [term(c(), 1, 3), term(c(), 1)],
      ]);
    }
    const p = [rng.intNZ(-3, 3), rng.intNZ(-3, 3)];
    if (three) p.push(rng.intNZ(-2, 2));
    const vars = three ? (['x', 'y', 'z'] as const) : (['x', 'y'] as const);
    const g = vars.map((v) => evalP(partial(f, v), p[0], p[1], p[2]));
    if (g.every((n) => n !== 0 && Math.abs(n) <= 60)) return { f, p, g };
  }
  const f = [term(1, 2), term(1, 0, 2), ...(three ? [term(1, 0, 0, 2)] : [])];
  const p = three ? [1, 2, 1] : [1, 2];
  return { f, p, g: p.map((n) => 2 * n) };
}

const fname = (three: boolean): string => (three ? 'f(x, y, z)' : 'f(x, y)');

function gradientSteps(s: Setup, three: boolean) {
  const vars = three ? (['x', 'y', 'z'] as const) : (['x', 'y'] as const);
  const parts = vars.map((v) => partial(s.f, v));
  return [
    step(
      r`Calcula las derivadas parciales: al derivar respecto a una variable, las demás se tratan como constantes.`,
      vars.map((v, i) => `f_${v} = ${texP(parts[i])}`).join(r`, \qquad `),
    ),
    step(
      r`Evalúa cada parcial en el punto $${ptex(s.p)}$ y forma el gradiente.`,
      r`\nabla f${ptex(s.p)} = ${vtex(s.g)}`,
      { prompt: r`¿Cuál es el valor de $f_x$ en el punto?`, answer: ans.num(s.g[0]) },
    ),
  ];
}

/* -------------------------------------------------------------------------- */

function gradientePunto(rng: Rng, level: Level): Problem {
  const three = level === 3;
  const s = setup(rng, level, three);
  const point: Record<string, number> = three ? { x: s.p[0], y: s.p[1], z: s.p[2] } : { x: s.p[0], y: s.p[1] };
  const traps = s.g[0] !== s.g[1]
    ? [{ answer: [String(s.g[1]), String(s.g[0]), ...(three ? [String(s.g[2])] : [])], message: r`Cambiaste el orden: la primera componente es $f_x$ y la segunda es $f_y$.` }]
    : [];
  return {
    variant: 'gradiente-punto',
    statement: r`Sea $${fname(three)} = ${texP(s.f)}$. Calcula el gradiente $\nabla f$ en el punto $${ptex(s.p)}$.`,
    answer: ans.vector(s.g),
    oracle: (three ? ['x', 'y', 'z'] : ['x', 'y']).map((v, i) => ({ kind: 'partial' as const, f: exP(s.f), wrt: [v], at: point, component: i })),
    seconds: three ? 110 : level === 1 ? 50 : 80,
    hints: [
      r`El gradiente es el vector de las derivadas parciales: $\nabla f = \langle f_x, f_y${three ? ', f_z' : ''} \rangle$.`,
      r`Primero deriva y después sustituye el punto. Cuida los signos al elevar números negativos.`,
    ],
    solution: [
      ...gradientSteps(s, three),
      step(r`Ese vector es el gradiente pedido: tiene una componente por cada variable.`, r`\nabla f${ptex(s.p)} = ${vtex(s.g)}`),
    ],
    traps,
  };
}

/** Vectores con magnitud entera. */
const PLANE: [number, number, number][] = [
  [3, 4, 5], [4, 3, 5], [-3, 4, 5], [4, -3, 5], [-4, -3, 5], [-3, -4, 5], [3, -4, 5], [-4, 3, 5],
  [5, 12, 13], [-5, 12, 13], [12, -5, 13], [-12, -5, 13], [8, 15, 17], [15, -8, 17], [-8, -15, 17],
];
const SPACE: [number, number, number, number][] = [
  [1, 2, 2, 3], [2, -1, 2, 3], [-2, 2, 1, 3], [2, 2, -1, 3], [2, 3, 6, 7], [-6, 2, 3, 7], [3, -2, 6, 7], [4, 4, -7, 9],
];

/** Derivada de g(t) = f(P + t·u) en 0, para el oráculo. */
function along(f: MPoly, p: number[], u: string[]): string {
  const names = p.map((n, i) => `(${n} + (${u[i]})*t)`);
  return exP(f, [names[0], names[1], names[2] ?? '0']);
}

function directionalCommon(s: Setup, v: number[], norm: number, three: boolean, variant: Variant, statement: string, first: ReturnType<typeof step> | null, seconds: number): Problem {
  const dot = v.reduce((acc, n, i) => acc + n * s.g[i], 0);
  const value = Frac.of(dot, norm);
  const unit = v.map((n) => Frac.of(n, norm));
  return {
    variant,
    statement,
    answer: ans.frac(value.n, value.d),
    oracle: { kind: 'derivative', f: along(s.f, s.p, unit.map((q) => q.toExpr())), var: 't', at: 0 },
    seconds,
    hints: [
      r`La fórmula es $D_{\mathbf u}f = \nabla f \cdot \mathbf u$, donde $\mathbf u$ es un vector **unitario**.`,
      r`Calcula la magnitud del vector de dirección y divide cada componente entre ella antes de hacer el producto punto.`,
    ],
    solution: [
      ...(first ? [first] : []),
      ...gradientSteps(s, three),
      step(
        r`El vector $\mathbf v = ${vtex(v)}$ no es unitario: su magnitud es $${norm}$. Divídelo entre ella para que solo indique la dirección.`,
        r`\mathbf u = \frac{\mathbf v}{\lVert \mathbf v \rVert} = \left\langle ${unit.map((q) => q.toLatex()).join(', ')} \right\rangle`,
        { prompt: r`¿Cuánto vale $\lVert \mathbf v \rVert$?`, answer: ans.num(norm) },
      ),
      step(
        r`Haz el producto punto del gradiente con el vector unitario.`,
        r`D_{\mathbf u}f = \frac{${s.g.map((g, i) => `(${g})(${v[i]})`).join(' + ')}}{${norm}} = ${value.toLatex()}`,
      ),
    ],
    traps: dot !== 0 ? [{ answer: String(dot), message: r`Usaste $\mathbf v$ sin normalizar. Divide entre $\lVert \mathbf v \rVert = ${norm}$.` }] : [],
  };
}

function direccionalVector(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return diagonal(rng);
  const three = level === 3;
  for (let i = 0; i < 100; i++) {
    const s = setup(rng, level, three);
    const raw = three ? rng.pick(SPACE) : rng.pick(level === 1 ? PLANE.slice(0, 8) : PLANE);
    const v = raw.slice(0, -1);
    const norm = raw[raw.length - 1];
    if (v.reduce((acc, n, k) => acc + n * s.g[k], 0) === 0) continue;
    return directionalCommon(
      s, v, norm, three, 'direccional-vector',
      r`Calcula la derivada direccional de $${fname(three)} = ${texP(s.f)}$ en el punto $${ptex(s.p)}$ en la dirección del vector $\mathbf v = ${vtex(v)}$.`,
      null,
      three ? 160 : level === 1 ? 90 : 120,
    );
  }
  return diagonal(rng);
}

/** Dirección diagonal ⟨±1, ±1⟩: la respuesta lleva √2. */
function diagonal(rng: Rng): Problem {
  for (let i = 0; i < 100; i++) {
    const s = setup(rng, 2, false);
    const v = [rng.sign(), rng.sign()];
    const dot = v[0] * s.g[0] + v[1] * s.g[1];
    if (dot === 0) continue;
    const value = surd(Frac.of(dot, 2), 2);
    return {
      variant: 'direccional-vector',
      statement: r`Calcula la derivada direccional de $f(x, y) = ${texP(s.f)}$ en el punto $${ptex(s.p)}$ en la dirección del vector $\mathbf v = ${vtex(v)}$. Escribe el valor exacto.`,
      answer: ans.exact(value.expr),
      oracle: { kind: 'derivative', f: along(s.f, s.p, v.map((n) => `${n}/sqrt(2)`)), var: 't', at: 0 },
      seconds: 140,
      hints: [
        r`Necesitas un vector unitario: ¿cuánto mide $\mathbf v = ${vtex(v)}$?`,
        r`Después usa $D_{\mathbf u}f = \nabla f \cdot \mathbf u$.`,
      ],
      solution: [
        ...gradientSteps(s, false),
        step(
          r`La magnitud de $\mathbf v$ es $\sqrt{2}$, así que el vector unitario es $\mathbf v$ dividido entre $\sqrt{2}$.`,
          r`\mathbf u = \left\langle \frac{${v[0]}}{\sqrt{2}}, \frac{${v[1]}}{\sqrt{2}} \right\rangle`,
          { prompt: r`¿Cuánto vale $\nabla f \cdot \mathbf v$?`, answer: ans.num(dot) },
        ),
        step(
          r`Haz el producto punto y racionaliza.`,
          r`D_{\mathbf u}f = \frac{${dot}}{\sqrt{2}} = ${value.latex}`,
        ),
      ],
      traps: [{ answer: String(dot), message: r`Falta dividir entre $\lVert \mathbf v \rVert = \sqrt{2}$.` }],
    };
  }
  throw new Error('gradiente-direccional: sin ejercicio diagonal');
}

function haciaUnPunto(rng: Rng, level: Level): Problem {
  const three = level === 3;
  for (let i = 0; i < 100; i++) {
    const s = setup(rng, level, three);
    const raw = three ? rng.pick(SPACE.slice(0, 4)) : rng.pick(level === 1 ? PLANE.slice(0, 8) : PLANE.slice(0, 12));
    const v = raw.slice(0, -1);
    const k = level === 2 ? rng.pick([1, 2]) : 1;
    const w = v.map((n) => n * k);
    const norm = raw[raw.length - 1] * k;
    if (w.reduce((acc, n, j) => acc + n * s.g[j], 0) === 0) continue;
    const q = s.p.map((n, j) => n + w[j]);
    const first = step(
      r`La dirección va de $P$ a $Q$: resta las coordenadas de $P$ a las de $Q$.`,
      r`\mathbf v = \overrightarrow{PQ} = ${vtex(w)}`,
    );
    return directionalCommon(
      s, w, norm, three, 'hacia-un-punto',
      r`Calcula la razón de cambio de $${fname(three)} = ${texP(s.f)}$ en el punto $P${ptex(s.p)}$ en la dirección que va hacia el punto $Q${ptex(q)}$.`,
      first,
      three ? 170 : level === 1 ? 100 : 130,
    );
  }
  return direccionalVector(rng, level);
}

interface Angle {
  n: number;
  d: 3 | 4 | 6;
  sx: 1 | -1;
  sy: 1 | -1;
}
const ANGLES: Angle[] = [
  { n: 1, d: 6, sx: 1, sy: 1 }, { n: 1, d: 4, sx: 1, sy: 1 }, { n: 1, d: 3, sx: 1, sy: 1 },
  { n: 2, d: 3, sx: -1, sy: 1 }, { n: 3, d: 4, sx: -1, sy: 1 }, { n: 5, d: 6, sx: -1, sy: 1 },
  { n: 7, d: 6, sx: -1, sy: -1 }, { n: 5, d: 4, sx: -1, sy: -1 }, { n: 4, d: 3, sx: -1, sy: -1 },
  { n: 5, d: 3, sx: 1, sy: -1 }, { n: 7, d: 4, sx: 1, sy: -1 }, { n: 11, d: 6, sx: 1, sy: -1 },
];

/** Cosenos y senos exactos (LaTeX) del ángulo. */
function trig(a: Angle): { cos: string; sin: string } {
  const sg = (s: number): string => (s < 0 ? '-' : '');
  const half = r`\frac{1}{2}`;
  const r2 = r`\frac{\sqrt{2}}{2}`;
  const r3 = r`\frac{\sqrt{3}}{2}`;
  if (a.d === 4) return { cos: sg(a.sx) + r2, sin: sg(a.sy) + r2 };
  if (a.d === 6) return { cos: sg(a.sx) + r3, sin: sg(a.sy) + half };
  return { cos: sg(a.sx) + half, sin: sg(a.sy) + r3 };
}

/** (p·√3 + q)/2 simplificado. */
function halfSum(p: number, q: number, rootFirst: boolean): { expr: string; latex: string } {
  const even = gcd(gcd(Math.abs(p), Math.abs(q)), 2) === 2;
  const a = even ? p / 2 : p;
  const b = even ? q / 2 : q;
  const rootE: [number, string] = [a, 'sqrt(3)'];
  const rootL: [number, string] = [a, r`\sqrt{3}`];
  const top = ex.terms(rootFirst ? [rootE, [b, '']] : [[b, ''], rootE]);
  const topL = fmt.terms(rootFirst ? [rootL, [b, '']] : [[b, ''], rootL]);
  return even ? { expr: top, latex: topL } : { expr: `(${top})/2`, latex: r`\frac{${topL}}{2}` };
}

function conAngulo(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? ANGLES.slice(0, 3) : level === 2 ? ANGLES.slice(0, 6) : ANGLES.slice(3);
  for (let i = 0; i < 100; i++) {
    const s = setup(rng, level === 1 ? 1 : 2, false);
    const a = rng.pick(pool);
    const [gx, gy] = s.g;
    const P = a.sx * gx;
    const Q = a.sy * gy;
    let value: { expr: string; latex: string };
    if (a.d === 4) {
      if (P + Q === 0) continue;
      value = surd(Frac.of(P + Q, 2), 2);
    } else if (a.d === 6) value = halfSum(P, Q, true);
    else value = halfSum(Q, P, false);
    const { cos, sin } = trig(a);
    const theta = fmt.pi(a.n, a.d);
    const u = [`cos(${a.n}pi/${a.d})`, `sin(${a.n}pi/${a.d})`];
    return {
      variant: 'con-angulo',
      statement: r`Sea $f(x, y) = ${texP(s.f)}$. Calcula la derivada direccional en el punto $${ptex(s.p)}$ en la dirección que forma un ángulo $\theta = ${theta}$ con el eje $x$ positivo. Escribe el valor exacto.`,
      answer: ans.exact(value.expr),
      oracle: { kind: 'derivative', f: along(s.f, s.p, u), var: 't', at: 0 },
      seconds: level === 1 ? 100 : 140,
      hints: [
        r`El vector unitario que forma un ángulo $\theta$ con el eje $x$ es $\mathbf u = \langle \cos\theta, \sen\theta \rangle$.`,
        r`Calcula el gradiente en el punto y haz el producto punto con $\mathbf u$.`,
      ],
      solution: [
        ...gradientSteps(s, false),
        step(
          r`Un ángulo ya da un vector unitario: sus componentes son el coseno y el seno.`,
          r`\mathbf u = \left\langle \cos ${theta}, \sen ${theta} \right\rangle = \left\langle ${cos}, ${sin} \right\rangle`,
        ),
        step(
          r`Haz el producto punto y simplifica.`,
          r`D_{\mathbf u}f = (${gx})\left(${cos}\right) + (${gy})\left(${sin}\right) = ${value.latex}`,
        ),
      ],
    };
  }
  return direccionalVector(rng, level);
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'gradiente-extremos/gradiente-direccional',

  lesson: {
    intro: r`Las derivadas parciales dicen cómo cambia una función si te mueves paralelo a un eje. La **derivada direccional** dice cuánto cambia si avanzas en **cualquier** dirección. Para calcularla basta un solo vector, el **gradiente**, que reúne las parciales, y un producto punto con un vector unitario.`,

    visual: {
      text: r`Las curvas \verde{verdes} son curvas de nivel de $f(x, y) = x^{2} + y^{2}$. En el punto $(1, 1)$ la flecha \rojo{roja} es el gradiente $\rojo{\nabla f} = \langle 2, 2 \rangle$ (dibujado a la mitad de su tamaño) y la flecha \azul{azul} es un vector unitario $\azul{\mathbf u} = \langle 1, 0 \rangle$.

La derivada direccional mide cuánto del gradiente apunta hacia $\azul{\mathbf u}$:

$$D_{\azul{\mathbf u}}f = \rojo{\nabla f} \cdot \azul{\mathbf u} = 2 \cdot 1 + 2 \cdot 0 = 2$$

En la tabla se ve el mismo punto con varias direcciones: el valor cambia según hacia dónde camines.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-2.5, 3],
            equalAspect: true,
            contours: { expr: 'x^2 + y^2', levels: [1, 2, 4, 6], color: 'verde' },
            segments: [
              { from: [1, 1], to: [2, 2], color: 'rojo', arrow: true, label: r`\nabla f` },
              { from: [1, 1], to: [2, 1], color: 'azul', arrow: true, label: r`\mathbf u` },
            ],
            points: [{ x: 1, y: 1, color: 'gris' }],
            alt: 'Curvas de nivel circulares. En el punto uno coma uno salen una flecha roja en diagonal, el gradiente, y una flecha azul horizontal de longitud uno.',
          }),
          caption: r`El \rojo{gradiente} cruza las curvas de nivel; \azul{u} es la dirección en la que caminas.`,
        },
        {
          figure: table({
            headers: [r`Dirección $\mathbf u$`, r`$D_{\mathbf u}f(1, 1)$`],
            rows: [
              [r`$\langle 1, 0 \rangle$`, r`$2$`],
              [r`$\langle 0, 1 \rangle$`, r`$2$`],
              [r`$\langle 3/5, 4/5 \rangle$`, r`$14/5$`],
              [r`$\langle -1, 0 \rangle$`, r`$-2$`],
            ],
            alt: 'Tabla de derivadas direccionales en el punto uno coma uno para cuatro direcciones.',
          }),
          caption: r`Con la dirección contraria cambia el signo.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás en la ladera de un cerro. La altura depende de dónde estés parado. Si caminas hacia el este, subes con cierta rapidez; si caminas hacia el norte, con otra. ' +
        'La derivada direccional es justo eso: qué tan rápido cambia la función cuando avanzas en la dirección que tú elijas. ' +
        'Para calcularla haces tres cosas. Primero, el gradiente: es un vector formado por la derivada parcial respecto a equis y la derivada parcial respecto a ye. ' +
        'Segundo, conviertes tu dirección en un vector unitario, dividiéndolo entre su longitud, porque solo importa hacia dónde vas y no el tamaño de la flecha. ' +
        'Tercero, haces el producto punto del gradiente con ese vector: multiplicas componente con componente y sumas. ' +
        'El resultado es un número, no un vector. Positivo quiere decir que subes, negativo que bajas y cero que por un instante no cambias de altura.',
      mnemonic: 'Gradiente, unitario, punto: en ese orden.',
      selfTalk: '¿Por qué hay que convertir el vector de dirección en unitario antes de hacer el producto punto?',
    },

    reading: {
      text: r`**Definición.** El gradiente de $f$ es $\nabla f = \langle f_x, f_y \rangle$ (en tres variables, $\nabla f = \langle f_x, f_y, f_z \rangle$). La derivada direccional de $f$ en $(a, b)$ en la dirección del vector unitario $\mathbf u = \langle u_1, u_2 \rangle$ es

$$D_{\mathbf u}f(a, b) = \lim_{h \to 0} \frac{f(a + h u_1, b + h u_2) - f(a, b)}{h}$$

si el límite existe. Si $f$ es diferenciable, entonces $D_{\mathbf u}f = \nabla f \cdot \mathbf u$.

**Procedimiento.**

1. Calcula las parciales y evalúalas en el punto.
2. Si la dirección se da con un vector $\mathbf v \neq \mathbf 0$, usa $\mathbf u = \mathbf v / \lVert \mathbf v \rVert$. Si se da con dos puntos, $\mathbf v = \overrightarrow{PQ}$. Si se da con un ángulo, $\mathbf u = \langle \cos\theta, \sen\theta \rangle$.
3. Calcula $\nabla f \cdot \mathbf u$.

**Notas.**

- El gradiente es un vector; la derivada direccional es un número.
- Las parciales son casos particulares: $f_x = D_{\langle 1, 0 \rangle}f$ y $f_y = D_{\langle 0, 1 \rangle}f$.`,
      terms: [
        { term: 'Gradiente', def: r`Vector cuyas componentes son las derivadas parciales de la función.` },
        { term: 'Derivada direccional', def: r`Razón de cambio de una función al avanzar en la dirección de un vector unitario.` },
      ],
    },

    kinesthetic: {
      activity: r`Sea $f(x, y) = \frac{x^{2}}{4} + \frac{y^{2}}{2}$ en el punto $(2, 1)$, donde $\nabla f = \langle 1, 1 \rangle$. **Predice** con qué ángulo la derivada direccional será cero; después mueve el deslizador $\theta$ (el ángulo en radianes) y comprueba. Encuentra también el ángulo con el valor más grande y anota cómo es la flecha azul respecto a la roja en cada caso.`,
      explore: {
        params: [{ name: 'a', label: r`\theta`, min: 0, max: 6.3, step: 0.05, value: 0 }],
        graph: graph({
          x: [-4, 4],
          y: [-2.5, 3.5],
          equalAspect: true,
          contours: { expr: 'x^2/4 + y^2/2', levels: [0.5, 1.5, 3], color: 'verde' },
          segments: [
            { from: [2, 1], to: [3, 2], color: 'rojo', arrow: true },
            { from: [2, 1], to: ['2 + cos(a)', '1 + sin(a)'], color: 'azul', arrow: true },
          ],
          points: [{ x: 2, y: 1, color: 'gris' }],
          alt: 'Curvas de nivel elípticas. Desde el punto dos coma uno salen el gradiente en rojo y un vector unitario azul que gira con el ángulo.',
        }),
        readouts: [{ label: r`$D_{\mathbf u}f = \cos\theta + \sen\theta$`, expr: 'cos(a) + sin(a)', decimals: 2 }],
        prompt: r`Gira \azul{u} y compara con el \rojo{gradiente}.`,
      },
    },

    formulas: [
      r`\nabla f = \langle f_x, f_y \rangle`,
      r`D_{\mathbf u}f = \nabla f \cdot \mathbf u, \quad \lVert \mathbf u \rVert = 1`,
      r`\mathbf u = \langle \cos\theta, \sen\theta \rangle`,
    ],

    mistakes: [
      {
        wrong: r`Con $\mathbf v = \langle 3, 4 \rangle$: $D f = \nabla f \cdot \mathbf v$`,
        right: r`$D_{\mathbf u} f = \nabla f \cdot \left\langle \frac{3}{5}, \frac{4}{5} \right\rangle$`,
        why: r`Sin normalizar, el resultado queda multiplicado por la longitud de $\mathbf v$. Divide siempre entre $\lVert \mathbf v \rVert$.`,
      },
      {
        wrong: r`Hacia $Q(4, 5)$ desde $P(1, 1)$: $\mathbf v = \langle 4, 5 \rangle$`,
        right: r`$\mathbf v = \overrightarrow{PQ} = \langle 3, 4 \rangle$`,
        why: r`La dirección es la del desplazamiento de $P$ a $Q$, no la posición de $Q$.`,
      },
    ],

    realWorld: r`Sirve para saber qué tan rápido cambia la temperatura, la altura o la presión cuando un dron o un excursionista avanza con cierto rumbo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'gradiente-punto':
        return gradientePunto(rng, level);
      case 'hacia-un-punto':
        return haciaUnPunto(rng, level);
      case 'con-angulo':
        return conAngulo(rng, level);
      default:
        return direccionalVector(rng, level);
    }
  },
});
