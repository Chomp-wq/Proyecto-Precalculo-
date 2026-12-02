/**
 * Ley de cosenos: resolver triángulos con dos lados y el ángulo entre ellos (LAL) o con los tres lados (LLL).
 */
import { defineTopic, r, ans, step, fmt, graph, table, roundTo, isPerfectSquare } from '@/content/kit';
import type { Level, NumberAnswer, Problem, Rng, SolutionStep } from '@/core/types';
import { sinD, cosD, acosD, cosE, dec, stable, triFigure, asinD } from './_trig-triangulos-b';

const VARIANTS = ['lal-lado', 'lll-angulo', 'lal-resolver', 'aplicado'] as const;
type Variant = (typeof VARIANTS)[number];

const ANG = ['A', 'B', 'C'] as const;
const SIDE = ['a', 'b', 'c'] as const;

const pr = (s: string): string => `(${s})`;
const loose = (n: NumberAnswer, tol: number): NumberAnswer => ({ ...n, tol });

/** Pares de lados enteros (p, q) tales que, con ángulo de 60° o 120° entre ellos, el tercer lado también es entero. */
const NICE: Record<60 | 120, [number, number, number][]> = (() => {
  const out: Record<60 | 120, [number, number, number][]> = { 60: [], 120: [] };
  for (let p = 2; p <= 16; p++) {
    for (let q = p + 1; q <= 16; q++) {
      const c60 = p * p + q * q - p * q;
      const c120 = p * p + q * q + p * q;
      if (isPerfectSquare(c60)) out[60].push([p, q, Math.round(Math.sqrt(c60))]);
      if (isPerfectSquare(c120)) out[120].push([p, q, Math.round(Math.sqrt(c120))]);
    }
  }
  return out;
})();

/** Reparte los papeles: ángulo k entre los lados p y q; el lado desconocido es SIDE[k]. */
function roles(rng: Rng): { k: number; p: number; q: number } {
  const [k, p, q] = rng.shuffle([0, 1, 2]);
  return { k, p: Math.min(p, q), q: Math.max(p, q) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: lado a partir de dos lados y el ángulo entre ellos             */
/* -------------------------------------------------------------------------- */

function lalLado(rng: Rng, level: Level): Problem {
  const { k, p, q } = roles(rng);
  let s1 = 5;
  let s2 = 8;
  let K = 60;
  let c = 7;
  let decimals = 1;
  const nice = level === 1;
  for (let i = 0; i < 500; i++) {
    if (nice) {
      K = rng.pick([60, 120] as const);
      const [x, y, z] = rng.pick(NICE[K as 60 | 120]);
      [s1, s2] = rng.bool() ? [x, y] : [y, x];
      c = z;
      break;
    }
    if (level === 2) {
      K = rng.int(25, 150);
      s1 = rng.int(5, 25);
      s2 = rng.int(5, 25);
    } else {
      K = rng.int(100, 160);
      s1 = rng.int(40, 180) / 10;
      s2 = rng.int(40, 180) / 10;
    }
    if (K > 85 && K < 95) continue;
    c = Math.sqrt(s1 * s1 + s2 * s2 - 2 * s1 * s2 * cosD(K));
    if (!stable(c, decimals)) continue;
    break;
  }
  const kA = ANG[k], kS = SIDE[k];
  const pS = SIDE[p], qS = SIDE[q];
  const c2 = s1 * s1 + s2 * s2 - 2 * s1 * s2 * cosD(K);
  const cosK = cosD(K);

  const sides: { a?: string; b?: string; c?: string } = {};
  sides[pS] = `${s1}`;
  sides[qS] = `${s2}`;
  sides[kS] = r`\rojo{?}`;
  const shape: number[] = [0, 0, 0];
  shape[p] = s1;
  shape[q] = s2;
  shape[k] = c;
  const figure = triFigure({
    a: shape[0],
    b: shape[1],
    c: shape[2],
    sides,
    angles: { [kA]: fmt.deg(K) } as { A?: string; B?: string; C?: string },
    alt: `Triángulo ABC con los lados ${pS} y ${qS} conocidos, el ángulo ${kA} de ${K} grados entre ellos y el lado ${kS} marcado con un signo de interrogación.`,
  });

  const cosTex = nice ? (K === 60 ? r`\frac{1}{2}` : r`-\frac{1}{2}`) : dec(cosK, 4);
  const steps: SolutionStep[] = [
    step(
      r`Tienes dos lados y el ángulo que forman: la ley de cosenos se despeja directamente. El lado que falta, $${kS}$, es el opuesto al ángulo $${kA}$.`,
      r`${kS}^{2} = ${pS}^{2} + ${qS}^{2} - 2\,${pS}${qS}\cos ${kA}`,
    ),
    step(
      r`Calcula $\cos ${kA}$ con $${kA} = ${fmt.deg(K)}$${nice ? ' (es un valor conocido)' : ' (calculadora en modo grados)'}.`,
      r`\cos ${fmt.deg(K)} = ${cosTex}`,
      { prompt: r`¿Cuánto vale $\cos ${fmt.deg(K)}$?${nice ? ' Escríbelo como fracción.' : ' Redondea a cuatro decimales.'}`, answer: nice ? ans.frac(K === 60 ? 1 : -1, 2) : ans.rounded(cosK, 4) },
    ),
    step(
      r`Sustituye y calcula $${kS}^2$. Primero la multiplicación $2\,${pS}${qS}\cos ${kA}$ y después la suma y la resta.`,
      nice
        ? r`${kS}^{2} = ${fmt.num(s1)}^{2} + ${fmt.num(s2)}^{2} - 2\cdot ${fmt.num(s1)}\cdot ${fmt.num(s2)}\cdot ${pr(cosTex)} = ${c * c}`
        : r`${kS}^{2} = ${fmt.num(s1)}^{2} + ${fmt.num(s2)}^{2} - 2\cdot ${fmt.num(s1)}\cdot ${fmt.num(s2)}\cdot ${pr(cosTex)} \approx ${dec(c2, 2)}`,
    ),
    step(
      r`Saca la raíz cuadrada (el lado es positivo).`,
      nice ? r`${kS} = \sqrt{${c * c}} = ${c}` : r`${kS} = \sqrt{${dec(c2, 2)}} \approx ${dec(c, decimals)}`,
    ),
  ];

  return {
    variant: 'lal-lado',
    statement: nice
      ? r`En el triángulo $ABC$, $${pS} = ${s1}$, $${qS} = ${s2}$ y $${kA} = ${fmt.deg(K)}$. Halla el lado $${kS}$.`
      : r`En el triángulo $ABC$, $${pS} = ${fmt.num(s1)}$, $${qS} = ${fmt.num(s2)}$ y $${kA} = ${fmt.deg(K)}$. Halla el lado $${kS}$. Redondea a una cifra decimal.`,
    figure,
    answer: nice ? ans.num(c) : ans.rounded(c, decimals),
    oracle: { kind: 'value', expr: `sqrt(${s1}^2+${s2}^2-2*${s1}*${s2}*${cosE(K)})` },
    calc: !nice,
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`El ángulo dado está **entre** los dos lados conocidos, y el lado que buscas es el que tiene enfrente: $${kS}^2 = ${pS}^2 + ${qS}^2 - 2${pS}${qS}\cos ${kA}$.`,
      r`Respeta el orden de las operaciones: primero $2${pS}${qS}\cos ${kA}$, luego restas. Al final, la raíz cuadrada.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo a partir de los tres lados                              */
/* -------------------------------------------------------------------------- */

function lllAngulo(rng: Rng, level: Level): Problem {
  let sides: number[] = [5, 7, 8];
  let angIdx = 1;
  const want: 'special' | 'any' | 'largest' = level === 1 ? 'special' : level === 2 ? 'any' : 'largest';
  const decimals = 1;
  for (let i = 0; i < 600; i++) {
    if (want === 'special') {
      const K = rng.pick([60, 120] as const);
      const [x, y, z] = rng.pick(NICE[K as 60 | 120]);
      // c es el lado opuesto al ángulo especial
      sides = rng.shuffle([x, y, z]);
      angIdx = sides.indexOf(z);
      if (new Set(sides).size < 3) continue;
      break;
    }
    const lo = want === 'largest' ? 4 : 5;
    const hi = want === 'largest' ? 16 : 20;
    const s = [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)];
    const [m1, m2, m3] = [...s].sort((u, v) => u - v);
    if (m1 + m2 <= m3 + 1 || new Set(s).size < 3) continue;
    sides = s;
    const mx = Math.max(...s);
    if (want === 'largest') angIdx = s.indexOf(mx);
    else angIdx = rng.int(0, 2);
    const [pp, qq] = [0, 1, 2].filter((j) => j !== angIdx);
    const cosv = (s[pp] ** 2 + s[qq] ** 2 - s[angIdx] ** 2) / (2 * s[pp] * s[qq]);
    const ang = acosD(cosv);
    if (!stable(ang, decimals) || Math.abs(cosv) < 0.08) continue;
    if (want === 'largest' && ang < 85 && rng.bool(0.7)) continue; // con frecuencia un ángulo obtuso
    break;
  }
  const [p, q] = [0, 1, 2].filter((j) => j !== angIdx);
  const kA = ANG[angIdx], kS = SIDE[angIdx];
  const pS = SIDE[p], qS = SIDE[q];
  const num = sides[p] ** 2 + sides[q] ** 2 - sides[angIdx] ** 2;
  const den = 2 * sides[p] * sides[q];
  const cosv = num / den;
  const ang = acosD(cosv);
  const special = level === 1;

  const figure = triFigure({
    a: sides[0],
    b: sides[1],
    c: sides[2],
    sides: { a: `${sides[0]}`, b: `${sides[1]}`, c: `${sides[2]}` },
    angles: level === 3 ? {} : { [kA]: r`\rojo{?}` } as { A?: string; B?: string; C?: string },
    alt: `Triángulo ABC con los tres lados dados: a mide ${sides[0]}, b mide ${sides[1]} y c mide ${sides[2]}.`,
  });

  const steps: SolutionStep[] = [];
  if (level === 3) {
    steps.push(
      step(
        r`El ángulo mayor siempre está opuesto al lado mayor. El lado mayor es $${kS} = ${sides[angIdx]}$, así que el ángulo buscado es $${kA}$.`,
        r`\text{lado mayor: } ${kS} = ${sides[angIdx]} \;\Rightarrow\; \text{ángulo mayor: } ${kA}`,
        { prompt: r`¿Cuánto mide el lado mayor?`, answer: ans.num(sides[angIdx]) },
      ),
    );
  }
  steps.push(
    step(
      r`Despeja $\cos ${kA}$ en la ley de cosenos. El lado opuesto al ángulo que buscas, $${kS}$, es el que se resta en el numerador.`,
      r`\cos ${kA} = \frac{${pS}^{2} + ${qS}^{2} - ${kS}^{2}}{2\,${pS}${qS}}`,
    ),
    step(
      r`Sustituye los lados y calcula el numerador y el denominador.`,
      r`\cos ${kA} = \frac{${sides[p]}^{2} + ${sides[q]}^{2} - ${sides[angIdx]}^{2}}{2\cdot ${sides[p]}\cdot ${sides[q]}} = \frac{${num}}{${den}}${special ? r` = ${fmt.frac(num, den)}` : r` \approx ${dec(cosv, 4)}`}`,
      { prompt: r`¿Cuánto vale el numerador $${pS}^2 + ${qS}^2 - ${kS}^2$?`, answer: ans.num(num) },
    ),
    step(
      r`Usa la función inversa del coseno (tecla $\cos^{-1}$) con la calculadora en modo grados.${cosv < 0 ? ' El coseno es negativo, así que el ángulo es obtuso.' : ''}`,
      special ? r`${kA} = \arccos\left(${fmt.frac(num, den)}\right) = ${fmt.deg(ang)}` : r`${kA} = \arccos(${dec(cosv, 4)}) \approx ${fmt.deg(roundTo(ang, decimals))}`,
    ),
  );

  return {
    variant: 'lll-angulo',
    statement:
      level === 3
        ? r`Un triángulo tiene lados $a = ${sides[0]}$, $b = ${sides[1]}$ y $c = ${sides[2]}$. Halla su ángulo mayor, en grados. Redondea a una cifra decimal.`
        : special
          ? r`Un triángulo $ABC$ tiene lados $a = ${sides[0]}$, $b = ${sides[1]}$ y $c = ${sides[2]}$. Halla el ángulo $${kA}$ en grados.`
          : r`Un triángulo $ABC$ tiene lados $a = ${sides[0]}$, $b = ${sides[1]}$ y $c = ${sides[2]}$. Halla el ángulo $${kA}$ en grados. Redondea a una cifra decimal.`,
    figure,
    answer: special ? ans.num(Math.round(ang), { unit: 'grados' }) : loose(ans.rounded(ang, decimals, { unit: 'grados' }), 0.08),
    oracle: { kind: 'value', expr: `acos((${sides[p]}^2+${sides[q]}^2-${sides[angIdx]}^2)/(2*${sides[p]}*${sides[q]}))*180/pi` },
    calc: !special,
    seconds: level === 3 ? 110 : 90,
    hints: [
      level === 3
        ? r`El ángulo mayor es el opuesto al lado mayor. Despeja su coseno con $\cos ${kA} = \frac{${pS}^2 + ${qS}^2 - ${kS}^2}{2${pS}${qS}}$.`
        : r`Despeja el coseno del ángulo que buscas: $\cos ${kA} = \frac{${pS}^2 + ${qS}^2 - ${kS}^2}{2${pS}${qS}}$ (el lado opuesto es el que se resta).`,
      r`Si el coseno sale negativo, el ángulo es obtuso: no le quites el signo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: resolver el triángulo LAL (lado y ángulo)                      */
/* -------------------------------------------------------------------------- */

function lalResolver(rng: Rng, level: Level): Problem {
  const { k, p, q } = roles(rng);
  let s1 = 8;
  let s2 = 11;
  let K = 50;
  let c = 0;
  let ang = 0;
  for (let i = 0; i < 600; i++) {
    K = level === 2 ? rng.int(30, 110) : rng.int(35, 150);
    if (K > 85 && K < 95) continue;
    if (level === 2) {
      s1 = rng.int(6, 22);
      s2 = rng.int(6, 22);
    } else {
      s1 = rng.int(60, 200) / 10;
      s2 = rng.int(60, 200) / 10;
    }
    if (s1 === s2) continue;
    c = Math.sqrt(s1 * s1 + s2 * s2 - 2 * s1 * s2 * cosD(K));
    const short = Math.min(s1, s2);
    ang = asinD((short * sinD(K)) / c);
    if (!stable(c, 1) || !stable(ang, 1)) continue;
    break;
  }
  const kA = ANG[k], kS = SIDE[k];
  const pS = SIDE[p], qS = SIDE[q];
  // El ángulo pedido es el opuesto al lado más corto de los dos dados.
  const shortIsP = s1 < s2;
  const sIdx = shortIsP ? p : q;
  const sS = SIDE[sIdx];
  const sA = ANG[sIdx];
  const shortV = Math.min(s1, s2);
  const c2 = s1 * s1 + s2 * s2 - 2 * s1 * s2 * cosD(K);
  const sinNum = (shortV * sinD(K)) / c;

  const sides: { a?: string; b?: string; c?: string } = {};
  sides[pS] = fmt.num(s1);
  sides[qS] = fmt.num(s2);
  sides[kS] = r`\rojo{?}`;
  const shape: number[] = [0, 0, 0];
  shape[p] = s1;
  shape[q] = s2;
  shape[k] = c;
  const figure = triFigure({
    a: shape[0],
    b: shape[1],
    c: shape[2],
    sides,
    angles: { [kA]: fmt.deg(K), [sA]: r`\rojo{?}` } as { A?: string; B?: string; C?: string },
    alt: `Triángulo ABC con dos lados dados, el ángulo ${kA} de ${K} grados entre ellos; faltan el lado ${kS} y el ángulo ${sA}.`,
  });

  const steps: SolutionStep[] = [
    step(
      r`Con dos lados y el ángulo entre ellos, empieza por la ley de cosenos para hallar el lado opuesto a $${kA}$.`,
      r`${kS}^{2} = ${fmt.num(s1)}^{2} + ${fmt.num(s2)}^{2} - 2\cdot ${fmt.num(s1)}\cdot ${fmt.num(s2)}\cdot \cos ${fmt.deg(K)} \approx ${dec(c2, 2)}`,
    ),
    step(
      r`Saca la raíz cuadrada.`,
      r`${kS} = \sqrt{${dec(c2, 2)}} \approx ${dec(c, 1)}`,
      { prompt: r`¿Cuánto vale $${kS}$? Redondea a un decimal.`, answer: loose(ans.rounded(c, 1), 0.08) },
    ),
    step(
      r`Ahora que ya conoces un lado y su ángulo opuesto ($${kS}$ y $${kA}$), usa la ley de senos para hallar $${sA}$, el ángulo opuesto al lado más corto $${sS} = ${fmt.num(shortV)}$. Ese ángulo siempre es agudo, así que $\sen^{-1}$ da la respuesta correcta sin ambigüedad.`,
      r`\frac{\sen ${sA}}{${fmt.num(shortV)}} = \frac{\sen ${fmt.deg(K)}}{${dec(c, 1)}} \;\Rightarrow\; \sen ${sA} \approx ${dec(sinNum, 4)}`,
    ),
    step(
      r`Aplica $\sen^{-1}$.`,
      r`${sA} = \arcsen(${dec(sinNum, 4)}) \approx ${fmt.deg(roundTo(ang, 1))}`,
    ),
  ];

  return {
    variant: 'lal-resolver',
    statement: r`En el triángulo $ABC$, $${pS} = ${fmt.num(s1)}$, $${qS} = ${fmt.num(s2)}$ y $${kA} = ${fmt.deg(K)}$. Halla el lado $${kS}$ y el ángulo $${sA}$ (el opuesto al lado $${sS}$). Redondea ambos a una cifra decimal.`,
    figure,
    answer: ans.multi([
      [r`Lado $${kS}$`, ans.rounded(c, 1)],
      [r`Ángulo $${sA}$ (en grados)`, loose(ans.rounded(ang, 1), 0.15)],
    ]),
    oracle: [
      { kind: 'value', expr: `sqrt(${s1}^2+${s2}^2-2*${s1}*${s2}*${cosE(K)})`, part: 0 },
      { kind: 'value', expr: `asin(${shortV}*${sinE0(K)}/sqrt(${s1}^2+${s2}^2-2*${s1}*${s2}*${cosE(K)}))*180/pi`, part: 1 },
    ],
    calc: true,
    seconds: 150,
    hints: [
      r`Primero la ley de cosenos para el lado: $${kS}^2 = ${pS}^2 + ${qS}^2 - 2${pS}${qS}\cos ${kA}$.`,
      r`Después, con la ley de senos, halla el ángulo opuesto al lado más corto (así no hay caso ambiguo).`,
    ],
    solution: steps,
  };
}

const sinE0 = (d: number): string => `sin((${d})*pi/180)`;

/* -------------------------------------------------------------------------- */
/*  Variante 4: problemas aplicados                                            */
/* -------------------------------------------------------------------------- */

function aplicado(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['distancia', 'esquina'] as const);
  if (kind === 'distancia') {
    const sc = rng.pick([
      { text: (u: number, v: number, K: number, unit: string) => r`Dos senderos parten del mismo punto y forman un ángulo de $${fmt.deg(K)}$. Una persona camina ${u} ${unit} por uno y otra camina ${v} ${unit} por el otro. ¿A qué distancia en línea recta quedan una de la otra?`, unit: 'km', rng: [3, 15] },
      { text: (u: number, v: number, K: number, unit: string) => r`Dos barcos salen del mismo puerto en rumbos que forman un ángulo de $${fmt.deg(K)}$. Después de un tiempo, uno está a ${u} ${unit} del puerto y el otro a ${v} ${unit}. ¿Qué distancia hay entre los barcos?`, unit: 'km', rng: [10, 60] },
      { text: (u: number, v: number, K: number, unit: string) => r`Desde un punto de observación se ven dos antenas en direcciones que forman un ángulo de $${fmt.deg(K)}$. Las antenas están a ${u} ${unit} y ${v} ${unit} del observador. ¿Qué distancia hay entre las antenas?`, unit: 'm', rng: [60, 400] },
    ]);
    let u = 5, v = 7, K = 60, d = 0;
    for (let i = 0; i < 500; i++) {
      u = rng.int(sc.rng[0], sc.rng[1]);
      v = rng.int(sc.rng[0], sc.rng[1]);
      K = level === 2 ? rng.int(25, 100) : rng.int(35, 150);
      if (K > 85 && K < 95) continue;
      d = Math.sqrt(u * u + v * v - 2 * u * v * cosD(K));
      if (!stable(d, 1) || u === v) continue;
      break;
    }
    const d2 = u * u + v * v - 2 * u * v * cosD(K);
    const unitWord = sc.unit === 'km' ? 'kilómetros' : 'metros';
    const figure = triFigure({
      a: d,
      b: v,
      c: u,
      sides: { b: `${v}\\ \\text{${sc.unit}}`, c: `${u}\\ \\text{${sc.unit}}`, a: r`\rojo{?}` },
      angles: { A: fmt.deg(K) },
      names: { A: 'O', B: 'P', C: 'Q' },
      alt: `Triángulo con vértice O, de donde salen dos lados de ${u} y ${v} ${unitWord} que forman un ángulo de ${K} grados. El lado que une los otros dos extremos tiene longitud desconocida.`,
    });
    return {
      variant: 'aplicado',
      statement: r`${sc.text(u, v, K, unitWord)} Redondea a una cifra decimal.`,
      figure,
      answer: ans.rounded(d, 1, { unit: unitWord }),
      oracle: { kind: 'value', expr: `sqrt(${u}^2+${v}^2-2*${u}*${v}*${cosE(K)})` },
      calc: true,
      seconds: 110,
      hints: [
        r`Dibuja el triángulo: los dos recorridos son dos lados y el ángulo dado está entre ellos. La distancia que buscas es el lado de enfrente.`,
        r`Si $u$ y $v$ son los dos recorridos y $K$ el ángulo entre ellos, la distancia $d$ cumple $d^2 = u^2 + v^2 - 2uv\cos K$. No olvides la raíz cuadrada al final.`,
      ],
      solution: [
        step(
          r`Los dos recorridos forman dos lados del triángulo ($${u}$ y $${v}$ ${unitWord}) y el ángulo entre ellos es $${fmt.deg(K)}$. La distancia $d$ es el lado opuesto a ese ángulo: aplica la ley de cosenos.`,
          r`d^{2} = ${u}^{2} + ${v}^{2} - 2\cdot ${u}\cdot ${v}\cdot \cos ${fmt.deg(K)}`,
        ),
        step(
          r`Calcula $\cos ${fmt.deg(K)}$ (calculadora en grados) y evalúa.`,
          r`d^{2} \approx ${u * u} + ${v * v} - ${2 * u * v}\cdot ${pr(dec(cosD(K), 4))} \approx ${dec(d2, 2)}`,
          { prompt: r`¿Cuánto vale $d^2$? Redondea a un decimal.`, answer: loose(ans.rounded(d2, 1), 0.4) },
        ),
        step(r`Saca la raíz cuadrada.`, r`d = \sqrt{${dec(d2, 2)}} \approx ${dec(d, 1)}\ \text{${sc.unit}}`),
      ],
    };
  }
  // Esquina de un terreno (LLL).
  let s = [40, 55, 70];
  let idx = 0;
  let ang = 0;
  for (let i = 0; i < 600; i++) {
    s = [rng.int(20, 90), rng.int(20, 90), rng.int(20, 90)];
    const sorted = [...s].sort((x, y) => x - y);
    if (sorted[0] + sorted[1] <= sorted[2] + 4 || new Set(s).size < 3) continue;
    idx = level === 3 ? s.indexOf(Math.max(...s)) : rng.int(0, 2);
    const [p, q] = [0, 1, 2].filter((j) => j !== idx);
    ang = acosD((s[p] ** 2 + s[q] ** 2 - s[idx] ** 2) / (2 * s[p] * s[q]));
    if (!stable(ang, 1) || Math.abs(Math.cos((ang * Math.PI) / 180)) < 0.08) continue;
    break;
  }
  const [p, q] = [0, 1, 2].filter((j) => j !== idx);
  const num = s[p] ** 2 + s[q] ** 2 - s[idx] ** 2;
  const den = 2 * s[p] * s[q];
  const cosv = num / den;
  const figure = triFigure({
    a: s[0],
    b: s[1],
    c: s[2],
    sides: { a: `${s[0]}\\ \\text{m}`, b: `${s[1]}\\ \\text{m}`, c: `${s[2]}\\ \\text{m}` },
    angles: { [ANG[idx]]: r`\rojo{?}` } as { A?: string; B?: string; C?: string },
    alt: `Terreno triangular con lados de ${s[0]}, ${s[1]} y ${s[2]} metros; el ángulo en el vértice ${ANG[idx]} está marcado con un signo de interrogación.`,
  });
  const vertex = ANG[idx];
  return {
    variant: 'aplicado',
    statement:
      level === 3
        ? r`Un terreno triangular $ABC$ tiene lados $a = ${s[0]}$ m, $b = ${s[1]}$ m y $c = ${s[2]}$ m. Halla el ángulo de su esquina más abierta (la de mayor ángulo). Redondea a una cifra decimal.`
        : r`Un terreno triangular $ABC$ tiene lados $a = ${s[0]}$ m, $b = ${s[1]}$ m y $c = ${s[2]}$ m. Halla el ángulo de la esquina $${vertex}$, en grados. Redondea a una cifra decimal.`,
    figure,
    answer: loose(ans.rounded(ang, 1, { unit: 'grados' }), 0.08),
    oracle: { kind: 'value', expr: `acos((${s[p]}^2+${s[q]}^2-${s[idx]}^2)/(2*${s[p]}*${s[q]}))*180/pi` },
    calc: true,
    seconds: 110,
    hints: [
      level === 3
        ? r`La esquina más abierta es la que está frente al lado más largo.`
        : r`El ángulo de la esquina $${vertex}$ está frente al lado $${SIDE[idx]}$, que es el que se resta en la ley de cosenos.`,
      r`Despeja el coseno: $\cos ${vertex} = \frac{${SIDE[p]}^2 + ${SIDE[q]}^2 - ${SIDE[idx]}^2}{2${SIDE[p]}${SIDE[q]}}$.`,
    ],
    solution: [
      step(
        level === 3
          ? r`La esquina más abierta es la opuesta al lado más largo, $${SIDE[idx]} = ${s[idx]}$ m: es el ángulo $${vertex}$. Despeja su coseno en la ley de cosenos.`
          : r`Conoces los tres lados: despeja el coseno de $${vertex}$ en la ley de cosenos. El lado opuesto a $${vertex}$, $${SIDE[idx]}$, es el que se resta.`,
        r`\cos ${vertex} = \frac{${SIDE[p]}^{2} + ${SIDE[q]}^{2} - ${SIDE[idx]}^{2}}{2\,${SIDE[p]}${SIDE[q]}}`,
      ),
      step(
        r`Sustituye y calcula.`,
        r`\cos ${vertex} = \frac{${s[p]}^{2} + ${s[q]}^{2} - ${s[idx]}^{2}}{2\cdot ${s[p]}\cdot ${s[q]}} = \frac{${num}}{${den}} \approx ${dec(cosv, 4)}`,
        { prompt: r`¿Cuánto vale el numerador $${SIDE[p]}^2 + ${SIDE[q]}^2 - ${SIDE[idx]}^2$?`, answer: ans.num(num) },
      ),
      step(
        r`Aplica $\cos^{-1}$ con la calculadora en modo grados.${cosv < 0 ? ' El coseno es negativo: el ángulo es obtuso.' : ''}`,
        r`${vertex} = \arccos(${dec(cosv, 4)}) \approx ${fmt.deg(roundTo(ang, 1))}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const half = (deg: number): { x: number; y: number } => ({ x: Math.cos((deg * Math.PI) / 180), y: Math.sin((deg * Math.PI) / 180) });

export default defineTopic({
  id: 'trig-triangulos/ley-cosenos',

  lesson: {
    intro: r`La ley de cosenos generaliza el teorema de Pitágoras a cualquier triángulo: $c^2 = a^2 + b^2 - 2ab\cos C$. Con ella halla el tercer lado cuando conoces dos lados y el ángulo que forman (LAL), o un ángulo cuando conoces los tres lados (LLL). Son los casos en los que la ley de senos no alcanza, porque no hay una pareja «lado y ángulo opuesto».`,

    visual: {
      text: r`En la primera figura, el ángulo \verde{$C$} está entre los lados \azul{$a$} y \rojo{$b$}; el lado \verde{$c$} es el que tiene enfrente. La fórmula conserva esos colores:

$$\verde{c}^2 = \azul{a}^2 + \rojo{b}^2 - 2\,\azul{a}\,\rojo{b}\,\cos\verde{C}$$

En la segunda figura, los lados \azul{azul} ($5$) y \rojo{rojo} ($4$) son los mismos en los dos triángulos; solo cambia el ángulo entre ellos ($50^\circ$ y $110^\circ$). El lado punteado, el que cierra el triángulo, crece al abrirse el ángulo. Con $C = 90^\circ$ el término $\cos C$ vale $0$ y queda el teorema de Pitágoras.`,
      figures: [
        {
          figure: triFigure({
            a: 7,
            b: 6,
            c: 8.5,
            sides: { a: r`\azul{a}`, b: r`\rojo{b}`, c: r`\verde{c}` },
            angles: { C: r`\verde{C}` },
            colors: { a: 'azul', b: 'rojo', c: 'verde' },
            angleColors: { C: 'verde' },
            alt: `Triángulo ABC con el ángulo C, verde, entre los lados a, azul, y b, rojo; el lado c, verde, está frente al ángulo C.`,
          }),
          caption: r`El ángulo \verde{$C$} está entre \azul{$a$} y \rojo{$b$}; el lado \verde{$c$} está enfrente.`,
        },
        {
          figure: graph({
            x: [-3, 7],
            y: [-1, 5],
            equalAspect: true,
            axes: false,
            segments: [
              { from: [0, 0], to: [5, 0], color: 'azul', label: r`5` },
              { from: [0, 0], to: [4 * half(50).x, 4 * half(50).y], color: 'rojo', label: r`4` },
              { from: [5, 0], to: [4 * half(50).x, 4 * half(50).y], color: 'verde', dashed: true },
              { from: [0, 0], to: [4 * half(110).x, 4 * half(110).y], color: 'naranja', label: r`4` },
              { from: [5, 0], to: [4 * half(110).x, 4 * half(110).y], color: 'morado', dashed: true },
            ],
            points: [{ x: 0, y: 0, color: 'gris', label: 'C' }],
            arcs: [
              { cx: 0, cy: 0, r: 0.9, from: 0, to: (50 * Math.PI) / 180, color: 'rojo', label: r`50^\circ` },
              { cx: 0, cy: 0, r: 1.5, from: 0, to: (110 * Math.PI) / 180, color: 'naranja', label: r`110^\circ` },
            ],
            alt: `Dos triángulos con el vértice C en el origen. Ambos tienen un lado horizontal de longitud cinco y otro de longitud cuatro; en uno el ángulo entre ellos es de cincuenta grados y en el otro de ciento diez. El lado que cierra el triángulo es más largo en el de ciento diez grados.`,
          }),
          caption: r`Mismos lados $5$ y $4$: con $50^\circ$ el tercer lado (verde) es más corto que con $110^\circ$ (morado).`,
        },
        {
          figure: table({
            headers: [r`Ángulo $C$`, r`$\cos C$`, r`Comparación`],
            rows: [
              [r`agudo`, r`positivo`, r`$c^2 < a^2 + b^2$`],
              [r`recto ($90^\circ$)`, r`$0$`, r`$c^2 = a^2 + b^2$ (Pitágoras)`],
              [r`obtuso`, r`negativo`, r`$c^2 > a^2 + b^2$`],
            ],
            alt: 'Tabla que compara el ángulo C con el signo de su coseno y con la relación entre c al cuadrado y la suma de a al cuadrado y b al cuadrado.',
          }),
          caption: r`El signo de $\cos C$ dice si el ángulo es agudo u obtuso.`,
        },
      ],
    },

    auditory: {
      script:
        'Recuerda el teorema de Pitágoras: en un triángulo con un ángulo recto, el cuadrado de un lado es la suma de los cuadrados de los otros dos. ' +
        'La ley de cosenos es lo mismo, pero para cualquier triángulo, con un ajuste al final. El cuadrado del lado de enfrente es igual a la suma de los cuadrados de los otros dos lados, menos dos veces el producto de esos lados por el coseno del ángulo que forman. ' +
        'Si el ángulo es recto, el coseno vale cero, ese término desaparece y queda Pitágoras. ' +
        'La usas en dos situaciones. Primera: conoces dos lados y el ángulo entre ellos, y quieres el tercer lado. Calculas todo y al final sacas la raíz cuadrada. ' +
        'Segunda: conoces los tres lados y quieres un ángulo. Despejas el coseno y usas la función inversa de la calculadora. ' +
        'Si el coseno sale negativo, el ángulo es obtuso. Y recuerda: el ángulo más grande siempre está frente al lado más largo.',
      mnemonic: 'Pitágoras con un impuesto: resta dos veces el producto de los lados por el coseno del ángulo entre ellos.',
      selfTalk: 'Explica en voz alta por qué la ley de cosenos se convierte en el teorema de Pitágoras cuando el ángulo es recto.',
    },

    reading: {
      text: r`**Ley de cosenos.** En todo triángulo $ABC$, con lados $a$, $b$, $c$ opuestos a $A$, $B$, $C$:

$$a^2 = b^2 + c^2 - 2bc\cos A,\qquad b^2 = a^2 + c^2 - 2ac\cos B,\qquad c^2 = a^2 + b^2 - 2ab\cos C.$$

En cada igualdad, el lado del primer miembro es el opuesto al ángulo cuyo coseno aparece, y los otros dos lados son los que forman ese ángulo.

**Caso LAL (dos lados y el ángulo entre ellos).**

1. Identifica el ángulo y los dos lados que lo forman; el lado desconocido es el opuesto.
2. Sustituye en la fórmula: primero el producto $2ab\cos C$, después la resta.
3. Saca la raíz cuadrada (el lado es positivo).

**Caso LLL (tres lados).** Se despeja el coseno,

$$\cos C = \frac{a^2 + b^2 - c^2}{2ab},$$

y se aplica $\cos^{-1}$. El resultado está en $(0^\circ, 180^\circ)$.

**Notas.**

- Si $\cos C > 0$ el ángulo es agudo; si $\cos C < 0$, obtuso; si $\cos C = 0$, recto (y se obtiene el teorema de Pitágoras).
- A diferencia de la ley de senos, la de cosenos no tiene caso ambiguo: $\cos^{-1}$ distingue ángulos agudos y obtusos.
- Para que existan los tres lados deben cumplir la desigualdad del triángulo: cada lado es menor que la suma de los otros dos.
- Tras hallar un lado con LAL, puedes hallar otro ángulo con la ley de senos si lo calculas para el ángulo opuesto al lado más corto (siempre es agudo).`,
      terms: [
        { term: 'Ley de cosenos', def: r`Relación $c^2 = a^2 + b^2 - 2ab\cos C$ entre los tres lados de un triángulo y el ángulo opuesto a $c$.` },
        { term: 'LAL', def: r`Dato de un triángulo: dos lados y el ángulo comprendido entre ellos.` },
        { term: 'LLL', def: r`Dato de un triángulo: los tres lados.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $C$ para abrir y cerrar el ángulo entre los lados $a = 6$ y $b = 8$. **Predice** cuánto vale el lado $c$ cuando $C = 90^\circ$ y compruébalo en la lectura. Luego: 1) busca el ángulo que hace que $c^2$ sea mayor que $a^2 + b^2 = 100$ y el que lo hace menor; 2) observa el signo de $\cos C$ en cada caso; 3) encuentra el valor de $C$ con el que $c$ es lo más corto posible y lo más largo posible. ¿Qué relación hay entre esos extremos y los lados $a$ y $b$?`,
      explore: {
        params: [{ name: 'm', label: r`C`, min: 20, max: 160, step: 5, value: 60 }],
        graph: graph({
          x: [-9, 10],
          y: [-2, 10],
          axes: false,
          grid: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [6, 0], color: 'azul', label: r`a = 6` },
            { from: [0, 0], to: ['8cos(m*pi/180)', '8sin(m*pi/180)'], color: 'rojo', label: r`b = 8` },
            { from: [6, 0], to: ['8cos(m*pi/180)', '8sin(m*pi/180)'], color: 'verde', label: r`c` },
          ],
          points: [
            { x: 0, y: 0, color: 'gris', label: 'C' },
            { x: 6, y: 0, color: 'gris', label: 'B' },
            { x: '8cos(m*pi/180)', y: '8sin(m*pi/180)', color: 'gris', label: 'A' },
          ],
          arcs: [{ cx: 0, cy: 0, r: 1.4, from: 0, to: 'm*pi/180', color: 'verde', label: 'C' }],
          alt: `Triángulo con el vértice C en el origen, el lado a de longitud seis sobre el eje horizontal y el lado b de longitud ocho que gira según el ángulo C. El lado c une los extremos y cambia de longitud.`,
        }),
        readouts: [
          { label: r`$\cos C$`, expr: 'cos(m*pi/180)', decimals: 3 },
          { label: r`$c^2 = 36 + 64 - 96\cos C$`, expr: '100-96*cos(m*pi/180)', decimals: 1 },
          { label: r`Lado $c$`, expr: 'sqrt(100-96*cos(m*pi/180))', decimals: 2 },
        ],
        prompt: r`Compara $c^2$ con $a^2 + b^2 = 100$ al mover \verde{$C$}: ¿cuándo es mayor, cuándo menor y cuándo igual?`,
      },
    },

    formulas: [
      r`c^2 = a^2 + b^2 - 2ab\cos C`,
      r`\cos C = \frac{a^2 + b^2 - c^2}{2ab}`,
      r`\cos C > 0 \Rightarrow C \text{ agudo};\quad \cos C < 0 \Rightarrow C \text{ obtuso}`,
    ],

    mistakes: [
      {
        wrong: r`$c^2 = (a^2 + b^2 - 2ab)\cos C$`,
        right: r`$c^2 = a^2 + b^2 - 2ab\cos C$`,
        why: r`El coseno multiplica solo al término $2ab$. Respeta el orden de las operaciones: primero el producto $2ab\cos C$, después la resta.`,
      },
      {
        wrong: r`Con $a = 5$, $b = 8$ y $C = 60^\circ$: $c = 49$`,
        right: r`$c^2 = 49$, así que $c = 7$`,
        why: r`La fórmula da el **cuadrado** del lado. Falta sacar la raíz cuadrada para obtener $c$.`,
      },
      {
        wrong: r`$\cos C = -0.25 \Rightarrow C = \cos^{-1}(0.25) \approx 75.5^\circ$`,
        right: r`$C = \cos^{-1}(-0.25) \approx 104.5^\circ$`,
        why: r`Un coseno negativo corresponde a un ángulo obtuso. No quites el signo al usar $\cos^{-1}$: tiene que entrar con el signo negativo.`,
      },
    ],

    realWorld: r`La ley de cosenos sirve para calcular la distancia entre dos puntos inaccesibles (dos barcos, dos antenas) conociendo sus distancias a un observador y el ángulo entre ellas; también aparece al sumar fuerzas o velocidades que no son perpendiculares.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['lal-lado', 'lll-angulo'] : [...VARIANTS];
    let v = (variant as Variant | undefined) ?? rng.pick(options);
    if (level === 1 && v === 'lal-resolver') v = 'lal-lado';
    switch (v) {
      case 'lll-angulo':
        return lllAngulo(rng, level);
      case 'lal-resolver':
        return lalResolver(rng, level);
      case 'aplicado':
        return aplicado(rng, level);
      default:
        return lalLado(rng, level);
    }
  },
});

