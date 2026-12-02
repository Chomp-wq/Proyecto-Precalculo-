/**
 * Utilidades compartidas por los temas de «sistemas» del paquete A (no es un tema).
 * Ecuaciones lineales con 2 o 3 incógnitas (`Lin`), eliminación paso a paso,
 * resolución exacta con fracciones y construcción de respuestas y oráculos.
 */
import { r, ans, step, fmt, Frac, lcm, gcd } from '@/content/kit';
import type { AnswerSpec, Oracle, SolutionStep } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Ecuaciones                                                                 */
/* -------------------------------------------------------------------------- */

/** Ecuación lineal `co[0]·v0 + co[1]·v1 + … = k`. */
export interface Lin {
  co: number[];
  k: number;
}

export const eq2 = (a: number, b: number, c: number): Lin => ({ co: [a, b], k: c });
export const eq3 = (a: number, b: number, c: number, d: number): Lin => ({ co: [a, b, c], k: d });

export const XY = ['x', 'y'] as const;
export const XYZ = ['x', 'y', 'z'] as const;

/** Lado izquierdo en LaTeX (nunca `1x`, `+ -`, ni `0y`). */
export const lhsTex = (e: Lin, names: readonly string[]): string =>
  fmt.terms(e.co.map((c, i): [number, string] => [c, names[i]]));

export const linTex = (e: Lin, names: readonly string[]): string => `${lhsTex(e, names)} = ${e.k}`;

/** Filas ya alineadas (`lhs &= rhs`) dentro de una llave. */
export const brace = (rows: string[]): string => r`\left\{\begin{aligned} ${rows.join(r` \\ `)} \end{aligned}\right.`;

/** Etiqueta de ecuación a la derecha de una fila. */
export const tag = (i: number): string => r` && \text{(${i})}`;

/** Sistema en llaves, alineado en el signo igual y con etiquetas (1), (2)… */
export function sysTex(eqs: Lin[], names: readonly string[], tags = true): string {
  return brace(eqs.map((e, i) => `${lhsTex(e, names)} &= ${e.k}${tags ? tag(i + 1) : ''}`));
}

/** Varias líneas alineadas (sin llaves). */
export const aligned = (rows: string[]): string => r`\begin{aligned} ${rows.join(r` \\ `)} \end{aligned}`;

export const scaleLin = (e: Lin, m: number): Lin => ({ co: e.co.map((c) => c * m), k: e.k * m });

export const addLin = (e: Lin, f: Lin, sign: 1 | -1): Lin => ({
  co: e.co.map((c, i) => c + sign * f.co[i]),
  k: e.k + sign * f.k,
});

/** Evalúa el lado izquierdo en una solución. */
export const evalLhs = (e: Lin, sol: Frac[]): Frac => e.co.reduce((s, c, i) => s.add(sol[i].mul(c)), Frac.of(0));

/** Resuelve un sistema cuadrado con fracciones exactas (null si no tiene solución única). */
export function solveLin(eqs: Lin[]): Frac[] | null {
  const n = eqs.length;
  const M = eqs.map((e) => [...e.co.map((c) => Frac.of(c)), Frac.of(e.k)]);
  for (let col = 0; col < n; col++) {
    let p = col;
    while (p < n && M[p][col].isZero()) p++;
    if (p === n) return null;
    [M[col], M[p]] = [M[p], M[col]];
    const pv = M[col][col];
    M[col] = M[col].map((v) => v.div(pv));
    for (let i = 0; i < n; i++) {
      if (i === col) continue;
      const f = M[i][col];
      if (f.isZero()) continue;
      M[i] = M[i].map((v, j) => v.sub(f.mul(M[col][j])));
    }
  }
  return M.map((row) => row[n]);
}

/** Máximo denominador entre las componentes (para filtrar soluciones «feas»). */
export const maxDen = (sol: Frac[]): number => Math.max(...sol.map((v) => v.d));

/* -------------------------------------------------------------------------- */
/*  Respuestas y oráculos                                                      */
/* -------------------------------------------------------------------------- */

const P = (n: number): string => `(${n})`;

/** Determinante 2×2 o 3×3 como expresión del motor (independiente de `solveLin`). */
export function detEx(m: number[][]): string {
  if (m.length === 2) return `${P(m[0][0])}*${P(m[1][1])} - ${P(m[0][1])}*${P(m[1][0])}`;
  const minor = (a: number, b: number, c: number, d: number): string => `(${P(a)}*${P(d)} - ${P(b)}*${P(c)})`;
  const [a, b, c] = m[0];
  return (
    `${P(a)}*${minor(m[1][1], m[1][2], m[2][1], m[2][2])} - ` +
    `${P(b)}*${minor(m[1][0], m[1][2], m[2][0], m[2][2])} + ` +
    `${P(c)}*${minor(m[1][0], m[1][1], m[2][0], m[2][1])}`
  );
}

/** Regla de Cramer para la incógnita `i`, como expresión del motor. */
export function cramerEx(eqs: Lin[], i: number): string {
  const M = eqs.map((e) => [...e.co]);
  const Mi = M.map((row, j) => row.map((c, col) => (col === i ? eqs[j].k : c)));
  return `(${detEx(Mi)})/(${detEx(M)})`;
}

/** Una parte numérica: entero con `ans.num`, fracción con `ans.frac`. */
export function numPart(v: Frac, unit?: string) {
  const opts = unit ? { unit } : {};
  return v.isInt() ? ans.num(v.toNumber(), opts) : ans.frac(v, 1, opts);
}

/**
 * Respuesta «una parte por incógnita» con su oráculo (Cramer, independiente del generador).
 * `labels` son los rótulos de cada campo.
 */
export function solutionAnswer(
  eqs: Lin[],
  sol: Frac[],
  labels: string[],
  units: (string | undefined)[] = [],
): { answer: AnswerSpec; oracle: Oracle[] } {
  const answer = ans.multi(sol.map((v, i): [string, ReturnType<typeof numPart>] => [labels[i], numPart(v, units[i])]));
  const oracle: Oracle[] = sol.map((_, i) => ({ kind: 'value', expr: cramerEx(eqs, i), part: i }));
  return { answer, oracle };
}

/* -------------------------------------------------------------------------- */
/*  Texto de apoyo para las soluciones                                         */
/* -------------------------------------------------------------------------- */

/** Fracción `n/d` con el signo al frente y sin denominador negativo (entero si d = 1). */
export function divTex(n: number, d: number): string {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (d === 1) return `${n}`;
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}

/** `n/d = reducida` (o solo la fracción cuando ya está reducida). */
export function divChain(n: number, d: number): string {
  const raw = divTex(n, d);
  const red = fmt.frac(n, d);
  return raw === red ? raw : `${raw} = ${red}`;
}

/** Suma de productos `a\cdot(X) + b\cdot(Y)` para mostrar una sustitución. */
export function sumTex(parts: [number, Frac][]): string {
  return parts
    .map(([c, v], i) => {
      const mag = Math.abs(c);
      const body = mag === 1 && !v.isZero() ? fmt.paren(v) : r`${mag} \cdot ${fmt.paren(v)}`;
      if (i === 0) return c < 0 ? `-${body}` : mag === 1 ? fmt.num(v) : body;
      return ` ${c < 0 ? '-' : '+'} ${body}`;
    })
    .join('');
}

const uniq = (rows: string[]): string[] => rows.filter((row, i) => i === 0 || row !== rows[i - 1]);

/* -------------------------------------------------------------------------- */
/*  Eliminación entre dos ecuaciones                                           */
/* -------------------------------------------------------------------------- */

export interface ElimPair {
  steps: SolutionStep[];
  res: Lin;
}

/**
 * Elimina la incógnita `t` entre las ecuaciones `e` y `f` (ambas con coeficiente ≠ 0 en `t`),
 * con multiplicadores positivos, y devuelve los pasos y la ecuación resultante.
 * `ids` son los nombres de las ecuaciones que se muestran («1», «2», «A»…).
 */
export function elimPairSteps(
  e: Lin,
  f: Lin,
  t: number,
  names: readonly string[],
  ids: [string, string] = ['1', '2'],
): ElimPair {
  const a = e.co[t];
  const b = f.co[t];
  if (a === 0 || b === 0) throw new Error('elimPairSteps: coeficiente nulo en la variable a eliminar');
  const L = lcm(Math.abs(a), Math.abs(b));
  const m1 = L / Math.abs(a);
  const m2 = L / Math.abs(b);
  const s1 = scaleLin(e, m1);
  const s2 = scaleLin(f, m2);
  const same = a > 0 === b > 0;
  const res = addLin(s1, s2, same ? -1 : 1);
  const vt = names[t];
  const steps: SolutionStep[] = [];

  if (m1 !== 1 || m2 !== 1) {
    const what =
      m1 !== 1 && m2 !== 1
        ? r`multiplica la ecuación ${ids[0]} por $${m1}$ y la ecuación ${ids[1]} por $${m2}$`
        : m1 !== 1
          ? r`multiplica la ecuación ${ids[0]} por $${m1}$`
          : r`multiplica la ecuación ${ids[1]} por $${m2}$`;
    const [shown, idShown] = m1 !== 1 ? [s1, ids[0]] : [s2, ids[1]];
    steps.push(
      step(
        r`Para eliminar $${vt}$ necesitas que sus coeficientes sean opuestos o iguales. Los coeficientes $${a}$ y $${b}$ llegan a $${L}$ en valor absoluto, así que ${what} (**todos** sus términos, también el lado derecho).`,
        aligned([`${lhsTex(s1, names)} &= ${s1.k}`, `${lhsTex(s2, names)} &= ${s2.k}`]),
        {
          prompt: r`¿Cuánto vale el lado derecho de la ecuación ${idShown} ya multiplicada?`,
          answer: ans.num(shown.k),
        },
      ),
    );
  }

  const rest = names.map((_, i) => i).filter((i) => i !== t);
  const askCombined =
    rest.length === 1
      ? { prompt: r`¿Cuánto vale el coeficiente de $${names[rest[0]]}$ en la ecuación que queda?`, answer: ans.num(res.co[rest[0]]) }
      : { prompt: r`¿Cuánto vale el lado derecho de la ecuación que queda?`, answer: ans.num(res.k) };
  const op = same ? '-' : '+';
  steps.push(
    step(
      same
        ? r`Los coeficientes de $${vt}$ tienen el mismo signo (${m1 === 1 && m2 === 1 ? r`$${a}$ y $${b}$` : r`$${s1.co[t]}$ y $${s2.co[t]}$`}): **resta** las ecuaciones ${ids[0]} y ${ids[1]} para que $${vt}$ desaparezca.`
        : r`Los coeficientes de $${vt}$ son opuestos (${m1 === 1 && m2 === 1 ? r`$${a}$ y $${b}$` : r`$${s1.co[t]}$ y $${s2.co[t]}$`}): **suma** las ecuaciones ${ids[0]} y ${ids[1]} para que $${vt}$ desaparezca.`,
      aligned([
        `(${lhsTex(s1, names)}) ${op} (${lhsTex(s2, names)}) &= ${s1.k} ${op} ${fmt.paren(s2.k)}`,
        `${lhsTex(res, names)} &= ${res.k}`,
      ]),
      askCombined,
    ),
  );
  return { steps, res };
}

/**
 * Resuelve un sistema 2×2 por eliminación de la incógnita `target` (0 o 1).
 * Incluye despeje, sustitución hacia atrás y comprobación.
 */
export function solve2Steps(
  e1: Lin,
  e2: Lin,
  target: 0 | 1,
  names: readonly string[] = XY,
  ids: [string, string] = ['1', '2'],
  opts: { check?: boolean } = {},
): { steps: SolutionStep[]; sol: [Frac, Frac] } {
  const { steps, res } = elimPairSteps(e1, e2, target, names, ids);
  const u = 1 - target;
  const A = res.co[u];
  const C = res.k;
  const uVal = Frac.of(C, A);
  const vu = names[u];
  const vt = names[target];

  if (A !== 1) {
    steps.push(
      step(
        r`Despeja $${vu}$: divide ambos lados entre $${A}$.`,
        aligned([`${fmt.coef(A, vu)} &= ${C}`, `${vu} &= ${divChain(C, A)}`]),
        { prompt: r`¿Cuánto vale $${vu}$?`, answer: numPart(uVal) },
      ),
    );
  }

  // Ecuación donde sustituir: la de menor coeficiente de la otra incógnita.
  const useFirst = Math.abs(e1.co[target]) <= Math.abs(e2.co[target]);
  const eqUsed = useFirst ? e1 : e2;
  const idUsed = useFirst ? ids[0] : ids[1];
  const cT = eqUsed.co[target];
  const cU = eqUsed.co[u];
  const prod = uVal.mul(cU);
  const rhs = Frac.of(eqUsed.k).sub(prod);
  const tVal = rhs.div(cT);
  const line1 =
    cU === 0
      ? `${fmt.coef(cT, vt)} &= ${eqUsed.k}`
      : `${fmt.coef(cT, vt)} ${cU < 0 ? '-' : '+'} ${Math.abs(cU) === 1 ? fmt.paren(uVal) : r`${Math.abs(cU)} \cdot ${fmt.paren(uVal)}`} &= ${eqUsed.k}`;
  const line2 = `${fmt.terms([[cT, vt], [prod, '']])} &= ${eqUsed.k}`;
  const line3 = `${fmt.coef(cT, vt)} &= ${fmt.num(rhs)}`;
  const rows = [line1, line2, line3];
  if (cT !== 1) {
    rows.push(`${vt} &= ${rhs.isInt() ? divChain(rhs.toNumber(), cT) : fmt.num(tVal)}`);
  }
  steps.push(
    step(
      r`Sustituye $${vu} = ${fmt.num(uVal)}$ en la ecuación ${idUsed} y despeja $${vt}$.`,
      aligned(uniq(rows)),
      { prompt: r`¿Cuánto vale $${vt}$?`, answer: numPart(tVal) },
    ),
  );

  const sol: [Frac, Frac] = target === 0 ? [tVal, uVal] : [uVal, tVal];
  if (opts.check !== false) {
    const other = useFirst ? e2 : e1;
    const idOther = useFirst ? ids[1] : ids[0];
    const total = evalLhs(other, sol);
    if (!total.equals(other.k)) throw new Error('solve2Steps: la solución no verifica la otra ecuación');
    steps.push(
      step(
        r`Comprueba en la ecuación ${idOther}, que no usaste para sustituir: debe cumplirse la igualdad.`,
        `${sumTex(other.co.map((c, i): [number, Frac] => [c, sol[i]]))} = ${other.k}`,
      ),
    );
  }
  return { steps, sol };
}

/** Elige la incógnita (0 o 1) que conviene eliminar: la de menor mcm de coeficientes. */
export function bestTarget2(e1: Lin, e2: Lin): 0 | 1 {
  const cost = (i: number): number => lcm(Math.abs(e1.co[i]), Math.abs(e2.co[i]));
  return cost(0) <= cost(1) ? 0 : 1;
}

export { gcd };
