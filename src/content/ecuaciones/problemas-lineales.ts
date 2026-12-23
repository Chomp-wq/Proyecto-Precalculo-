/**
 * Modelar con ecuaciones lineales: números, mezclas, distancia-tiempo e interés.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, NAMES } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import {
  grp,
  xt,
  kt,
  sideTex,
  sideEx,
  fracSideTex,
  fracSideEx,
  solveItems,
  clearFractions,
  type Item,
  type FT,
} from './_ecuaciones-a';

const VARIANTS = ['numeros', 'mezclas', 'movimiento', 'interes'] as const;
type Variant = (typeof VARIANTS)[number];

/** Dinero en LaTeX (sin delimitadores): `\$12{,}500`. */
const money = (n: number): string => r`\$${fmt.thousands(n)}`;
/** Dinero listo para insertar en un texto: `$\$12{,}500$`. */
const mon = (n: number): string => r`$${money(n)}$`;

interface Plan {
  variant: Variant;
  statement: string;
  define: string;
  planText: string;
  planMath: string;
  ask?: { prompt: string; answer: SimpleAnswer };
  /** Pregunta cuya respuesta ya sale en `define`: se hace en ese paso, no después de leerla. */
  askDefine?: { prompt: string; answer: SimpleAnswer };
  /** Pasos intermedios entre el planteo y la solución (p. ej. multiplicar por 100). */
  extra?: SolutionStep[];
  L: Item[];
  R: Item[];
  x0: number;
  answer: SimpleAnswer;
  conclusion: string;
  hints: string[];
  seconds: number;
  calc?: boolean;
}

function build(p: Plan): Problem {
  const solution: SolutionStep[] = [
    step(p.define, undefined, p.askDefine),
    step(p.planText, p.planMath, p.ask),
    ...(p.extra ?? []),
    ...solveItems(p.L, p.R, Frac.of(p.x0)),
    step(p.conclusion),
  ];
  const out: Problem = {
    variant: p.variant,
    statement: p.statement,
    answer: p.answer,
    oracle: { kind: 'roots', lhs: sideEx(p.L), rhs: sideEx(p.R), var: 'x' },
    seconds: p.seconds,
    hints: p.hints,
    solution,
  };
  if (p.calc) out.calc = true;
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: problemas de números                                           */
/* -------------------------------------------------------------------------- */

const MULT: Record<number, [word: string, name: string]> = {
  2: ['El doble', 'el doble'],
  3: ['El triple', 'el triple'],
  4: ['El cuádruple', 'el cuádruple'],
  5: ['El quíntuple', 'el quíntuple'],
};

function numeros(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['simple'] : level === 2 ? ['simple', 'igualar', 'consecutivos'] : ['igualar', 'consecutivos', 'consecutivos', 'dos-numeros'];
  const kind = rng.pick(kinds);

  if (kind === 'simple') {
    const k = rng.int(2, level === 1 ? 4 : 5);
    const x0 = rng.int(3, 15);
    const a = rng.int(2, 15);
    const plus = rng.bool();
    const b = k * x0 + (plus ? a : -a);
    return build({
      variant: 'numeros',
      statement: r`${MULT[k][0]} de un número, ${plus ? 'aumentado' : 'disminuido'} en $${a}$, es igual a $${b}$. ¿Cuál es el número?`,
      define: r`Sea $x$ el número que buscamos.`,
      planText: r`Traduce cada frase: «${MULT[k][1]} del número» es $${k}x$; «${plus ? 'aumentado' : 'disminuido'} en $${a}$» es ${plus ? 'sumar' : 'restar'} $${a}$; «es igual a $${b}$» es la igualdad.`,
      planMath: `${fmt.terms([[k, 'x'], [plus ? a : -a, '']])} = ${b}`,
      ask: { prompt: r`¿Cómo se escribe «${MULT[k][1]} del número»?`, answer: ans.expr(`${k}x`) },
      L: [xt(k), kt(plus ? a : -a)],
      R: [kt(b)],
      x0,
      answer: ans.num(x0),
      conclusion: r`El número es $${x0}$. Comprobación: ${MULT[k][1]} de $${x0}$ es $${k * x0}$, y ${plus ? 'aumentado' : 'disminuido'} en $${a}$ da $${b}$.`,
      hints: [r`Llama $x$ al número y escribe cada frase con símbolos.`, r`«Es igual a» indica el signo $=$.`],
      seconds: 60,
    });
  }

  if (kind === 'igualar') {
    let k = 3, x0 = 5, a = 4, b = 6;
    for (let i = 0; i < 100; i++) {
      k = rng.int(2, 5);
      x0 = rng.int(2, 14);
      a = rng.int(1, 12);
      b = (k - 1) * x0 - a;
      if (b >= 1 && b <= 20) break;
    }
    return build({
      variant: 'numeros',
      statement: r`${MULT[k][0]} de un número, disminuido en $${a}$, es igual al número aumentado en $${b}$. ¿Cuál es el número?`,
      define: r`Sea $x$ el número que buscamos.`,
      planText: r`El lado izquierdo es «${MULT[k][1]} del número, disminuido en $${a}$»; el lado derecho es «el número aumentado en $${b}$». Iguálalos.`,
      planMath: `${fmt.terms([[k, 'x'], [-a, '']])} = ${fmt.terms([[1, 'x'], [b, '']])}`,
      ask: { prompt: r`¿Cómo se escribe «el número aumentado en $${b}$»?`, answer: ans.expr(`x + ${b}`) },
      L: [xt(k), kt(-a)],
      R: [xt(1), kt(b)],
      x0,
      answer: ans.num(x0),
      conclusion: r`El número es $${x0}$. Comprobación: ${MULT[k][1]} de $${x0}$ es $${k * x0}$; menos $${a}$ da $${k * x0 - a}$, que es igual a $${x0} + ${b}$.`,
      hints: [r`Cada lado de la ecuación describe la misma cantidad con palabras distintas.`, r`Después de plantear, junta las $x$ en un lado.`],
      seconds: 90,
    });
  }

  if (kind === 'consecutivos') {
    const n = level === 2 ? 3 : rng.pick([3, 3, 4]);
    const type = level === 2 ? 'enteros' : rng.pick(['enteros', 'pares', 'impares']);
    const s = type === 'enteros' ? 1 : 2;
    const x0 = type === 'enteros' ? rng.int(4, 40) : type === 'pares' ? 2 * rng.int(2, 20) : 2 * rng.int(2, 20) + 1;
    const S = n * x0 + (s * n * (n - 1)) / 2;
    const L: Item[] = [xt(1)];
    for (let j = 1; j < n; j++) L.push(grp(1, 1, s * j));
    const adj = type === 'enteros' ? 'enteros consecutivos' : type === 'pares' ? 'enteros pares consecutivos' : 'enteros impares consecutivos';
    const nWord = n === 3 ? 'tres' : 'cuatro';
    const next = ['x', ...Array.from({ length: n - 1 }, (_, j) => `x + ${s * (j + 1)}`)];
    return build({
      variant: 'numeros',
      statement: r`La suma de ${nWord} ${adj} es $${S}$. ¿Cuál es el menor de ellos?`,
      define: r`Sea $x$ el menor de los ${nWord} números. Los siguientes ${type === 'enteros' ? 'enteros consecutivos' : type === 'pares' ? 'pares consecutivos' : 'impares consecutivos'} se obtienen sumando ${s === 1 ? '$1$ cada vez' : '$2$ cada vez'}: $${next.join(', \\ ')}$.`,
      planText: r`La suma de los ${n} números es $${S}$.`,
      planMath: `${sideTex(L)} = ${S}`,
      askDefine: { prompt: r`Si el menor es $x$, ¿cuál es el ${n === 3 ? 'tercer' : 'cuarto'} número de la lista?`, answer: ans.expr(`x + ${s * (n - 1)}`) },
      L,
      R: [kt(S)],
      x0,
      answer: ans.num(x0),
      conclusion: r`El menor es $${x0}$ (los números son $${Array.from({ length: n }, (_, j) => x0 + s * j).join(', \\ ')}$, y suman $${S}$).`,
      hints: [r`Si el menor es $x$, el siguiente ${s === 1 ? 'entero' : type === 'pares' ? 'par' : 'impar'} es $x + ${s}$.`, r`Suma todas las expresiones y iguala a $${S}$.`],
      seconds: 100,
    });
  }

  // dos números: el mayor es k veces el menor, más o menos p
  let k = 3, x0 = 5, p = 4, plus = false;
  for (let i = 0; i < 100; i++) {
    k = rng.int(2, 4);
    x0 = rng.int(4, 18);
    p = rng.int(2, 9);
    plus = rng.bool();
    if (k * x0 + (plus ? p : -p) > x0 + 1) break;
  }
  const big = k * x0 + (plus ? p : -p);
  const S = x0 + big;
  return build({
    variant: 'numeros',
    statement: r`Dos números suman $${S}$. El mayor es ${MULT[k][1]} del menor, ${plus ? 'más' : 'menos'} $${p}$. ¿Cuál es el menor?`,
    define: r`Sea $x$ el número menor. Entonces el mayor es «${MULT[k][1]} del menor, ${plus ? 'más' : 'menos'} $${p}$»: $${fmt.terms([[k, 'x'], [plus ? p : -p, '']])}$.`,
    planText: r`La suma de los dos números es $${S}$.`,
    planMath: `x + (${fmt.terms([[k, 'x'], [plus ? p : -p, '']])}) = ${S}`,
    askDefine: { prompt: r`Si el número menor es $x$, ¿cómo se escribe el mayor?`, answer: ans.expr(fmt.terms([[k, 'x'], [plus ? p : -p, '']]).replace(/\s/g, '')) },
    L: [xt(1), grp(1, k, plus ? p : -p)],
    R: [kt(S)],
    x0,
    answer: ans.num(x0),
    conclusion: r`El menor es $${x0}$ y el mayor es $${big}$; suman $${S}$, como pedía el problema.`,
    hints: [r`Elige $x$ para el número menor y escribe el mayor usando $x$.`, r`La ecuación sale de «los dos números suman $${S}$».`],
    seconds: 100,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: mezclas                                                        */
/* -------------------------------------------------------------------------- */

const SHOWS = ['una obra de teatro', 'un concierto escolar', 'un partido de futbol', 'una función de cine', 'una feria de ciencias', 'un festival de música'];
const PRODUCTS: { prod: string; art: string; sell: string }[] = [
  { prod: 'café', art: 'el café', sell: 'la mezcla' },
  { prod: 'nuez', art: 'la nuez', sell: 'la mezcla de frutos secos' },
  { prod: 'té', art: 'el té', sell: 'la mezcla de té' },
  { prod: 'arroz', art: 'el arroz', sell: 'la mezcla de arroz' },
];

function mezclas(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['boletos'] : level === 2 ? ['boletos', 'precio'] : ['precio', 'solucion', 'solucion'];
  const kind = rng.pick(kinds);

  if (kind === 'boletos') {
    let a = 80, b = 40, x0 = 50, y0 = 70;
    for (let i = 0; i < 100; i++) {
      b = rng.pick([20, 25, 30, 35, 40, 45, 50, 60]);
      a = b + rng.pick([10, 15, 20, 25, 30, 40, 50]);
      x0 = rng.int(20, 150);
      y0 = rng.int(20, 150);
      if (x0 !== y0) break;
    }
    const N = x0 + y0;
    const T = a * x0 + b * y0;
    const L: Item[] = [xt(a), { c: b, a: -1, b: N, g: true, inner: `${N} - x` }];
    return build({
      variant: 'mezclas',
      statement: r`En ${rng.pick(SHOWS)} se vendieron $${N}$ boletos. Los de adulto costaron ${mon(a)} y los de niño, ${mon(b)}. Si en total se recaudaron ${mon(T)}, ¿cuántos boletos de adulto se vendieron?`,
      define: r`Sea $x$ el número de boletos de adulto. Como en total hay $${N}$ boletos, los de niño son $${N} - x$.`,
      planText: r`Lo recaudado por adultos es $${a}x$ y lo recaudado por niños es $${b}(${N} - x)$. Las dos partes suman lo recaudado en total, ${mon(T)}.`,
      planMath: `${sideTex(L)} = ${T}`,
      askDefine: { prompt: r`Si se vendieron $x$ boletos de adulto, ¿cuántos boletos de niño se vendieron?`, answer: ans.expr(`${N} - x`) },
      L,
      R: [kt(T)],
      x0,
      answer: ans.num(x0, { unit: 'boletos' }),
      conclusion: r`Se vendieron $${x0}$ boletos de adulto (y $${y0}$ de niño). Comprobación: $${a}\cdot ${x0} + ${b}\cdot ${y0} = ${T}$.`,
      hints: [r`Si $x$ son los boletos de adulto, los de niño son el total menos $x$.`, r`Dinero de adultos + dinero de niños = dinero total.`],
      seconds: 120,
      calc: true,
    });
  }

  if (kind === 'precio') {
    let u = 1, v = 2, g = 10, b = 60, m = 4;
    for (let i = 0; i < 100; i++) {
      u = rng.int(1, 3);
      v = rng.int(1, 3);
      g = rng.pick([5, 10]);
      b = rng.pick([40, 50, 60, 70, 80, 90, 100, 120]);
      m = rng.int(2, 8);
      if (u !== v || rng.bool(0.3)) break;
    }
    const c = b + u * g;
    const a = c + v * g;
    const Lk = v * m;
    const x0 = u * m;
    const pr = rng.pick(PRODUCTS);
    const L: Item[] = [xt(a), kt(b * Lk)];
    const R: Item[] = [grp(c, 1, Lk)];
    return build({
      variant: 'mezclas',
      statement: r`${rng.pick(NAMES)} tiene $${Lk}$ kg de ${pr.prod} que cuesta ${mon(b)} el kilo. Quiere mezclarlo con ${pr.prod} de ${mon(a)} el kilo para vender ${pr.sell} a ${mon(c)} el kilo. ¿Cuántos kilogramos de ${pr.prod} de ${mon(a)} debe agregar?`,
      define: r`Sea $x$ la cantidad, en kg, de ${pr.prod} de ${mon(a)} el kilo que se agrega. La mezcla final pesa $x + ${Lk}$ kg.`,
      planText: r`El valor de lo que se mezcla es igual al valor de la mezcla. Valor del ${pr.prod} caro: $${a}x$. Valor del ${pr.prod} barato: $${b}\cdot ${Lk}$. Valor de la mezcla: $${c}(x + ${Lk})$.`,
      planMath: `${a}x + ${b}\\cdot ${Lk} = ${c}(x + ${Lk})`,
      askDefine: { prompt: r`Si se agregan $x$ kg, ¿cuántos kilogramos pesa la mezcla final?`, answer: ans.expr(`x + ${Lk}`) },
      L,
      R,
      x0,
      answer: ans.num(x0, { unit: 'kg' }),
      conclusion: r`Debe agregar $${x0}$ kg de ${pr.prod} de ${mon(a)} el kilo. Comprobación: valor total $${a}\cdot ${x0} + ${b}\cdot ${Lk} = ${a * x0 + b * Lk}$ y $${c}\cdot ${x0 + Lk} = ${c * (x0 + Lk)}$.`,
      hints: [r`El dinero (valor) se conserva al mezclar: lo que valen las partes es lo que vale la mezcla.`, r`Valor = precio por kilo × kilos.`],
      seconds: 120,
      calc: true,
    });
  }

  // solución: porcentaje de ácido
  let u = 1, v = 2, g = 5, b = 10, m = 4;
  for (let i = 0; i < 100; i++) {
    u = rng.int(1, 3);
    v = rng.int(1, 3);
    g = rng.pick([5, 10]);
    b = rng.pick([5, 10, 15, 20]);
    m = rng.int(2, 6) * (rng.bool() ? 1 : 2);
    if (b + (u + v) * g <= 90) break;
  }
  const c = b + u * g;
  const a = c + v * g;
  const Lk = v * m * 2;
  const x0 = u * m * 2;
  const L: Item[] = [xt(a), kt(b * Lk)];
  const R: Item[] = [grp(c, 1, Lk)];
  const pure = (b * Lk) / 100;
  const liquid = rng.pick(['ácido', 'alcohol', 'sal', 'jugo concentrado']);
  return build({
    variant: 'mezclas',
    statement: r`¿Cuántos litros de una solución con $${a}\%$ de ${liquid} deben agregarse a $${Lk}$ litros de una solución con $${b}\%$ de ${liquid} para obtener una mezcla con $${c}\%$ de ${liquid}?`,
    define: r`Sea $x$ la cantidad, en litros, de la solución al $${a}\%$ que se agrega. La mezcla final tiene $x + ${Lk}$ litros.`,
    planText: r`La cantidad de ${liquid} puro se conserva: lo que aporta cada solución suma lo que hay en la mezcla. Cantidad = porcentaje (como decimal) × litros.`,
    planMath: `${fmt.num(a / 100)}x + ${fmt.num(b / 100)}\\cdot ${Lk} = ${fmt.num(c / 100)}(x + ${Lk})`,
    ask: { prompt: r`¿Cuántos litros de ${liquid} puro hay en los $${Lk}$ litros de solución al $${b}\%$?`, answer: ans.num(pure) },
    extra: [
      step(
        r`Multiplica toda la ecuación por $100$ para trabajar sin decimales (y con los porcentajes tal cual).`,
        `${sideTex(L)} = ${sideTex(R)}`,
      ),
    ],
    L,
    R,
    x0,
    answer: ans.num(x0, { unit: 'litros' }),
    conclusion: r`Se deben agregar $${x0}$ litros de la solución al $${a}\%$. Comprobación: ${liquid} puro $${fmt.num((a * x0) / 100)} + ${fmt.num(pure)} = ${fmt.num((c * (x0 + Lk)) / 100)}$ litros, que es el $${c}\%$ de $${x0 + Lk}$ litros.`,
    hints: [r`El ${liquid} puro de las dos soluciones es el ${liquid} de la mezcla.`, r`Para $${a}\%$ escribe $${fmt.num(a / 100)}$ y multiplica por los litros.`],
    seconds: 150,
    calc: true,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: distancia, velocidad y tiempo                                  */
/* -------------------------------------------------------------------------- */

const VEHICLES: { en: string; plural: string; lo: number; hi: number; step: number }[] = [
  { en: 'en bicicleta', plural: 'ciclistas', lo: 12, hi: 30, step: 2 },
  { en: 'en auto', plural: 'automovilistas', lo: 60, hi: 110, step: 5 },
  { en: 'en tren', plural: 'trenes', lo: 80, hi: 140, step: 10 },
];

function movimiento(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['encuentro'] : level === 2 ? ['encuentro', 'alcance'] : ['alcance', 'redondo', 'redondo'];
  const kind = rng.pick(kinds);
  const [n1, n2] = rng.pickN(NAMES, 2);
  const veh = rng.pick(VEHICLES);

  if (kind === 'encuentro') {
    let v1 = 15, v2 = 20, t0 = 3;
    for (let i = 0; i < 100; i++) {
      v1 = veh.lo + veh.step * rng.int(0, Math.floor((veh.hi - veh.lo) / veh.step));
      v2 = veh.lo + veh.step * rng.int(0, Math.floor((veh.hi - veh.lo) / veh.step));
      t0 = rng.int(2, level === 1 ? 4 : 6);
      if (v1 !== v2) break;
    }
    const D = (v1 + v2) * t0;
    const L: Item[] = [xt(v1), xt(v2)];
    return build({
      variant: 'movimiento',
      statement: r`${n1} y ${n2} salen a la misma hora de dos ciudades que están a $${D}$ km una de la otra y viajan ${veh.en} una hacia la otra por la misma carretera. ${n1} va a $${v1}$ km/h y ${n2} a $${v2}$ km/h. ¿Cuántas horas pasan hasta que se encuentran?`,
      define: r`Sea $x$ el tiempo, en horas, que viajan hasta encontrarse. Los dos viajan el mismo tiempo porque salen a la vez.`,
      planText: r`Distancia = velocidad × tiempo. ${n1} recorre $${v1}x$ km y ${n2} recorre $${v2}x$ km. Cuando se encuentran, las dos distancias suman los $${D}$ km que separaban las ciudades.`,
      planMath: `${v1}x + ${v2}x = ${D}`,
      ask: { prompt: r`¿Cuántos kilómetros recorre ${n1} en $x$ horas?`, answer: ans.expr(`${v1}x`) },
      L,
      R: [kt(D)],
      x0: t0,
      answer: ans.num(t0, { unit: 'horas' }),
      conclusion: r`Se encuentran después de $${t0}$ horas. Comprobación: ${n1} recorre $${v1 * t0}$ km, ${n2} recorre $${v2 * t0}$ km, y $${v1 * t0} + ${v2 * t0} = ${D}$.`,
      hints: [r`Las distancias recorridas por los dos suman la distancia total entre las ciudades.`, r`Usa $d = vt$ para cada uno, con el mismo tiempo $x$.`],
      seconds: 80,
    });
  }

  if (kind === 'alcance') {
    let v1 = 40, v2 = 60, h = 2, x0 = 4;
    let found = false;
    for (let i = 0; i < 400 && !found; i++) {
      v1 = veh.lo + veh.step * rng.int(0, Math.floor((veh.hi - veh.lo) / veh.step));
      v2 = veh.lo + veh.step * rng.int(0, Math.floor((veh.hi - veh.lo) / veh.step));
      h = rng.int(1, 4);
      if (v2 <= v1) continue;
      if ((v1 * h) % (v2 - v1) !== 0) continue;
      x0 = (v1 * h) / (v2 - v1);
      if (x0 >= 2 && x0 <= 12) found = true;
    }
    if (!found) {
      v1 = 60;
      v2 = 90;
      h = 2;
      x0 = 4;
    }
    return build({
      variant: 'movimiento',
      statement: r`${n1} sale ${veh.en} de su casa a $${v1}$ km/h. ${horasTxt(h)} más tarde sale ${n2} del mismo lugar, por la misma ruta y ${veh.en}, a $${v2}$ km/h. ¿Cuántas horas viaja ${n2} hasta alcanzar a ${n1}?`,
      define: r`Sea $x$ el tiempo, en horas, que viaja ${n2} hasta alcanzar a ${n1}. Como ${n1} salió $${h}$ ${h === 1 ? 'hora' : 'horas'} antes, ha viajado $x + ${h}$ horas.`,
      planText: r`Cuando ${n2} lo alcanza, los dos han recorrido la **misma distancia**. ${n1} recorre $${v1}(x + ${h})$ km y ${n2} recorre $${v2}x$ km.`,
      planMath: `${v1}(x + ${h}) = ${v2}x`,
      askDefine: { prompt: r`¿Cuántas horas ha viajado ${n1} cuando ${n2} lleva $x$ horas de viaje?`, answer: ans.expr(`x + ${h}`) },
      L: [grp(v1, 1, h)],
      R: [xt(v2)],
      x0,
      answer: ans.num(x0, { unit: 'horas' }),
      conclusion: r`${n2} viaja $${x0}$ horas. Comprobación: ${n2} recorre $${v2 * x0}$ km y ${n1} recorre $${v1}\cdot ${x0 + h} = ${v1 * (x0 + h)}$ km.`,
      hints: [r`Al alcanzarlo, las dos distancias son iguales.`, r`El tiempo de quien salió antes es el tiempo del otro más $${h}$.`],
      seconds: 110,
    });
  }

  // redondo: ida a v1, vuelta a v2, tiempo total T
  const speeds = [30, 40, 50, 60, 75, 80, 90, 100];
  let v1 = 60, v2 = 40, d0 = 120, T = 5;
  let ok = false;
  for (let i = 0; i < 600 && !ok; i++) {
    v1 = rng.pick(speeds);
    v2 = rng.pick(speeds);
    if (v1 === v2) continue;
    d0 = 10 * rng.int(6, 50);
    const total = Frac.of(d0, v1).add(Frac.of(d0, v2));
    if (!total.isInt() || total.n > 12 || total.n < 3) continue;
    T = total.n;
    ok = true;
  }
  if (!ok) {
    v1 = 60;
    v2 = 40;
    d0 = 120;
    T = 5;
  }
  const LT: FT[] = [{ s: 1, a: 1, b: 0, d: v1 }, { s: 1, a: 1, b: 0, d: v2 }];
  return {
    variant: 'movimiento',
    statement: r`Un autobús va de una ciudad a otra a $${v1}$ km/h y regresa por la misma carretera a $${v2}$ km/h. El viaje redondo dura $${T}$ horas en total (sin contar paradas). ¿Qué distancia hay entre las dos ciudades?`,
    answer: ans.num(d0, { unit: 'km' }),
    oracle: { kind: 'roots', lhs: fracSideEx(LT, 0), rhs: String(T), var: 'x' },
    seconds: 150,
    hints: [r`Tiempo = distancia ÷ velocidad. La distancia $x$ es la misma de ida y de vuelta.`, r`El tiempo de ida más el tiempo de vuelta es el tiempo total.`],
    solution: [
      step(r`Sea $x$ la distancia, en km, entre las dos ciudades. Es la misma de ida y de vuelta.`),
      step(
        r`Tiempo = distancia ÷ velocidad. Ida: $\frac{x}{${v1}}$ horas. Vuelta: $\frac{x}{${v2}}$ horas. Sumadas dan $${T}$ horas.`,
        `${fracSideTex(LT, 0)} = ${T}`,
        { prompt: r`¿Cuántas horas tarda la ida si la distancia es $x$ km?`, answer: ans.expr(`x/${v1}`) },
      ),
      ...clearFractions(LT, 0, [], T, Frac.of(d0)),
      step(r`Hay $${d0}$ km entre las ciudades. Comprobación: ida $${d0} \div ${v1} = ${fmt.num(Frac.of(d0, v1))}$ h, vuelta $${d0} \div ${v2} = ${fmt.num(Frac.of(d0, v2))}$ h; suman $${T}$ h.`),
    ],
  };
}

const horasTxt = (h: number): string => (h === 1 ? 'Una hora' : `${['', '', 'Dos', 'Tres', 'Cuatro'][h]} horas`);

/* -------------------------------------------------------------------------- */
/*  Variante 4: interés simple                                                 */
/* -------------------------------------------------------------------------- */

function interes(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? 'reparto' : level === 2 ? 'reparto' : rng.pick(['reparto', 'mas']);
  const name = rng.pick(NAMES);
  let r1 = 4, r2 = 7;
  for (let i = 0; i < 50; i++) {
    r1 = rng.int(2, 8);
    r2 = rng.int(3, 11);
    if (r1 !== r2) break;
  }

  if (kind === 'reparto') {
    const x0 = 500 * rng.int(2, 16);
    const y0 = 500 * rng.int(2, 16);
    const M = x0 + y0;
    const I = (r1 * x0 + r2 * y0) / 100;
    const L: Item[] = [xt(r1), { c: r2, a: -1, b: M, g: true, inner: `${M} - x` }];
    const R: Item[] = [kt(100 * I)];
    return build({
      variant: 'interes',
      statement: r`${name} invirtió ${mon(M)} en dos cuentas con interés simple: una paga $${r1}\%$ anual y la otra, $${r2}\%$ anual. Al cabo de un año recibió ${mon(I)} de intereses en total. ¿Cuánto invirtió en la cuenta que paga $${r1}\%$?`,
      define: r`Sea $x$ el dinero, en pesos, invertido al $${r1}\%$. El resto, $${M} - x$, está invertido al $${r2}\%$.`,
      planText: r`Interés = tasa × capital (durante un año). La cuenta al $${r1}\%$ da $${fmt.num(r1 / 100)}x$ y la cuenta al $${r2}\%$ da $${fmt.num(r2 / 100)}(${M} - x)$. Juntas dan ${mon(I)}.`,
      planMath: `${fmt.num(r1 / 100)}x + ${fmt.num(r2 / 100)}(${M} - x) = ${I}`,
      askDefine: { prompt: r`Si se invierten $x$ pesos al $${r1}\%$, ¿cuánto dinero queda para la otra cuenta?`, answer: ans.expr(`${M} - x`) },
      extra: [
        step(r`Multiplica toda la ecuación por $100$ para quitar los decimales.`, `${sideTex(L)} = ${sideTex(R)}`),
      ],
      L,
      R,
      x0,
      answer: ans.num(x0, { unit: 'pesos' }),
      conclusion: r`Invirtió ${mon(x0)} al $${r1}\%$ (y ${mon(y0)} al $${r2}\%$). Comprobación: $${fmt.num(r1 / 100)}\cdot ${x0} + ${fmt.num(r2 / 100)}\cdot ${y0} = ${fmt.num((r1 * x0) / 100)} + ${fmt.num((r2 * y0) / 100)} = ${I}$.`,
      hints: [r`Si $x$ está en una cuenta, en la otra hay el total menos $x$.`, r`Interés total = interés de la primera cuenta + interés de la segunda.`],
      seconds: 140,
      calc: true,
    });
  }

  // La segunda cuenta tiene p pesos más que la primera.
  const x0 = 500 * rng.int(2, 14);
  const pExtra = 500 * rng.int(1, 8);
  const I = (r1 * x0 + r2 * (x0 + pExtra)) / 100;
  const L: Item[] = [xt(r1), grp(r2, 1, pExtra)];
  const R: Item[] = [kt(100 * I)];
  return build({
    variant: 'interes',
    statement: r`${name} invirtió cierta cantidad al $${r1}\%$ anual y, en otra cuenta, ${mon(pExtra)} más que esa cantidad al $${r2}\%$ anual (interés simple). Al cabo de un año ganó ${mon(I)} en total. ¿Cuánto invirtió al $${r1}\%$?`,
    define: r`Sea $x$ el dinero, en pesos, invertido al $${r1}\%$. En la otra cuenta hay $x + ${pExtra}$ pesos.`,
    planText: r`Interés = tasa × capital. Primera cuenta: $${fmt.num(r1 / 100)}x$. Segunda cuenta: $${fmt.num(r2 / 100)}(x + ${pExtra})$. Juntas dan ${mon(I)}.`,
    planMath: `${fmt.num(r1 / 100)}x + ${fmt.num(r2 / 100)}(x + ${pExtra}) = ${I}`,
    askDefine: { prompt: r`Si se invierten $x$ pesos al $${r1}\%$, ¿cuánto dinero hay en la otra cuenta?`, answer: ans.expr(`x + ${pExtra}`) },
    extra: [step(r`Multiplica toda la ecuación por $100$ para quitar los decimales.`, `${sideTex(L)} = ${sideTex(R)}`)],
    L,
    R,
    x0,
    answer: ans.num(x0, { unit: 'pesos' }),
    conclusion: r`Invirtió ${mon(x0)} al $${r1}\%$ y ${mon(x0 + pExtra)} al $${r2}\%$. Comprobación: $${fmt.num((r1 * x0) / 100)} + ${fmt.num((r2 * (x0 + pExtra)) / 100)} = ${I}$.`,
    hints: [r`Llama $x$ a la cantidad de la primera cuenta y escribe la segunda en términos de $x$.`, r`El interés de cada cuenta es tasa × capital; súmalos.`],
    seconds: 140,
    calc: true,
  });
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/problemas-lineales',

  lesson: {
    intro: r`Un problema verbal cuenta una situación con palabras; modelarlo es traducirla a una ecuación. El proceso siempre es el mismo: elegir la incógnita y decir qué representa, escribir cada cantidad en términos de ella, encontrar la **relación** que iguala dos cantidades (una suma, un total, una distancia igual) y resolver. Al final, se responde con unidades y se comprueba en el enunciado.`,

    visual: {
      text: r`En un problema de distancia y tiempo, cada viajero es una recta: la distancia $d = vt$ crece con el tiempo y su inclinación es la velocidad. En la primera figura, la recta \azul{azul} es quien sale de la ciudad A a $60$ km/h y la recta \naranja{naranja} es quien sale de la ciudad B (a $300$ km) a $40$ km/h, avanzando hacia A. La ecuación del encuentro, $\azul{60t} + \naranja{40t} = 300$, dice que las dos distancias recorridas suman $300$. El punto \rojo{rojo} donde las rectas se cruzan es el instante del encuentro: $t = 3$ horas.

La segunda figura muestra cómo organizar un problema de mezclas: una tabla con una fila por ingrediente y una fila para la mezcla. Lo que se **conserva** (el dinero, el ácido puro) en la fila de abajo es la suma de las filas de arriba; esa suma es la ecuación.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 8],
            y: [-20, 340],
            fns: [
              { expr: '60x', color: 'azul', label: r`60t`, domain: [0, 5] },
              { expr: '300 - 40x', color: 'naranja', label: r`300 - 40t`, domain: [0, 7.5] },
            ],
            vlines: [{ at: 3, color: 'verde', dashed: true, label: r`t = 3` }],
            points: [{ x: 3, y: 180, color: 'rojo', label: r`(3, 180)` }],
            xLabel: 't (h)',
            yLabel: 'km',
            alt: `Dos rectas en un plano de tiempo contra distancia. La azul sube desde el origen a sesenta kilómetros por hora y la naranja baja desde trescientos kilómetros. Se cruzan en el punto rojo, a las tres horas, donde una línea verde punteada marca el tiempo del encuentro.`,
          }),
          caption: r`\azul{$60t$} (lo que ha recorrido el primero) y \naranja{$300 - 40t$} (la posición del segundo medida desde A) coinciden en $t = 3$.`,
        },
        {
          figure: table({
            headers: [r`Ingrediente`, r`Kilos`, r`Precio por kilo`, r`Valor`],
            rows: [
              [r`Barato`, r`$20$`, r`$\$50$`, r`$\$50 \cdot 20$`],
              [r`Caro`, r`\azul{$x$}`, r`$\$80$`, r`$\$80x$`],
              [r`Mezcla`, r`$x + 20$`, r`$\$60$`, r`$\$60(x + 20)$`],
            ],
            alt: `Tabla de una mezcla con tres filas: el ingrediente barato con veinte kilos a cincuenta pesos, el caro con x kilos a ochenta pesos y la mezcla con x más veinte kilos a sesenta pesos. La última columna da el valor de cada fila.`,
          }),
          caption: r`El valor de la mezcla es la suma de los valores de las partes: $80x + 50\cdot 20 = 60(x + 20)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Un problema verbal es una historia que hay que traducir. Tu trabajo es ser intérprete entre el español y el álgebra. ' +
        'Primero, decide quién es la incógnita y dilo con claridad: sea equis el número de boletos de adulto, o sea equis el tiempo en horas. Sin esto, nada lo que sigue tiene sentido. ' +
        'Segundo, escribe todo lo demás usando equis. Si hay cien boletos en total y equis son de adulto, los de niño son cien menos equis. ' +
        'Tercero, busca la relación: algo que sea igual a otra cosa. El dinero de los adultos más el dinero de los niños es igual al total recaudado. Dos viajeros se encuentran cuando sus distancias suman la distancia entre las ciudades. ' +
        'Cuarto, resuelve la ecuación como ya sabes. ' +
        'Y por último, responde con una frase completa y con unidades, y comprueba que tu respuesta cumple lo que dice el problema, no solo la ecuación.',
      mnemonic: 'Incógnita, expresiones, relación, resolver, responder con unidades.',
      selfTalk: 'Elige un problema de mezclas o de viajes y explica en voz alta qué cantidad llamarías equis y cuál es la igualdad que usarías.',
    },

    reading: {
      text: r`**Definición.** Modelar un problema con una ecuación lineal es traducir una situación a una ecuación de primer grado en una incógnita cuya solución responde la pregunta.

**Procedimiento.**

1. Lee el problema completo e identifica qué se pide. Define la incógnita con una frase: «Sea $x$ el … (con unidades)».
2. Escribe las demás cantidades en términos de $x$ (por ejemplo, $N - x$ si el total es $N$).
3. Identifica la relación que se cumple y escríbela como una ecuación.
4. Resuelve la ecuación.
5. Responde con una frase, con unidades, y comprueba que el resultado cumple las condiciones del enunciado.

**Relaciones frecuentes.**

- **Números:** consecutivos $x,\ x + 1,\ x + 2$; pares o impares consecutivos $x,\ x + 2,\ x + 4$.
- **Mezclas:** (cantidad)(valor unitario) de las partes suma (cantidad)(valor unitario) de la mezcla. Los porcentajes se usan como decimales.
- **Distancia-tiempo:** $d = vt$. En un encuentro las distancias suman la distancia total; en un alcance las distancias son iguales.
- **Interés simple:** $I = Crt$ (capital × tasa × tiempo).

**Notas.**

- Toda cantidad debe tener las mismas unidades (horas con horas, km con km).
- Una respuesta matemáticamente correcta puede no tener sentido (tiempo negativo, número de personas fraccionario): revisa siempre el contexto.`,
      terms: [
        { term: 'Incógnita', def: r`Cantidad desconocida que se representa con una letra y que el problema pide hallar.` },
        { term: 'Enteros consecutivos', def: r`Enteros que se siguen uno tras otro: $n,\ n + 1,\ n + 2,\ldots$` },
        { term: 'Interés simple', def: r`Interés que se calcula siempre sobre el capital inicial: $I = Crt$.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve un problema de **encuentro** con la exploración. Dos viajeros parten a la vez, uno de cada extremo de una ruta de $300$ km, y se acercan entre sí; tú controlas la velocidad $a$ del primero y la velocidad $b$ del segundo. **Predice** primero: si el primero va mucho más rápido, ¿el encuentro ocurre más cerca de A o de B? Mueve $a$ y $b$ y comprueba. Luego busca valores de $a$ y $b$ para que se encuentren exactamente a las $4$ horas y escribe la ecuación $at + bt = 300$ que lo explica. Por último, escribe un problema verbal con esos datos para un compañero.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 20, max: 80, step: 5, value: 60 },
          { name: 'b', label: 'b', min: 20, max: 80, step: 5, value: 40 },
        ],
        graph: graph({
          x: [-0.5, 8],
          y: [-20, 340],
          fns: [
            { expr: 'a*x', color: 'azul', domain: [0, 8] },
            { expr: '300 - b*x', color: 'naranja', domain: [0, 8] },
          ],
          vlines: [{ at: '300/(a + b)', color: 'verde', dashed: true }],
          points: [{ x: '300/(a + b)', y: '300*a/(a + b)', color: 'rojo' }],
          xLabel: 't (h)',
          yLabel: 'km',
          alt: `Una recta azul que sube desde el origen con pendiente a y una recta naranja que baja desde trescientos kilómetros con pendiente menos b, que se cruzan en un punto rojo; una línea verde punteada marca el tiempo del encuentro.`,
        }),
        readouts: [
          { label: r`Tiempo del encuentro $t = \frac{300}{a + b}$ (h)`, expr: '300/(a + b)', decimals: 2 },
          { label: r`Distancia que recorre el primero (km)`, expr: '300*a/(a + b)', decimals: 1 },
        ],
        prompt: r`La recta \azul{azul} es lo que recorre el primero ($a$ km/h) y la \naranja{naranja} es lo que falta por recorrer al segundo ($b$ km/h). Se cruzan en el encuentro.`,
      },
    },

    formulas: [
      r`d = vt`,
      r`\text{Encuentro: } v_1 t + v_2 t = D \qquad \text{Alcance: } v_1 (t + h) = v_2 t`,
      r`\text{Interés simple: } I = Crt`,
      r`\text{Mezcla: } c_1 x + c_2 y = c\,(x + y)`,
    ],

    mistakes: [
      {
        wrong: r`«Un número disminuido en $7$ es $12$» $\;\Rightarrow\; 7 - x = 12$`,
        right: r`$x - 7 = 12$`,
        why: r`«Disminuido en $7$» significa restar $7$ **al número**, no restar el número de $7$. Traduce frase por frase y revisa el orden de la resta.`,
      },
      {
        wrong: r`Interés al $5\%$ de $x$: $5x$`,
        right: r`$0.05x$`,
        why: r`Un porcentaje se usa como decimal: $5\% = \frac{5}{100} = 0.05$. Si prefieres no usar decimales, multiplica toda la ecuación por $100$.`,
      },
      {
        wrong: r`Dos viajeros que se acercan: $v_1 t = v_2 t$`,
        right: r`$v_1 t + v_2 t = D$`,
        why: r`Cuando se acercan desde extremos opuestos, lo que uno recorre **más** lo que recorre el otro es la distancia total. Igualar las distancias solo funciona en un alcance (mismo punto de partida y misma meta).`,
      },
    ],

    realWorld: r`Planear una ruta de reparto, mezclar un producto con la concentración deseada, repartir una inversión entre dos cuentas o calcular cuándo se encontrarán dos trenes son problemas que se resuelven así. Las empresas lo hacen cada día con hojas de cálculo que, por dentro, son estas mismas ecuaciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'mezclas':
        return mezclas(rng, level);
      case 'movimiento':
        return movimiento(rng, level);
      case 'interes':
        return interes(rng, level);
      default:
        return numeros(rng, level);
    }
  },
});

