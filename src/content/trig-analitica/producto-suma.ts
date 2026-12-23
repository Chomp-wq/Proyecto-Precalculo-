/**
 * Fórmulas de producto a suma y de suma a producto de senos y cosenos.
 * Variantes: completar la fórmula de producto a suma, completar la de suma a producto,
 * valores exactos con ángulos como 75° o 7π/12, y cocientes que se simplifican a una tangente.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, evaluate, Frac } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';
import { Alg, sinCosDeg } from './_trig-analitica-a';

const VARIANTS = ['producto-a-suma', 'suma-a-producto', 'valor-exacto', 'cociente'] as const;
type Variant = (typeof VARIANTS)[number];

type Fn = 'sen' | 'cos';
const FT: Record<Fn, string> = { sen: r`\sen`, cos: r`\cos` };
const FE: Record<Fn, string> = { sen: 'sin', cos: 'cos' };

/** Comprueba numéricamente (en el generador) que dos expresiones del motor coinciden. */
function assertSame(lhs: string, rhs: string, v: string): void {
  for (const t of [0.37, 1.1, 2.3]) {
    const a = evaluate(lhs, { [v]: t });
    const b = evaluate(rhs, { [v]: t });
    if (Math.abs(a - b) > 1e-9) throw new Error(`Identidad falsa: ${lhs} ≠ ${rhs} en ${v} = ${t}`);
  }
}

/* -------------------------------------------------------------------------- */
/*  Datos de las ocho fórmulas                                                 */
/* -------------------------------------------------------------------------- */

type PKind = 'sc' | 'cs' | 'cc' | 'ss';

/** Producto  f(a)·g(b) = k0·[F(a+b) ± F(a−b)]  (`minus`: el segundo término se resta). */
const PROD: Record<PKind, { f: Fn; g: Fn; F: Fn; minus: boolean; k0: Frac; book: string }> = {
  sc: {
    f: 'sen', g: 'cos', F: 'sen', minus: false, k0: Frac.of(1, 2),
    book: r`\sen a\,\cos b = \frac{1}{2}\left[\sen(a+b) + \sen(a-b)\right]`,
  },
  cs: {
    f: 'cos', g: 'sen', F: 'sen', minus: true, k0: Frac.of(1, 2),
    book: r`\cos a\,\sen b = \frac{1}{2}\left[\sen(a+b) - \sen(a-b)\right]`,
  },
  cc: {
    f: 'cos', g: 'cos', F: 'cos', minus: false, k0: Frac.of(1, 2),
    book: r`\cos a\,\cos b = \frac{1}{2}\left[\cos(a+b) + \cos(a-b)\right]`,
  },
  ss: {
    f: 'sen', g: 'sen', F: 'cos', minus: true, k0: Frac.of(-1, 2),
    book: r`\sen a\,\sen b = \frac{1}{2}\left[\cos(a-b) - \cos(a+b)\right]`,
  },
};

type SKind = 'ss+' | 'ss-' | 'cc+' | 'cc-';

/** Suma  f(u) ± f(v) = k·F(A)·G(B)  con A = (u+v)/2 y B = (u−v)/2. */
const SUMF: Record<SKind, { f: Fn; minus: boolean; F: Fn; G: Fn; k: number; book: string }> = {
  'ss+': {
    f: 'sen', minus: false, F: 'sen', G: 'cos', k: 2,
    book: r`\sen u + \sen v = 2\,\sen\frac{u+v}{2}\,\cos\frac{u-v}{2}`,
  },
  'ss-': {
    f: 'sen', minus: true, F: 'cos', G: 'sen', k: 2,
    book: r`\sen u - \sen v = 2\,\cos\frac{u+v}{2}\,\sen\frac{u-v}{2}`,
  },
  'cc+': {
    f: 'cos', minus: false, F: 'cos', G: 'cos', k: 2,
    book: r`\cos u + \cos v = 2\,\cos\frac{u+v}{2}\,\cos\frac{u-v}{2}`,
  },
  'cc-': {
    f: 'cos', minus: true, F: 'sen', G: 'sen', k: -2,
    book: r`\cos u - \cos v = -2\,\sen\frac{u+v}{2}\,\sen\frac{u-v}{2}`,
  },
};

const pm = (minus: boolean): string => (minus ? '-' : '+');

/** Argumento en coeficiente·variable: `5x`, `x`, `\frac{7}{2}x`. */
const angT = (c: Frac | number, v: string): string => fmt.coef(c, v);
const angE = (c: Frac | number, v: string): string => ex.coef(c, v);

/* -------------------------------------------------------------------------- */
/*  Variante 1: producto a suma (completar la fórmula)                          */
/* -------------------------------------------------------------------------- */

function productoASuma(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['sc', 'cs', 'cc', 'ss'] as const);
  const d = PROD[kind];
  const v = rng.pick(['x', 'x', 't']);
  const p = level === 1 ? rng.int(2, 6) : level === 2 ? rng.int(3, 9) : rng.int(3, 12);
  const q = rng.int(1, p - 1);
  const c = level === 3 ? rng.pick([2, 4, 6, -2, -4, 3, 5]) : 1;
  const kappa = d.k0.mul(c);
  const a = angT(p, v);
  const b = angT(q, v);
  const sumE = angE(p + q, v);
  const difE = angE(p - q, v);
  const sumT = angT(p + q, v);
  const difT = angT(p - q, v);

  const F = FT[d.F];
  const lhs = `${c === 1 ? '' : c}${FT[d.f]} ${a}\\,${FT[d.g]} ${b}`;
  const template = r`k\left[${F}(\square_1) ${pm(d.minus)} ${F}(\square_2)\right]`;
  // Comprobación numérica de la respuesta del generador.
  assertSame(
    `${c}*${FE[d.f]}(${p}${v})*${FE[d.g]}(${q}${v})`,
    `(${kappa.toExpr()})*(${FE[d.F]}(${p + q}${v}) ${pm(d.minus)} ${FE[d.F]}(${p - q}${v}))`,
    v,
  );

  const steps: SolutionStep[] = [
    step(
      r`Reconoce el patrón del producto y elige la fórmula que lo convierte en suma. Todas salen de sumar o restar las fórmulas de seno y coseno de $a + b$ y de $a - b$.`,
      d.book,
    ),
    step(r`Identifica los dos ángulos del producto.`, r`a = ${a}, \qquad b = ${b}`),
    step(
      r`Calcula el ángulo de la suma, $a + b$. Será el valor de $\square_1$.`,
      r`a + b = ${a} + ${b} = ${sumT}`,
      { prompt: r`¿Cuánto vale $a + b$?`, answer: ans.expr(sumE) },
    ),
    step(
      r`Calcula el ángulo de la diferencia, $a - b$ (el primero menos el segundo). Será el valor de $\square_2$.`,
      r`a - b = ${a} - ${b} = ${difT}`,
      { prompt: r`¿Cuánto vale $a - b$?`, answer: ans.expr(difE) },
    ),
  ];
  if (kind === 'ss') {
    steps.push(
      step(
        r`Sustituye. La plantilla pide la suma de ángulos primero, así que saca el signo menos de la fórmula: $\frac{1}{2}[\cos(a-b) - \cos(a+b)] = -\frac{1}{2}[\cos(a+b) - \cos(a-b)]$.`,
        r`${FT.sen} ${a}\,${FT.sen} ${b} = -\frac{1}{2}\left[\cos(${sumT}) - \cos(${difT})\right]`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Sustituye los dos ángulos en la fórmula.`,
        r`${FT[d.f]} ${a}\,${FT[d.g]} ${b} = \frac{1}{2}\left[${F}(${sumT}) ${pm(d.minus)} ${F}(${difT})\right]`,
      ),
    );
  }
  if (c !== 1) {
    steps.push(
      step(
        r`El producto original tiene el factor $${c}$ delante: se multiplica por él.`,
        r`k = ${c} \cdot ${fmt.paren(d.k0)} = ${fmt.num(kappa)}`,
      ),
    );
  }
  steps.push(
    step(
      r`Lee los valores que piden los huecos.`,
      r`k = ${fmt.num(kappa)}, \qquad \square_1 = ${sumT}, \qquad \square_2 = ${difT}`,
    ),
  );

  const oracle: Oracle[] = [
    { kind: 'equiv', expr: sumE, part: 1 },
    { kind: 'equiv', expr: difE, part: 2 },
  ];
  return {
    variant: 'producto-a-suma',
    statement: r`Usa una fórmula de producto a suma para completar la igualdad: $$${lhs} = ${template}$$ Aquí $\square_1$ es la **suma** de los dos ángulos del producto y $\square_2$ es su **diferencia** (el primer ángulo menos el segundo). Escribe $k$ como entero o fracción simplificada.`,
    answer: ans.multi([
      [r`$k$`, ans.frac(kappa)],
      [r`$\square_1$`, ans.expr(sumE)],
      [r`$\square_2$`, ans.expr(difE)],
    ]),
    oracle,
    seconds: level === 3 ? 100 : 70,
    hints: [
      r`Las fórmulas de producto a suma llevan un factor fijo al frente y usan la **suma** y la **diferencia** de los dos ángulos.`,
      kind === 'ss'
        ? r`Para $\sen a\,\sen b$ la fórmula es $\frac{1}{2}[\cos(a-b) - \cos(a+b)]$: el coseno de la diferencia va primero. Reescríbela para que empiece con $a+b$ y fíjate en el signo de $k$.`
        : r`Para este producto la fórmula es $${d.book}$.${c === 1 ? '' : r` Recuerda multiplicar por el factor $${c}$ del enunciado.`}`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: suma a producto (completar la fórmula)                          */
/* -------------------------------------------------------------------------- */

function sumaAProducto(rng: Rng, level: Level): Problem {
  const kinds: SKind[] = level === 1 ? ['ss+', 'cc+', 'ss-'] : ['ss+', 'ss-', 'cc+', 'cc-'];
  const kind = rng.pick(kinds);
  const d = SUMF[kind];
  const v = rng.pick(['x', 'x', 't']);
  // Niveles 1 y 2: p + q par (semisuma y semidiferencia enteras). Nivel 3: también impar (mitades).
  let p = 5;
  let q = 3;
  for (let i = 0; i < 100; i++) {
    p = level === 1 ? rng.int(4, 9) : level === 2 ? rng.int(4, 11) : rng.int(3, 12);
    q = rng.int(1, p - 1);
    if (level < 3 && (p + q) % 2 !== 0) continue;
    if (level === 3 && (p + q) % 2 === 0 && rng.bool(0.6)) continue; // casi siempre con mitades
    break;
  }
  if (level < 3 && (p + q) % 2 !== 0) q = p - 2;
  const A = Frac.of(p + q, 2);
  const B = Frac.of(p - q, 2);
  // En las sumas el orden de los sumandos no importa; en las restas va primero el mayor.
  const swap = !d.minus && rng.bool(0.4);
  const [first, second] = swap ? [q, p] : [p, q];
  const f = FT[d.f];
  const lhs = `${f} ${angT(first, v)} ${pm(d.minus)} ${f} ${angT(second, v)}`;
  const template = r`k\,${FT[d.F]}(\square_1)\,${FT[d.G]}(\square_2)`;
  assertSame(
    `${FE[d.f]}(${first}${v}) ${pm(d.minus)} ${FE[d.f]}(${second}${v})`,
    `(${d.k})*${FE[d.F]}(${angE(A, v)})*${FE[d.G]}(${angE(B, v)})`,
    v,
  );

  const sumT = angT(p + q, v);
  const AT = angT(A, v);
  const BT = angT(B, v);
  const half = (n: number): string => ` = ${angT(Frac.of(n, 2), v)}`;
  const fracOf = (n: number): string => r`\frac{${angT(n, v)}}{2}`;
  const steps: SolutionStep[] = [
    step(
      r`Reconoce el patrón de la suma o diferencia y elige la fórmula que la convierte en producto. Los ángulos de los factores son la **semisuma** y la **semidiferencia** de los ángulos originales.`,
      d.book,
    ),
    step(
      r`Identifica los dos ángulos. Llama $u$ al ángulo mayor y $v$ al menor.`,
      r`u = ${angT(p, v)}, \qquad v = ${angT(q, v)}`,
    ),
    step(
      r`Calcula la semisuma. Será el ángulo del primer factor (el que acompaña a $k$): $\square_1$.`,
      r`\frac{u+v}{2} = \frac{${angT(p, v)} + ${angT(q, v)}}{2} = ${fracOf(p + q)}${half(p + q)}`,
      { prompt: r`¿Cuánto vale la semisuma $\frac{u+v}{2}$?`, answer: ans.expr(angE(A, v)) },
    ),
    step(
      r`Calcula la semidiferencia (mayor menos menor, entre 2). Será $\square_2$.`,
      r`\frac{u-v}{2} = \frac{${angT(p, v)} - ${angT(q, v)}}{2} = ${fracOf(p - q)}${half(p - q)}`,
      { prompt: r`¿Cuánto vale la semidiferencia $\frac{u-v}{2}$?`, answer: ans.expr(angE(B, v)) },
    ),
    step(
      d.k < 0
        ? r`Sustituye. Fíjate en el signo: en la **diferencia de cosenos** el factor es $-2$.`
        : r`Sustituye en la fórmula.`,
      r`${lhs} = ${d.k}\,${FT[d.F]}(${AT})\,${FT[d.G]}(${BT})`,
    ),
    step(
      r`Lee los valores que piden los huecos.`,
      r`k = ${d.k}, \qquad \square_1 = ${AT}, \qquad \square_2 = ${BT}`,
    ),
  ];

  return {
    variant: 'suma-a-producto',
    statement: r`Usa una fórmula de suma a producto para completar la igualdad: $$${lhs} = ${template}$$ Aquí $\square_1$ es la **semisuma** de los dos ángulos (su suma entre 2) y $\square_2$ es la **semidiferencia** (el ángulo mayor menos el menor, entre 2). Escribe $k$ como número entero.`,
    answer: ans.multi([
      [r`$k$`, ans.num(d.k)],
      [r`$\square_1$`, ans.expr(angE(A, v))],
      [r`$\square_2$`, ans.expr(angE(B, v))],
    ]),
    oracle: [
      { kind: 'equiv', expr: angE(A, v), part: 1 },
      { kind: 'equiv', expr: angE(B, v), part: 2 },
    ],
    seconds: level === 3 ? 100 : 70,
    hints: [
      r`Las fórmulas de suma a producto llevan un factor $2$ (o $-2$) y usan el **promedio** de los ángulos y la **mitad de su diferencia**.`,
      r`Para este caso la fórmula es $${d.book}$. Aquí $u + v = ${sumT}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valores exactos                                                 */
/* -------------------------------------------------------------------------- */

/** Ángulos (en grados) con sen y cos de un solo término. */
const SPECIAL = [30, 45, 60, 90, 120, 135, 150];
/** Ángulos múltiplos de 15° que NO son de la lista anterior (los «difíciles»). */
const HARD = [15, 75, 105, 165, 195, 255];

const degT = (n: number, rad: boolean): string => (rad ? fmt.pi(Frac.of(n, 180)) : `${n}^\\circ`);
const degE = (n: number): string => `(${n}*pi/180)`;
/** Valor exacto como LaTeX; los negativos y las sumas van entre paréntesis para sustituir. */
const valT = (x: Alg): string => {
  const t = x.toLatex();
  return t.startsWith('-') ? `(${t})` : t;
};

/** `first ± second` con el signo bien combinado: nunca «+ -» ni paréntesis innecesarios. */
function joinTerms(first: Alg, minus: boolean, second: Alg): string {
  const sec = second.toLatex();
  const neg = sec.startsWith('-');
  const op = minus !== neg ? '-' : '+';
  return `${first.toLatex()} ${op} ${neg ? sec.slice(1) : sec}`;
}

function exactAnswer(val: Alg) {
  const rational = val.b.isZero() && val.c.isZero() && val.d.isZero();
  return rational ? ans.frac(val.a) : ans.exact(val.toExpr());
}

const FORMAT_EXACT = r`Escribe el valor exacto (con radicales si hace falta), sin decimales.`;

function valorExacto(rng: Rng, level: Level): Problem {
  const rad = level === 3;
  const direction = level === 1 ? 'prod' : rng.pick(['prod', 'sum'] as const);

  if (direction === 'prod') {
    const kind = rng.pick(level === 1 ? (['sc', 'cc'] as const) : (['sc', 'cs', 'cc', 'ss'] as const));
    const d = PROD[kind];
    let S = 90;
    let D = 60;
    let a = 75;
    let b = 15;
    for (let i = 0; i < 200; i++) {
      S = rng.pick(SPECIAL);
      D = rng.pick(SPECIAL);
      if (S <= D || (S + D) % 30 !== 0) continue;
      a = (S + D) / 2;
      b = (S - D) / 2;
      if (!HARD.includes(a) && !HARD.includes(b)) continue;
      if (a > 180 || b < 15) continue;
      break;
    }
    const c = level === 3 ? rng.pick([2, 4]) : 1;
    const fS = d.F === 'sen' ? sinCosDeg(S).sin : sinCosDeg(S).cos;
    const fD = d.F === 'sen' ? sinCosDeg(D).sin : sinCosDeg(D).cos;
    // k0·[F(a+b) ± F(a−b)], con el orden del libro para el producto sen·sen.
    const inner = kind === 'ss' ? fD.sub(fS) : d.minus ? fS.sub(fD) : fS.add(fD);
    const half = Frac.of(1, 2);
    const val = inner.scale(half).scale(c);
    const fa = d.f === 'sen' ? sinCosDeg(a).sin : sinCosDeg(a).cos;
    const gb = d.g === 'sen' ? sinCosDeg(b).sin : sinCosDeg(b).cos;
    if (!fa.mul(gb).scale(c).equals(val)) throw new Error(`valor-exacto: ${kind} ${a} ${b} no coincide`);
    if (val.isZero()) return valorExacto(rng, level);

    const lhsT = `${c === 1 ? '' : c}${FT[d.f]} ${degT(a, rad)}\\,${FT[d.g]} ${degT(b, rad)}`;
    const oracleExpr = `${c}*${FE[d.f]}${degE(a)}*${FE[d.g]}${degE(b)}`;
    const F = FT[d.F];
    const first = kind === 'ss' ? fD : fS;
    const second = kind === 'ss' ? fS : fD;
    const firstAng = kind === 'ss' ? D : S;
    const secondAng = kind === 'ss' ? S : D;
    const minusSign = kind === 'ss' || d.minus;
    const steps: SolutionStep[] = [
      step(r`Elige la fórmula de producto a suma que corresponde a este producto.`, d.book),
      step(
        r`Con $a = ${degT(a, rad)}$ y $b = ${degT(b, rad)}$, calcula la suma y la diferencia de los ángulos. Son ángulos especiales, de valores conocidos.`,
        r`a + b = ${degT(S, rad)}, \qquad a - b = ${degT(D, rad)}`,
        { prompt: r`¿Cuánto vale $a + b$? Escríbelo ${rad ? 'en radianes' : 'en grados, sin el símbolo'}.`, answer: rad ? ans.exact(ex.pi(Frac.of(S, 180))) : ans.num(S) },
      ),
      step(
        r`Escribe el valor exacto de cada ${d.F === 'sen' ? 'seno' : 'coseno'}.`,
        r`${F}\,${degT(firstAng, rad)} = ${first.toLatex()}, \qquad ${F}\,${degT(secondAng, rad)} = ${second.toLatex()}`,
      ),
      step(
        c === 1 ? r`Sustituye en la fórmula y opera.` : r`Sustituye en la fórmula, multiplica por $${c}$ y opera.`,
        r`${c === 1 ? '' : r`${c}\cdot `}\frac{1}{2}\left(${joinTerms(first, minusSign, second)}\right) = ${val.toLatex()}`,
        { prompt: r`¿Cuánto vale el resultado?`, answer: exactAnswer(val) },
      ),
    ];
    return {
      variant: 'valor-exacto',
      statement: r`Usa una fórmula de producto a suma para hallar el valor exacto de $${lhsT}$. ${FORMAT_EXACT}`,
      answer: exactAnswer(val),
      oracle: { kind: 'value', expr: oracleExpr },
      seconds: 120,
      hints: [
        r`Ninguno de los dos ángulos del producto es de los que te sabes de memoria, pero su suma y su diferencia sí.`,
        r`Usa $${d.book}$ y sustituye los valores exactos.`,
      ],
      solution: steps,
    };
  }

  // Suma a producto
  const kind = rng.pick(['ss+', 'ss-', 'cc+', 'cc-'] as const);
  const d = SUMF[kind];
  let M = 45;
  let N = 30;
  for (let i = 0; i < 300; i++) {
    M = rng.pick(SPECIAL);
    N = rng.pick(SPECIAL);
    if (N >= M) continue;
    const u0 = M + N;
    const v0 = M - N;
    if (u0 > 270 || v0 < 15) continue;
    if (!HARD.includes(u0) && !HARD.includes(v0)) continue;
    break;
  }
  const u = M + N;
  const w = M - N;
  const fnS = (deg: number): Alg => (d.f === 'sen' ? sinCosDeg(deg).sin : sinCosDeg(deg).cos);
  const direct = d.minus ? fnS(u).sub(fnS(w)) : fnS(u).add(fnS(w));
  const FM = d.F === 'sen' ? sinCosDeg(M).sin : sinCosDeg(M).cos;
  const GN = d.G === 'sen' ? sinCosDeg(N).sin : sinCosDeg(N).cos;
  const val = FM.mul(GN).scale(d.k);
  if (!direct.equals(val)) throw new Error(`valor-exacto: ${kind} ${u} ${w} no coincide`);
  if (val.isZero()) return valorExacto(rng, level);

  const swap = !d.minus && rng.bool(0.5);
  const [x1, x2] = swap ? [w, u] : [u, w];
  const f = FT[d.f];
  const lhsT = `${f} ${degT(x1, rad)} ${pm(d.minus)} ${f} ${degT(x2, rad)}`;
  const oracleExpr = `${FE[d.f]}${degE(x1)} ${pm(d.minus)} ${FE[d.f]}${degE(x2)}`;
  const steps: SolutionStep[] = [
    step(r`Elige la fórmula de suma a producto que corresponde.`, d.book),
    step(
      r`Con $u = ${degT(u, rad)}$ y $v = ${degT(w, rad)}$, calcula la semisuma y la semidiferencia. Salen ángulos especiales.`,
      r`\frac{u+v}{2} = ${degT(M, rad)}, \qquad \frac{u-v}{2} = ${degT(N, rad)}`,
      { prompt: r`¿Cuánto vale la semisuma $\frac{u+v}{2}$? Escríbela ${rad ? 'en radianes' : 'en grados, sin el símbolo'}.`, answer: rad ? ans.exact(ex.pi(Frac.of(M, 180))) : ans.num(M) },
    ),
    step(
      r`Escribe el producto con esos ángulos.`,
      r`${lhsT} = ${d.k}\,${FT[d.F]}\,${degT(M, rad)}\,${FT[d.G]}\,${degT(N, rad)}`,
    ),
    step(
      r`Sustituye los valores exactos y multiplica.`,
      r`${d.k}\cdot ${valT(FM)} \cdot ${valT(GN)} = ${val.toLatex()}`,
      { prompt: r`¿Cuánto vale el resultado?`, answer: exactAnswer(val) },
    ),
  ];
  return {
    variant: 'valor-exacto',
    statement: r`Usa una fórmula de suma a producto para hallar el valor exacto de $${lhsT}$. ${FORMAT_EXACT}`,
    answer: exactAnswer(val),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: 120,
    hints: [
      r`Ninguno de los dos ángulos es de los que te sabes de memoria, pero su semisuma y su semidiferencia sí.`,
      r`Usa $${d.book}$ y sustituye los valores exactos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: cocientes que se simplifican a una tangente                     */
/* -------------------------------------------------------------------------- */

function cociente(rng: Rng, level: Level): Problem {
  const type = rng.pick([1, 2, 3] as const);
  const v = rng.pick(['x', 'x', 't']);
  let p = 7;
  let q = 3;
  for (let i = 0; i < 100; i++) {
    p = rng.int(3, 11);
    q = rng.int(1, p - 1);
    if (level === 2 && (p + q) % 2 !== 0) continue;
    if (level === 3 && (p + q) % 2 === 0 && rng.bool(0.6)) continue;
    break;
  }
  if (level === 2 && (p + q) % 2 !== 0) q = p - 2 >= 1 ? p - 2 : 1;
  const A = Frac.of(p + q, 2);
  const B = Frac.of(p - q, 2);
  const u = angT(p, v);
  const w = angT(q, v);
  const AT = angT(A, v);
  const BT = angT(B, v);
  const sen = (s: string): string => `sin(${s})`;
  const cs = (s: string): string => `cos(${s})`;
  const U = `${p}${v}`;
  const W = `${q}${v}`;

  let lhsTex = '';
  let lhsEx = '';
  let resEx = '';
  let numLine = '';
  let denLine = '';
  let cancel = '';
  let finalTex = '';
  let numName = '';
  let denName = '';
  let cancelTex = '';
  const a = AT;
  const b = BT;
  if (type === 1) {
    lhsTex = r`\frac{\sen ${u} + \sen ${w}}{\cos ${u} + \cos ${w}}`;
    lhsEx = `(${sen(U)}+${sen(W)})/(${cs(U)}+${cs(W)})`;
    resEx = `tan(${angE(A, v)})`;
    numName = 'suma de senos';
    denName = 'suma de cosenos';
    numLine = r`\sen ${u} + \sen ${w} = 2\sen(${a})\cos(${b})`;
    denLine = r`\cos ${u} + \cos ${w} = 2\cos(${a})\cos(${b})`;
    cancelTex = r`2\cos(${b})`;
    cancel = r`\frac{2\sen(${a})\cos(${b})}{2\cos(${a})\cos(${b})} = \frac{\sen(${a})}{\cos(${a})}`;
    finalTex = r`\tan(${a})`;
  } else if (type === 2) {
    lhsTex = r`\frac{\sen ${u} - \sen ${w}}{\cos ${u} + \cos ${w}}`;
    lhsEx = `(${sen(U)}-${sen(W)})/(${cs(U)}+${cs(W)})`;
    resEx = `tan(${angE(B, v)})`;
    numName = 'diferencia de senos';
    denName = 'suma de cosenos';
    numLine = r`\sen ${u} - \sen ${w} = 2\cos(${a})\sen(${b})`;
    denLine = r`\cos ${u} + \cos ${w} = 2\cos(${a})\cos(${b})`;
    cancelTex = r`2\cos(${a})`;
    cancel = r`\frac{2\cos(${a})\sen(${b})}{2\cos(${a})\cos(${b})} = \frac{\sen(${b})}{\cos(${b})}`;
    finalTex = r`\tan(${b})`;
  } else {
    lhsTex = r`\frac{\cos ${u} - \cos ${w}}{\sen ${u} - \sen ${w}}`;
    lhsEx = `(${cs(U)}-${cs(W)})/(${sen(U)}-${sen(W)})`;
    resEx = `-tan(${angE(A, v)})`;
    numName = 'diferencia de cosenos';
    denName = 'diferencia de senos';
    numLine = r`\cos ${u} - \cos ${w} = -2\sen(${a})\sen(${b})`;
    denLine = r`\sen ${u} - \sen ${w} = 2\cos(${a})\sen(${b})`;
    cancelTex = r`2\sen(${b})`;
    cancel = r`\frac{-2\sen(${a})\sen(${b})}{2\cos(${a})\sen(${b})} = -\frac{\sen(${a})}{\cos(${a})}`;
    finalTex = r`-\tan(${a})`;
  }
  assertSame(lhsEx, resEx, v);
  const steps: SolutionStep[] = [
    step(
      r`Calcula la semisuma y la semidiferencia de los ángulos $${u}$ y $${w}$: son los ángulos que aparecerán en los productos.`,
      r`\frac{${angT(p + q, v)}}{2} = ${AT}, \qquad \frac{${angT(p - q, v)}}{2} = ${BT}`,
      { prompt: r`¿Cuánto vale la semisuma $\frac{${u} + ${w}}{2}$?`, answer: ans.expr(angE(A, v)) },
    ),
    step(
      r`Convierte el numerador (una ${numName}) y el denominador (una ${denName}) en productos.`,
      r`\begin{aligned} ${numLine} \\ ${denLine} \end{aligned}`,
    ),
    step(
      r`Sustituye y cancela el factor común $${cancelTex}$ (arriba y abajo), siempre que no valga cero.`,
      cancel,
    ),
    step(
      r`El cociente de seno entre coseno es la tangente. La igualdad vale en los valores donde los denominadores originales no se anulan.`,
      r`${lhsTex} = ${finalTex}`,
    ),
  ];
  return {
    variant: 'cociente',
    statement: r`Simplifica usando fórmulas de suma a producto: $$${lhsTex}$$ Escribe el resultado como una sola función trigonométrica.`,
    answer: ans.expr(resEx, { form: 'simplified' }),
    oracle: { kind: 'equiv', expr: lhsEx },
    seconds: 150,
    hints: [
      r`Convierte por separado el numerador y el denominador en productos. En ambos aparecerán los mismos ángulos: la semisuma y la semidiferencia.`,
      r`Después de convertir, hay un factor igual arriba y abajo. Cancélalo y reconoce $\frac{\sen}{\cos}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/producto-suma',

  lesson: {
    intro: r`Las fórmulas de **producto a suma** y de **suma a producto** son las fórmulas de seno y coseno de una suma y de una diferencia leídas en otra dirección. Permiten cambiar un producto de senos y cosenos por una suma (mucho más fácil de integrar o de graficar) y una suma por un producto (que se puede factorizar, cancelar o igualar a cero).`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sen 9x + \sen 7x$: dos ondas casi iguales que se suman y producen «latidos». Su forma es una onda rápida que oscila dentro de una **envolvente** lenta, la curva \naranja{naranja}. La fórmula lo dice exactamente:

$$\azul{\sen 9x + \sen 7x} = \naranja{2\cos x}\,\sen 8x$$

La onda rápida usa la **semisuma** $\frac{9+7}{2} = 8$ y la envolvente lenta usa la **semidiferencia** $\frac{9-7}{2} = 1$.

En la segunda figura sucede lo contrario: el producto \azul{$\sen 5x\cos 3x$} es la suma de dos ondas más sencillas, \verde{$\frac{1}{2}\sen 8x$} (la suma $5+3$) y \naranja{$\frac{1}{2}\sen 2x$} (la diferencia $5-3$). Las tablas reúnen las ocho fórmulas.`,
      figures: [
        {
          figure: graph({
            x: [0, 6.3],
            y: [-2.4, 2.4],
            piTicks: true,
            fns: [
              { expr: 'sin(9x) + sin(7x)', color: 'azul' },
              { expr: '2cos(x)', color: 'naranja', dashed: true, label: r`2\cos x` },
              { expr: '-2cos(x)', color: 'naranja', dashed: true },
            ],
            alt: `Una onda azul que oscila rápido, encerrada entre dos curvas naranjas punteadas que forman una envolvente lenta con forma de coseno.`,
          }),
          caption: r`\azul{$\sen 9x + \sen 7x$} oscila como $\sen 8x$ dentro de la envolvente \naranja{$\pm 2\cos x$}.`,
        },
        {
          figure: graph({
            x: [0, 6.3],
            y: [-1.3, 1.3],
            piTicks: true,
            fns: [
              { expr: 'sin(5x)*cos(3x)', color: 'azul' },
              { expr: '0.5*sin(8x)', color: 'verde', dashed: true, label: r`\frac{1}{2}\sen 8x` },
              { expr: '0.5*sin(2x)', color: 'naranja', dashed: true, label: r`\frac{1}{2}\sen 2x` },
            ],
            alt: `Una curva azul, producto de un seno y un coseno, junto a dos ondas punteadas, una verde rápida y una naranja lenta. La azul es la suma de las otras dos.`,
          }),
          caption: r`Suma punto a punto la onda \verde{verde} y la \naranja{naranja}: obtienes la \azul{azul}.`,
        },
        {
          figure: table({
            headers: ['Producto', 'Suma o diferencia'],
            rows: [
              [r`$\sen a\cos b$`, r`$\frac{1}{2}\left[\sen(a+b)+\sen(a-b)\right]$`],
              [r`$\cos a\sen b$`, r`$\frac{1}{2}\left[\sen(a+b)-\sen(a-b)\right]$`],
              [r`$\cos a\cos b$`, r`$\frac{1}{2}\left[\cos(a+b)+\cos(a-b)\right]$`],
              [r`$\sen a\sen b$`, r`$\frac{1}{2}\left[\cos(a-b)-\cos(a+b)\right]$`],
            ],
            alt: `Tabla de producto a suma: cuatro filas con el producto a la izquierda y su suma o diferencia con un medio a la derecha.`,
          }),
          caption: r`Producto a suma: siempre un $\frac{1}{2}$ y las dos funciones con $a+b$ y $a-b$.`,
        },
        {
          figure: table({
            headers: ['Suma o diferencia', 'Producto'],
            rows: [
              [r`$\sen u+\sen v$`, r`$2\sen\frac{u+v}{2}\cos\frac{u-v}{2}$`],
              [r`$\sen u-\sen v$`, r`$2\cos\frac{u+v}{2}\sen\frac{u-v}{2}$`],
              [r`$\cos u+\cos v$`, r`$2\cos\frac{u+v}{2}\cos\frac{u-v}{2}$`],
              [r`$\cos u-\cos v$`, r`$-2\sen\frac{u+v}{2}\sen\frac{u-v}{2}$`],
            ],
            alt: `Tabla de suma a producto: cuatro filas con la suma o diferencia a la izquierda y el producto con un dos a la derecha.`,
          }),
          caption: r`Suma a producto: un $2$ (o $-2$) y la semisuma y la semidiferencia de los ángulos.`,
        },
      ],
    },

    auditory: {
      script:
        'Estas fórmulas son las de suma y resta de ángulos, leídas al revés. ' +
        'Primero, de producto a suma. Tienes seno de a por coseno de b. Calculas dos ángulos nuevos: a más b, y a menos b. ' +
        'Entonces el producto es un medio por la suma de seno de a más b y seno de a menos b. No olvides el medio. ' +
        'Para dos cosenos, un medio de coseno de la suma más coseno de la diferencia. Para dos senos, un medio de coseno de la diferencia menos coseno de la suma. ' +
        'Ahora al revés, de suma a producto. Tomas el promedio de los dos ángulos y la mitad de su diferencia. ' +
        'Seno de u más seno de v es dos veces seno del promedio por coseno de la semidiferencia. ' +
        'Por ejemplo, seno de siete equis más seno de tres equis: promedio, cinco equis; semidiferencia, dos equis. Queda dos seno de cinco equis coseno de dos equis. ' +
        'Cuidado con un caso: coseno de u menos coseno de v lleva un menos, y son dos senos.',
      mnemonic: 'Producto a suma: un medio, suma y diferencia. Suma a producto: un dos, promedio y semidiferencia.',
      selfTalk: '¿Cómo le explicarías a alguien por qué, al convertir una suma en producto, los ángulos nuevos son el promedio y la mitad de la diferencia?',
    },

    reading: {
      text: r`**Fórmulas de producto a suma.** Para cualesquiera ángulos $a$ y $b$:

$$\begin{aligned} \sen a\cos b &= \tfrac{1}{2}\left[\sen(a+b)+\sen(a-b)\right] \\ \cos a\sen b &= \tfrac{1}{2}\left[\sen(a+b)-\sen(a-b)\right] \\ \cos a\cos b &= \tfrac{1}{2}\left[\cos(a+b)+\cos(a-b)\right] \\ \sen a\sen b &= \tfrac{1}{2}\left[\cos(a-b)-\cos(a+b)\right] \end{aligned}$$

Salen de sumar o restar las fórmulas de $\sen(a\pm b)$ y $\cos(a\pm b)$: los términos que no interesan se cancelan. Por ejemplo, $\sen(a+b)+\sen(a-b) = 2\sen a\cos b$.

**Fórmulas de suma a producto.** Si $u = a+b$ y $v = a-b$, entonces $a = \frac{u+v}{2}$ y $b = \frac{u-v}{2}$, y las anteriores se leen así:

$$\begin{aligned} \sen u+\sen v &= 2\sen\tfrac{u+v}{2}\cos\tfrac{u-v}{2} \\ \sen u-\sen v &= 2\cos\tfrac{u+v}{2}\sen\tfrac{u-v}{2} \\ \cos u+\cos v &= 2\cos\tfrac{u+v}{2}\cos\tfrac{u-v}{2} \\ \cos u-\cos v &= -2\sen\tfrac{u+v}{2}\sen\tfrac{u-v}{2} \end{aligned}$$

**Procedimiento.**

1. Identifica el patrón (¿producto o suma? ¿senos o cosenos?) y escribe la fórmula.
2. Producto a suma: calcula $a+b$ y $a-b$. Suma a producto: calcula la semisuma y la semidiferencia.
3. Sustituye, cuidando el factor $\frac{1}{2}$ o $2$ y los signos.

**Notas.** Son identidades válidas para todos los ángulos. El único signo menos «escondido» está en $\cos u - \cos v$. Si el ángulo mayor va primero, ninguna de las diferencias resulta negativa.`,
      terms: [
        { term: 'Semisuma', def: r`El promedio de dos ángulos: $\frac{u+v}{2}$.` },
        { term: 'Semidiferencia', def: r`La mitad de la diferencia de dos ángulos: $\frac{u-v}{2}$.` },
        { term: 'Producto a suma', def: r`Fórmula que reescribe $\sen a\cos b$, $\cos a\cos b$… como suma o diferencia de senos o cosenos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$: la curva \azul{azul} es $\sen ax + \sen bx$ y las curvas \naranja{naranjas} son $\pm 2\cos\frac{(a-b)x}{2}$. Antes de cada cambio, **predice** qué forma tendrá la envolvente. Prueba estos retos: 1) con $a = 9$ y $b = 7$, comprueba que la envolvente es $2\cos x$; 2) deja $a = 10$ y baja $b$ hasta $8$, $6$ y $4$: ¿qué ángulo marca la envolvente en cada caso? 3) pon $a = b$: ¿qué le pasa a la envolvente y por qué? Usa las lecturas para anotar la semisuma y la semidiferencia, y descubre cuál de las dos controla la onda rápida y cuál la envolvente.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 12, step: 1, value: 9 },
          { name: 'b', label: 'b', min: 1, max: 12, step: 1, value: 7 },
        ],
        graph: graph({
          x: [0, 6.3],
          y: [-2.4, 2.4],
          piTicks: true,
          fns: [
            { expr: 'sin(a*x) + sin(b*x)', color: 'azul' },
            { expr: '2cos((a-b)*x/2)', color: 'naranja', dashed: true },
            { expr: '-2cos((a-b)*x/2)', color: 'naranja', dashed: true },
          ],
          alt: `Una onda azul suma de dos senos, dentro de una envolvente naranja punteada que cambia con los deslizadores a y b.`,
        }),
        readouts: [
          { label: r`Semisuma $\frac{a+b}{2}$ (onda rápida)`, expr: '(a+b)/2', decimals: 1 },
          { label: r`Semidiferencia $\frac{a-b}{2}$ (envolvente)`, expr: '(a-b)/2', decimals: 1 },
        ],
        prompt: r`La onda \azul{azul} oscila como $\sen\frac{(a+b)x}{2}$ dentro de la envolvente \naranja{$\pm 2\cos\frac{(a-b)x}{2}$}.`,
      },
    },

    formulas: [
      r`\begin{aligned} \sen a\cos b &= \tfrac{1}{2}\left[\sen(a+b)+\sen(a-b)\right] \\ \cos a\sen b &= \tfrac{1}{2}\left[\sen(a+b)-\sen(a-b)\right] \end{aligned}`,
      r`\begin{aligned} \cos a\cos b &= \tfrac{1}{2}\left[\cos(a+b)+\cos(a-b)\right] \\ \sen a\sen b &= \tfrac{1}{2}\left[\cos(a-b)-\cos(a+b)\right] \end{aligned}`,
      r`\begin{aligned} \sen u+\sen v &= 2\sen\tfrac{u+v}{2}\cos\tfrac{u-v}{2} \\ \sen u-\sen v &= 2\cos\tfrac{u+v}{2}\sen\tfrac{u-v}{2} \end{aligned}`,
      r`\begin{aligned} \cos u+\cos v &= 2\cos\tfrac{u+v}{2}\cos\tfrac{u-v}{2} \\ \cos u-\cos v &= -2\sen\tfrac{u+v}{2}\sen\tfrac{u-v}{2} \end{aligned}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen 5x\cos 3x = \sen 8x + \sen 2x$`,
        right: r`$\sen 5x\cos 3x = \frac{1}{2}\left[\sen 8x + \sen 2x\right]$`,
        why: r`Se olvida el factor $\frac{1}{2}$. Compruébalo con $x = 0$ en la versión corregida: ambos lados valen $0$; con otro valor, la versión sin $\frac{1}{2}$ da el doble. Todas las fórmulas de producto a suma llevan $\frac{1}{2}$.`,
      },
      {
        wrong: r`$\sen 7x + \sen 3x = 2\sen 10x\cos 4x$`,
        right: r`$\sen 7x + \sen 3x = 2\sen 5x\cos 2x$`,
        why: r`Se usó la suma y la diferencia completas en lugar de la **semisuma** y la **semidiferencia**. Los ángulos del producto son $\frac{7x+3x}{2} = 5x$ y $\frac{7x-3x}{2} = 2x$.`,
      },
      {
        wrong: r`$\cos 5x - \cos 3x = 2\sen 4x\sen x$`,
        right: r`$\cos 5x - \cos 3x = -2\sen 4x\sen x$`,
        why: r`Es la única fórmula con signo negativo. Para recordarlo: el coseno decrece cerca de $0$, así que si $x$ es pequeño y positivo, $\cos 5x < \cos 3x$ y la diferencia debe ser negativa.`,
      },
    ],

    realWorld: r`Cuando dos notas casi iguales suenan a la vez se oye un «latido» que sube y baja de volumen: es justo la envolvente $2\cos\frac{(a-b)x}{2}$. Las radios AM y los afinadores de instrumentos usan esta idea. En cálculo, convertir $\sen 5x\cos 3x$ en suma permite integrarlo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['producto-a-suma', 'suma-a-producto', 'valor-exacto'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'suma-a-producto':
        return sumaAProducto(rng, level);
      case 'valor-exacto':
        return valorExacto(rng, level);
      case 'cociente':
        return cociente(rng, level === 1 ? 2 : level);
      default:
        return productoASuma(rng, level);
    }
  },
});
