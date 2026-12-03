/**
 * Funciones racionales: costo promedio, concentración de mezclas y trabajo conjunto.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, divisors } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { fr, divTex } from './_funciones-racionales';

const VARIANTS = ['costo-promedio', 'concentracion', 'trabajo-conjunto'] as const;
type Variant = (typeof VARIANTS)[number];

/** Pesos con separador de miles, listo para usarse dentro de `$…$`. */
const peso = (n: number): string => r`\$${fmt.thousands(n)}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: costo promedio                                                 */
/* -------------------------------------------------------------------------- */

const PRODUCTOS = ['mochilas', 'lámparas', 'camisetas', 'termos', 'libretas', 'macetas', 'tazas', 'relojes', 'bocinas', 'gorras'];
const FIJOS = [600, 800, 900, 1000, 1200, 1500, 1800, 2000, 2400, 3000, 3600, 4000, 4800, 5000, 6000];

function costoPromedio(rng: Rng, level: Level): Problem {
  const prod = rng.pick(PRODUCTOS);
  const F = rng.pick(FIJOS);
  const v = rng.int(2, 12) * 5;
  const avgExpr = `(${F} + ${v}*x)/x`;
  const intro = r`Una fábrica de ${prod} tiene costos fijos de $${peso(F)}$ al mes y gasta $${peso(v)}$ en materiales y mano de obra por cada unidad. El costo promedio por unidad al fabricar $x$ unidades es $\bar{C}(x) = \dfrac{${F} + ${v}x}{x}$.`;

  const divs = divisors(F).filter((d) => d >= 10 && d <= 250);
  const n = rng.pick(divs);
  const avg = F / n + v;

  const kind: 'evaluar' | 'meta' | 'doble' | 'desigualdad' =
    level === 1 ? 'evaluar' : level === 2 ? rng.pick(['meta', 'doble'] as const) : rng.pick(['desigualdad', 'desigualdad', 'meta'] as const);

  if (kind === 'evaluar') {
    return {
      variant: 'costo-promedio',
      statement: r`${intro} ¿Cuál es el costo promedio por unidad si se fabrican ${n} unidades?`,
      answer: ans.num(avg, { unit: 'pesos' }),
      oracle: { kind: 'value', expr: avgExpr, at: { x: n } },
      seconds: 60,
      hints: [
        r`El costo promedio es el costo total entre el número de unidades. Sustituye $x = ${n}$ en $\bar{C}(x)$.`,
        r`Calcula primero el numerador: costos fijos más el costo de producir las unidades.`,
      ],
      solution: [
        step(r`Sustituye $x = ${n}$ en la función del costo promedio.`, r`\bar{C}(${n}) = \dfrac{${F} + ${v}\cdot ${n}}{${n}}`),
        step(
          r`Calcula el costo total de las ${n} unidades (el numerador).`,
          r`${F} + ${v}\cdot ${n} = ${F + v * n}`,
          { prompt: r`¿Cuánto cuesta en total fabricar ${n} unidades?`, answer: ans.num(F + v * n, { unit: 'pesos' }) },
        ),
        step(r`Divide entre el número de unidades.`, r`\bar{C}(${n}) = \dfrac{${F + v * n}}{${n}} = ${avg}`),
        step(r`El costo promedio es de $${peso(avg)}$ por unidad.`),
      ],
    };
  }

  if (kind === 'meta') {
    return {
      variant: 'costo-promedio',
      statement: r`${intro} ¿Cuántas unidades deben fabricarse para que el costo promedio sea de $${peso(avg)}$ por unidad?`,
      answer: ans.num(n, { unit: 'unidades' }),
      oracle: { kind: 'roots', lhs: avgExpr, rhs: String(avg), var: 'x' },
      seconds: 90,
      hints: [
        r`Iguala $\bar{C}(x)$ al costo promedio deseado y resuelve la ecuación racional.`,
        r`Multiplica ambos lados por $x$ para quitar el denominador; luego junta los términos con $x$.`,
      ],
      solution: [
        step(r`Iguala el costo promedio al valor pedido.`, r`\dfrac{${F} + ${v}x}{x} = ${avg}`),
        step(r`Multiplica ambos lados por $x$ (que es positivo, pues es un número de unidades).`, r`${F} + ${v}x = ${avg}x`),
        step(
          r`Junta los términos con $x$ en un lado: $${avg}x - ${v}x = ${avg - v}x$.`,
          r`${F} = ${avg - v}x`,
          { prompt: r`¿Cuánto vale $${avg} - ${v}$?`, answer: ans.num(avg - v) },
        ),
        step(r`Despeja $x$.`, r`x = \dfrac{${F}}{${avg - v}} = ${n}`),
        step(r`Comprueba: $\dfrac{${F} + ${v}\cdot ${n}}{${n}} = ${avg}$. Hay que fabricar ${n} unidades.`),
      ],
    };
  }

  if (kind === 'doble') {
    return {
      variant: 'costo-promedio',
      statement: r`${intro} Halla el costo promedio por unidad al fabricar ${n} unidades y el valor al que se acerca el costo promedio cuando la producción es enorme.`,
      answer: ans.multi([
        [r`Costo promedio con ${n} unidades`, ans.num(avg, { unit: 'pesos' })],
        [r`Valor al que se acerca para producciones enormes`, ans.num(v, { unit: 'pesos' })],
      ]),
      oracle: { kind: 'value', expr: avgExpr, at: { x: n }, part: 0 },
      seconds: 100,
      hints: [
        r`Para la primera parte, sustituye $x = ${n}$. Para la segunda, separa $\bar{C}(x) = \dfrac{${F}}{x} + ${v}$ y piensa qué pasa con $\dfrac{${F}}{x}$ cuando $x$ crece.`,
        r`La asíntota horizontal de $\bar{C}$ es la respuesta de la segunda parte.`,
      ],
      solution: [
        step(
          r`Sustituye $x = ${n}$: el numerador es el costo total y se divide entre las unidades.`,
          r`\bar{C}(${n}) = \dfrac{${F} + ${v}\cdot ${n}}{${n}} = \dfrac{${F + v * n}}{${n}} = ${avg}`,
          { prompt: r`¿Cuánto cuesta en total fabricar ${n} unidades?`, answer: ans.num(F + v * n, { unit: 'pesos' }) },
        ),
        step(r`Separa la fracción para ver qué pasa con producciones grandes.`, r`\bar{C}(x) = \dfrac{${F}}{x} + ${v}`),
        step(
          r`Cuando $x$ es muy grande, $\dfrac{${F}}{x}$ se acerca a $0$ (los costos fijos se reparten entre muchísimas unidades). Es la asíntota horizontal $y = ${v}$.`,
          r`\bar{C}(x) \to ${v}`,
        ),
        step(r`Con ${n} unidades el costo promedio es $${peso(avg)}$, y con producciones enormes se acerca a $${peso(v)}$ (el costo de cada unidad).`),
      ],
    };
  }

  // desigualdad: menor número entero de unidades para que el promedio sea menor que t
  let d = rng.int(2, 12);
  let q = Math.floor(F / d) + 1;
  for (let i = 0; i < 40 && (F % d === 0 ? rng.bool(0.7) : false); i++) d = rng.int(2, 12);
  q = Math.floor(F / d) + 1;
  const t = v + d;
  const bound = Frac.of(F, d);
  return {
    variant: 'costo-promedio',
    statement: r`${intro} ¿Cuál es el menor número entero de unidades que debe fabricarse para que el costo promedio sea menor que $${peso(t)}$ por unidad?`,
    answer: ans.num(q, { unit: 'unidades' }),
    seconds: 130,
    calc: true,
    hints: [
      r`Plantea $\dfrac{${F} + ${v}x}{x} < ${t}$ y multiplica por $x$ (positivo, así que la desigualdad no cambia de sentido).`,
      r`Despeja $x$ y toma el menor entero que cumpla la desigualdad estricta.`,
    ],
    solution: [
      step(r`Plantea que el costo promedio sea menor que el valor pedido.`, r`\dfrac{${F} + ${v}x}{x} < ${t}`),
      step(r`Multiplica por $x > 0$: el sentido de la desigualdad se conserva.`, r`${F} + ${v}x < ${t}x`),
      step(
        r`Junta los términos con $x$: $${t}x - ${v}x = ${d}x$.`,
        r`${F} < ${d}x`,
        { prompt: r`¿Cuánto vale $${t} - ${v}$?`, answer: ans.num(d) },
      ),
      step(r`Divide entre $${d}$.`, r`x > \dfrac{${F}}{${d}} = ${bound.d === 1 ? bound.n : `${fmt.num(bound)} \\approx ${Math.round((F / d) * 100) / 100}`}`),
      step(
        bound.d === 1
          ? r`La desigualdad es estricta: $x$ debe ser mayor que $${bound.n}$, así que el menor entero es $${q}$.`
          : r`Como $x$ debe ser mayor que ese valor y es un número entero, el menor entero que cumple es $${q}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: concentración de mezclas                                       */
/* -------------------------------------------------------------------------- */

const SUSTANCIAS = ['sal', 'azúcar', 'ácido', 'alcohol'];
const RECIPIENTES = ['tanque', 'recipiente', 'tinaco', 'contenedor'];

interface Mix {
  V: number;
  x: number;
  p: number;
  q: number;
  t: number;
}

/** Datos con concentración final entera: (pV + qx)/(V + x) = t. */
function mixData(rng: Rng, pure: boolean): Mix {
  for (let i = 0; i < 800; i++) {
    const V = rng.pick([20, 30, 40, 50, 60, 80, 100]);
    const x = rng.pick([10, 20, 25, 30, 40, 50, 60, 75, 80, 100]);
    const p = rng.int(5, 40);
    const q = pure ? 0 : rng.int(0, 60);
    if (q === p || (!pure && q === 0)) continue;
    const s = V + x;
    const num = p * V + q * x;
    if (num % s !== 0) continue;
    const t = num / s;
    if (t === p || t === q) continue;
    return { V, x, p, q, t };
  }
  return pure ? { V: 40, x: 40, p: 20, q: 0, t: 10 } : { V: 40, x: 60, p: 10, q: 30, t: 22 };
}

function concentracion(rng: Rng, level: Level): Problem {
  const sust = rng.pick(SUSTANCIAS);
  const rec = rng.pick(RECIPIENTES);
  const pure = rng.bool(level === 1 ? 0.4 : 0.35);
  const { V, x, p, q, t } = mixData(rng, pure);
  const pV = p * V;
  const numTex = fmt.terms([[pV, ''], [q, 'x']]);
  const func = r`C(x) = \dfrac{${numTex}}{${V} + x}`;
  const added = pure ? r`agua pura` : r`una solución con $${q}\,\%$ de ${sust}`;
  const intro = r`Un ${rec} contiene $${V}$ litros de una solución con $${p}\,\%$ de ${sust}. Se le agregan $x$ litros de ${added}. El porcentaje de ${sust} en la mezcla es $${func}$.`;
  const concExpr = `(${pV} + ${q}*x)/(${V} + x)`;

  const kind: 'evaluar' | 'meta' | 'doble' = level === 1 ? 'evaluar' : level === 2 ? 'meta' : 'doble';

  const setup = step(
    r`El porcentaje de ${sust} en la mezcla es la cantidad de ${sust} entre el volumen total: ${pure ? `el ${p} % de ${V} litros (el agua pura no aporta ${sust}) entre ${V} + x litros` : `${p} % de ${V} litros más ${q} % de x litros, entre ${V} + x litros`}.`,
    func,
  );

  if (kind === 'evaluar') {
    return {
      variant: 'concentracion',
      statement: r`${intro} ¿Qué porcentaje de ${sust} tiene la mezcla si se agregan $${x}$ litros? (Escribe solo el número.)`,
      answer: ans.num(t, { unit: '%' }),
      oracle: { kind: 'value', expr: concExpr, at: { x } },
      seconds: 70,
      hints: [
        r`Sustituye $x = ${x}$ en la función $C(x)$.`,
        r`Calcula primero el numerador y el denominador por separado.`,
      ],
      solution: [
        setup,
        step(
          r`Sustituye $x = ${x}$: el denominador es el volumen total y el numerador, la cantidad de ${sust}.`,
          r`C(${x}) = \dfrac{${pure ? pV : `${pV} + ${q}\\cdot ${x}`}}{${V} + ${x}} = \dfrac{${pV + q * x}}{${V + x}}`,
          { prompt: r`¿Cuántos litros tiene la mezcla en total?`, answer: ans.num(V + x, { unit: 'litros' }) },
        ),
        step(r`Divide.`, r`C(${x}) = ${t}`),
        step(r`La mezcla tiene $${t}\,\%$ de ${sust}.`),
      ],
    };
  }

  // meta: litros para llegar a t
  const xTarget = x;
  const eqLeft = fmt.terms([[pV, ''], [q, 'x']]);
  const gather = fmt.coef(q - t, 'x');
  const rhs = (t - p) * V;
  const solveStatement = r`${intro} ¿Cuántos litros deben agregarse para que la mezcla tenga $${t}\,\%$ de ${sust}?`;

  const solveSteps = [
    setup,
    step(r`Iguala al porcentaje deseado.`, r`\dfrac{${numTex}}{${V} + x} = ${t}`),
    step(
      r`Multiplica ambos lados por $${V} + x$ (positivo) para quitar el denominador.`,
      r`${eqLeft} = ${t}(${V} + x)`,
      { prompt: r`¿Cuánto vale $${t} \cdot ${V}$?`, answer: ans.num(t * V) },
    ),
    step(
      r`Pasa los términos con $x$ a un lado y los números al otro.`,
      r`${gather} = ${rhs}`,
    ),
    step(r`Despeja $x$.`, q - t === 1 ? r`x = ${xTarget}` : r`x = \dfrac{${rhs}}{${q - t}} = ${xTarget}`),
    step(r`Hay que agregar $${xTarget}$ litros. Comprobación: $\dfrac{${pV + q * xTarget}}{${V + xTarget}} = ${t}$.`),
  ];

  if (kind === 'meta') {
    return {
      variant: 'concentracion',
      statement: solveStatement,
      answer: ans.num(xTarget, { unit: 'litros' }),
      oracle: { kind: 'roots', lhs: concExpr, rhs: String(t), var: 'x' },
      seconds: 120,
      hints: [
        r`Iguala $C(x)$ al porcentaje deseado y resuelve la ecuación racional.`,
        r`Multiplica ambos lados por el denominador y junta los términos con $x$.`,
      ],
      solution: solveSteps,
    };
  }

  return {
    variant: 'concentracion',
    statement: r`${solveStatement} Además, ¿a qué porcentaje de ${sust} se acerca la mezcla si se siguen agregando litros indefinidamente?`,
    answer: ans.multi([
      [r`Litros que se deben agregar`, ans.num(xTarget, { unit: 'litros' })],
      [r`Porcentaje al que se acerca a largo plazo`, ans.num(q, { unit: '%' })],
    ]),
    oracle: { kind: 'roots', lhs: concExpr, rhs: String(t), var: 'x', part: 0 },
    seconds: 150,
    hints: [
      r`Para los litros, iguala $C(x)$ a $${t}$ y resuelve. Para el largo plazo, compara los grados del numerador y el denominador: es una asíntota horizontal.`,
      r`Al agregar muchísimos litros, la mezcla casi solo contiene lo que se agrega.`,
    ],
    solution: [
      ...solveSteps.slice(0, -1),
      step(
        pure
          ? r`A largo plazo, el numerador es constante y el denominador crece, así que $C(x) \to 0$: con mucha agua pura, la mezcla se vuelve casi agua. La asíntota horizontal es $y = 0$.`
          : r`Los grados del numerador y del denominador son iguales, así que la asíntota horizontal es el cociente de los coeficientes de $x$: $y = ${q}$. A largo plazo la mezcla se parece a lo que se agrega.`,
        r`C(x) \to ${q}`,
      ),
      step(r`Hay que agregar $${xTarget}$ litros, y la concentración tiende a $${q}\,\%$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: trabajo conjunto                                               */
/* -------------------------------------------------------------------------- */

const TRABAJOS = [
  { a: 'La llave A', b: 'la llave B', tarea: 'llenar un tanque', juntas: 'abren las dos llaves' },
  { a: 'La impresora A', b: 'la impresora B', tarea: 'imprimir un pedido', juntas: 'trabajan juntas' },
  { a: 'La máquina A', b: 'la máquina B', tarea: 'empacar un lote de cajas', juntas: 'trabajan juntas' },
  { a: 'La bomba A', b: 'la bomba B', tarea: 'vaciar una alberca', juntas: 'trabajan al mismo tiempo' },
];

/** Tiempos enteros a < b con 1/a + 1/b = 1/t, es decir (a − t)(b − t) = t². */
function workTimes(rng: Rng, strictlyOrdered: boolean): { a: number; b: number; t: number } {
  for (let i = 0; i < 400; i++) {
    const t = rng.int(2, 10);
    const u = rng.int(1, t);
    if ((t * t) % u !== 0) continue;
    const a = t + u;
    const b = t + (t * t) / u;
    if (strictlyOrdered && a >= b) continue;
    if (b > 40 || a === b && strictlyOrdered) continue;
    return { a: Math.min(a, b), b: Math.max(a, b), t };
  }
  return { a: 6, b: 3, t: 2 };
}

function trabajoConjunto(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(TRABAJOS);
  const kind: 'juntos' | 'otro' | 'diferencia' = level === 1 ? 'juntos' : level === 2 ? 'otro' : 'diferencia';
  const { a, b, t } = workTimes(rng, kind === 'diferencia');
  const A = ctx.a;
  const B = ctx.b;

  if (kind === 'juntos') {
    const sum = fr(1, a).add(fr(1, b));
    const alone = rng.bool() ? [a, b] : [b, a];
    const [ta, tb] = alone;
    const lcmAB = (ta * tb) / gcdTwo(ta, tb);
    return {
      variant: 'trabajo-conjunto',
      statement: r`${A} sola tarda $${ta}$ horas en ${ctx.tarea}, y ${B} sola tarda $${tb}$ horas. Si ${ctx.juntas}, ¿cuántas horas tardan en terminar?`,
      answer: ans.num(t, { unit: 'horas' }),
      oracle: { kind: 'roots', lhs: '1/x', rhs: `1/${ta} + 1/${tb}`, var: 'x' },
      seconds: 80,
      hints: [
        r`En una hora, ${A} hace $\frac{1}{${ta}}$ del trabajo. ¿Qué fracción hace ${B}? Suma las dos fracciones.`,
        r`Si juntas hacen $\frac{1}{t}$ del trabajo cada hora, tardan $t$ horas en total.`,
      ],
      solution: [
        step(
          r`Piensa en lo que hace cada una en **una hora**: ${A} hace $\frac{1}{${ta}}$ del trabajo y ${B}, $\frac{1}{${tb}}$. Juntas, suman sus rapideces.`,
          r`\frac{1}{${ta}} + \frac{1}{${tb}} = \frac{${lcmAB / ta}}{${lcmAB}} + \frac{${lcmAB / tb}}{${lcmAB}} = \frac{${lcmAB / ta + lcmAB / tb}}{${lcmAB}}`,
          { prompt: r`¿Qué fracción del trabajo hacen juntas en una hora? (simplificada)`, answer: ans.frac(sum) },
        ),
        step(r`Simplifica: juntas hacen $${fmt.num(sum)}$ del trabajo por hora.`, r`\frac{1}{t} = ${fmt.num(sum)}`),
        step(r`Si hacen $\frac{1}{${t}}$ del trabajo en una hora, tardan $${t}$ horas en terminar (el inverso de la rapidez).`, r`t = ${t}`),
        step(r`Juntas tardan $${t}$ horas: menos que cualquiera de las dos por separado, como era de esperarse.`),
      ],
    };
  }

  if (kind === 'otro') {
    // conocida: a (la más rápida o la más lenta, al azar); se pide la otra
    const known = rng.bool() ? a : b;
    const wanted = known === a ? b : a;
    const diff = fr(1, t).sub(fr(1, known));
    return {
      variant: 'trabajo-conjunto',
      statement: r`${A} sola tarda $${known}$ horas en ${ctx.tarea}. Si ${ctx.juntas} con ${B}, tardan $${t}$ horas en total. ¿Cuántas horas tardaría ${B} sola?`,
      answer: ans.num(wanted, { unit: 'horas' }),
      oracle: { kind: 'roots', lhs: `1/${known} + 1/x`, rhs: `1/${t}`, var: 'x' },
      seconds: 110,
      hints: [
        r`Sea $x$ el tiempo de ${B} sola. En una hora hacen $\frac{1}{${known}} + \frac{1}{x}$ del trabajo, y eso debe ser $\frac{1}{${t}}$.`,
        r`Despeja $\frac{1}{x}$ restando y luego toma el inverso.`,
      ],
      solution: [
        step(
          r`Sea $x$ las horas que tarda ${B} sola. En una hora, ${A} hace $\frac{1}{${known}}$ y ${B} hace $\frac{1}{x}$; juntas hacen $\frac{1}{${t}}$.`,
          r`\frac{1}{${known}} + \frac{1}{x} = \frac{1}{${t}}`,
        ),
        step(
          r`Despeja la fracción de ${B}: resta $\frac{1}{${known}}$ en ambos lados.`,
          r`\frac{1}{x} = \frac{1}{${t}} - \frac{1}{${known}}`,
        ),
        step(
          r`Resta las fracciones (denominador común $${t * known}$).`,
          r`\frac{1}{x} = \frac{${known}}{${t * known}} - \frac{${t}}{${t * known}} = \frac{${known - t}}{${t * known}} = ${fmt.num(diff)}`,
          { prompt: r`¿Cuánto vale $\frac{1}{x}$? (fracción simplificada)`, answer: ans.frac(diff) },
        ),
        step(r`Toma el inverso: si en una hora hace $${fmt.num(diff)}$ del trabajo, tarda $${wanted}$ horas.`, r`x = ${wanted}`),
        step(r`${B} sola tardaría $${wanted}$ horas.`),
      ],
    };
  }

  // diferencia: A tarda k horas menos que B; juntas t horas
  const k = b - a;
  const quad = Poly.of(1, k - 2 * t, -t * k);
  const other = (t * k) / a; // x² + (k − 2t)x − tk = (x − a)(x + other)
  return {
    variant: 'trabajo-conjunto',
    statement: r`${A} tarda $${k}$ horas menos que ${B} en ${ctx.tarea} cuando cada una trabaja sola. Si ${ctx.juntas}, tardan $${t}$ horas en total. ¿Cuánto tarda cada una por separado?`,
    answer: ans.multi([
      [r`${A} sola (horas)`, ans.num(a, { unit: 'horas' })],
      [r`${B} sola (horas)`, ans.num(b, { unit: 'horas' })],
    ]),
    oracle: { kind: 'roots', lhs: `1/x + 1/(x + ${k})`, rhs: `1/${t}`, var: 'x', part: 0 },
    seconds: 200,
    calc: false,
    hints: [
      r`Sea $x$ las horas de ${A} sola; entonces ${B} sola tarda $x + ${k}$. En una hora hacen $\frac{1}{x} + \frac{1}{x + ${k}}$, igual a $\frac{1}{${t}}$.`,
      r`Multiplica por $${t}\,x\,(x + ${k})$ para quitar denominadores y resuelve la ecuación cuadrática. Descarta la solución negativa: un tiempo no puede ser negativo.`,
    ],
    solution: [
      step(
        r`Sea $x$ las horas de ${A} sola; ${B} sola tarda $x + ${k}$. En una hora hacen $\frac{1}{x}$ y $\frac{1}{x + ${k}}$; juntas, $\frac{1}{${t}}$.`,
        r`\frac{1}{x} + \frac{1}{x + ${k}} = \frac{1}{${t}}`,
      ),
      step(
        r`Multiplica por el denominador común $${t}\,x\,(x + ${k})$.`,
        r`${t}(x + ${k}) + ${t}x = x(x + ${k})`,
      ),
      step(
        r`Desarrolla y pasa todo a un lado para obtener una ecuación cuadrática.`,
        r`${quad.toLatex()} = 0`,
        { prompt: r`¿Cuál es el término constante de la ecuación cuadrática?`, answer: ans.num(-t * k) },
      ),
      step(
        r`Factoriza: busca dos números que multipliquen $${-t * k}$ y sumen $${k - 2 * t}$.`,
        r`(x - ${a})(x + ${other}) = 0 \;\Rightarrow\; x = ${a} \ \text{o}\ x = ${-other}`,
      ),
      step(
        r`Un tiempo no puede ser negativo, así que se descarta $x = ${-other}$. ${A} sola tarda $${a}$ horas y ${B} sola, $${a} + ${k} = ${b}$ horas.`,
        r`x = ${a}, \qquad x + ${k} = ${b}`,
      ),
    ],
  };
}

const gcdTwo = (a: number, b: number): number => (b === 0 ? a : gcdTwo(b, a % b));

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/aplicaciones',

  lesson: {
    intro: r`Muchos modelos reales son cocientes de polinomios: el costo promedio (costo total entre unidades), la concentración de una mezcla (cantidad de soluto entre volumen total) y el trabajo conjunto (se suman las rapideces). Se resuelven escribiendo la función racional, evaluándola o igualándola a un valor y resolviendo la ecuación racional. La asíntota horizontal te dice qué pasa a largo plazo.`,

    visual: {
      text: r`Un taller tiene costos fijos de $\naranja{1000}$ pesos y gasta $\verde{20}$ pesos por pieza. Su costo promedio por pieza es
$$\bar{C}(x) = \frac{\naranja{1000} + \verde{20}x}{x} = \verde{20} + \frac{\naranja{1000}}{x}.$$
Observa la curva: con pocas piezas el costo promedio es enorme, porque los costos fijos \naranja{(1000)} se reparten entre pocas unidades. Al aumentar $x$, el sumando \naranja{$\frac{1000}{x}$} se hace pequeño y la curva se pega a la recta \verde{verde punteada} $y = \verde{20}$: el costo por pieza. Esa asíntota horizontal es la interpretación del modelo a largo plazo.

La tabla compara los tres modelos del tema.`,
      figures: [
        {
          figure: graph({
            x: [0, 120],
            y: [0, 80],
            fns: [{ expr: '(1000 + 20x)/x', color: 'azul' }],
            hlines: [{ at: 20, color: 'verde', dashed: true, label: r`y = 20` }],
            points: [
              { x: 50, y: 40, color: 'rojo', label: r`(50, 40)` },
              { x: 100, y: 30, color: 'rojo', label: r`(100, 30)` },
            ],
            alt: `Curva azul que desciende rápidamente y se acerca a una recta horizontal punteada verde en y igual a veinte. Dos puntos rojos marcan que con cincuenta piezas el costo promedio es cuarenta y con cien piezas es treinta.`,
          }),
          caption: r`Con $50$ piezas el costo promedio es $\$40$; con $100$, $\$30$. Nunca baja de la asíntota \verde{$y = 20$}.`,
        },
        {
          figure: table({
            headers: ['Modelo', 'Función o ecuación', 'Qué te dice'],
            rows: [
              ['Costo promedio', r`$\bar{C}(x) = \dfrac{F + vx}{x}$`, r`La asíntota horizontal $y = v$ es el costo por unidad`],
              ['Concentración', r`$C(x) = \dfrac{pV + qx}{V + x}$`, r`La asíntota horizontal $y = q$ es lo que se agrega`],
              ['Trabajo conjunto', r`$\dfrac{1}{a} + \dfrac{1}{b} = \dfrac{1}{t}$`, r`Juntos tardan menos que el más rápido solo`],
            ],
            alt: 'Tabla con tres modelos: costo promedio, concentración de una mezcla y trabajo conjunto, con su función y lo que significa cada uno.',
          }),
          caption: r`En los tres casos aparece una fracción: se resuelve con una ecuación racional y se interpreta con la asíntota.`,
        },
      ],
    },

    auditory: {
      script:
        'Las funciones racionales aparecen cada vez que repartes algo entre algo que cambia. Tres ejemplos clásicos. ' +
        'Primero, el costo promedio. Si una fábrica tiene costos fijos y un costo por pieza, el promedio por pieza es el costo total entre el número de piezas. Con pocas piezas, el promedio es enorme, porque los costos fijos se reparten entre pocas unidades. Con muchísimas piezas, se acerca al costo de cada pieza. ' +
        'Segundo, las mezclas. La concentración es la cantidad de sustancia entre el volumen total. Si agregas mucho de una solución, la mezcla se parece cada vez más a ella. ' +
        'Tercero, el trabajo conjunto. Aquí no se suman los tiempos, se suman las rapideces. Si uno hace un sexto del trabajo por hora y otro un tercio, juntos hacen la suma. Y el tiempo total es el inverso de esa suma. ' +
        'Siempre plantea la ecuación, multiplica por el denominador, resuelve y revisa que la respuesta tenga sentido.',
      mnemonic: 'Costo total entre unidades, soluto entre volumen total, y en el trabajo se suman rapideces, no tiempos.',
      selfTalk: 'Explica con tus palabras por qué, en el trabajo conjunto, se suman las fracciones de trabajo por hora y no los tiempos.',
    },

    reading: {
      text: r`**Estrategia general.**

1. Define la variable y su unidad (unidades, litros, horas).
2. Escribe la función o ecuación racional del modelo.
3. Sustituye (si te dan $x$) o iguala a un valor (si te piden $x$).
4. Resuelve la ecuación racional: multiplica por el denominador común y verifica que el resultado no lo anule.
5. Comprueba que la solución tenga sentido en el contexto (por ejemplo, tiempos y cantidades positivas) y responde con unidades.

**Modelos.**

- **Costo promedio.** Si el costo total es $C(x) = F + vx$ ($F$ costos fijos, $v$ costo por unidad), el costo promedio es
$$\bar{C}(x) = \frac{C(x)}{x} = \frac{F}{x} + v,$$
que tiene asíntota horizontal $y = v$ y asíntota vertical $x = 0$.
- **Concentración.** Si hay $V$ litros con $p\,\%$ de soluto y se agregan $x$ litros con $q\,\%$, el porcentaje de la mezcla es
$$C(x) = \frac{pV + qx}{V + x},$$
con asíntota horizontal $y = q$. (Agua pura: $q = 0$.)
- **Trabajo conjunto.** Si una persona o máquina tarda $a$ horas y otra $b$ horas en hacer el mismo trabajo, sus rapideces son $\frac{1}{a}$ y $\frac{1}{b}$ (trabajos por hora) y juntas
$$\frac{1}{a} + \frac{1}{b} = \frac{1}{t}, \qquad t = \frac{ab}{a + b}.$$

**Notas.**

- Las rapideces se suman; los tiempos no.
- Al resolver puede aparecer una solución que no tiene sentido (un tiempo negativo): se descarta.
- El tiempo conjunto $t$ es siempre menor que el menor de $a$ y $b$.`,
      terms: [
        { term: 'Costo promedio', def: r`Costo total dividido entre el número de unidades producidas.` },
        { term: 'Concentración', def: r`Cantidad de soluto dividida entre el volumen total de la mezcla (suele darse en porcentaje).` },
        { term: 'Rapidez de trabajo', def: r`Fracción del trabajo que se hace en una unidad de tiempo; si algo tarda $a$ horas, su rapidez es $\frac{1}{a}$.` },
        { term: 'Solución extraña', def: r`Solución de la ecuación que no cumple las condiciones del problema (por ejemplo, un tiempo negativo) y se descarta.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $f$ (costo fijo) y $v$ (costo por unidad) en $\bar{C}(x) = \frac{f + vx}{x}$. 1) Predice y comprueba: ¿a qué valor se acerca la curva al aumentar $x$? 2) Sube el costo fijo $f$: ¿qué parte de la curva cambia mucho y cuál casi no? 3) Con $f = 600$ y $v = 20$, encuentra con la curva cuántas unidades se necesitan para que el costo promedio baje a $\$30$ y verifícalo con la ecuación $\frac{600 + 20x}{x} = 30$. 4) El lector «Unidades para quedar a $\$1$ de la asíntota» siempre coincide con $f$: ¿por qué?`,
      explore: {
        params: [
          { name: 'f', label: 'f', min: 100, max: 1000, step: 100, value: 600 },
          { name: 'v', label: 'v', min: 5, max: 50, step: 5, value: 20 },
        ],
        graph: graph({
          x: [0, 100],
          y: [0, 100],
          fns: [{ expr: '(f + v*x)/x', color: 'azul' }],
          hlines: [{ at: 'v', color: 'verde', dashed: true }],
          points: [{ x: 50, y: '(f + 50*v)/50', color: 'rojo' }],
          alt: `Curva azul descendente que se acerca a una recta horizontal punteada verde cuya altura es el costo por unidad v, y un punto rojo en cincuenta unidades.`,
        }),
        readouts: [
          { label: r`Costo promedio con $50$ unidades`, expr: '(f + 50*v)/50', decimals: 2 },
          { label: r`Valor al que se acerca (asíntota)`, expr: 'v', decimals: 0 },
          { label: r`Unidades para quedar a $\$1$ de la asíntota`, expr: 'f', decimals: 0 },
        ],
        prompt: r`La recta \verde{punteada} es el costo por unidad $v$. El punto \rojo{rojo} es el costo promedio con $50$ unidades.`,
      },
    },

    formulas: [
      r`\bar{C}(x) = \dfrac{F + vx}{x} = \dfrac{F}{x} + v`,
      r`C(x) = \dfrac{pV + qx}{V + x}`,
      r`\dfrac{1}{a} + \dfrac{1}{b} = \dfrac{1}{t} \;\Rightarrow\; t = \dfrac{ab}{a + b}`,
    ],

    mistakes: [
      {
        wrong: r`Si ${'A'} tarda $6$ horas y ${'B'} tarda $3$, juntas tardan $\dfrac{6 + 3}{2} = 4.5$ horas.`.replace('${\'A\'}', 'A').replace('${\'B\'}', 'B'),
        right: r`$\dfrac{1}{6} + \dfrac{1}{3} = \dfrac{1}{2}$, así que juntas tardan $2$ horas.`,
        why: r`Se suman las rapideces (trabajo por hora), no los tiempos. Además, juntas siempre tardan menos que la más rápida por sí sola ($3$ h), así que $4.5$ no puede ser.`,
      },
      {
        wrong: r`Con $F = 1000$ y $v = 20$, el costo promedio de $50$ unidades es $1000 + 20 = 1020$.`,
        right: r`$\bar{C}(50) = \dfrac{1000 + 20 \cdot 50}{50} = 40$.`,
        why: r`El promedio es el costo **total** entre las unidades. Hay que dividir todo el numerador $F + vx$ entre $x$, no solo sumar el costo fijo.`,
      },
      {
        wrong: r`Mezclar $40$ L al $10\,\%$ con $60$ L al $30\,\%$ da $\dfrac{10 + 30}{2} = 20\,\%$.`,
        right: r`$\dfrac{10 \cdot 40 + 30 \cdot 60}{100} = 22\,\%$.`,
        why: r`Cada concentración pesa según su volumen: la solución al $30\,\%$ es más abundante y jala el resultado hacia ella. Un promedio simple solo sirve si los volúmenes son iguales.`,
      },
    ],

    realWorld: r`Las empresas usan el costo promedio para fijar precios y metas de producción; los laboratorios y las plantas de tratamiento diseñan mezclas y diluciones con funciones de concentración; y la planeación de obras o turnos usa el trabajo conjunto para repartir tareas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'concentracion':
        return concentracion(rng, level);
      case 'trabajo-conjunto':
        return trabajoConjunto(rng, level);
      default:
        return costoPromedio(rng, level);
    }
  },
});
