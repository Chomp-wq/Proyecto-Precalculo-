/**
 * Teorema de los ceros racionales: candidatos, ceros reales y factorización.
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, Frac, Poly, quadraticRoots, divisors, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { factoredExpr, factoredTex, polyFromZeros, rationalCandidates, syntheticArray, synthetic, type Zero } from './_polinomiales-b';

const VARIANTS = ['candidatos', 'ceros-racionales', 'ceros-con-radicales', 'factorizar'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades de solución                                                     */
/* -------------------------------------------------------------------------- */

function candOrder(a: Frac, b: Frac): number {
  const ai = a.d === 1;
  const bi = b.d === 1;
  if (ai !== bi) return ai ? -1 : 1;
  const d = Math.abs(a.toNumber()) - Math.abs(b.toNumber());
  if (d !== 0) return d;
  return b.toNumber() - a.toNumber();
}

/** Primer cero racional de Q en el orden de prueba (enteros pequeños primero), con los candidatos descartados antes. */
function firstRoot(Q: Poly): { root: Frac; failed: Frac[] } | null {
  const cands = rationalCandidates(Q).sort(candOrder);
  const failed: Frac[] = [];
  for (const c of cands) {
    if (Q.eval(c).isZero()) return { root: c, failed };
    failed.push(c);
  }
  return null;
}

const plusMinusList = (cands: Frac[]): string =>
  cands
    .filter((c) => c.sign() > 0)
    .map((c) => r`\pm ${fmt.num(c)}`)
    .join(', ');

function candidatesStep(P: Poly): SolutionStep {
  const a0 = Math.abs(P.coef(0).n);
  const an = Math.abs(P.lead.n);
  const cands = rationalCandidates(P);
  const ps = divisors(a0);
  const qs = divisors(an);
  return step(
    r`Aplica el teorema de los ceros racionales. Un cero racional $\frac{p}{q}$ cumple que $p$ divide al término independiente ($${fmt.num(P.coef(0))}$) y $q$ divide al coeficiente principal ($${fmt.num(P.lead)}$). Forma todos los cocientes $\pm\frac{p}{q}$ y quita los repetidos.`,
    r`\begin{aligned} p &\in \{${ps.join(', ')}\} \\ q &\in \{${qs.join(', ')}\} \\ \tfrac{p}{q} &= ${plusMinusList(cands)} \end{aligned}`,
    { prompt: r`¿Cuántos candidatos distintos hay (contando positivos y negativos)?`, answer: ans.num(cands.length) },
  );
}

interface Solved {
  steps: SolutionStep[];
  rational: Zero[];
  /** Ceros del cociente final de grado 2 que no son racionales. */
  irrational: { latex: string; expr: string; value: number }[];
}

/** Resuelve P paso a paso: busca ceros racionales hasta llegar a un cuadrático y lo resuelve. */
function solveSteps(P: Poly): Solved {
  const steps: SolutionStep[] = [candidatesStep(P)];
  const rational: Zero[] = [];
  const add = (root: Frac) => {
    const z = rational.find((q) => q.root.equals(root));
    if (z) z.mult++;
    else rational.push({ root, mult: 1 });
  };
  let Q = P;
  let first = true;
  while (Q.degree > 2) {
    const found = firstRoot(Q);
    if (!found) throw new Error('ceros-racionales: sin cero racional en un polinomio de grado > 2');
    const { root, failed } = found;
    const shown = failed.length > 3 ? failed.slice(-3) : failed;
    const fn = first ? 'P' : 'q';
    const lines = [...shown.map((c) => `${fn}(${fmt.num(c)}) &= ${fmt.num(Q.eval(c))} \\neq 0`), `${fn}(${fmt.num(root)}) &= 0`];
    const s = synthetic(Q, root);
    steps.push(
      step(
        first
          ? r`Prueba los candidatos (empieza por los enteros pequeños)${failed.length > 3 ? ' y descarta los que no dan cero' : ''}. Se busca un valor donde $P$ valga $0$.`
          : r`Repite con el cociente $q(x)$, que tiene un grado menos: busca un cero entre sus propios candidatos.`,
        r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`,
        shown.length > 0 && Q === P
          ? { prompt: r`¿Cuánto vale $${fn}(${fmt.num(shown[0])})$?`, answer: ans.frac(Q.eval(shown[0])) }
          : undefined,
      ),
      step(
        r`Como $${fn}(${fmt.num(root)}) = 0$, $x = ${fmt.num(root)}$ es un cero${first ? '' : ' de $P$ (y del cociente)'}. Divide con división sintética para bajar el grado: el cociente es lo que queda por factorizar${root.d > 1 ? ' (al dividir entre $x - c$ con $c$ fraccionario, el cociente sale con coeficientes enteros porque $P$ los tiene enteros)' : ''}.`,
        syntheticArray(Q, root),
        { prompt: r`¿Cuál es el cociente?`, answer: ans.expr(s.q.toExpr(), { form: 'expanded' }) },
      ),
    );
    add(root);
    Q = s.q;
    first = false;
  }
  // Q es lineal o cuadrático.
  const irrational: Solved['irrational'] = [];
  if (Q.degree === 2) {
    const a = Q.coef(2).toNumber();
    const b = Q.coef(1).toNumber();
    const c = Q.coef(0).toNumber();
    const mult = Q.rootMultiplicities();
    const rationalSum = mult.reduce((s, m) => s + m.mult, 0);
    if (rationalSum === 2) {
      const prodQ = mult.reduce((s, m) => s * m.root.d ** m.mult, 1);
      const lead = Q.lead.toNumber() / prodQ;
      steps.push(
        step(
          r`El cociente es cuadrático: factorízalo (o usa la fórmula general) y iguala cada factor a cero.`,
          r`${Q.toLatex()} = ${factoredTex(lead, mult)} \;\Rightarrow\; ${mult.map((m) => `x = ${fmt.num(m.root)}`).join(', \\; ')}`,
          { prompt: r`¿Cuáles son los ceros del cociente? (sepáralos con comas)`, answer: ans.set(mult.map((m) => m.root), { label: 'x' }) },
        ),
      );
      mult.forEach((m) => add(m.root));
      for (const m of mult) if (m.mult === 2) add(m.root);
    } else {
      const qr = quadraticRoots(a, b, c);
      const D = b * b - 4 * a * c;
      steps.push(
        step(
          r`El cociente cuadrático no se factoriza con enteros. Usa la fórmula general.`,
          r`x = \frac{-(${b}) \pm \sqrt{(${b})^{2} - 4(${a})(${c})}}{2(${a})} = \frac{${-b} \pm \sqrt{${D}}}{${2 * a}}`,
          { prompt: r`¿Cuánto vale el discriminante $b^{2} - 4ac$ de $${Q.toLatex()}$?`, answer: ans.num(D) },
        ),
        step(r`Simplifica los radicales: los dos ceros restantes son irracionales.`, qr.roots.map((q) => `x = ${q.latex}`).join(r`, \quad `)),
      );
      for (const q of qr.roots) irrational.push({ latex: q.latex, expr: q.expr, value: q.value ?? 0 });
    }
  } else if (Q.degree === 1) {
    const root = Q.rationalRoots()[0];
    add(root);
  }
  rational.sort((x, y) => x.root.cmp(y.root));
  return { steps, rational, irrational };
}

function zeroAnswer(solved: Solved): { values: string[]; latexList: string } {
  const values = [...solved.rational.map((z) => z.root.toExpr()), ...solved.irrational.map((q) => q.expr)];
  const nums = [...solved.rational.map((z) => ({ v: z.root.toNumber(), l: fmt.num(z.root) })), ...solved.irrational.map((q) => ({ v: q.value, l: q.latex }))].sort((a, b) => a.v - b.v);
  return { values, latexList: nums.map((n) => n.l).join(', ') };
}

/* -------------------------------------------------------------------------- */
/*  Construcción de polinomios                                                 */
/* -------------------------------------------------------------------------- */

function maxCoef(P: Poly): number {
  return Math.max(...P.coefNums().map((c) => Math.abs(c)));
}

/** Ceros racionales (enteros y algún p/q) con sus multiplicidades. */
function rationalZeros(rng: Rng, level: Level, opts: { distinct: boolean }): Zero[] {
  for (let i = 0; i < 300; i++) {
    const nFrac = level === 1 ? 0 : 1;
    const nInt = level === 1 ? 3 : level === 2 ? 2 : 3;
    const ints = rng.distinctInts(nInt, -4, 4, [0]);
    const zeros: Zero[] = ints.map((v) => ({ root: Frac.of(v), mult: 1 }));
    if (level === 3 && !opts.distinct && rng.bool(0.35)) {
      zeros[0].mult = 2;
      zeros.pop();
    }
    for (let k = 0; k < nFrac; k++) {
      const q = rng.pick([2, 3]);
      const p = rng.intNZ(-5, 5);
      if (gcd(Math.abs(p), q) !== 1) continue;
      const root = Frac.of(p, q);
      if (zeros.some((z) => z.root.equals(root))) continue;
      zeros.push({ root, mult: 1 });
    }
    if (zeros.length < (level === 1 ? 3 : 3)) continue;
    const P = polyFromZeros(1, zeros);
    if (maxCoef(P) > 60) continue;
    return zeros;
  }
  return [{ root: Frac.of(1), mult: 1 }, { root: Frac.of(-2), mult: 1 }, { root: Frac.of(3), mult: 1 }];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: candidatos                                                     */
/* -------------------------------------------------------------------------- */

function candidatos(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const an = level === 1 ? 1 : level === 2 ? rng.pick([2, 3]) : rng.pick([2, 3, 4, 6]);
    const a0 = rng.intNZ(-12, 12);
    if (level >= 2 && Math.abs(a0) === 1) continue;
    const deg = level === 3 ? rng.pick([3, 4, 5]) : 3;
    const lead = an * (level === 3 && rng.bool(0.3) ? -1 : 1);
    const coefs = [lead];
    for (let e = deg - 1; e >= 1; e--) coefs.push(rng.int(-9, 9));
    coefs.push(a0);
    const P = Poly.of(...coefs);
    const cands = rationalCandidates(P);
    const positives = cands.filter((c) => c.sign() > 0).length;
    if (positives < (level === 1 ? 2 : 4) || positives > (level === 1 ? 4 : 6)) continue;
    const ps = divisors(Math.abs(a0));
    const qs = divisors(an);
    const dupNote = qs.length > 1 && cands.length < ps.length * qs.length * 2;
    return {
      variant: 'candidatos',
      statement: r`Usa el teorema de los ceros racionales para escribir **todos** los posibles ceros racionales de $P(x) = ${P.toLatex()}$. Sepáralos con comas (puedes usar $\pm$).`,
      answer: ans.set(cands),
      seconds: level === 1 ? 70 : 110,
      hints: [
        r`Los candidatos son $\pm\frac{p}{q}$, con $p$ un divisor de $${Math.abs(a0)}$ (término independiente) y $q$ un divisor de $${an}$ (coeficiente principal).`,
        dupNote ? r`Algunas fracciones salen repetidas o se simplifican a enteros: escribe cada candidato una sola vez.` : r`No olvides los candidatos negativos: cada $\frac{p}{q}$ positivo da también $-\frac{p}{q}$.`,
      ],
      solution: [
        step(
          r`Identifica el término independiente y el coeficiente principal. Escribe los divisores positivos de cada uno: los de $${Math.abs(a0)}$ son los posibles $p$ y los de $${an}$ son los posibles $q$.`,
          r`p \in \{${ps.join(', ')}\}, \qquad q \in \{${qs.join(', ')}\}`,
          { prompt: r`¿Cuántos divisores positivos tiene $${Math.abs(a0)}$?`, answer: ans.num(ps.length) },
        ),
        step(
          qs.length === 1
            ? r`Como $q = 1$, los candidatos son simplemente $\pm p$.`
            : r`Forma todos los cocientes $\frac{p}{q}$ (con ambos signos) y simplifica; si un cociente sale repetido, cuéntalo una sola vez.`,
          r`${plusMinusList(cands)}`,
        ),
        step(r`Hay $${cands.length}$ posibles ceros racionales (aún no sabemos cuáles lo son de verdad; eso se comprueba después).`, r`\{${cands.map((c) => fmt.num(c)).join(', ')}\}`),
      ],
    };
  }
  throw new Error('ceros-racionales: no se pudo generar (candidatos)');
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 4: ceros racionales y factorización                          */
/* -------------------------------------------------------------------------- */

function cerosRacionales(rng: Rng, level: Level): Problem {
  const zeros = rationalZeros(rng, level, { distinct: false });
  const P = polyFromZeros(1, zeros);
  const solved = solveSteps(P);
  const { values, latexList } = zeroAnswer(solved);
  return {
    variant: 'ceros-racionales',
    statement: r`Halla todos los ceros reales de $P(x) = ${P.toLatex()}$. Sepáralos con comas.`,
    answer: ans.set(values, { label: 'x' }),
    oracle: { kind: 'roots', lhs: P.toExpr(), rhs: '0' },
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Haz la lista de candidatos $\pm\frac{p}{q}$ y prueba con división sintética hasta que el residuo sea $0$.`,
      r`Cuando halles un cero, el cociente tiene un grado menos: resuélvelo por factorización o con la fórmula general.`,
    ],
    solution: [
      ...solved.steps,
      step(r`Los ceros reales de $P$ son:${solved.rational.some((z) => z.mult > 1) ? ' (el cero repetido se escribe una sola vez).' : ''}`, r`x = ${latexList}`),
    ],
  };
}

function factorizar(rng: Rng, level: Level): Problem {
  const zeros = rationalZeros(rng, level, { distinct: true });
  const P = polyFromZeros(1, zeros);
  const solved = solveSteps(P);
  const sorted = [...zeros].sort((a, b) => a.root.cmp(b.root));
  return {
    variant: 'factorizar',
    statement: r`Factoriza por completo $P(x) = ${P.toLatex()}$ en factores lineales con coeficientes enteros.`,
    answer: ans.expr(factoredExpr(1, sorted), { form: 'factored' }),
    oracle: { kind: 'equiv', expr: P.toExpr() },
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Busca primero los ceros con el teorema de los ceros racionales. Cada cero $\frac{p}{q}$ da el factor $(qx - p)$.`,
      r`Un cero fraccionario como $\frac{3}{2}$ da el factor $(2x - 3)$, no $(x - \frac{3}{2})$: así los coeficientes quedan enteros.`,
    ],
    solution: [
      ...solved.steps,
      step(
        r`Cada cero $\frac{p}{q}$ da el factor $(qx - p)$. Con los ceros hallados, escribe la factorización completa.`,
        r`P(x) = ${factoredTex(1, sorted)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ceros con radicales                                            */
/* -------------------------------------------------------------------------- */

function cerosConRadicales(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    let quad: Poly;
    if (level === 1) {
      const n = rng.pick([2, 3, 5, 6, 7]);
      quad = Poly.of(1, 0, -n);
    } else {
      const b = rng.int(-3, 3);
      const c0 = rng.int(-5, 1);
      const D = b * b - 4 * c0;
      const s = Math.round(Math.sqrt(D));
      if (D <= 0 || s * s === D) continue;
      quad = Poly.of(1, b, c0);
    }
    const nLin = level === 3 ? 2 : 1;
    const ints = rng.distinctInts(nLin, -4, 4, [0]);
    const zeros: Zero[] = ints.map((v) => ({ root: Frac.of(v), mult: 1 }));
    if (level === 3 && rng.bool(0.5)) {
      zeros[1] = { root: Frac.of(rng.pick([1, -1, 3, -3]), 2), mult: 1 };
    }
    const P = polyFromZeros(1, zeros).mul(quad);
    if (maxCoef(P) > 50 || P.degree !== nLin + 2) continue;
    // El cuadrático restante no debe tener ceros racionales.
    if (quad.rationalRoots().length > 0) continue;
    const solved = solveSteps(P);
    if (solved.irrational.length !== 2) continue;
    const { values, latexList } = zeroAnswer(solved);
    return {
      variant: 'ceros-con-radicales',
      statement: r`Halla todos los ceros reales de $P(x) = ${P.toLatex()}$. Escribe los ceros exactos, con radicales (sin decimales).`,
      answer: ans.set(values, { label: 'x' }),
      oracle: { kind: 'roots', lhs: P.toExpr(), rhs: '0' },
      seconds: 220,
      hints: [
        r`Busca los ceros racionales con el teorema y la división sintética. Con eso el polinomio baja a un cuadrático.`,
        r`Resuelve el cuadrático con la fórmula general. Si su discriminante no es un cuadrado perfecto, los ceros son irracionales: déjalos con radicales.`,
      ],
      solution: [...solved.steps, step(r`Los ceros reales de $P$ son los racionales y los dos con radical:`, r`x = ${latexList}`)],
    };
  }
  throw new Error('ceros-racionales: no se pudo generar (radicales)');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const LESSON_P = Poly.of(2, -1, -7, 6);

export default defineTopic({
  id: 'polinomiales/ceros-racionales',

  lesson: {
    intro: r`Encontrar los ceros de un polinomio de grado 3 o más parece adivinar, pero el **teorema de los ceros racionales** da una lista corta de candidatos: si $\frac{p}{q}$ es un cero, $p$ divide al término independiente y $q$ al coeficiente principal. Pruebas los candidatos con división sintética, y cada cero que aparece baja el grado del polinomio hasta que lo puedes resolver.`,

    visual: {
      text: r`Para $P(x) = 2x^{3} - x^{2} - 7x + 6$, el término independiente es $6$ y el coeficiente principal es $2$. Los números \azul{$p$} posibles son los divisores de $6$ ($1, 2, 3, 6$) y los \naranja{$q$} son los divisores de $2$ ($1, 2$). Los candidatos $\pm\frac{\azul{p}}{\naranja{q}}$ son los doce puntos de la recta numérica.

De esos doce, solo tres son ceros de verdad (los puntos \verde{verdes}): $-2$, $1$ y $\frac{3}{2}$. En la gráfica los ves como los lugares donde la curva cruza el eje $x$. Los demás candidatos (grises) se descartan al sustituirlos y no dar cero. El teorema no te dice cuáles son ceros: solo acota dónde buscar.`,
      figures: [
        {
          figure: numberline({
            range: [-7, 7],
            points: [
              ...[-6, -3, -2, -1, 1, 2, 3, 6].map((x) => ({
                x,
                color: (x === -2 || x === 1 ? 'verde' : 'gris') as 'verde' | 'gris',
                label: x === -2 || x === 1 ? `${x}` : undefined,
              })),
              ...[-1.5, -0.5, 0.5, 1.5].map((x) => ({
                x,
                color: (x === 1.5 ? 'verde' : 'gris') as 'verde' | 'gris',
                label: x === 1.5 ? r`\frac{3}{2}` : undefined,
              })),
            ],
            alt: `Recta numérica de menos siete a siete con doce puntos: los candidatos más y menos uno, dos, tres, seis, un medio y tres medios. Tres de ellos están en verde, menos dos, uno y tres medios, y los demás en gris.`,
          }),
          caption: r`Candidatos $\pm\frac{p}{q}$ de $2x^{3} - x^{2} - 7x + 6$. Verdes: los que sí son ceros ($-2$, $1$, $\frac{3}{2}$).`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-14, 14],
            fns: [{ expr: LESSON_P.toExpr(), color: 'azul' }],
            points: [
              { x: -2, y: 0, color: 'verde', label: r`-2` },
              { x: 1, y: 0, color: 'verde', label: r`1` },
              { x: 1.5, y: 0, color: 'verde', label: r`\frac{3}{2}` },
            ],
            alt: `Gráfica de dos x al cubo menos x al cuadrado menos siete x más seis. Cruza el eje x en menos dos, en uno y en tres medios, donde hay puntos verdes.`,
          }),
          caption: r`La gráfica cruza el eje $x$ justo en tres de los candidatos: $P(x) = (x+2)(x-1)(2x-3)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que buscas una llave entre cientos de llaves. El teorema de los ceros racionales te dice cuáles pocas llaves vale la pena probar. ' +
        'Funciona así. Mira el último número del polinomio, el término independiente, y el primero, el coeficiente principal. Un cero racional, escrito como fracción, tiene arriba un divisor del último número, y abajo un divisor del primero. ' +
        'Armas todas esas fracciones, con signo más y con signo menos, y quitas las repetidas. Esa es tu lista de candidatos. ' +
        'Luego pruebas candidatos con la división sintética. Cuando el residuo sale cero, encontraste un cero, y además el cociente es un polinomio de un grado menos. ' +
        'Repite con ese cociente hasta que quede un cuadrático, y lo resuelves con factorización o con la fórmula general. ' +
        'Recuerda: el teorema solo propone candidatos. Algunos serán ceros y otros no. Y si ninguno funciona, los ceros pueden ser irracionales.',
      mnemonic: 'Arriba divide al último, abajo divide al primero.',
      selfTalk: 'Explica en voz alta por qué el teorema no garantiza que los candidatos sean ceros, pero sí que ningún otro número racional puede serlo.',
    },

    reading: {
      text: r`**Teorema de los ceros racionales.** Sea $P(x) = a_n x^{n} + \cdots + a_1 x + a_0$ con coeficientes **enteros** y $a_n, a_0 \neq 0$. Si $\frac{p}{q}$ es un cero racional de $P$, con $\frac{p}{q}$ irreducible, entonces $p$ divide a $a_0$ y $q$ divide a $a_n$.

**Procedimiento para hallar todos los ceros reales.**

1. Escribe los divisores positivos de $a_0$ (los posibles $p$) y de $a_n$ (los posibles $q$).
2. Forma los candidatos $\pm\frac{p}{q}$ sin repetir.
3. Prueba candidatos con división sintética (o evaluando) hasta hallar un cero $c$: residuo $0$.
4. Reemplaza $P$ por el cociente, que tiene un grado menos, y repite desde el paso 1.
5. Cuando quede un cuadrático, resuélvelo por factorización o con la fórmula general.
6. Si quieres factorizar: cada cero $\frac{p}{q}$ da el factor $(qx - p)$.

**Notas.**

- Los coeficientes deben ser enteros: si hay fracciones, multiplica todo el polinomio por el mínimo común denominador.
- Si $a_0 = 0$, saca factor común $x$ primero: $0$ es un cero.
- El teorema solo da candidatos. Los ceros irracionales (como $\sqrt{2}$) no aparecen en la lista; se obtienen del cuadrático final.
- Un cero que se repite se cuenta una sola vez al listar los ceros.`,
      terms: [
        { term: 'Cero racional', def: r`Cero de $P$ que se puede escribir como fracción de enteros $\frac{p}{q}$.` },
        { term: 'Candidato', def: r`Fracción $\pm\frac{p}{q}$ con $p \mid a_0$ y $q \mid a_n$: un posible cero que hay que comprobar.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz un polinomio con ceros que tú elijas: toma $x = 2$, $x = -3$ y $x = \frac{1}{2}$. Escribe los factores con coeficientes enteros, $(x - 2)$, $(x + 3)$ y $(2x - 1)$, y multiplícalos para obtener $P(x)$. Ahora imagina que no sabes los ceros: escribe el término independiente y el coeficiente principal de tu $P$, haz la lista de candidatos y comprueba que tus tres ceros están en ella. Prueba con la división sintética alguno que no sea cero y mira qué residuo da. Por último, cambia un solo coeficiente de $P$ y vuelve a buscar los ceros: ¿cambia la lista de candidatos? ¿siguen apareciendo ceros?`,
    },

    formulas: [
      r`\text{si } \tfrac{p}{q} \text{ es cero de } P: \quad p \mid a_0, \quad q \mid a_n`,
      r`\text{candidatos: } \pm\frac{p}{q}, \quad p \mid a_0, \; q \mid a_n`,
      r`\text{cero } \tfrac{p}{q} \;\Rightarrow\; \text{factor } (qx - p)`,
    ],

    mistakes: [
      {
        wrong: r`Candidatos de $2x^{3} - x^{2} - 7x + 6$: $\pm1, \pm2, \pm3, \pm6$`,
        right: r`$\pm1, \pm2, \pm3, \pm6, \pm\frac{1}{2}, \pm\frac{3}{2}$`,
        why: r`Se olvidó dividir entre los divisores del coeficiente principal ($1$ y $2$). Con coeficiente principal distinto de $1$ aparecen fracciones.`,
      },
      {
        wrong: r`«Ningún candidato dio cero, así que $P$ no tiene ceros reales».`,
        right: r`«No tiene ceros racionales, pero podría tener ceros irracionales».`,
        why: r`El teorema solo lista los posibles ceros **racionales**. Un cero como $\sqrt{2}$ no está en la lista. Cuando baje el grado a un cuadrático, la fórmula general lo encuentra.`,
      },
      {
        wrong: r`Tomar $p$ como divisor del coeficiente principal y $q$ como divisor del término independiente.`,
        right: r`$p$ divide al término independiente $a_0$ y $q$ divide al coeficiente principal $a_n$.`,
        why: r`Quedan al revés. Recuerda: arriba (el numerador) va con el último número del polinomio; abajo (el denominador) con el primero.`,
      },
    ],

    realWorld: r`Cuando el volumen de una caja se modela con un polinomio de grado 3, las dimensiones posibles son ceros de un polinomio. Con este teorema se prueban medidas «razonables» (enteros o fracciones) en vez de adivinar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['candidatos', 'ceros-racionales', 'factorizar'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'candidatos':
        return candidatos(rng, level);
      case 'ceros-con-radicales':
        return cerosConRadicales(rng, level);
      case 'factorizar':
        return factorizar(rng, level);
      default:
        return cerosRacionales(rng, level);
    }
  },
});
