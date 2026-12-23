/**
 * Sumas de Riemann y la integral definida: sumas con puntos de muestra cualesquiera,
 * integral como límite de sumas con extremos derechos y reconocimiento de una integral en un límite.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { EXACT_NOTE, F, cleanTraps, evalInverse, exactAns, POWER_SUM_TEX, rightRiemann, rightRiemannCoefs } from './_integral-definida-a';

const VARIANTS = ['suma-general', 'calcular-limite', 'identificar-integral', 'limite-de-suma'] as const;
type Variant = (typeof VARIANTS)[number];

/** Une productos «coef · cuerpo» con signos limpios (coef es Frac). */
function joinFrac(items: [Frac, string][]): string {
  return items
    .map(([c, body], i) => {
      const a = c.abs();
      const piece = body === '' ? fmt.num(a) : a.equals(1) ? body : `${fmt.num(a)} \\cdot ${body}`;
      if (i === 0) return c.sign() < 0 ? `-${piece}` : piece;
      return `${c.sign() < 0 ? '-' : '+'} ${piece}`;
    })
    .join(' ');
}

/** Polinomio con `x` sustituida por una expresión LaTeX `xi`. */
function polyWith(P: Poly, xi: string, simple: boolean): string {
  const body = (d: number): string => (d === 0 ? '' : d === 1 ? (simple ? xi : String.raw`\left(${xi}\right)`) : String.raw`\left(${xi}\right)^{${d}}`);
  const terms: [Frac, string][] = [];
  for (let d = P.degree; d >= 0; d--) {
    const c = P.coef(d);
    if (!c.isZero()) terms.push([c, body(d)]);
  }
  // Los términos con cuerpo vacío son constantes.
  return terms
    .map(([c, b], i) => {
      const a = c.abs();
      const piece = b === '' ? fmt.num(a) : a.equals(1) ? b : `${fmt.num(a)}${b}`;
      if (i === 0) return c.sign() < 0 ? `-${piece}` : piece;
      return `${c.sign() < 0 ? '-' : '+'} ${piece}`;
    })
    .join(' ');
}

/** R_n como constante más términos c/n^m, con fracciones bien formadas. */
function rnTex(coefs: Frac[]): string {
  const parts: string[] = [];
  coefs.forEach((c, m) => {
    if (c.isZero()) return;
    const a = c.abs();
    const piece = m === 0 ? fmt.num(a) : String.raw`\frac{${a.n}}{${a.d === 1 ? '' : a.d}${npow(m)}}`;
    parts.push(parts.length === 0 ? (c.sign() < 0 ? `-${piece}` : piece) : `${c.sign() < 0 ? '-' : '+'} ${piece}`);
  });
  return parts.join(' ');
}

/** n elevada a q, sin exponente 1. */
const npow = (q: number): string => (q === 1 ? 'n' : `n^{${q}}`);

/** `L i / n` sin coeficiente 1. */
const liTex = (L: number): string => String.raw`\frac{${L === 1 ? '' : L}i}{n}`;

/** Gráfica de f con la región sombreada entre a y b. */
function regionFigure(P: Poly, a: number, b: number): ReturnType<typeof graph> {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i <= 40; i++) {
    const v = P.evalNum(a + ((b - a) * i) / 40);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const pad = 0.15 * (hi - lo || 1);
  const xp = Math.max(0.5, 0.15 * (b - a));
  return graph({
    x: [Math.min(a, 0) - xp, Math.max(b, 0) + xp],
    y: [lo - pad, hi + pad],
    fns: [{ expr: P.toExpr('x'), color: 'rojo' }],
    areas: [{ expr: P.toExpr('x'), from: a, to: b, color: 'azul' }],
    alt: `Gráfica de una función en roja y la región entre la curva y el eje horizontal sombreada en azul, de x igual a ${a} a x igual a ${b}.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma de Riemann con partición y puntos de muestra dados        */
/* -------------------------------------------------------------------------- */

function sumaGeneral(rng: Rng, level: Level): Problem {
  const k = level === 1 ? 3 : 4;
  const a = level === 3 ? rng.int(-3, 1) : rng.int(0, 2);
  const widths = Array.from({ length: k }, () => rng.int(1, level === 1 ? 2 : 3));
  const xs: number[] = [a];
  widths.forEach((w) => xs.push(xs[xs.length - 1]! + w));
  const b = xs[k]!;
  // Puntos de muestra: dentro de cada subintervalo (con medios en el nivel 3).
  const stars: Frac[] = widths.map((w, i) => {
    const off = level === 3 ? rng.int(0, 2 * w) : rng.int(0, w);
    return F(xs[i]!).add(level === 3 ? F(off, 2) : F(off));
  });
  const P =
    level === 1
      ? Poly.of(rng.intNZ(-3, 3), rng.int(-3, 6))
      : level === 2
        ? Poly.of(rng.int(1, 2), rng.int(-3, 3), rng.int(-3, 5))
        : Poly.of(rng.intNZ(-2, 2), rng.int(-3, 3), rng.int(-4, 6));
  const vals = stars.map((s) => P.eval(s));
  const prods = vals.map((v, i) => v.mul(widths[i]!));
  const total = prods.reduce((s, x) => s.add(x), F(0));
  const sumVals = vals.reduce((s, x) => s.add(x), F(0));
  const equalWidth = sumVals.mul(F(b - a, k));

  const fig = table({
    headers: [r`$i$`, r`Subintervalo $[x_{i-1},\, x_i]$`, r`Punto de muestra $x_i^{*}$`],
    rows: stars.map((s, i) => [String(i + 1), r`$[${xs[i]}, ${xs[i + 1]}]$`, r`$${fmt.num(s)}$`]),
    alt: `Tabla con los ${k} subintervalos de la partición de ${a} a ${b} y el punto de muestra elegido en cada uno.`,
  });

  const aligned =
    String.raw`\begin{aligned}` +
    stars
      .map((s, i) => {
        const arg = s.isInt() ? `f(${s.n})` : String.raw`f\left(${fmt.num(s)}\right)`;
        return `${arg} &= ${fmt.num(vals[i]!)}`;
      })
      .join(String.raw` \\ `) +
    String.raw`\end{aligned}`;

  const prodTerms = vals.map((v, i) => `${fmt.paren(v)} \\cdot ${widths[i]}`);
  const traps = cleanTraps(total.toNumber(), [
    { value: sumVals.toNumber(), message: r`Falta multiplicar cada $f(x_i^{*})$ por el ancho de **su** subintervalo, $\Delta x_i = x_i - x_{i-1}$.` },
    { value: equalWidth.toNumber(), message: r`Los subintervalos no tienen el mismo ancho: cada término lleva su propio $\Delta x_i$, no el promedio.` },
  ]);

  const oracleExpr = stars.map((s, i) => `(${P.toExpr('(' + s.toExpr() + ')')})*(${widths[i]})`).join(' + ');

  return {
    variant: 'suma-general',
    statement: r`Sea $f(x) = ${P.toLatex('x')}$. Calcula la suma de Riemann $\sum_{i=1}^{${k}} f(x_i^{*})\,\Delta x_i$ para la partición de $[${a}, ${b}]$ y los puntos de muestra de la tabla. ${EXACT_NOTE}`,
    figure: fig,
    answer: exactAns(total),
    oracle: { kind: 'value', expr: oracleExpr },
    traps,
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`Esta suma de Riemann no tiene anchos iguales: calcula $\Delta x_i = x_i - x_{i-1}$ de cada subintervalo.`,
      r`Cada término es $f(x_i^{*})\,\Delta x_i$. Evalúa $f$ solo en los puntos de muestra de la tabla.`,
    ],
    solution: [
      step(
        r`Calcula el ancho de cada subintervalo, $\Delta x_i = x_i - x_{i-1}$.`,
        widths.map((w, i) => String.raw`\Delta x_{${i + 1}} = ${xs[i + 1]} - ${fmt.paren(xs[i]!)} = ${w}`).join(String.raw`, \quad `),
        { prompt: r`¿Cuánto mide $\Delta x_{${k}}$, el último subintervalo?`, answer: ans.num(widths[k - 1]!) },
      ),
      step(r`Evalúa $f$ en cada punto de muestra: son las alturas de los rectángulos.`, aligned),
      step(
        r`Cada rectángulo tiene área altura × ancho. Escribe la suma de los ${k} productos.`,
        prodTerms.join(' + '),
        { prompt: r`¿Cuánto vale el primer producto, $f(x_1^{*})\,\Delta x_1$?`, answer: exactAns(prods[0]!) },
      ),
      step(r`Suma.`, String.raw`${prods.map((p) => fmt.num(p)).join(' + ').replace(/\+ -/g, '- ')} = ${fmt.num(total)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: calcular la integral como límite                               */
/* -------------------------------------------------------------------------- */

function pickPoly(rng: Rng, level: Level): { P: Poly; a: number; b: number } {
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      const m = rng.int(1, 3);
      const c = rng.int(-2, 4);
      const b = rng.int(2, 4);
      return { P: Poly.of(m, c), a: 0, b };
    }
    if (level === 2) {
      const P = Poly.of(rng.int(1, 3), rng.int(-3, 3), rng.int(-2, 4));
      return { P, a: 0, b: rng.int(1, 3) };
    }
    if (rng.bool(0.5)) {
      const P = Poly.of(rng.int(1, 2), rng.int(-3, 3), rng.int(-2, 3));
      const a = rng.pick([-2, -1, 1, 2]);
      const b = a + rng.int(1, 3);
      if (b === 0 || a === b) continue;
      return { P, a, b };
    }
    return { P: Poly.of(rng.int(1, 2), rng.int(-2, 2), rng.int(-3, 3), 0), a: 0, b: rng.int(1, 2) };
  }
  return { P: Poly.of(1, 0, 0), a: 0, b: 2 };
}

/** Comprobación defensiva de los coeficientes de R_n contra la suma directa. */
function checkRn(P: Poly, a: number, b: number, coefs: Frac[]): void {
  for (const n of [1, 3, 6]) {
    if (!rightRiemann(P, F(a), F(b), n).equals(evalInverse(coefs, n))) throw new Error('sumas-riemann: R_n no coincide con la suma directa');
  }
}

function calcularLimite(rng: Rng, level: Level): Problem {
  const { P, a, b } = pickPoly(rng, level);
  const L = b - a;
  const coefs = rightRiemannCoefs(P, F(a), F(b));
  checkRn(P, a, b, coefs);
  const value = coefs[0]!;
  const shifted = P.compose(Poly.of(1, a)); // f(a + t)
  const p = P.degree;
  // c_q: coeficiente de i^q / n^q en f(x_i).
  const cq: Frac[] = Array.from({ length: p + 1 }, (_, q) => shifted.coef(q).mul(F(L).pow(q)));

  const xiTex = a === 0 ? liTex(L) : `${a} + ${liTex(L)}`;
  const fxi = joinFrac(cq.map((c, q) => [c, q === 0 ? '' : q === 1 ? String.raw`\frac{i}{n}` : String.raw`\frac{i^{${q}}}{n^{${q}}}`] as [Frac, string]).reverse().filter(([c]) => !c.isZero()).map(([c, b]) => (b === '' ? ([c, ''] as [Frac, string]) : ([c, b] as [Frac, string]))));

  // Suma separada con sumatorias.
  const split = joinFrac(
    cq
      .map((c, q) => [c, q === 0 ? String.raw`\sum_{i=1}^{n} 1` : String.raw`\frac{1}{${npow(q)}} \sum_{i=1}^{n} ${q === 1 ? 'i' : `i^{${q}}`}`] as [Frac, string])
      .filter(([c]) => !c.isZero()),
  );
  const withFormulas = joinFrac(
    cq
      .map((c, q) => [c, q === 0 ? 'n' : String.raw`\frac{1}{${npow(q)}} \cdot ${POWER_SUM_TEX[q]!}`] as [Frac, string])
      .filter(([c]) => !c.isZero()),
  );
  const Rn = rnTex(coefs);
  const r10 = evalInverse(coefs, 10);
  const rest = coefs.slice(1).map((c, i) => [c, i + 1] as [Frac, number]).filter(([c]) => !c.isZero());

  const traps = cleanTraps(value.toNumber(), [
    { value: coefs.reduce((s, c) => s.add(c), F(0)).toNumber(), message: r`Sumaste también los términos con $\frac{1}{n}$, $\frac{1}{n^{2}}$…: esos tienden a $0$ cuando $n \to \infty$, no a $1$.` },
    { value: value.mul(L === 0 ? 1 : L).toNumber(), message: r`Revisa si multiplicaste por $\Delta x$ de más o de menos: $R_n$ ya incluye el factor $\frac{${L}}{n}$.` },
  ]);

  return {
    variant: 'calcular-limite',
    statement: r`Calcula $\int_{${a}}^{${b}} \left(${P.toLatex('x')}\right) dx$ como el límite de sumas de Riemann con extremos derechos, $\lim_{n \to \infty} \sum_{i=1}^{n} f(x_i)\,\Delta x$. ${EXACT_NOTE}`,
    figure: regionFigure(P, a, b),
    answer: exactAns(value),
    oracle: { kind: 'integral', f: P.toExpr('x'), a, b },
    traps,
    seconds: level === 1 ? 150 : level === 2 ? 220 : 300,
    hints: [
      r`Escribe $\Delta x = \frac{b-a}{n}$ y $x_i = a + i\,\Delta x$, sustituye en $f(x_i)\,\Delta x$ y separa la suma en sumatorias de $1$, $i$${p >= 2 ? r`, $i^{2}$` : ''}${p >= 3 ? r` e $i^{3}$` : ''}.`,
      r`Usa las fórmulas de sumatorias, simplifica $R_n$ hasta que quede una constante más términos con $\frac{1}{n}$, y toma el límite: esos términos se van a $0$.`,
    ],
    solution: [
      step(
        r`Divide $[${a}, ${b}]$ en $n$ partes iguales y toma los extremos derechos.`,
        r`\Delta x = \frac{${b} - ${fmt.paren(a)}}{n} = \frac{${L}}{n}, \qquad x_i = ${a === 0 ? '' : `${a} + `}i\,\Delta x = ${xiTex}`,
      ),
      step(r`Sustituye $x_i$ en $f$ y desarrolla, para que quede en potencias de $i$.`, r`f(x_i) = ${fxi}`),
      step(
        r`Forma $R_n = \sum_{i=1}^{n} f(x_i)\,\Delta x$ y separa en sumatorias: las constantes salen y $n$ no depende de $i$.`,
        r`R_n = \frac{${L}}{n}\left[ ${split} \right]`,
      ),
      step(r`Reemplaza cada sumatoria por su fórmula.`, r`R_n = \frac{${L}}{n}\left[ ${withFormulas} \right]`),
      step(
        r`Desarrolla y simplifica: $R_n$ queda como una constante más términos con potencias de $\frac{1}{n}$.`,
        r`R_n = ${Rn}`,
        { prompt: r`Con esa fórmula, ¿cuánto vale $R_{10}$?`, answer: exactAns(r10) },
      ),
      step(
        r`Toma el límite cuando $n \to \infty$: ${rest.length === 1 ? r`el término con $\frac{1}{n}$ tiende` : r`los términos con $\frac{1}{n}$ y potencias mayores tienden`} a $0$.`,
        r`\lim_{n \to \infty} R_n = ${fmt.num(value)} = \int_{${a}}^{${b}} \left(${P.toLatex('x')}\right) dx`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer una integral en un límite de sumas                   */
/* -------------------------------------------------------------------------- */

function identificarIntegral(rng: Rng, level: Level): Problem {
  let P: Poly;
  let a: number;
  let L: number;
  if (level === 1) {
    P = Poly.of(rng.int(1, 4), rng.int(-3, 5));
    a = 0;
    L = rng.int(2, 5);
  } else if (level === 2) {
    P = rng.bool() ? Poly.of(1, 0, rng.int(-3, 4)) : Poly.of(rng.int(1, 3), rng.int(-3, 3), 0);
    a = rng.int(0, 3);
    L = rng.int(2, 4);
  } else {
    P = rng.bool() ? Poly.of(rng.int(1, 2), rng.int(-2, 2), rng.int(-3, 3), 0) : Poly.of(rng.int(1, 2), rng.int(-3, 3), rng.int(-3, 3));
    a = rng.int(-3, 2);
    L = rng.int(2, 4);
  }
  const b = a + L;
  const xi = a === 0 ? liTex(L) : `${a} + ${liTex(L)}`;
  const inner = polyWith(P, xi, a === 0);
  const sumTex = String.raw`\lim_{n \to \infty} \sum_{i=1}^{n} \left[ ${inner} \right] \frac{${L}}{n}`;
  const dx = r`\frac{${L}}{n}`;

  return {
    variant: 'identificar-integral',
    statement: r`El límite $${sumTex}$ es el valor de una integral definida $\int_{${a}}^{b} f(x)\,dx$ (con límite inferior $${a}$). Halla el límite superior $b$ y la función $f(x)$.`,
    answer: ans.multi([
      [r`$b =$`, ans.num(b)],
      [r`$f(x) =$`, ans.expr(P.toExpr('x'))],
    ]),
    oracle: [
      { kind: 'value', expr: String(b), part: 0 },
      { kind: 'equiv', expr: P.toExpr('x'), part: 1, vars: ['x'] },
    ],
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`Compara con $\lim_{n\to\infty}\sum f(x_i)\,\Delta x$: el factor $${dx}$ es $\Delta x = \frac{b-a}{n}$. Con él y con $a = ${a}$ puedes despejar $b$.`,
      r`Los puntos $x_i = a + i\,\Delta x$ aparecen dentro de los corchetes: donde ves ese bloque, escribe $x$ y obtendrás $f(x)$.`,
    ],
    solution: [
      step(
        r`El factor que está fuera de los corchetes es el ancho $\Delta x$. Igualarlo con $\frac{b - a}{n}$ da el límite superior.`,
        r`\Delta x = ${dx} = \frac{b - ${fmt.paren(a)}}{n} \;\Rightarrow\; b - ${fmt.paren(a)} = ${L} \;\Rightarrow\; b = ${b}`,
        { prompt: r`¿Cuánto mide el intervalo de integración, $b - ${fmt.paren(a)}$?`, answer: ans.num(L) },
      ),
      step(
        r`Los puntos de muestra (extremos derechos) son $x_i = a + i\,\Delta x$. Comprueba que ese bloque aparece dentro de los corchetes.`,
        r`x_i = ${xi}`,
      ),
      step(
        r`Dentro de los corchetes está $f(x_i)$. Reemplaza $x_i$ por $x$ para obtener la función.`,
        r`f(x) = ${P.toLatex('x')}`,
      ),
      step(r`Entonces el límite es la integral definida:`, r`\int_{${a}}^{${b}} \left(${P.toLatex('x')}\right) dx`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tomar el límite de R_n dado                                    */
/* -------------------------------------------------------------------------- */

function limiteDeSuma(rng: Rng, level: Level): Problem {
  const { P, a, b } = pickPoly(rng, level === 1 ? 2 : level);
  const coefs = rightRiemannCoefs(P, F(a), F(b));
  checkRn(P, a, b, coefs);
  const p = P.degree;
  let D = 1;
  for (const c of coefs) D = (D * c.d) / gcd2(D, c.d);
  // Numerador N(n) = D · (c0 n^p + c1 n^(p-1) + … + cp)
  const numerator = Poly.of(...coefs.map((c) => c.mul(D)));
  const den = `${D === 1 ? '' : D}${npow(p)}`;
  const value = coefs[0]!;
  const lead = numerator.lead;
  const denLead = F(D);

  const traps = cleanTraps(value.toNumber(), [
    { value: coefs.reduce((s, c) => s.add(c), F(0)).toNumber(), message: r`Cuando $n \to \infty$, los términos con $\frac{1}{n}$ tienden a $0$: no se suman al resultado.` },
    ...(coefs.length > 1 ? [{ value: coefs[1]!.toNumber(), message: r`Tomaste el coeficiente de $\frac{1}{n}$. El límite es lo que queda cuando esos términos desaparecen: el término constante.` }] : []),
  ]);

  return {
    variant: 'limite-de-suma',
    statement: r`Para $f(x) = ${P.toLatex('x')}$ en $[${a}, ${b}]$, la suma de Riemann con extremos derechos y $n$ subintervalos es $R_n = \frac{${numerator.toLatex('n')}}{${den}}$. Usa el límite de $R_n$ para calcular $\int_{${a}}^{${b}} \left(${P.toLatex('x')}\right) dx$. ${EXACT_NOTE}`,
    answer: exactAns(value),
    oracle: { kind: 'integral', f: P.toExpr('x'), a, b },
    traps,
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`La integral es $\lim_{n\to\infty} R_n$. Divide numerador y denominador entre $${npow(p)}$, la mayor potencia de $n$.`,
      r`Los términos de la forma $\frac{k}{n}$, $\frac{k}{n^{2}}$ tienden a $0$ cuando $n$ crece.`,
    ],
    solution: [
      step(
        r`Por definición, la integral definida es el límite de las sumas de Riemann cuando el número de subintervalos crece.`,
        r`\int_{${a}}^{${b}} f(x)\,dx = \lim_{n \to \infty} \frac{${numerator.toLatex('n')}}{${den}}`,
      ),
      step(
        r`Divide cada término del numerador y del denominador entre $${npow(p)}$.`,
        r`\lim_{n \to \infty} \left( ${rnTex(coefs)} \right)`,
        { prompt: r`¿Cuál es el cociente de los coeficientes de $${npow(p)}$ (numerador entre denominador)?`, answer: exactAns(lead.div(denLead)) },
      ),
      step(
        r`Cada término con $n$ en el denominador tiende a $0$; solo queda el término constante.`,
        r`\lim_{n \to \infty} R_n = ${fmt.num(value)}`,
      ),
    ],
  };
}

function gcd2(a: number, b: number): number {
  return b === 0 ? a : gcd2(b, a % b);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const RN_ROWS = [4, 8, 16, 100].map((n) => {
  const rn = F(8, 3).add(F(4, n)).add(F(4, 3 * n * n));
  return [String(n), fmt.dec(rn.toNumber(), 4)];
});

export default defineTopic({
  id: 'integral-definida/sumas-riemann',

  lesson: {
    intro: r`Una **suma de Riemann** suma las áreas de rectángulos, uno por cada subintervalo, con la altura medida en un punto de muestra cualquiera. Si al usar cada vez más rectángulos la suma se acerca a un número, ese número es la **integral definida** $\int_a^b f(x)\,dx$. Así se define con precisión el área bajo una curva, y también se puede calcular con un límite.`,

    visual: {
      text: r`Las figuras muestran $f(x) = x^{2}$ en $[0, 2]$ con extremos derechos. Con $n = 4$ rectángulos \azul{azules} de ancho $\Delta x = \frac{1}{2}$ la suma se pasa del área; con $n = 8$ y $\Delta x = \frac{1}{4}$ las puntas que sobresalen son mucho menores:

$$R_n = \sum_{i=1}^{n} \verde{f(x_i)}\,\azul{\Delta x}, \qquad \azul{\Delta x} = \frac{b - a}{n}, \qquad x_i = a + i\,\azul{\Delta x}$$

Cada altura es un valor \verde{$f(x_i)$} sobre la curva \rojo{roja}. En la tabla, los valores de $R_n$ se acercan a $\frac{8}{3} \approx 2.6667$ cuando $n$ crece: ese número al que tienden es la integral.`,
      figures: [
        {
          figure: graph({
            x: [-0.2, 2.4],
            y: [-0.4, 4.8],
            fns: [{ expr: 'x^2', color: 'rojo' }],
            areas: [1, 2, 3, 4].map((i) => ({ expr: String((i / 2) ** 2), from: (i - 1) / 2, to: i / 2, color: 'azul' as const })),
            alt: 'Parábola roja de cero a dos con cuatro rectángulos azules de altura igual al valor de la curva en el extremo derecho; sobresalen un poco de la curva.',
          }),
          caption: r`$n = 4$: $R_4 = \frac{1}{2}\left(\frac{1}{4} + 1 + \frac{9}{4} + 4\right) = 3.75$.`,
        },
        {
          figure: graph({
            x: [-0.2, 2.4],
            y: [-0.4, 4.8],
            fns: [{ expr: 'x^2', color: 'rojo' }],
            areas: Array.from({ length: 8 }, (_, j) => ({ expr: String(((j + 1) / 4) ** 2), from: j / 4, to: (j + 1) / 4, color: 'azul' as const })),
            alt: 'La misma parábola con ocho rectángulos azules más angostos; casi no sobresalen de la curva.',
          }),
          caption: r`$n = 8$: $R_8 = 3.1875$. Más rectángulos, mejor aproximación.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`$R_n = \frac{8}{3} + \frac{4}{n} + \frac{4}{3n^{2}}$`],
            rows: RN_ROWS,
            alt: 'Tabla con n igual a cuatro, ocho, dieciséis y cien, y el valor de la suma de Riemann: tres punto siete cinco, tres punto uno ocho siete cinco, dos punto nueve dos uno nueve y dos punto siete cero seis ocho.',
          }),
          caption: r`Los valores se acercan a $\frac{8}{3}$: $\lim_{n\to\infty} R_n = \frac{8}{3} = \int_0^2 x^{2}\,dx$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para encontrar el área bajo una curva, la cubrimos con rectángulos delgados y sumamos sus áreas. A esa suma se le llama suma de Riemann. ' +
        'El ancho de cada rectángulo es la longitud del intervalo entre el número de rectángulos, y la altura es el valor de la función en el punto que elijas dentro de cada pedazo. ' +
        'Un solo valor de ene da solo una aproximación. Pero si haces que ene crezca cada vez más, los rectángulos se vuelven tan delgados que el error se desvanece. ' +
        'El número al que se acercan las sumas es la integral definida, y se escribe con una ese alargada, el límite inferior, el límite superior, la función y la letra de. ' +
        'Para calcularla con la definición, escribes la suma con las fórmulas de sumatorias, la simplificas hasta que queda una constante más términos con uno entre ene, y esos términos se hacen cero al tomar el límite. ' +
        'Lo que queda es el área.',
      mnemonic: 'Ancho por altura, sumo todo, ene al infinito: el límite es la integral.',
      selfTalk: '¿Por qué hace falta tomar el límite cuando el número de rectángulos crece? ¿Qué pasa con los términos que llevan uno entre ene?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ definida en $[a, b]$. Una partición con subintervalos $[x_{i-1}, x_i]$ y puntos de muestra $x_i^{*} \in [x_{i-1}, x_i]$ da la **suma de Riemann**

$$\sum_{i=1}^{n} f(x_i^{*})\,\Delta x_i, \qquad \Delta x_i = x_i - x_{i-1}.$$

La **integral definida** de $f$ de $a$ a $b$ es el límite de esas sumas cuando el ancho máximo de los subintervalos tiende a $0$, si existe:

$$\int_a^b f(x)\,dx = \lim_{n \to \infty} \sum_{i=1}^{n} f(x_i^{*})\,\Delta x.$$

Si $f$ es continua en $[a, b]$, el límite existe y no depende de los puntos de muestra.

**Procedimiento (extremos derechos).**

1. $\Delta x = \frac{b-a}{n}$ y $x_i = a + i\,\Delta x$.
2. Sustituye $f(x_i)$, desarrolla y separa en sumatorias de $1, i, i^{2}, \dots$.
3. Aplica las fórmulas de sumatorias y simplifica $R_n$.
4. Toma el límite: los términos $\frac{k}{n^{m}}$ ($m \ge 1$) tienden a $0$.

**Notas.**

- En $\int_a^b f(x)\,dx$, $x$ es una variable muda: $\int_a^b f(t)\,dt$ es el mismo número.
- Si $f$ toma valores negativos, la integral cuenta esa parte con signo negativo.`,
      terms: [
        { term: 'Suma de Riemann', def: r`Suma $\sum f(x_i^{*})\,\Delta x_i$ de áreas de rectángulos con alturas en puntos de muestra.` },
        { term: 'Integral definida', def: r`Límite de las sumas de Riemann cuando el ancho de los subintervalos tiende a cero; se escribe $\int_a^b f(x)\,dx$.` },
        { term: 'Partición', def: r`División de $[a, b]$ en subintervalos $[x_{i-1}, x_i]$.` },
        { term: 'Variable muda', def: r`La letra de integración: puede cambiarse sin alterar el valor de la integral.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $n$ para ver cómo se comporta $R_n$ para $f(x) = x^{2}$ en $[0, 2]$. Antes de moverlo, **predice**: ¿$R_n$ crecerá o decrecerá al aumentar $n$? Luego: 1) pon $n = 4$ y comprueba que $R_4 = 3.75$ con la fórmula; 2) calcula a mano $R_{10}$ y compáralo con el indicador; 3) encuentra el valor más pequeño de $n$ para el que el error sea menor que $0.5$; 4) ¿existe algún $n$ para el que el error sea cero? Explica por qué los términos con $\frac{1}{n}$ son los que desaparecen.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 20, step: 1, value: 4 }],
        graph: graph({
          x: [0, 21],
          y: [2, 9],
          fns: [{ expr: '8/3 + 4/x + 4/(3*x^2)', color: 'azul', domain: [0.5, 21] }],
          hlines: [{ at: 8 / 3, color: 'rojo', dashed: true, label: r`\frac{8}{3}` }],
          points: [{ x: 'n', y: '8/3 + 4/n + 4/(3*n^2)', color: 'naranja' }],
          alt: 'Curva azul que baja hacia una recta roja punteada en ocho tercios; un punto naranja marca el valor de la suma de Riemann para el número de rectángulos elegido.',
        }),
        readouts: [
          { label: r`$R_n$`, expr: '8/3 + 4/n + 4/(3*n^2)', decimals: 4 },
          { label: r`Error $R_n - \frac{8}{3}$`, expr: '4/n + 4/(3*n^2)', decimals: 4 },
        ],
        prompt: r`La curva \azul{azul} es $R_n = \frac{8}{3} + \frac{4}{n} + \frac{4}{3n^{2}}$ y la recta \rojo{roja} es el valor de la integral. Observa cómo el punto \naranja{naranja} se acerca a ella.`,
      },
    },

    formulas: [
      r`\Delta x = \frac{b-a}{n}, \qquad x_i = a + i\,\Delta x`,
      r`\int_a^b f(x)\,dx = \lim_{n \to \infty} \sum_{i=1}^{n} f(x_i)\,\Delta x`,
      r`\sum_{i=1}^{n} i = \frac{n(n+1)}{2}, \quad \sum_{i=1}^{n} i^{2} = \frac{n(n+1)(2n+1)}{6}`,
      r`\lim_{n \to \infty} \frac{k}{n^{m}} = 0 \quad (m \ge 1)`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{n\to\infty}\left(3 + \frac{2}{n}\right) = 5$`,
        right: r`$\lim_{n\to\infty}\left(3 + \frac{2}{n}\right) = 3$`,
        why: r`Los términos con $n$ en el denominador tienden a $0$ cuando $n$ crece. Solo sobrevive la parte constante.`,
      },
      {
        wrong: r`En $[2, 5]$: $x_i = i\,\Delta x$`,
        right: r`$x_i = 2 + i\,\Delta x$`,
        why: r`Los puntos parten de $a$, no de $0$: $x_i = a + i\,\Delta x$. Solo cuando $a = 0$ coincide con $i\,\Delta x$.`,
      },
      {
        wrong: r`$\Delta x = b - a$`,
        right: r`$\Delta x = \frac{b - a}{n}$`,
        why: r`El ancho de cada rectángulo es la longitud del intervalo repartida entre los $n$ subintervalos; al ir $n \to \infty$ el ancho tiende a $0$.`,
      },
    ],

    realWorld: r`La integral definida es la herramienta para sumar cantidades que cambian de forma continua: el trabajo de una fuerza variable, la masa de una varilla de densidad variable o el agua que fluye por un canal.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'calcular-limite':
        return calcularLimite(rng, level);
      case 'identificar-integral':
        return identificarIntegral(rng, level);
      case 'limite-de-suma':
        return limiteDeSuma(rng, level);
      default:
        return sumaGeneral(rng, level);
    }
  },
});
