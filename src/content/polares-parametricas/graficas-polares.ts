/**
 * Gráficas polares: reconocer círculos, cardioides, caracoles, rosas y lemniscatas a partir de su ecuación.
 */
import { defineTopic, r, ans, step, fmt, ex, graph } from '@/content/kit';
import type { GraphPolar, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['clasificar', 'desde-grafica', 'petalos', 'alcance'] as const;
type Variant = (typeof VARIANTS)[number];

type Family = 'circulo' | 'cardioide' | 'caracol' | 'rosa' | 'lemniscata';
type Trig = 'cos' | 'sin';

const NAME: Record<Family, string> = {
  circulo: 'Círculo',
  cardioide: 'Cardioide',
  caracol: 'Caracol (limaçon)',
  rosa: 'Rosa',
  lemniscata: 'Lemniscata',
};

const TWO_PI = 2 * Math.PI;
const trigTex = (t: Trig): string => (t === 'cos' ? r`\cos\theta` : r`\sen\theta`);
/** Nombre del comando LaTeX de la función trigonométrica. */
const CMD: Record<Trig, string> = { cos: r`\cos`, sin: r`\sen` };
const trigEx = (t: Trig): string => `${t}(theta)`;
const petalCount = (n: number): number => (n % 2 === 1 ? n : 2 * n);

/** Una curva concreta: su ecuación, cómo dibujarla y sus datos clave. */
interface Curve {
  family: Family;
  /** Ecuación en LaTeX, sin `$`. */
  tex: string;
  polar: GraphPolar[];
  /** Distancia máxima al origen. */
  R: number;
  /** Datos para las explicaciones. */
  a?: number;
  b?: number;
  n?: number;
  t?: Trig;
  /** Forma factorizada `c(p ± q trig)`: constante `c` (para desarrollarla en la solución). */
  factor?: { c: number; p: number; q: number; s: 1 | -1 };
}

function mkCircle(a: number, kind: Trig | 'const', sign: 1 | -1 = 1): Curve {
  if (kind === 'const') {
    return { family: 'circulo', tex: r`r = ${a}`, polar: [{ r: String(a), theta: [0, TWO_PI], color: 'azul' }], R: a, a };
  }
  return {
    family: 'circulo',
    tex: r`r = ${fmt.terms([[sign * a, trigTex(kind)]])}`,
    polar: [{ r: ex.terms([[sign * a, trigEx(kind)]]), theta: [0, TWO_PI], color: 'azul' }],
    R: a,
    a: sign * a,
    t: kind,
  };
}

function mkLimacon(a: number, b: number, t: Trig, s: 1 | -1, factor?: Curve['factor']): Curve {
  const tex = factor
    ? r`r = ${factor.c}\left(${fmt.terms([[factor.p, ''], [factor.s * factor.q, trigTex(t)]])}\right)`
    : r`r = ${fmt.terms([[a, ''], [s * b, trigTex(t)]])}`;
  return {
    family: a === b ? 'cardioide' : 'caracol',
    tex,
    polar: [{ r: ex.terms([[a, ''], [s * b, trigEx(t)]]), theta: [0, TWO_PI], color: 'azul' }],
    R: a + b,
    a,
    b,
    t,
    factor,
  };
}

function mkRose(a: number, n: number, t: Trig): Curve {
  return {
    family: 'rosa',
    tex: r`r = ${a}${CMD[t]} ${n}\theta`,
    polar: [{ r: `${a}*${t}(${n}*theta)`, theta: [0, TWO_PI], color: 'azul' }],
    R: a,
    a,
    n,
    t,
  };
}

function mkLemniscate(k: number, t: Trig): Curve {
  const g = `${k}*sqrt(${t}(2*theta))`;
  return {
    family: 'lemniscata',
    tex: r`r^{2} = ${k * k}${CMD[t]} 2\theta`,
    polar: [
      { r: g, theta: [0, TWO_PI], color: 'azul' },
      { r: `-${g}`, theta: [0, TWO_PI], color: 'azul' },
    ],
    R: k,
    a: k,
    t,
  };
}

function curveFigure(c: Curve, caption = 'Curva polar azul.'): GraphSpec {
  const lim = c.R + 1;
  return graph({
    x: [-lim, lim],
    y: [-lim, lim],
    equalAspect: true,
    polar: c.polar,
    alt: `Curva polar azul dibujada en un plano con ejes, que se extiende hasta una distancia ${c.R} del origen. ${caption}`,
  });
}

/** Genera una curva de la familia pedida, con la complejidad del nivel. */
function makeCurve(rng: Rng, fam: Family, level: Level): Curve {
  const t: Trig = rng.pick(['cos', 'sin'] as const);
  const s = rng.sign();
  switch (fam) {
    case 'circulo': {
      const a = rng.int(2, 5);
      const kind = rng.pick(['cos', 'sin', 'const'] as const);
      return mkCircle(a, kind, level === 3 ? s : 1);
    }
    case 'cardioide': {
      if (level === 3) {
        const c = rng.int(2, 4);
        return mkLimacon(c, c, t, s, { c, p: 1, q: 1, s });
      }
      const a = rng.int(2, 5);
      return mkLimacon(a, a, t, s);
    }
    case 'caracol': {
      if (level === 3) {
        const c = rng.int(2, 3);
        const [p, q] = rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]] as [number, number][]);
        return mkLimacon(c * p, c * q, t, s, { c, p, q, s });
      }
      let a = 1;
      let b = 2;
      for (let i = 0; i < 100; i++) {
        a = rng.int(1, 5);
        b = rng.int(1, 5);
        if (a !== b) break;
      }
      return mkLimacon(a, b, t, s);
    }
    case 'rosa': {
      const n = level === 1 ? rng.int(2, 4) : level === 2 ? rng.int(2, 5) : rng.int(2, 6);
      return mkRose(rng.int(2, 5), n, t);
    }
    default:
      return mkLemniscate(rng.int(2, 5), t);
  }
}

const FAMILIES_BY_LEVEL: Record<Level, Family[]> = {
  1: ['circulo', 'cardioide', 'rosa'],
  2: ['circulo', 'cardioide', 'caracol', 'rosa', 'lemniscata'],
  3: ['circulo', 'cardioide', 'caracol', 'rosa', 'lemniscata'],
};

/** Descripción del tipo de caracol según a y b (a, b > 0). */
function limaconKind(a: number, b: number): string {
  if (a < b) return 'un caracol **con lazo interior**';
  if (a < 2 * b) return 'un caracol **con hoyuelo** (una pequeña hendidura, sin lazo)';
  return 'un caracol **convexo** (sin lazo ni hoyuelo)';
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar a partir de la ecuación                             */
/* -------------------------------------------------------------------------- */

function clasificar(rng: Rng, level: Level): Problem {
  const fam = rng.pick(FAMILIES_BY_LEVEL[level]);
  const c = makeCurve(rng, fam, level);
  const others = (Object.keys(NAME) as Family[]).filter((f) => f !== fam);
  const options = [NAME[fam], ...rng.pickN(others, 3).map((f) => NAME[f])];
  const steps: SolutionStep[] = [];
  const fig = curveFigure(c);

  if (c.family === 'circulo') {
    const diam = c.t === undefined ? 2 * (c.a ?? 0) : Math.abs(c.a ?? 0);
    steps.push(
      step(
        r`La ecuación no tiene sumas ni $\theta$ multiplicada: es $r = a$ (constante) o $r = a\cos\theta$ o $r = a\sen\theta$. Esa es la firma de un **círculo**.`,
        c.tex,
      ),
      step(
        c.t === undefined
          ? r`Con $r$ constante, todos los puntos están a la misma distancia del origen: el círculo está centrado en el polo y su radio es $|r|$.`
          : c.t === 'cos'
            ? r`Con coseno el círculo pasa por el polo y se apoya sobre el eje $x$: su diámetro es $|a|$.`
            : r`Con seno el círculo pasa por el polo y se apoya sobre el eje $y$: su diámetro es $|a|$.`,
        undefined,
        { prompt: r`¿Cuánto mide el diámetro?`, answer: ans.num(diam) },
        fig,
      ),
    );
  } else if (c.family === 'cardioide' || c.family === 'caracol') {
    const a = c.a ?? 0;
    const b = c.b ?? 0;
    if (c.factor) {
      steps.push(
        step(
          r`Desarrolla el paréntesis para ver la forma $r = a \pm b\,\cos\theta$ (o con seno).`,
          r`r = ${fmt.terms([[a, ''], [c.factor.s * b, trigTex(c.t ?? 'cos')]])}`,
        ),
      );
    } else {
      steps.push(step(r`Es de la forma $r = a \pm b\,\cos\theta$ (o con seno): una constante más o menos un múltiplo de coseno o de seno. Es un **caracol**.`, c.tex));
    }
    steps.push(
      step(
        r`Compara $a = ${a}$ con $b = ${b}$. Si $a = b$ el caracol se vuelve una **cardioide**; si no, sigue siendo un caracol.`,
        r`a - b = ${a} - ${b} = ${a - b}`,
        { prompt: r`¿Cuánto vale $a - b$?`, answer: ans.num(a - b) },
      ),
      step(
        a === b
          ? r`Como $a = b$, es una **cardioide**: tiene forma de corazón con una punta en el polo.`
          : r`Como $a \neq b$, es ${limaconKind(a, b)}.`,
        undefined,
        undefined,
        fig,
      ),
    );
  } else if (c.family === 'rosa') {
    const n = c.n ?? 2;
    steps.push(
      step(
        r`El ángulo $\theta$ aparece multiplicado por un entero $n$ dentro del ${c.t === 'cos' ? 'coseno' : 'seno'}: $r = a${CMD[c.t ?? 'cos']}\, n\theta$. Esa es la firma de una **rosa**.`,
        c.tex,
        { prompt: r`¿Cuánto vale $n$?`, answer: ans.num(n) },
      ),
      step(
        n % 2 === 1
          ? r`Como $n = ${n}$ es impar, la rosa tiene $n = ${n}$ pétalos.`
          : r`Como $n = ${n}$ es par, la rosa tiene $2n = ${2 * n}$ pétalos.`,
        undefined,
        undefined,
        fig,
      ),
    );
  } else {
    const k = c.a ?? 2;
    steps.push(
      step(
        r`Aquí $r$ está **elevada al cuadrado** y el ángulo es el doble ($2\theta$): es la firma de una **lemniscata**, una curva con forma de ocho.`,
        c.tex,
        { prompt: r`¿Cuánto vale $\sqrt{${k * k}}$, la distancia máxima al polo?`, answer: ans.num(k) },
      ),
      step(
        r`${c.t === 'cos' ? 'Con coseno los lazos se extienden a lo largo del eje $x$' : 'Con seno los lazos se extienden sobre las diagonales $y = x$ y $y = -x$'}. Cada lazo llega hasta $${k}$ del polo.`,
        undefined,
        undefined,
        fig,
      ),
    );
  }

  return {
    variant: 'clasificar',
    statement: r`¿Qué tipo de curva es la gráfica de $${c.tex}$?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`Fíjate en la forma de la ecuación: ¿hay $r^2$? ¿$\theta$ multiplicada por un número dentro del coseno o del seno? ¿una suma con constante?`,
      r`Una constante más o menos un múltiplo de coseno o seno es un caracol (cardioide si los dos números son iguales).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer la ecuación a partir de la gráfica                   */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const fam = rng.pick(level === 3 ? (['caracol', 'rosa', 'lemniscata', 'cardioide'] as Family[]) : FAMILIES_BY_LEVEL[level]);
  const t: Trig = rng.pick(['cos', 'sin'] as const);
  const other: Trig = t === 'cos' ? 'sin' : 'cos';
  const s = rng.sign();
  let correct: Curve;
  let distractors: Curve[];
  let why: string;
  switch (fam) {
    case 'circulo': {
      const a = rng.int(2, 5);
      correct = mkCircle(a, t, s);
      distractors = [mkCircle(a, t, -s as 1 | -1), mkCircle(a, other, 1), mkCircle(a, other, -1)];
      why = r`Es un círculo que pasa por el polo, así que la ecuación es $r = \pm a\cos\theta$ o $r = \pm a\sen\theta$.`;
      break;
    }
    case 'cardioide': {
      const a = rng.int(2, 4);
      correct = mkLimacon(a, a, t, s);
      distractors = [mkLimacon(a, a, t, -s as 1 | -1), mkLimacon(a, a, other, 1), mkLimacon(a, a, other, -1)];
      why = r`Tiene forma de corazón con la punta en el polo: es una cardioide $r = a \pm a\cos\theta$ o $r = a \pm a\sen\theta$.`;
      break;
    }
    case 'caracol': {
      let a = 1;
      let b = 2;
      for (let i = 0; i < 100; i++) {
        a = rng.int(1, 4);
        b = rng.int(1, 4);
        if (a !== b) break;
      }
      correct = mkLimacon(a, b, t, s);
      distractors = [mkLimacon(a, b, t, -s as 1 | -1), mkLimacon(a, b, other, 1), mkLimacon(a, b, other, -1)];
      why = r`Es un caracol: $r = a \pm b\cos\theta$ o $r = a \pm b\sen\theta$ con $a \neq b$.`;
      break;
    }
    case 'rosa': {
      const n = rng.int(2, 5);
      const m = rng.pick([2, 3, 4, 5].filter((v) => v !== n));
      const a = rng.int(2, 5);
      correct = mkRose(a, n, t);
      distractors = [mkRose(a, n, other), mkRose(a, m, t), mkRose(a, m, other)];
      why = r`Es una rosa: $r = a\cos n\theta$ o $r = a\sen n\theta$.`;
      break;
    }
    default: {
      const k = rng.int(2, 5);
      correct = mkLemniscate(k, t);
      distractors = [mkLemniscate(k, other), mkRose(k, 2, 'cos'), mkRose(k, 2, 'sin')];
      why = r`Tiene forma de ocho: es una lemniscata, $r^2 = a^2\cos 2\theta$ o $r^2 = a^2\sen 2\theta$.`;
    }
  }
  const options = [correct, ...distractors].map((c) => r`$${c.tex}$`);
  const steps: SolutionStep[] = [
    step(r`Identifica la familia por la forma de la curva. ${why}`),
  ];
  if (fam === 'rosa') {
    const n = correct.n ?? 2;
    steps.push(
      step(
        r`Cuenta los pétalos: hay $${petalCount(n)}$. Si el número de pétalos es impar, $n$ es ese número; si es par, $n$ es la mitad.`,
        r`n = ${n}`,
        { prompt: r`¿Cuántos pétalos tiene la rosa de la figura?`, answer: ans.num(petalCount(n)) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Mide hasta dónde llega la curva desde el polo: ese alcance máximo ayuda a fijar los coeficientes.`,
        r`|r|_{\text{máx}} = ${correct.R}`,
        { prompt: r`¿Cuál es la distancia máxima de la curva al origen?`, answer: ans.num(correct.R) },
      ),
    );
  }
  steps.push(
    step(
      fam === 'lemniscata'
        ? r`Coseno: los lazos van sobre el eje $x$. Seno: sobre las diagonales. Compara con la figura.`
        : r`Decide entre coseno y seno, y entre $+$ y $-$: el coseno hace la curva simétrica respecto al eje $x$ y el seno respecto al eje $y$; el signo $+$ la estira hacia el lado positivo y el $-$ hacia el negativo. Compara con la figura.`,
    ),
    step(r`La ecuación que corresponde es $${correct.tex}$.`),
  );

  return {
    variant: 'desde-grafica',
    statement: r`¿Cuál de estas ecuaciones corresponde a la curva de la figura?`,
    figure: curveFigure(correct),
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      r`Primero decide la familia (círculo, cardioide, caracol, rosa o lemniscata) y luego ajusta la orientación.`,
      r`Fíjate hacia qué lado se estira la curva y sobre qué eje es simétrica.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pétalos de una rosa                                            */
/* -------------------------------------------------------------------------- */

function petalos(rng: Rng, level: Level): Problem {
  const inverse = level === 3 && rng.bool();
  if (inverse) {
    // Dado el número de pétalos, hallar n: impar → n = p; múltiplo de 4 → n = p/2.
    const p = rng.pick([3, 5, 7, 9, 8, 12, 16, 20]);
    const n = p % 2 === 1 ? p : p / 2;
    const t: Trig = rng.pick(['cos', 'sin'] as const);
    const a = rng.int(2, 5);
    const c = mkRose(a, n, t);
    return {
      variant: 'petalos',
      statement: r`La rosa $r = ${a}${CMD[t]}\, n\theta$ (con $n$ entero, $n \ge 2$) tiene $${p}$ pétalos. ¿Cuánto vale $n$?`,
      answer: ans.num(n),
      seconds: 70,
      hints: [
        r`Si $n$ es impar hay $n$ pétalos; si $n$ es par hay $2n$.`,
        r`Un número de pétalos impar solo sale con $n$ impar. Un número par de pétalos viene de $n$ par (el doble).`,
      ],
      solution: [
        step(r`Recuerda la regla: con $n$ impar la rosa tiene $n$ pétalos y con $n$ par tiene $2n$.`),
        step(
          p % 2 === 1
            ? r`Como $${p}$ es impar, solo puede venir de un $n$ impar, y entonces el número de pétalos es $n$.`
            : r`Como $${p}$ es par, viene de un $n$ par, y entonces el número de pétalos es $2n = ${p}$.`,
          p % 2 === 1 ? r`n = ${p}` : r`2n = ${p}`,
          { prompt: p % 2 === 1 ? r`¿Cuánto vale $n$?` : r`¿Cuánto vale $n$ si $2n = ${p}$?`, answer: ans.num(n) },
        ),
        step(r`Comprueba: con $n = ${n}$ la rosa tiene ${petalCount(n)} pétalos.`, undefined, undefined, curveFigure(c)),
      ],
    };
  }
  const nMax = level === 1 ? 5 : level === 2 ? 7 : 9;
  const n = rng.int(2, nMax);
  const t: Trig = rng.pick(['cos', 'sin'] as const);
  const a = rng.int(2, 6);
  const p = petalCount(n);
  const c = mkRose(a, n, t);
  const showFig = n <= 5;
  return {
    variant: 'petalos',
    statement: r`¿Cuántos pétalos tiene la rosa $${c.tex}$?`,
    answer: ans.num(p),
    seconds: 40,
    hints: [
      r`Mira el número $n$ que multiplica a $\theta$ y si es par o impar.`,
      r`Con $n$ impar hay $n$ pétalos; con $n$ par hay $2n$.`,
    ],
    solution: [
      step(r`Identifica $n$, el número que multiplica a $\theta$ dentro del ${t === 'cos' ? 'coseno' : 'seno'}.`, r`n = ${n}`),
      step(
        n % 2 === 1
          ? r`Como $n$ es impar, el número de pétalos es $n$.`
          : r`Como $n$ es par, el número de pétalos es $2n$.`,
        n % 2 === 1 ? r`${n}\ \text{pétalos}` : r`2n = 2\cdot ${n} = ${2 * n}`,
        { prompt: r`¿Cuántos pétalos tiene?`, answer: ans.num(p) },
        showFig ? curveFigure(c) : undefined,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: alcance máximo desde el polo                                   */
/* -------------------------------------------------------------------------- */

function alcance(rng: Rng, level: Level): Problem {
  const pool: Family[] = level === 1 ? ['circulo', 'rosa'] : level === 2 ? ['circulo', 'cardioide', 'caracol', 'rosa'] : ['caracol', 'cardioide', 'rosa', 'lemniscata'];
  const fam = rng.pick(pool);
  const c = makeCurve(rng, fam, level);
  const steps: SolutionStep[] = [];
  const R = c.R;
  if (c.family === 'circulo') {
    if (c.t === undefined) {
      steps.push(
        step(r`En $r = a$ todos los puntos están a la misma distancia $|a|$ del polo.`, c.tex),
        step(r`El alcance máximo es el radio.`, r`|r|_{\text{máx}} = ${R}`, { prompt: r`¿Cuál es el alcance máximo?`, answer: ans.num(R) }),
      );
    } else {
      steps.push(
        step(r`Como $|${c.t === 'cos' ? r`\cos\theta` : r`\sen\theta`}| \le 1$, el valor de $|r|$ nunca supera $|a|$, y llega a $|a|$ cuando la función trigonométrica vale $\pm 1$.`, r`|r| \le |${c.a}| = ${R}`),
        step(r`El alcance máximo (el diámetro del círculo) es $|a|$.`, r`|r|_{\text{máx}} = ${R}`, { prompt: r`¿Cuál es el alcance máximo?`, answer: ans.num(R) }),
      );
    }
  } else if (c.family === 'cardioide' || c.family === 'caracol') {
    const a = c.a ?? 0;
    const b = c.b ?? 0;
    if (c.factor) {
      steps.push(
        step(r`Desarrolla el paréntesis para ver $a$ y $b$ en $r = a \pm b\,${c.t === 'cos' ? r`\cos\theta` : r`\sen\theta`}$.`, r`r = ${fmt.terms([[a, ''], [c.factor.s * b, trigTex(c.t ?? 'cos')]])}`),
      );
    }
    steps.push(
      step(
        r`Como $${c.t === 'cos' ? r`\cos\theta` : r`\sen\theta`}$ va de $-1$ a $1$, el término con $b$ aporta como máximo $b$, y lo hace en el mismo sentido que $a$ para un ángulo adecuado. Entonces, con $a, b > 0$, $|r|$ llega a lo más a $a + b$.`,
        r`|r|_{\text{máx}} = ${a} + ${b}`,
        { prompt: r`La curva es de la forma $r = a \pm b\,${c.t === 'cos' ? r`\cos\theta` : r`\sen\theta`}$ con $a, b > 0$. ¿Cuánto vale $a + b$?`, answer: ans.num(R) },
      ),
      step(r`El alcance máximo es $${R}$.${a < b ? ' (El lazo interior es más pequeño y no llega tan lejos.)' : ''}`, r`|r|_{\text{máx}} = ${R}`),
    );
  } else if (c.family === 'rosa') {
    const a = c.a ?? 2;
    steps.push(
      step(r`Como el coseno y el seno van de $-1$ a $1$, $|r| \le |a|$, y se alcanza en el centro de cada pétalo.`, r`|r| \le ${a}`),
      step(r`Cada pétalo llega a $|a|$, así que el alcance máximo es $${R}$.`, r`|r|_{\text{máx}} = ${R}`, { prompt: r`¿Cuál es el alcance máximo?`, answer: ans.num(R) }),
    );
  } else {
    const k = c.a ?? 2;
    steps.push(
      step(r`Como el coseno y el seno van de $-1$ a $1$, $r^2 \le ${k * k}$.`, r`r^{2} \le ${k * k}`),
      step(r`Toma la raíz cuadrada: $|r| \le \sqrt{${k * k}}$.`, r`|r|_{\text{máx}} = \sqrt{${k * k}} = ${k}`, { prompt: r`¿Cuánto vale $\sqrt{${k * k}}$?`, answer: ans.num(k) }),
    );
  }
  steps[steps.length - 1] = { ...steps[steps.length - 1]!, figure: curveFigure(c) };

  return {
    variant: 'alcance',
    statement: r`¿Cuál es la distancia máxima entre un punto de la curva $${c.tex}$ y el origen?`,
    answer: ans.num(R),
    seconds: 60,
    hints: [
      r`El seno y el coseno nunca son mayores que $1$ ni menores que $-1$: ¿cuándo se hace $|r|$ lo más grande posible?`,
      c.family === 'lemniscata' ? r`Aquí es $r^2$ lo que está acotada: toma la raíz cuadrada al final.` : r`Sustituye el valor de la función trigonométrica que da el mayor $|r|$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/graficas-polares',

  lesson: {
    intro: r`En polares, la forma de una curva se reconoce desde la ecuación. Las familias más comunes son los **círculos** ($r = a$, $r = a\cos\theta$, $r = a\sen\theta$), los **caracoles** y **cardioides** ($r = a \pm b\cos\theta$ o con seno), las **rosas** ($r = a\cos n\theta$ o con seno) y las **lemniscatas** ($r^2 = a^2\cos 2\theta$ o con seno). Reconocerlas te ahorra tabular decenas de puntos.`,

    visual: {
      text: r`Cada familia tiene una «firma» en la ecuación y una forma en la figura. En los **círculos** (primera figura) no hay sumas: \azul{$r = 3\cos\theta$} se apoya sobre el eje $x$ y \rojo{$r = 3\sen\theta$} sobre el eje $y$. En los **caracoles** (segunda figura) hay una constante más un múltiplo de coseno o seno: si los dos números son iguales, como en la \azul{cardioide $r = 2 + 2\cos\theta$}, aparece una punta en el polo; si $a < b$, como en el \rojo{caracol $r = 1 + 2\cos\theta$}, aparece un lazo interior.

La **rosa** \verde{$r = 3\cos 2\theta$} tiene $2n = 4$ pétalos porque $n = 2$ es par, y la **lemniscata** \morado{$r^2 = 9\cos 2\theta$} es un ocho acostado con dos lazos. En círculos y caracoles, el coseno estira la curva a lo largo del eje horizontal y el seno a lo largo del vertical.`,
      figures: [
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-4.5, 4.5],
            equalAspect: true,
            polar: [
              { r: '3*cos(theta)', theta: [0, TWO_PI], color: 'azul' },
              { r: '3*sin(theta)', theta: [0, TWO_PI], color: 'rojo' },
            ],
            alt: 'Dos círculos que pasan por el origen: uno azul apoyado a la derecha sobre el eje horizontal y uno rojo apoyado arriba sobre el eje vertical.',
          }),
          caption: r`\azul{$r = 3\cos\theta$} y \rojo{$r = 3\sen\theta$}: círculos de diámetro $3$ que pasan por el polo.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-5, 5],
            equalAspect: true,
            polar: [
              { r: '2 + 2*cos(theta)', theta: [0, TWO_PI], color: 'azul' },
              { r: '1 + 2*cos(theta)', theta: [0, TWO_PI], color: 'rojo' },
            ],
            alt: 'Una cardioide azul con forma de corazón con la punta en el origen, y un caracol rojo con un pequeño lazo interior.',
          }),
          caption: r`\azul{Cardioide} ($a = b$) y \rojo{caracol con lazo} ($a < b$).`,
        },
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-4.5, 4.5],
            equalAspect: true,
            polar: [{ r: '3*cos(2*theta)', theta: [0, TWO_PI], color: 'verde' }],
            alt: 'Una rosa verde de cuatro pétalos que apuntan hacia la derecha, arriba, la izquierda y abajo.',
          }),
          caption: r`\verde{$r = 3\cos 2\theta$}: rosa de $4$ pétalos, cada uno de largo $3$.`,
        },
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-4.5, 4.5],
            equalAspect: true,
            polar: [
              { r: '3*sqrt(cos(2*theta))', theta: [0, TWO_PI], color: 'morado' },
              { r: '-3*sqrt(cos(2*theta))', theta: [0, TWO_PI], color: 'morado' },
            ],
            alt: 'Una lemniscata morada con forma de ocho acostado, con dos lazos a la izquierda y a la derecha del origen.',
          }),
          caption: r`\morado{$r^2 = 9\cos 2\theta$}: lemniscata con alcance $3$.`,
        },
      ],
    },

    auditory: {
      script:
        'Las curvas polares se reconocen por su ecuación, igual que reconoces una cara por sus rasgos. ' +
        'Si la ecuación es solo erre igual a un número, o un número por coseno o seno de theta, es un círculo. ' +
        'Si es un número más o menos otro número por coseno o seno de theta, es un caracol; y cuando los dos números son iguales, el caracol se vuelve una cardioide, que parece un corazón con una punta en el origen. ' +
        'Si theta aparece multiplicada por un entero dentro del coseno o del seno, es una rosa: con un entero impar tiene ese mismo número de pétalos, y con un entero par tiene el doble. ' +
        'Y si erre está elevada al cuadrado y adentro hay un ángulo doble, es una lemniscata, que parece un ocho acostado. ' +
        'Una última pista: en círculos y caracoles, el coseno estira la curva a lo largo del eje horizontal, y el seno, a lo largo del vertical.',
      mnemonic: 'Constante más trig: caracol. Theta con número: rosa. Erre al cuadrado: ocho acostado.',
      selfTalk: 'Sin mirar, explica en voz alta cómo distinguirías una cardioide de un caracol con lazo solo viendo la ecuación.',
    },

    reading: {
      text: r`**Familias principales** (con $a, b > 0$ salvo que se indique).

- **Círculos.** $r = a$: centro en el polo y radio $a$. $r = a\cos\theta$: diámetro $|a|$, centro $\left(\frac{a}{2}, 0\right)$. $r = a\sen\theta$: diámetro $|a|$, centro $\left(0, \frac{a}{2}\right)$.
- **Caracoles.** $r = a \pm b\cos\theta$ o $r = a \pm b\sen\theta$. Si $a = b$ es una **cardioide** (con una punta en el polo). Si $a < b$ tiene lazo interior; si $b < a < 2b$ tiene un hoyuelo; si $a \ge 2b$ es convexo. El alcance máximo es $a + b$.
- **Rosas.** $r = a\cos n\theta$ o $r = a\sen n\theta$, con $n \ge 2$ entero: tiene $n$ pétalos si $n$ es impar y $2n$ si $n$ es par. Cada pétalo mide $|a|$ de largo.
- **Lemniscatas.** $r^2 = a^2\cos 2\theta$ (lazos sobre el eje $x$) y $r^2 = a^2\sen 2\theta$ (lazos sobre las diagonales). Alcance máximo $|a|$.

**Procedimiento para reconocer una ecuación.**

1. Si aparece $r^2$ y un ángulo doble, es una lemniscata.
2. Si $\theta$ está multiplicada por un entero $n \ge 2$ dentro de la función trigonométrica, es una rosa.
3. Si hay una constante más o menos un múltiplo de coseno o seno, es un caracol (cardioide si $a = b$).
4. Si solo hay una constante o un múltiplo de coseno o seno, es un círculo.

**Notas.**

- En círculos y caracoles, el coseno da simetría respecto al eje polar ($x$); el seno, respecto al eje $y$.
- El signo de $b$ decide hacia dónde se estira: con $+\cos$ hacia la derecha, con $-\cos$ hacia la izquierda; con $+\sen$ hacia arriba y con $-\sen$ hacia abajo.
- Una $r$ negativa se dibuja al otro lado del polo; por eso algunas curvas se trazan completas al recorrer $\theta$ de $0$ a $2\pi$.`,
      terms: [
        { term: 'Cardioide', def: r`Caracol con $a = b$: curva en forma de corazón con una punta en el polo.` },
        { term: 'Caracol (limaçon)', def: r`Curva $r = a \pm b\cos\theta$ o $r = a \pm b\sen\theta$.` },
        { term: 'Rosa', def: r`Curva $r = a\cos n\theta$ o $r = a\sen n\theta$, con forma de flor de pétalos.` },
        { term: 'Lemniscata', def: r`Curva $r^2 = a^2\cos 2\theta$ o $r^2 = a^2\sen 2\theta$, con forma de ocho.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ de la curva $r = a + b\cos\theta$. **Predice antes de mover:** si pones $a = b$, ¿qué curva saldrá? Compruébalo. Luego haz que $a$ sea menor que $b$ y busca el lazo interior; después sube $a$ hasta que el lazo desaparezca y vuelva un hoyuelo, y luego sigue subiéndola hasta que el hoyuelo desaparezca. Anota cuánto vale $\frac{a}{b}$ (primera lectura) justo en cada cambio y arma tu propia regla de $\frac{a}{b}$ para cada tipo de caracol.`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: 0.5, max: 4, step: 0.5, value: 2 },
          { name: 'b', label: r`b`, min: 0.5, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-9, 9],
          equalAspect: true,
          polar: [{ r: 'a + b*cos(theta)', theta: [0, TWO_PI], color: 'azul' }],
          alt: 'Caracol azul r igual a a más b coseno de theta, que cambia de forma según los deslizadores a y b.',
        }),
        readouts: [
          { label: r`Cociente $\frac{a}{b}$`, expr: 'a/b', decimals: 2 },
          { label: r`Alcance máximo $a + b$`, expr: 'a + b', decimals: 1 },
        ],
        prompt: r`Con $\frac{a}{b} < 1$ hay lazo interior; con $\frac{a}{b} = 1$ es una cardioide; entre $1$ y $2$ hay un hoyuelo; desde $2$ la curva es convexa.`,
      },
    },

    formulas: [
      r`r = a \pm b\cos\theta \quad\text{o}\quad r = a \pm b\sen\theta \qquad (a = b:\ \text{cardioide})`,
      r`r = a\cos n\theta \quad\text{o}\quad r = a\sen n\theta \qquad (n \text{ impar: } n \text{ pétalos};\ n \text{ par: } 2n)`,
      r`r^2 = a^2\cos 2\theta \quad\text{o}\quad r^2 = a^2\sen 2\theta`,
      r`r = a\cos\theta \quad\text{o}\quad r = a\sen\theta \quad\text{(círculos de diámetro } |a|\text{)}`,
    ],

    mistakes: [
      {
        wrong: r`$r = 4\cos\theta$ es un círculo de radio $4$ con centro en el origen`,
        right: r`Es un círculo de radio $2$ con centro en $(2, 0)$`,
        why: r`Solo $r = 4$ (sin trigonométrica) está centrado en el polo y tiene radio $4$. En $r = a\cos\theta$ el número $a$ es el diámetro.`,
      },
      {
        wrong: r`$r = 2\cos 4\theta$ tiene $4$ pétalos`,
        right: r`Tiene $8$ pétalos`,
        why: r`Si $n$ es par la rosa tiene $2n$ pétalos; solo con $n$ impar el número de pétalos es $n$.`,
      },
      {
        wrong: r`$r = 1 + 3\cos\theta$ no tiene lazo porque $1 + 3 > 0$`,
        right: r`Sí tiene lazo interior porque $a < b$`,
        why: r`El lazo aparece cuando $r$ se vuelve negativa: aquí ocurre cuando $\cos\theta < -\frac{1}{3}$. Compara siempre $a$ con $b$: si $a < b$ hay lazo.`,
      },
    ],

    realWorld: r`Los micrófonos «cardioides» captan mejor el sonido de frente porque su patrón de captación tiene forma de cardioide, y los patrones de radiación de muchas antenas son rosas o círculos en coordenadas polares.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'petalos':
        return petalos(rng, level);
      case 'alcance':
        return alcance(rng, level);
      default:
        return clasificar(rng, level);
    }
  },
});
