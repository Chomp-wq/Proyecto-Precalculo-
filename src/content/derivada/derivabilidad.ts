/**
 * Derivabilidad y continuidad: identificar dónde una función no es derivable
 * (picos, saltos, tangentes verticales) y por qué.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { ColorName, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['tipo-de-punto', 'donde-no-derivable', 'por-partes', 'cociente-limite'] as const;
type Variant = (typeof VARIANTS)[number];

const PINF = String.raw`+\infty`;
const NINF = String.raw`-\infty`;
const COMMA = String.raw`,\ `;
const f1 = (n: number, d = 1): Frac => Frac.of(n, d);

/** `x - c` o `x + |c|` (o solo `x` si c = 0), en LaTeX. */
const xm = (c: number): string => (c === 0 ? 'x' : c > 0 ? `x - ${c}` : `x + ${-c}`);
/** `x - c` en sintaxis del motor. */
const xe = (c: number): string => `(x - (${c}))`;

const WX: [number, number] = [-4, 4];
const WY: [number, number] = [-6, 6];

/* -------------------------------------------------------------------------- */
/*  Variante 1: ¿qué pasa en el punto marcado?                                 */
/* -------------------------------------------------------------------------- */

type PointType = 'pico' | 'salto' | 'hueco' | 'vertical' | 'suave' | 'suave-partes';

const OPT = {
  si: 'Sí es derivable en ese punto',
  pico: 'No es derivable: tiene un pico (esquina)',
  disc: 'No es derivable: no es continua (salto o hueco)',
  vert: 'No es derivable: tiene tangente vertical',
};
const OPTIONS = [OPT.si, OPT.pico, OPT.disc, OPT.vert];

function line(v: number, m: number | Frac, c: number): string {
  return `${v} + (${typeof m === 'number' ? m : m.toExpr()})*${xe(c)}`;
}

function tipoDePunto(rng: Rng, level: Level): Problem {
  const types: PointType[] =
    level === 1
      ? ['pico', 'salto', 'vertical', 'suave']
      : level === 2
        ? ['pico', 'salto', 'hueco', 'vertical', 'suave', 'suave-partes']
        : ['pico', 'hueco', 'vertical', 'suave-partes', 'salto', 'suave', 'pico'];
  const t = rng.pick(types);
  const c = rng.int(-2, 2);
  const v = rng.int(-1, 2);
  const marker = { at: c, color: 'morado' as ColorName, dashed: true, label: r`x = ${c}` };

  let fig: GraphSpec;
  let correct: number;
  let continuous = true;
  let explain: SolutionStep[];

  if (t === 'pico') {
    const slopes = level === 3 ? [f1(1, 2), f1(1), f1(3, 2), f1(2), f1(-1, 2), f1(-1), f1(-2)] : [f1(-2), f1(-1), f1(1), f1(2), f1(-1, 2), f1(1, 2)];
    let m1 = slopes[0];
    let m2 = slopes[1];
    for (let i = 0; i < 100; i++) {
      m1 = rng.pick(slopes);
      m2 = rng.pick(slopes);
      const d = Math.abs(m1.sub(m2).toNumber());
      if (level === 3 ? d === 1 || d === 0.5 : d >= 1.5) break;
    }
    fig = graph({
      x: WX,
      y: WY,
      fns: [
        { expr: line(v, m1, c), color: 'azul', domain: [WX[0], c] },
        { expr: line(v, m2, c), color: 'azul', domain: [c, WX[1]] },
      ],
      points: [{ x: c, y: v, color: 'rojo' }],
      vlines: [marker],
      alt: `Dos tramos de recta azules que se unen en el punto rojo, donde la gráfica cambia de dirección de golpe formando una esquina. Hay una recta punteada vertical en equis igual a ${c}.`,
    });
    correct = 1;
    explain = [
      step(r`La gráfica no se rompe en $x = ${c}$: es **continua**. Pero a la izquierda del punto la recta tiene pendiente $${fmt.num(m1)}$ y a la derecha tiene pendiente $${fmt.num(m2)}$.`, r`f'_{-}(${c}) = ${fmt.num(m1)}, \qquad f'_{+}(${c}) = ${fmt.num(m2)}`),
      step(r`Como las pendientes laterales son distintas, no hay una sola recta tangente: la gráfica tiene un **pico** (una esquina) y $f$ no es derivable en $x = ${c}$.`),
    ];
  } else if (t === 'salto') {
    const d = rng.pick([2, 3]) * rng.sign();
    const v1 = rng.int(-2, 2);
    const v2 = v1 + d;
    const m1 = rng.pick([-1, 0, 1]);
    const m2 = rng.pick([-1, 0, 1]);
    fig = graph({
      x: WX,
      y: WY,
      fns: [
        { expr: line(v1, m1, c), color: 'azul', domain: [WX[0], c] },
        { expr: line(v2, m2, c), color: 'azul', domain: [c, WX[1]] },
      ],
      points: [
        { x: c, y: v1, color: 'azul', open: true },
        { x: c, y: v2, color: 'azul' },
      ],
      vlines: [marker],
      alt: `Dos tramos de recta azules. El de la izquierda termina en un punto hueco y el de la derecha empieza en un punto relleno ${d > 0 ? 'más arriba' : 'más abajo'}, en equis igual a ${c}: la gráfica da un salto.`,
    });
    correct = 2;
    continuous = false;
    explain = [
      step(r`Mira la gráfica en $x = ${c}$: los tramos no se unen. A la izquierda se acerca a la altura $${v1}$ (punto hueco), pero $f(${c}) = ${v2}$ (punto relleno).`, r`\lim_{x\to ${c}^{-}} f(x) = ${v1} \neq ${v2} = f(${c})`),
      step(r`Hay un **salto**: $f$ no es continua en $x = ${c}$. Una función que no es continua en un punto no puede ser derivable ahí.`),
    ];
  } else if (t === 'hueco') {
    const m = rng.pick([-1, 1, 2, f1(1, 2)] as (number | Frac)[]);
    const defined = rng.bool();
    const w = v + rng.pick([2, 3, -2, -3]);
    fig = graph({
      x: WX,
      y: WY,
      fns: [{ expr: line(v, m, c), color: 'azul' }],
      points: defined
        ? [{ x: c, y: v, color: 'azul', open: true }, { x: c, y: w, color: 'azul' }]
        : [{ x: c, y: v, color: 'azul', open: true }],
      vlines: [marker],
      alt: defined
        ? `Una recta azul con un punto hueco en equis igual a ${c}, y un punto relleno aislado en otra altura sobre la misma vertical.`
        : `Una recta azul con un punto hueco en equis igual a ${c}: ahí la gráfica tiene un hueco.`,
    });
    correct = 2;
    continuous = false;
    explain = defined
      ? [
          step(r`En $x = ${c}$ la recta «apunta» a la altura $${v}$ (punto hueco), pero el valor de la función es $f(${c}) = ${w}$ (punto relleno aislado).`, r`\lim_{x\to ${c}} f(x) = ${v} \neq ${w} = f(${c})`),
          step(r`El límite y el valor no coinciden: hay un **hueco** y $f$ no es continua en $x = ${c}$. Sin continuidad no puede haber derivada.`),
        ]
      : [
          step(r`En $x = ${c}$ hay un punto hueco: la función **no está definida** ahí.`),
          step(r`Si $f(${c})$ no existe, $f$ no es continua en $x = ${c}$ y tampoco puede ser derivable (el cociente de diferencias necesita $f(${c})$).`),
        ];
  } else if (t === 'vertical') {
    const k = rng.pick([1, 2, -1, -2]);
    fig = graph({
      x: WX,
      y: WY,
      fns: [{ expr: `${v} + ${k}*cbrt${xe(c)}`, color: 'azul' }],
      points: [{ x: c, y: v, color: 'rojo' }],
      vlines: [marker],
      alt: `Una curva azul continua que ${k > 0 ? 'sube' : 'baja'} y se vuelve casi vertical al pasar por el punto rojo en equis igual a ${c}, y después se aplana.`,
    });
    correct = 3;
    explain = [
      step(r`La gráfica no se rompe ni tiene esquina: es continua y suave. Pero al pasar por $x = ${c}$ se pone cada vez más empinada, hasta que la recta tangente es **vertical**.`),
      step(r`Una recta vertical no tiene pendiente (el cociente de diferencias crece sin límite), así que $f'(${c})$ no existe: $f$ no es derivable en $x = ${c}$.`),
    ];
  } else if (t === 'suave') {
    const a = rng.pick([f1(1, 2), f1(1), f1(-1, 2), f1(-1)]);
    fig = graph({
      x: WX,
      y: WY,
      fns: [{ expr: `${v} + (${a.toExpr()})*${xe(c)}^2`, color: 'azul' }],
      points: [{ x: c, y: v, color: 'rojo' }],
      vlines: [marker],
      alt: `Una parábola azul ${a.sign() > 0 ? 'que abre hacia arriba' : 'que abre hacia abajo'} con su vértice en el punto rojo, en equis igual a ${c}. La curva es lisa, sin esquinas ni saltos.`,
    });
    correct = 0;
    explain = [
      step(r`La gráfica es continua en $x = ${c}$ (no hay saltos ni huecos) y no tiene esquina ni se pone vertical: es una curva **lisa**.`),
      step(r`En el vértice la recta tangente es horizontal (pendiente $0$): existe $f'(${c})$, así que $f$ sí es derivable en $x = ${c}$. «Derivable» no exige que la pendiente sea distinta de cero.`),
    ];
  } else {
    // suave-partes: arco de parábola que continúa como su recta tangente.
    const a = rng.pick([f1(1, 2), f1(-1, 2)]);
    const tt = rng.pick([1, 2]);
    const p = c - tt;
    const w = rng.int(-2, 1);
    const vv = a.mul(tt * tt).add(w);
    const s = a.mul(2 * tt);
    fig = graph({
      x: WX,
      y: WY,
      fns: [
        { expr: `${w} + (${a.toExpr()})*${xe(p)}^2`, color: 'azul', domain: [WX[0], c] },
        { expr: `${vv.toExpr()} + (${s.toExpr()})*${xe(c)}`, color: 'azul', domain: [c, WX[1]] },
      ],
      points: [{ x: c, y: vv.toNumber(), color: 'rojo' }],
      vlines: [marker],
      alt: `Una curva azul formada por un arco de parábola que, en el punto rojo en equis igual a ${c}, continúa como una recta sin ningún cambio brusco de dirección: la unión es lisa.`,
    });
    correct = 0;
    explain = [
      step(r`La gráfica está formada por dos trozos (un arco curvo y una recta), pero en $x = ${c}$ se unen **sin saltos y sin esquina**: la recta continúa justo con la inclinación con la que llega la curva.`),
      step(r`Las pendientes por los dos lados coinciden, así que hay una única recta tangente: $f$ es derivable en $x = ${c}$. (Que haya dos fórmulas no implica que haya un pico.)`),
    ];
  }

  const statement = r`La figura muestra la gráfica de una función $f$ y una recta punteada en $x = ${c}$. ¿Qué se puede afirmar sobre la derivabilidad de $f$ en $x = ${c}$?`;
  return {
    variant: 'tipo-de-punto',
    statement,
    figure: fig,
    answer: ans.choice(OPTIONS, correct),
    seconds: 45,
    hints: [
      r`Para que $f$ sea derivable en un punto, la gráfica debe ser continua ahí y tener **una sola recta tangente que no sea vertical**.`,
      r`Fíjate en cómo es la gráfica justo en $x = ${c}$: ¿se rompe?, ¿cambia de dirección de golpe?, ¿se pone vertical?`,
    ],
    solution: [
      step(
        r`Recuerda las tres situaciones en las que una función no es derivable: un **pico**, un **salto o hueco** (no continua) y una **tangente vertical**. En cualquier otro caso, la gráfica es lisa y $f$ es derivable.`,
        undefined,
        { prompt: r`¿La gráfica de $f$ es continua en $x = ${c}$?`, answer: ans.trueFalse(continuous) },
      ),
      ...explain,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿en qué valores de x no es derivable? (gráfica por tramos)     */
/* -------------------------------------------------------------------------- */

type Jtype = 'corner' | 'jump' | 'smooth';
interface Piece {
  p: Poly;
  from: number;
  to: number;
}
interface Built {
  pieces: Piece[];
  xs: number[];
  types: Jtype[];
}

const SLOPES = [f1(-2), f1(-1), f1(-1, 2), f1(0), f1(1, 2), f1(1), f1(2)];

function build(rng: Rng, level: Level): Built | null {
  const n = level;
  const xs = rng.distinctInts(n, -3, 3).sort((a, b) => a - b);
  if (xs.some((x, i) => i > 0 && x - xs[i - 1] < 2)) return null;
  const types: Jtype[] = xs.map(() => (rng.bool() ? 'corner' : 'jump'));
  if (level === 3) types[rng.int(0, n - 1)] = 'smooth';
  const edges = [WX[0], ...xs, WX[1]];
  const pieces: Piece[] = [];
  for (let i = 0; i <= n; i++) {
    const x0 = edges[i];
    const x1 = edges[i + 1];
    const prev = pieces[i - 1];
    const pt: Jtype | null = i > 0 ? types[i - 1] : null;
    let y0: Frac;
    let s: Frac;
    if (prev && pt === 'smooth') {
      y0 = prev.p.eval(x0);
      s = prev.p.deriv().eval(x0);
    } else {
      const prevSlope = prev ? prev.p.deriv().eval(x0) : null;
      s = rng.pick(SLOPES);
      if (prev && pt === 'corner') {
        for (let k = 0; k < 50 && Math.abs(s.sub(prevSlope!).toNumber()) < 1; k++) s = rng.pick(SLOPES);
        if (Math.abs(s.sub(prevSlope!).toNumber()) < 1) return null;
        y0 = prev.p.eval(x0);
      } else if (prev && pt === 'jump') {
        y0 = prev.p.eval(x0).add(rng.pick([2, 3]) * rng.sign());
      } else {
        y0 = f1(rng.int(-2, 2));
      }
    }
    const quad = i < n && types[i] === 'smooth';
    const a = quad ? f1(rng.pick([1, -1]), rng.pick([2, 4])) : f1(0);
    const base = Poly.of(a, s, y0).compose(Poly.of(1, -x0));
    pieces.push({ p: base, from: x0, to: x1 });
  }
  // Todo el trazo debe verse en la ventana.
  for (const pc of pieces) {
    for (let k = 0; k <= 20; k++) {
      const x = pc.from + ((pc.to - pc.from) * k) / 20;
      if (Math.abs(pc.p.evalNum(x)) > 5) return null;
    }
  }
  // Comprobación independiente del tipo de cada unión.
  for (let j = 0; j < n; j++) {
    const L = pieces[j].p;
    const R = pieces[j + 1].p;
    const x = xs[j];
    const cont = L.eval(x).equals(R.eval(x));
    const same = L.deriv().eval(x).equals(R.deriv().eval(x));
    const kind: Jtype = !cont ? 'jump' : same ? 'smooth' : 'corner';
    if (kind !== types[j]) return null;
  }
  return { pieces, xs, types };
}

function dondeNoDerivable(rng: Rng, level: Level): Problem {
  let b: Built | null = null;
  for (let i = 0; i < 400 && !b; i++) b = build(rng, level);
  if (!b) throw new Error('derivabilidad/donde-no-derivable: no se pudo construir la gráfica');
  const { pieces, xs, types } = b;
  const bad = xs.filter((_, j) => types[j] !== 'smooth');
  const hasQuad = types.includes('smooth');

  const dots: GraphSpec['points'] = [];
  types.forEach((tp, j) => {
    if (tp === 'jump') {
      dots.push({ x: xs[j], y: pieces[j].p.evalNum(xs[j]), color: 'azul', open: true });
      dots.push({ x: xs[j], y: pieces[j + 1].p.evalNum(xs[j]), color: 'azul' });
    }
  });
  const fns = pieces.map((pc) => ({ expr: pc.p.toExpr('x'), color: 'azul' as ColorName, domain: [pc.from, pc.to] as [number, number] }));
  const fig = graph({
    x: WX,
    y: WY,
    fns,
    points: dots.length ? dots : undefined,
    alt: `Gráfica azul formada por ${pieces.length} tramos${hasQuad ? ' (rectas y un arco curvo)' : ' de recta'}. ${types.filter((t) => t === 'jump').length ? 'En algunos puntos de unión hay un salto, con punto hueco y punto relleno. ' : ''}${types.filter((t) => t === 'corner').length ? `En ${types.includes('jump') ? 'otros' : 'algunos puntos de unión'} se forma una esquina. ` : ''}${hasQuad ? 'En otro punto la unión es lisa.' : ''}`.trim(),
  });

  const fmtSlope = (q: Frac): string => fmt.num(q);
  const notes = xs.map((x, j) => {
    const L = pieces[j].p;
    const R = pieces[j + 1].p;
    if (types[j] === 'jump') return r`En $x = ${x}$ hay un **salto**: no es continua, así que **no** es derivable.`;
    const sl = fmtSlope(L.deriv().eval(x));
    const sr = fmtSlope(R.deriv().eval(x));
    if (types[j] === 'corner') return r`En $x = ${x}$ la gráfica es continua pero con **esquina**: pendiente $${sl}$ por la izquierda y $${sr}$ por la derecha. **No** es derivable.`;
    return r`En $x = ${x}$ los tramos se unen **sin salto y con la misma pendiente** ($${sl}$ a ambos lados): sí es derivable.`;
  });

  return {
    variant: 'donde-no-derivable',
    statement: r`La gráfica de $f$ está formada por tramos de ${hasQuad ? 'recta y de parábola' : 'recta'}. ¿En qué valores de $x$ **no** es derivable $f$? Escribe ${bad.length === 1 ? 'el valor' : 'todos los valores separados por comas'}.`,
    figure: fig,
    answer: ans.set(bad, { label: 'x' }),
    seconds: 50 + 25 * level,
    hints: [
      r`Solo pueden fallar los puntos donde se unen dos tramos. Revisa cada uno: ¿hay salto?, ¿hay esquina?`,
      hasQuad
        ? r`Ojo: dos tramos que se unen sin salto y sin cambio brusco de dirección sí dan una función derivable en ese punto.`
        : r`Una esquina es un cambio brusco de dirección: la pendiente a la izquierda y a la derecha es distinta.`,
    ],
    solution: [
      step(
        r`Dentro de cada tramo la gráfica es lisa, así que $f$ es derivable ahí. Hay que revisar solo los puntos de unión, en $x = ${xs.join(', ')}$: una función es derivable en un punto si es continua ahí y las pendientes a ambos lados coinciden.`,
      ),
      step(notes.join('\n\n')),
      step(
        r`Cuenta los puntos de unión donde falla la continuidad o la pendiente.`,
        undefined,
        { prompt: r`¿En cuántos de los puntos de unión **no** es derivable $f$?`, answer: ans.num(bad.length) },
      ),
      step(r`La función no es derivable en ${bad.length === 1 ? 'el valor' : 'los valores'}:`, r`x = ${bad.join(COMMA)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: función por partes: derivadas laterales y derivabilidad        */
/* -------------------------------------------------------------------------- */

function porPartes(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const c = rng.int(-3, 3);
    const v = rng.int(-3, 3);
    const m1 = rng.int(-4, 4);
    const derivable = rng.bool(0.4);
    const m2 = derivable ? m1 : rng.int(-4, 4);
    if (!derivable && m2 === m1) continue;
    if (m1 === 0 && m2 === 0) continue;
    let q1 = 0;
    let q2 = 0;
    if (level === 2) {
      if (rng.bool()) q1 = rng.intNZ(-2, 2);
      else q2 = rng.intNZ(-2, 2);
    }
    if (level === 3) {
      q1 = rng.intNZ(-2, 2);
      q2 = rng.intNZ(-2, 2);
    }
    // Si f fuera derivable con dos fórmulas idénticas, el ejercicio sería absurdo: se distinguen.
    if (level === 1 && (derivable || rng.bool(0.5))) {
      if (rng.bool()) q1 = rng.intNZ(-2, 2);
      else q2 = rng.intNZ(-2, 2);
    }
    if (derivable && q1 === q2) q2 = q1 === 0 ? 1 : -q1;
    const L = Poly.of(q1, m1, v).compose(Poly.of(1, -c));
    const R = Poly.of(q2, m2, v).compose(Poly.of(1, -c));
    if (L.degree < 1 || R.degree < 1) continue;
    const hL = L.compose(Poly.of(1, c));
    const hR = R.compose(Poly.of(1, c));
    const quotL = hL.sub(v).divmod(Poly.of(1, 0)).q;
    const quotR = hR.sub(v).divmod(Poly.of(1, 0)).q;

    const cases = r`f(x) = \begin{cases} ${L.toLatex('x')} & \text{si } x < ${c} \\[4pt] ${R.toLatex('x')} & \text{si } x \geq ${c} \end{cases}`;
    return {
      variant: 'por-partes',
      statement: r`Sea $$${cases}$$ En $x = ${c}$ las dos fórmulas coinciden, así que $f$ es continua ahí. Calcula la derivada por la izquierda $f'_{-}(${c})$ y la derivada por la derecha $f'_{+}(${c})$, y decide si $f$ es derivable en $x = ${c}$.`,
      answer: ans.multi([
        [r`$f'_{-}(${c})$ (por la izquierda)`, ans.num(m1)],
        [r`$f'_{+}(${c})$ (por la derecha)`, ans.num(m2)],
        [r`$f$ es derivable en $x = ${c}$`, ans.trueFalse(derivable)],
      ]),
      oracle: [
        { kind: 'derivative', f: L.toExpr('x'), at: c, part: 0 },
        { kind: 'derivative', f: R.toExpr('x'), at: c, part: 1 },
      ],
      seconds: level === 1 ? 110 : 160,
      hints: [
        r`Cada derivada lateral es el límite del cociente de diferencias, usando la fórmula del lado correspondiente: la de la izquierda ($x < ${c}$) para $f'_{-}$ y la de la derecha para $f'_{+}$.`,
        r`$f$ es derivable en $${c}$ solo si $f'_{-}(${c}) = f'_{+}(${c})$ (y $f$ es continua ahí).`,
      ],
      solution: [
        step(
          r`Llama $L(x)$ a la fórmula de $x < ${c}$ y $R(x)$ a la de $x \geq ${c}$. Primero comprueba la continuidad: con las dos fórmulas se obtiene el mismo valor en $x = ${c}$.`,
          r`\begin{aligned} L(${c}) &= ${fmt.num(L.eval(c))} \\ R(${c}) &= ${fmt.num(R.eval(c))} \end{aligned}`,
        ),
        step(
          r`**Por la izquierda** se usa la fórmula de $x < ${c}$. Calcula $L(${c}+h)$, resta $L(${c}) = ${v}$ y divide entre $h$.`,
          r`\frac{L(${c}+h) - L(${c})}{h} = \frac{${hL.toLatex('h')} - ${fmt.paren(v)}}{h} = ${quotL.toLatex('h')}`,
          { prompt: r`¿Qué queda al simplificar el cociente de diferencias del lado izquierdo?`, answer: ans.expr(quotL.toExpr('h')) },
        ),
        step(r`Haz $h \to 0^{-}$: el término con $h$ desaparece.`, r`f'_{-}(${c}) = \lim_{h\to 0^{-}}\left(${quotL.toLatex('h')}\right) = ${m1}`),
        step(
          r`**Por la derecha** se usa la fórmula de $x \geq ${c}$, con el mismo procedimiento.`,
          r`\frac{R(${c}+h) - R(${c})}{h} = \frac{${hR.toLatex('h')} - ${fmt.paren(v)}}{h} = ${quotR.toLatex('h')} \;\xrightarrow{h\to 0^{+}}\; ${m2}`,
        ),
        derivable
          ? step(r`Las dos derivadas laterales coinciden ($${m1}$), y $f$ es continua: **sí** es derivable en $x = ${c}$ y $f'(${c}) = ${m1}$. Las dos fórmulas se unen sin pico.`)
          : step(r`Las derivadas laterales son distintas ($${m1} \neq ${m2}$): la gráfica tiene un **pico** en $x = ${c}$ y $f$ **no** es derivable ahí.`),
      ],
    };
  }
  throw new Error('derivabilidad/por-partes: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿a qué tiende el cociente de diferencias?                      */
/* -------------------------------------------------------------------------- */

type QType = 'abs' | 'cbrt' | 'cusp' | 'suave';

function cocienteLimite(rng: Rng, level: Level): Problem {
  const types: QType[] = level === 1 ? ['abs', 'cbrt'] : level === 2 ? ['abs', 'cbrt', 'cusp'] : ['abs', 'cbrt', 'cusp', 'cusp', 'suave'];
  const t = rng.pick(types);
  const c = level === 1 ? 0 : rng.intNZ(-3, 3);
  const d = level === 1 ? 0 : rng.intNZ(-4, 4);
  const k = rng.pick(level === 1 ? [1, 2, -1, 3] : [1, 2, 3, -1, -2]);
  const x = xm(c);
  const body: Record<QType, string> = {
    abs: r`\left|${x}\right|`,
    cbrt: r`\sqrt[3]{${x}}`,
    cusp: r`\sqrt[3]{\left(${x}\right)^{2}}`,
    suave: r`\left(${x}\right)\left|${x}\right|`,
  };
  const fx = fmt.terms([[k, body[t]], [d, '']]);
  const cPlus = c === 0 ? 'h' : `${c}+h`;
  const hint = {
    abs: r`El numerador es $${fmt.coef(k, r`\left|h\right|`)}$. Recuerda que $|h| = h$ si $h > 0$ y $|h| = -h$ si $h < 0$: calcula el límite por cada lado.`,
    cbrt: r`El numerador es $${fmt.coef(k, r`\sqrt[3]{h}`)}$. Escribe $h = \sqrt[3]{h}\cdot\sqrt[3]{h}\cdot\sqrt[3]{h}$ para simplificar el cociente.`,
    cusp: r`El numerador es $${fmt.coef(k, r`\sqrt[3]{h^{2}}`)}$. Como $\sqrt[3]{h^{2}} = \left(\sqrt[3]{h}\right)^{2}$, simplifica con $h = \left(\sqrt[3]{h}\right)^{3}$ y mira el signo de $\sqrt[3]{h}$ a cada lado.`,
    suave: r`El numerador es $${fmt.coef(k, r`h\left|h\right|`)}$: simplifica $\frac{h\left|h\right|}{h}$ antes de hacer $h \to 0$.`,
  }[t];

  const sgn = k > 0 ? 1 : -1;
  let answer;
  let solution: SolutionStep[];
  const head = step(
    d === 0 ? r`Sustituye en el cociente de diferencias: como $f(${c}) = 0$, el numerador es solo la parte con $h$.` : r`Sustituye en el cociente de diferencias. El término constante $${fmt.num(d)}$ se cancela en la resta, así que solo queda la parte con $h$.`,
    r`f(${cPlus}) - f(${c}) = ${fmt.coef(k, t === 'abs' ? r`\left|h\right|` : t === 'cbrt' ? r`\sqrt[3]{h}` : t === 'cusp' ? r`\sqrt[3]{h^{2}}` : r`h\left|h\right|`)}`,
  );
  if (t === 'abs') {
    answer = ans.special('dne');
    solution = [
      head,
      step(r`Divide entre $h$ y analiza cada lado, porque $|h|$ se comporta distinto.`, r`\frac{${fmt.coef(k, r`\left|h\right|`)}}{h} = \begin{cases} ${k} & \text{si } h > 0 \\ ${-k} & \text{si } h < 0 \end{cases}`, {
        prompt: r`¿A qué valor tiende el cociente cuando $h \to 0^{+}$ (por la derecha)?`,
        answer: ans.num(k),
      }),
      step(r`Los límites laterales son $${k}$ y $${-k}$: **no coinciden**, así que el límite **no existe**. (La gráfica tiene un pico en $x = ${c}$ y $f$ no es derivable ahí.)`, r`\lim_{h\to 0}\frac{f(${cPlus}) - f(${c})}{h} \text{ no existe}`),
    ];
  } else if (t === 'cbrt') {
    answer = ans.special(sgn > 0 ? 'inf' : '-inf');
    solution = [
      head,
      step(
        r`Divide entre $h$. Como $h = \sqrt[3]{h}\cdot\sqrt[3]{h}\cdot\sqrt[3]{h}$, queda un cociente con $\sqrt[3]{h^{2}}$ abajo, que es positivo para todo $h \neq 0$.`,
        r`\frac{${fmt.coef(k, r`\sqrt[3]{h}`)}}{h} = \frac{${k}}{\sqrt[3]{h^{2}}}`,
        { prompt: r`Para $h \neq 0$, ¿el denominador $\sqrt[3]{h^{2}}$ es positivo o negativo?`, answer: ans.choice(['positivo', 'negativo', 'cero'], 0, { fixedOrder: true }) },
      ),
      step(
        r`Cuando $h \to 0$, el denominador tiende a $0$ **por valores positivos** (por ambos lados), así que el cociente crece sin límite y conserva el signo de $${k}$ (${sgn > 0 ? 'positivo' : 'negativo'}): tiende a $${sgn > 0 ? PINF : NINF}$.`,
        r`\lim_{h\to 0}\frac{${k}}{\sqrt[3]{h^{2}}} = ${sgn > 0 ? PINF : NINF}`,
      ),
      step(r`El límite es infinito (no es un número real): la gráfica tiene **tangente vertical** en $x = ${c}$ y $f$ no es derivable ahí.`),
    ];
  } else if (t === 'cusp') {
    answer = ans.special('dne');
    solution = [
      head,
      step(
        r`Divide entre $h$: como $\sqrt[3]{h^{2}} = \left(\sqrt[3]{h}\right)^{2}$ y $h = \left(\sqrt[3]{h}\right)^{3}$, el cociente se reduce a $\dfrac{${k}}{\sqrt[3]{h}}$.`,
        r`\frac{${fmt.coef(k, r`\sqrt[3]{h^{2}}`)}}{h} = \frac{${k}}{\sqrt[3]{h}}`,
        { prompt: r`Si $h < 0$, ¿$\sqrt[3]{h}$ es positivo o negativo?`, answer: ans.choice(['positivo', 'negativo', 'cero'], 1, { fixedOrder: true }) },
      ),
      step(
        r`Por la derecha $\sqrt[3]{h} \to 0^{+}$ y por la izquierda $\sqrt[3]{h} \to 0^{-}$, así que los límites laterales son infinitos de **signo opuesto**.`,
        r`\lim_{h\to 0^{+}}\frac{${k}}{\sqrt[3]{h}} = ${sgn > 0 ? PINF : NINF}, \qquad \lim_{h\to 0^{-}}\frac{${k}}{\sqrt[3]{h}} = ${sgn > 0 ? NINF : PINF}`,
      ),
      step(r`Como los límites laterales no coinciden, el límite **no existe**. (La gráfica tiene una cúspide en $x = ${c}$ y $f$ no es derivable ahí.)`),
    ];
  } else {
    answer = ans.num(0);
    solution = [
      head,
      step(r`Divide entre $h$ y simplifica $\dfrac{h\left|h\right|}{h} = |h|$ (con $h \neq 0$).`, r`\frac{${fmt.coef(k, r`h\left|h\right|`)}}{h} = ${fmt.coef(k, r`\left|h\right|`)}`, {
        prompt: r`¿A qué valor tiende $|h|$ cuando $h \to 0$?`,
        answer: ans.num(0),
      }),
      step(r`Por ambos lados el cociente tiende a $0$: el límite existe y vale $0$. Así que $f$ **sí** es derivable en $x = ${c}$, con $f'(${c}) = 0$, aunque aparezca un valor absoluto en la fórmula.`, r`\lim_{h\to 0}\frac{f(${cPlus}) - f(${c})}{h} = 0`),
    ];
  }

  return {
    variant: 'cociente-limite',
    statement: r`Sea $f(x) = ${fx}$. Calcula $\displaystyle\lim_{h\to 0}\frac{f(${cPlus}) - f(${c})}{h}$. Responde con un número, con inf o -inf si el límite diverge, o con dne si el límite no existe.`,
    answer,
    seconds: level === 1 ? 90 : 130,
    hints: [r`Primero forma $f(${cPlus}) - f(${c})$: el término constante se cancela y todo lo demás queda en función de $h$.`, hint],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/derivabilidad',

  lesson: {
    intro: r`Una función es **derivable** en un punto cuando su gráfica tiene ahí una única recta tangente que no es vertical; es decir, cuando existe $f'(a)$ como número real. La derivada falla en tres situaciones típicas: un **pico** (esquina), un **salto o hueco** (discontinuidad) y una **tangente vertical**. Toda función derivable es continua, pero una función continua puede no ser derivable.`,

    visual: {
      text: r`Cada figura muestra una forma distinta de perder la derivada en $x = 0$.

- En el **pico**, la curva \azul{azul} es continua, pero la recta \naranja{naranja} (la inclinación por la izquierda) y la recta \verde{verde} (por la derecha) son diferentes: no hay una sola tangente.
- En el **salto**, la gráfica se rompe (punto hueco y punto relleno): sin continuidad no hay tangente.
- En la **tangente vertical**, la recta \rojo{roja} es vertical: no tiene pendiente.

En todos los casos el cociente $\dfrac{f(a+h) - f(a)}{h}$ no se acerca a ningún número real cuando $h \to 0$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 3],
            fns: [
              { expr: 'abs(x)', color: 'azul', label: r`|x|` },
              { expr: '-x', color: 'naranja', dashed: true, domain: [-3, 1] },
              { expr: 'x', color: 'verde', dashed: true, domain: [-1, 3] },
            ],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            alt: 'Curva azul en forma de uve con el vértice en el origen. Una recta naranja punteada continúa la rama izquierda hacia abajo y una recta verde punteada continúa la rama derecha hacia la izquierda: son dos rectas distintas.',
          }),
          caption: r`Pico: pendiente \naranja{$-1$} a la izquierda y \verde{$1$} a la derecha. $f(x) = |x|$ no es derivable en $0$.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 4],
            fns: [
              { expr: 'x', color: 'azul', domain: [-3, 1] },
              { expr: '3', color: 'azul', domain: [1, 3] },
            ],
            points: [
              { x: 1, y: 1, color: 'azul', open: true },
              { x: 1, y: 3, color: 'azul' },
            ],
            vlines: [{ at: 1, color: 'gris', dashed: true }],
            alt: 'Un tramo de recta azul que sube hasta equis igual a uno y termina en un punto hueco a altura uno; después, un tramo horizontal que empieza en un punto relleno a altura tres: la gráfica da un salto.',
          }),
          caption: r`Salto en $x = 1$: $f$ no es continua ahí, así que no puede ser derivable.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-2.5, 2.5],
            fns: [{ expr: 'cbrt(x)', color: 'azul', label: r`\sqrt[3]{x}` }],
            vlines: [{ at: 0, color: 'rojo', label: r`\text{tangente vertical}` }],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            alt: 'Curva azul que pasa por el origen y se pone casi vertical justo ahí; una recta vertical roja marca la tangente en el origen.',
          }),
          caption: r`Tangente vertical: $f(x) = \sqrt[3]{x}$ es continua en $0$ pero su pendiente crece sin límite.`,
        },
      ],
    },

    auditory: {
      script:
        'Que una función sea derivable en un punto quiere decir que, si te acercas con una lupa a ese punto de la gráfica, la curva se ve como una recta: hay una sola recta tangente y no es vertical. ' +
        'Hay tres maneras de que eso falle. La primera es un pico: la curva cambia de dirección de golpe, como la letra uve. Por la izquierda la pendiente es una, por la derecha es otra, y no hay una sola tangente. ' +
        'La segunda es un salto o un hueco: la gráfica se rompe. Si una función no es continua en un punto, no puede ser derivable ahí. ' +
        'La tercera es una tangente vertical: la curva se pone tan empinada que la pendiente crece sin límite, y eso no es un número. ' +
        'Recuerda el sentido de la flecha: derivable obliga a continua, pero continua no obliga a derivable. El valor absoluto de equis es continuo en cero y aun así tiene un pico.',
      mnemonic: 'Derivable pide una sola tangente: sin pico, sin salto, sin pared vertical.',
      selfTalk: 'Explica en voz alta por qué una función derivable en un punto tiene que ser continua ahí, y da un ejemplo de función continua que no sea derivable.',
    },

    reading: {
      text: r`**Definición.** $f$ es **derivable** en $x = a$ si existe, y es un número real, el límite

$$f'(a) = \lim_{h\to 0}\frac{f(a+h) - f(a)}{h}.$$

Existe si y solo si coinciden las derivadas laterales, $f'_{-}(a) = \lim_{h\to 0^{-}}\frac{f(a+h) - f(a)}{h}$ y $f'_{+}(a) = \lim_{h\to 0^{+}}\frac{f(a+h) - f(a)}{h}$, y son finitas.

**Teorema.** Si $f$ es derivable en $a$, entonces $f$ es continua en $a$, porque $f(a+h) - f(a) = \frac{f(a+h) - f(a)}{h}\cdot h \to f'(a)\cdot 0 = 0$. El recíproco es falso.

**Dónde falla la derivabilidad.**

1. **Pico (esquina):** $f$ es continua en $a$ pero $f'_{-}(a) \neq f'_{+}(a)$. Ejemplo: $|x|$ en $0$.
2. **Discontinuidad (salto o hueco):** si $f$ no es continua en $a$, no es derivable en $a$.
3. **Tangente vertical:** el cociente tiende a $+\infty$ o a $-\infty$. Ejemplo: $\sqrt[3]{x}$ en $0$.

**Nota.** En la cúspide de $\sqrt[3]{x^{2}}$ en $0$ las pendientes tienden a $-\infty$ por un lado y a $+\infty$ por el otro: tampoco es derivable. En una función por partes, revisa en cada punto de unión la continuidad y las dos derivadas laterales.`,
      terms: [
        { term: 'Derivable en a', def: r`Existe $f'(a)$ como número real: la gráfica tiene una única recta tangente no vertical en $x = a$.` },
        { term: 'Derivada lateral', def: r`Límite del cociente de diferencias solo con $h \to 0^{-}$ (izquierda) o $h \to 0^{+}$ (derecha).` },
        { term: 'Cúspide', def: r`Punto con tangente casi vertical hacia arriba por un lado y hacia abajo por el otro, como en $\sqrt[3]{x^{2}}$ en $0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $m_1$ y $m_2$ controlas la pendiente de la recta que llega al origen por la izquierda y la de la que sale por la derecha. **Predice** y comprueba: 1) consigue una esquina en forma de uve ($\vee$); 2) consigue la uve al revés ($\wedge$); 3) haz que el pico **desaparezca** y la gráfica sea una sola recta. ¿Qué relación tienen entonces $m_1$ y $m_2$? ¿Puedes fabricar un salto con estos deslizadores? ¿Por qué no?`,
      explore: {
        params: [
          { name: 'm', label: r`m_1`, min: -3, max: 3, step: 0.5, value: -1 },
          { name: 'n', label: r`m_2`, min: -3, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-6, 6],
          fns: [
            { expr: 'm*x', color: 'naranja', domain: [-4, 0] },
            { expr: 'n*x', color: 'verde', domain: [0, 4] },
          ],
          points: [{ x: 0, y: 0, color: 'rojo' }],
          alt: 'Dos semirrectas que se unen en el origen: la de la izquierda en naranja con pendiente m uno y la de la derecha en verde con pendiente m dos. Cuando las pendientes son distintas se forma una esquina en el origen.',
        }),
        readouts: [
          { label: r`Pendiente por la izquierda $f'_{-}(0)$`, expr: 'm', decimals: 1 },
          { label: r`Pendiente por la derecha $f'_{+}(0)$`, expr: 'n', decimals: 1 },
          { label: r`Diferencia de pendientes (0 = sin pico)`, expr: 'n - m', decimals: 1 },
        ],
        prompt: r`La rama \naranja{izquierda} tiene pendiente $m_1$ y la \verde{derecha} tiene pendiente $m_2$. Busca cuándo la esquina desaparece.`,
      },
    },

    formulas: [
      r`f'(a) = \lim_{h\to 0}\frac{f(a+h) - f(a)}{h}`,
      r`f \text{ derivable en } a \iff f'_{-}(a) = f'_{+}(a) \text{ (finitas)}`,
      r`f \text{ derivable en } a \Rightarrow f \text{ continua en } a`,
    ],

    mistakes: [
      {
        wrong: r`«$f(x) = |x|$ es continua en $0$, así que es derivable en $0$».`,
        right: r`«$|x|$ es continua en $0$ pero **no** derivable: $f'_{-}(0) = -1 \neq 1 = f'_{+}(0)$».`,
        why: r`Derivable implica continua, pero no al revés. La continuidad no basta: además debe haber una sola pendiente a ambos lados.`,
      },
      {
        wrong: r`«$f(x) = x^{2}$ si $x < 1$ y $f(x) = 2x$ si $x \geq 1$: cada fórmula es derivable, así que $f$ es derivable en $1$».`,
        right: r`«En $x = 1$ las fórmulas dan $1$ y $2$: hay un salto, $f$ no es continua ni derivable en $1$».`,
        why: r`Que cada trozo sea derivable no dice nada del punto de unión. Hay que comprobar que los dos trozos lleguen al mismo valor (continuidad) y que las derivadas laterales coincidan.`,
      },
      {
        wrong: r`«En $\sqrt[3]{x}$ la pendiente en $0$ es infinita, así que $f'(0) = \infty$ y la derivada existe».`,
        right: r`«$f'(0)$ **no existe**: el cociente de diferencias tiende a $+\infty$, que no es un número real».`,
        why: r`Para que $f$ sea derivable, el límite debe ser un número real. «Infinito» describe una tangente vertical, pero no es un valor de la derivada.`,
      },
    ],

    realWorld: r`Un cambio brusco de dirección, como una pelota que rebota o un tope en una pista, es un pico en la gráfica de la posición: ahí la velocidad no está definida. Los sistemas de control y la animación evitan esos picos para que los movimientos sean suaves.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'donde-no-derivable':
        return dondeNoDerivable(rng, level);
      case 'por-partes':
        return porPartes(rng, level);
      case 'cociente-limite':
        return cocienteLimite(rng, level);
      default:
        return tipoDePunto(rng, level);
    }
  },
});
