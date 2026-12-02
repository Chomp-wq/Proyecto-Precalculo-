/**
 * Ley de senos: resolver triángulos oblicuángulos (AAL, ALA y LLA), incluido el caso ambiguo.
 */
import { defineTopic, r, ans, step, fmt, graph, table, roundTo } from '@/content/kit';
import type { Level, NumberAnswer, Problem, Rng, SolutionStep } from '@/core/types';
import { sinD, asinD, sinE, dec, stable, triFigure } from './_trig-triangulos-b';

const VARIANTS = ['lado-desconocido', 'angulo-desconocido', 'caso-ambiguo', 'aplicado'] as const;
type Variant = (typeof VARIANTS)[number];

const ANG = ['A', 'B', 'C'] as const;
const SIDE = ['a', 'b', 'c'] as const;

/** Tolerancia ampliada para resultados que dependen de un valor intermedio redondeado. */
const loose = (n: NumberAnswer, tol: number): NumberAnswer => ({ ...n, tol });

/* -------------------------------------------------------------------------- */
/*  Variante 1: lado desconocido (AAL o ALA)                                   */
/* -------------------------------------------------------------------------- */

function ladoDesconocido(rng: Rng, level: Level): Problem {
  let angles = [50, 60, 70];
  let k = 0;
  let t = 1;
  let u = 2;
  let known = 10;
  let target = 10;
  let ratio2 = 0;
  for (let i = 0; i < 400; i++) {
    const a1 = rng.int(level === 3 ? 100 : 35, level === 3 ? 130 : 80);
    const a2 = rng.int(25, 80);
    const a3 = 180 - a1 - a2;
    if (a3 < 20 || a3 > (level === 3 ? 60 : 100)) continue;
    angles = rng.shuffle([a1, a2, a3]);
    [k, t, u] = rng.shuffle([0, 1, 2]);
    known = rng.int(8, 40);
    const K = angles[k];
    const T = angles[t];
    target = (known * sinD(T)) / sinD(K);
    if (target < 3 || target > 90 || !stable(target, 1)) continue;
    ratio2 = roundTo(known / sinD(K), 2);
    const viaRounded = roundTo(ratio2 * roundTo(sinD(T), 4), 1);
    if (viaRounded !== roundTo(target, 1)) continue;
    break;
  }
  const K = angles[k];
  const T = angles[t];
  const kS = SIDE[k], kA = ANG[k];
  const tS = SIDE[t], tA = ANG[t];

  // Qué ángulos se dan: nivel 1, los opuestos a los dos lados; niveles 2 y 3, hay que hallar un ángulo.
  const given: number[] = level === 1 ? [k, t] : level === 2 ? [k, u] : [t, u];
  const needThird = level !== 1;
  const missingIdx = level === 2 ? t : level === 3 ? k : -1;
  const sorted = [...given].sort((x, y) => x - y);
  const givenTxt = sorted.map((i) => `$${ANG[i]} = ${fmt.deg(angles[i])}$`).join(', ');

  const sides: { a?: string; b?: string; c?: string } = {};
  sides[kS] = `${known}`;
  sides[tS] = r`\rojo{?}`;
  const angLabels: { A?: string; B?: string; C?: string } = {};
  for (const i of given) angLabels[ANG[i]] = fmt.deg(angles[i]);
  const shape = angles.map((d) => sinD(d));
  const figure = triFigure({
    a: shape[0],
    b: shape[1],
    c: shape[2],
    sides,
    angles: angLabels,
    alt: `Triángulo ABC con ${given.length === 2 ? 'dos ángulos marcados' : 'ángulos marcados'}; el lado ${kS} mide ${known} y el lado ${tS} está marcado con un signo de interrogación.`,
  });

  const steps: SolutionStep[] = [];
  if (needThird) {
    const idx = missingIdx;
    steps.push(
      step(
        r`Los ángulos de un triángulo suman $180^\circ$. Halla $${ANG[idx]}$, el ángulo opuesto al lado ${SIDE[idx]}, ${level === 3 ? 'para formar el par «lado conocido y ángulo opuesto»' : 'que es el que se empareja con el lado que buscas'}.`,
        r`${ANG[idx]} = 180^\circ - ${angles[sorted[0]]}^\circ - ${angles[sorted[1]]}^\circ = ${fmt.deg(angles[idx])}`,
        { prompt: r`¿Cuánto mide $${ANG[idx]}$ (en grados)?`, answer: ans.num(angles[idx]) },
      ),
    );
  }
  steps.push(
    step(
      r`Ya conoces un lado y su ángulo opuesto ($${kS} = ${known}$ y $${kA} = ${fmt.deg(K)}$). Plantea la ley de senos con el lado que buscas, $${tS}$, y su ángulo opuesto $${tA} = ${fmt.deg(T)}$.`,
      r`\frac{${tS}}{\sen ${fmt.deg(T)}} = \frac{${known}}{\sen ${fmt.deg(K)}}`,
    ),
    step(
      r`Calcula la razón conocida con la calculadora **en modo grados**.`,
      r`\frac{${known}}{\sen ${fmt.deg(K)}} \approx ${dec(ratio2, 2)}`,
      { prompt: r`¿Cuánto vale $\frac{${known}}{\sen ${fmt.deg(K)}}$? Redondea a dos decimales.`, answer: ans.rounded(known / sinD(K), 2) },
    ),
    step(
      r`Despeja $${tS}$ multiplicando ambos lados por $\sen ${fmt.deg(T)}$ y calcula.`,
      r`${tS} = ${dec(ratio2, 2)} \cdot \sen ${fmt.deg(T)} \approx ${dec(ratio2, 2)} \cdot ${dec(sinD(T), 4)} \approx ${dec(target, 1)}`,
    ),
  );

  return {
    variant: 'lado-desconocido',
    statement: r`En el triángulo $ABC$ se sabe que ${givenTxt} y $${kS} = ${known}$. Halla el lado $${tS}$. Redondea a una cifra decimal.`,
    figure,
    answer: ans.rounded(target, 1),
    oracle: { kind: 'value', expr: `${known}*${sinE(T)}/${sinE(K)}` },
    calc: true,
    seconds: level === 1 ? 75 : 100,
    hints: [
      needThird
        ? r`Primero halla el tercer ángulo con $A + B + C = 180^\circ$. Cada lado se empareja con el ángulo que tiene enfrente.`
        : r`Cada lado se empareja con el ángulo que tiene enfrente: $\frac{a}{\sen A} = \frac{b}{\sen B} = \frac{c}{\sen C}$. Usa el par completo que ya conoces.`,
      r`Despeja el lado que buscas y calcula con la calculadora en modo grados.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo desconocido (LLA sin ambigüedad)                        */
/* -------------------------------------------------------------------------- */

function anguloDesconocido(rng: Rng, level: Level): Problem {
  let X = 40;
  let x = 12;
  let y = 8;
  let Y = 0;
  let k = 0;
  let t = 1;
  let u = 2;
  let sY = 0;
  for (let i = 0; i < 500; i++) {
    X = level === 1 ? rng.int(30, 75) : rng.int(25, 130);
    if (X > 85 && X < 95) continue;
    y = rng.int(5, 18);
    x = y + rng.int(1, 10);
    sY = (y * sinD(X)) / x;
    if (sY >= 0.97) continue;
    Y = asinD(sY);
    if (!stable(Y, 1)) continue;
    if (X + Y >= 179) continue;
    [k, t, u] = rng.shuffle([0, 1, 2]);
    if (level === 3) {
      const Z = 180 - X - Y;
      const z = (x * sinD(Z)) / sinD(X);
      if (!stable(z, 1) || z < 2) continue;
    }
    break;
  }
  const Z = 180 - X - Y;
  const z = (x * sinD(Z)) / sinD(X);
  const xA = ANG[k], xS = SIDE[k];
  const yA = ANG[t], yS = SIDE[t];
  const zA = ANG[u], zS = SIDE[u];

  const sides: { a?: string; b?: string; c?: string } = {};
  sides[xS] = `${x}`;
  sides[yS] = `${y}`;
  if (level === 3) sides[zS] = r`\rojo{?}`;
  const angLabels: { A?: string; B?: string; C?: string } = {};
  angLabels[xA] = fmt.deg(X);
  const shape: number[] = [0, 0, 0];
  shape[k] = x;
  shape[t] = y;
  shape[u] = z;
  const figure = triFigure({
    a: shape[0],
    b: shape[1],
    c: shape[2],
    sides,
    angles: angLabels,
    alt: `Triángulo ABC con el ángulo ${xA} de ${X} grados, el lado ${xS} de ${x} y el lado ${yS} de ${y}.`,
  });

  const steps: SolutionStep[] = [
    step(
      r`Tienes el par «lado y ángulo opuesto» ($${xS} = ${x}$, $${xA} = ${fmt.deg(X)}$) y el lado $${yS} = ${y}$. Plantea la ley de senos con el ángulo que buscas, $${yA}$, que está opuesto a $${yS}$. Conviene escribirla con los senos arriba.`,
      r`\frac{\sen ${yA}}{${yS}} = \frac{\sen ${xA}}{${xS}} \;\Rightarrow\; \frac{\sen ${yA}}{${y}} = \frac{\sen ${fmt.deg(X)}}{${x}}`,
    ),
    step(
      r`Despeja $\sen ${yA}$ multiplicando por $${y}$ y calcula con la calculadora en modo grados.`,
      r`\sen ${yA} = \frac{${y}\,\sen ${fmt.deg(X)}}{${x}} \approx ${dec(sY, 4)}`,
      { prompt: r`¿Cuánto vale $\sen ${yA}$? Redondea a tres decimales.`, answer: ans.rounded(sY, 3) },
    ),
    step(
      r`Aplica la función inversa (tecla $\sen^{-1}$). Como el lado $${yS} = ${y}$ es menor que $${xS} = ${x}$, el ángulo $${yA}$ es menor que $${xA}$ y por tanto agudo: no hay segundo triángulo.`,
      r`${yA} = \arcsen(${dec(sY, 4)}) \approx ${fmt.deg(roundTo(Y, 1))}`,
    ),
  ];
  if (level === 3) {
    steps.push(
      step(
        r`Halla el tercer ángulo: los tres suman $180^\circ$.`,
        r`${zA} = 180^\circ - ${fmt.deg(X)} - ${fmt.deg(roundTo(Y, 1))} \approx ${fmt.deg(roundTo(Z, 1))}`,
        { prompt: r`¿Cuánto mide $${zA}$? Redondea a un decimal.`, answer: ans.rounded(Z, 1) },
      ),
      step(
        r`Usa de nuevo la ley de senos con el par conocido para hallar el lado $${zS}$.`,
        r`${zS} = \frac{${x}\,\sen ${fmt.deg(roundTo(Z, 1))}}{\sen ${fmt.deg(X)}} \approx ${dec(z, 1)}`,
      ),
    );
  }

  const base: Problem = {
    variant: 'angulo-desconocido',
    statement:
      level < 3
        ? r`En el triángulo $ABC$ se sabe que $${xA} = ${fmt.deg(X)}$, $${xS} = ${x}$ y $${yS} = ${y}$. Halla el ángulo $${yA}$ en grados. Redondea a una cifra decimal.`
        : r`En el triángulo $ABC$ se sabe que $${xA} = ${fmt.deg(X)}$, $${xS} = ${x}$ y $${yS} = ${y}$. Halla el ángulo $${yA}$ y el lado $${zS}$. Redondea ambos a una cifra decimal.`,
    figure,
    answer:
      level < 3
        ? loose(ans.rounded(Y, 1), 0.08)
        : ans.multi([
            [r`$${yA}$ (en grados)`, loose(ans.rounded(Y, 1), 0.08)],
            [r`$${zS}$`, loose(ans.rounded(z, 1), 0.15)],
          ]),
    oracle:
      level < 3
        ? { kind: 'value', expr: `asin(${y}*${sinE(X)}/${x})*180/pi` }
        : [
            { kind: 'value', expr: `asin(${y}*${sinE(X)}/${x})*180/pi`, part: 0 },
            { kind: 'value', expr: `${x}*sin((180-(${X})-asin(${y}*${sinE(X)}/${x})*180/pi)*pi/180)/${sinE(X)}`, part: 1 },
          ],
    calc: true,
    seconds: level === 3 ? 150 : 90,
    hints: [
      r`Empareja cada lado con su ángulo opuesto y despeja el seno del ángulo que buscas: $\sen ${yA} = \frac{${y}\,\sen ${fmt.deg(X)}}{${x}}$.`,
      r`Con $\sen^{-1}$ obtienes el ángulo agudo. Aquí es el único posible porque el lado opuesto al ángulo buscado es el menor.`,
    ],
    solution: steps,
  };
  return base;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: caso ambiguo                                                   */
/* -------------------------------------------------------------------------- */

interface Amb {
  A: number;
  a: number;
  b: number;
  count: 0 | 1 | 2;
  B1?: number;
  B2?: number;
  sinB: number;
}

function ambCount(A: number, a: number, b: number): Amb {
  const sinB = (b * sinD(A)) / a;
  if (sinB > 1 + 1e-12) return { A, a, b, count: 0, sinB };
  if (Math.abs(sinB - 1) < 1e-9) return { A, a, b, count: 1, B1: 90, sinB: 1 };
  const B1 = asinD(sinB);
  const B2 = 180 - B1;
  const ok1 = A + B1 < 180 - 1e-9;
  const ok2 = A + B2 < 180 - 1e-9;
  if (ok1 && ok2) return { A, a, b, count: 2, B1, B2, sinB };
  if (ok1) return { A, a, b, count: 1, B1, sinB };
  return { A, a, b, count: 0, sinB };
}

function casoAmbiguo(rng: Rng, level: Level): Problem {
  // Se elige primero cuántos triángulos habrá y se busca un ejemplo con márgenes claros.
  const want = rng.pick([0, 1, 1, 2, 2, 2] as const);
  let d: Amb = ambCount(35, 8, 12);
  let tie = false;
  for (let i = 0; i < 1000; i++) {
    const acute = want === 2 ? true : rng.bool(0.65);
    const A = acute ? rng.int(20, 75) : rng.int(100, 140);
    const b = rng.int(6, 22);
    const a = rng.int(3, 30);
    if (level === 3 && want === 1 && acute && rng.bool(0.25)) {
      // Caso límite exacto: A = 30°, a = b/2 → triángulo rectángulo.
      const bb = 2 * rng.int(4, 11);
      d = ambCount(30, bb / 2, bb);
      tie = true;
      break;
    }
    const h = b * sinD(A);
    const c = ambCount(A, a, b);
    if (c.count !== want) continue;
    if (Math.abs(a - h) < 0.35 || Math.abs(a - b) < 1) continue; // lejos de los casos límite
    if (c.B1 !== undefined && !stable(c.B1, 1)) continue;
    d = c;
    tie = false;
    break;
  }
  const { A, a, b } = d;
  const h = b * sinD(A);
  const sinB = d.sinB;
  const caseTxt = (): string => {
    if (A < 90) {
      if (a < h - 1e-9) return r`Como $A$ es agudo y $a < h = b\,\sen A \approx ${dec(h, 2)}$, el lado $a$ no alcanza la base: **no hay triángulo**.`;
      if (Math.abs(a - h) < 1e-9) return r`Como $a = h = b\,\sen A = ${dec(h, 2)}$, el lado $a$ toca la base en un solo punto: **un triángulo rectángulo**.`;
      if (a < b) return r`Como $A$ es agudo y $h \approx ${dec(h, 2)} < a < b$, el lado $a$ corta la base en dos puntos: **dos triángulos**.`;
      return r`Como $A$ es agudo y $a \geq b$, solo uno de los dos cortes queda al lado correcto: **un triángulo**.`;
    }
    return a > b
      ? r`Como $A$ es obtuso y $a > b$, hay **un triángulo**.`
      : r`Como $A$ es obtuso y $a \leq b$, el lado opuesto al ángulo mayor no es el mayor: **no hay triángulo**.`;
  };

  const common: SolutionStep[] = [
    step(
      r`Las condiciones $A = ${fmt.deg(A)}$, $a = ${a}$ y $b = ${b}$ forman un caso «lado-lado-ángulo». Plantea la ley de senos y despeja $\sen B$.`,
      r`\frac{\sen B}{${b}} = \frac{\sen ${fmt.deg(A)}}{${a}} \;\Rightarrow\; \sen B = \frac{${b}\,\sen ${fmt.deg(A)}}{${a}} \approx ${dec(sinB, 4)}`,
      { prompt: r`¿Cuánto vale $\sen B$? Redondea a tres decimales (si te sale mayor que $1$, escribe ese valor).`, answer: ans.rounded(sinB, 3) },
    ),
  ];

  if (level < 3) {
    const steps = [...common];
    if (d.count === 0 && sinB > 1) {
      steps.push(
        step(r`Un seno nunca es mayor que $1$. Como $\sen B > 1$, **ningún ángulo $B$ cumple** la condición.`, r`\sen B \approx ${dec(sinB, 3)} > 1 \;\Rightarrow\; \text{0 triángulos}`),
      );
    } else {
      const B1 = asinD(Math.min(sinB, 1));
      const B2 = 180 - B1;
      steps.push(
        step(
          r`Hay dos ángulos entre $0^\circ$ y $180^\circ$ con ese seno: el agudo $B_1 = \arcsen(${dec(sinB, 4)}) \approx ${fmt.deg(roundTo(B1, 1))}$ y el obtuso $B_2 = 180^\circ - B_1 \approx ${fmt.deg(roundTo(B2, 1))}$.`,
          r`B_1 \approx ${fmt.deg(roundTo(B1, 1))}, \qquad B_2 \approx ${fmt.deg(roundTo(B2, 1))}`,
        ),
        step(
          r`Un ángulo $B$ sirve solo si $A + B < 180^\circ$. Comprueba cada uno: $A + B_1 \approx ${fmt.deg(roundTo(A + B1, 1))}$ y $A + B_2 \approx ${fmt.deg(roundTo(A + B2, 1))}$.`,
          r`${d.count === 2 ? r`\text{ambos suman menos de } 180^\circ \;\Rightarrow\; 2 \text{ triángulos}` : d.count === 1 ? (sinB >= 1 - 1e-9 ? r`B = 90^\circ \;\Rightarrow\; 1 \text{ triángulo}` : r`\text{solo } B_1 \text{ cumple} \;\Rightarrow\; 1 \text{ triángulo}`) : r`\text{ninguno cumple} \;\Rightarrow\; 0 \text{ triángulos}`}`,
        ),
        step(caseTxt()),
      );
    }
    return {
      variant: 'caso-ambiguo',
      statement: r`En un triángulo $ABC$ se conocen $A = ${fmt.deg(A)}$, $a = ${a}$ y $b = ${b}$. ¿Cuántos triángulos distintos cumplen estos datos? Escribe $0$, $1$ o $2$.`,
      answer: ans.num(d.count),
      seconds: 100,
      calc: true,
      hints: [
        r`Despeja $\sen B = \frac{b\,\sen A}{a}$. Si sale mayor que $1$, no hay triángulo.`,
        r`Si $\sen B \leq 1$, hay dos ángulos posibles: $B_1$ y $180^\circ - B_1$. Cada uno vale solo si, sumado a $A$, queda menor que $180^\circ$.`,
      ],
      solution: steps,
    };
  }

  // Nivel 3: hallar todos los valores posibles de B.
  const label = 'B';
  const steps = [...common];
  let answer;
  let oracle;
  if (d.count === 0) {
    steps.push(
      step(
        sinB > 1
          ? r`Un seno no puede ser mayor que $1$: ningún ángulo $B$ cumple.`
          : r`Los ángulos con ese seno son $B_1 = \arcsen(${dec(sinB, 4)})$ y $180^\circ - B_1$, pero ninguno cumple $A + B < 180^\circ$.`,
        r`\text{no hay triángulo}`,
      ),
    );
    answer = ans.noSolution({ label });
    oracle = undefined;
  } else {
    const B1 = d.B1 as number;
    const B2 = 180 - B1;
    steps.push(
      step(
        r`El ángulo agudo con ese seno es $B_1 = \arcsen(${dec(sinB, 4)})$${tie ? '' : r`; el obtuso es $B_2 = 180^\circ - B_1$`}.`,
        tie ? r`B_1 = 90^\circ` : r`B_1 \approx ${fmt.deg(roundTo(B1, 1))}, \qquad B_2 \approx ${fmt.deg(roundTo(B2, 1))}`,
        { prompt: r`¿Cuánto mide $B_1$, el ángulo agudo? Redondea a un decimal.`, answer: ans.rounded(B1, 1) },
      ),
    );
    if (d.count === 2) {
      steps.push(
        step(
          r`Comprueba que cada uno forma un triángulo: $A + B_1 \approx ${fmt.deg(roundTo(A + B1, 1))} < 180^\circ$ y $A + B_2 \approx ${fmt.deg(roundTo(A + B2, 1))} < 180^\circ$. Los dos valen.`,
          r`B = ${fmt.deg(roundTo(B1, 1))} \quad\text{o}\quad B = ${fmt.deg(roundTo(B2, 1))}`,
        ),
      );
      answer = ans.set([roundTo(B1, 1), roundTo(B2, 1)], { label, tol: 0.08 });
    } else if (tie) {
      steps.push(
        step(r`Como $\sen B = 1$ el único ángulo es $B = 90^\circ$ (y $180^\circ - 90^\circ$ es el mismo): se forma un triángulo rectángulo.`, r`B = 90^\circ`),
      );
      answer = ans.set([90], { label });
    } else {
      steps.push(
        step(
          r`Prueba el obtuso: $A + B_2 \approx ${fmt.deg(roundTo(A + B2, 1))}$, que no es menor que $180^\circ$ y por eso no vale. Solo sirve $B_1$.`,
          r`B = ${fmt.deg(roundTo(B1, 1))}`,
        ),
      );
      answer = ans.set([roundTo(B1, 1)], { label, tol: 0.08 });
    }
    oracle = { kind: 'roots' as const, lhs: `sin(B*pi/180)`, rhs: `${b}*${sinE(A)}/${a}`, var: 'B' };
  }

  return {
    variant: 'caso-ambiguo',
    statement: r`En un triángulo $ABC$ se conocen $A = ${fmt.deg(A)}$, $a = ${a}$ y $b = ${b}$. Halla **todos** los valores posibles del ángulo $B$ en grados, redondeados a un decimal; si no existe ninguno, indica que no hay solución.`,
    answer,
    oracle,
    seconds: 130,
    calc: true,
    hints: [
      r`Despeja $\sen B = \frac{b\,\sen A}{a}$. Un ángulo agudo $B_1$ siempre sirve si $\sen B \leq 1$; su «gemelo» $180^\circ - B_1$ tiene el mismo seno.`,
      r`Descarta cualquier $B$ que, sumado con $A$, llegue a $180^\circ$ o más.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: problema aplicado                                              */
/* -------------------------------------------------------------------------- */

const SCENES = [
  { pts: ['P', 'Q'], unit: 'm', base: [60, 180], what: 'un árbol T en la orilla opuesta de un río', width: 'el ancho del río' },
  { pts: ['P', 'Q'], unit: 'km', base: [8, 30], what: 'un barco T en el mar', width: 'la distancia del barco a la costa (en línea recta hasta la recta PQ)' },
  { pts: ['P', 'Q'], unit: 'm', base: [80, 250], what: 'una columna de humo T en el bosque', width: 'la distancia del humo a la carretera PQ (en línea recta)' },
] as const;

function aplicado(rng: Rng, level: Level): Problem {
  const sc = rng.pick(SCENES);
  let al = 50;
  let be = 60;
  let d = 100;
  let PT = 0;
  let QT = 0;
  let out = 0;
  let ask: 'PT' | 'QT' | 'ancho' = 'PT';
  for (let i = 0; i < 500; i++) {
    al = rng.int(35, 80);
    be = rng.int(35, 80);
    if (level === 3 && rng.bool(0.4)) be = rng.int(100, 125);
    const ga = 180 - al - be;
    if (ga < 20) continue;
    d = rng.int(sc.base[0], sc.base[1]);
    if (sc.unit === 'm') d = Math.round(d / 5) * 5;
    PT = (d * sinD(be)) / sinD(ga);
    QT = (d * sinD(al)) / sinD(ga);
    ask = level === 3 ? 'ancho' : rng.pick(['PT', 'QT'] as const);
    out = ask === 'PT' ? PT : ask === 'QT' ? QT : PT * sinD(al);
    if (!stable(out, 1)) continue;
    if (ask === 'ancho' && !stable(PT, 1)) continue;
    break;
  }
  const ga = 180 - al - be;
  const unit = sc.unit;
  const figure = triFigure({
    a: d,
    b: QT,
    c: PT,
    names: { A: 'T', B: 'P', C: 'Q' },
    sides: { a: `${d}\\ \\text{${unit}}` },
    angles: { B: fmt.deg(al), C: fmt.deg(be) },
    height: ask === 'ancho' ? { label: r`\verde{h}` } : undefined,
    alt: `Triángulo con la base PQ de ${d} ${unit === 'm' ? 'metros' : 'kilómetros'}, el ángulo en P de ${al} grados, el ángulo en Q de ${be} grados y el punto T en el vértice superior.`,
  });
  const goal = ask === 'PT' ? 'la distancia de P a T' : ask === 'QT' ? 'la distancia de Q a T' : sc.width;
  const steps: SolutionStep[] = [
    step(
      r`El triángulo $PQT$ tiene un ángulo en $P$ ($${fmt.deg(al)}$), otro en $Q$ ($${fmt.deg(be)}$) y el lado $PQ = ${d}$. Los ángulos suman $180^\circ$: halla el ángulo en $T$, que es el opuesto a $PQ$.`,
      r`T = 180^\circ - ${fmt.deg(al)} - ${fmt.deg(be)} = ${fmt.deg(ga)}`,
      { prompt: r`¿Cuánto mide el ángulo en $T$?`, answer: ans.num(ga) },
    ),
    step(
      ask === 'QT'
        ? r`Ya tienes el par $PQ$ y $T$. $QT$ está opuesto al ángulo en $P$, así que plantea la ley de senos con ese par.`
        : r`Ya tienes el par $PQ$ y $T$. $PT$ está opuesto al ángulo en $Q$, así que plantea la ley de senos con ese par.`,
      ask === 'QT'
        ? r`\frac{QT}{\sen ${fmt.deg(al)}} = \frac{${d}}{\sen ${fmt.deg(ga)}}`
        : r`\frac{PT}{\sen ${fmt.deg(be)}} = \frac{${d}}{\sen ${fmt.deg(ga)}}`,
    ),
    step(
      r`Despeja y calcula con la calculadora en modo grados.`,
      ask === 'QT'
        ? r`QT = \frac{${d}\,\sen ${fmt.deg(al)}}{\sen ${fmt.deg(ga)}} \approx ${dec(QT, 1)}\ \text{${unit}}`
        : r`PT = \frac{${d}\,\sen ${fmt.deg(be)}}{\sen ${fmt.deg(ga)}} \approx ${dec(PT, 1)}\ \text{${unit}}`,
    ),
  ];
  if (ask === 'ancho') {
    steps[2] = step(
      r`Despeja $PT$ y calcula con la calculadora en modo grados.`,
      r`PT = \frac{${d}\,\sen ${fmt.deg(be)}}{\sen ${fmt.deg(ga)}} \approx ${dec(PT, 1)}\ \text{${unit}}`,
      { prompt: r`¿Cuánto mide $PT$? Redondea a un decimal.`, answer: loose(ans.rounded(PT, 1), 0.1) },
    );
    steps.push(
      step(
        r`La distancia pedida es la altura $h$ de $T$ a la recta $PQ$. En el triángulo rectángulo que forma, $h$ es el cateto opuesto al ángulo en $P$ y $PT$ es la hipotenusa.`,
        r`h = PT\,\sen ${fmt.deg(al)} \approx ${dec(PT, 1)} \cdot ${dec(sinD(al), 4)} \approx ${dec(out, 1)}\ \text{${unit}}`,
      ),
    );
  }

  const oracleExpr =
    ask === 'PT'
      ? `${d}*${sinE(be)}/${sinE(ga)}`
      : ask === 'QT'
        ? `${d}*${sinE(al)}/${sinE(ga)}`
        : `${d}*${sinE(be)}/${sinE(ga)}*${sinE(al)}`;

  return {
    variant: 'aplicado',
    statement: r`Desde dos puntos $P$ y $Q$, separados ${d} ${unit === 'm' ? 'metros' : 'kilómetros'}, se observa ${sc.what}. Los ángulos medidos son $\angle TPQ = ${fmt.deg(al)}$ y $\angle TQP = ${fmt.deg(be)}$. Calcula ${goal}. Redondea a una cifra decimal.`,
    figure,
    answer: loose(ans.rounded(out, 1, { unit: unit === 'm' ? 'metros' : 'kilómetros' }), ask === 'ancho' ? 0.1 : 0.05 + 1e-9),
    oracle: { kind: 'value', expr: oracleExpr },
    calc: true,
    seconds: level === 3 ? 160 : 120,
    hints: [
      r`Dibuja el triángulo $PQT$ y halla primero el ángulo en $T$ (los tres ángulos suman $180^\circ$).`,
      ask === 'ancho'
        ? r`Primero halla $PT$ con la ley de senos; luego la distancia más corta de $T$ a la recta $PQ$ es perpendicular a ella.`
        : r`Cada lado se empareja con el ángulo opuesto: $PQ$ con el ángulo en $T$, y el lado que buscas con el ángulo del extremo contrario.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

// Exploración: B y C se mueven; A = 180° − B − C. Lado a = 10 fijo.
const EX_c = '10*sin(n*pi/180)/sin((m+n)*pi/180)';
const EX_Ax = `(${EX_c})*cos(m*pi/180)`;
const EX_Ay = `(${EX_c})*sin(m*pi/180)`;
const EX_b = `sqrt((10-${EX_Ax})^2+(${EX_Ay})^2)`;

export default defineTopic({
  id: 'trig-triangulos/ley-senos',

  lesson: {
    intro: r`En cualquier triángulo, cada lado es proporcional al seno del ángulo que tiene enfrente: $\frac{a}{\sen A} = \frac{b}{\sen B} = \frac{c}{\sen C}$. Es la herramienta para resolver triángulos que **no** tienen ángulo recto cuando conoces un lado y su ángulo opuesto, más un dato adicional. Con dos lados y un ángulo no incluido puede haber cero, uno o dos triángulos: es el **caso ambiguo**.`,

    visual: {
      text: r`Mira cómo se corresponden los colores: el lado \azul{$a$} está frente al ángulo \azul{$A$}, el lado \rojo{$b$} frente al \rojo{$B$} y el lado \verde{$c$} frente al \verde{$C$}. Cada lado, dividido entre el seno de su ángulo opuesto, da el mismo número:

$$\frac{\azul{a}}{\sen \azul{A}} = \frac{\rojo{b}}{\sen \rojo{B}} = \frac{\verde{c}}{\sen \verde{C}}$$

En la segunda figura se conocen $A = 40^\circ$, el lado \rojo{$b = 10$} y el lado \verde{$a = 8$}. La línea punteada es la altura $h = b\,\sen A$. Como $8$ es mayor que $h$ pero menor que $10$, el lado \verde{$a$} puede «caer» en dos puntos de la base: salen **dos triángulos** distintos con los mismos datos. La tabla resume todos los casos.`,
      figures: [
        {
          figure: triFigure({
            a: 9.4,
            b: 7.2,
            c: 8.9,
            sides: { a: r`\azul{a}`, b: r`\rojo{b}`, c: r`\verde{c}` },
            angles: { A: r`\azul{A}`, B: r`\rojo{B}`, C: r`\verde{C}` },
            colors: { a: 'azul', b: 'rojo', c: 'verde' },
            angleColors: { A: 'azul', B: 'rojo', C: 'verde' },
            alt: `Triángulo ABC. El lado a, azul, está frente al ángulo A, azul; el lado b, rojo, frente al ángulo B, rojo; el lado c, verde, frente al ángulo C, verde.`,
          }),
          caption: r`Cada lado va con el ángulo que tiene **enfrente**: $\frac{\azul{a}}{\sen\azul{A}} = \frac{\rojo{b}}{\sen\rojo{B}} = \frac{\verde{c}}{\sen\verde{C}}$.`,
        },
        {
          figure: graph({
            x: [-1.5, 14],
            y: [-1.5, 8],
            equalAspect: true,
            axes: false,
            segments: [
              { from: [0, 0], to: [13, 0], color: 'gris' },
              { from: [0, 0], to: [10 * Math.cos(Math.PI * (40 / 180)), 10 * Math.sin(Math.PI * (40 / 180))], color: 'rojo', label: r`b = 10` },
              { from: [10 * Math.cos(Math.PI * (40 / 180)), 10 * Math.sin(Math.PI * (40 / 180))], to: [10 * Math.cos(Math.PI * (40 / 180)) - Math.sqrt(64 - (10 * Math.sin(Math.PI * (40 / 180))) ** 2), 0], color: 'verde', label: r`a = 8` },
              { from: [10 * Math.cos(Math.PI * (40 / 180)), 10 * Math.sin(Math.PI * (40 / 180))], to: [10 * Math.cos(Math.PI * (40 / 180)) + Math.sqrt(64 - (10 * Math.sin(Math.PI * (40 / 180))) ** 2), 0], color: 'naranja', dashed: false, label: r`a = 8` },
              { from: [10 * Math.cos(Math.PI * (40 / 180)), 10 * Math.sin(Math.PI * (40 / 180))], to: [10 * Math.cos(Math.PI * (40 / 180)), 0], color: 'azul', dashed: true, label: r`h` },
            ],
            points: [
              { x: 0, y: 0, color: 'gris', label: 'A' },
              { x: 10 * Math.cos(Math.PI * (40 / 180)), y: 10 * Math.sin(Math.PI * (40 / 180)), color: 'gris', label: 'C' },
              { x: 10 * Math.cos(Math.PI * (40 / 180)) - Math.sqrt(64 - (10 * Math.sin(Math.PI * (40 / 180))) ** 2), y: 0, color: 'verde', label: r`B_1` },
              { x: 10 * Math.cos(Math.PI * (40 / 180)) + Math.sqrt(64 - (10 * Math.sin(Math.PI * (40 / 180))) ** 2), y: 0, color: 'naranja', label: r`B_2` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.8, from: 0, to: Math.PI * (40 / 180), color: 'rojo', label: r`40^\circ` }],
            alt: `El vértice A en el origen, un lado de longitud diez a cuarenta grados con la horizontal que llega al punto C, y la base horizontal. Desde C, dos segmentos de longitud ocho llegan a dos puntos distintos de la base, B uno y B dos, formando dos triángulos. Una altura punteada baja de C a la base.`,
          }),
          caption: r`Con $A = 40^\circ$, $b = 10$ y $a = 8$: como $h \approx 6.43 < a < b$, el lado $a$ corta la base en $B_1$ **y** en $B_2$.`,
        },
        {
          figure: table({
            headers: [r`Ángulo $A$`, r`Comparación`, r`Triángulos`],
            rows: [
              [r`agudo`, r`$a < h = b\,\sen A$`, r`0`],
              [r`agudo`, r`$a = h$`, r`1 (rectángulo)`],
              [r`agudo`, r`$h < a < b$`, r`2`],
              [r`agudo`, r`$a \geq b$`, r`1`],
              [r`obtuso o recto`, r`$a \leq b$`, r`0`],
              [r`obtuso`, r`$a > b$`, r`1`],
            ],
            alt: 'Tabla del caso lado, lado, ángulo: con A agudo hay cero triángulos si a es menor que la altura, uno si es igual, dos si está entre la altura y b, y uno si a es mayor o igual que b; con A obtuso hay cero si a es menor o igual que b y uno si a es mayor.',
          }),
          caption: r`$h = b\,\sen A$ es la altura desde $C$ hasta la base.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un triángulo cualquiera, sin ángulo recto. Cada lado tiene enfrente un ángulo. Pues bien: el lado dividido entre el seno de su ángulo opuesto da siempre el mismo número, en los tres lados. ' +
        'Eso es la ley de senos. Sirve cuando conoces una pareja completa, un lado y el ángulo que tiene enfrente, y te falta un dato más. ' +
        'Si conoces dos ángulos y un lado, primero calcula el tercer ángulo, porque los tres suman ciento ochenta grados. Después armas la igualdad y despejas. ' +
        'Cuidado con tu calculadora: tiene que estar en grados. ' +
        'Hay un caso traicionero: cuando conoces dos lados y un ángulo que no está entre ellos. El seno de un ángulo agudo y el de su suplementario valen lo mismo, así que pueden salir dos ángulos posibles, uno agudo y otro obtuso. ' +
        'Revisa cada uno: solo sirve si, al sumarlo con el ángulo conocido, el total es menor que ciento ochenta grados. A veces salen dos triángulos, a veces uno, a veces ninguno.',
      mnemonic: 'Cada lado mira a su ángulo de frente: lado entre seno es lo mismo en los tres.',
      selfTalk: 'Explica en voz alta por qué, con dos lados y un ángulo que no está entre ellos, a veces hay dos triángulos posibles.',
    },

    reading: {
      text: r`**Ley de senos.** En todo triángulo $ABC$, con lados $a$, $b$, $c$ opuestos a los ángulos $A$, $B$, $C$,

$$\frac{a}{\sen A} = \frac{b}{\sen B} = \frac{c}{\sen C}.$$

**Cuándo usarla.** Cuando se conoce un lado y su ángulo opuesto más otro dato: dos ángulos y un lado (AAL o ALA) o dos lados y un ángulo opuesto a uno de ellos (LLA).

**Procedimiento.**

1. Dibuja el triángulo y rotula cada lado junto al ángulo opuesto.
2. Si hacen falta, halla el tercer ángulo con $A + B + C = 180^\circ$.
3. Escribe la proporción con el par completo conocido y la incógnita.
4. Despeja con la calculadora en modo grados (para un ángulo, usa $\sen^{-1}$).

**Caso ambiguo (LLA).** Dados $A$, $a$ y $b$, se tiene $\sen B = \frac{b\,\sen A}{a}$.

- Si $\sen B > 1$, no hay triángulo.
- Si $\sen B \leq 1$, los ángulos posibles son $B_1 = \arcsen(\sen B)$ y $B_2 = 180^\circ - B_1$. Cada uno vale solo si $A + B < 180^\circ$.
- Con $A$ agudo y $h = b\,\sen A$: $a < h$, ningún triángulo; $a = h$, uno (rectángulo); $h < a < b$, dos; $a \geq b$, uno. Con $A$ obtuso o recto: $a \leq b$, ninguno; $a > b$, uno.

**Notas.** Si el ángulo que se busca es el opuesto al mayor lado puede ser obtuso, y $\sen^{-1}$ solo da ángulos agudos; la ley de cosenos no tiene esta dificultad.`,
      terms: [
        { term: 'Ley de senos', def: r`En todo triángulo, el cociente entre un lado y el seno de su ángulo opuesto es el mismo para los tres lados.` },
        { term: 'Caso ambiguo', def: r`Datos lado-lado-ángulo (LLA) que pueden dar cero, uno o dos triángulos.` },
        { term: 'Ángulos suplementarios', def: r`Dos ángulos que suman $180^\circ$; tienen el mismo seno.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $B$ y $C$ (el lado $a = 10$ se queda fijo) y mira cómo cambia el triángulo. **Predice** antes de cada movimiento qué lado crece. Luego haz esto: 1) pon $B$ y $C$ iguales y observa que los lados $b$ y $c$ también son iguales; 2) busca una posición en la que $A$ sea el ángulo mayor y comprueba que $a$ es el lado mayor; 3) en las tres lecturas $\frac{\text{lado}}{\sen(\text{ángulo opuesto})}$, ¿qué notas siempre, sin importar los ángulos?`,
      explore: {
        params: [
          { name: 'm', label: r`B`, min: 30, max: 60, step: 5, value: 45 },
          { name: 'n', label: r`C`, min: 30, max: 70, step: 5, value: 60 },
        ],
        graph: graph({
          x: [-2, 14],
          y: [-2, 13],
          axes: false,
          grid: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [10, 0], color: 'azul', label: r`a = 10` },
            { from: [10, 0], to: [EX_Ax, EX_Ay], color: 'rojo', label: r`b` },
            { from: [EX_Ax, EX_Ay], to: [0, 0], color: 'verde', label: r`c` },
          ],
          points: [
            { x: 0, y: 0, color: 'gris', label: 'B' },
            { x: 10, y: 0, color: 'gris', label: 'C' },
            { x: EX_Ax, y: EX_Ay, color: 'gris', label: 'A' },
          ],
          arcs: [
            { cx: 0, cy: 0, r: 1.5, from: 0, to: 'm*pi/180', color: 'rojo' },
            { cx: 10, cy: 0, r: 1.5, from: '(m+n)*pi/180', to: 'pi', color: 'verde' },
          ],
          alt: `Triángulo con la base a de longitud diez, de B a C. Al mover los deslizadores de los ángulos B y C cambia la posición del vértice A y la longitud de los lados b y c.`,
        }),
        readouts: [
          { label: r`Ángulo $A$ (grados)`, expr: '180-m-n', decimals: 0 },
          { label: r`$a / \sen A$`, expr: '10/sin((m+n)*pi/180)', decimals: 3 },
          { label: r`$b / \sen B$`, expr: `(${EX_b})/sin(m*pi/180)`, decimals: 3 },
          { label: r`$c / \sen C$`, expr: `(${EX_c})/sin(n*pi/180)`, decimals: 3 },
        ],
        prompt: r`Los tres cocientes de las lecturas son iguales: es la ley de senos. Compara \azul{$a$}, \rojo{$b$} y \verde{$c$} con los ángulos opuestos.`,
      },
    },

    formulas: [
      r`\frac{a}{\sen A} = \frac{b}{\sen B} = \frac{c}{\sen C}`,
      r`A + B + C = 180^\circ`,
      r`\sen B = \frac{b\,\sen A}{a}\ ;\quad B_2 = 180^\circ - B_1`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{a}{\sen B} = \frac{b}{\sen A}$`,
        right: r`$\frac{a}{\sen A} = \frac{b}{\sen B}$`,
        why: r`Cada lado se empareja con el ángulo que tiene **enfrente**, no con cualquier ángulo. Rotula el dibujo y comprueba que la letra minúscula y la mayúscula coinciden.`,
      },
      {
        wrong: r`Con la calculadora en radianes: $\sen 40 \approx 0.745$`,
        right: r`$\sen 40^\circ \approx 0.643$`,
        why: r`Si el ángulo está en grados, la calculadora debe estar en modo grados (DEG). Un truco: $\sen 30^\circ$ debe dar $0.5$.`,
      },
      {
        wrong: r`$A = 30^\circ$, $a = 6$, $b = 10$: $\sen B = \frac{5}{6}$, así que $B \approx 56.4^\circ$ y no hay más.`,
        right: r`$B \approx 56.4^\circ$ **o** $B \approx 123.6^\circ$`,
        why: r`Con datos lado-lado-ángulo, $180^\circ - B$ tiene el mismo seno. Revisa si $A + B < 180^\circ$ para el obtuso: aquí $30^\circ + 123.6^\circ < 180^\circ$, así que los dos triángulos existen.`,
      },
    ],

    realWorld: r`La ley de senos es la base de la triangulación: así se calculan distancias a barcos, montañas o torres de vigilancia midiendo solo dos ángulos desde dos puntos separados por una distancia conocida.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['lado-desconocido', 'angulo-desconocido', 'aplicado'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'angulo-desconocido':
        return anguloDesconocido(rng, level);
      case 'caso-ambiguo':
        return casoAmbiguo(rng, level);
      case 'aplicado':
        return aplicado(rng, level);
      default:
        return ladoDesconocido(rng, level);
    }
  },
});
