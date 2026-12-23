/**
 * Área de un triángulo: ½·ab·sen C (dos lados y el ángulo entre ellos) y fórmula de Herón (tres lados).
 */
import { defineTopic, r, ans, step, fmt, graph, table, roundTo, isPerfectSquare, Frac, trigExact } from '@/content/kit';
import type { Level, NumberAnswer, Problem, Rng, SolutionStep } from '@/core/types';
import { sinD, asinD, sinE, dec, stable, triFigure, signedSqrt, answerOfExpr } from './_trig-triangulos-b';

const VARIANTS = ['dos-lados-angulo', 'heron', 'dato-faltante', 'aplicado'] as const;
type Variant = (typeof VARIANTS)[number];

const ANG = ['A', 'B', 'C'] as const;
const SIDE = ['a', 'b', 'c'] as const;
const loose = (n: NumberAnswer, tol: number): NumberAnswer => ({ ...n, tol });

/** Ángulo k entre los lados p y q (índices de 0 a 2). */
function roles(rng: Rng): { k: number; p: number; q: number } {
  const [k, p, q] = rng.shuffle([0, 1, 2]);
  return { k, p: Math.min(p, q), q: Math.max(p, q) };
}

/** Triángulos de Herón: lados enteros y área entera (semiperímetro entero). */
const HERONIAN: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  for (let a = 3; a <= 25; a++) {
    for (let b = a; b <= 25; b++) {
      for (let c = b; c <= 25; c++) {
        if (a + b - c < 2 || (a + b + c) % 2 !== 0) continue;
        const s = (a + b + c) / 2;
        const n = s * (s - a) * (s - b) * (s - c);
        if (isPerfectSquare(n)) out.push([a, b, c, Math.round(Math.sqrt(n))]);
      }
    }
  }
  return out;
})();

const areaExactFromSin = (ab: number, sinSqrt: number): { c: Frac; s: number } => ({ c: Frac.of(ab, 4), s: sinSqrt });

/* -------------------------------------------------------------------------- */
/*  Variante 1: dos lados y el ángulo entre ellos                              */
/* -------------------------------------------------------------------------- */

function dosLadosAngulo(rng: Rng, level: Level): Problem {
  const { k, p, q } = roles(rng);
  let s1 = 8;
  let s2 = 10;
  let K = 30;
  let area = 0;
  for (let i = 0; i < 500; i++) {
    if (level === 1) {
      K = rng.pick([30, 150, 90]);
      s1 = rng.int(4, 16);
      s2 = rng.int(4, 16);
      const need = K === 90 ? (s1 * s2) % 2 === 0 : (s1 * s2) % 4 === 0;
      if (!need || s1 === s2) continue;
      area = K === 90 ? (s1 * s2) / 2 : (s1 * s2) / 4;
      break;
    }
    if (level === 2) {
      K = rng.int(20, 160);
      s1 = rng.int(5, 30);
      s2 = rng.int(5, 30);
      if (K > 85 && K < 95) continue;
      area = (s1 * s2 * sinD(K)) / 2;
      if (!stable(area, 1)) continue;
      break;
    }
    K = rng.pick([45, 60, 120, 135]);
    s1 = rng.int(4, 16);
    s2 = rng.int(4, 16);
    if (s1 === s2) continue;
    break;
  }
  const kA = ANG[k];
  const pS = SIDE[p], qS = SIDE[q];
  const sides: { a?: string; b?: string; c?: string } = {};
  sides[pS] = `${s1}`;
  sides[qS] = `${s2}`;
  const shapeAng = (K * Math.PI) / 180;
  const third = Math.sqrt(s1 * s1 + s2 * s2 - 2 * s1 * s2 * Math.cos(shapeAng));
  const shape: number[] = [0, 0, 0];
  shape[p] = s1;
  shape[q] = s2;
  shape[k] = third;
  const figure = triFigure({
    a: shape[0],
    b: shape[1],
    c: shape[2],
    sides,
    angles: { [kA]: fmt.deg(K) } as { A?: string; B?: string; C?: string },
    alt: `Triángulo ABC con los lados ${pS} de ${s1} y ${qS} de ${s2} y el ángulo ${kA} de ${K} grados entre ellos.`,
  });

  const formula = r`\text{Área} = \frac{1}{2}\,${pS}${qS}\,\sen ${kA}`;
  const steps: SolutionStep[] = [
    step(
      r`El ángulo $${kA} = ${fmt.deg(K)}$ está **entre** los lados $${pS}$ y $${qS}$, así que sirve la fórmula del área con el seno del ángulo comprendido.`,
      formula,
    ),
  ];
  let answer: NumberAnswer;
  let oracleExpr = `${s1}*${s2}*${sinE(K)}/2`;
  if (level === 3) {
    const sv = trigExact('sin', Frac.of(K, 180));
    const { c, s } = areaExactFromSin(s1 * s2, K === 45 || K === 135 ? 2 : 3);
    const val = signedSqrt(false, c.n * c.n * s, c.d * c.d);
    steps.push(
      step(
        K > 90
          ? r`El ángulo de referencia de $${fmt.deg(K)}$ es $${fmt.deg(180 - K)}$ y el seno es positivo en el cuadrante II, así que $\sen ${fmt.deg(K)} = \sen ${fmt.deg(180 - K)}$, un valor exacto conocido.`
          : r`$\sen ${fmt.deg(K)}$ es un valor exacto conocido de los triángulos especiales.`,
        r`\sen ${fmt.deg(K)} = ${sv.latex}`,
        { prompt: r`¿Cuánto vale $\sen ${fmt.deg(K)}$? Escribe el valor exacto.`, answer: answerOfExpr(sv.expr, sv.value) },
      ),
      step(
        r`Sustituye y simplifica: multiplica los lados, el $\frac{1}{2}$ y el seno.`,
        r`\text{Área} = \frac{1}{2}\cdot ${s1}\cdot ${s2}\cdot ${sv.latex} = ${val.tex}`,
      ),
    );
    answer = val.answer;
    oracleExpr = `${s1}*${s2}*${sinE(K)}/2`;
  } else if (level === 1) {
    const sinTex = K === 90 ? '1' : r`\frac{1}{2}`;
    steps.push(
      step(
        r`El valor de $\sen ${fmt.deg(K)}$ es conocido: $${sinTex}$.`,
        r`\sen ${fmt.deg(K)} = ${sinTex}`,
        { prompt: r`¿Cuánto vale $\sen ${fmt.deg(K)}$?`, answer: K === 90 ? ans.num(1) : ans.frac(1, 2) },
      ),
      step(
        r`Sustituye y calcula.`,
        r`\text{Área} = \frac{1}{2}\cdot ${s1}\cdot ${s2}\cdot ${sinTex} = ${fmt.num(area)}`,
      ),
    );
    answer = ans.num(area);
  } else {
    steps.push(
      step(
        r`Calcula $\sen ${fmt.deg(K)}$ con la calculadora en modo grados.`,
        r`\sen ${fmt.deg(K)} \approx ${dec(sinD(K), 4)}`,
        { prompt: r`¿Cuánto vale $\sen ${fmt.deg(K)}$? Redondea a cuatro decimales.`, answer: ans.rounded(sinD(K), 4) },
      ),
      step(
        r`Sustituye y calcula.`,
        r`\text{Área} = \frac{1}{2}\cdot ${s1}\cdot ${s2}\cdot ${dec(sinD(K), 4)} \approx ${dec(area, 1)}`,
      ),
    );
    answer = ans.rounded(area, 1);
  }

  return {
    variant: 'dos-lados-angulo',
    statement:
      level === 3
        ? r`En el triángulo $ABC$, $${pS} = ${s1}$, $${qS} = ${s2}$ y $${kA} = ${fmt.deg(K)}$. Calcula su área. Escribe el valor exacto, sin decimales.`
        : level === 2
          ? r`En el triángulo $ABC$, $${pS} = ${s1}$, $${qS} = ${s2}$ y $${kA} = ${fmt.deg(K)}$. Calcula su área. Redondea a una cifra decimal.`
          : r`En el triángulo $ABC$, $${pS} = ${s1}$, $${qS} = ${s2}$ y $${kA} = ${fmt.deg(K)}$. Calcula su área.`,
    figure,
    answer,
    oracle: { kind: 'value', expr: oracleExpr },
    calc: level === 2,
    seconds: level === 1 ? 50 : level === 2 ? 75 : 90,
    hints: [
      r`El área de un triángulo es $\frac{1}{2}$ por el producto de dos lados por el seno del ángulo que forman: $\frac{1}{2}ab\,\sen C$.`,
      r`Comprueba que el ángulo dado está entre los dos lados que usas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: fórmula de Herón                                               */
/* -------------------------------------------------------------------------- */

function heron(rng: Rng, level: Level): Problem {
  let sides: number[] = [13, 14, 15];
  let exactN = 0;
  let area = 0;
  let P = 42;
  for (let i = 0; i < 800; i++) {
    if (level === 1) {
      const [a, b, c, ar] = rng.pick(HERONIAN.filter((t) => t[2] <= 20));
      sides = rng.shuffle([a, b, c]);
      area = ar;
      P = a + b + c;
      break;
    }
    if (level === 2) {
      sides = [rng.int(5, 25), rng.int(5, 25), rng.int(5, 25)];
      const sorted = [...sides].sort((x, y) => x - y);
      if (sorted[0] + sorted[1] - sorted[2] < 2 || new Set(sides).size < 2) continue;
      P = sides[0] + sides[1] + sides[2];
      const N = (P * (P - 2 * sides[0]) * (P - 2 * sides[1]) * (P - 2 * sides[2])) / 16;
      area = Math.sqrt(N);
      if (isPerfectSquare(Math.round(N * 16)) && Number.isInteger(N)) continue;
      if (!stable(area, 1)) continue;
      break;
    }
    sides = [rng.int(4, 14), rng.int(4, 14), rng.int(4, 14)];
    const sorted = [...sides].sort((x, y) => x - y);
    if (sorted[0] + sorted[1] - sorted[2] < 2 || new Set(sides).size < 2) continue;
    P = sides[0] + sides[1] + sides[2];
    if (P % 2 !== 0) continue;
    const s = P / 2;
    exactN = s * (s - sides[0]) * (s - sides[1]) * (s - sides[2]);
    if (isPerfectSquare(exactN)) continue;
    area = Math.sqrt(exactN);
    break;
  }
  const [a, b, c] = sides;
  const s = P / 2;
  const sTex = fmt.num(s);
  const d = [s - a, s - b, s - c];
  const fmtN = (x: number): string => fmt.num(x);
  const N = s * d[0] * d[1] * d[2];

  const figure = triFigure({
    a,
    b,
    c,
    sides: { a: `${a}`, b: `${b}`, c: `${c}` },
    alt: `Triángulo ABC con los tres lados dados: a mide ${a}, b mide ${b} y c mide ${c}.`,
  });

  let answer: NumberAnswer;
  let lastMath: string;
  if (level === 1) {
    answer = ans.num(area);
    lastMath = r`A = \sqrt{${s}\cdot ${d[0]}\cdot ${d[1]}\cdot ${d[2]}} = \sqrt{${N}} = ${area}`;
  } else if (level === 2) {
    answer = ans.rounded(area, 1);
    lastMath = r`A = \sqrt{${fmtN(s)}\cdot ${fmtN(d[0])}\cdot ${fmtN(d[1])}\cdot ${fmtN(d[2])}} = \sqrt{${fmtN(N)}} \approx ${dec(area, 1)}`;
  } else {
    const val = signedSqrt(false, N, 1);
    answer = val.answer;
    lastMath = r`A = \sqrt{${s}\cdot ${d[0]}\cdot ${d[1]}\cdot ${d[2]}} = \sqrt{${N}} = ${val.tex}`;
  }

  const steps: SolutionStep[] = [
    step(
      r`Calcula el semiperímetro $s$: la **mitad** de la suma de los tres lados.`,
      r`s = \frac{${a} + ${b} + ${c}}{2} = \frac{${P}}{2} = ${sTex}`,
      { prompt: r`¿Cuánto vale el semiperímetro $s$?`, answer: ans.num(s) },
    ),
    step(
      r`Resta cada lado de $s$.`,
      r`s - a = ${fmtN(d[0])},\qquad s - b = ${fmtN(d[1])},\qquad s - c = ${fmtN(d[2])}`,
    ),
    step(
      r`Sustituye en la fórmula de Herón, $A = \sqrt{s(s-a)(s-b)(s-c)}$, multiplica lo de adentro y saca la raíz${level === 3 ? ' (simplifícala)' : level === 2 ? ' (con la calculadora)' : ''}.`,
      lastMath,
    ),
  ];

  return {
    variant: 'heron',
    statement:
      level === 1
        ? r`Un triángulo tiene lados de longitud $${a}$, $${b}$ y $${c}$. Calcula su área con la fórmula de Herón.`
        : level === 2
          ? r`Un triángulo tiene lados de longitud $${a}$, $${b}$ y $${c}$. Calcula su área con la fórmula de Herón. Redondea a una cifra decimal.`
          : r`Un triángulo tiene lados de longitud $${a}$, $${b}$ y $${c}$. Calcula su área con la fórmula de Herón. Escribe el valor exacto, con el radical simplificado.`,
    figure,
    answer,
    oracle: { kind: 'value', expr: `sqrt(${P / 2}*${P / 2 - a}*${P / 2 - b}*${P / 2 - c})` },
    calc: level === 2,
    seconds: level === 1 ? 75 : 100,
    hints: [
      r`Primero el semiperímetro $s = \frac{a + b + c}{2}$ (la mitad del perímetro, no el perímetro).`,
      r`Luego $A = \sqrt{s(s - a)(s - b)(s - c)}$. No olvides la raíz cuadrada.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dato faltante (lado o ángulo) conociendo el área               */
/* -------------------------------------------------------------------------- */

function datoFaltante(rng: Rng, level: Level): Problem {
  const { k, p, q } = roles(rng);
  const kA = ANG[k];
  const pS = SIDE[p], qS = SIDE[q];

  if (level < 3) {
    let s1 = 8;
    let s2 = 5;
    let K = 30;
    let given = 0;
    let target = 0;
    for (let i = 0; i < 500; i++) {
      if (level === 1) {
        K = rng.pick([30, 150]);
        s1 = rng.int(4, 16);
        s2 = rng.int(3, 12);
        if ((s1 * s2) % 4 !== 0 || s1 === s2) continue;
        given = (s1 * s2) / 4;
        target = s2;
        break;
      }
      K = rng.int(25, 155);
      if (K > 85 && K < 95) continue;
      s1 = rng.int(6, 24);
      s2 = rng.int(4, 20);
      given = roundTo((s1 * s2 * sinD(K)) / 2, 1);
      target = (2 * given) / (s1 * sinD(K));
      if (!stable(target, 1)) continue;
      break;
    }
    const sinTex = level === 1 ? r`\frac{1}{2}` : dec(sinD(K), 4);
    const steps: SolutionStep[] = [
      step(
        r`Escribe la fórmula del área con los datos: el ángulo $${kA} = ${fmt.deg(K)}$ está entre $${pS} = ${s1}$ y $${qS}$.`,
        r`${fmt.num(given)} = \frac{1}{2}\cdot ${s1}\cdot ${qS}\cdot \sen ${fmt.deg(K)}`,
      ),
      step(
        r`Calcula $\sen ${fmt.deg(K)}$${level === 1 ? ' (el seno de $30^\\circ$ y el de $150^\\circ$ valen lo mismo)' : ' con la calculadora en modo grados'}.`,
        r`\sen ${fmt.deg(K)} = ${level === 1 ? sinTex : r`${sinTex}\ \text{(aprox.)}`}`,
        { prompt: r`¿Cuánto vale $\sen ${fmt.deg(K)}$?${level === 1 ? ' Escríbelo como fracción.' : ' Redondea a cuatro decimales.'}`, answer: level === 1 ? ans.frac(1, 2) : ans.rounded(sinD(K), 4) },
      ),
      step(
        r`Despeja $${qS}$: multiplica el área por $2$ y divide entre el producto de lo demás.`,
        level === 1
          ? r`${qS} = \frac{2\cdot ${given}}{${s1}\cdot \frac{1}{2}} = \frac{${4 * given}}{${s1}} = ${target}`
          : r`${qS} = \frac{2\cdot ${fmt.num(given)}}{${s1}\cdot ${sinTex}} \approx ${dec(target, 1)}`,
      ),
    ];
    return {
      variant: 'dato-faltante',
      statement:
        level === 1
          ? r`Un triángulo $ABC$ tiene área $${fmt.num(given)}$, el lado $${pS} = ${s1}$ y el ángulo $${kA} = ${fmt.deg(K)}$ entre los lados $${pS}$ y $${qS}$. Halla el lado $${qS}$.`
          : r`Un triángulo $ABC$ tiene área $${fmt.num(given)}$, el lado $${pS} = ${s1}$ y el ángulo $${kA} = ${fmt.deg(K)}$ entre los lados $${pS}$ y $${qS}$. Halla el lado $${qS}$. Redondea a una cifra decimal.`,
      answer: level === 1 ? ans.num(target) : ans.rounded(target, 1),
      oracle: { kind: 'value', expr: `2*${given}/(${s1}*${sinE(K)})` },
      calc: level === 2,
      seconds: level === 1 ? 70 : 90,
      hints: [
        r`Parte de $\text{Área} = \frac{1}{2}\,${pS}${qS}\,\sen ${kA}$ y sustituye todo lo que conoces.`,
        r`Despeja la incógnita: $${qS} = \frac{2\cdot\text{Área}}{${pS}\,\sen ${kA}}$.`,
      ],
      solution: steps,
    };
  }

  // Nivel 3: hallar un ángulo obtuso a partir del área.
  let s1 = 12;
  let s2 = 8;
  let K = 120;
  let given = 0;
  let sinV = 0;
  let ang = 0;
  for (let i = 0; i < 800; i++) {
    K = rng.int(100, 160);
    s1 = rng.int(6, 24);
    s2 = rng.int(5, 20);
    given = roundTo((s1 * s2 * sinD(K)) / 2, 1);
    sinV = (2 * given) / (s1 * s2);
    if (sinV >= 0.97 || sinV <= 0.2) continue;
    ang = 180 - asinD(sinV);
    if (!stable(ang, 1)) continue;
    break;
  }
  const acute = asinD(sinV);
  const steps: SolutionStep[] = [
    step(
      r`Plantea el área con el ángulo $${kA}$ entre $${pS} = ${s1}$ y $${qS} = ${s2}$ y despeja $\sen ${kA}$.`,
      r`${fmt.num(given)} = \frac{1}{2}\cdot ${s1}\cdot ${s2}\cdot \sen ${kA} \;\Rightarrow\; \sen ${kA} = \frac{2\cdot ${fmt.num(given)}}{${s1}\cdot ${s2}} \approx ${dec(sinV, 4)}`,
      { prompt: r`¿Cuánto vale $\sen ${kA}$? Redondea a tres decimales.`, answer: ans.rounded(sinV, 3) },
    ),
    step(
      r`Con $\sen^{-1}$ la calculadora da el ángulo **agudo**. Aquí hay dos ángulos posibles entre $0^\circ$ y $180^\circ$ con ese seno: el agudo y su suplementario.`,
      r`${kA} = \arcsen(${dec(sinV, 4)}) \approx ${fmt.deg(roundTo(acute, 1))}\quad\text{o}\quad ${kA} = 180^\circ - ${fmt.deg(roundTo(acute, 1))}`,
    ),
    step(
      r`El enunciado dice que $${kA}$ es obtuso, así que se queda el suplementario.`,
      r`${kA} \approx 180^\circ - ${fmt.deg(roundTo(acute, 1))} \approx ${fmt.deg(roundTo(ang, 1))}`,
    ),
  ];
  return {
    variant: 'dato-faltante',
    statement: r`Un triángulo $ABC$ tiene área $${fmt.num(given)}$ y dos lados $${pS} = ${s1}$ y $${qS} = ${s2}$. El ángulo $${kA}$ entre ellos es **obtuso**. Halla $${kA}$ en grados. Redondea a una cifra decimal.`,
    answer: loose(ans.rounded(ang, 1, { unit: 'grados' }), 0.1),
    oracle: { kind: 'value', expr: `180-asin(2*${given}/(${s1}*${s2}))*180/pi` },
    calc: true,
    seconds: 110,
    hints: [
      r`Despeja el seno: $\sen ${kA} = \frac{2\cdot\text{Área}}{${pS}${qS}}$.`,
      r`El seno de un ángulo y el de su suplementario ($180^\circ$ menos ese ángulo) son iguales: elige el que sea obtuso.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: problemas aplicados (se elige la fórmula según los datos)      */
/* -------------------------------------------------------------------------- */

function aplicado(rng: Rng, level: Level): Problem {
  const useSides = rng.bool();
  const dec1 = level === 3;
  if (!useSides) {
    const scenes = [
      (u: string, v: string, K: number) => r`Un jardín triangular tiene dos bordes de ${u} m y ${v} m que forman un ángulo de $${fmt.deg(K)}$. ¿Cuál es su área en metros cuadrados?`,
      (u: string, v: string, K: number) => r`Una vela de barco tiene dos lados de ${u} m y ${v} m, y el ángulo entre ellos mide $${fmt.deg(K)}$. ¿Cuántos metros cuadrados de tela tiene?`,
      (u: string, v: string, K: number) => r`Un terreno tiene forma de triángulo; dos de sus linderos miden ${u} m y ${v} m, y entre ellos hay un ángulo de $${fmt.deg(K)}$. ¿Qué superficie tiene, en metros cuadrados?`,
    ];
    let u = 18, v = 25, K = 70, area = 0;
    for (let i = 0; i < 500; i++) {
      K = rng.int(30, 150);
      if (K > 85 && K < 95) continue;
      u = dec1 ? rng.int(60, 300) / 10 : rng.int(10, 60);
      v = dec1 ? rng.int(60, 300) / 10 : rng.int(10, 60);
      area = (u * v * sinD(K)) / 2;
      if (!stable(area, 1) || u === v) continue;
      break;
    }
    const sc = rng.pick(scenes);
    return {
      variant: 'aplicado',
      statement: r`${sc(fmt.num(u), fmt.num(v), K)} Redondea a una cifra decimal.`,
      figure: triFigure({
        a: Math.sqrt(u * u + v * v - 2 * u * v * Math.cos((K * Math.PI) / 180)),
        b: v,
        c: u,
        sides: { b: `${fmt.num(v)}\\ \\text{m}`, c: `${fmt.num(u)}\\ \\text{m}` },
        angles: { A: fmt.deg(K) },
        alt: `Triángulo con dos lados de ${u} y ${v} metros que forman un ángulo de ${K} grados.`,
      }),
      answer: ans.rounded(area, 1, { unit: 'm²' }),
      oracle: { kind: 'value', expr: `${u}*${v}*${sinE(K)}/2` },
      calc: true,
      seconds: 80,
      hints: [
        r`Tienes dos lados y el ángulo que forman: usa $\text{Área} = \frac{1}{2}\,ab\,\sen C$.`,
        r`Calcula con la calculadora en modo grados y redondea al final.`,
      ],
      solution: [
        step(
          r`Los datos son dos lados y el ángulo **comprendido** entre ellos, así que la fórmula adecuada es la del área con el seno.`,
          r`\text{Área} = \frac{1}{2}\cdot ${fmt.num(u)}\cdot ${fmt.num(v)}\cdot \sen ${fmt.deg(K)}`,
        ),
        step(
          r`Calcula $\sen ${fmt.deg(K)}$ en la calculadora (modo grados) y multiplica.`,
          r`\sen ${fmt.deg(K)} \approx ${dec(sinD(K), 4)}`,
          { prompt: r`¿Cuánto vale $\sen ${fmt.deg(K)}$? Redondea a cuatro decimales.`, answer: ans.rounded(sinD(K), 4) },
        ),
        step(r`Evalúa el producto.`, r`\text{Área} \approx ${dec(area, 1)}\ \text{m}^{2}`),
      ],
    };
  }
  // Tres lados: Herón.
  let sides = [30, 40, 50];
  let area = 0;
  for (let i = 0; i < 800; i++) {
    const scale = dec1 ? 10 : 1;
    sides = [rng.int(8 * scale, 40 * scale) / scale, rng.int(8 * scale, 40 * scale) / scale, rng.int(8 * scale, 40 * scale) / scale];
    const sorted = [...sides].sort((x, y) => x - y);
    if (sorted[0] + sorted[1] - sorted[2] < 3 || new Set(sides).size < 3) continue;
    const s = (sides[0] + sides[1] + sides[2]) / 2;
    area = Math.sqrt(s * (s - sides[0]) * (s - sides[1]) * (s - sides[2]));
    if (!stable(area, 1)) continue;
    break;
  }
  const [a, b, c] = sides;
  const s = roundTo((a + b + c) / 2, 2);
  const d = [roundTo(s - a, 2), roundTo(s - b, 2), roundTo(s - c, 2)];
  const N = s * d[0] * d[1] * d[2];
  const scenes = [
    r`Un terreno triangular mide ${fmt.num(a)} m, ${fmt.num(b)} m y ${fmt.num(c)} m por sus tres lados. ¿Cuál es su superficie en metros cuadrados?`,
    r`Una lámina triangular tiene lados de ${fmt.num(a)} cm, ${fmt.num(b)} cm y ${fmt.num(c)} cm. ¿Cuál es su área en centímetros cuadrados?`,
    r`Una pared triangular tiene lados de ${fmt.num(a)} m, ${fmt.num(b)} m y ${fmt.num(c)} m. ¿Cuántos metros cuadrados hay que pintar?`,
  ];
  const idx = rng.int(0, 2);
  const unit = idx === 1 ? 'cm' : 'm';
  return {
    variant: 'aplicado',
    statement: r`${scenes[idx]} Redondea a una cifra decimal.`,
    figure: triFigure({
      a,
      b,
      c,
      sides: { a: `${fmt.num(a)}\\ \\text{${unit}}`, b: `${fmt.num(b)}\\ \\text{${unit}}`, c: `${fmt.num(c)}\\ \\text{${unit}}` },
      alt: `Triángulo con lados de ${a}, ${b} y ${c} ${unit === 'm' ? 'metros' : 'centímetros'}.`,
    }),
    answer: ans.rounded(area, 1, { unit: unit === 'm' ? 'm²' : 'cm²' }),
    oracle: { kind: 'value', expr: `sqrt(${s}*${d[0]}*${d[1]}*${d[2]})` },
    calc: true,
    seconds: 110,
    hints: [
      r`Solo conoces los tres lados y ningún ángulo: la fórmula adecuada es la de Herón.`,
      r`Calcula primero el semiperímetro $s$ y después $A = \sqrt{s(s-a)(s-b)(s-c)}$.`,
    ],
    solution: [
      step(
        r`Como se conocen los tres lados y ningún ángulo, usa la fórmula de Herón. Empieza por el semiperímetro.`,
        r`s = \frac{${fmt.num(a)} + ${fmt.num(b)} + ${fmt.num(c)}}{2} = ${fmt.num(s)}`,
        { prompt: r`¿Cuánto vale el semiperímetro $s$?`, answer: ans.num(s) },
      ),
      step(
        r`Calcula las diferencias $s - a$, $s - b$ y $s - c$.`,
        r`${fmt.num(d[0])},\quad ${fmt.num(d[1])},\quad ${fmt.num(d[2])}`,
      ),
      step(
        r`Multiplica con $s$ y saca la raíz cuadrada.`,
        r`A = \sqrt{${fmt.num(s)}\cdot ${fmt.num(roundTo(d[0], 3))}\cdot ${fmt.num(roundTo(d[1], 3))}\cdot ${fmt.num(roundTo(d[2], 3))}} \approx \sqrt{${fmt.num(roundTo(N, 2))}} \approx ${dec(area, 1)}\ \text{${unit}}^{2}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/area-triangulo',

  lesson: {
    intro: r`El área de un triángulo es la mitad de la base por la altura, pero la altura casi nunca viene dada. La trigonometría la fabrica: si conoces dos lados y el ángulo que forman, el área es $\frac{1}{2}ab\,\sen C$. Si solo conoces los tres lados, la **fórmula de Herón** da el área con el semiperímetro $s$: $\sqrt{s(s-a)(s-b)(s-c)}$.`,

    visual: {
      text: r`Mira el triángulo: la base es el lado \azul{$a$}, y la altura \naranja{$h$} baja desde el vértice $A$. En el triángulo rectángulo pequeño, $h$ es el cateto opuesto al ángulo \verde{$C$} y la hipotenusa es el lado \rojo{$b$}: por eso $\naranja{h} = \rojo{b}\,\sen\verde{C}$. Sustituye en «base por altura entre dos»:

$$\text{Área} = \frac{1}{2}\,\azul{a}\,\naranja{h} = \frac{1}{2}\,\azul{a}\,\rojo{b}\,\sen\verde{C}$$

Si no tienes ningún ángulo, usa la tabla de Herón: primero $s$, después las diferencias $s - a$, $s - b$, $s - c$, y al final el producto bajo la raíz.`,
      figures: [
        {
          figure: triFigure({
            a: 8,
            b: 6,
            c: 6.7,
            sides: { a: r`\azul{a}`, b: r`\rojo{b}` },
            angles: { C: r`\verde{C}` },
            colors: { a: 'azul', b: 'rojo', c: 'gris' },
            angleColors: { C: 'verde' },
            height: { label: r`\naranja{h}`, color: 'naranja' },
            alt: `Triángulo ABC con base a, azul, lado b, rojo, y ángulo C, verde, entre ellos. Una altura punteada naranja baja desde el vértice A hasta la base.`,
          }),
          caption: r`$h = b\,\sen C$, así que $\text{Área} = \frac{1}{2}\,a\,h = \frac{1}{2}\,ab\,\sen C$.`,
        },
        {
          figure: triFigure({
            a: 14,
            b: 15,
            c: 13,
            sides: { a: r`14`, b: r`15`, c: r`13` },
            alt: `Triángulo de lados catorce, quince y trece.`,
          }),
          caption: r`Un triángulo de lados $13$, $14$ y $15$: no se da ningún ángulo ni la altura.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Cálculo para $13$, $14$, $15$`],
            rows: [
              [r`Semiperímetro`, r`$s = \frac{13 + 14 + 15}{2} = 21$`],
              [r`Diferencias`, r`$s - a = 8,\ s - b = 7,\ s - c = 6$`],
              [r`Producto`, r`$21 \cdot 8 \cdot 7 \cdot 6 = 7056$`],
              [r`Raíz`, r`$A = \sqrt{7056} = 84$`],
            ],
            alt: 'Tabla con los pasos de la fórmula de Herón para un triángulo de lados trece, catorce y quince: semiperímetro veintiuno, diferencias ocho, siete y seis, producto siete mil cincuenta y seis y área ochenta y cuatro.',
          }),
          caption: r`Con la fórmula de Herón el área es $84$ unidades cuadradas.`,
        },
      ],
    },

    auditory: {
      script:
        'Ya sabes que el área de un triángulo es la mitad de la base por la altura. El problema es que casi nunca te dan la altura. ' +
        'Pero si te dan dos lados y el ángulo que forman, la altura la puedes sacar con el seno. Y entonces el área queda así: un medio por un lado, por el otro lado, por el seno del ángulo que está entre ellos. ' +
        'Fíjate en la palabra importante: entre. El ángulo tiene que estar entre los dos lados que multiplicas. ' +
        'Si en cambio te dan los tres lados y ningún ángulo, usas la fórmula de Herón. Primero sacas el semiperímetro, que es la mitad de la suma de los tres lados. Luego restas cada lado al semiperímetro. Multiplicas el semiperímetro por esas tres diferencias, y al resultado le sacas la raíz cuadrada. ' +
        'Esa raíz es el área. Dos caminos: con ángulo, el seno; sin ángulo, Herón.',
      mnemonic: 'Con ángulo, un medio por los lados por el seno; sin ángulo, Herón: semiperímetro, diferencias y raíz.',
      selfTalk: 'Explica en voz alta qué datos te hacen elegir la fórmula con el seno y cuáles te llevan a la fórmula de Herón.',
    },

    reading: {
      text: r`**Fórmula con seno.** Si dos lados de un triángulo miden $a$ y $b$ y el ángulo comprendido entre ellos es $C$, el área es

$$\text{Área} = \frac{1}{2}\,ab\,\sen C.$$

*Justificación.* Con $a$ como base, la altura es $h = b\,\sen C$, y el área es $\frac{1}{2}\,a\,h$. Vale también cuando $C$ es obtuso, pues $\sen(180^\circ - C) = \sen C$.

**Fórmula de Herón.** Si los lados miden $a$, $b$ y $c$ y $s = \frac{a + b + c}{2}$ es el semiperímetro,

$$\text{Área} = \sqrt{s\,(s - a)(s - b)(s - c)}.$$

**Procedimiento.**

1. Decide la fórmula: si tienes dos lados y el ángulo entre ellos, usa el seno; si tienes los tres lados, usa Herón.
2. Verifica que el ángulo esté **entre** los dos lados que usas.
3. Calcula con la calculadora en modo grados (seno) o halla $s$ y las diferencias (Herón).
4. Expresa el resultado en unidades cuadradas.

**Notas.**

- Si te dan el área y buscas un dato, despeja: $b = \frac{2\cdot\text{Área}}{a\,\sen C}$ o $\sen C = \frac{2\cdot\text{Área}}{ab}$. En este último caso, si $\sen C < 1$, hay dos ángulos entre $0^\circ$ y $180^\circ$ (uno agudo y su suplementario).
- La fórmula de Herón solo tiene sentido si cada lado es menor que la suma de los otros dos; entonces $s - a$, $s - b$ y $s - c$ son positivos.
- Con $C = 90^\circ$, $\sen C = 1$ y se recupera «base por altura entre dos».`,
      terms: [
        { term: 'Semiperímetro', def: r`La mitad del perímetro: $s = \frac{a + b + c}{2}$.` },
        { term: 'Fórmula de Herón', def: r`$\text{Área} = \sqrt{s(s - a)(s - b)(s - c)}$, válida para cualquier triángulo de lados $a$, $b$, $c$.` },
        { term: 'Ángulo comprendido', def: r`El ángulo formado por los dos lados que se están usando; es el que está *entre* ellos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $C$ con los lados $a = 8$ y $b = 6$ fijos. **Predice** antes de mover: ¿qué ángulo da el área más grande? Anota el área para $C = 30^\circ$, $90^\circ$ y $150^\circ$. Luego: 1) busca dos ángulos distintos con exactamente la misma área; 2) compara esos dos ángulos: ¿qué suman?; 3) averigua cuál es el área máxima que puede tener un triángulo con esos dos lados y en qué ángulo ocurre. ¿Cómo lo explica la altura $h$ que se dibuja?`,
      explore: {
        params: [{ name: 'm', label: r`C`, min: 10, max: 170, step: 5, value: 40 }],
        graph: graph({
          x: [-8, 10],
          y: [-1, 8],
          axes: false,
          grid: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [8, 0], color: 'azul', label: r`a = 8` },
            { from: [0, 0], to: ['6cos(m*pi/180)', '6sin(m*pi/180)'], color: 'rojo', label: r`b = 6` },
            { from: [8, 0], to: ['6cos(m*pi/180)', '6sin(m*pi/180)'], color: 'gris' },
            { from: ['6cos(m*pi/180)', 0], to: ['6cos(m*pi/180)', '6sin(m*pi/180)'], color: 'naranja', dashed: true, label: r`h` },
          ],
          points: [
            { x: 0, y: 0, color: 'gris', label: 'C' },
            { x: 8, y: 0, color: 'gris', label: 'B' },
            { x: '6cos(m*pi/180)', y: '6sin(m*pi/180)', color: 'gris', label: 'A' },
          ],
          arcs: [{ cx: 0, cy: 0, r: 1.3, from: 0, to: 'm*pi/180', color: 'verde', label: 'C' }],
          alt: `Triángulo con el vértice C en el origen, base a de longitud ocho sobre el eje horizontal y lado b de longitud seis que gira según el ángulo C. Una altura punteada naranja baja del vértice A hasta la recta de la base.`,
        }),
        readouts: [
          { label: r`$\sen C$`, expr: 'sin(m*pi/180)', decimals: 3 },
          { label: r`Altura $h = b\,\sen C$`, expr: '6*sin(m*pi/180)', decimals: 2 },
          { label: r`Área $= \frac{1}{2}\,ab\,\sen C$`, expr: '24*sin(m*pi/180)', decimals: 2 },
        ],
        prompt: r`La altura \naranja{$h$} crece y decrece con $\sen C$. Observa en qué ángulo el área es máxima y qué pasa con ángulos suplementarios como $30^\circ$ y $150^\circ$.`,
      },
    },

    formulas: [
      r`\text{Área} = \frac{1}{2}\,ab\,\sen C`,
      r`s = \frac{a + b + c}{2}`,
      r`\text{Área} = \sqrt{s\,(s - a)(s - b)(s - c)}`,
    ],

    mistakes: [
      {
        wrong: r`Con $a = 7$, $b = 10$ y $A = 40^\circ$: $\text{Área} = \frac{1}{2}\cdot 7\cdot 10\cdot\sen 40^\circ$`,
        right: r`Hace falta el ángulo **entre** $a$ y $b$, que es $C$. Con $A$ no se puede usar esta fórmula directamente.`,
        why: r`El ángulo $A$ está opuesto al lado $a$, no comprendido entre $a$ y $b$. Antes de multiplicar, comprueba que el ángulo sea el que forman los dos lados que usas.`,
      },
      {
        wrong: r`Con lados $13$, $14$ y $15$: $s = 13 + 14 + 15 = 42$`,
        right: r`$s = \frac{13 + 14 + 15}{2} = 21$`,
        why: r`El semiperímetro es la **mitad** del perímetro. Si usas el perímetro entero en la fórmula de Herón, el resultado sale muy distinto del correcto.`,
      },
      {
        wrong: r`$\text{Área} = 21\cdot 8\cdot 7\cdot 6 = 7056$`,
        right: r`$\text{Área} = \sqrt{21\cdot 8\cdot 7\cdot 6} = 84$`,
        why: r`El producto de la fórmula de Herón está **dentro de una raíz cuadrada**. Sin la raíz, las unidades no serían cuadradas sino de cuarta potencia y el número sería enorme.`,
      },
    ],

    realWorld: r`Los topógrafos calculan la superficie de terrenos triangulares midiendo los lados o dos lados y un ángulo; los ingenieros usan la misma idea para velas, láminas y cubiertas triangulares.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['dos-lados-angulo', 'heron', 'dato-faltante'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'heron':
        return heron(rng, level);
      case 'dato-faltante':
        return datoFaltante(rng, level);
      case 'aplicado':
        return aplicado(rng, level);
      default:
        return dosLadosAngulo(rng, level);
    }
  },
});
