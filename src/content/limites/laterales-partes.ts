/**
 * Límites laterales de funciones por partes y con valor absoluto; decidir si el límite existe.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { branch, limTex, pieceExpr, substPoly, DNE_NOTE } from './_limites-a';

const VARIANTS = ['por-partes', 'valor-absoluto', 'tres-trozos', 'interpretar-limites'] as const;
type Variant = (typeof VARIANTS)[number];

const lim = (a: number, side: '' | '-' | '+' = ''): string => limTex('x', a, 'f(x)', side);
const cf = (m: number): string => (m === 1 ? '' : m === -1 ? '-' : `${m}`);

/** Respuesta de un límite que puede no existir. */
const limOrDne = (exists: boolean, L: number): SimpleAnswer => (exists ? ans.num(L) : ans.special('dne'));

/** `f(x) = \begin{cases} … \end{cases}` a partir de filas [expresión, condición]. */
function cases(rows: [string, string][]): string {
  const body = rows.map(([e, c]) => r`${e} & \text{si } ${c}`).join(String.raw` \\ `);
  return r`f(x) = \begin{cases} ${body} \end{cases}`;
}

/** Cadena `a = b = c` sin repetir eslabones iguales. */
const chain = (...parts: string[]): string => parts.filter((p, i) => i === 0 || p !== parts[i - 1]).join(' = ');

/** Valor del polinomio en un entero (siempre entero en este tema). */
const at = (P: Poly, x: number): number => Math.round(P.evalNum(x));

/** Coeficientes razonables para mostrar. */
const smallCoefs = (P: Poly, max = 40): boolean => {
  for (let k = 0; k <= P.degree; k++) if (Math.abs(P.coef(k).toNumber()) > max) return false;
  return true;
};

/** Sustitución término a término; las potencias llevan siempre la base entre paréntesis. */
function subst(P: Poly, a: number): string {
  const terms: [number, string][] = [];
  for (let k = P.degree; k >= 0; k--) {
    const c = P.coef(k).toNumber();
    if (c === 0) continue;
    terms.push([c, k === 0 ? '' : k === 1 ? fmt.paren(a) : r`(${a})^{${k}}`]);
  }
  return fmt.terms(terms);
}

/** `lím_{x→a^lado} f(x) = P(a) = L` con la sustitución a la vista. */
const sideEval = (P: Poly, a: number, side: '-' | '+'): string => {
  const L = at(P, a);
  return r`${lim(a, side)} = ${chain(subst(P, a), `${L}`)}`;
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: función por partes (dos fórmulas)                              */
/* -------------------------------------------------------------------------- */

function porPartes(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const a = rng.intNZ(level === 3 ? -5 : -4, level === 3 ? 5 : 4);
    const exists = rng.bool(0.5);
    const L1 = rng.int(-6, 6);
    const L2 = exists ? L1 : L1 + rng.pick([-5, -3, -2, 2, 3, 4]);
    const s = level === 1 ? [1, -1, 2, -2, 3] : [1, -1, 2, -2, 3, 0];
    const quad1 = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.7);
    const quad2 = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.7);
    const c = [1, -1, 2, -2];
    const P1 = branch(L1, a, rng.pick(s), quad1 ? rng.pick(c) : 0);
    const P2 = branch(L2, a, rng.pick(s), quad2 ? rng.pick(c) : 0);
    if (P1.degree === 0 && P2.degree === 0) continue;
    if (P1.toLatex() === P2.toLatex()) continue; // dos tramos idénticos no son una función por partes
    if (!smallCoefs(P1) || !smallCoefs(P2)) continue;
    const closedLeft = rng.bool(0.5);
    const fa = closedLeft ? L1 : L2;
    const condL = closedLeft ? `x \\le ${a}` : `x < ${a}`;
    const condR = closedLeft ? `x > ${a}` : `x \\ge ${a}`;
    return {
      variant: 'por-partes',
      statement: r`Sea $${cases([[P1.toLatex(), condL], [P2.toLatex(), condR]])}$. Halla los límites laterales y el límite en $x = ${a}$. ${DNE_NOTE}`,
      answer: ans.multi([
        [r`$${lim(a, '-')} =$`, ans.num(L1)],
        [r`$${lim(a, '+')} =$`, ans.num(L2)],
        [r`$${lim(a)} =$`, limOrDne(exists, L1)],
      ]),
      oracle: [
        { kind: 'limit', f: P1.toExpr(), at: a, side: 'left', part: 0 },
        { kind: 'limit', f: P2.toExpr(), at: a, side: 'right', part: 1 },
        { kind: 'limit', f: pieceExpr(P1.toExpr(), P2.toExpr(), a), at: a, part: 2 },
      ],
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`Por la izquierda ($x < ${a}$) la función usa la primera fórmula; por la derecha ($x > ${a}$), la segunda. Sustituye $x = ${a}$ en cada una.`,
        r`El límite en $x = ${a}$ existe solo si los dos límites laterales son iguales. Lo que valga $f(${a})$ no influye.`,
      ],
      solution: [
        step(
          r`Para el límite por la **izquierda** solo cuentan los valores $x < ${a}$, donde $f(x) = ${P1.toLatex()}$. Es un polinomio, así que basta sustituir $x = ${a}$.`,
          sideEval(P1, a, '-'),
          { prompt: r`¿Cuánto vale $${P1.toLatex()}$ en $x = ${a}$?`, answer: ans.num(L1) },
        ),
        step(
          r`Para el límite por la **derecha** cuentan los valores $x > ${a}$, donde $f(x) = ${P2.toLatex()}$. Se sustituye igual.`,
          sideEval(P2, a, '+'),
        ),
        step(
          exists
            ? r`Los dos límites laterales valen $${L1}$: coinciden, así que el límite existe y vale $${L1}$. (El valor $f(${a}) = ${fa}$ no interviene: el límite solo mira los puntos cercanos, no el propio $x = ${a}$.)`
            : r`Los límites laterales son distintos ($${L1} \neq ${L2}$): la gráfica tiene un salto en $x = ${a}$ y el límite **no existe**. (El valor $f(${a}) = ${fa}$ no cambia esa conclusión.)`,
          exists ? r`${lim(a)} = ${L1}` : r`${lim(a)}\ \text{no existe}`,
        ),
      ],
    };
  }
  throw new Error('laterales-partes: por-partes');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor absoluto                                                 */
/* -------------------------------------------------------------------------- */

interface AbsCase {
  tex: string;
  expr: string;
  inner: Poly;
  /** Cadenas de igualdades (ya simplificadas) para cada lado. */
  left: string;
  right: string;
  L1: number;
  L2: number;
}

function absCase(rng: Rng, level: Level, a: number): AbsCase {
  const xa = Poly.of(1, -a);
  const xaTex = xa.toLatex();
  const bar = (u: string): string => r`\left|${u}\right|`;
  const pool =
    level === 1
      ? (['signo', 'mas-const'] as const)
      : level === 2
        ? (['signo', 'signo-mult', 'suma', 'existe', 'mas-const'] as const)
        : (['signo-mult', 'cuad', 'existe', 'suma', 'signo'] as const);
  const t = rng.pick([...pool]);
  if (t === 'signo') {
    const m = level === 1 ? 1 : rng.pick([1, -1, 2, -2, 3]);
    const u = Poly.of(m, -m * a);
    const uT = u.toLatex();
    const negL = m > 0;
    const L1 = negL ? -1 : 1;
    return {
      tex: r`\frac{${bar(uT)}}{${uT}}`,
      expr: `abs(${u.toExpr()})/(${u.toExpr()})`,
      inner: u,
      left: negL ? r`\frac{-\left(${uT}\right)}{${uT}} = -1` : r`\frac{${uT}}{${uT}} = 1`,
      right: negL ? r`\frac{${uT}}{${uT}} = 1` : r`\frac{-\left(${uT}\right)}{${uT}} = -1`,
      L1,
      L2: -L1,
    };
  }
  if (t === 'mas-const') {
    const c = rng.intNZ(-4, 4);
    return {
      tex: r`\frac{${bar(xaTex)}}{${xaTex}} ${fmt.signed(c)}`,
      expr: `abs(${xa.toExpr()})/(${xa.toExpr()}) + (${c})`,
      inner: xa,
      left: chain(r`\frac{-\left(${xaTex}\right)}{${xaTex}} ${fmt.signed(c)}`, r`-1 ${fmt.signed(c)}`, `${c - 1}`),
      right: chain(r`\frac{${xaTex}}{${xaTex}} ${fmt.signed(c)}`, r`1 ${fmt.signed(c)}`, `${c + 1}`),
      L1: c - 1,
      L2: c + 1,
    };
  }
  if (t === 'signo-mult') {
    for (let i = 0; i < 100; i++) {
      const mq = rng.pick([1, 2, 3, -1, -2]);
      const bq = rng.int(-6, 6);
      const q = Poly.of(mq, bq);
      const qa = at(q, a);
      if (qa === 0 || Math.abs(qa) > 12) continue;
      const qT = q.toLatex();
      const qs = substPoly(q, a);
      return {
        tex: r`\frac{${bar(xaTex)}}{${xaTex}}\,\left(${qT}\right)`,
        expr: `abs(${xa.toExpr()})/(${xa.toExpr()})*(${q.toExpr()})`,
        inner: xa,
        left: chain(r`\frac{-\left(${xaTex}\right)}{${xaTex}}\,\left(${qT}\right)`, r`-\left(${qT}\right)`, r`-\left(${qs}\right)`, `${-qa}`),
        right: chain(r`\frac{${xaTex}}{${xaTex}}\,\left(${qT}\right)`, r`${qT}`, qs, `${qa}`),
        L1: -qa,
        L2: qa,
      };
    }
  }
  if (t === 'suma') {
    return {
      tex: r`\frac{${bar(xaTex)} + \left(${xaTex}\right)}{${xaTex}}`,
      expr: `(abs(${xa.toExpr()}) + (${xa.toExpr()}))/(${xa.toExpr()})`,
      inner: xa,
      left: r`\frac{-\left(${xaTex}\right) + \left(${xaTex}\right)}{${xaTex}} = \frac{0}{${xaTex}} = 0`,
      right: r`\frac{\left(${xaTex}\right) + \left(${xaTex}\right)}{${xaTex}} = \frac{2\left(${xaTex}\right)}{${xaTex}} = 2`,
      L1: 0,
      L2: 2,
    };
  }
  if (t === 'cuad' && a !== 0) {
    const num = Poly.of(1, 0, -a * a);
    const p = Poly.of(1, a);
    const pT = p.toLatex();
    const ps = substPoly(p, a);
    return {
      tex: r`\frac{${num.toLatex()}}{${bar(xaTex)}}`,
      expr: `(${num.toExpr()})/abs(${xa.toExpr()})`,
      inner: xa,
      left: chain(r`\frac{\left(${xaTex}\right)\left(${pT}\right)}{-\left(${xaTex}\right)}`, r`-\left(${pT}\right)`, r`-\left(${ps}\right)`, `${-2 * a}`),
      right: chain(r`\frac{\left(${xaTex}\right)\left(${pT}\right)}{${xaTex}}`, pT, ps, `${2 * a}`),
      L1: -2 * a,
      L2: 2 * a,
    };
  }
  // 'existe' (y respaldo de las demás): (x − a)² / |x − a|
  const s = substPoly(xa, a);
  return {
    tex: r`\frac{\left(${xaTex}\right)^{2}}{${bar(xaTex)}}`,
    expr: `(${xa.toExpr()})^2/abs(${xa.toExpr()})`,
    inner: xa,
    left: chain(r`\frac{\left(${xaTex}\right)^{2}}{-\left(${xaTex}\right)}`, r`-\left(${xaTex}\right)`, r`-\left(${s}\right)`, '0'),
    right: chain(r`\frac{\left(${xaTex}\right)^{2}}{${xaTex}}`, xaTex, s, '0'),
    L1: 0,
    L2: 0,
  };
}

function valorAbsoluto(rng: Rng, level: Level): Problem {
  const a = level === 1 ? rng.intNZ(-4, 4) : rng.intNZ(-5, 5);
  const ac = absCase(rng, level, a);
  const exists = ac.L1 === ac.L2;
  const innerTex = ac.inner.toLatex();
  const signWord = (x: number): string => (ac.inner.evalNum(x) < 0 ? 'negativo' : 'positivo');
  const sideStep = (side: '-' | '+'): SolutionStep => {
    const x = side === '-' ? a - 1 : a + 1;
    const neg = ac.inner.evalNum(x) < 0;
    const cond = side === '-' ? `x < ${a}` : `x > ${a}`;
    return step(
      r`Para el límite por ${side === '-' ? 'la **izquierda**' : 'la **derecha**'} toma $${cond}$. Entonces $${innerTex}$ es **${signWord(x)}** (por ejemplo, en $x = ${x}$ vale $${at(ac.inner, x)}$), así que $\left|${innerTex}\right| = ${neg ? r`-\left(${innerTex}\right)` : innerTex}$. Sustituye, simplifica y calcula.`,
      r`${lim(a, side)} = ${side === '-' ? ac.left : ac.right}`,
      side === '-' ? { prompt: r`¿Cuánto vale el límite por la izquierda?`, answer: ans.num(ac.L1) } : undefined,
    );
  };
  return {
    variant: 'valor-absoluto',
    statement: r`Sea $f(x) = ${ac.tex}$. Halla los límites laterales y el límite en $x = ${a}$. ${DNE_NOTE}`,
    answer: ans.multi([
      [r`$${lim(a, '-')} =$`, ans.num(ac.L1)],
      [r`$${lim(a, '+')} =$`, ans.num(ac.L2)],
      [r`$${lim(a)} =$`, limOrDne(exists, ac.L1)],
    ]),
    oracle: [
      { kind: 'limit', f: ac.expr, at: a, side: 'left', part: 0 },
      { kind: 'limit', f: ac.expr, at: a, side: 'right', part: 1 },
      { kind: 'limit', f: ac.expr, at: a, part: 2 },
    ],
    seconds: level === 1 ? 80 : 120,
    hints: [
      r`El valor absoluto cambia según el signo de lo que lleva dentro: si es negativo, $|u| = -u$; si es positivo, $|u| = u$. Revisa el signo de $${innerTex}$ a cada lado de $x = ${a}$.`,
      r`Una vez quitada la barra, simplifica la expresión (cancela el factor común) y después sustituye $x = ${a}$.`,
    ],
    solution: [
      sideStep('-'),
      sideStep('+'),
      step(
        exists
          ? r`Los dos límites laterales valen $${ac.L1}$: coinciden, así que el límite existe y vale $${ac.L1}$.`
          : r`Los límites laterales son distintos ($${ac.L1} \neq ${ac.L2}$), así que el límite **no existe**. La función no está definida en $x = ${a}$, pero eso no es lo que decide: lo decide que los lados no coincidan.`,
        exists ? r`${lim(a)} = ${ac.L1}` : r`${lim(a)}\ \text{no existe}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tres trozos                                                    */
/* -------------------------------------------------------------------------- */

function tresTrozos(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 500; i++) {
    const a = rng.intNZ(-5, 2);
    const b = a + rng.int(2, 4);
    if (b === 0) continue;
    const exA = rng.bool(0.5);
    const exB = rng.bool(0.5);
    if (!exA && !exB && rng.bool(0.5)) continue;
    const La = rng.int(-5, 5);
    const quad = (): number => (level === 3 && rng.bool(0.5) ? rng.pick([1, -1, 2]) : 0);
    const s = [1, -1, 2, -2, 3];
    const P1 = branch(La, a, rng.pick(s), quad());
    const La2 = exA ? La : La + rng.pick([-4, -3, 3, 4]);
    const P2 = branch(La2, a, rng.pick(s), quad());
    const Lb = at(P2, b);
    if (Math.abs(Lb) > 25) continue;
    const Lb3 = exB ? Lb : Lb + rng.pick([-4, -3, 3, 4]);
    const P3 = branch(Lb3, b, rng.pick(s), quad());
    if (![P1, P2, P3].every((P) => smallCoefs(P))) continue;
    if (P1.toLatex() === P2.toLatex() || P2.toLatex() === P3.toLatex()) continue; // tramos contiguos idénticos
    const closedA = rng.pick(['left', 'right']);
    const closedB = rng.pick(['left', 'right']);
    const c1 = closedA === 'left' ? `x \\le ${a}` : `x < ${a}`;
    const c2 = `${a} ${closedA === 'right' ? '\\le' : '<'} x ${closedB === 'left' ? '\\le' : '<'} ${b}`;
    const c3 = closedB === 'right' ? `x \\ge ${b}` : `x > ${b}`;
    const junction = (Pl: Poly, Pr: Poly, x0: number, ex: boolean, Ll: number, Lr: number): SolutionStep =>
      step(
        r`En $x = ${x0}$ cambia la fórmula. Por la izquierda, $f(x) = ${Pl.toLatex()}$; por la derecha, $f(x) = ${Pr.toLatex()}$. Ambas son polinomios: se sustituye $x = ${x0}$ en cada una.`,
        r`\begin{aligned} ${lim(x0, '-')} &= ${chain(subst(Pl, x0), `${Ll}`)} \\ ${lim(x0, '+')} &= ${chain(subst(Pr, x0), `${Lr}`)} \end{aligned}`,
        { prompt: r`En $x = ${x0}$, ¿el límite existe? Escribe su valor o **dne**.`, answer: limOrDne(ex, Ll) },
      );
    return {
      variant: 'tres-trozos',
      statement: r`Sea $${cases([[P1.toLatex(), c1], [P2.toLatex(), c2], [P3.toLatex(), c3]])}$. Halla $${lim(a)}$ y $${lim(b)}$. ${DNE_NOTE}`,
      answer: ans.multi([
        [r`$${lim(a)} =$`, limOrDne(exA, La)],
        [r`$${lim(b)} =$`, limOrDne(exB, Lb)],
      ]),
      oracle: [
        { kind: 'limit', f: pieceExpr(P1.toExpr(), P2.toExpr(), a), at: a, part: 0 },
        { kind: 'limit', f: pieceExpr(P2.toExpr(), P3.toExpr(), b), at: b, part: 1 },
      ],
      seconds: level === 2 ? 130 : 170,
      hints: [
        r`Cada punto donde cambia la fórmula ($x = ${a}$ y $x = ${b}$) se estudia por separado: límite por la izquierda, límite por la derecha y comparación.`,
        r`Cerca de $x = ${a}$ solo importan las dos primeras fórmulas; cerca de $x = ${b}$, las dos últimas.`,
      ],
      solution: [
        junction(P1, P2, a, exA, La, La2),
        step(
          exA
            ? r`En $x = ${a}$ los laterales coinciden ($${La}$): el límite existe y vale $${La}$.`
            : r`En $x = ${a}$ los laterales son distintos ($${La} \neq ${La2}$): el límite no existe.`,
          exA ? r`${lim(a)} = ${La}` : r`${lim(a)}\ \text{no existe}`,
        ),
        junction(P2, P3, b, exB, Lb, Lb3),
        step(
          exB
            ? r`En $x = ${b}$ los laterales coinciden ($${Lb}$): el límite existe y vale $${Lb}$.`
            : r`En $x = ${b}$ los laterales son distintos ($${Lb} \neq ${Lb3}$): el límite no existe.`,
          exB ? r`${lim(b)} = ${Lb}` : r`${lim(b)}\ \text{no existe}`,
        ),
      ],
    };
  }
  throw new Error('laterales-partes: tres-trozos');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar los límites laterales                              */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.int(-4, 5);
    const exists = rng.bool(0.5);
    const L1 = rng.int(-5, 5);
    const L2 = exists ? L1 : L1 + rng.pick([-4, -3, -2, 2, 3, 4]);
    const avg = Frac.of(L1 + L2, 2);
    const mc = level >= 2 ? rng.bool(0.55) : rng.bool(0.3);
    let Fa = rng.int(-6, 6);
    if (mc) {
      if (exists ? Fa === L1 : Fa === L1 || Fa === L2 || avg.d === 1 && avg.toNumber() === Fa) continue;
    } else if (!exists && rng.bool(0.4)) {
      Fa = rng.pick([L1, L2]);
    }
    const given = r`$${lim(a, '-')} = ${L1}$, $${lim(a, '+')} = ${L2}$ y $f(${a}) = ${Fa}$`;
    const compare = step(
      r`El límite en $x = ${a}$ existe solo si el límite por la izquierda y el de la derecha son **iguales**. Aquí son $${L1}$ y $${L2}$.`,
      exists ? r`${L1} = ${L2}` : r`${L1} \neq ${L2}`,
      { prompt: r`¿Los dos límites laterales son iguales?`, answer: ans.trueFalse(exists) },
    );
    const conclusion = step(
      exists
        ? r`Como coinciden, el límite existe y vale $${L1}$. El dato $f(${a}) = ${Fa}$ no interviene: ${Fa === L1 ? 'aquí resulta coincidir con el límite, pero no tiene por qué ser así.' : 'puede ser distinto del límite (hay un hueco o un punto desplazado).'}`
        : r`Como son distintos, el límite **no existe**. El dato $f(${a}) = ${Fa}$ no lo arregla: el límite no depende del valor en el propio punto.`,
      exists ? r`${lim(a)} = ${L1}` : r`${lim(a)}\ \text{no existe}`,
    );
    if (!mc) {
      return {
        variant: 'interpretar-limites',
        statement: r`De una función $f$ se sabe que ${given}. ¿Cuánto vale $${lim(a)}$? ${DNE_NOTE}`,
        answer: limOrDne(exists, L1),
        seconds: 45,
        hints: [
          r`Compara el límite por la izquierda con el de la derecha. El valor $f(${a})$ es un dato que no decide el límite.`,
          r`Si los laterales coinciden, el límite es ese valor común; si no, no existe.`,
        ],
        solution: [compare, conclusion],
      };
    }
    const correct = exists
      ? r`Existe y vale $${L1}$, porque los dos límites laterales coinciden`
      : r`No existe, porque los dos límites laterales son distintos`;
    const wrong: string[] = exists
      ? [
          r`No existe, porque $f(${a}) = ${Fa}$ es distinto de $${L1}$`,
          r`Vale $${Fa}$, el valor de la función en $x = ${a}$`,
          r`No se puede saber sin conocer la fórmula de $f$`,
        ]
      : [
          r`Vale $${L1}$, el límite por la izquierda`,
          r`Vale $${Fa}$, el valor de la función en $x = ${a}$`,
          r`Vale $${fmt.num(avg)}$, el promedio de los dos límites laterales`,
        ];
    return {
      variant: 'interpretar-limites',
      statement: r`De una función $f$ se sabe que ${given}. ¿Qué se puede concluir sobre $${lim(a)}$?`,
      answer: ans.choice([correct, ...wrong], 0),
      seconds: 50,
      hints: [
        r`Compara el límite por la izquierda con el de la derecha. El valor $f(${a})$ es un dato que no decide el límite.`,
        r`Si los laterales coinciden, el límite es ese valor común; si no, no existe.`,
      ],
      solution: [compare, conclusion],
    };
  }
  throw new Error('laterales-partes: interpretar-limites');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/laterales-partes',

  lesson: {
    intro: r`Para saber si $\lim_{x \to a} f(x)$ existe, hay que mirar **cada lado por separado**: el límite por la izquierda, $\lim_{x \to a^{-}} f(x)$, y el límite por la derecha, $\lim_{x \to a^{+}} f(x)$. El límite existe solo cuando los dos coinciden. Esto es justo lo que se necesita en las funciones por partes (donde la fórmula cambia en $a$) y en las que llevan valor absoluto (que cambia de comportamiento según el signo).`,

    visual: {
      text: r`En la primera gráfica, el tramo \naranja{izquierdo} llega a la altura $3$ y el tramo \verde{derecho} llega a la altura $1$: hay un **salto**, así que el límite en $x = 2$ no existe. En la segunda, los dos tramos se encuentran en la misma altura, \azul{$3$}: el límite existe aunque el punto de $x = 2$ esté vacío. La tercera muestra $\frac{|x|}{x}$: vale \naranja{$-1$} a la izquierda de $0$ y \verde{$1$} a la derecha, así que no existe el límite en $0$.`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-2, 6],
            grid: true,
            fns: [
              { expr: 'x + 1', color: 'naranja', domain: [-1, 2] },
              { expr: '1 + (x - 2)/2', color: 'verde', domain: [2, 6] },
            ],
            points: [
              { x: 2, y: 3, color: 'naranja', open: true },
              { x: 2, y: 1, color: 'verde' },
            ],
            alt: `Tramo naranja que sube hasta un hueco en x igual a dos, altura tres, y tramo verde que empieza en un punto relleno en x igual a dos, altura uno. Hay un salto.`,
          }),
          caption: r`Salto en $x = 2$: \naranja{$\lim_{x \to 2^{-}} f(x) = 3$} y \verde{$\lim_{x \to 2^{+}} f(x) = 1$}. Son distintos: el límite no existe.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-2, 6],
            grid: true,
            fns: [
              { expr: 'x + 1', color: 'naranja', domain: [-1, 2] },
              { expr: '3 + (x - 2)/2', color: 'verde', domain: [2, 6] },
            ],
            points: [{ x: 2, y: 3, color: 'azul', open: true }],
            alt: `Tramo naranja que sube hacia un hueco en x igual a dos, altura tres, y tramo verde que sale del mismo hueco. Los dos tramos se unen.`,
          }),
          caption: r`Los dos laterales valen \azul{$3$}: $\lim_{x \to 2} f(x) = 3$, aunque en $x = 2$ haya un hueco.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-3, 3],
            grid: true,
            fns: [
              { expr: '-1', color: 'naranja', domain: [-4, 0] },
              { expr: '1', color: 'verde', domain: [0, 4] },
            ],
            points: [
              { x: 0, y: -1, color: 'naranja', open: true },
              { x: 0, y: 1, color: 'verde', open: true },
            ],
            alt: `Gráfica de valor absoluto de x entre x: recta horizontal naranja en menos uno a la izquierda del cero y recta horizontal verde en uno a la derecha, con huecos en x igual a cero.`,
          }),
          caption: r`$\frac{|x|}{x}$ vale \naranja{$-1$} si $x < 0$ y \verde{$1$} si $x > 0$: los laterales en $0$ son distintos.`,
        },
      ],
    },

    auditory: {
      script:
        'Un límite lateral mira solo un lado. Imagina que caminas sobre una gráfica hacia cierto punto, primero desde la izquierda y luego desde la derecha, y anotas a qué altura llegas cada vez. Esas son las dos alturas laterales. ' +
        'El límite completo existe únicamente si los dos lados llegan a la misma altura. Si llegan a alturas distintas hay un salto, y decimos que el límite no existe. ' +
        'Con una función definida por partes haces lo mismo con las fórmulas: para el lado izquierdo usas la fórmula de la izquierda y sustituyes; para el lado derecho, la otra fórmula. Después comparas. ' +
        'Con un valor absoluto, primero te preguntas si lo que está dentro de las barras es negativo o positivo cerca del punto. Si es negativo, el valor absoluto lo cambia de signo; si es positivo, lo deja igual. Así desaparece la barra, simplificas y sustituyes. ' +
        'Y recuerda: lo que valga la función justo en el punto no cambia el límite.',
      mnemonic: 'Un lado, otro lado, y comparo: si coinciden, existe; si no, hay salto.',
      selfTalk: 'Explícate con tus palabras por qué el valor de la función en el punto no decide si el límite existe, y qué tienes que comparar para decidirlo.',
    },

    reading: {
      text: r`**Definición.** $\lim_{x \to a^{-}} f(x) = L$ significa que $f(x)$ se acerca a $L$ cuando $x$ se acerca a $a$ con $x < a$. De forma análoga, $\lim_{x \to a^{+}} f(x) = L$ usa $x > a$.

**Teorema.** $\lim_{x \to a} f(x) = L$ si y solo si $\lim_{x \to a^{-}} f(x) = L$ y $\lim_{x \to a^{+}} f(x) = L$. Si los laterales son distintos (o alguno no existe), el límite no existe.

**Funciones por partes.** Si $f$ tiene una fórmula $f_1$ para $x < a$ y otra $f_2$ para $x > a$, y ambas son polinomios, entonces $\lim_{x \to a^{-}} f(x) = f_1(a)$ y $\lim_{x \to a^{+}} f(x) = f_2(a)$. El valor $f(a)$ (que depende de a qué rama pertenezca el punto $x = a$) no interviene.

**Valor absoluto.** Se usa $|u| = u$ si $u \ge 0$ y $|u| = -u$ si $u < 0$. Para cada lado se determina el signo de $u$, se reescribe sin barras, se simplifica y se sustituye. Por ejemplo, $\frac{|x|}{x} = -1$ si $x < 0$ y $1$ si $x > 0$: sus laterales en $0$ son $-1$ y $1$.

**Procedimiento.** 1) Calcula el lateral izquierdo. 2) Calcula el lateral derecho. 3) Compara: si son iguales, ese es el límite; si no, **no existe**.`,
      terms: [
        { term: 'Límite lateral', def: r`Valor al que se acerca $f(x)$ cuando $x \to a$ solo por la izquierda ($a^{-}$) o solo por la derecha ($a^{+}$).` },
        { term: 'Salto', def: r`Punto donde los dos laterales existen pero son distintos: el límite no existe.` },
        { term: 'Función por partes', def: r`Función definida con distintas fórmulas en distintos intervalos.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa la exploración: el tramo \naranja{izquierdo} está fijo y llega a la altura $3$ en $x = 2$; el tramo \verde{derecho} depende de $k$. **1)** Antes de mover nada, predice qué valor de $k$ haría que el límite en $x = 2$ existiera. **2)** Pruébalo. **3)** Con $k = 5$, anota los dos límites laterales y di si el límite existe. **4)** Define en papel una función por partes con un salto de tamaño $2$ en $x = 1$ y calcula sus dos laterales. **5)** Calcula a mano los laterales de $\frac{|x - 1|}{x - 1}$ en $x = 1$ y compáralos con la tercera figura de la versión visual.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -2, max: 6, step: 1, value: 1 }],
        graph: graph({
          x: [-2, 6],
          y: [-3, 7],
          grid: true,
          fns: [
            { expr: 'x + 1', color: 'naranja', domain: [-1, 2] },
            { expr: 'k + 0.5*(x - 2)', color: 'verde', domain: [2, 6] },
          ],
          points: [
            { x: 2, y: 3, color: 'naranja', open: true },
            { x: 2, y: 'k', color: 'verde', open: true },
          ],
          alt: `Tramo naranja que llega a la altura tres en x igual a dos y tramo verde que parte de la altura k en x igual a dos. Al mover k cambia el tamaño del salto.`,
        }),
        readouts: [
          { label: r`Límite por la izquierda`, expr: '3', decimals: 0 },
          { label: r`Límite por la derecha`, expr: 'k', decimals: 0 },
          { label: r`Tamaño del salto $k - 3$`, expr: 'k - 3', decimals: 0 },
        ],
        prompt: r`El límite existe solo cuando el salto vale $0$. Mueve $k$ hasta lograrlo.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} f(x) = L \iff \lim_{x \to a^{-}} f(x) = L \ \text{ y } \ \lim_{x \to a^{+}} f(x) = L`,
      r`|u| = \begin{cases} u & \text{si } u \ge 0 \\ -u & \text{si } u < 0 \end{cases}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = \begin{cases} x + 1 & \text{si } x < 2 \\ 5 & \text{si } x \ge 2 \end{cases}$, entonces $\lim_{x \to 2} f(x) = f(2) = 5$`,
        right: r`$\lim_{x \to 2^{-}} f(x) = 3$ y $\lim_{x \to 2^{+}} f(x) = 5$: el límite no existe`,
        why: r`Se usó solo el valor en el punto. Hay que calcular los dos laterales con su fórmula y compararlos.`,
      },
      {
        wrong: r`$\frac{|x|}{x} = 1$ siempre, porque la barra "quita el signo"`,
        right: r`$\frac{|x|}{x} = -1$ si $x < 0$ y $1$ si $x > 0$`,
        why: r`Si $x$ es negativo, $|x| = -x$, y el cociente da $-1$. Hay que revisar el signo de lo que está dentro de la barra a cada lado.`,
      },
      {
        wrong: r`Los laterales son $2$ y $5$; como $5 > 2$, el límite es $5$`,
        right: r`Los laterales son distintos: el límite no existe`,
        why: r`No se escoge el mayor ni el promedio: el límite existe solo si los dos laterales son iguales.`,
      },
    ],

    realWorld: r`Las funciones por partes modelan tarifas e impuestos por tramos, y los saltos aparecen cuando el precio cambia de golpe al pasar de un umbral. El valor absoluto aparece en distancias y errores de medición. Saber si el límite existe es el primer paso para estudiar si una función es continua.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['por-partes', 'valor-absoluto', 'interpretar-limites'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'valor-absoluto':
        return valorAbsoluto(rng, level);
      case 'tres-trozos':
        return tresTrozos(rng, level === 1 ? 2 : level);
      case 'interpretar-limites':
        return interpretar(rng, level);
      default:
        return porPartes(rng, level);
    }
  },
});
