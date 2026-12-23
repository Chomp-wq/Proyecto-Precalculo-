/**
 * Números críticos: puntos c del dominio donde f′(c) = 0 o f′(c) no existe.
 * (Solo se hallan; clasificarlos como máximos o mínimos es el tema siguiente.)
 */
import { defineTopic, r, ans, step, fmt, graph, Poly } from '@/content/kit';
import type { Level, Problem, Rng, StudentAnswer } from '@/core/types';
import { facLatex, facOne, randomCubic, randomQuartic, polyFromDeriv, randomRat, ratDTex, ratEx, ratTex, solveFactor } from './_analisis-funciones-a';

const VARIANTS = ['polinomio', 'racional', 'potencia', 'no-derivable'] as const;
type Variant = (typeof VARIANTS)[number];

const L = (level: Level): 1 | 2 | 3 => level;
const listEq = (xs: number[]): string => xs.map((v) => `x = ${fmt.num(v)}`).join(r`,\ `);
const par = (s: string): string => (s === 'x' ? s : `\\left(${s}\\right)`);
const sameSet = (a: number[], b: number[]): boolean => a.length === b.length && [...a].sort((p, q) => p - q).every((v, i) => v === [...b].sort((p, q) => p - q)[i]);
const csv = (xs: (number | string)[]): string => xs.join(', ');

const noneNote = (level: Level): string => (level === 3 ? ' Si no tiene ninguno, indica que no tiene solución.' : '');
const lead = (level: Level, fx: string): string =>
  r`Halla los números críticos de $f(x) = ${fx}$. Escribe los valores de $x$ separados por comas.${noneNote(level)}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomios                                                     */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  // Caso sin números críticos (solo nivel 3): f′ = 3a·x² + b no tiene raíces reales.
  if (level === 3 && rng.bool(0.2)) {
    const a = rng.pick([1, 2, -1, -2]);
    const b = Math.sign(a) * rng.int(1, 6);
    const c = rng.int(-5, 5);
    const f = Poly.of(a, 0, b, c);
    const df = f.deriv();
    return {
      variant: 'polinomio',
      statement: lead(level, f.toLatex('x')),
      answer: ans.noSolution({ label: 'x' }),
      seconds: 80,
      hints: [
        r`Un polinomio es derivable en todos los reales, así que solo hay que resolver $f'(x) = 0$.`,
        r`Despeja $x^{2}$: si queda un número negativo, la ecuación no tiene solución real.`,
      ],
      solution: [
        step(r`Deriva. Un polinomio es derivable en todo $\mathbb{R}$, así que los únicos números críticos posibles son los que cumplen $f'(x) = 0$.`, r`f'(x) = ${df.toLatex('x')}`, {
          prompt: r`¿Cuál es $f'(x)$?`,
          answer: ans.expr(df.toExpr()),
        }),
        step(r`Iguala a cero y despeja $x^{2}$.`, r`${df.toLatex('x')} = 0 \;\Rightarrow\; x^{2} = ${fmt.frac(-b, 3 * a)}`),
        step(r`Un cuadrado nunca es negativo: $x^{2} = ${fmt.frac(-b, 3 * a)}$ no tiene solución real. Como $f'$ siempre existe, **$f$ no tiene números críticos**.`),
      ],
    };
  }

  let pc;
  let quadratic = false;
  if (level === 1 && rng.bool(0.35)) {
    quadratic = true;
    const a = rng.pick([1, 2, 3, -1, -2]);
    const h = rng.intNZ(-4, 4);
    const p = polyFromDeriv([h], 2 * a, rng.int(-5, 5))!;
    pc = { p, dp: p.deriv(), roots: [h], lead: 2 * a };
  } else if (level === 3 || (level === 2 && rng.bool(0.2))) {
    pc = level === 3 && rng.bool(0.4) ? randomCubic(rng, 3) : randomQuartic(rng, L(level));
  } else {
    pc = randomCubic(rng, L(level));
  }
  const { p, dp, roots } = pc;
  const lastRoot = roots[roots.length - 1];
  const traps: { answer: StudentAnswer; message: string }[] = [];
  const negated = roots.map((v) => -v);
  if (!sameSet(negated, roots)) {
    traps.push({ answer: csv(negated), message: r`Cuidado con el signo: de $x - c = 0$ se obtiene $x = c$, no $x = -c$.` });
  }
  const values = roots.map((v) => p.eval(v).toNumber());
  if (!sameSet(values, roots)) {
    traps.push({ answer: csv(values), message: r`Esos son los valores de $f$ en los puntos críticos. Un número crítico es el valor de $x$ donde $f'(x) = 0$, no el de $f(x)$.` });
  }
  return {
    variant: 'polinomio',
    statement: lead(level, p.toLatex('x')),
    answer: ans.set(roots, { label: 'x' }),
    oracle: [
      { kind: 'critical', f: p.toExpr(), vars: ['x'] },
      { kind: 'roots', lhs: dp.toExpr() },
    ],
    traps,
    seconds: quadratic ? 50 : level === 1 ? 70 : level === 2 ? 95 : 130,
    hints: [
      r`Como $f$ es un polinomio, $f'$ existe para todo $x$. Los números críticos son entonces las soluciones de $f'(x) = 0$.`,
      quadratic ? r`Deriva y despeja $x$ de una ecuación lineal.` : r`Deriva con la regla de la potencia y factoriza $f'(x)$ para resolver $f'(x) = 0$.`,
    ],
    solution: [
      step(r`Deriva. Un polinomio es derivable en todo $\mathbb{R}$: los números críticos son solo los que cumplen $f'(x) = 0$.`, r`f'(x) = ${dp.toLatex('x')}`, {
        prompt: r`¿Cuál es $f'(x)$?`,
        answer: ans.expr(dp.toExpr()),
      }),
      step(
        quadratic ? r`Iguala $f'(x)$ a cero.` : r`Iguala $f'(x)$ a cero y factoriza.`,
        quadratic ? r`${dp.toLatex('x')} = 0` : r`${dp.toLatex('x')} = 0 \;\Rightarrow\; ${facLatex(pc.lead, roots)} = 0`,
      ),
      step(
        r`Cada factor que se anula da un número crítico.`,
        roots.map(solveFactor).join(r`, \qquad `),
        roots.length > 1 ? { prompt: r`¿Cuál es el mayor de los números críticos?`, answer: ans.num(lastRoot) } : undefined,
      ),
      step(r`Como $f'$ existe siempre, no hay más números críticos. Los números críticos son $${listEq(roots)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cociente (x = a fuera del dominio)                             */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  // Sin números críticos: f = (cx + k)/(x − a), f′ = −(ca + k)/(x − a)².
  if (level === 3 && rng.bool(0.25)) {
    let a = 1, c = 2, k = 1;
    for (let i = 0; i < 60; i++) {
      a = rng.int(-3, 3);
      c = rng.intNZ(-3, 3);
      k = rng.intNZ(-5, 5);
      if (c * a + k !== 0) break;
    }
    const den = fmt.linear(1, -a, 'x');
    const nu = fmt.linear(c, k, 'x');
    const top = -c * a - k;
    return {
      variant: 'racional',
      statement: lead(level, r`\frac{${nu}}{${den}}`),
      answer: ans.noSolution({ label: 'x' }),
      seconds: 110,
      hints: [
        r`Usa la regla del cociente. Fíjate en el numerador de $f'$: ¿puede valer cero?`,
        r`Recuerda que un número crítico debe estar en el dominio de $f$.`,
      ],
      solution: [
        step(r`Deriva con la regla del cociente: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$.`, r`f'(x) = \frac{${c}\left(${den}\right) - \left(${nu}\right)\cdot 1}{\left(${den}\right)^{2}}`),
        step(r`Simplifica el numerador: queda una constante.`, r`f'(x) = \frac{${top}}{\left(${den}\right)^{2}}`, {
          prompt: r`¿Cuánto vale el numerador de $f'(x)$ ya simplificado?`,
          answer: ans.num(top),
        }),
        step(r`Como el numerador es $${top} \neq 0$, $f'(x) = 0$ no tiene solución.`),
        step(r`$f'$ no existe en $x = ${a}$, pero ese valor **no está en el dominio de $f$** (anula el denominador). Por eso no cuenta. La función **no tiene números críticos**.`),
      ],
    };
  }

  const c = randomRat(rng, L(level));
  const { r1, r2, a } = c;
  const den = fmt.linear(1, -a, 'x');
  return {
    variant: 'racional',
    statement: lead(level, ratTex(c)),
    answer: ans.set([r1, r2], { label: 'x' }),
    oracle: [
      { kind: 'critical', f: ratEx(c), vars: ['x'] },
      { kind: 'roots', lhs: c.dnum.toExpr() },
    ],
    traps: [
      { answer: csv([r1, r2, a]), message: r`$x = ${a}$ anula el denominador: no está en el dominio de $f$, así que no puede ser número crítico (aunque $f'$ tampoco exista ahí).` },
    ],
    seconds: level === 1 ? 100 : 130,
    hints: [
      r`Usa la regla del cociente y simplifica el numerador de $f'$.`,
      r`Un número crítico debe pertenecer al dominio de $f$: descarta los valores que anulan el denominador.`,
    ],
    solution: [
      step(
        r`Deriva con la regla del cociente: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$.`,
        r`f'(x) = \frac{2x\left(${den}\right) - \left(${c.num.toLatex('x')}\right)\cdot 1}{\left(${den}\right)^{2}}`,
      ),
      step(r`Desarrolla y simplifica el numerador.`, r`f'(x) = ${ratDTex(c)}`, {
        prompt: r`¿Cuál es el numerador de $f'(x)$ ya simplificado?`,
        answer: ans.expr(c.dnum.toExpr(), { form: 'expanded' }),
      }),
      step(
        r`$f'(x)$ no existe cuando el denominador vale cero, es decir, en $x = ${a}$. Pero ese valor **no está en el dominio de $f$**, así que no es número crítico.`,
      ),
      step(r`$f'(x) = 0$ cuando el numerador es cero. Factorízalo.`, r`${c.dnum.toLatex('x')} = ${facLatex(1, [r1, r2])} = 0`, {
        prompt: r`¿Cuál es el menor valor de $x$ que anula el numerador?`,
        answer: ans.num(r1),
      }),
      step(r`Ambos valores están en el dominio de $f$ (ninguno es $${a}$). Los números críticos son $${listEq([r1, r2])}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: potencia de un polinomio                                       */
/* -------------------------------------------------------------------------- */

function potencia(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : level === 2 ? rng.pick([2, 3]) : rng.pick([3, 4]);
  const h = rng.int(-3, 3);
  const noRoots = rng.bool(0.35);
  const e = rng.int(1, 3);
  const k = rng.int(1, 4);
  // g = (x − h)² − e² (dos raíces h ± e) o g = (x − h)² + k (sin raíces reales)
  const g = noRoots ? Poly.of(1, -2 * h, h * h + k) : Poly.of(1, -2 * h, h * h - e * e);
  const dg = g.deriv();
  const crit = noRoots ? [h] : [h - e, h, h + e];
  const gTex = g.toLatex('x');
  const gEx = g.toExpr();
  const expo = n - 1 === 1 ? '' : `^{${n - 1}}`;
  const dfTex = r`${n}\left(${gTex}\right)${expo}\left(${dg.toLatex('x')}\right)`;
  const traps: { answer: StudentAnswer; message: string }[] = [];
  if (!noRoots) traps.push({ answer: csv([h]), message: r`Falta resolver $${gTex} = 0$: el factor $\left(${gTex}\right)${expo}$ también hace que $f'(x)$ valga cero.` });
  else traps.push({ answer: csv([h, h + 1]), message: r`Revisa cada factor de $f'$: $${gTex} = 0$ no tiene solución real y $${dg.toLatex('x')} = 0$ da un solo valor.` });
  return {
    variant: 'potencia',
    statement: lead(level, r`\left(${gTex}\right)^{${n}}`),
    answer: ans.set(crit, { label: 'x' }),
    oracle: [
      { kind: 'critical', f: `(${gEx})^${n}`, vars: ['x'] },
      { kind: 'roots', lhs: `${n}*(${gEx})^${n - 1}*(${dg.toExpr()})` },
    ],
    traps,
    seconds: level === 1 ? 90 : level === 2 ? 110 : 140,
    hints: [
      r`Es una potencia de una expresión: usa la regla de la cadena, $\left[g^{n}\right]' = n\,g^{n-1}\,g'$.`,
      r`Un producto vale cero cuando alguno de sus factores vale cero: resuelve cada factor por separado.`,
    ],
    solution: [
      step(r`Llama $g(x) = ${gTex}$ y deriva con la regla de la cadena.`, r`f'(x) = ${n}\left(${gTex}\right)${expo}\cdot g'(x) = ${dfTex}`, {
        prompt: r`Si $g(x) = ${gTex}$, ¿cuál es $g'(x)$?`,
        answer: ans.expr(dg.toExpr()),
      }),
      step(r`$f'$ existe para todo $x$ (es un polinomio), así que solo hay que resolver $f'(x) = 0$. Un producto es cero si algún factor lo es.`, r`g(x) = 0 \quad \text{o} \quad g'(x) = 0`),
      noRoots
        ? step(r`$g(x) = 0$ no tiene solución real: $${h === 0 ? 'x^{2}' : `\\left(${facOne(h)}\\right)^{2}`} = ${-k}$ es imposible, porque un cuadrado no es negativo.`)
        : step(r`Resuelve $g(x) = 0$ factorizando.`, r`${gTex} = ${facLatex(1, [h - e, h + e])} = 0 \;\Rightarrow\; ${listEq([h - e, h + e])}`, {
            prompt: r`¿Cuál es la mayor solución de $g(x) = 0$?`,
            answer: ans.num(h + e),
          }),
      step(r`Resuelve $g'(x) = 0$.`, r`${dg.toLatex('x')} = 0 \;\Rightarrow\; x = ${h}`),
      step(r`Reúne las soluciones. Los números críticos son $${listEq(crit)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: f′ no existe (cúspide, raíz cúbica, valor absoluto)             */
/* -------------------------------------------------------------------------- */

function cuspide(rng: Rng, level: Level): Problem {
  // f = (x − a)^(2/3)·(x − b), con b = a + 5m: f′ = 5(x − a − 2m) / (3∛(x − a))
  const a = level === 3 ? rng.intNZ(-3, 3) : 0;
  const m = rng.intNZ(-2, 2);
  const b = a + 5 * m;
  const c2 = a + 2 * m;
  const base = a === 0 ? 'x' : `\\left(${facOne(a)}\\right)`;
  const crit = [a, c2];
  return {
    variant: 'no-derivable',
    statement: lead(level, r`${base}^{\frac{2}{3}}\left(${facOne(b)}\right)`),
    answer: ans.set(crit, { label: 'x' }),
    oracle: { kind: 'roots', lhs: `(x - (${c2}))*(x - (${a}))` },
    traps: [{ answer: csv([c2]), message: r`Falta un valor: $f'(x)$ también puede **no existir**. ¿Qué pasa con $f'$ cuando el denominador vale cero? Recuerda comprobar que $f$ sí esté definida ahí.` }],
    seconds: 170,
    hints: [
      r`Deriva con la regla del producto, escribiendo la raíz como potencia: $x^{2/3}$ tiene derivada $\frac{2}{3}x^{-1/3}$. Después saca factor común $\left(${facOne(a)}\right)^{-1/3}$.`,
      r`Los números críticos son los que anulan el numerador de $f'$ y también los que anulan su denominador, si $f$ está definida en ellos.`,
    ],
    solution: [
      step(r`Deriva con la regla del producto, tratando la raíz como potencia.`, r`f'(x) = \frac{2}{3}${base}^{-\frac{1}{3}}\left(${facOne(b)}\right) + ${base}^{\frac{2}{3}}`),
      step(
        r`Saca factor común ${base === 'x' ? '$x^{-1/3}$' : `$\\left(${facOne(a)}\\right)^{-1/3}$`} y simplifica lo que queda entre corchetes.`,
        r`f'(x) = ${base}^{-\frac{1}{3}}\left[\frac{2}{3}\left(${facOne(b)}\right) + ${par(facOne(a))}\right] = \frac{5\left(${facOne(c2)}\right)}{3\sqrt[3]{${facOne(a)}}}`,
        { prompt: r`¿Para qué valor de $x$ se anula el numerador de $f'$?`, answer: ans.num(c2) },
      ),
      step(r`$f'(x) = 0$ cuando el numerador es cero.`, solveFactor(c2)),
      step(
        r`$f'(x)$ **no existe** cuando el denominador es cero: $x = ${a}$. Ese valor sí está en el dominio de $f$ (la raíz cúbica existe para todo número), así que también es número crítico.`,
        r`f(${a}) = 0 \;\text{ está definida}`,
      ),
      step(r`Los números críticos son $${listEq(crit)}$.`),
    ],
  };
}

function raizCubica(rng: Rng, level: Level): Problem {
  const k = rng.int(1, level === 1 ? 2 : 3);
  const h = level === 1 ? 0 : rng.pick([0, 0, -2, -1, 1, 2]);
  const inner = Poly.of(1, -2 * h, h * h - k * k);
  const crit = [h - k, h, h + k];
  const innerTex = inner.toLatex('x');
  const u = facOne(h);
  return {
    variant: 'no-derivable',
    statement: lead(level, r`\sqrt[3]{${innerTex}}`),
    answer: ans.set(crit, { label: 'x' }),
    oracle: { kind: 'roots', lhs: `(x - (${h}))*(x - (${h - k}))*(x - (${h + k}))` },
    traps: [{ answer: csv([h]), message: r`Falta revisar dónde $f'(x)$ **no existe**: con la raíz cúbica, el denominador de $f'$ se anula en otros valores donde $f$ sí está definida.` }],
    seconds: 130,
    hints: [
      r`Escribe la raíz como potencia, $\left(${innerTex}\right)^{1/3}$, y deriva con la regla de la cadena.`,
      r`Busca los valores donde $f'(x) = 0$ y también donde $f'(x)$ no existe; en estos últimos comprueba que $f$ sí esté definida.`,
    ],
    solution: [
      step(r`Escribe $f(x) = \left(${innerTex}\right)^{1/3}$ y deriva con la regla de la cadena.`, r`f'(x) = \frac{1}{3}\left(${innerTex}\right)^{-\frac{2}{3}}\cdot ${h === 0 ? '2x' : `2\\left(${u}\\right)`} = \frac{${h === 0 ? '2x' : `2\\left(${u}\\right)`}}{3\sqrt[3]{\left(${innerTex}\right)^{2}}}`, {
        prompt: r`¿Cuál es la derivada de lo que está dentro de la raíz, $${innerTex}$?`,
        answer: ans.expr(inner.deriv().toExpr()),
      }),
      step(r`$f'(x) = 0$ cuando el numerador es cero.`, r`${h === 0 ? '2x' : `2\\left(${u}\\right)`} = 0 \;\Rightarrow\; x = ${h}`),
      step(
        r`$f'(x)$ no existe cuando el denominador es cero: $${innerTex} = 0$. Esos valores sí están en el dominio de $f$ (una raíz cúbica existe para todo número) y ahí $f = 0$.`,
        r`${innerTex} = ${facLatex(1, [h - k, h + k])} = 0 \;\Rightarrow\; ${listEq([h - k, h + k])}`,
      ),
      step(r`Los números críticos son $${listEq(crit)}$.`),
    ],
  };
}

function valorAbsoluto(rng: Rng, level: Level): Problem {
  const k = rng.int(1, 4);
  const h = rng.bool(0.4) ? 0 : rng.intNZ(-2, 2);
  const inner = Poly.of(1, -2 * h, h * h - k * k);
  const innerTex = inner.toLatex('x');
  const neg = inner.neg().toLatex('x');
  const crit = [h - k, h, h + k];
  const u = facOne(h);
  const du = h === 0 ? '2x' : `2\\left(${u}\\right)`;
  const absU = h === 0 ? '|x|' : `\\left|${u}\\right|`;
  return {
    variant: 'no-derivable',
    statement: lead(level, r`\left|${innerTex}\right|`),
    answer: ans.set(crit, { label: 'x' }),
    oracle: { kind: 'roots', lhs: `(x - (${h}))*(x - (${h - k}))*(x - (${h + k}))` },
    traps: [{ answer: csv([h - k, h + k]), message: r`También hay que revisar $x = ${h}$: entre ${h - k} y ${h + k} la función es $${neg}$ y su derivada se anula en $x = ${h}$.` }],
    seconds: 150,
    hints: [
      r`Quita el valor absoluto escribiendo $f$ por partes: es $${innerTex}$ donde esa expresión es positiva y su opuesto donde es negativa.`,
      r`En los puntos donde cambia la fórmula suele haber una esquina, y ahí la derivada no existe.`,
    ],
    solution: [
      step(
        r`Escribe $f$ por partes. La expresión $${innerTex}$ es positiva si $${absU} > ${k}$ y negativa si $${absU} < ${k}$.`,
        r`f(x) = \begin{cases} ${innerTex}, & ${absU} \ge ${k} \\ ${neg}, & ${absU} < ${k} \end{cases}`,
      ),
      step(r`Deriva cada pieza.`, r`f'(x) = \begin{cases} ${du}, & ${absU} > ${k} \\ -${du.startsWith('2x') ? '2x' : `${du}`}, & ${absU} < ${k} \end{cases}`, {
        prompt: r`¿Para qué valor de $x$ se anula $${du}$?`,
        answer: ans.num(h),
      }),
      step(
        r`Busca $f'(x) = 0$: el valor $x = ${h}$ cumple $${absU} = 0 < ${k}$, así que está en la región donde $f'(x) = -${du}$ y ahí sí se anula. En la región $${absU} > ${k}$ no hay solución.`,
        r`x = ${h}`,
      ),
      step(
        r`En $x = ${h - k}$ y $x = ${h + k}$ la gráfica tiene esquina: las derivadas laterales valen $${2 * k}$ y $-${2 * k}$ (con signos opuestos), así que $f'$ no existe. Como $f$ vale $0$ ahí, están en el dominio y son números críticos.`,
      ),
      step(r`Los números críticos son $${listEq(crit)}$.`),
    ],
  };
}

function noDerivable(rng: Rng, level: Level): Problem {
  if (level === 1) return raizCubica(rng, level);
  if (level === 2) return rng.bool(0.5) ? cuspide(rng, level) : raizCubica(rng, level);
  return rng.bool(0.5) ? cuspide(rng, level) : valorAbsoluto(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/puntos-criticos',

  lesson: {
    intro: r`Un **número crítico** de $f$ es un valor $c$ del dominio de $f$ donde $f'(c) = 0$ o donde $f'(c)$ no existe. En un intervalo donde la función está definida y es continua, son los únicos lugares donde puede cambiar de sentido (pasar de subir a bajar, o al revés), así que son los candidatos a máximos y mínimos. Encontrarlos es el primer paso de todo el análisis de una función.`,

    visual: {
      text: r`Los puntos \rojo{rojos} marcan los números críticos. En la primera gráfica, la tangente \verde{verde} es **horizontal** en cada punto rojo: ahí $f'(c) = 0$. En la segunda, la curva tiene una **esquina**: no hay una sola tangente, así que $f'(c)$ **no existe**, pero el punto está en la gráfica, y por eso $c$ es crítico. En la tercera, la recta \naranja{naranja} $x = 0$ no pertenece al dominio: esa curva no tiene punto en $x = 0$, así que $0$ **no** es número crítico; solo lo son $\rojo{x = \pm 1}$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 4],
            fns: [{ expr: 'x^3 - 3x', color: 'azul' }],
            segments: [
              { from: [-2, 2], to: [0, 2], color: 'verde' },
              { from: [0, -2], to: [2, -2], color: 'verde' },
            ],
            points: [
              { x: -1, y: 2, color: 'rojo', label: r`c = -1` },
              { x: 1, y: -2, color: 'rojo', label: r`c = 1` },
            ],
            alt: 'Gráfica de una cúbica en azul, que sube, baja y vuelve a subir. En su máximo local en equis igual a menos uno y en su mínimo local en equis igual a uno hay dos puntos rojos con una tangente horizontal verde.',
          }),
          caption: r`$f(x) = x^{3} - 3x$: la tangente \verde{horizontal} indica $f'(c) = 0$ en $c = -1$ y $c = 1$.`,
        },
        {
          figure: graph({
            x: [-3, 5],
            y: [-1, 4],
            fns: [{ expr: 'abs(x - 1)', color: 'azul' }],
            points: [{ x: 1, y: 0, color: 'rojo', label: r`c = 1` }],
            alt: 'Gráfica en forma de V de la función valor absoluto de equis menos uno, con una esquina en el punto uno coma cero marcado en rojo.',
          }),
          caption: r`$f(x) = |x - 1|$: en la esquina $c = 1$ no existe $f'(1)$, y aun así $c = 1$ es número crítico.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-6, 6],
            fns: [{ expr: 'x + 1/x', color: 'azul' }],
            vlines: [{ at: 0, color: 'naranja', dashed: true, label: r`x = 0` }],
            points: [
              { x: -1, y: -2, color: 'rojo', label: r`c = -1` },
              { x: 1, y: 2, color: 'rojo', label: r`c = 1` },
            ],
            alt: 'Gráfica de equis más uno entre equis, en dos ramas separadas por la recta vertical punteada en equis igual a cero. Hay puntos rojos en los extremos locales de cada rama, en equis igual a menos uno y a uno.',
          }),
          caption: r`$f(x) = x + \frac{1}{x}$: $f'$ tampoco existe en \naranja{$x = 0$}, pero ahí $f$ no está definida, así que no es número crítico.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que subes una montaña caminando por un sendero. Hay lugares donde el terreno se vuelve plano un instante, justo en la cima o en el fondo de un valle. En matemáticas, a esos lugares les llamamos números críticos. ' +
        'Un número crítico es un valor de equis, dentro del dominio de la función, donde la derivada vale cero o donde la derivada no existe. ' +
        'Para encontrarlos, haces dos cosas. Primero, derivas la función. Segundo, buscas dónde esa derivada se anula, y dónde se rompe, por ejemplo cuando un denominador vale cero. ' +
        'Pero ojo: después tienes que comprobar que ese valor de equis sí pertenezca al dominio de la función original. Si la función ni siquiera existe ahí, no cuenta. ' +
        'Y recuerda: el número crítico es el valor de equis, no la altura de la función en ese punto. ' +
        'En resumen: deriva, busca donde vale cero o no existe, y revisa el dominio.',
      mnemonic: 'Deriva, iguala a cero, busca dónde se rompe y revisa que ese equis exista en f.',
      selfTalk: '¿Cuáles son las dos formas en que un valor de equis puede ser número crítico, y por qué un valor que no está en el dominio nunca lo es?',
    },

    reading: {
      text: r`**Definición.** Un número $c$ es un **número crítico** de $f$ si $c$ pertenece al dominio de $f$ y se cumple una de dos condiciones:

$$f'(c) = 0 \qquad \text{o} \qquad f'(c) \text{ no existe.}$$

**Procedimiento.**

1. Calcula $f'(x)$ y simplifícala (en un cociente, factoriza el numerador).
2. Resuelve $f'(x) = 0$: para un cociente, iguala a cero el numerador.
3. Halla los valores donde $f'(x)$ no existe (por ejemplo, donde se anula un denominador).
4. De todos esos valores, conserva solo los que pertenecen al dominio de $f$.

**Notas.**

- Un número crítico es un valor de $x$, no de $y$: el valor $f(c)$ es la altura de la gráfica en ese punto.
- Los polinomios son derivables en todo $\mathbb{R}$: sus números críticos son solo las soluciones de $f'(x) = 0$.
- Si $f'(x) = 0$ no tiene soluciones y $f'$ siempre existe donde está definida, $f$ no tiene números críticos.
- Que $c$ sea crítico no garantiza un máximo ni un mínimo: es solo un candidato. Decidirlo se verá con los criterios de la derivada.`,
      terms: [
        { term: 'Número crítico', def: r`Valor $c$ del dominio de $f$ donde $f'(c) = 0$ o $f'(c)$ no existe.` },
        { term: 'Punto crítico', def: r`El punto $\left(c,\, f(c)\right)$ de la gráfica que corresponde a un número crítico $c$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el punto \rojo{rojo} a lo largo de la curva $f(x) = x^{3} - 3x$ y observa la tangente \naranja{naranja} y la pendiente que marca la lectura. **Predice** antes de mover: ¿en qué valores de $p$ crees que la tangente quedará horizontal? Luego comprueba tu predicción acercándote a esos valores hasta que la pendiente sea exactamente $0$. Anota cuántos valores de $p$ lo logran y escribe $f'(x)$ para verificar que sus raíces coinciden con lo que encontraste moviendo el punto.`,
      explore: {
        params: [{ name: 'p', label: 'p', min: -2.2, max: 2.2, step: 0.2, value: -2 }],
        graph: graph({
          x: [-3, 3],
          y: [-5, 5],
          fns: [
            { expr: 'x^3 - 3x', color: 'azul' },
            { expr: '(p^3 - 3p) + (3p^2 - 3)*(x - p)', color: 'naranja' },
          ],
          points: [{ x: 'p', y: 'p^3 - 3p', color: 'rojo' }],
          alt: 'Gráfica de una cúbica en azul con un punto rojo que se desliza sobre ella y su recta tangente en naranja en ese punto.',
        }),
        readouts: [
          { label: r`Pendiente de la tangente, $f'(p)$`, expr: '3p^2 - 3', decimals: 2 },
          { label: r`Altura del punto, $f(p)$`, expr: 'p^3 - 3p', decimals: 2 },
        ],
        prompt: r`Mueve $p$ hasta que la tangente \naranja{naranja} quede horizontal. ¿En qué valores ocurre?`,
      },
    },

    formulas: [
      r`f'(c) = 0 \quad \text{o} \quad f'(c) \text{ no existe, con } c \in \operatorname{dom}(f)`,
      r`\left[g(x)^{n}\right]' = n\,g(x)^{n-1}\,g'(x)`,
      r`\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = x^{3} - 3x$: «los números críticos son $2$ y $-2$»`,
        right: r`$f'(x) = 3x^{2} - 3 = 0 \Rightarrow x = -1$ y $x = 1$ ($f(-1) = 2$ y $f(1) = -2$ son los valores de $f$)`,
        why: r`Se dan las alturas $f(c)$ en vez de los valores de $x$. El número crítico es el $x$ donde $f'(x) = 0$.`,
      },
      {
        wrong: r`Para $f(x) = x + \frac{1}{x}$: «$f'(x) = 1 - \frac{1}{x^{2}}$ no existe en $0$, así que $0$ es crítico»`,
        right: r`Solo $x = -1$ y $x = 1$. El $0$ no pertenece al dominio de $f$.`,
        why: r`Un número crítico debe estar en el dominio de $f$. Antes de aceptar un valor donde $f'$ no existe, comprueba que $f$ sí esté definida ahí.`,
      },
      {
        wrong: r`Para $f(x) = \sqrt[3]{x^{2}}$: «$f'(x) = \frac{2}{3\sqrt[3]{x}}$ nunca vale $0$, no hay números críticos»`,
        right: r`$x = 0$ es crítico: $f'(0)$ no existe, pero $f(0) = 0$ sí está definida.`,
        why: r`Solo se buscó $f'(x) = 0$. Hay que revisar también dónde la derivada no existe.`,
      },
    ],

    realWorld: r`Para encontrar la mejor dosis de un medicamento, el menor costo de producción o la altura máxima de un proyectil, primero se buscan los valores donde la razón de cambio se anula o se rompe: son los candidatos a «el mejor valor».`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'racional':
        return racional(rng, level);
      case 'potencia':
        return potencia(rng, level);
      case 'no-derivable':
        return noDerivable(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
