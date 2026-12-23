/**
 * Funciones racionales como series de potencias, a partir de la serie geométrica
 * 1/(1 − u) = Σ uⁿ para |u| < 1.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { basePow, basePowEx, fr, geoTerms, termsEx, termsTex, type PTerm } from './_series-potencias-a';

const VARIANTS = ['primeros-terminos', 'termino-general', 'intervalo', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  La función: a·x^k / (c − b·x^m), o bien a / (C − x) desarrollada en x0      */
/* -------------------------------------------------------------------------- */

interface Fn {
  /** Centro del desarrollo. */
  x0: number;
  k: number;
  m: number;
  /** Primer coeficiente A y razón ρ (la serie es Σ A ρⁿ (x − x0)^(k + m n)). */
  A: Frac;
  rho: Frac;
  /** Radio de convergencia. */
  R: Frac;
  /** Parámetros de la fracción mostrada. */
  a: number;
  b: number;
  c: number;
  /** f en LaTeX y en sintaxis del motor. */
  tex: string;
  ex: string;
  /** Denominador d = C − x0 (solo si x0 ≠ 0). */
  d: number;
}

const xk = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const xkEx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^${k}`);

function buildStandard(a: number, k: number, c: number, b: number, m: number, R: Frac): Fn {
  const num = fmt.coef(a, xk(k));
  const den = fmt.terms([[c, ''], [-b, xk(m)]]);
  return {
    x0: 0, k, m, a, b, c, d: 0, R,
    A: fr(a, c),
    rho: fr(b, c),
    tex: r`\frac{${num}}{${den}}`,
    ex: `(${ex.coef(a, xkEx(k))})/(${ex.terms([[c, ''], [-b, xkEx(m)]])})`,
  };
}

function buildCentered(a: number, C: number, x0: number): Fn {
  const d = C - x0;
  return {
    x0, k: 0, m: 1, a, b: 1, c: d, d,
    A: fr(a, d),
    rho: fr(1, d),
    R: fr(Math.abs(d)),
    tex: r`\frac{${a}}{${fmt.terms([[C, ''], [-1, 'x']])}}`,
    ex: `(${a})/(${ex.terms([[C, ''], [-1, 'x']])})`,
  };
}


/** Elige la función según el nivel. `multOfC`: el primer coeficiente es entero (a múltiplo de c). */
function pickFn(rng: Rng, level: Level, opts: { allowCenter?: boolean; multOfC?: boolean } = {}): Fn {
  if (level === 3 && opts.allowCenter && rng.bool(0.35)) {
    for (let i = 0; i < 100; i++) {
      const x0 = rng.intNZ(-4, 4);
      const C = rng.int(1, 5);
      if (Math.abs(C - x0) < 2) continue;
      return buildCentered(rng.intNZ(-4, 4), C, x0);
    }
  }
  for (let i = 0; i < 200; i++) {
    let m = 1;
    let c = 1;
    let b = rng.intNZ(-3, 3);
    let k = 0;
    let R: Frac;
    if (level === 1) {
      b = rng.intNZ(-3, 3);
    } else if (level === 2) {
      c = rng.int(1, 5);
      b = rng.intNZ(-4, 4);
      k = rng.pick([0, 0, 1, 2]);
    } else {
      m = rng.pick([1, 2]);
      k = rng.pick([0, 1, 2, 3]);
      if (m === 1) {
        c = rng.int(1, 6);
        b = rng.intNZ(-5, 5);
      } else {
        const num = rng.int(1, 5);
        const den = rng.int(1, 3);
        if (gcd(num, den) !== 1) continue;
        c = num * num;
        b = rng.sign() * den * den;
      }
    }
    if (m === 1 && gcd(Math.abs(b), c) !== 1) continue;
    if (m === 1 && c === 1 && Math.abs(b) === 1 && level > 1 && rng.bool(0.7)) continue;
    R = m === 1 ? fr(c, Math.abs(b)) : fr(Math.sqrt(c), Math.sqrt(Math.abs(b)));
    const a0 = rng.intNZ(-4, 4);
    const a = opts.multOfC ? a0 * c : a0;
    return buildStandard(a, k, c, b, m, R);
  }
  return buildStandard(1, 0, 1, 2, 1, fr(1, 2));
}

/** u = ρ (x − x0)^m en LaTeX. */
const uTex = (f: Fn): string => fmt.coef(f.rho, basePow(f.x0, f.m));
/** `1 - u` bien escrito. */
const oneMinusU = (f: Fn): string => {
  const u = uTex(f);
  return f.rho.sign() < 0 ? `1 - \\left(${u}\\right)` : `1 - ${u}`;
};

/** Exponente de x en el término general: n + k, 2n + k… */
const expTex = (f: Fn): string => {
  const n = f.m === 1 ? 'n' : `${f.m}n`;
  return f.k === 0 ? n : `${n}+${f.k}`;
};

/** ρⁿ en LaTeX (sin paréntesis si es entero positivo; omitido si ρ = 1). */
const rhoPow = (rho: Frac): string => {
  if (rho.equals(1)) return '';
  if (rho.isInt() && rho.sign() > 0) return `${rho.n}^{n}`;
  return `\\left(${fmt.num(rho)}\\right)^{n}`;
};

/** Término general a_n en LaTeX (sin incluir el signo de suma). */
function generalTermTex(f: Fn): string {
  const base = f.x0 === 0 ? 'x' : `(${baseTexSimple(f.x0)})`;
  const power = `${base}^{${f.x0 === 0 ? expTex(f) : 'n'}}`;
  return fmt.coef(f.A, `${rhoPow(f.rho)}${power}`);
}

/** Término general en sintaxis del motor. */
function generalTermEx(f: Fn): string {
  const exp = f.m === 1 ? (f.k === 0 ? 'n' : `n+${f.k}`) : f.k === 0 ? `${f.m}n` : `${f.m}n+${f.k}`;
  const pieces: string[] = [];
  const neg = f.A.equals(-1);
  if (!neg && !f.A.equals(1)) pieces.push(f.A.isInt() ? `${f.A.n}` : `(${f.A.toExpr()})`);
  if (!f.rho.equals(1)) pieces.push(f.rho.isInt() && f.rho.sign() > 0 ? `${f.rho.n}^n` : `(${f.rho.toExpr()})^n`);
  pieces.push(exp === 'n' ? 'x^n' : `x^(${exp})`);
  return (neg ? '-' : '') + pieces.join('*');
}

/** Primeros cuatro términos no nulos. */
const four = (f: Fn): PTerm[] => geoTerms(f.A, f.rho, f.k, f.m, 4);

const fStatement = (f: Fn): string => r`f(x) = ${f.tex}`;

/** Pasos comunes: llevar la función a la forma A·x^k/(1 − u) y aplicar la serie geométrica. */
function commonSteps(f: Fn): ReturnType<typeof step>[] {
  const out: ReturnType<typeof step>[] = [];
  const uWord = r`$u = ${uTex(f)}$`;
  if (f.x0 !== 0) {
    const C = f.d + f.x0;
    out.push(
      step(
        r`El desarrollo es en potencias de $${baseTexSimple(f.x0)}$: llama $t = ${baseTexSimple(f.x0)}$, de modo que $x = t ${fmt.signed(f.x0)}$, y reescribe el denominador: $${C} - x = ${C} - (t ${fmt.signed(f.x0)}) = ${f.d} - t$.`,
        r`f(x) = \frac{${f.a}}{${f.d} - t}`,
        { prompt: r`Si $t = ${baseTexSimple(f.x0)}$, el denominador $${C} - x$ queda como un número menos $t$. ¿Cuál es ese número, $${C} - ${fmt.paren(f.x0)}$?`, answer: ans.num(f.d) },
      ),
      step(
        r`Para usar la serie geométrica el denominador debe empezar en $1$: factoriza $${f.d}$.`,
        r`f(x) = \frac{${f.a}}{${f.d}} \cdot \frac{1}{${oneMinusU(f)}}`,
      ),
    );
  } else if (f.c !== 1) {
    out.push(
      step(
        r`Para usar la serie geométrica el denominador debe empezar en $1$: factoriza $${f.c}$ y reconoce $u$.`,
        r`${fmt.terms([[f.c, ''], [-f.b, xk(f.m)]])} = ${f.c}\left(${oneMinusU(f)}\right)`,
        { prompt: r`Al escribir $${fmt.terms([[f.c, ''], [-f.b, xk(f.m)]])}$ como $${f.c}\left(1 - u\right)$, ¿cuál es el coeficiente de $${xk(f.m)}$ dentro de $u$? (escríbelo como fracción simplificada)`, answer: ans.frac(f.rho) },
      ),
      step(
        r`Saca el factor $\frac{1}{${f.c}}$ y deja el cociente en la forma $\frac{1}{1-u}$.`,
        r`f(x) = \frac{${fmt.coef(f.a, xk(f.k))}}{${f.c}} \cdot \frac{1}{${oneMinusU(f)}}`,
      ),
    );
  } else {
    out.push(
      step(
        r`El denominador ya tiene la forma $1 - u$, con ${uWord}. Separa el numerador del cociente $\frac{1}{1-u}$.`,
        r`f(x) = ${fmt.coef(f.a, xk(f.k)) || '1'} \cdot \frac{1}{${oneMinusU(f)}}`,
      ),
    );
  }
  out.push(
    step(
      r`Aplica la serie geométrica $\frac{1}{1-u} = \sum_{n=0}^{\infty} u^{n}$ (válida si $|u| < 1$), con ${uWord}.`,
      r`\frac{1}{${oneMinusU(f)}} = \sum_{n=0}^{\infty} \left(${uTex(f)}\right)^{n}`,
    ),
  );
  return out;
}

const baseTexSimple = (x0: number): string => `x ${fmt.signed(-x0)}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: primeros términos                                              */
/* -------------------------------------------------------------------------- */

function primerosTerminos(rng: Rng, level: Level): Problem {
  const f = pickFn(rng, level, { allowCenter: true });
  const terms = four(f);
  const deg = f.k + 3 * f.m;
  const centered = f.x0 !== 0;
  const coef2 = terms[2]!.c;
  return {
    variant: 'primeros-terminos',
    statement: centered
      ? r`Representa $${fStatement(f)}$ como una serie de potencias de $(${baseTexSimple(f.x0)})$ a partir de la serie geométrica. Escribe los primeros cuatro términos (de grado $0$ a $3$ en $(${baseTexSimple(f.x0)})$), sin los puntos suspensivos.`
      : r`Representa $${fStatement(f)}$ como una serie de potencias de $x$ a partir de la serie geométrica. Escribe los primeros cuatro términos distintos de cero, sin los puntos suspensivos.`,
    answer: centered ? ans.expr(termsEx(terms, f.x0)) : ans.expr(termsEx(terms), { form: 'expanded' }),
    oracle: { kind: 'taylor', f: f.ex, at: f.x0, degree: deg },
    seconds: 100,
    hints: [
      r`Lleva el denominador a la forma $1 - u$ y usa $\frac{1}{1-u} = 1 + u + u^{2} + u^{3} + \cdots$.`,
      r`Después multiplica cada término por lo que quedó afuera (el numerador y el factor que sacaste del denominador).`,
    ],
    solution: [
      ...commonSteps(f),
      step(
        r`Multiplica la serie por el factor de afuera, $${fmt.coef(f.A, xk(f.k))}$, y simplifica el término general.`,
        r`f(x) = \sum_{n=0}^{\infty} ${generalTermTex(f)}`,
        { prompt: r`En la serie de $f(x)$, ya multiplicada por el factor de afuera, ¿cuál es el coeficiente del término con $n = 2$?`, answer: ans.frac(coef2) },
      ),
      step(
        r`Sustituye $n = 0, 1, 2, 3$ para obtener los cuatro primeros términos.`,
        r`f(x) = ${termsTex(terms, f.x0)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: término general                                                */
/* -------------------------------------------------------------------------- */

function terminoGeneral(rng: Rng, level: Level): Problem {
  const f = pickFn(rng, level);
  return {
    variant: 'termino-general',
    statement: r`Escribe el término general $a_n$ de la serie $\sum_{n=0}^{\infty} a_n$ que representa a $${fStatement(f)}$ en potencias de $x$ (el índice empieza en $n = 0$). El término puede contener $x$ y $n$.`,
    answer: ans.expr(generalTermEx(f), { vars: ['x', 'n'] }),
    answerLatex: generalTermTex(f),
    seconds: 100,
    hints: [
      r`Escribe $f(x) = (\text{algo})\cdot\frac{1}{1-u}$ y recuerda que $\frac{1}{1-u} = \sum u^{n}$.`,
      r`El término general es el «algo» multiplicado por $u^{n}$: junta las potencias de $x$ en una sola.`,
    ],
    solution: [
      ...commonSteps(f),
      step(
        r`Multiplica por el factor de afuera, $${fmt.coef(f.A, xk(f.k))}$, y junta las potencias de $x$ en una sola.`,
        r`f(x) = \sum_{n=0}^{\infty} ${generalTermTex(f)}`,
        { prompt: r`En la serie de $f(x)$, ya multiplicada por el factor de afuera, ¿cuánto vale el coeficiente numérico del término (el número que multiplica a la potencia de $x$) cuando $n = 1$?`, answer: ans.frac(f.A.mul(f.rho)) },
      ),
      step(r`El término general es $a_n = ${generalTermTex(f)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: intervalo de validez                                           */
/* -------------------------------------------------------------------------- */

function intervalo(rng: Rng, level: Level): Problem {
  const f = pickFn(rng, level, { allowCenter: true });
  const lo = fr(f.x0).sub(f.R);
  const hi = fr(f.x0).add(f.R);
  const centered = f.x0 !== 0;
  const uAbs = centered ? r`\frac{|${baseTexSimple(f.x0)}|}{${Math.abs(f.d)}}` : r`\left|${uTex(f)}\right|`;
  const cond = centered
    ? r`|${baseTexSimple(f.x0)}| < ${Math.abs(f.d)}`
    : f.m === 1
      ? r`|x| < ${fmt.num(f.R)}`
      : r`x^{2} < ${fmt.num(f.R.mul(f.R))} \iff |x| < ${fmt.num(f.R)}`;
  const absRho = f.rho.abs();
  const solveText = centered
    ? r`Despeja: multiplica por $${Math.abs(f.d)}$.`
    : f.m === 1
      ? r`Despeja $|x|$: divide entre ${absRho.equals(1) ? '$1$' : r`$${fmt.num(absRho)}$`}.`
      : r`Como $x^{2} = |x|^{2}$, queda $|x|^{2} < ${fmt.num(f.R.mul(f.R))}$; saca raíz cuadrada.`;
  return {
    variant: 'intervalo',
    statement: r`La serie geométrica que representa a $${fStatement(f)}$ en potencias de ${centered ? r`$(${baseTexSimple(f.x0)})$` : '$x$'} converge solo en un intervalo. Hállalo y escríbelo en notación de intervalos.`,
    answer: ans.interval(ex.interval(lo, hi)),
    oracle: {
      kind: 'sign',
      expr: `1 - ((${f.rho.toExpr()})*${basePowEx(f.x0, f.m)})^2`,
      is: '>0',
    },
    seconds: 80,
    hints: [
      r`La serie geométrica $\sum u^{n}$ converge si y solo si $|u| < 1$. Identifica $u$ al llevar el denominador a la forma $1 - u$.`,
      r`Resuelve $|u| < 1$ para $x$; en los extremos $|u| = 1$ y la serie diverge, así que el intervalo es abierto.`,
    ],
    solution: [
      ...commonSteps(f).slice(0, -1),
      step(
        r`La serie geométrica $\sum u^{n}$ converge exactamente cuando $|u| < 1$. Aquí $u = ${uTex(f)}$.`,
        r`${uAbs} < 1`,
      ),
      step(
        r`${solveText}`,
        cond,
        { prompt: r`¿Cuál es el radio de convergencia?`, answer: ans.frac(f.R) },
      ),
      step(
        r`En los extremos $|u| = 1$ y los términos de la serie geométrica no tienden a $0$: diverge. El intervalo es abierto.`,
        fmt.interval(lo, hi),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la función                                           */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const f = pickFn(rng, level === 3 ? 3 : level, { multOfC: true });
  const terms = four(f);
  // La serie se muestra con A entero; la función se escribe con numerador a = A·c.
  const centeredOk = f.x0 === 0;
  void centeredOk;
  const ratio = fmt.coef(f.rho, xk(f.m));
  const second = terms[1]!;
  return {
    variant: 'reconocer',
    statement: r`Los primeros términos de una serie de potencias son $${termsTex(terms)}$. Cada término es el anterior multiplicado por una misma expresión. Escribe la función $f(x)$ que representa la serie para los valores de $x$ donde converge.`,
    answer: ans.expr(f.ex),
    answerLatex: r`f(x) = ${f.tex}`,
    seconds: 100,
    hints: [
      r`Divide el segundo término entre el primero: esa es la razón $r$ de la serie geométrica.`,
      r`Una serie geométrica con primer término $T$ y razón $r$ suma $\frac{T}{1 - r}$ (si $|r| < 1$).`,
    ],
    solution: [
      step(
        r`Comprueba que es geométrica: el segundo término entre el primero da la razón $r$ (y el tercero entre el segundo da lo mismo).`,
        fmt.terms([[terms[0]!.c, xk(terms[0]!.deg)]]) === '1'
          ? r`r = ${ratio}`
          : r`r = \frac{${fmt.terms([[second.c, xk(second.deg)]])}}{${fmt.terms([[terms[0]!.c, xk(terms[0]!.deg)]])}} = ${ratio}`,
        { prompt: r`¿Cuál es el coeficiente numérico de la razón $r$? (el número que multiplica a $${xk(f.m)}$)`, answer: ans.frac(f.rho) },
      ),
      step(
        r`El primer término es $T = ${fmt.terms([[terms[0]!.c, xk(terms[0]!.deg)]])}$. La suma de una serie geométrica es $\frac{T}{1-r}$.`,
        r`f(x) = \frac{${fmt.terms([[terms[0]!.c, xk(terms[0]!.deg)]])}}{${oneMinusU(f)}}`,
      ),
      ...(f.c === 1
        ? []
        : [
            step(
              r`Para quitar las fracciones de adentro, multiplica numerador y denominador por $${f.c}$.`,
              r`f(x) = ${f.tex}`,
            ),
          ]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/funciones-como-series',

  lesson: {
    intro: r`La serie geométrica $\frac{1}{1-u} = 1 + u + u^{2} + \cdots$ (para $|u| < 1$) es el molde de casi todas las series de funciones racionales. Si escribes el denominador como $1$ menos algo, y ese «algo» es $u$, la función se convierte en una serie de potencias. La serie solo representa a la función donde converge: cuando $|u| < 1$.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{1}{1 + x^{2}}$. Para usar la serie geométrica la escribimos como $\frac{1}{1 - \azul{u}}$ con $\azul{u = -x^{2}}$, y entonces

$$\frac{1}{1 + x^{2}} = 1 + \azul{u} + \azul{u}^{2} + \azul{u}^{3} + \cdots = 1 - x^{2} + x^{4} - x^{6} + \cdots$$

Las sumas parciales (\verde{verde} y \naranja{naranja}) se pegan a la curva entre las rayas rojas, donde $|u| < 1$, es decir $|x| < 1$. Fuera de las rayas se disparan, aunque la curva azul sigue siendo perfectamente normal: la serie solo representa a la función donde converge. La tabla reúne los patrones más comunes.`,
      figures: [
        {
          figure: graph({
            x: [-2.2, 2.2],
            y: [-1, 3],
            fns: [
              { expr: '1/(1+x^2)', color: 'azul', label: r`\frac{1}{1+x^{2}}` },
              { expr: '1 - x^2 + x^4', color: 'verde' },
              { expr: '1 - x^2 + x^4 - x^6 + x^8', color: 'naranja' },
            ],
            vlines: [
              { at: -1, color: 'rojo', dashed: true },
              { at: 1, color: 'rojo', dashed: true },
            ],
            alt: `Curva azul en forma de campana, uno entre uno más equis al cuadrado, y dos polinomios, verde y naranja, que se pegan a la curva entre las rayas rojas de menos uno y uno y se disparan fuera de ellas.`,
          }),
          caption: r`Entre $-1$ y $1$, $|u| = x^{2} < 1$ y las sumas parciales se pegan a la curva; fuera, la serie diverge.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`\azul{$u$}`, r`Serie`, r`Converge si`],
            rows: [
              [r`$\frac{1}{1-x}$`, r`\azul{$x$}`, r`$1 + x + x^{2} + \cdots$`, r`$|x| < 1$`],
              [r`$\frac{3}{1-2x}$`, r`\azul{$2x$}`, r`$3 + 6x + 12x^{2} + \cdots$`, r`$|x| < \frac{1}{2}$`],
              [r`$\frac{1}{1+x}$`, r`\azul{$-x$}`, r`$1 - x + x^{2} - \cdots$`, r`$|x| < 1$`],
              [r`$\frac{x}{1-x}$`, r`\azul{$x$}`, r`$x + x^{2} + x^{3} + \cdots$`, r`$|x| < 1$`],
              [r`$\frac{1}{4 + x^{2}}$`, r`\azul{$-\frac{x^{2}}{4}$}`, r`$\frac{1}{4} - \frac{x^{2}}{16} + \cdots$`, r`$|x| < 2$`],
            ],
            alt: `Tabla con cinco funciones racionales, la expresión u que se identifica en cada una, los primeros términos de su serie y la condición de convergencia.`,
          }),
          caption: r`En cada fila, lo que aparece en \azul{azul} es el $u$ de $\frac{1}{1-u}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay una serie que debes tener siempre a la mano: la serie geométrica. Dice que uno entre uno menos algo es igual a uno, más ese algo, más ese algo al cuadrado, más ese algo al cubo, y así sin parar, siempre que ese algo, en valor absoluto, sea menor que uno. ' +
        'Con esta receta puedes convertir en serie casi cualquier fracción. Primero haces que el denominador empiece con un uno: si empieza con un dos, sacas el dos como factor y divides todo entre dos. ' +
        'Después miras qué es lo que se resta al uno: ese es tu algo. Por ejemplo, uno entre uno más equis al cuadrado es uno entre uno menos menos equis al cuadrado, así que tu algo es menos equis al cuadrado. ' +
        'Lo elevas a cada potencia, y listo. Si hay algo multiplicando afuera, lo distribuyes. ' +
        'Y no olvides el último paso: la serie solo vale mientras tu algo, en valor absoluto, sea menor que uno.',
      mnemonic: 'El denominador debe empezar en uno: uno menos algo.',
      selfTalk: '¿Cómo conviertes uno entre dos menos equis en una serie? Explica en voz alta qué factor sacas y cuál es la razón.',
    },

    reading: {
      text: r`**Teorema (serie geométrica).** Si $|u| < 1$, entonces
$$\frac{1}{1-u} = \sum_{n=0}^{\infty} u^{n} = 1 + u + u^{2} + u^{3} + \cdots$$
y la serie diverge si $|u| \ge 1$.

**Procedimiento** para desarrollar una función racional $f$ en potencias de $x$ (o de $x - x_0$):

1. Lleva el denominador a la forma $1 - u$: saca como factor el término constante del denominador. Por ejemplo, $\frac{a}{c - bx} = \frac{a}{c}\cdot\frac{1}{1 - \frac{b}{c}x}$ (con $c \neq 0$).
2. Identifica $u$ (puede ser $bx$, $-x$, $x^{2}$, $\frac{x - x_0}{d}$, …).
3. Sustituye en $\sum u^{n}$ y multiplica por los factores que quedaron afuera.
4. Simplifica el término general juntando las potencias de $x$.
5. Resuelve $|u| < 1$ para hallar el intervalo donde la serie representa a $f$.

**Resultados útiles.** Para $c \neq 0$:
$$\frac{a}{c - bx} = \sum_{n=0}^{\infty} \frac{a\,b^{n}}{c^{n+1}}\,x^{n}, \qquad |x| < \left|\frac{c}{b}\right|.$$

**Notas.** Multiplicar por $x^{k}$ solo desplaza los exponentes. Si $u = -x$, los signos alternan. Si $u$ contiene $x^{2}$, solo aparecen potencias pares. La serie representa a $f$ únicamente donde converge, aunque $f$ esté definida en más puntos.`,
      terms: [
        { term: 'Serie geométrica', def: r`La serie $\sum_{n=0}^{\infty} u^{n}$, que converge a $\frac{1}{1-u}$ cuando $|u| < 1$.` },
        { term: 'Razón', def: r`El número (o expresión) $u$ por el que se multiplica cada término para obtener el siguiente.` },
        { term: 'Término general', def: r`La expresión $a_n$ que da el término de lugar $n$ de la serie $\sum a_n$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ para estudiar $f(x) = \frac{a}{1 - bx}$. **Predice** primero: ¿qué coeficiente tendrá $x^{2}$ cuando $a = 2$ y $b = 2$? Comprueba con la lectura. Luego haz esto: 1) con $b = 2$, busca entre qué rayas rojas la suma parcial naranja se pega a la curva azul; 2) cambia $b$ y mide cómo se mueven las rayas; 3) escribe una regla que relacione $b$ con la posición de las rayas, y otra que relacione $a$ y $b$ con el coeficiente de $x^{2}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-6, 10],
          fns: [
            { expr: 'a/(1-b*x)', color: 'azul' },
            { expr: 'a*(1 + b*x + (b*x)^2 + (b*x)^3 + (b*x)^4)', color: 'naranja' },
          ],
          vlines: [
            { at: '1/b', color: 'rojo', dashed: true },
            { at: '-1/b', color: 'rojo', dashed: true },
          ],
          alt: `Curva azul con una asíntota vertical, un polinomio naranja que la aproxima cerca del origen y dos rayas rojas simétricas que marcan donde la serie deja de converger.`,
        }),
        readouts: [
          { label: r`Primer término $a$`, expr: 'a', decimals: 1 },
          { label: r`Coeficiente de $x^{2}$`, expr: 'a*b^2', decimals: 2 },
          { label: r`Radio de convergencia $\frac{1}{b}$`, expr: '1/b', decimals: 2 },
        ],
        prompt: r`La suma parcial \naranja{naranja} copia a la curva \azul{azul} solo entre las rayas rojas, donde $|bx| < 1$.`,
      },
    },

    formulas: [
      r`\frac{1}{1-u} = \sum_{n=0}^{\infty} u^{n}, \quad |u| < 1`,
      r`\frac{a}{c - bx} = \sum_{n=0}^{\infty} \frac{a\,b^{n}}{c^{n+1}}\,x^{n}, \quad |x| < \left|\frac{c}{b}\right|`,
      r`\frac{1}{1+u} = \sum_{n=0}^{\infty} (-1)^{n} u^{n}, \quad |u| < 1`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{1}{2 - x} = 1 + x + x^{2} + \cdots$`,
        right: r`$\frac{1}{2 - x} = \frac{1}{2}\cdot\frac{1}{1 - \frac{x}{2}} = \frac{1}{2} + \frac{x}{4} + \frac{x^{2}}{8} + \cdots$`,
        why: r`El molde exige $1 - u$ en el denominador. Si empieza con $2$, primero saca el $2$ como factor y divide todo entre $2$.`,
      },
      {
        wrong: r`$\frac{1}{1 + x^{2}} = 1 + x^{2} + x^{4} + \cdots$`,
        right: r`$\frac{1}{1 + x^{2}} = 1 - x^{2} + x^{4} - \cdots$`,
        why: r`$1 + x^{2} = 1 - (-x^{2})$, así que $u = -x^{2}$ y sus potencias alternan de signo. Escribe siempre «$1 - u$» y lee el valor de $u$ con su signo.`,
      },
      {
        wrong: r`$\frac{3}{1 - 2x}$ converge para $|x| < 1$.`,
        right: r`Converge para $|x| < \frac{1}{2}$.`,
        why: r`La condición es $|u| < 1$ y aquí $u = 2x$, así que $|2x| < 1$. No es $|x| < 1$ salvo cuando $u = x$.`,
      },
    ],

    realWorld: r`Los programas de cálculo y las calculadoras reemplazan funciones por sumas de potencias para poder evaluarlas con solo sumas y productos. La serie geométrica también está detrás de las fórmulas de interés compuesto, de las anualidades perpetuas y de los modelos de reflexiones sucesivas en óptica.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'termino-general':
        return terminoGeneral(rng, level);
      case 'intervalo':
        return intervalo(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return primerosTerminos(rng, level);
    }
  },
});
