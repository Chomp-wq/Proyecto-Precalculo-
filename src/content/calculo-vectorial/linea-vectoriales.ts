/**
 * Integrales de línea de campos vectoriales: el trabajo de un campo a lo largo de una curva.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { clean, compose, defInt, exP, m, rc, subst, texP, valEx, valTex, vtex, type MP } from './_calculo-vectorial-a';

const VARIANTS = ['segmento', 'curva', 'circunferencia', 'signo'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Segmentos y curvas polinómicas                                             */
/* -------------------------------------------------------------------------- */

function component(rng: Rng, level: Level, three: boolean): MP {
  const c = () => rc(rng, level === 1 ? 4 : 3);
  if (level === 1) return rng.pick([[m(c(), 1)], [m(c(), 0, 1)], clean([m(c(), 1), m(c(), 0, 1)])]);
  if (!three) return rng.pick([[m(c(), 1, 1)], clean([m(c(), 2), m(c(), 0, 1)]), clean([m(c(), 1), m(c(), 0, 2)]), [m(c(), 0, 2)]]);
  return rng.pick([[m(c(), 1, 1)], [m(c(), 0, 0, 1)], clean([m(c(), 1), m(c(), 0, 0, 1)]), [m(c(), 0, 1, 1)]]);
}

interface Path {
  comps: Poly[];
  t0: number;
  t1: number;
  describe: string;
}

/** Arma el ejercicio a partir del campo y la parametrización. */
function workProblem(variant: Variant, F: MP[], path: Path, W: Frac, seconds: number): Problem {
  const dim = F.length;
  const three = dim === 3;
  const args = three ? '(x, y, z)' : '(x, y)';
  const vel = path.comps.slice(0, dim).map((p) => p.deriv());
  const along = F.map((f) => compose(f, path.comps));
  const g = along.reduce((s, p, i) => s.add(p.mul(vel[i])), Poly.constant(0));
  const comps = path.comps.slice(0, dim).map((p) => p.toLatex('t'));
  const by = { x: path.comps[0].toExpr('t'), y: path.comps[1].toExpr('t'), z: path.comps[2]?.toExpr('t') };
  const oracleF = F.map((f, i) => `(${subst(exP(f), by)})*(${vel[i].toExpr('t')})`).join(' + ');
  const swapped = along.reduce((s, p) => s.add(p), Poly.constant(0));
  const naive = defInt(swapped, path.t0, path.t1);
  return {
    variant,
    statement: r`Calcula el trabajo $\displaystyle\int_C \mathbf{F} \cdot \dd\mathbf{r}$ del campo $\mathbf{F}${args} = ${vtex(F.map(texP))}$ ${path.describe}.`,
    answer: ans.frac(W),
    oracle: { kind: 'integral', f: oracleF, var: 't', a: path.t0, b: path.t1 },
    solution: [
      step(r`Parametriza la curva, respetando el sentido del recorrido.`, r`\mathbf{r}(t) = ${vtex(comps)}, \qquad ${path.t0} \le t \le ${path.t1}`),
      step(r`Deriva la parametrización para obtener $\mathbf{r}'(t)$.`, r`\mathbf{r}'(t) = ${vtex(vel.map((p) => p.toLatex('t')))}`),
      step(r`Evalúa el campo sobre la curva: sustituye $x$, $y${three ? ', z' : ''}$ por las componentes de $\mathbf{r}(t)$.`, r`\mathbf{F}(\mathbf{r}(t)) = ${vtex(along.map((p) => p.toLatex('t')))}`),
      step(r`El integrando es el producto punto $\mathbf{F}(\mathbf{r}(t)) \cdot \mathbf{r}'(t)$: multiplica componente con componente y suma.`, r`\mathbf{F} \cdot \mathbf{r}' = ${g.toLatex('t')}`, {
        prompt: r`¿Cuánto vale $\mathbf{F} \cdot \mathbf{r}'$ en $t = 1$?`,
        answer: ans.frac(g.eval(1)),
      }),
      step(r`Integra entre $${path.t0}$ y $${path.t1}$.`, r`W = \int_{${path.t0}}^{${path.t1}} \left(${g.toLatex('t')}\right) \dd t = ${W.toLatex()}`),
    ],
    hints: [r`Primero escribe $\mathbf{r}(t)$ y $\mathbf{r}'(t)$.`, r`Después forma el producto punto $\mathbf{F}(\mathbf{r}(t)) \cdot \mathbf{r}'(t)$ e integra.`],
    seconds,
    traps: naive.equals(W) ? undefined : [{ answer: naive.toExpr(), message: r`Sumaste las componentes de $\mathbf{F}$ sin multiplicarlas por las de $\mathbf{r}'(t)$.` }],
  };
}

function segmento(rng: Rng, level: Level): Problem {
  const three = level === 3;
  const dim = three ? 3 : 2;
  let F: MP[] = [];
  let a: number[] = [];
  let d: number[] = [];
  let comps: Poly[] = [];
  let W = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    F = Array.from({ length: dim }, () => component(rng, level, three));
    a = [rng.int(-2, 2), rng.int(-2, 2), three ? rng.int(-2, 2) : 0];
    d = [rng.intNZ(-3, 3), rng.intNZ(-3, 3), three ? rng.intNZ(-3, 3) : 0];
    comps = a.map((v, k) => Poly.of(d[k], v));
    const g = F.reduce((s, f, k) => s.add(compose(f, comps).scale(d[k])), Poly.constant(0));
    W = defInt(g, 0, 1);
    if (!W.isZero() && W.d <= 6 && Math.abs(W.n) <= 150 && g.degree >= 1) break;
  }
  const b = a.map((v, k) => v + d[k]);
  const pt = (p: number[]) => `(${p.slice(0, dim).join(', ')})`;
  return workProblem('segmento', F, { comps, t0: 0, t1: 1, describe: r`al ir en línea recta de $${pt(a)}$ a $${pt(b)}$` }, W, level === 3 ? 160 : 120);
}

function curva(rng: Rng, level: Level): Problem {
  const three = level === 3;
  const t = Poly.x();
  const shapes: { comps: Poly[]; tex: string }[] = three
    ? [{ comps: [t, t.pow(2), t.pow(3)], tex: r`\left\langle t,\; t^{2},\; t^{3} \right\rangle` }]
    : level === 1
      ? [
          { comps: [t, t.pow(2)], tex: r`\left\langle t,\; t^{2} \right\rangle` },
          { comps: [t.pow(2), t], tex: r`\left\langle t^{2},\; t \right\rangle` },
        ]
      : [
          { comps: [t, t.pow(2)], tex: r`\left\langle t,\; t^{2} \right\rangle` },
          { comps: [t.pow(2), t.pow(3)], tex: r`\left\langle t^{2},\; t^{3} \right\rangle` },
          { comps: [t, t.pow(3)], tex: r`\left\langle t,\; t^{3} \right\rangle` },
          { comps: [t.scale(2), t.pow(2)], tex: r`\left\langle 2t,\; t^{2} \right\rangle` },
        ];
  const dim = three ? 3 : 2;
  let F: MP[] = [];
  let shape = shapes[0];
  let t0 = 0;
  let t1 = 1;
  let W = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    F = Array.from({ length: dim }, () => component(rng, level, three));
    shape = rng.pick(shapes);
    [t0, t1] = level === 1 ? [0, 1] : rng.pick([[0, 1], [0, 1], [-1, 1], [0, 2], [1, 2]]);
    const g = F.reduce((s, f, k) => s.add(compose(f, shape.comps).mul(shape.comps[k].deriv())), Poly.constant(0));
    W = defInt(g, t0, t1);
    if (!W.isZero() && W.d <= 30 && Math.abs(W.n) <= 400) break;
  }
  return workProblem(
    'curva',
    F,
    { comps: shape.comps, t0, t1, describe: r`a lo largo de $\mathbf{r}(t) = ${shape.tex}$ con $${t0} \le t \le ${t1}$` },
    W,
    150,
  );
}

/* -------------------------------------------------------------------------- */
/*  Circunferencias                                                            */
/* -------------------------------------------------------------------------- */

function circunferencia(rng: Rng, level: Level): Problem {
  const R = rng.int(1, level === 1 ? 4 : 5);
  const a = rc(rng, 5);
  const b = rc(rng, 5);
  // Campo F = <c x − a y, b x + d y>; en el nivel 1 es puramente de giro.
  const c = level === 1 ? 0 : rc(rng, 4);
  const d = level === 1 ? 0 : rc(rng, 4);
  // En el nivel 1 se evita que el trabajo se anule (a = −b).
  const A = a;
  const B = level === 1 && a + b === 0 ? -b : b;
  const arcKind = level === 1 ? rng.pick(['full', 'half']) : level === 2 ? rng.pick(['quarter', 'half', 'full']) : 'quarter';
  const clockwise = level === 3 && rng.bool(0.5);
  const end = arcKind === 'full' ? '2\\pi' : arcKind === 'half' ? '\\pi' : '\\frac{\\pi}{2}';
  const endEx = arcKind === 'full' ? '2pi' : arcKind === 'half' ? 'pi' : 'pi/2';
  // ∫₀^T [(d−c) sen t cos t + a sen² t + b cos² t] dt, multiplicado por R².
  const rat = arcKind === 'quarter' ? Frac.of((d - c) * R * R, 2) : Frac.of(0);
  const piK = Frac.of((A + B) * R * R, arcKind === 'full' ? 1 : arcKind === 'half' ? 2 : 4);
  if (rat.isZero() && piK.isZero()) return circunferencia(rng, level);
  const s = clockwise ? -1 : 1;
  const Rr = rat.mul(s);
  const Rp = piK.mul(s);
  const P = clean([m(c, 1), m(-A, 0, 1)]);
  const Q = clean([m(B, 1), m(d, 0, 1)]);
  const terms = [Rr.isZero() ? '' : Rr.toLatex(), Rp.isZero() ? '' : valTex(Rp, 1, 1)];
  const tex = terms.filter((x) => x !== '').join(' + ').replace(/\+ -/g, '- ');
  const exprParts = [Rr.isZero() ? '' : Rr.toExpr(), Rp.isZero() ? '' : valEx(Rp, 1, 1)].filter((x) => x !== '');
  const where =
    arcKind === 'full'
      ? r`toda la circunferencia $x^2 + y^2 = ${R * R}$`
      : arcKind === 'half'
        ? r`la mitad superior de la circunferencia $x^2 + y^2 = ${R * R}$`
        : r`el cuarto de la circunferencia $x^2 + y^2 = ${R * R}$ que está en el primer cuadrante`;
  const startPt = clockwise ? `(0, ${R})` : `(${R}, 0)`;
  const sense = clockwise ? 'en sentido horario' : 'en sentido antihorario';
  const cos = `${R === 1 ? '' : R}${r`\cos t`}`;
  const sin = `${R === 1 ? '' : R}${r`\sen t`}`;
  const inner = fmt.terms([
    [d - c, r`\sen t \cos t`],
    [A, r`\sen^2 t`],
    [B, r`\cos^2 t`],
  ]);
  const integrandEx = `(${subst(exP(P), { x: `${R}cos(t)`, y: `${R}sin(t)` })})*(-${R}sin(t)) + (${subst(exP(Q), { x: `${R}cos(t)`, y: `${R}sin(t)` })})*(${R}cos(t))`;
  return {
    variant: 'circunferencia',
    statement: r`Calcula $\displaystyle\int_C \mathbf{F} \cdot \dd\mathbf{r}$ para $\mathbf{F}(x, y) = ${vtex([texP(P), texP(Q)])}$, donde $C$ es ${where}, recorrido ${sense}${arcKind === 'full' ? '' : r` empezando en $${startPt}$`}. Da el valor exacto.`,
    answer: exprParts.length === 1 && Rp.isZero() ? ans.frac(Rr) : ans.exact(exprParts.join(' + ').replace(/\+ -/g, '- ')),
    oracle: {
      kind: 'integral',
      f: clockwise ? `-(${integrandEx})` : integrandEx,
      var: 't',
      a: 0,
      b: endEx,
    },
    solution: [
      step(
        clockwise
          ? r`Parametriza en sentido antihorario; como el recorrido pedido es el contrario, al final cambia el signo del resultado.`
          : r`Parametriza la circunferencia en sentido antihorario con el ángulo.`,
        r`\mathbf{r}(t) = ${vtex([cos, sin])}, \qquad 0 \le t \le ${end}, \qquad \mathbf{r}'(t) = ${vtex([`-${sin}`, cos])}`,
      ),
      step(r`Evalúa el campo sobre la curva y forma el producto punto. Sale el factor $R^2 = ${R * R}$ en todos los términos.`, r`\mathbf{F} \cdot \mathbf{r}' = ${R * R}\left(${inner}\right)`, {
        prompt: r`¿Qué factor constante (el cuadrado del radio) sale de todos los términos?`,
        answer: ans.num(R * R),
      }),
      step(
        r`Usa que $\int \sen^2 t$ y $\int \cos^2 t$ valen la mitad del intervalo en estos arcos${d === c ? '' : arcKind === 'quarter' ? r`, y que $\int_0^{\pi/2} \sen t \cos t \dd t = \tfrac{1}{2}$` : r`, y que $\int \sen t \cos t \dd t = 0$ en este intervalo`}.`,
        r`\int_0^{${end}} \mathbf{F} \cdot \mathbf{r}' \dd t = ${clockwise ? [rat.isZero() ? '' : rat.toLatex(), piK.isZero() ? '' : valTex(piK, 1, 1)].filter((x) => x !== '').join(' + ').replace(/\+ -/g, '- ') : tex}`,
      ),
      step(clockwise ? r`Como $C$ va en sentido horario, cambia el signo.` : r`Ese es el trabajo pedido.`, r`\int_C \mathbf{F} \cdot \dd\mathbf{r} = ${tex}`),
    ],
    hints: [r`Usa $x = ${cos}$, $y = ${sin}$ y no olvides $\mathbf{r}'(t)$.`, clockwise ? 'Fíjate en el sentido del recorrido: afecta el signo.' : r`Recuerda que $\sen^2 t + \cos^2 t = 1$ y las identidades de ángulo doble.`],
    seconds: 180,
  };
}

/* -------------------------------------------------------------------------- */
/*  Signo del trabajo leyendo la gráfica                                       */
/* -------------------------------------------------------------------------- */

interface Field {
  p: string;
  q: string;
  tex: string;
  at: (x: number, y: number) => [number, number];
}

const FIELDS: Field[] = [
  { p: '-y', q: 'x', tex: r`\langle -y, x \rangle`, at: (x, y) => [-y, x] },
  { p: 'y', q: '-x', tex: r`\langle y, -x \rangle`, at: (x, y) => [y, -x] },
  { p: 'x', q: 'y', tex: r`\langle x, y \rangle`, at: (x, y) => [x, y] },
  { p: '-x', q: '-y', tex: r`\langle -x, -y \rangle`, at: (x, y) => [-x, -y] },
  { p: '1', q: '0', tex: r`\langle 1, 0 \rangle`, at: () => [1, 0] },
  { p: '-1', q: '0', tex: r`\langle -1, 0 \rangle`, at: () => [-1, 0] },
  { p: '0', q: '1', tex: r`\langle 0, 1 \rangle`, at: () => [0, 1] },
  { p: '0', q: '-1', tex: r`\langle 0, -1 \rangle`, at: () => [0, -1] },
];

interface Route {
  x: string;
  y: string;
  t: [number, number];
  r: (t: number) => [number, number];
  name: string;
  level: Level;
}

const arcRoute = (from: number, to: number, fromEx: string, name: string, level: Level): Route => {
  const ccw = to > from;
  const span = Math.abs(to - from);
  const x = ccw ? `2cos(${fromEx} + t)` : `2cos(${fromEx} - t)`;
  const y = ccw ? `2sin(${fromEx} + t)` : `2sin(${fromEx} - t)`;
  return { x, y, t: [0, span], r: (t) => [2 * Math.cos(from + (ccw ? t : -t)), 2 * Math.sin(from + (ccw ? t : -t))], name, level };
};

const segRoute = (a: [number, number], b: [number, number], level: Level): Route => ({
  x: `${a[0]} + (${b[0] - a[0]})t`,
  y: `${a[1]} + (${b[1] - a[1]})t`,
  t: [0, 1],
  r: (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  name: `el segmento de ${fmt.point(a[0], a[1])} a ${fmt.point(b[0], b[1])}`.replace(/-/g, '−'),
  level,
});

const H = Math.PI / 2;
const ROUTES: Route[] = [
  arcRoute(0, H, '0', 'el cuarto de circunferencia de (2, 0) a (0, 2)', 1),
  arcRoute(H, 0, 'pi/2', 'el cuarto de circunferencia de (0, 2) a (2, 0)', 1),
  arcRoute(0, Math.PI, '0', 'la semicircunferencia superior de (2, 0) a (−2, 0)', 1),
  arcRoute(Math.PI, 0, 'pi', 'la semicircunferencia superior de (−2, 0) a (2, 0)', 1),
  arcRoute(H, Math.PI, 'pi/2', 'el cuarto de circunferencia de (0, 2) a (−2, 0)', 2),
  arcRoute(-H, 0, '-pi/2', 'el cuarto de circunferencia de (0, −2) a (2, 0)', 2),
  segRoute([1, 1], [2, 2], 1),
  segRoute([2, 2], [1, 1], 1),
  segRoute([-2, 1], [2, 1], 2),
  segRoute([2, -1], [-2, -1], 2),
  segRoute([1, -2], [1, 2], 2),
  segRoute([-1, 2], [-1, -2], 2),
  segRoute([0, 2], [2, 0], 3),
  segRoute([2, 0], [0, 2], 3),
  segRoute([-2, -1], [1, 2], 3),
  segRoute([2, -2], [-2, 2], 3),
];

/** Signo constante de F·T a lo largo de la ruta; `null` si cambia (no se lee a simple vista). */
function signOf(field: Field, route: Route): -1 | 0 | 1 | null {
  let pos = false;
  let neg = false;
  const n = 40;
  const [t0, t1] = route.t;
  const h = 1e-5;
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const [x, y] = route.r(t);
    const [x2, y2] = route.r(t + h);
    const [x1, y1] = route.r(t - h);
    const [p, q] = field.at(x, y);
    const v = (p * (x2 - x1) + q * (y2 - y1)) / (2 * h);
    if (v > 1e-4) pos = true;
    if (v < -1e-4) neg = true;
  }
  if (pos && neg) return null;
  return pos ? 1 : neg ? -1 : 0;
}

const SIGN_CASES = FIELDS.flatMap((field) =>
  ROUTES.flatMap((route) => {
    const sign = signOf(field, route);
    return sign === null ? [] : [{ field, route, sign }];
  }),
);

function signo(rng: Rng, level: Level): Problem {
  const pool = SIGN_CASES.filter((c) => (level === 1 ? c.route.level === 1 : level === 2 ? c.route.level <= 2 : c.route.level >= 2));
  // Primero se elige el signo, para que las tres respuestas salgan con frecuencia parecida.
  const sign = rng.pick([1, -1, 0]);
  const of = pool.filter((c) => c.sign === sign);
  const { field, route } = rng.pick(of.length ? of : pool);
  const real = signOf(field, route) as -1 | 0 | 1;
  const [t0, t1] = route.t;
  const mid = (t0 + t1) / 2;
  const a = route.r(mid);
  const b = route.r(mid + (t1 - t0) * 0.08);
  const start = route.r(t0);
  const options = ['Positivo', 'Negativo', 'Cero'];
  const why =
    real === 1
      ? 'A lo largo del camino las flechas del campo forman un ángulo menor de 90° con la dirección de avance (salvo quizá en algún extremo): ayudan al movimiento.'
      : real === -1
        ? 'A lo largo del camino las flechas del campo forman un ángulo mayor de 90° con la dirección de avance (salvo quizá en algún extremo): se oponen al movimiento.'
        : 'En todo el camino las flechas del campo son perpendiculares a la dirección de avance.';
  return {
    variant: 'signo',
    statement: r`El campo es $\mathbf{F} = ${field.tex}$ y $C$ es ${route.name}, en el sentido que marca la flecha roja. ¿Qué signo tiene $\displaystyle\int_C \mathbf{F} \cdot \dd\mathbf{r}$?`,
    figure: graph({
      x: [-3, 3],
      y: [-3, 3],
      equalAspect: true,
      vectorField: { p: field.p, q: field.q, color: 'gris' },
      parametric: [{ x: route.x, y: route.y, t: route.t, color: 'azul' }],
      segments: [{ from: a, to: b, color: 'rojo', arrow: true }],
      points: [{ x: start[0], y: start[1], color: 'azul', label: r`\text{inicio}` }],
      alt: `Campo de flechas grises y una curva azul que es ${route.name}, con una flecha roja que indica el sentido.`,
    }),
    answer: ans.choice(options, real === 1 ? 0 : real === -1 ? 1 : 2, { fixedOrder: true }),
    solution: [
      step(r`El signo de cada aporte $\mathbf{F} \cdot \dd\mathbf{r}$ depende del ángulo entre el campo y la dirección de avance.`),
      step(r`Compara en la figura las flechas cercanas a la curva con el sentido del recorrido.`, r`\mathbf{F} \cdot \dd\mathbf{r} = \|\mathbf{F}\|\,\|\dd\mathbf{r}\| \cos\theta`),
      step(why, real === 1 ? r`\int_C \mathbf{F} \cdot \dd\mathbf{r} > 0` : real === -1 ? r`\int_C \mathbf{F} \cdot \dd\mathbf{r} < 0` : r`\int_C \mathbf{F} \cdot \dd\mathbf{r} = 0`),
    ],
    hints: ['Imagina que caminas por la curva: ¿el viento te empuja, te frena o te pega de costado?'],
    seconds: 60,
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/linea-vectoriales',
  lesson: {
    intro: r`La integral $\int_C \mathbf{F} \cdot \dd\mathbf{r}$ mide el **trabajo** que hace un campo de fuerzas sobre algo que se mueve por la curva $C$. En cada paso pequeño solo cuenta la parte de la fuerza que va en la dirección del movimiento, que es lo que calcula el producto punto. A diferencia de la integral respecto a $\dd s$, aquí **el sentido sí importa**.`,
    visual: {
      text: r`En cada punto de la curva **azul** compara la flecha del campo con la dirección de avance. Si van parecido (ángulo agudo), ese tramo suma trabajo **positivo**; si van en contra, **negativo**; si son perpendiculares, **cero**. La integral $\int_C \mathbf{F} \cdot \azul{\dd\mathbf{r}}$ junta todos esos aportes.`,
      figures: [
        {
          figure: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: '-y', q: 'x', color: 'gris' }, parametric: [{ x: '2cos(t)', y: '2sin(t)', t: [0, 1.5708], color: 'azul' }], segments: [{ from: [1.41, 1.41], to: [0.7, 2.12], color: 'rojo', arrow: true }], alt: 'Campo de giro gris y un cuarto de circunferencia azul recorrido en sentido antihorario, con una flecha roja en la dirección de avance.' }),
          caption: r`El campo gira igual que el recorrido: en cada punto $\mathbf{F}$ y la flecha **roja** de avance coinciden, así que el trabajo es positivo.`,
        },
        {
          figure: table({
            headers: [r`Ángulo entre $\mathbf{F}$ y $\azul{\dd\mathbf{r}}$`, r`$\mathbf{F} \cdot \azul{\dd\mathbf{r}}$`, 'Efecto'],
            rows: [['menor de 90°', 'positivo', 'empuja'], ['igual a 90°', 'cero', 'no trabaja'], ['mayor de 90°', 'negativo', 'frena']],
            alt: 'Tabla que relaciona el ángulo entre fuerza y movimiento con el signo del trabajo.',
          }),
          caption: 'El signo del trabajo se lee del ángulo.',
        },
      ],
    },
    auditory: {
      script: 'Imagina que paseas en bicicleta y hay viento. Cuando el viento sopla a tu espalda, te ayuda: eso es trabajo positivo. Cuando lo tienes de frente, te frena: trabajo negativo. Y si te pega justo de lado, no te ayuda ni te frena: aporta cero. La integral de línea de un campo suma esos pequeños aportes a lo largo del camino. Para calcularla, describes la ruta con un parámetro y sacas su vector velocidad. Luego miras cuánto vale el campo sobre la ruta y haces el producto punto con la velocidad. El resultado es una función de una sola variable, y la integras. Recuerda algo importante: si recorres el mismo camino en sentido contrario, el trabajo cambia de signo, porque ahora el viento que te ayudaba te estorba.',
      mnemonic: 'Campo sobre la curva, punto velocidad, e integra.',
      selfTalk: '¿Por qué el trabajo cambia de signo al invertir el recorrido, pero la masa de un alambre no cambia?',
    },
    reading: {
      text: r`**Definición.** Sea $\mathbf{F}$ un campo continuo sobre una curva suave $C$ parametrizada por $\mathbf{r}(t)$, $a \le t \le b$. La integral de línea de $\mathbf{F}$ a lo largo de $C$ es
$$\int_C \mathbf{F} \cdot \dd\mathbf{r} = \int_a^b \mathbf{F}(\mathbf{r}(t)) \cdot \mathbf{r}'(t) \dd t.$$

Con $\mathbf{F} = \langle P, Q, R \rangle$ también se escribe $\int_C P \dd x + Q \dd y + R \dd z$.

**Procedimiento.**
1. Parametriza $C$ respetando su sentido.
2. Calcula $\mathbf{r}'(t)$.
3. Sustituye en $\mathbf{F}$ para obtener $\mathbf{F}(\mathbf{r}(t))$.
4. Forma el producto punto e integra de $a$ a $b$.

**Notas.** Si $-C$ es la misma curva recorrida al revés, $\int_{-C} \mathbf{F} \cdot \dd\mathbf{r} = -\int_C \mathbf{F} \cdot \dd\mathbf{r}$. Para una curva formada por tramos, se suman las integrales. En general, el valor depende del camino, no solo de los extremos.`,
      terms: [
        { term: 'Trabajo', def: r`Integral $\int_C \mathbf{F} \cdot \dd\mathbf{r}$ de una fuerza a lo largo de un recorrido.` },
        { term: 'Orientación', def: 'Sentido en que se recorre una curva.' },
      ],
    },
    kinesthetic: {
      activity: r`Dibuja el campo $\mathbf{F} = \langle y, 0 \rangle$ en una cuadrícula. Camina con el lápiz de $(0, 0)$ a $(2, 2)$ por dos rutas: en línea recta y subiendo primero. Predice en cuál el campo trabaja más. Calcula ambas integrales y comprueba: ¿dependió del camino? Después mueve el deslizador.`,
      explore: {
        params: [{ name: 'a', min: -2, max: 2, step: 0.5, value: 1 }],
        graph: graph({ x: [-3, 3], y: [-3, 3], equalAspect: true, vectorField: { p: '-a*y', q: 'a*x', color: 'gris' }, parametric: [{ x: '2cos(t)', y: '2sin(t)', t: [0, 3.14159], color: 'azul' }], alt: 'Campo de giro cuya intensidad y sentido controla el deslizador, con una semicircunferencia azul recorrida en sentido antihorario.' }),
        readouts: [{ label: 'Trabajo', expr: '4pi*a', decimals: 2 }],
        prompt: r`La curva azul va de $(2, 0)$ a $(-2, 0)$. ¿Para qué valores de $a$ el trabajo es negativo? ¿Qué le pasa al campo entonces?`,
      },
    },
    formulas: [r`\int_C \mathbf{F} \cdot \dd\mathbf{r} = \int_a^b \mathbf{F}(\mathbf{r}(t)) \cdot \mathbf{r}'(t) \dd t`, r`\int_{-C} \mathbf{F} \cdot \dd\mathbf{r} = -\int_C \mathbf{F} \cdot \dd\mathbf{r}`],
    mistakes: [
      { wrong: r`Multiplicar por $\|\mathbf{r}'(t)\|$ como en $\int f \dd s$.`, right: r`Hacer el producto punto $\mathbf{F} \cdot \mathbf{r}'(t)$.`, why: 'El trabajo solo cuenta la parte de la fuerza en la dirección de avance; la rapidez ya está incluida en la velocidad.' },
      { wrong: 'Parametrizar la curva en el sentido contrario al pedido.', right: 'Verificar que al inicio del intervalo estás en el punto de partida.', why: 'Invertir el sentido cambia el signo del resultado.' },
    ],
    realWorld: 'Se usa para calcular la energía que entrega un campo eléctrico o gravitatorio a una partícula que sigue una trayectoria.',
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'segmento') return segmento(rng, level);
    if (v === 'curva') return curva(rng, level);
    if (v === 'circunferencia') return circunferencia(rng, level);
    return signo(rng, level);
  },
});
