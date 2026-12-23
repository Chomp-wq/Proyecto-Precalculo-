/**
 * Leyes de los logaritmos: producto, cociente y potencia.
 * Desarrollar, combinar, evaluar y reconocer las leyes válidas.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, tex } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { logTex } from './_exponenciales-a';

const VARIANTS = ['desarrollar', 'combinar', 'evaluar', 'identificar'] as const;
type Variant = (typeof VARIANTS)[number];

/** Notación de logaritmo: base entera, común o natural. */
interface LogKind {
  /** `\log_{b}(arg)` */
  tex: (arg: string) => string;
  /** `log_b(arg)` en sintaxis del motor */
  ex: (arg: string) => string;
  /** Base como número para el oráculo (`e` para natural). */
  baseEx: string;
}

function pickLog(rng: Rng): LogKind {
  const v = rng.pick(['2', '3', '5', '10', 'e', '4']);
  if (v === '10') return { tex: (a) => r`\log(${a})`, ex: (a) => `log(${a})`, baseEx: '10' };
  if (v === 'e') return { tex: (a) => r`\ln(${a})`, ex: (a) => `ln(${a})`, baseEx: 'e' };
  return { tex: (a) => logTex(v, a), ex: (a) => `log_${v}(${a})`, baseEx: v };
}

const VAR_NAMES = ['x', 'y', 'z'];

/** Potencia `v^{n}` en LaTeX (sin exponente si n = 1). */
const vPow = (v: string, n: number): string => (n === 1 ? v : `${v}^{${n}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: desarrollar                                                    */
/* -------------------------------------------------------------------------- */

interface Factor {
  v: string;
  /** Exponente entero: positivo si va en el numerador, negativo si va en el denominador. */
  e: number;
}

function desarrollar(rng: Rng, level: Level): Problem {
  const lg = pickLog(rng);
  let factors: Factor[] = [];
  let root = 1;
  for (let i = 0; i < 100; i++) {
    const nVars = level === 1 ? rng.pick([2, 2, 3]) : 3;
    const names = VAR_NAMES.slice(0, nVars);
    const maxE = level === 1 ? 1 : 5;
    factors = names.map((v) => ({ v, e: rng.int(1, maxE) * rng.sign() }));
    root = level === 3 ? rng.pick([2, 2, 3]) : 1;
    const pos = factors.filter((f) => f.e > 0).length;
    if (pos === 0 || pos === nVars) {
      // exigimos al menos un cociente en los niveles 1 y 2, salvo ocasionalmente
      if (!(pos === nVars && rng.bool(0.2))) continue;
    }
    if (level === 1 && factors.length === 3 && factors.filter((f) => f.e < 0).length === 2 && rng.bool(0.5)) continue;
    if (level === 3 && root === 3 && factors.some((f) => Math.abs(f.e) > 3)) continue;
    break;
  }
  const num = factors.filter((f) => f.e > 0);
  const den = factors.filter((f) => f.e < 0);
  const numTex = num.map((f) => vPow(f.v, f.e)).join('');
  const denTex = den.map((f) => vPow(f.v, -f.e)).join('');
  const inner = den.length > 0 ? r`\frac{${numTex}}{${denTex}}` : numTex;
  const argTex = root === 1 ? inner : root === 2 ? r`\sqrt{${inner}}` : r`\sqrt[${root}]{${inner}}`;
  const coefs = factors.map((f) => Frac.of(f.e, root));
  const L = (a: string): string => lg.tex(a);

  // Pasos
  const steps = [];
  let currentExpr = L(argTex);
  void currentExpr;
  if (root > 1) {
    steps.push(
      step(
        r`Escribe la raíz como una potencia fraccionaria y aplica la **ley de la potencia**: el exponente $\frac{1}{${root}}$ pasa multiplicando al logaritmo.`,
        r`${L(argTex)} = ${L(r`\left(${inner}\right)^{1/${root}}`)} = \frac{1}{${root}}\,${L(inner)}`,
      ),
    );
  }
  if (den.length > 0) {
    const lead = root > 1 ? r`\frac{1}{${root}}\left[` : '';
    const tail = root > 1 ? r`\right]` : '';
    steps.push(
      step(
        r`Aplica la **ley del cociente**: el logaritmo de un cociente es la resta de los logaritmos del numerador y del denominador.`,
        r`${lead}${L(inner)}${tail} = ${lead}${L(numTex)} - ${L(denTex)}${tail}`,
      ),
    );
  }
  const manyNum = num.length > 1;
  const manyDen = den.length > 1;
  if (manyNum || manyDen) {
    const lead = root > 1 ? r`\frac{1}{${root}}\left[` : '';
    const tail = root > 1 ? r`\right]` : '';
    const splitNum = num.map((f) => L(vPow(f.v, f.e))).join(' + ');
    const splitDen = den.map((f) => L(vPow(f.v, -f.e))).join(' + ');
    const body = den.length > 0 ? `${splitNum} - ${den.length > 1 ? `\\left(${splitDen}\\right)` : splitDen}` : splitNum;
    steps.push(
      step(
        r`Aplica la **ley del producto**: el logaritmo de un producto es la suma de los logaritmos de los factores.`,
        r`${lead}${body}${tail}`,
      ),
    );
  }
  // Ley de la potencia en cada término
  const powTerms = factors.map((f) => fmt.terms([[f.e > 0 ? Math.abs(f.e) : Math.abs(f.e), L(f.v)]]));
  const lastFactor = factors[factors.length - 1]!;
  const sumOfPows = factors
    .map((f, i) => {
      const sign = f.e < 0 ? '-' : i === 0 ? '' : '+';
      const t = powTerms[i]!;
      return `${sign}${i === 0 && f.e < 0 ? '' : ' '}${t}`.trim();
    })
    .join(' ');
  void sumOfPows;
  const expandedPows = fmt.terms(factors.map((f) => [f.e, L(f.v)] as [number, string]));
  const finalTerms = fmt.terms(factors.map((f, i) => [coefs[i]!, L(f.v)] as [Frac, string]));
  steps.push(
    step(
      r`Aplica la **ley de la potencia** a cada término: el exponente de cada variable pasa multiplicando.`,
      root > 1 ? r`\frac{1}{${root}}\left(${expandedPows}\right)` : expandedPows,
      {
        prompt: r`¿Cuál es el coeficiente de $${L(lastFactor.v)}$ en el resultado?`,
        answer: ans.frac(coefs[factors.length - 1]!),
      },
    ),
  );
  if (root > 1) {
    steps.push(step(r`Distribuye el factor $\frac{1}{${root}}$ y simplifica cada coeficiente.`, finalTerms));
  } else {
    steps[steps.length - 1] = step(
      r`Aplica la **ley de la potencia** a cada término: el exponente de cada variable pasa multiplicando.`,
      finalTerms,
      {
        prompt: r`¿Cuál es el coeficiente de $${L(lastFactor.v)}$ en el resultado?`,
        answer: ans.frac(coefs[factors.length - 1]!),
      },
    );
  }

  const shapeForm = factors.map((f, i) => `${['A', 'B', 'C'][i]}\\,${L(f.v)}`).join(' + ');
  const partsLabels = factors.map((f, i) => [r`$${['A', 'B', 'C'][i]}$, coeficiente de $${L(f.v)}$`, ans.frac(coefs[i]!)] as [string, ReturnType<typeof ans.frac>]);

  return {
    variant: 'desarrollar',
    statement: r`Supón que $${factors.map((f) => f.v).join(', ')}$ son positivos. Desarrolla $${L(argTex)}$ con las leyes de los logaritmos y escribe el resultado en la forma $${shapeForm}$. Halla ${factors.length === 2 ? '$A$ y $B$' : '$A$, $B$ y $C$'}. Escribe cada coeficiente como entero o fracción simplificada.`,
    answer: ans.multi(partsLabels),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Leyes: $\log(MN) = \log M + \log N$, $\log\frac{M}{N} = \log M - \log N$ y $\log\left(M^{k}\right) = k\log M$.`,
      root > 1 ? r`Escribe la raíz como potencia con exponente fraccionario: el índice $${root}$ queda en el denominador.` : r`Los factores del denominador se restan; los del numerador se suman.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: combinar en un solo logaritmo                                  */
/* -------------------------------------------------------------------------- */

/** Factor `v^c` en sintaxis del motor para un coeficiente positivo. */
function powEx(v: string, c: Frac): string {
  if (c.equals(1)) return v;
  if (c.isInt()) return `${v}^${c.toNumber()}`;
  if (c.equals(Frac.of(1, 2))) return `sqrt(${v})`;
  if (c.equals(Frac.of(1, 3))) return `root(3, ${v})`;
  return `${v}^(${c.toExpr()})`;
}

function combinar(rng: Rng, level: Level): Problem {
  const lg = pickLog(rng);
  let terms: { v: string; c: Frac }[] = [];
  for (let i = 0; i < 200; i++) {
    const nVars = level === 1 ? rng.pick([2, 2, 3]) : rng.pick([2, 3, 3]);
    const names = VAR_NAMES.slice(0, nVars);
    terms = names.map((v) => {
      let c: Frac;
      if (level === 1) c = Frac.of(rng.sign());
      else if (level === 2) c = Frac.of(rng.pick([1, 2, 3, 4]) * rng.sign());
      else c = rng.pick([Frac.of(1, 2), Frac.of(1, 3), Frac.of(2), Frac.of(3), Frac.of(1), Frac.of(4)]).mul(rng.sign());
      return { v, c };
    });
    const pos = terms.filter((t) => t.c.sign() > 0).length;
    if (pos === 0) continue;
    if (level >= 2 && terms.every((t) => t.c.abs().equals(1))) continue;
    if (level === 1 && pos === terms.length && rng.bool(0.3) === false) continue;
    break;
  }
  const L = (a: string): string => lg.tex(a);
  const sumTex = fmt.terms(terms.map((t) => [t.c, L(t.v)] as [Frac, string]));
  const numF = terms.filter((t) => t.c.sign() > 0);
  const denF = terms.filter((t) => t.c.sign() < 0);
  const numE = numF.map((t) => powEx(t.v, t.c)).join('*');
  const denE = denF.map((t) => powEx(t.v, t.c.abs())).join('*');
  const expr = denF.length === 0 ? numE : denF.length === 1 ? `(${numE})/${denE}` : `(${numE})/(${denE})`;
  const domain: Record<string, [number, number]> = {};
  for (const t of terms) domain[t.v] = [0.5, 5];
  const sumEx = terms.map((t, i) => `${i === 0 ? (t.c.sign() < 0 ? '-' : '') : t.c.sign() > 0 ? '+' : '-'}${t.c.abs().equals(1) ? '' : `(${t.c.abs().toExpr()})*`}${lg.ex(t.v)}`).join('');

  const hasPow = terms.some((t) => !t.c.abs().equals(1));
  const powStepTerms = terms.map((t) => (t.c.abs().equals(1) ? L(t.v) : L(powTexFrac(t.v, t.c.abs()))));
  const afterPow = terms.map((t, i) => `${i === 0 ? '' : t.c.sign() > 0 ? ' + ' : ' - '}${t.c.sign() < 0 && i === 0 ? '-' : ''}${powStepTerms[i]}`).join('');

  const steps = [];
  if (hasPow) {
    steps.push(
      step(
        r`Usa la **ley de la potencia** al revés: el coeficiente de cada logaritmo pasa a ser el exponente del argumento.`,
        afterPow,
        {
          prompt: r`¿Cuál es el exponente de $${terms[0]!.v}$ en el argumento?`,
          answer: ans.frac(terms[0]!.c.abs()),
        },
      ),
    );
  }
  steps.push(
    step(
      r`Usa la **ley del producto** para los términos que se suman: los argumentos se multiplican.${denF.length > 0 ? r` Los términos que se restan van al denominador, por la **ley del cociente**.` : ''}`,
      r`${L(tex(expr))}`,
    ),
  );
  steps.push(
    step(
      r`El argumento del logaritmo único es esa expresión. Estas leyes valen con $${terms.map((t) => t.v).join(', ')} > 0$.`,
      tex(expr),
    ),
  );
  if (!hasPow && steps.length === 2) {
    steps[0] = step(
      steps[0]!.text,
      steps[0]!.math,
      { prompt: r`¿Cuántos factores hay en el denominador del argumento?`, answer: ans.num(denF.length) },
    );
  }

  const eqExpr = `${lg.baseEx}^(${sumEx})`;
  return {
    variant: 'combinar',
    statement: r`Supón que $${terms.map((t) => t.v).join(', ')}$ son positivos. Escribe $${sumTex}$ como un solo logaritmo: $${sumTex} = ${L(r`\ \square\ `)}$. ¿Cuál es el argumento (lo que va dentro del logaritmo)?`,
    answer: ans.expr(expr, { domain, form: 'algebraic' }),
    oracle: { kind: 'equiv', expr: eqExpr },
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`Primero lleva cada coeficiente al exponente del argumento: $k\log M = \log\left(M^{k}\right)$.`,
      r`Luego: sumas de logaritmos se vuelven productos y restas se vuelven cocientes.`,
    ],
    solution: steps,
  };
}

/** `v^{c}` en LaTeX con coeficiente positivo (fracción o entero). */
function powTexFrac(v: string, c: Frac): string {
  if (c.isInt()) return vPow(v, c.toNumber());
  if (c.equals(Frac.of(1, 2))) return r`\sqrt{${v}}`;
  if (c.equals(Frac.of(1, 3))) return r`\sqrt[3]{${v}}`;
  return `${v}^{${fmt.num(c)}}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar con las leyes                                          */
/* -------------------------------------------------------------------------- */

const isPowerOf = (n: number, b: number): boolean => {
  let p = 1;
  while (p < n) p *= b;
  return p === n;
};

interface EvalCase {
  b: number;
  k: number;
  kind: 'diff' | 'sum' | 'mdiff' | 'msum' | 'frac';
  tex: string;
  expr: string;
  steps: ReturnType<typeof step>[];
}

function evalCases(level: Level): EvalCase[] {
  const out: EvalCase[] = [];
  const L = (b: number, a: number | string): string => logTex(b, a);
  const E = (b: number, a: number | string): string => `log_${b}(${a})`;
  for (const b of [2, 3, 5, 6, 10]) {
    for (let k = 1; k <= 3; k++) {
      const M = b ** k;
      if (M > 1000) continue;
      if (level === 1) {
        // diferencia: A / B = M
        for (let B = 2; B <= 12; B++) {
          if (isPowerOf(B, b) || B === b) continue;
          const A = B * M;
          if (A > 400) continue;
          out.push({
            b,
            k,
            kind: 'diff',
            tex: `${L(b, A)} - ${L(b, B)}`,
            expr: `${E(b, A)} - ${E(b, B)}`,
            steps: [
              step(
                r`Las dos expresiones tienen la misma base y se restan: usa la **ley del cociente** para escribir un solo logaritmo.`,
                r`${L(b, A)} - ${L(b, B)} = ${L(b, r`\frac{${A}}{${B}}`)}`,
                { prompt: r`¿Cuánto vale $\frac{${A}}{${B}}$?`, answer: ans.num(M) },
              ),
              step(r`Calcula el cociente y evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
            ],
          });
        }
        // suma: A · B = M (solo bases compuestas)
        if (b === 6 || b === 10) {
          for (let A = 2; A <= M; A++) {
            if (M % A !== 0) continue;
            const B = M / A;
            if (B < A || isPowerOf(A, b) || isPowerOf(B, b) || A === 1) continue;
            out.push({
              b,
              k,
              kind: 'sum',
              tex: `${L(b, A)} + ${L(b, B)}`,
              expr: `${E(b, A)} + ${E(b, B)}`,
              steps: [
                step(
                  r`Las dos expresiones tienen la misma base y se suman: usa la **ley del producto** para escribir un solo logaritmo.`,
                  r`${L(b, A)} + ${L(b, B)} = ${L(b, `${A} \\cdot ${B}`)}`,
                  { prompt: r`¿Cuánto vale $${A} \cdot ${B}$?`, answer: ans.num(M) },
                ),
                step(r`Calcula el producto y evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
              ],
            });
          }
        }
      } else if (level === 2) {
        for (let A = 2; A <= 12; A++) {
          if (isPowerOf(A, b)) continue;
          for (const m of [2, 3]) {
            const P = A ** m;
            // m·log A − log B, con A^m / B = M
            if (P % M === 0) {
              const B = P / M;
              if (B >= 2 && B <= 200 && !isPowerOf(B, b) && B !== A) {
                out.push({
                  b,
                  k,
                  kind: 'mdiff',
                  tex: `${m}${L(b, A)} - ${L(b, B)}`,
                  expr: `${m}*${E(b, A)} - ${E(b, B)}`,
                  steps: [
                    step(
                      r`Aplica la **ley de la potencia** al primer término: el coeficiente $${m}$ pasa a ser exponente.`,
                      r`${m}${L(b, A)} - ${L(b, B)} = ${L(b, `${A}^{${m}}`)} - ${L(b, B)} = ${L(b, P)} - ${L(b, B)}`,
                      { prompt: r`¿Cuánto vale $${A}^{${m}}$?`, answer: ans.num(P) },
                    ),
                    step(
                      r`Aplica la **ley del cociente**.`,
                      r`${L(b, P)} - ${L(b, B)} = ${L(b, r`\frac{${P}}{${B}}`)} = ${L(b, M)}`,
                    ),
                    step(r`Evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
                  ],
                });
              }
            }
          }
        }
        // log A + m·log B, con A · B^m = M
        for (let A = 2; A <= M; A++) {
          for (const m of [2, 3]) {
            for (let B = 2; B ** m <= M; B++) {
              if (A * B ** m !== M) continue;
              if (isPowerOf(A, b) || isPowerOf(B, b)) continue;
              out.push({
                b,
                k,
                kind: 'msum',
                tex: `${L(b, A)} + ${m}${L(b, B)}`,
                expr: `${E(b, A)} + ${m}*${E(b, B)}`,
                steps: [
                  step(
                    r`Aplica la **ley de la potencia** al segundo término: el coeficiente $${m}$ pasa a ser exponente.`,
                    r`${L(b, A)} + ${m}${L(b, B)} = ${L(b, A)} + ${L(b, `${B}^{${m}}`)} = ${L(b, A)} + ${L(b, B ** m)}`,
                    { prompt: r`¿Cuánto vale $${B}^{${m}}$?`, answer: ans.num(B ** m) },
                  ),
                  step(
                    r`Aplica la **ley del producto**.`,
                    r`${L(b, A)} + ${L(b, B ** m)} = ${L(b, `${A} \\cdot ${B ** m}`)} = ${L(b, M)}`,
                  ),
                  step(r`Evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
                ],
              });
            }
          }
        }
      } else {
        // c·log A ± log B con c = 1/2 o 1/3: raíz exacta a0
        for (const den of [2, 3]) {
          for (let a0 = 2; a0 <= 12; a0++) {
            const A = a0 ** den;
            if (A > 1500 || isPowerOf(a0, b)) continue;
            // c·log A − log B, con a0 / B = M
            if (a0 % M === 0) {
              const B = a0 / M;
              if (B >= 2 && !isPowerOf(B, b)) {
                out.push({
                  b,
                  k,
                  kind: 'frac',
                  tex: `\\frac{1}{${den}}${L(b, A)} - ${L(b, B)}`,
                  expr: `(1/${den})*${E(b, A)} - ${E(b, B)}`,
                  steps: [
                    step(
                      r`Aplica la **ley de la potencia** al primer término: el coeficiente $\frac{1}{${den}}$ pasa a ser exponente, es decir, una raíz de índice $${den}$.`,
                      r`\frac{1}{${den}}${L(b, A)} = ${L(b, `${A}^{1/${den}}`)} = ${L(b, a0)}`,
                      { prompt: r`¿Cuánto vale la raíz de índice $${den}$ de $${A}$?`, answer: ans.num(a0) },
                    ),
                    step(
                      r`Ahora la expresión es $${L(b, a0)} - ${L(b, B)}$. Aplica la **ley del cociente**.`,
                      r`${L(b, a0)} - ${L(b, B)} = ${L(b, r`\frac{${a0}}{${B}}`)} = ${L(b, M)}`,
                    ),
                    step(r`Evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
                  ],
                });
              }
            }
            // c·log A + log B, con a0 · B = M
            if (M % a0 === 0) {
              const B = M / a0;
              if (B >= 2 && !isPowerOf(B, b)) {
                out.push({
                  b,
                  k,
                  kind: 'frac',
                  tex: `${L(b, B)} + \\frac{1}{${den}}${L(b, A)}`,
                  expr: `${E(b, B)} + (1/${den})*${E(b, A)}`,
                  steps: [
                    step(
                      r`Aplica la **ley de la potencia** al segundo término: el coeficiente $\frac{1}{${den}}$ pasa a ser exponente, es decir, una raíz de índice $${den}$.`,
                      r`\frac{1}{${den}}${L(b, A)} = ${L(b, `${A}^{1/${den}}`)} = ${L(b, a0)}`,
                      { prompt: r`¿Cuánto vale la raíz de índice $${den}$ de $${A}$?`, answer: ans.num(a0) },
                    ),
                    step(
                      r`Ahora la expresión es $${L(b, B)} + ${L(b, a0)}$. Aplica la **ley del producto**.`,
                      r`${L(b, B)} + ${L(b, a0)} = ${L(b, `${B} \\cdot ${a0}`)} = ${L(b, M)}`,
                    ),
                    step(r`Evalúa: ¿a qué exponente hay que elevar $${b}$ para obtener $${M}$?`, r`${L(b, M)} = ${k}`),
                  ],
                });
              }
            }
          }
        }
      }
    }
  }
  return out;
}

const EVAL_CACHE: Partial<Record<Level, EvalCase[]>> = {};

function evaluar(rng: Rng, level: Level): Problem {
  const cases = (EVAL_CACHE[level] ??= evalCases(level));
  const c = rng.pick(cases);
  const solution = c.steps.length >= 2 ? c.steps : [...c.steps, step(r`El valor es $${c.k}$.`)];
  return {
    variant: 'evaluar',
    statement: r`Usa las leyes de los logaritmos para evaluar $${c.tex}$ sin calculadora. Escribe tu respuesta como entero.`,
    answer: ans.num(c.k),
    oracle: { kind: 'value', expr: c.expr },
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Reúne todo en un solo logaritmo con las leyes (potencia, producto, cociente) y luego pregúntate a qué exponente hay que elevar la base para obtener el argumento.`,
      level === 1 ? r`Una resta de logaritmos con la misma base es el logaritmo de un cociente.` : r`Primero lleva los coeficientes al exponente (ley de la potencia).`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la ley válida                                        */
/* -------------------------------------------------------------------------- */

interface LawOption {
  tex: string;
  ok: boolean;
  why: string;
}

function identificar(rng: Rng, level: Level): Problem {
  const lg = pickLog(rng);
  const L = (a: string): string => lg.tex(a);
  const k = rng.pick([2, 3, 4, 5]);
  const trues: LawOption[] = [
    { tex: r`${L('xy')} = ${L('x')} + ${L('y')}`, ok: true, why: r`**Ley del producto.**` },
    { tex: r`${L(r`\frac{x}{y}`)} = ${L('x')} - ${L('y')}`, ok: true, why: r`**Ley del cociente.**` },
    { tex: r`${L(`x^{${k}}`)} = ${k}${L('x')}`, ok: true, why: r`**Ley de la potencia.**` },
  ];
  const falsesFor = (idx: number): LawOption[] => {
    switch (idx) {
      case 0:
        return [
          { tex: r`${L('x + y')} = ${L('x')} + ${L('y')}`, ok: false, why: r`No hay ley para el logaritmo de una suma: la ley del producto es $\log(xy) = \log x + \log y$.` },
          { tex: r`${L('xy')} = ${L('x')} \cdot ${L('y')}`, ok: false, why: r`El logaritmo de un producto es la **suma**, no el producto, de los logaritmos.` },
          { tex: r`${L('xy')} = ${L('x')} - ${L('y')}`, ok: false, why: r`La resta corresponde a un cociente, no a un producto.` },
          { tex: r`${L('x')} + ${L('y')} = ${L('x + y')}`, ok: false, why: r`La suma de logaritmos es el logaritmo del **producto**, no de la suma.` },
        ];
      case 1:
        return [
          { tex: r`${L(r`\frac{x}{y}`)} = \dfrac{${L('x')}}{${L('y')}}`, ok: false, why: r`El logaritmo de un cociente es la **resta**, no el cociente, de los logaritmos.` },
          { tex: r`${L('x - y')} = ${L('x')} - ${L('y')}`, ok: false, why: r`No hay ley para el logaritmo de una resta: la ley del cociente es $\log\frac{x}{y} = \log x - \log y$.` },
          { tex: r`${L(r`\frac{x}{y}`)} = ${L('x')} + ${L('y')}`, ok: false, why: r`La suma corresponde a un producto, no a un cociente.` },
          { tex: r`\dfrac{${L('x')}}{${L('y')}} = ${L(r`x - y`)}`, ok: false, why: r`El cociente de logaritmos no se convierte en el logaritmo de una resta (tampoco es una ley).` },
        ];
      default:
        return [
          { tex: r`${L(`x^{${k}}`)} = \left(${L('x')}\right)^{${k}}`, ok: false, why: r`El exponente del argumento **multiplica** al logaritmo; no lo eleva a esa potencia.` },
          { tex: r`${L(`x^{${k}}`)} = ${L('x')} + ${k}`, ok: false, why: r`El exponente multiplica, no suma.` },
          { tex: r`${L(`x^{${k}}`)} = x${L(`${k}`)}`, ok: false, why: r`Es el exponente $${k}$ el que sale multiplicando a $\log x$, y no al revés.` },
          { tex: r`${L(`x^{${k}}`)} = ${L('x')}^{${k}}`.replace(L('x') + '^', L('x') + '^'), ok: false, why: r`$\log x$ no se puede elevar así: el exponente sale **multiplicando**.` },
        ];
    }
  };
  let idx = rng.int(0, 2);
  if (level === 1) idx = rng.int(0, 1);
  const correct = trues[idx]!;
  let falses = rng.shuffle(falsesFor(idx));
  falses = falses.filter((f) => f.tex !== correct.tex).slice(0, 3);
  if (level >= 3) {
    // Nivel 3: ley combinada x^k y
    const m = rng.pick([2, 3]);
    const good: LawOption = { tex: r`${L(`x^{${m}}y`)} = ${m}${L('x')} + ${L('y')}`, ok: true, why: r`Producto y luego potencia.` };
    const bads: LawOption[] = [
      { tex: r`${L(`x^{${m}}y`)} = ${m}${L('x')} \cdot ${L('y')}`, ok: false, why: r`El producto dentro del logaritmo se convierte en una **suma**.` },
      { tex: r`${L(`x^{${m}}y`)} = ${m}${L('xy')}`, ok: false, why: r`El exponente $${m}$ afecta solo a $x$, no al producto $xy$.` },
      { tex: r`${L(`x^{${m}}y`)} = ${L('x')}^{${m}} + ${L('y')}`.replace(/\\log_/, '\\log_'), ok: false, why: r`El exponente sale multiplicando al logaritmo; no se puede escribir $\log$ elevado a una potencia así.` },
      { tex: r`${L(`x^{${m}}y`)} = ${m}${L('x')} - ${L('y')}`, ok: false, why: r`El producto se convierte en suma, no en resta.` },
    ];
    const options = [good, ...rng.shuffle(bads).slice(0, 3)];
    return buildIdentificar(options);
  }
  return buildIdentificar([correct, ...falses]);
}

function buildIdentificar(options: LawOption[]): Problem {
  const correctIdx = options.findIndex((o) => o.ok);
  const others = options.filter((o) => !o.ok);
  return {
    variant: 'identificar',
    statement: r`¿Cuál de las siguientes igualdades es **verdadera** para todos los números positivos $x$ y $y$?`,
    answer: ans.choice(options.map((o) => r`$${o.tex}$`), correctIdx),
    seconds: 40,
    hints: [r`Las leyes: el producto se convierte en suma, el cociente en resta y el exponente sale multiplicando. No hay ley para sumas ni restas dentro del logaritmo.`],
    solution: [
      step(
        r`Recuerda las tres leyes (con $x, y > 0$): ${options[correctIdx]!.why}`,
        r`\log_{b}(MN) = \log_{b}M + \log_{b}N, \quad \log_{b}\frac{M}{N} = \log_{b}M - \log_{b}N, \quad \log_{b}\left(M^{k}\right) = k\log_{b}M`,
      ),
      step(r`La igualdad verdadera es $${options[correctIdx]!.tex}$. Las otras fallan: ${others.map((o) => o.why).join(' ')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/leyes-logaritmos',

  lesson: {
    intro: r`Los logaritmos transforman las operaciones: un **producto** se vuelve **suma**, un **cociente** se vuelve **resta** y una **potencia** se vuelve **multiplicación**. Para $M, N > 0$ y $k$ real: $\log_{b}(MN) = \log_{b}M + \log_{b}N$, $\log_{b}\frac{M}{N} = \log_{b}M - \log_{b}N$ y $\log_{b}\left(M^{k}\right) = k\log_{b}M$. Sirven para desarrollar y combinar expresiones y para despejar exponentes.`,

    visual: {
      text: r`En la tabla, cada ley tiene su color: el \azul{producto} se convierte en una suma, el \rojo{cociente} en una resta y la \verde{potencia} en un factor.

$$\log_{b}(\azul{M \cdot N}) = \log_{b}M \azul{+} \log_{b}N \qquad \log_{b}\left(\rojo{\frac{M}{N}}\right) = \log_{b}M \rojo{-} \log_{b}N \qquad \log_{b}\left(M^{\verde{k}}\right) = \verde{k}\,\log_{b}M$$

En la gráfica de $y = \log_{2}(x)$, los puntos muestran la ley del producto: las alturas de \azul{$x = 4$} (valor $2$) y \rojo{$x = 8$} (valor $3$) **se suman** para dar la altura de \verde{$x = 32$} (valor $5$), porque $4 \cdot 8 = 32$.`,
      figures: [
        {
          figure: table({
            headers: [r`Ley`, r`Fórmula`, r`Ejemplo con $\log_{2}$`],
            rows: [
              [r`Producto`, r`$\log_{b}(MN) = \log_{b}M + \log_{b}N$`, r`$\log_{2}(4 \cdot 8) = 2 + 3 = 5$`],
              [r`Cociente`, r`$\log_{b}\frac{M}{N} = \log_{b}M - \log_{b}N$`, r`$\log_{2}\frac{32}{4} = 5 - 2 = 3$`],
              [r`Potencia`, r`$\log_{b}\left(M^{k}\right) = k\log_{b}M$`, r`$\log_{2}\left(4^{3}\right) = 3 \cdot 2 = 6$`],
            ],
            alt: `Tabla con las tres leyes de los logaritmos: producto, cociente y potencia, cada una con su fórmula y un ejemplo en base dos.`,
          }),
          caption: r`Las tres leyes valen para $M, N > 0$ y cualquier base válida.`,
        },
        {
          figure: graph({
            x: [0, 36],
            y: [-1, 6],
            fns: [{ expr: 'log_2(x)', color: 'gris' }],
            points: [
              { x: 4, y: 2, color: 'azul', label: r`(4, 2)` },
              { x: 8, y: 3, color: 'rojo', label: r`(8, 3)` },
              { x: 32, y: 5, color: 'verde', label: r`(32, 5)` },
            ],
            segments: [
              { from: [4, 0], to: [4, 2], color: 'azul', dashed: true },
              { from: [8, 0], to: [8, 3], color: 'rojo', dashed: true },
              { from: [32, 0], to: [32, 5], color: 'verde', dashed: true },
            ],
            alt: `Gráfica de logaritmo base dos con tres puntos marcados: cuatro coma dos, ocho coma tres y treinta y dos coma cinco, con segmentos punteados que muestran que las alturas dos más tres dan cinco.`,
          }),
          caption: r`$\log_{2}4 + \log_{2}8 = 2 + 3 = 5 = \log_{2}32 = \log_{2}(4 \cdot 8)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Los logaritmos tienen un superpoder: convierten operaciones difíciles en operaciones más fáciles. Multiplicar se vuelve sumar. Si multiplicas dos números dentro de un logaritmo, es lo mismo que sumar los logaritmos por separado. Es la ley del producto. ' +
        'Dividir se vuelve restar. El logaritmo de un cociente es el logaritmo de arriba menos el logaritmo de abajo. Es la ley del cociente. ' +
        'Y elevar a una potencia se vuelve multiplicar. Si lo de adentro está elevado a un exponente, ese exponente sale y se pone a multiplicar delante del logaritmo. Es la ley de la potencia. Una raíz cuenta como potencia: la raíz cuadrada es la potencia un medio. ' +
        'Pero cuidado con una trampa clásica. No existe ninguna ley para el logaritmo de una suma ni de una resta. El logaritmo de equis más ye no es la suma de los logaritmos. Y todas estas leyes funcionan solo cuando lo de adentro es positivo.',
      mnemonic: 'Producto, suma; cociente, resta; potencia, sale multiplicando.',
      selfTalk: '¿Por qué el logaritmo de una suma no se puede separar, pero el de un producto sí? Explícalo con un ejemplo en voz alta.',
    },

    reading: {
      text: r`**Leyes de los logaritmos.** Sean $b > 0$, $b \neq 1$, $M > 0$, $N > 0$ y $k$ un número real. Entonces:

1. **Producto:** $\log_{b}(MN) = \log_{b}M + \log_{b}N$.
2. **Cociente:** $\log_{b}\dfrac{M}{N} = \log_{b}M - \log_{b}N$.
3. **Potencia:** $\log_{b}\left(M^{k}\right) = k\log_{b}M$.

Se deducen de las leyes de los exponentes: si $M = b^{u}$ y $N = b^{v}$, entonces $MN = b^{u+v}$, $\frac{M}{N} = b^{u-v}$ y $M^{k} = b^{ku}$.

**Para desarrollar** $\log_{b}\left(\dfrac{x^{a}y}{z^{c}}\right)$: separa el cociente, luego el producto y por último baja los exponentes: $a\log_{b}x + \log_{b}y - c\log_{b}z$. Una raíz $\sqrt[n]{M}$ es la potencia $M^{1/n}$.

**Para combinar** una expresión en un solo logaritmo:

1. Sube cada coeficiente como exponente del argumento (ley de la potencia).
2. Los términos que se suman van multiplicando; los que se restan van dividiendo.

**Notas.**

- No existen leyes para $\log_{b}(M + N)$ ni para $\log_{b}(M - N)$; en general $\log_{b}(M + N) \neq \log_{b}M + \log_{b}N$.
- $\dfrac{\log_{b}M}{\log_{b}N} \neq \log_{b}\dfrac{M}{N}$ y $\left(\log_{b}M\right)^{k} \neq \log_{b}\left(M^{k}\right)$.
- Las leyes exigen argumentos positivos: $\log_{b}(x^{2}) = 2\log_{b}|x|$ si $x$ puede ser negativo.`,
      terms: [
        { term: 'Ley del producto', def: r`$\log_{b}(MN) = \log_{b}M + \log_{b}N$.` },
        { term: 'Ley del cociente', def: r`$\log_{b}\frac{M}{N} = \log_{b}M - \log_{b}N$.` },
        { term: 'Ley de la potencia', def: r`$\log_{b}\left(M^{k}\right) = k\log_{b}M$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración mueves $p$ y $q$ sobre la curva $y = \log_{2}(x)$. Los puntos \azul{azul} $(p, \log_{2}p)$ y \rojo{rojo} $(q, \log_{2}q)$ están fijos por tus valores; el \verde{verde} está en $x = pq$. 1) **Predice** la altura del punto verde antes de mirar el lector. 2) Con $p = 2$ y $q = 4$, suma a mano $\log_{2}p + \log_{2}q$ y compara con $\log_{2}(pq)$. 3) Busca otras tres parejas para las que la altura verde sea un entero. 4) ¿Qué ocurre con la suma de alturas cuando $p = 1$? ¿Por qué?`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: 1, max: 4, step: 0.5, value: 2 },
          { name: 'q', label: 'q', min: 1, max: 4, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [0, 17],
          y: [-1, 5],
          fns: [{ expr: 'log_2(x)', color: 'gris' }],
          points: [
            { x: 'p', y: 'ln(p)/ln(2)', color: 'azul' },
            { x: 'q', y: 'ln(q)/ln(2)', color: 'rojo' },
            { x: 'p*q', y: 'ln(p*q)/ln(2)', color: 'verde' },
          ],
          alt: `Gráfica de logaritmo base dos con tres puntos: uno en x igual a p, otro en x igual a q y otro en x igual a p por q.`,
        }),
        readouts: [
          { label: r`$\log_{2}p + \log_{2}q$`, expr: 'ln(p)/ln(2)+ln(q)/ln(2)', decimals: 3 },
          { label: r`$\log_{2}(pq)$`, expr: 'ln(p*q)/ln(2)', decimals: 3 },
          { label: r`$\log_{2}p - \log_{2}q$`, expr: 'ln(p)/ln(2)-ln(q)/ln(2)', decimals: 3 },
          { label: r`$\log_{2}(p/q)$`, expr: 'ln(p/q)/ln(2)', decimals: 3 },
        ],
        prompt: r`Compara los lectores: la suma de los logaritmos siempre coincide con el logaritmo del \verde{producto}, y la resta con el del cociente.`,
      },
    },

    formulas: [
      r`\log_{b}(MN) = \log_{b}M + \log_{b}N`,
      r`\log_{b}\frac{M}{N} = \log_{b}M - \log_{b}N`,
      r`\log_{b}\left(M^{k}\right) = k\log_{b}M`,
      r`M > 0,\ N > 0`,
    ],

    mistakes: [
      {
        wrong: r`$\log(x + y) = \log x + \log y$`,
        right: r`$\log(xy) = \log x + \log y$; para $\log(x + y)$ no hay ley`,
        why: r`La ley del producto convierte un **producto** en suma, pero una suma dentro del logaritmo no se puede separar.`,
      },
      {
        wrong: r`$\log\dfrac{x}{y} = \dfrac{\log x}{\log y}$`,
        right: r`$\log\dfrac{x}{y} = \log x - \log y$`,
        why: r`El cociente dentro del logaritmo se vuelve una **resta** de logaritmos, no un cociente de logaritmos.`,
      },
      {
        wrong: r`$\log_{2}\left(x^{3}\right) = \left(\log_{2}x\right)^{3}$`,
        right: r`$\log_{2}\left(x^{3}\right) = 3\log_{2}x$`,
        why: r`El exponente del argumento sale **multiplicando** al logaritmo; no eleva el logaritmo a esa potencia.`,
      },
    ],

    realWorld: r`Antes de las calculadoras, los logaritmos convertían multiplicaciones enormes en sumas con la regla de cálculo. Hoy permiten despejar exponentes y trabajar con escalas como el pH, los decibeles y la magnitud de sismos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'combinar':
        return combinar(rng, level);
      case 'evaluar':
        return evaluar(rng, level);
      case 'identificar':
        return identificar(rng, level);
      default:
        return desarrollar(rng, level);
    }
  },
});
