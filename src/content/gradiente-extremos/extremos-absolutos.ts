/** Extremos absolutos en regiones cerradas. */
import { defineTopic, r, ans, step, fmt, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { exP, ptex, term, texP, type MPoly } from './_gradiente-extremos';

const VARIANTS = ['rectangulo', 'triangulo', 'disco'] as const;
type Variant = (typeof VARIANTS)[number];

interface Cand {
  x: number;
  y: number;
  /** Punto en LaTeX. */
  tex: string;
  value: Frac;
}

const F0 = Frac.of(0);
const F = (n: number): Frac => Frac.of(n);
const cand = (x: Frac, y: Frac, value: Frac): Cand => ({ x: x.toNumber(), y: y.toNumber(), tex: ptex([x, y]), value });

interface Quad {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
}

const at = (q: Quad, x: Frac, y: Frac): Frac =>
  x.mul(x).mul(q.A).add(x.mul(y).mul(q.B)).add(y.mul(y).mul(q.C)).add(x.mul(q.D)).add(y.mul(q.E));

const poly = (q: Quad): MPoly =>
  [term(q.A, 2), term(q.B, 1, 1), term(q.C, 0, 2), term(q.D, 1), term(q.E, 0, 1)].filter((t) => t.c !== 0);

function quadTex(a: number, b: number, c: number, v: string): string {
  return fmt.terms([[a, `${v}^{2}`], [b, v], [c, '']]) || '0';
}

interface Edge {
  where: string;
  v: 'x' | 'y';
  lo: number;
  hi: number;
  /** g(t) = a t² + b t + c sobre el lado. */
  g: [number, number, number];
  point: (t: Frac) => [Frac, Frac];
}

function extremes(list: Cand[]): { max: Frac; min: Frac; atMax: Cand; atMin: Cand } {
  let atMax = list[0];
  let atMin = list[0];
  for (const c of list) {
    if (c.value.cmp(atMax.value) > 0) atMax = c;
    if (c.value.cmp(atMin.value) < 0) atMin = c;
  }
  return { max: atMax.value, min: atMin.value, atMax, atMin };
}

interface Solved {
  inside: Cand | null;
  onEdges: { edge: Edge; crit: Cand | null }[];
  corners: Cand[];
}

function solvePolygon(q: Quad, p: number, h: number, triangle: boolean): Solved {
  const det = 4 * q.A * q.C - q.B * q.B;
  let inside: Cand | null = null;
  if (det !== 0) {
    const x = Frac.of(q.B * q.E - 2 * q.C * q.D, det);
    const y = Frac.of(q.B * q.D - 2 * q.A * q.E, det);
    const nx = x.toNumber();
    const ny = y.toNumber();
    const ok = nx > 0 && ny > 0 && (triangle ? nx / p + ny / h < 1 - 1e-9 : nx < p && ny < h);
    if (ok) inside = cand(x, y, at(q, x, y));
  }
  const bottom: Edge = { where: r`y = 0,\ 0 \le x \le ${p}`, v: 'x', lo: 0, hi: p, g: [q.A, q.D, 0], point: (t) => [t, F0] };
  const left: Edge = { where: r`x = 0,\ 0 \le y \le ${h}`, v: 'y', lo: 0, hi: h, g: [q.C, q.E, 0], point: (t) => [F0, t] };
  const edges: Edge[] = [bottom, left];
  if (triangle) {
    const m = h / p;
    edges.push({
      where: r`y = ${fmt.terms([[h, ''], [-m, 'x']])},\ 0 \le x \le ${p}`,
      v: 'x',
      lo: 0,
      hi: p,
      g: [q.A - q.B * m + q.C * m * m, q.B * h - 2 * q.C * m * h + q.D - q.E * m, q.C * h * h + q.E * h],
      point: (t) => [t, F(h).sub(t.mul(m))],
    });
  } else {
    edges.push(
      { where: r`x = ${p},\ 0 \le y \le ${h}`, v: 'y', lo: 0, hi: h, g: [q.C, q.B * p + q.E, q.A * p * p + q.D * p], point: (t) => [F(p), t] },
      { where: r`y = ${h},\ 0 \le x \le ${p}`, v: 'x', lo: 0, hi: p, g: [q.A, q.B * h + q.D, q.C * h * h + q.E * h], point: (t) => [t, F(h)] },
    );
  }
  const onEdges = edges.map((edge) => {
    const [a, b] = edge.g;
    if (a === 0) return { edge, crit: null };
    const t = Frac.of(-b, 2 * a);
    if (!(t.toNumber() > edge.lo && t.toNumber() < edge.hi)) return { edge, crit: null };
    const [x, y] = edge.point(t);
    return { edge, crit: cand(x, y, at(q, x, y)) };
  });
  const pts: [number, number][] = triangle ? [[0, 0], [p, 0], [0, h]] : [[0, 0], [p, 0], [p, h], [0, h]];
  const corners = pts.map(([x, y]) => cand(F(x), F(y), at(q, F(x), F(y))));
  return { inside, onEdges, corners };
}

const all = (s: Solved): Cand[] => [
  ...(s.inside ? [s.inside] : []),
  ...s.onEdges.flatMap((e) => (e.crit ? [e.crit] : [])),
  ...s.corners,
];

const multiAnswer = (max: Frac, min: Frac) =>
  ans.multi([
    ['Máximo absoluto', ans.frac(max.n, max.d)],
    ['Mínimo absoluto', ans.frac(min.n, min.d)],
  ]);

const valueOracles = (expr: string, atMax: Cand, atMin: Cand) => [
  { kind: 'value' as const, expr, at: { x: atMax.x, y: atMax.y }, part: 0 },
  { kind: 'value' as const, expr, at: { x: atMin.x, y: atMin.y }, part: 1 },
];

function traps(max: Frac, min: Frac, corners: Cand[]): NonNullable<Problem['traps']> {
  const out: NonNullable<Problem['traps']> = [
    { answer: [min.toExpr(), max.toExpr()], message: r`Intercambiaste el máximo y el mínimo.` },
  ];
  const c = extremes(corners);
  if (!c.max.equals(max) || !c.min.equals(min)) {
    out.push({ answer: [c.max.toExpr(), c.min.toExpr()], message: r`Solo comparaste las esquinas. También hay candidatos en el interior o a la mitad de algún lado.` });
  }
  return out;
}

const HINTS = [
  r`Reúne candidatos de tres lugares: puntos críticos del interior, puntos críticos de cada lado de la frontera y las esquinas.`,
  r`En cada lado sustituye su ecuación en $f$: queda una función de una sola variable.`,
];

function polygon(rng: Rng, level: Level, triangle: boolean): Problem {
  const needInner = level > 1 && rng.bool(0.8);
  let q: Quad = { A: 1, B: -2, C: 0, D: 0, E: 2 };
  let p = 3;
  let h = 2;
  let s = solvePolygon(q, p, h, false);
  for (let i = 0; i < 800; i++) {
    const pp = rng.int(2, level === 1 ? 3 : 4);
    const hh = triangle ? (level === 3 && pp === 2 ? 4 : pp) : rng.int(2, level === 1 ? 3 : 4);
    const qq: Quad = {
      A: rng.pick(level === 1 ? [1, -1] : [1, -1, 2, 0]),
      B: level === 1 ? 0 : rng.intNZ(-2, 2),
      C: rng.pick(level === 1 ? [1, -1] : [1, -1, 2, 0]),
      D: rng.intNZ(-6, 6),
      E: rng.intNZ(-6, 6),
    };
    if (qq.A === 0 && qq.C === 0 && level < 3) continue;
    // Sin una recta entera de puntos críticos (D = 0 con sistema compatible).
    if (4 * qq.A * qq.C === qq.B * qq.B && 2 * qq.A * qq.E === qq.B * qq.D) continue;
    const ss = solvePolygon(qq, pp, hh, triangle);
    const list = all(ss);
    if (list.some((c) => c.value.d > 4)) continue;
    const e = extremes(list);
    if (e.max.equals(e.min)) continue;
    if (needInner) {
      const c = extremes(ss.corners);
      if (c.max.equals(e.max) && c.min.equals(e.min)) continue;
    }
    q = qq;
    p = pp;
    h = hh;
    s = ss;
    break;
  }
  const list = all(s);
  const { max, min, atMax, atMin } = extremes(list);
  const f = poly(q);
  const verts: [number, number][] = triangle ? [[0, 0], [p, 0], [0, h]] : [[0, 0], [p, 0], [p, h], [0, h]];
  const region = triangle
    ? r`el triángulo cerrado con vértices $(0, 0)$, $(${p}, 0)$ y $(0, ${h})$`
    : r`el rectángulo $0 \le x \le ${p}$, $0 \le y \le ${h}$`;
  const gx = fmt.terms([[2 * q.A, 'x'], [q.B, 'y'], [q.D, '']]) || '0';
  const gy = fmt.terms([[q.B, 'x'], [2 * q.C, 'y'], [q.E, '']]) || '0';
  const edgeLines = s.onEdges.map(({ edge, crit }) => {
    const [a, b, c] = edge.g;
    const extra = crit ? r`\;\to\; ${edge.v} = ${Frac.of(-b, 2 * a).toLatex()},\ f = ${crit.value.toLatex()}` : '';
    return r`${edge.where}: &\quad ${quadTex(a, b, c, edge.v)} ${extra}`;
  });
  return {
    variant: triangle ? 'triangulo' : 'rectangulo',
    statement: r`Halla el máximo y el mínimo absolutos de $f(x, y) = ${texP(f)}$ en ${region}.`,
    figure: graph({
      x: [-1, 5],
      y: [-1, 5],
      equalAspect: true,
      segments: verts.map((v, i) => ({ from: v, to: verts[(i + 1) % verts.length], color: 'azul' as const })),
      points: verts.map(([x, y]) => ({ x, y, color: 'azul' as const })),
      alt: triangle
        ? `Triángulo azul con vértices en el origen, en ${p} coma cero y en cero coma ${h}.`
        : `Rectángulo azul que va de cero a ${p} en equis y de cero a ${h} en ye.`,
    }),
    answer: multiAnswer(max, min),
    oracle: valueOracles(exP(f), atMax, atMin),
    seconds: level === 1 ? 180 : 240,
    hints: HINTS,
    solution: [
      step(
        s.inside
          ? r`La región es cerrada y acotada, así que los extremos existen. Primero el interior: resuelve $f_x = ${gx} = 0$ y $f_y = ${gy} = 0$.`
          : r`La región es cerrada y acotada, así que los extremos existen. Primero el interior: $f_x = ${gx}$ y $f_y = ${gy}$ no se anulan a la vez en ningún punto de adentro.`,
        s.inside ? r`${s.inside.tex}, \qquad f = ${s.inside.value.toLatex()}` : r`\text{sin candidatos interiores}`,
      ),
      step(
        r`Recorre cada lado: sustituye su ecuación y busca dónde la derivada de esa función de una variable es cero, dentro del lado.`,
        r`\begin{aligned} ${edgeLines.join(r` \\ `)} \end{aligned}`,
      ),
      step(
        r`Evalúa $f$ en las esquinas.`,
        s.corners.map((c) => r`f${c.tex} = ${c.value.toLatex()}`).join(r`,\; `),
        { prompt: r`¿Cuánto vale $f(${p}, 0)$?`, answer: ans.frac(s.corners[1].value.n, s.corners[1].value.d) },
      ),
      step(
        r`Compara todos los candidatos: el mayor es el máximo absoluto y el menor es el mínimo absoluto.`,
        r`\max = ${max.toLatex()} \text{ en } ${atMax.tex}, \qquad \min = ${min.toLatex()} \text{ en } ${atMin.tex}`,
      ),
    ],
    traps: traps(max, min, s.corners),
  };
}

/* -------------------------------------------------------------------------- */

function disco(rng: Rng, level: Level): Problem {
  let a = 1, b = 2, d = 0, R = 2;
  for (let i = 0; i < 400; i++) {
    R = rng.int(level === 1 ? 1 : 2, level === 1 ? 4 : 5);
    a = rng.intNZ(level === 3 ? -4 : 1, 4);
    b = rng.intNZ(level === 3 ? -4 : 1, 5);
    d = level === 1 ? 0 : rng.intNZ(-8, 8);
    if (a === b) continue;
    // En el nivel 2 o 3 se pide que haya un candidato a la mitad de la frontera.
    if (level >= 2 && !(Math.abs(d) < 2 * R * Math.abs(a - b))) continue;
    if (level >= 2 && Frac.of(d * d, 4 * (a - b)).d > 4) continue;
    if (level >= 2 && Frac.of(d * d, 4 * a).d > 4) continue;
    break;
  }
  const f: MPoly = [term(a, 2), term(b, 0, 2), term(d, 1)].filter((t) => t.c !== 0);
  const value = (x: Frac, y2: Frac): Frac => x.mul(x).mul(a).add(y2.mul(b)).add(x.mul(d));
  const R2 = R * R;

  const x0 = Frac.of(-d, 2 * a);
  const inside = Math.abs(x0.toNumber()) < R ? cand(x0, F0, value(x0, F0)) : null;

  const xs = Frac.of(-d, 2 * (a - b));
  let border: { x: Frac; y2: Frac; v: Frac } | null = null;
  if (Math.abs(xs.toNumber()) < R) {
    const y2 = F(R2).sub(xs.mul(xs));
    border = { x: xs, y2, v: value(xs, y2) };
  }
  const ends = [F(-R), F(R)].map((x) => cand(x, F0, value(x, F0)));
  const list: Cand[] = [
    ...(inside ? [inside] : []),
    ...(border ? [{ x: border.x.toNumber(), y: Math.sqrt(border.y2.toNumber()), tex: r`(${border.x.toLatex()}, \pm\sqrt{${border.y2.toLatex()}})`, value: border.v }] : []),
    ...ends,
  ];
  const { max, min, atMax, atMin } = extremes(list);
  const g = quadTex(a - b, d, b * R2, 'x');
  const gx = fmt.terms([[2 * a, 'x'], [d, '']]);
  const gy = fmt.terms([[2 * b, 'y']]);
  const endsTex = ends.map((c) => r`f${c.tex} = ${c.value.toLatex()}`).join(r`,\; `);
  return {
    variant: 'disco',
    statement: r`Halla el máximo y el mínimo absolutos de $f(x, y) = ${texP(f)}$ en el disco $x^{2} + y^{2} \le ${R2}$.`,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      implicit: [{ expr: `x^2 + y^2 - ${R2}`, color: 'azul' }],
      alt: `Circunferencia azul de radio ${R} con centro en el origen.`,
    }),
    answer: multiAnswer(max, min),
    oracle: valueOracles(exP(f), atMax, atMin),
    seconds: level === 1 ? 150 : 220,
    hints: [
      r`Busca candidatos en el interior (donde $\nabla f = \mathbf 0$) y en la circunferencia.`,
      r`En la circunferencia $y^{2} = ${R2} - x^{2}$: sustituye y queda una función de $x$ en $[-${R}, ${R}]$.`,
    ],
    solution: [
      step(
        inside
          ? r`Interior: resuelve $f_x = ${gx} = 0$ y $f_y = ${gy} = 0$.`
          : r`Interior: $f_x = ${gx}$ y $f_y = ${gy}$ no se anulan a la vez dentro del disco.`,
        inside ? r`${inside.tex}, \qquad f = ${inside.value.toLatex()}` : r`\text{sin candidatos interiores}`,
      ),
      step(
        r`Frontera: en la circunferencia sustituye $y^{2} = ${R2} - x^{2}$.`,
        r`g(x) = ${g}, \qquad -${R} \le x \le ${R}`,
        { prompt: r`¿Cuánto vale $g(${R})$?`, answer: ans.frac(ends[1].value.n, ends[1].value.d) },
      ),
      step(
        border
          ? r`Deriva $g$, iguala a cero y evalúa también los extremos del intervalo.`
          : r`La derivada de $g$ no se anula dentro del intervalo, así que en la frontera solo cuentan sus extremos.`,
        `${border ? r`x = ${border.x.toLatex()}: \; g = ${border.v.toLatex()}; \quad ` : ''}${endsTex}`,
      ),
      step(
        r`Compara todos los candidatos.`,
        r`\max = ${max.toLatex()}, \qquad \min = ${min.toLatex()}`,
      ),
    ],
    traps: [{ answer: [min.toExpr(), max.toExpr()], message: r`Intercambiaste el máximo y el mínimo.` }],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'gradiente-extremos/extremos-absolutos',

  lesson: {
    intro: r`Cuando una función continua vive en una región **cerrada y acotada** (incluye su borde y no se va al infinito), es seguro que alcanza un valor más grande y uno más pequeño. Para hallarlos se hace una lista corta de candidatos, en el interior y en la frontera, y se comparan los valores de la función en ellos.`,

    visual: {
      text: r`La región es el rectángulo de bordes \azul{azules} $0 \le x \le 3$, $0 \le y \le 2$, con $f(x, y) = x^{2} - 2xy + 2y$. Los candidatos son de tres clases:

- el punto crítico interior \rojo{rojo}, $(1, 1)$, con $f = \rojo{1}$;
- el punto \verde{verde} sobre el lado de arriba, $(2, 2)$, con $f = \verde{0}$;
- las esquinas \naranja{naranjas}.

El máximo es $9$, en la esquina $(3, 0)$. El mínimo es $0$, y se alcanza en dos puntos: $(0, 0)$ y $(2, 2)$.`,
      figures: [
        {
          figure: graph({
            x: [-0.8, 4],
            y: [-0.8, 3],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 0], color: 'azul' },
              { from: [3, 0], to: [3, 2], color: 'azul' },
              { from: [3, 2], to: [0, 2], color: 'azul' },
              { from: [0, 2], to: [0, 0], color: 'azul' },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`1` },
              { x: 2, y: 2, color: 'verde', label: r`0` },
              { x: 0, y: 0, color: 'naranja', label: r`0` },
              { x: 3, y: 0, color: 'naranja', label: r`9` },
              { x: 3, y: 2, color: 'naranja', label: r`1` },
              { x: 0, y: 2, color: 'naranja', label: r`4` },
            ],
            alt: 'Rectángulo azul con un punto rojo interior, un punto verde en el lado superior y cuatro esquinas naranjas, cada uno rotulado con el valor de la función.',
          }),
          caption: r`Cada punto lleva el valor de $f$: el mayor es $9$ y el menor es $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que te piden encontrar el punto más alto y el más bajo de un terreno cercado. Pueden estar en medio del terreno, en la cima de un cerro o en el fondo de un hoyo, o pueden estar pegados a la cerca. ' +
        'Por eso se busca en los dos lugares. Primero adentro: igualas a cero las derivadas parciales y te quedas solo con los puntos que caen dentro. ' +
        'Después la cerca: recorres cada tramo como si fuera un problema de una sola variable, buscando dónde la derivada es cero, y no olvidas las esquinas. ' +
        'Al final haces una lista con el valor de la función en todos esos candidatos. El más grande es el máximo absoluto y el más pequeño es el mínimo absoluto. ' +
        'No necesitas el criterio de las segundas derivadas: basta con comparar números.',
      mnemonic: 'Adentro, orillas y esquinas; después, comparar.',
      selfTalk: '¿Por qué aquí no hace falta clasificar cada punto crítico como máximo, mínimo o silla?',
    },

    reading: {
      text: r`**Teorema del valor extremo.** Si $f$ es continua en una región $R$ cerrada y acotada del plano, entonces $f$ alcanza un máximo absoluto y un mínimo absoluto en $R$.

**Procedimiento.**

1. Halla los puntos críticos de $f$ en el **interior** de $R$ y evalúa $f$ en ellos.
2. Halla los valores extremos de $f$ sobre la **frontera**: en cada tramo sustituye su ecuación para obtener una función de una variable, busca sus puntos críticos dentro del tramo y evalúa los extremos del tramo.
3. El mayor de todos los valores es el máximo absoluto; el menor, el mínimo absoluto.

**Notas.**

- En un rectángulo o un triángulo, las esquinas siempre son candidatas.
- En un disco $x^{2} + y^{2} \le a^{2}$ se puede sustituir $y^{2} = a^{2} - x^{2}$ con $-a \le x \le a$, o usar $x = a\cos t$, $y = a \sen t$.
- Los puntos críticos fuera de la región se descartan.`,
      terms: [
        { term: 'Región cerrada', def: r`Región que incluye todos los puntos de su frontera.` },
        { term: 'Región acotada', def: r`Región que cabe dentro de algún círculo.` },
      ],
    },

    kinesthetic: {
      activity: r`Sea $f(x, y) = x^{2} + 2y^{2}$ en el disco $x^{2} + y^{2} \le 4$. **Predice** en qué puntos del borde será más grande. Luego mueve $t$ para recorrer la circunferencia con el punto rojo y anota el valor mayor y el menor del borde. Por último compara con el punto crítico del interior: ¿dónde están el máximo y el mínimo absolutos de todo el disco?`,
      explore: {
        params: [{ name: 'a', label: r`t`, min: 0, max: 6.3, step: 0.05, value: 0.5 }],
        graph: graph({
          x: [-3.5, 3.5],
          y: [-3, 3],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 4', color: 'azul' }],
          points: [
            { x: '2*cos(a)', y: '2*sin(a)', color: 'rojo' },
            { x: 0, y: 0, color: 'verde' },
          ],
          alt: 'Circunferencia azul de radio dos, con un punto rojo que la recorre y un punto verde en el origen.',
        }),
        readouts: [{ label: r`$f$ en el punto rojo`, expr: '4*cos(a)^2 + 8*sin(a)^2', decimals: 2 }],
        prompt: r`Recorre el borde con el punto \rojo{rojo}; en el \verde{origen}, $f = 0$.`,
      },
    },

    formulas: [r`\text{candidatos: interior } (\nabla f = \mathbf 0) \text{ y frontera}`],

    mistakes: [
      {
        wrong: r`Comparar solo el punto crítico y las esquinas`,
        right: r`Buscar también los puntos críticos **a lo largo de cada lado**`,
        why: r`Sobre un lado la función puede tener su valor más pequeño a la mitad, no en un extremo.`,
      },
      {
        wrong: r`Incluir un punto crítico que está fuera de la región`,
        right: r`Descartarlo`,
        why: r`Los extremos absolutos se piden solo entre los puntos de la región.`,
      },
    ],

    realWorld: r`Cuando un diseño tiene límites (presupuesto, medidas máximas), la mejor opción puede estar justo en el borde de lo permitido.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    if (v === 'disco') return disco(rng, level);
    return polygon(rng, level, v === 'triangulo');
  },
});
