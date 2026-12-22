/**
 * Series de Maclaurin importantes: eˣ, sen x, cos x, ln(1 + x) y arctan x, y cómo obtener otras series
 * por sustitución, por multiplicación por una potencia y por multiplicación de series.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  BASE_KEYS, F, arrayTerms, argTex, baseCoef, baseEx, basePower, baseTex, baseTexU, fact, mulTrunc, numAns,
  rawSeriesTex, rawTermTex, seriesArray, seriesTerms, taylorOracleOk, termsEx, termsTex, validity,
  type BaseKey,
} from './_series-potencias-b';

const VARIANTS = ['sustitucion', 'producto-series', 'coeficiente', 'intervalo'] as const;
type Variant = (typeof VARIANTS)[number];

const LE = r`\le`;
const pw = (b: string, n: number): string => (n === 1 ? b : `${b}^{${n}}`);
const monoTex = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: sustitución (y multiplicación por una potencia)                */
/* -------------------------------------------------------------------------- */

function sustitucion(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const key = rng.pick(BASE_KEYS);
    let m: number;
    let a: Frac;
    let s = 0;
    if (level === 1) {
      m = rng.pick([1, 1, 2]);
      a = F(rng.pick([1, -1, 2, -2]));
    } else if (level === 2) {
      m = rng.pick([1, 2, 3]);
      a = F(rng.pick([1, -1, 2, -2, 3, -3]));
      if (rng.bool(0.3)) s = rng.pick([1, 2]);
    } else {
      m = rng.pick([1, 2, 3]);
      a = rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(-1, 3), F(2, 3), F(-2, 3), F(3, 2), F(2), F(-2)]);
      if (rng.bool(0.6)) s = rng.pick([1, 2, 3]);
    }
    if (a.equals(1) && m === 1 && s === 0) continue;
    const terms = seriesTerms(key, a, m, 3, s);
    const last = terms[2].k;
    if (last > 12) continue;
    if (!taylorOracleOk(`${s > 0 ? `x^${s}*` : ''}${baseEx(key, a, m)}`, last)) continue;
    const base = seriesTerms(key, a, m, 3, 0);
    const fx = `${s > 0 ? `${monoTex(s)}\\,` : ''}${baseTex(key, a, m)}`;
    const fxEx = `${s > 0 ? `x^${s}*` : ''}${baseEx(key, a, m)}`;
    const uTex = argTex(a, m);
    const lastTerm = terms[2];
    const traps: NonNullable<Problem['traps']> = [];
    // Error 1: no elevar el coeficiente a la potencia.
    const wrongCoef = seriesTerms(key, a, m, 3, s).map((t) => ({ c: baseCoef(key, t.p).mul(a), k: t.k }));
    const wrongCoefStr = termsEx(wrongCoef);
    if (!a.equals(1) && wrongCoefStr !== termsEx(terms)) {
      traps.push({
        answer: wrongCoefStr,
        message: r`Al sustituir $u = ${uTex}$, el coeficiente también se eleva a la potencia: $(${uTex})^{p}$ lleva $a^{p}$, no solo $a$.`,
      });
    }
    // Error 2: no multiplicar el exponente.
    if (m > 1) {
      const wrongExp = termsEx(seriesTerms(key, a, m, 3, s).map((t) => ({ c: t.c, k: s + t.p })));
      if (wrongExp !== termsEx(terms)) {
        traps.push({
          answer: wrongExp,
          message: r`Al elevar $x^{${m}}$ a la potencia $p$ los exponentes se multiplican: $(x^{${m}})^{p} = x^{${m}p}$.`,
        });
      }
    }
    const expDegrees = terms.map((t) => t.k).join(', ');
    const steps = [
      step(
        r`Parte de la serie de Maclaurin conocida de $${baseTexU(key)}$, escrita con la variable $u$.`,
        r`${baseTexU(key)} = ${rawSeriesTex(key, 'u', 4)} + \cdots`,
      ),
      step(
        r`Sustituye $u$ por $${uTex}$ en cada término. Los paréntesis son importantes: todo el argumento se eleva a la potencia.`,
        r`${baseTex(key, a, m)} = ${rawSeriesTex(key, uTex, 3)} + \cdots`,
      ),
      step(
        r`Calcula las potencias: los exponentes se multiplican y el coeficiente se eleva a la misma potencia.`,
        r`${baseTex(key, a, m)} = ${termsTex(base)} + \cdots`,
        {
          prompt: r`¿Cuál es el coeficiente del término de $x^{${base[2].k}}$?`,
          answer: numAns(base[2].c),
        },
      ),
    ];
    if (s > 0) {
      steps.push(
        step(
          r`Multiplica por $${monoTex(s)}$: a cada exponente se le suma ${s}.`,
          r`f(x) = ${monoTex(s)} \left(${termsTex(base)} + \cdots\right) = ${termsTex(terms)} + \cdots`,
        ),
      );
    }
    steps.push(step(r`Los primeros tres términos distintos de cero son los de grado ${expDegrees.replace(/, (\d+)$/, ' y $1')}.`, r`${termsTex(terms)}`));
    return {
      variant: 'sustitucion',
      statement: r`Parte de la serie de Maclaurin de $${baseTexU(key)}$ y escribe los primeros tres términos distintos de cero de la serie de $f(x) = ${fx}$. Simplifica cada coeficiente.`,
      answer: ans.expr(termsEx(terms), { form: 'expanded' }),
      oracle: { kind: 'taylor', f: fxEx, at: 0, degree: lastTerm.k },
      solution: steps,
      hints: [
        r`En la serie de $${baseTexU(key)}$ cambia cada $u$ por $${uTex}$. Por ejemplo, $(${uTex})^{2} = ${fmt.coef(a.pow(2), monoTex(2 * m))}$.`,
        s > 0
          ? r`Los exponentes de los tres términos son ${expDegrees.replace(/, (\d+)$/, ' y $1')}: el factor $${monoTex(s)}$ suma ${s} a cada exponente.`
          : r`Los exponentes de los tres términos son ${expDegrees.replace(/, (\d+)$/, ' y $1')}.`,
      ],
      traps,
      seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    };
  }
  throw new Error('sustitucion: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: producto de dos series                                         */
/* -------------------------------------------------------------------------- */

function productoSeries(rng: Rng, level: Level): Problem {
  const maxD = level === 1 ? 3 : level === 2 ? 4 : 5;
  for (let i = 0; i < 300; i++) {
    const [k1, k2] = rng.pickN(BASE_KEYS, 2) as [BaseKey, BaseKey];
    const a1 = level === 1 ? F(1) : F(rng.pick([1, 1, -1, 2]));
    const a2 =
      level === 1 ? F(rng.pick([1, 1, -1])) : level === 2 ? F(rng.pick([1, -1, 2, -2])) : rng.pick([F(1, 2), F(-1, 2), F(2), F(-2), F(-1), F(1)]);
    // Menor grado D ≥ 3 con al menos tres términos distintos de cero.
    let D = 0;
    let prod: Frac[] = [];
    for (let d = 3; d <= maxD; d++) {
      const A = seriesArray(k1, a1, 1, d);
      const B = seriesArray(k2, a2, 1, d);
      const P = mulTrunc(A, B, d);
      if (arrayTerms(P).length >= 3) {
        D = d;
        prod = P;
        break;
      }
    }
    if (D === 0) continue;
    const A = seriesArray(k1, a1, 1, D);
    const B = seriesArray(k2, a2, 1, D);
    const terms = arrayTerms(prod);
    if (!taylorOracleOk(`(${baseEx(k1, a1, 1)})*(${baseEx(k2, a2, 1)})`, D)) continue;
    const f1 = baseTex(k1, a1, 1);
    const f2 = baseTex(k2, a2, 1);
    const fx = r`${f1}\cdot ${f2}`;
    // Coeficiente que se pregunta: el último grado con al menos dos contribuciones y resultado distinto de 0.
    let dAsk = D;
    for (let d = D; d >= 2; d--) {
      let n = 0;
      for (let j = 0; j <= d; j++) if (!A[j].isZero() && !B[d - j].isZero()) n++;
      if (n >= 2 && !prod[d].isZero()) {
        dAsk = d;
        break;
      }
    }
    // Líneas de agrupación por grado.
    const lines: string[] = [];
    for (let d = 0; d <= D; d++) {
      const parts: string[] = [];
      for (let j = 0; j <= d; j++) {
        if (!A[j].isZero() && !B[d - j].isZero()) parts.push(r`${fmt.paren(A[j])}\cdot ${fmt.paren(B[d - j])}`);
      }
      if (parts.length === 0) continue;
      lines.push(r`& x^{${d}}:\quad ${parts.join(' + ')} = ${fmt.num(prod[d])}`.replace('x^{0}', r`\text{const.}`).replace('x^{1}', 'x'));
    }
    const hada = A.map((c, k) => ({ c: c.mul(B[k]), k })).filter((t) => !t.c.isZero());
    const traps: NonNullable<Problem['traps']> = [];
    const hadaStr = termsEx(hada);
    if (hada.length > 0 && hadaStr !== termsEx(terms)) {
      traps.push({
        answer: hadaStr,
        message: r`Multiplicaste solo los coeficientes del mismo grado. Al multiplicar series, cada término del primer factor se multiplica por cada término del segundo, y se juntan los que dan la misma potencia.`,
      });
    }
    return {
      variant: 'producto-series',
      statement: r`Multiplica las series de Maclaurin de los dos factores para escribir los términos hasta $x^{${D}}$ (incluido) de la serie de $f(x) = ${fx}$.`,
      answer: ans.expr(termsEx(terms), { form: 'expanded' }),
      oracle: { kind: 'taylor', f: `(${baseEx(k1, a1, 1)})*(${baseEx(k2, a2, 1)})`, at: 0, degree: D },
      solution: [
        step(
          r`Escribe la serie de cada factor hasta el grado ${D}; los términos de mayor grado no pueden influir en el resultado.`,
          r`\begin{aligned} ${f1} &= ${termsTex(arrayTerms(A))} + \cdots \\ ${f2} &= ${termsTex(arrayTerms(B))} + \cdots \end{aligned}`,
        ),
        step(
          r`Multiplica como si fueran polinomios y agrupa por potencias de $x$: el coeficiente de $x^{n}$ es la suma de los productos de coeficientes cuyos exponentes suman $n$.`,
          r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`,
          {
            prompt: r`¿Cuál es el coeficiente de $x^{${dAsk}}$ en el producto?`,
            answer: numAns(prod[dAsk]),
          },
        ),
        step(r`Junta los resultados, sin los términos de grado mayor que ${D}.`, r`f(x) = ${termsTex(terms)} + \cdots`),
      ],
      hints: [
        r`Escribe cada serie hasta $x^{${D}}$ y multiplícalas como polinomios. No necesitas potencias mayores que ${D}.`,
        r`El coeficiente de $x^{2}$ es $a_0b_2 + a_1b_1 + a_2b_0$, donde $a_i$ y $b_j$ son los coeficientes de cada factor.`,
      ],
      traps,
      seconds: level === 1 ? 150 : level === 2 ? 210 : 280,
    };
  }
  throw new Error('producto-series: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: coeficiente de una potencia y derivadas en 0                   */
/* -------------------------------------------------------------------------- */

function coeficiente(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const key = rng.pick(BASE_KEYS);
    const kind: 'coef' | 'deriv' = level === 1 ? 'coef' : level === 2 ? (rng.bool(0.5) ? 'deriv' : 'coef') : rng.bool(0.7) ? 'deriv' : 'coef';
    let m: number;
    let a: Frac;
    let s = 0;
    if (level === 1) {
      m = rng.pick([1, 2]);
      a = F(rng.pick([1, -1, 2]));
    } else if (level === 2) {
      m = rng.pick([1, 2, 3]);
      a = F(rng.pick([1, -1, 2, -2, 3]));
    } else {
      m = rng.pick([1, 2, 3]);
      a = kind === 'deriv' ? F(rng.pick([2, -2, 3, -3, 1, -1])) : rng.pick([F(1, 2), F(-1, 2), F(1, 3), F(2), F(-3), F(-1, 3)]);
      if (rng.bool(0.5)) s = rng.pick([1, 2]);
    }
    const idx = rng.int(1, 3);
    const p = basePower(key, idx);
    const P = s + m * p;
    const maxP = level === 1 ? 6 : level === 2 ? 9 : 12;
    if (P < 2 || P > maxP) continue;
    if (a.equals(1) && m === 1 && s === 0 && level > 1) continue;
    const c = baseCoef(key, p).mul(a.pow(p));
    const value = c.mul(fact(P));
    if (kind === 'deriv' && !value.isInt()) continue;
    const fx = `${s > 0 ? `${monoTex(s)}\\,` : ''}${baseTex(key, a, m)}`;
    const fxEx = `${s > 0 ? `x^${s}*` : ''}${baseEx(key, a, m)}`;
    const uTex = argTex(a, m);
    const termRaw = rawTermTex(key, p, uTex);
    const mp = m === 1 ? `${p}` : `${m}\\cdot ${p}`;
    const expoTex = s > 0 ? `${s} + ${mp}` : mp;
    const trapStr = kind === 'deriv' ? c.toExpr() : baseCoef(key, p).mul(a).toExpr();
    const traps: NonNullable<Problem['traps']> = [];
    const correct = kind === 'deriv' ? value : c;
    if (F(Frac.from(trapStr)).sub(correct).abs().toNumber() > 1e-12) {
      traps.push({
        answer: trapStr,
        message:
          kind === 'deriv'
            ? r`Ese es el coeficiente de $x^{${P}}$ en la serie, no la derivada. El coeficiente es $\frac{f^{(${P})}(0)}{${P}!}$, así que hay que multiplicar por $${P}!$.`
            : r`Te falta elevar el coeficiente de $u = ${uTex}$ a la potencia ${p}: el término en $${pw('u', p)}$ lleva $${pw('a', p)}$.`,
      });
    }
    const steps = [
      step(r`Recuerda la serie de $${baseTexU(key)}$ y localiza la potencia de $u$ que produce $x^{${P}}$.`, r`${baseTexU(key)} = ${rawSeriesTex(key, 'u', 4)} + \cdots`),
      step(
        r`Con $u = ${uTex}$${s > 0 ? r` y el factor $${monoTex(s)}$` : ''}, el término en $${pw('u', p)}$ da la potencia $${expoTex === `${P}` ? monoTex(P) : `x^{${expoTex}} = ${monoTex(P)}`}$. Sustituye y simplifica.`,
        r`${s > 0 ? r`${monoTex(s)} \cdot ` : ''}${s > 0 && termRaw.startsWith('-') ? `(${termRaw})` : termRaw} = ${fmt.coef(c, monoTex(P))}`,
        { prompt: r`¿Cuál es el coeficiente de $x^{${P}}$?`, answer: numAns(c) },
      ),
    ];
    if (kind === 'deriv') {
      steps.push(
        step(
          r`En una serie de Maclaurin el coeficiente de $x^{n}$ es $\frac{f^{(n)}(0)}{n!}$. Despeja la derivada.`,
          r`f^{(${P})}(0) = ${P}! \cdot ${fmt.paren(c)} = ${fmt.num(value)}`,
        ),
      );
    } else {
      steps.push(step(r`Ese es el coeficiente que se pedía.`, r`${fmt.num(c)}`));
    }
    return {
      variant: 'coeficiente',
      statement:
        kind === 'deriv'
          ? r`Usa la serie de Maclaurin de $${baseTexU(key)}$ para calcular $f^{(${P})}(0)$, si $f(x) = ${fx}$.`
          : r`Usa la serie de Maclaurin de $${baseTexU(key)}$ para hallar el coeficiente de $x^{${P}}$ en la serie de $f(x) = ${fx}$. Escríbelo como entero o como fracción simplificada.`,
      answer: numAns(kind === 'deriv' ? value : c),
      oracle: kind === 'deriv' && P <= 3 ? { kind: 'derivative', f: fxEx, at: 0, order: P as 1 | 2 | 3 } : undefined,
      solution: steps,
      hints: [
        r`El término en $${monoTex(P)}$ sale del término con $${pw('u', p)}$, porque $u = ${uTex}$${s > 0 ? r` y se multiplica por $${monoTex(s)}$` : ''}.`,
        kind === 'deriv'
          ? r`Coeficiente de $x^{n}$ $= \frac{f^{(n)}(0)}{n!}$. Primero halla el coeficiente de $x^{${P}}$.`
          : r`Escribe el término con $${pw('u', p)}$ de la serie y reemplaza $u$ por $${uTex}$.`,
      ],
      traps,
      seconds: level === 1 ? 90 : level === 2 ? 120 : 170,
    };
  }
  throw new Error('coeficiente: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: intervalo de validez de la serie                               */
/* -------------------------------------------------------------------------- */

function intervalo(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const key: BaseKey = rng.bool(level === 1 ? 0.1 : 0.12) ? rng.pick(['exp', 'sen', 'cos'] as BaseKey[]) : rng.pick(['ln', 'ln', 'atan'] as BaseKey[]);
    let m: number;
    let a: Frac;
    if (level === 1) {
      m = 1;
      a = F(rng.pick([1, -1, 2, -2, 3]));
    } else if (level === 2) {
      m = rng.pick([1, 1, 2]);
      const d = rng.pick([1, 2, 3]);
      a = F(rng.pick([1, -1]) * d ** m);
    } else {
      m = rng.pick([1, 2]);
      const d = rng.pick([2, 3, 4]);
      const sgn = rng.pick([1, -1]);
      a = rng.bool() ? F(sgn, d ** m) : F(sgn * d ** m);
    }
    if ((key === 'atan' || key === 'ln') && m === 1 && a.equals(1)) continue;
    const v = validity(key, a, m);
    const fx = baseTex(key, a, m);
    const uTex = argTex(a, m);
    const answer = v.all ? 'R' : ex.interval(v.r.neg(), v.r, v.loClosed, v.hiClosed);
    const traps: NonNullable<Problem['traps']> = [];
    let steps;
    if (v.all) {
      traps.push({ answer: '(-1, 1)', message: r`Esa serie converge para todo $x$: la serie de $${baseTexU(key)}$ vale para cualquier $u$, así que cualquier sustitución de $u$ también.` });
      steps = [
        step(r`La serie de Maclaurin de $${baseTexU(key)}$ converge a la función para **todo** número real $u$ (su radio de convergencia es infinito).`),
        step(r`Al sustituir $u = ${uTex}$, $u$ toma valores reales cualesquiera cuando $x$ recorre $\R$, así que no se impone ninguna restricción sobre $x$.`, r`x \in (-\infty, \infty)`),
      ];
    } else {
      const lo = fmt.num(v.r.neg());
      const hi = fmt.num(v.r);
      const cond = key === 'ln' ? r`-1 < u \le 1` : r`-1 \le u \le 1`;
      const ineqU = key === 'ln' ? r`-1 < ${uTex} \le 1` : r`-1 \le ${uTex} \le 1`;
      const solved = r`${lo} ${v.loClosed ? LE : '<'} x ${v.hiClosed ? LE : '<'} ${hi}`;
      let endNote: string;
      if (key === 'atan') {
        endNote = r`Para $u = 1$ y para $u = -1$ la serie del arco tangente converge (es alternante y sus términos tienden a cero), así que los dos extremos se incluyen: $x = ${lo}$ y $x = ${hi}$.`;
      } else if (m === 1 && a.sign() > 0) {
        endNote = r`El extremo $u = 1$ corresponde a $x = ${hi}$ y la serie converge ahí (serie armónica alternante): se incluye. El extremo $u = -1$ corresponde a $x = ${lo}$ y ahí la serie es $-\sum \frac{1}{n}$, que diverge: se excluye.`;
      } else if (m === 1) {
        endNote = r`Como $a$ es negativo, el orden se invierte. El extremo $u = 1$ corresponde a $x = ${lo}$ y la serie converge ahí (armónica alternante): se incluye. El extremo $u = -1$ corresponde a $x = ${hi}$ y ahí diverge (armónica): se excluye.`;
      } else if (a.sign() > 0) {
        endNote = r`Como $x^{2} \ge 0$, aquí $u \ge 0$ y el límite inferior $u > -1$ se cumple siempre. El extremo $u = 1$ corresponde a $x = \pm ${hi}$ y ahí la serie converge (armónica alternante): se incluyen ambos.`;
      } else {
        endNote = r`Como $x^{2} \ge 0$, aquí $u \le 0$ y el límite superior $u \le 1$ se cumple siempre. El extremo $u = -1$ corresponde a $x = \pm ${hi}$ y ahí la serie diverge (armónica): se excluyen ambos.`;
      }
      const wrongClosed = ex.interval(v.r.neg(), v.r, true, true);
      const wrongOpen = ex.interval(v.r.neg(), v.r, false, false);
      const wrongFlip = ex.interval(v.r.neg(), v.r, !v.loClosed, !v.hiClosed);
      if (key === 'ln' && wrongClosed !== answer) {
        traps.push({ answer: wrongClosed, message: r`Revisa los extremos: la serie de $\ln(1 + u)$ diverge en $u = -1$ (se vuelve $-\sum \frac{1}{n}$), así que ese extremo no se incluye.` });
      }
      if (key === 'atan' && wrongOpen !== answer) {
        traps.push({ answer: wrongOpen, message: r`En los extremos $u = \pm 1$ la serie de $\arctan u$ sí converge (prueba de la serie alternante), así que los extremos se incluyen.` });
      }
      if (key === 'ln' && m === 1 && wrongFlip !== answer) {
        traps.push({ answer: wrongFlip, message: r`Cuando $a$ es negativo, multiplicar la desigualdad por $a$ la invierte: el extremo que se incluye pasa al otro lado.` });
      }
      steps = [
        step(r`La serie de $${baseTexU(key)}$ es válida cuando $u$ cumple:`, cond),
        step(r`Sustituye $u = ${uTex}$ y despeja $x$${a.sign() < 0 ? ' (al dividir entre un número negativo, las desigualdades se invierten)' : ''}.`, ineqU, {
          prompt: r`¿Cuál es el valor positivo de $x$ en el extremo del intervalo?`,
          answer: numAns(v.r),
        }),
        step(endNote, solved),
        step(r`Escribe el resultado como intervalo.`, fmt.interval(v.r.neg(), v.r, v.loClosed, v.hiClosed)),
      ];
    }
    let oracle: Problem['oracle'];
    if (m === 1 && key === 'ln') oracle = { kind: 'power-series', coef: `(-1)^(n+1)*(${a.toExpr()})^n/n`, center: 0, from: 1 };
    return {
      variant: 'intervalo',
      statement: r`La serie de Maclaurin de $f(x) = ${fx}$ se obtiene sustituyendo en la de $${baseTexU(key)}$. ¿Para qué valores de $x$ es válida esa serie? Responde con un intervalo.`,
      answer: ans.interval(answer),
      oracle,
      solution: steps,
      hints: [
        v.all
          ? r`Recuerda para qué valores de $u$ es válida la serie de $${baseTexU(key)}$.`
          : r`Escribe la condición sobre $u$ y sustituye $u = ${uTex}$. Después revisa por separado cada extremo.`,
        v.all ? r`Si la serie base converge para todo $u$, ¿importa qué expresión pongas en su lugar?` : r`Los extremos del intervalo se incluyen solo si la serie base converge en el valor correspondiente de $u$.`,
      ],
      traps,
      seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    };
  }
  throw new Error('intervalo: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'series-potencias/series-conocidas',

  lesson: {
    intro: r`Hay cinco series de Maclaurin que conviene conocer de memoria: las de $e^{x}$, $\sen x$, $\cos x$, $\ln(1+x)$ y $\arctan x$. Con ellas ya no tienes que derivar una y otra vez: sustituyes $x$ por otra expresión, multiplicas por una potencia de $x$ o multiplicas dos series, y obtienes la serie de funciones nuevas en pocos pasos.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sen x$. Cada polinomio que se forma con los primeros términos de su serie se pega más a ella cerca del origen: \rojo{$x$}, luego \verde{$x - \frac{x^{3}}{3!}$} y luego \naranja{$x - \frac{x^{3}}{3!} + \frac{x^{5}}{5!}$}. Agregar términos amplía la zona donde el polinomio imita a la función.

La tabla reúne las cinco series. Fíjate en el patrón: $e^{x}$ usa todas las potencias, $\sen x$ solo las impares, $\cos x$ solo las pares, y las dos últimas dividen entre el exponente en lugar de un factorial. En la tercera figura, $\ln(1+x)$ solo coincide con sus polinomios mientras $-1 < x \le 1$; después de la recta \morado{$x = 1$} los polinomios se separan de la curva.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-2.5, 2.5],
            fns: [
              { expr: 'sin(x)', color: 'azul', label: r`\sen x` },
              { expr: 'x', color: 'rojo' },
              { expr: 'x - x^3/6', color: 'verde' },
              { expr: 'x - x^3/6 + x^5/120', color: 'naranja' },
            ],
            alt: 'La curva azul del seno y tres polinomios: una recta roja, una cúbica verde y una de quinto grado naranja, que se pegan cada vez más a la curva cerca del origen.',
          }),
          caption: r`Los polinomios \rojo{de grado 1}, \verde{de grado 3} y \naranja{de grado 5} imitan a \azul{$\sen x$} en una zona cada vez más grande.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Serie de Maclaurin`, r`Válida para`],
            rows: [
              [r`$e^{x}$`, r`$1 + x + \frac{x^{2}}{2!} + \frac{x^{3}}{3!} + \cdots$`, r`todo $x$`],
              [r`$\sen x$`, r`$x - \frac{x^{3}}{3!} + \frac{x^{5}}{5!} - \cdots$`, r`todo $x$`],
              [r`$\cos x$`, r`$1 - \frac{x^{2}}{2!} + \frac{x^{4}}{4!} - \cdots$`, r`todo $x$`],
              [r`$\ln(1+x)$`, r`$x - \frac{x^{2}}{2} + \frac{x^{3}}{3} - \cdots$`, r`$-1 < x \le 1$`],
              [r`$\arctan x$`, r`$x - \frac{x^{3}}{3} + \frac{x^{5}}{5} - \cdots$`, r`$-1 \le x \le 1$`],
            ],
            alt: 'Tabla con las series de Maclaurin de la exponencial, el seno, el coseno, el logaritmo natural de uno más x y el arco tangente, junto con los valores de x donde cada una es válida.',
          }),
          caption: r`Las cinco series y su zona de validez. Solo las dos últimas tienen restricciones.`,
        },
        {
          figure: graph({
            x: [-1.2, 2.5],
            y: [-3, 3],
            fns: [
              { expr: 'ln(1 + x)', color: 'azul', label: r`\ln(1+x)` },
              { expr: 'x - x^2/2 + x^3/3', color: 'rojo' },
              { expr: 'x - x^2/2 + x^3/3 - x^4/4 + x^5/5', color: 'naranja' },
            ],
            vlines: [{ at: 1, color: 'morado', dashed: true, label: r`x = 1` }],
            alt: 'La curva azul del logaritmo natural de uno más x y dos polinomios, uno rojo de grado 3 y uno naranja de grado 5. Los polinomios se pegan a la curva a la izquierda de la recta punteada morada en x igual a uno y se separan de ella a la derecha.',
          }),
          caption: r`Más allá de \morado{$x = 1$}, los polinomios \rojo{rojo} y \naranja{naranja} se alejan de \azul{$\ln(1+x)$}: la serie ya no la representa.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en cinco series como en cinco herramientas de una caja. La primera es la de e elevado a equis: uno, más equis, más equis al cuadrado entre dos, más equis al cubo entre seis, y así, dividiendo siempre entre el factorial del exponente. ' +
        'El seno solo usa potencias impares, y los signos se alternan: equis, menos equis al cubo entre seis, más equis a la quinta entre ciento veinte. El coseno es su pareja: potencias pares, empieza en uno y también alterna. ' +
        'El logaritmo natural de uno más equis usa todas las potencias, cada una dividida entre su exponente, con signos alternados. El arco tangente se parece al seno, pero divide entre el número impar, sin factorial. ' +
        'El truco es que, donde ves equis, puedes poner otra expresión. Para e elevado a menos dos equis, cambias cada equis por menos dos equis, y recuerda elevar al cuadrado o al cubo también el menos dos. ' +
        'Para multiplicar por una potencia de equis, solo sumas ese exponente a todos los términos.',
      mnemonic: 'Donde diga equis, pon la expresión completa entre paréntesis; el coeficiente también se eleva.',
      selfTalk: 'Explica en voz alta cómo obtendrías la serie del seno de equis al cuadrado a partir de la del seno, y qué cambia en los exponentes.',
    },

    reading: {
      text: r`**Definición.** Una serie de Maclaurin es la serie de Taylor centrada en $0$: $f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(0)}{n!}\,x^{n}$. Cinco de ellas se usan constantemente:

$$e^{x} = \sum_{n=0}^{\infty} \frac{x^{n}}{n!}, \qquad \sen x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n+1}}{(2n+1)!}, \qquad \cos x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n}}{(2n)!}$$

$$\ln(1+x) = \sum_{n=1}^{\infty} \frac{(-1)^{n+1} x^{n}}{n} \ (-1 < x \le 1), \qquad \arctan x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n+1}}{2n+1} \ (-1 \le x \le 1).$$

Las tres primeras son válidas para todo $x$ real.

**Procedimiento para obtener otras series.**

1. *Sustitución.* Para $f(x) = g(a x^{m})$, donde $g$ es una de las cinco funciones, reemplaza $u$ por $a x^{m}$ en la serie de $g(u)$. Cada término $u^{p}$ se convierte en $a^{p} x^{mp}$.
2. *Multiplicación por una potencia.* La serie de $x^{s} f(x)$ se obtiene sumando $s$ a todos los exponentes de la serie de $f$.
3. *Multiplicación de series.* Si $f = \sum a_n x^{n}$ y $g = \sum b_n x^{n}$, entonces $fg = \sum c_n x^{n}$ con $c_n = a_0 b_n + a_1 b_{n-1} + \cdots + a_n b_0$.
4. *Validez.* La serie obtenida por sustitución vale cuando $u = a x^{m}$ está en la zona de validez de la serie base. Un producto vale donde valen ambos factores.

**Notas.**

- El coeficiente de $x^{n}$ en la serie de Maclaurin de $f$ es $\frac{f^{(n)}(0)}{n!}$; por eso $f^{(n)}(0) = n!\cdot c_n$. Así se calculan derivadas de orden alto sin derivar.
- Para $\sen$ y $\arctan$ solo aparecen potencias impares de $u$; para $\cos$, solo pares.
- En $\ln(1+u)$, el extremo $u = 1$ converge y $u = -1$ diverge; en $\arctan u$ convergen los dos extremos.
- $\sen(x^{2})$ no es $(\sen x)^{2}$: no se pueden intercambiar la sustitución y el cuadrado.`,
      terms: [
        { term: 'Serie de Maclaurin', def: r`Serie de Taylor de una función centrada en $0$.` },
        { term: 'Sustitución', def: r`Reemplazar $u$ por una expresión en $x$ en una serie conocida para obtener la de una función compuesta.` },
        { term: 'Producto de Cauchy', def: r`Fórmula $c_n = \sum_{k=0}^{n} a_k b_{n-k}$ para los coeficientes del producto de dos series.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración con la función $\sen(ax)$ (azul) y su polinomio de grado 5 (rojo). 1) **Predice**: si pones $a = 2$, ¿qué coeficiente tendrá el término de $x^{3}$? Compruébalo con la lectura. 2) Mueve $a$ y busca hasta dónde se pegan las dos curvas; ¿la zona crece o se encoge al aumentar $a$? 3) Con lápiz, escribe la serie de $\sen(2x)$ a partir de la de $\sen u$ cambiando $u$ por $2x$ y compara los coeficientes de $x$, $x^{3}$ y $x^{5}$ con los de la lectura. ¿Por qué el coeficiente de $x^{3}$ cambió por un factor de $a^{3}$ y no de $a$?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 1 }],
        graph: graph({
          x: [-6, 6],
          y: [-3, 3],
          fns: [
            { expr: 'sin(a*x)', color: 'azul' },
            { expr: 'a*x - (a*x)^3/6 + (a*x)^5/120', color: 'rojo' },
          ],
          alt: 'La curva azul del seno de a por x y, en rojo, su polinomio de grado cinco, que se pega a la curva cerca del origen.',
        }),
        readouts: [
          { label: r`Coeficiente de $x$`, expr: 'a', decimals: 2 },
          { label: r`Coeficiente de $x^{3}$`, expr: '-a^3/6', decimals: 3 },
          { label: r`Coeficiente de $x^{5}$`, expr: 'a^5/120', decimals: 4 },
        ],
        prompt: r`Compara la curva \azul{azul} con el polinomio \rojo{rojo}. Al aumentar $a$, los coeficientes crecen como $a$, $a^{3}$ y $a^{5}$.`,
      },
    },

    formulas: [
      r`e^{x} = \sum_{n=0}^{\infty} \frac{x^{n}}{n!}`,
      r`\sen x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n+1}}{(2n+1)!}`,
      r`\cos x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n}}{(2n)!}`,
      r`\ln(1+x) = \sum_{n=1}^{\infty} \frac{(-1)^{n+1} x^{n}}{n}, \quad -1 < x \le 1`,
      r`\arctan x = \sum_{n=0}^{\infty} \frac{(-1)^{n} x^{2n+1}}{2n+1}, \quad -1 \le x \le 1`,
    ],

    mistakes: [
      {
        wrong: r`$e^{2x} = 1 + 2x + \frac{x^{2}}{2} + \cdots$`,
        right: r`$e^{2x} = 1 + 2x + \frac{(2x)^{2}}{2!} + \cdots = 1 + 2x + 2x^{2} + \cdots$`,
        why: r`Se sustituyó $u$ solo en el primer término. Escribe cada $u$ de la serie base entre paréntesis y reemplázalo por la expresión completa; el coeficiente también se eleva a la potencia.`,
      },
      {
        wrong: r`$\sen(x^{2}) = x^{2} - \frac{x^{3}}{3!} + \cdots$`,
        right: r`$\sen(x^{2}) = x^{2} - \frac{(x^{2})^{3}}{3!} + \cdots = x^{2} - \frac{x^{6}}{6} + \cdots$`,
        why: r`El exponente 3 de la serie del seno se aplica a todo $u = x^{2}$, y $(x^{2})^{3} = x^{6}$: los exponentes se multiplican, no se copian.`,
      },
      {
        wrong: r`La serie de $\ln(1+x)$ es válida para todo $x$.`,
        right: r`Solo para $-1 < x \le 1$.`,
        why: r`A diferencia de $e^{x}$, $\sen x$ y $\cos x$, la serie de $\ln(1+x)$ tiene radio de convergencia $1$. Fuera de ese intervalo diverge, aunque la función sí esté definida.`,
      },
    ],

    realWorld: r`Las calculadoras y las computadoras calculan $e^{x}$, $\sen x$ y $\cos x$ sumando los primeros términos de estas series, y en física se usa $\sen\theta \approx \theta$ para péndulos de ángulos pequeños.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'producto-series':
        return productoSeries(rng, level);
      case 'coeficiente':
        return coeficiente(rng, level);
      case 'intervalo':
        return intervalo(rng, level);
      default:
        return sustitucion(rng, level);
    }
  },
});
