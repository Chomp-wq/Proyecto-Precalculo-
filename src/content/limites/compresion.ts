/**
 * Teorema de compresión (del sándwich): si g ≤ f ≤ h y g, h tienen el mismo límite L, f también.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { factorEx, factorTex, linEx, linTex } from './_limites-b';

const VARIANTS = ['cotas-dadas', 'oscilante', 'infinito', 'elegir-cotas'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const frac = (n: number, d = 1): Frac => Frac.of(n, d);

/** Respuesta de un límite finito. */
function limAnswer(v: Frac): SimpleAnswer {
  return v.isZero() ? ans.num(0) : ans.frac(v.n, v.d);
}

/** Expresión de un racional entre paréntesis para el motor. */
const exFrac = (v: Frac): string => `(${v.toExpr()})`;

/** Polinomio con x sustituida por `a`, sin evaluar: `-(-2)^{2} + 6\cdot(-2) - 2`. */
function substTex(p: Poly, a: number): string {
  const parts: { neg: boolean; body: string }[] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    const abs = c.abs();
    const pow = k === 0 ? '' : `${fmt.paren(a)}${k > 1 ? `^{${k}}` : ''}`;
    let body: string;
    if (k === 0) body = fmt.num(abs);
    else body = abs.equals(1) ? pow : `${fmt.num(abs)} \\cdot ${pow}`;
    parts.push({ neg: c.sign() < 0, body });
  }
  return parts.map((q, i) => (i === 0 ? (q.neg ? `-${q.body}` : q.body) : `${q.neg ? '-' : '+'} ${q.body}`)).join(' ');
}

const limAt = (a: number | 'inf'): string => (a === 'inf' ? r`\lim_{x \to \infty}` : r`\lim_{x \to ${fmt.num(a)}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: cotas dadas                                                    */
/* -------------------------------------------------------------------------- */

function cotasDadas(rng: Rng, level: Level): Problem {
  const useAbs = level === 3 && rng.bool(0.6);
  const a = level === 1 ? rng.intNZ(-3, 3) : rng.intNZ(-5, 5);
  let L = frac(rng.intNZ(-6, 6));
  if (level === 3 && rng.bool(0.5)) L = frac(rng.intNZ(-7, 7), rng.pick([2, 3, 4]));
  const sub = a === 0 ? Poly.x() : Poly.of(1, -a); // x − a

  if (!useAbs) {
    const p = rng.intNZ(-4, 4);
    const q1 = level === 1 ? 0 : rng.int(1, 3);
    const q2 = rng.int(1, 3);
    const base = Poly.constant(L).add(sub.scale(p));
    const g = base.sub(sub.pow(2).scale(q1));
    const h = base.add(sub.pow(2).scale(q2));
    const gT = g.toLatex();
    const hT = h.toLatex();
    const aTex = fmt.num(a);
    return {
      variant: 'cotas-dadas',
      statement: r`Se sabe que $${gT} \le f(x) \le ${hT}$ para todo $x$. Calcula $\lim_{x \to ${aTex}} f(x)$.`,
      answer: limAnswer(L),
      oracle: [
        { kind: 'value', expr: g.toExpr(), at: { x: a } },
        { kind: 'value', expr: h.toExpr(), at: { x: a } },
      ],
      seconds: level === 1 ? 60 : 90,
      hints: [
        r`No hace falta conocer $f$: está atrapada entre dos funciones. Calcula el límite de cada cota en $x = ${aTex}$; como son polinomios, basta sustituir.`,
        r`Si los dos límites de las cotas coinciden, ese valor común es el límite de $f$.`,
      ],
      solution: [
        step(
          r`La función $f$ está «atrapada» entre $g(x) = ${gT}$ y $h(x) = ${hT}$. El teorema de compresión dice que, si las dos cotas tienen el mismo límite $L$ en $x = ${aTex}$, entonces $f$ también tiene límite $L$.`,
        ),
        step(
          r`Calcula el límite de la cota inferior. Como $g$ es un polinomio, se sustituye $x = ${aTex}$.`,
          r`\lim_{x \to ${aTex}} g(x) = ${substTex(g, a)} = ${fmt.num(L)}`,
          { prompt: r`¿Cuánto vale $\lim_{x \to ${aTex}} g(x)$?`, answer: limAnswer(L) },
        ),
        step(
          r`Haz lo mismo con la cota superior.`,
          r`\lim_{x \to ${aTex}} h(x) = ${substTex(h, a)} = ${fmt.num(L)}`,
        ),
        step(
          r`Las dos cotas tienen el mismo límite, $${fmt.num(L)}$. Por el teorema de compresión, $f$ también.`,
          r`\lim_{x \to ${aTex}} f(x) = ${fmt.num(L)}`,
        ),
      ],
    };
  }

  // Nivel 3: forma con valor absoluto  |f(x) − L| ≤ k|x − a|^n
  const k = rng.int(1, 5);
  const n = rng.pick([1, 2]);
  const aTex = fmt.num(a);
  const absBase = `|${linTex(a)}|`;
  const rhs = fmt.coef(k, n === 1 ? absBase : `${absBase}^{${n}}`);
  const hyp = r`\left| ${fmt.terms([[1, 'f(x)'], [L.neg(), '']])} \right| \le ${rhs}`;
  const bound = (sg: 1 | -1): string => `${exFrac(L)} ${sg > 0 ? '+' : '-'} ${k}*abs(${a === 0 ? 'x' : linEx(a)})^${n}`;
  const lowT = fmt.terms([[L, ''], [-k, n === 1 ? absBase : `${absBase}^{${n}}`]]);
  const highT = fmt.terms([[L, ''], [k, n === 1 ? absBase : `${absBase}^{${n}}`]]);
  const powEnd = n === 1 ? r`|${linTex(a)}|` : r`|${linTex(a)}|^{${n}}`;

  return {
    variant: 'cotas-dadas',
    statement: r`Se sabe que $${hyp}$ para todo $x$. Calcula $\lim_{x \to ${aTex}} f(x)$.`,
    answer: limAnswer(L),
    oracle: [
      { kind: 'value', expr: bound(-1), at: { x: a } },
      { kind: 'value', expr: bound(1), at: { x: a } },
    ],
    seconds: 110,
    hints: [
      r`Recuerda que $|u| \le v$ equivale a $-v \le u \le v$. Úsalo para escribir $f(x)$ entre dos funciones.`,
      r`Calcula el límite de cada cota: $\lim_{x \to ${aTex}} ${powEnd}$ vale $0$.`,
    ],
    solution: [
      step(
        r`Un valor absoluto acotado, $|u| \le v$, significa $-v \le u \le v$. Aplícalo a $u = ${fmt.terms([[1, 'f(x)'], [L.neg(), '']])}$.`,
        r`-${rhs} \le ${fmt.terms([[1, 'f(x)'], [L.neg(), '']])} \le ${rhs}`,
      ),
      step(
        r`Suma $${fmt.num(L)}$ en las tres partes para dejar $f(x)$ sola en el centro.`,
        r`${lowT} \le f(x) \le ${highT}`,
      ),
      step(
        r`Calcula el límite de cada cota: $${powEnd}$ tiende a $0$ cuando $x \to ${aTex}$, así que las dos cotas tienden a $${fmt.num(L)}$.`,
        r`\lim_{x \to ${aTex}} \left(${lowT}\right) = ${fmt.num(L)} \qquad \lim_{x \to ${aTex}} \left(${highT}\right) = ${fmt.num(L)}`,
        { prompt: r`¿Cuánto vale $\lim_{x \to ${aTex}} ${powEnd}$?`, answer: ans.num(0) },
      ),
      step(
        r`Las dos cotas tienen el mismo límite. Por el teorema de compresión:`,
        r`\lim_{x \to ${aTex}} f(x) = ${fmt.num(L)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: oscilante cerca de un punto                                    */
/* -------------------------------------------------------------------------- */

interface Osc {
  fn: 'sen' | 'cos';
}

const oscTex = (o: Osc, arg: string): string => (o.fn === 'sen' ? r`\sen\left(${arg}\right)` : r`\cos\left(${arg}\right)`);
const oscEx = (o: Osc, arg: string): string => `${o.fn === 'sen' ? 'sin' : 'cos'}(${arg})`;

function oscilante(rng: Rng, level: Level): Problem {
  const o: Osc = { fn: rng.pick(['sen', 'cos']) };
  const m = rng.pick([1, 1, 2, 3, 5]);
  const k = level === 3 ? rng.pick([2, 4]) : level === 2 ? rng.pick([2, 2, 4]) : 2;
  const a = level === 3 ? rng.intNZ(-4, 4) : 0;
  let c = frac(0);
  if (level === 2) c = frac(rng.intNZ(-6, 6));
  if (level === 3) c = rng.bool(0.5) ? frac(rng.intNZ(-7, 7), rng.pick([2, 3, 4])) : frac(rng.intNZ(-6, 6));
  const p = level === 1 ? 1 : rng.intNZ(-3, 3);
  const ap = Math.abs(p);

  const uTex = a === 0 ? 'x' : linTex(a);
  const uEx = a === 0 ? 'x' : `(${linEx(a)})`;
  const upTex = factorTex(a, k); // x^{2} o (x - 3)^{2}
  const argTex = r`\frac{${m}}{${uTex}}`;
  const argEx = `${m}/${uEx}`;
  const oscT = oscTex(o, argTex);
  const fTex = fmt.terms([[c, ''], [p, `${upTex}${oscT}`]]);
  const fEx = `${exFrac(c)} + (${p})*${factorEx(a, k)}*${oscEx(o, argEx)}`;
  const aTex = fmt.num(a);
  const mid = fmt.coef(p, `${upTex}${oscT}`);
  const lowCoef = fmt.coef(-ap, upTex);
  const highCoef = fmt.coef(ap, upTex);
  const lowAll = fmt.terms([[c, ''], [-ap, upTex]]);
  const highAll = fmt.terms([[c, ''], [ap, upTex]]);
  const lim = limAt(a);
  const named = c.isZero() ? '' : r` Sumando $${fmt.num(c)}$ a las tres partes queda $f$ en el centro.`;

  const steps: SolutionStep[] = [
    step(
      r`Cerca de $x = ${aTex}$ (con $x \neq ${aTex}$), el argumento $${argTex}$ no tiene límite: $f$ oscila sin parar y no se puede sustituir ni usar el límite del producto. En cambio, el ${o.fn === 'sen' ? 'seno' : 'coseno'} de **cualquier** número está entre $-1$ y $1$.`,
      r`-1 \le ${oscT} \le 1`,
    ),
    step(
      p === 1
        ? r`El factor $${upTex}$ es no negativo (potencia par), así que multiplicar por él no cambia el sentido de las desigualdades.${named}`
        : r`El factor $${upTex}$ es no negativo (potencia par) y $|${oscT}| \le 1$, así que el producto cumple $\left|${mid}\right| \le ${highCoef}$: queda entre $${lowCoef}$ y $${highCoef}$.${named}`,
      c.isZero() ? r`${lowCoef} \le ${mid} \le ${highCoef}` : r`${lowAll} \le f(x) \le ${highAll}`,
    ),
    step(
      r`Calcula el límite de cada cota. $${upTex}$ tiende a $0$ cuando $x \to ${aTex}$, así que ambas cotas tienden a $${fmt.num(c)}$.`,
      r`${lim} \left(${lowAll}\right) = ${fmt.num(c)} \qquad ${lim} \left(${highAll}\right) = ${fmt.num(c)}`,
      { prompt: r`¿A qué valor tienden las dos cotas cuando $x \to ${aTex}$?`, answer: limAnswer(c) },
    ),
    step(
      r`Las dos cotas tienen el mismo límite. Por el teorema de compresión, $f$ lo comparte.`,
      r`${lim} f(x) = ${fmt.num(c)}`,
    ),
  ];

  return {
    variant: 'oscilante',
    statement: r`Calcula $${lim} ${c.isZero() ? fTex : r`\left(${fTex}\right)`}$. Usa el teorema de compresión.`,
    answer: limAnswer(c),
    oracle: { kind: 'limit', f: fEx, at: a },
    seconds: level === 1 ? 80 : 120,
    hints: [
      r`No puedes usar el límite del producto porque $${oscT}$ no tiene límite en $x = ${aTex}$. Acota esa parte con $-1 \le ${o.fn === 'sen' ? r`\sen` : r`\cos`}\,\theta \le 1$.`,
      r`Multiplica las desigualdades por ${ap === 1 ? `$${upTex}$` : `$${ap}${upTex}$`} (que es positivo o cero) y calcula el límite de las dos cotas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: x → ∞                                                          */
/* -------------------------------------------------------------------------- */

function infinito(rng: Rng, level: Level): Problem {
  const o: Osc = { fn: rng.pick(['sen', 'cos']) };
  const oscName = o.fn === 'sen' ? r`\sen x` : r`\cos x`;
  const oscEng = o.fn === 'sen' ? 'sin(x)' : 'cos(x)';
  const A = rng.int(1, level === 3 ? 4 : 3);
  let denPoly: Poly;
  let top: string;
  let topEx: string;
  let ratio: Frac;
  let pTerm: Poly;

  if (level === 1) {
    const j = rng.pick([1, 2]);
    const q = rng.int(1, 3);
    const rr = rng.int(1, 5);
    denPoly = Poly.of(...(j === 1 ? [q, rr] : [q, 0, rr]));
    pTerm = Poly.constant(0);
    top = fmt.coef(A, oscName);
    topEx = `${A}*${oscEng}`;
    ratio = frac(0);
  } else if (level === 2) {
    let p = 1;
    let q = 1;
    for (let i = 0; i < 100; i++) {
      p = rng.intNZ(-6, 6);
      q = rng.int(1, 4);
      if (p !== q) break;
    }
    const rr = rng.intNZ(-5, 5);
    denPoly = Poly.of(q, rr);
    pTerm = Poly.of(p, 0);
    top = fmt.terms([[p, 'x'], [A, oscName]]);
    topEx = `${ex.terms([[p, 'x']])} + ${A}*${oscEng}`;
    ratio = frac(p, q);
  } else {
    let p = 1;
    let q = 2;
    for (let i = 0; i < 100; i++) {
      p = rng.intNZ(-7, 7);
      q = rng.int(2, 5);
      if (gcd(Math.abs(p), q) === 1) break;
    }
    const rr = rng.intNZ(-5, 5);
    const ss = rng.intNZ(-6, 6);
    denPoly = Poly.of(q, rr, ss);
    pTerm = Poly.of(p, 0, 0);
    top = fmt.terms([[p, 'x^{2}'], [A, oscName]]);
    topEx = `${ex.terms([[p, 'x^2']])} + ${A}*${oscEng}`;
    ratio = frac(p, q);
  }

  const denT = denPoly.toLatex();
  const denE = `(${denPoly.toExpr()})`;
  const f = r`\dfrac{${top}}{${denT}}`;
  const lowTop = level === 1 ? `-${A}` : fmt.terms([[pTerm.coef(pTerm.degree), pTerm.degree === 2 ? 'x^{2}' : 'x'], [-A, '']]);
  const highTop = level === 1 ? `${A}` : fmt.terms([[pTerm.coef(pTerm.degree), pTerm.degree === 2 ? 'x^{2}' : 'x'], [A, '']]);
  const g = r`\dfrac{${lowTop}}{${denT}}`;
  const h = r`\dfrac{${highTop}}{${denT}}`;
  const xTop = denPoly.degree === 2 ? r`x^{2}` : 'x';

  const steps: SolutionStep[] = [
    step(
      r`El ${o.fn === 'sen' ? 'seno' : 'coseno'} de cualquier número está entre $-1$ y $1$. Esto acota la parte oscilante del numerador.`,
      level === 1 ? r`-${A} \le ${fmt.coef(A, oscName)} \le ${A}` : r`${lowTop} \le ${top} \le ${highTop}`,
    ),
    step(
      r`Para $x$ grande el denominador $${denT}$ es positivo, así que dividir entre él conserva el sentido de las desigualdades.`,
      r`${g} \le f(x) \le ${h}`,
    ),
    step(
      level === 1
        ? r`El numerador de cada cota es constante y el denominador crece sin límite: las dos cotas tienden a $0$.`
        : r`Divide numerador y denominador de cada cota entre $${xTop}$: los términos con $x$ en el denominador tienden a $0$ y quedan los coeficientes principales, $${fmt.num(pTerm.coef(pTerm.degree))}$ arriba y $${fmt.num(denPoly.coef(denPoly.degree))}$ abajo.`,
      r`\lim_{x \to \infty} ${g} = \lim_{x \to \infty} ${h} = ${fmt.num(ratio)}`,
      { prompt: r`¿A qué valor tienden las dos cotas cuando $x \to \infty$?`, answer: limAnswer(ratio) },
    ),
    step(
      r`Las dos cotas tienen el mismo límite. Por el teorema de compresión, $f$ también.`,
      r`\lim_{x \to \infty} f(x) = ${fmt.num(ratio)}`,
    ),
  ];

  return {
    variant: 'infinito',
    statement: r`Calcula $\lim_{x \to \infty} ${f}$.${level < 3 ? ' Usa el teorema de compresión.' : ''}`,
    answer: limAnswer(ratio),
    oracle: { kind: 'limit', f: `(${topEx})/${denE}`, at: 'inf' },
    seconds: level === 1 ? 60 : level === 2 ? 100 : 130,
    hints: [
      r`No existe $\lim_{x \to \infty} ${oscName}$, pero sí sabes que $-1 \le ${oscName} \le 1$ para todo $x$. Usa esa acotación en el numerador.`,
      r`Divide las desigualdades entre el denominador (positivo para $x$ grande) y calcula el límite de las dos cotas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir las cotas correctas                                     */
/* -------------------------------------------------------------------------- */

function elegirCotas(rng: Rng, level: Level): Problem {
  const o: Osc = { fn: rng.pick(['sen', 'cos']) };
  const m = rng.pick([1, 2, 3]);
  const k = rng.pick([2, 4]);
  const a = level === 3 ? rng.intNZ(-4, 4) : 0;
  const p = level === 1 ? 1 : rng.int(2, 4);
  const uTex = a === 0 ? 'x' : linTex(a);
  const upTex = factorTex(a, k);
  const oscT = oscTex(o, r`\frac{${m}}{${uTex}}`);
  const aTex = fmt.num(a);
  const fTex = fmt.coef(p, `${upTex}${oscT}`);
  const pu = fmt.coef(p, upTex);
  const npu = fmt.coef(-p, upTex);

  const correct = r`$${npu} \le f(x) \le ${pu}$`;
  const d1 = r`$-1 \le f(x) \le 1$`;
  const d2 = r`$0 \le f(x) \le ${pu}$`;
  const d3 = p > 1 ? r`$${fmt.coef(-1, upTex)} \le f(x) \le ${upTex}$` : r`$${npu} \le f(x) \le 1$`;

  const d3Why =
    p > 1
      ? r`la opción que ignora el factor $${p}$ es falsa: cuando $|${oscT}| = 1$, $f$ vale $\pm ${pu}$, que se sale de $\pm ${upTex}$.`
      : r`$${npu} \le f(x) \le 1$ es cierta cerca de $${aTex}$, pero su cota superior tiende a $1$ y no a $0$: no sirve.`;

  return {
    variant: 'elegir-cotas',
    statement: r`Se quiere calcular $\lim_{x \to ${aTex}} f(x)$ con $f(x) = ${fTex}$ usando el teorema de compresión. ¿Cuál de estos pares de desigualdades es verdadero para $x$ cerca de $${aTex}$ **y** permite concluir el límite?`,
    answer: ans.choice([correct, d1, d2, d3], 0),
    seconds: 60,
    hints: [
      r`Para que sirva, las dos cotas deben ser ciertas y deben tender al mismo valor cuando $x \to ${aTex}$.`,
      r`Parte de $-1 \le ${oscT} \le 1$ y multiplica por ${p === 1 ? `$${upTex}$` : `$${p}${upTex}$`}, que nunca es negativo.`,
    ],
    solution: [
      step(
        r`El ${o.fn === 'sen' ? 'seno' : 'coseno'} de cualquier número está entre $-1$ y $1$, así que esto vale siempre que $x \neq ${aTex}$.`,
        r`-1 \le ${oscT} \le 1`,
      ),
      step(
        r`Multiplica por $${pu}$, que es mayor o igual que $0$ (potencia par), así que el sentido de las desigualdades se conserva.`,
        r`${npu} \le ${fTex} \le ${pu}`,
      ),
      step(
        r`Las otras opciones fallan. $-1 \le f(x) \le 1$ es cierta cerca de $${aTex}$, pero sus cotas tienden a $-1$ y a $1$, que son distintos. La que empieza en $0$ es falsa porque $f$ toma valores negativos. Y ${d3Why}`,
      ),
      step(
        r`Las dos cotas de la opción correcta tienden a $0$ cuando $x \to ${aTex}$, así que el teorema de compresión da el límite.`,
        r`\lim_{x \to ${aTex}} f(x) = 0`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/compresion',

  lesson: {
    intro: r`A veces una función es demasiado complicada para evaluar su límite directamente, pero sabes que queda atrapada entre otras dos. El **teorema de compresión** dice: si $g(x) \le f(x) \le h(x)$ cerca de $a$ y tanto $g$ como $h$ tienen límite $L$ en $a$, entonces $f$ también lo tiene y vale $L$. La función queda «aplastada» entre las dos cotas, como el relleno de un sándwich.`,

    visual: {
      text: r`En la primera gráfica, la parábola \rojo{roja} $g(x) = 2 - (x - 1)^{2}$ y la parábola \azul{azul} $h(x) = 2 + (x - 1)^{2}$ se tocan en el punto \morado{$(1, 2)$}. La curva \verde{verde} $f(x) = 2 + (x - 1)^{2}\,\sen(5x)$ nunca sale de entre ellas. Al acercarte a $x = 1$ el pasillo se cierra, y a $f$ no le queda más remedio que pasar por \morado{el punto $(1, 2)$}:

$$\lim_{x \to 1} \rojo{g(x)} = \lim_{x \to 1} \azul{h(x)} = \morado{2} \quad \Longrightarrow \quad \lim_{x \to 1} \verde{f(x)} = \morado{2}$$

La segunda gráfica muestra el mismo truco en el infinito: \verde{$\dfrac{\sen x}{x}$} está entre \rojo{$-\dfrac{1}{x}$} y \azul{$\dfrac{1}{x}$}, que se pegan al eje cuando $x$ crece, y por eso $\dfrac{\sen x}{x} \to 0$.`,
      figures: [
        {
          figure: graph({
            x: [-0.4, 2.4],
            y: [0, 4],
            fns: [
              { expr: '2-(x-1)^2', color: 'rojo' },
              { expr: '2+(x-1)^2', color: 'azul' },
              { expr: '2+(x-1)^2*sin(5x)', color: 'verde' },
            ],
            points: [{ x: 1, y: 2, color: 'morado', label: r`(1, 2)` }],
            alt: `Dos parábolas, una roja que abre hacia abajo y una azul que abre hacia arriba, que se tocan en el punto uno coma dos. Entre ellas, una curva verde ondulada que siempre queda dentro del espacio entre las parábolas y pasa por ese punto.`,
          }),
          caption: r`La curva \verde{verde} queda atrapada entre la \rojo{roja} y la \azul{azul}, que se juntan en \morado{$(1, 2)$}.`,
        },
        {
          figure: graph({
            x: [0.5, 30],
            y: [-1, 1],
            fns: [
              { expr: '-1/x', color: 'rojo' },
              { expr: '1/x', color: 'azul' },
              { expr: 'sin(x)/x', color: 'verde' },
            ],
            alt: `Tres curvas para equis desde medio hasta treinta. La curva azul, uno entre equis, y la roja, menos uno entre equis, se acercan al eje horizontal. La curva verde, seno de equis entre equis, oscila entre ellas y también se aplasta contra el eje.`,
          }),
          caption: r`\verde{$\dfrac{\sen x}{x}$} oscila, pero entre \rojo{$-\dfrac{1}{x}$} y \azul{$\dfrac{1}{x}$}: su límite es $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un sándwich. El pan de arriba y el pan de abajo se van acercando hasta tocarse en un punto. Lo que haya en medio, por más que quiera moverse, queda aplastado y tiene que pasar justo por ese punto. Eso es el teorema de compresión. ' +
        'Dice así: si una función está siempre entre otras dos, y las dos de afuera se acercan al mismo número cuando equis se acerca a un valor, entonces la función de en medio también se acerca a ese número. ' +
        'Sirve cuando la función del centro es difícil, por ejemplo porque oscila muchísimo. Lo que sabemos es que el seno y el coseno nunca se salen de menos uno a uno. Si multiplicas eso por algo que se hace pequeño, como equis al cuadrado, el resultado se hace pequeño también. ' +
        'Cuidado: los dos panes tienen que acercarse al mismo número. Si uno va a menos uno y el otro a uno, no hay sándwich.',
      mnemonic: 'Dos panes, un mismo punto: lo que está en medio, también.',
      selfTalk: '¿Por qué equis al cuadrado por el seno de uno entre equis se acerca a cero, aunque el seno de uno entre equis oscile sin parar? Explícalo con la idea del sándwich.',
    },

    reading: {
      text: r`**Teorema de compresión.** Sean $f$, $g$ y $h$ funciones tales que $g(x) \le f(x) \le h(x)$ para todo $x$ en un intervalo abierto que contiene a $a$ (excepto, quizá, en $a$). Si
$$\lim_{x \to a} g(x) = \lim_{x \to a} h(x) = L,$$
entonces $\lim_{x \to a} f(x) = L$. El resultado vale también para $x \to \pm\infty$ si las desigualdades se cumplen para $x$ suficientemente grande (en valor absoluto).

**Consecuencia útil.** Si $|f(x)| \le h(x)$ y $\lim h(x) = 0$, entonces $\lim f(x) = 0$.

**Procedimiento.**

1. Identifica la parte de $f$ que no tiene límite (por ejemplo $\sen\frac{1}{x}$ o $\cos x$) y acótala: $-1 \le \sen\theta \le 1$ y $-1 \le \cos\theta \le 1$.
2. Multiplica (o divide) las desigualdades por el resto de la expresión, **cuidando su signo**: con un factor positivo o cero el sentido se conserva; con uno negativo se invierte.
3. Obtén dos cotas $g$ y $h$ y calcula sus límites.
4. Si coinciden, ese es el límite de $f$.

**Notas.**

- No hace falta saber de antemano que $\lim f$ existe: el teorema lo garantiza.
- Las dos cotas deben tener **el mismo** límite. Con $-1 \le f \le 1$ no se concluye nada.
- Con $x \to 0$ y factores como $x$ o $x^{3}$, que cambian de signo, usa $|x|$; con $x^{2}$ o $x^{4}$ no hace falta.`,
      terms: [
        { term: 'Teorema de compresión', def: r`Si $g \le f \le h$ cerca de $a$ y $\lim g = \lim h = L$, entonces $\lim f = L$.` },
        { term: 'Cota', def: r`Función (o número) que queda por encima (cota superior) o por debajo (cota inferior) de $f$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora el «sándwich» $g(x) = c - q(x - a)^{2}$, $h(x) = c + q(x - a)^{2}$ y la función atrapada $f(x) = c + q(x - a)^{2}\,\sen(6(x - a))$. Antes de mover cada deslizador, **predice** qué le pasará a $f$. 1) Mueve $a$ y $c$: ¿qué punto sigue siendo el de encuentro de las dos cotas? 2) Cambia $q$: ¿se cierra o se abre el pasillo? 3) Acércate mentalmente a $x = a$: ¿puede $f$ valer algo distinto de $c$ ahí? Anota qué valor tiene el límite en función de los deslizadores y compruébalo con las lecturas.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 0 },
          { name: 'c', label: 'c', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'q', label: 'q', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-5, 5],
          fns: [
            { expr: 'c-q*(x-a)^2', color: 'rojo' },
            { expr: 'c+q*(x-a)^2', color: 'azul' },
            { expr: 'c+q*(x-a)^2*sin(6*(x-a))', color: 'verde' },
          ],
          points: [{ x: 'a', y: 'c', color: 'morado' }],
          alt: `Dos parábolas, una roja que abre hacia abajo y una azul que abre hacia arriba, con el vértice común en el punto a coma c, y una curva verde ondulada que queda siempre entre ellas.`,
        }),
        readouts: [
          { label: r`Límite de las cotas en $x = a$`, expr: 'c', decimals: 2 },
          { label: r`$f(a + 0.1)$`, expr: 'c+q*0.01*sin(0.6)', decimals: 4 },
        ],
        prompt: r`La curva \verde{verde} nunca sale de la zona entre la \rojo{roja} y la \azul{azul}; fíjate en que $f(a + 0.1)$ ya está muy cerca de $c$.`,
      },
    },

    formulas: [
      r`g(x) \le f(x) \le h(x), \quad \lim_{x \to a} g(x) = \lim_{x \to a} h(x) = L \;\Longrightarrow\; \lim_{x \to a} f(x) = L`,
      r`|f(x)| \le h(x), \quad \lim_{x \to a} h(x) = 0 \;\Longrightarrow\; \lim_{x \to a} f(x) = 0`,
      r`-1 \le \sen\theta \le 1, \qquad -1 \le \cos\theta \le 1`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to 0} x\,\sen\frac{1}{x} = \lim_{x \to 0} x \cdot \lim_{x \to 0} \sen\frac{1}{x} = 0 \cdot \text{(no existe)}$, así que no existe`,
        right: r`$-|x| \le x\,\sen\frac{1}{x} \le |x|$ y $\lim_{x \to 0} |x| = 0$, así que el límite es $0$`,
        why: r`La ley del producto exige que **los dos** límites existan. Cuando uno no existe, esa ley no dice nada; la compresión sí resuelve el problema.`,
      },
      {
        wrong: r`$-1 \le x\,\sen\frac{1}{x} \le 1$, así que el límite está entre $-1$ y $1$`,
        right: r`$-|x| \le x\,\sen\frac{1}{x} \le |x|$, y las dos cotas tienden a $0$`,
        why: r`Las cotas deben tender al **mismo** número. Hay que conservar el factor que se hace pequeño ($x$) al acotar el seno.`,
      },
      {
        wrong: r`$-1 \le \sen\frac{1}{x} \le 1 \;\Rightarrow\; -x \le x\,\sen\frac{1}{x} \le x$`,
        right: r`$-|x| \le x\,\sen\frac{1}{x} \le |x|$`,
        why: r`Al multiplicar una desigualdad por un número negativo el sentido se invierte, y $x$ puede ser negativo. Multiplica por un factor que nunca sea negativo, como $|x|$ o $x^{2}$.`,
      },
    ],

    realWorld: r`El teorema de compresión es la herramienta con la que se demuestra que $\lim_{x \to 0} \frac{\sen x}{x} = 1$, el límite que justifica la aproximación $\sen\theta \approx \theta$ para ángulos pequeños, muy usada en física (por ejemplo, en el péndulo).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'oscilante':
        return oscilante(rng, level);
      case 'infinito':
        return infinito(rng, level);
      case 'elegir-cotas':
        return elegirCotas(rng, level);
      default:
        return cotasDadas(rng, level);
    }
  },
});
