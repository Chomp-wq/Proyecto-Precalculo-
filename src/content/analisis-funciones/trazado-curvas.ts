/**
 * Trazado de curvas: dominio, asíntotas, crecimiento y concavidad para identificar la gráfica de una función.
 */
import { defineTopic, r, ans, step, fmt, graph, Poly } from '@/content/kit';
import type { Figure, Level, Oracle, Problem, Rng } from '@/core/types';
import { atX, unionEx, unionTex, type Region } from './_analisis-funciones-b';

const VARIANTS = ['asintotas', 'intervalos', 'identificar-grafica', 'leer-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Familias de funciones                                                      */
/* -------------------------------------------------------------------------- */

/** Hipérbola f(x) = a + k/(x − c). */
interface Hyper {
  a: number;
  c: number;
  k: number;
}

/** Racional par f(x) = a·x² / (x² − p²). */
interface Even {
  a: number;
  p: number;
}

const hyperB = (h: Hyper): number => h.k - h.a * h.c;
const xMinus = (c: number): string => Poly.of(1, -c).toLatex('x');
const hyperFrac = (h: Hyper): string => r`\frac{${Poly.of(h.a, hyperB(h)).toLatex('x')}}{${xMinus(h.c)}}`;
const hyperShift = (h: Hyper): string => r`${h.a} ${h.k > 0 ? '+' : '-'} \frac{${Math.abs(h.k)}}{${xMinus(h.c)}}`;
const hyperEx = (h: Hyper): string => `(${h.a}) + (${h.k})/(x - (${h.c}))`;
const evenTex = (e: Even): string => r`\frac{${fmt.coef(e.a, 'x^{2}')}}{${Poly.of(1, 0, -e.p * e.p).toLatex('x')}}`;
const evenEx = (e: Even): string => `(${e.a})*x^2/(x^2 - ${e.p * e.p})`;

function pickHyper(rng: Rng, level: Level): Hyper {
  const a = level === 1 ? rng.pick([1, 2, 3]) : rng.intNZ(-3, 3);
  const c = level === 1 ? rng.pick([1, 2, 3]) : rng.intNZ(-4, 4);
  const k = level === 1 ? rng.pick([-3, -2, -1, 1, 2, 3]) : rng.intNZ(-4, 4);
  return { a, c, k };
}

function pickEven(rng: Rng, level: Level): Even {
  const a = level === 1 ? rng.pick([1, 2]) : rng.pick([-2, -1, 1, 2]);
  return { a, p: rng.int(1, 3) };
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

const WIN = 8;

function hyperFigure(h: Hyper): Figure {
  const ax = h.k > 0 ? 'baja' : 'sube';
  const left = h.k > 0 ? 'debajo' : 'arriba';
  const right = h.k > 0 ? 'arriba' : 'debajo';
  return graph({
    x: [-WIN, WIN],
    y: [-WIN, WIN],
    fns: [
      { expr: hyperEx(h), color: 'azul', domain: [-WIN, h.c - 0.05] },
      { expr: hyperEx(h), color: 'azul', domain: [h.c + 0.05, WIN] },
    ],
    vlines: [{ at: h.c, color: 'rojo', dashed: true }],
    hlines: [{ at: h.a, color: 'rojo', dashed: true }],
    alt: `Hipérbola azul con una asíntota vertical punteada en x igual a ${h.c} y una asíntota horizontal punteada en y igual a ${h.a}. Cada rama ${ax} de izquierda a derecha: la rama izquierda queda ${left} de la asíntota horizontal y la derecha ${right}.`,
  });
}

function evenFigure(e: Even): Figure {
  const eps = 0.06;
  const f = evenEx(e);
  const up = e.a > 0;
  return graph({
    x: [-WIN, WIN],
    y: [-WIN, WIN],
    fns: [
      { expr: f, color: 'azul', domain: [-WIN, -e.p - eps] },
      { expr: f, color: 'azul', domain: [-e.p + eps, e.p - eps] },
      { expr: f, color: 'azul', domain: [e.p + eps, WIN] },
    ],
    vlines: [{ at: -e.p, color: 'rojo', dashed: true }, { at: e.p, color: 'rojo', dashed: true }],
    hlines: [{ at: e.a, color: 'rojo', dashed: true }],
    points: [{ x: 0, y: 0, color: 'verde' }],
    alt: `Curva azul con dos asíntotas verticales punteadas en x igual a menos ${e.p} y x igual a ${e.p}, y una asíntota horizontal punteada en y igual a ${e.a}. La rama central pasa por el origen y ${up ? 'tiene forma de colina con su punto más alto en el origen, bajando hacia las asíntotas' : 'tiene forma de valle con su punto más bajo en el origen, subiendo hacia las asíntotas'}; las ramas exteriores se acercan a la asíntota horizontal por ${up ? 'arriba' : 'debajo'}.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  asintotas                                                                  */
/* -------------------------------------------------------------------------- */

function asintotas(rng: Rng, level: Level): Problem {
  if (level === 1) return asintotasLineal(rng, level);
  if (level === 2) return asintotasPar(rng);
  return asintotasHueco(rng);
}

function asintotasLineal(rng: Rng, level: Level): Problem {
  let h = pickHyper(rng, level);
  while (h.k === 0) h = pickHyper(rng, level);
  const { a, c } = h;
  const b = hyperB(h);
  const num = Poly.of(a, b).toLatex('x');
  const f = hyperFrac(h);
  const numAtC = a * c + b;
  return {
    variant: 'asintotas',
    statement: r`Para $f(x) = ${f}$, da la ecuación de cada asíntota. Escribe solo el valor numérico de $x$ (vertical) y de $y$ (horizontal).`,
    answer: ans.multi([
      [r`Asíntota vertical ($x =$)`, ans.set([c], { label: 'x' })],
      [r`Asíntota horizontal ($y =$)`, ans.num(a)],
    ]),
    oracle: [
      { kind: 'roots', lhs: `x - (${c})`, rhs: '0', part: 0 },
      { kind: 'limit', f: hyperEx(h), at: 'inf', part: 1 },
    ] as unknown as Oracle,
    seconds: 100,
    hints: [
      r`Una asíntota vertical aparece donde el denominador vale $0$ y el numerador no. ¿Cuándo se anula $${xMinus(c)}$?`,
      r`Para la horizontal compara los grados: arriba y abajo son de grado $1$, así que el límite en el infinito es el cociente de los coeficientes de $x$.`,
    ],
    solution: [
      step(r`El denominador se anula cuando $${xMinus(c)} = 0$. Ese es el único candidato a asíntota vertical.`, r`${xMinus(c)} = 0 \;\Rightarrow\; x = ${c}`, {
        prompt: r`¿En qué valor de $x$ se anula el denominador?`,
        answer: ans.num(c),
      }),
      step(r`Comprueba el numerador en $x = ${c}$: vale $${numAtC}$, que no es $0$. Entonces hay una asíntota vertical en $x = ${c}$ (no un agujero).`, r`${num}\Big|_{x=${c}} = ${numAtC} \neq 0`),
      step(r`Para la horizontal, calcula el límite en el infinito. Numerador y denominador tienen el mismo grado, así que el límite es el cociente de los coeficientes principales: $${a}$ arriba entre $1$ abajo.`, r`\lim_{x \to \infty} ${f} = ${a}`, {
        prompt: r`¿A qué valor tiende $f(x)$ cuando $x \to \infty$?`,
        answer: ans.num(a),
      }),
    ],
  };
}

function asintotasPar(rng: Rng): Problem {
  const a = rng.intNZ(-4, 4);
  const p = rng.int(1, 4);
  let b = rng.intNZ(-6, 6);
  while (a * p * p + b === 0) b = rng.intNZ(-6, 6);
  const num = Poly.of(a, 0, b).toLatex('x');
  const den = Poly.of(1, 0, -p * p).toLatex('x');
  const f = r`\frac{${num}}{${den}}`;
  const fx = `((${a})*x^2 + (${b}))/(x^2 - ${p * p})`;
  const nVal = a * p * p + b;
  return {
    variant: 'asintotas',
    statement: r`Para $f(x) = ${f}$, da las asíntotas verticales (todos los valores de $x$, separados con comas) y la asíntota horizontal ($y$).`,
    answer: ans.multi([
      [r`Asíntotas verticales ($x$)`, ans.set([-p, p], { label: 'x' })],
      [r`Asíntota horizontal ($y =$)`, ans.num(a)],
    ]),
    oracle: [
      { kind: 'roots', lhs: `x^2 - ${p * p}`, rhs: '0', part: 0 },
      { kind: 'limit', f: fx, at: 'inf', part: 1 },
    ] as unknown as Oracle,
    seconds: 130,
    hints: [
      r`Resuelve $${den} = 0$: son dos valores. Verifica que el numerador no se anule en ellos.`,
      r`Arriba y abajo son de grado $2$: el límite en el infinito es el cociente de los coeficientes de $x^{2}$.`,
    ],
    solution: [
      step(r`El denominador es una diferencia de cuadrados: se anula cuando $x^{2} = ${p * p}$.`, r`${den} = 0 \;\Rightarrow\; x = ${-p} \ \text{o} \ x = ${p}`, {
        prompt: r`¿Cuáles son los valores de $x$ que anulan el denominador?`,
        answer: ans.set([-p, p], { label: 'x' }),
      }),
      step(r`En $x = \pm ${p}$ el numerador vale $${a} \cdot ${p * p} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${nVal}$, distinto de $0$. Por eso en ambos hay asíntota vertical.`, r`x = ${-p} \quad \text{y} \quad x = ${p}`),
      step(r`Mismo grado arriba y abajo: el límite en el infinito es el cociente de los coeficientes de $x^{2}$, que es $${a}$ entre $1$.`, r`\lim_{x \to \pm\infty} f(x) = ${a}`, {
        prompt: r`¿Cuál es la asíntota horizontal $y = \ldots$?`,
        answer: ans.num(a),
      }),
    ],
  };
}

function asintotasHueco(rng: Rng): Problem {
  let a = 1;
  let b = 1;
  let c = 1;
  let h = 2;
  for (let i = 0; i < 200; i++) {
    a = rng.intNZ(-3, 3);
    b = rng.intNZ(-6, 6);
    c = rng.intNZ(-4, 4);
    h = rng.intNZ(-4, 4);
    if (c !== h && a * c + b !== 0 && a * h + b !== 0) break;
  }
  const lin = Poly.of(a, b).toLatex('x');
  const f = r`\frac{(${xMinus(h)})(${lin})}{(${xMinus(h)})(${xMinus(c)})}`;
  const fx = `((x - (${h}))*((${a})*x + (${b})))/((x - (${h}))*(x - (${c})))`;
  const reduced = r`\frac{${lin}}{${xMinus(c)}}`;
  return {
    variant: 'asintotas',
    statement: r`Para $f(x) = ${f}$, da la asíntota vertical, la asíntota horizontal y el valor de $x$ donde la gráfica tiene un agujero.`,
    answer: ans.multi([
      [r`Asíntota vertical ($x =$)`, ans.set([c], { label: 'x' })],
      [r`Asíntota horizontal ($y =$)`, ans.num(a)],
      [r`Agujero en $x =$`, ans.num(h)],
    ]),
    oracle: [
      { kind: 'roots', lhs: `x - (${c})`, rhs: '0', part: 0 },
      { kind: 'limit', f: fx, at: 'inf', part: 1 },
    ] as unknown as Oracle,
    seconds: 160,
    hints: [
      r`Primero busca factores comunes arriba y abajo: el factor que se cancela da un agujero, el que queda abajo da una asíntota vertical.`,
      r`Para la horizontal puedes usar la forma ya simplificada $${reduced}$: grados iguales, cociente de coeficientes principales.`,
    ],
    solution: [
      step(r`El denominador se anula en $x = ${h}$ y en $x = ${c}$. Son los candidatos.`, r`(${xMinus(h)})(${xMinus(c)}) = 0 \;\Rightarrow\; x = ${h} \ \text{o} \ x = ${c}`, {
        prompt: r`¿En qué valores de $x$ se anula el denominador?`,
        answer: ans.set([h, c], { label: 'x' }),
      }),
      step(r`El factor $${xMinus(h)}$ está arriba y abajo: se cancela. En $x = ${h}$ hay un **agujero** (la función no está definida ahí, pero no se dispara). Al simplificar queda:`, r`f(x) = ${reduced}, \quad x \neq ${h}`),
      step(r`En $x = ${c}$ el factor sigue en el denominador y el numerador vale $${a * c + b} \neq 0$: hay una **asíntota vertical** en $x = ${c}$.`, r`x = ${c}`),
      step(r`La horizontal sale de la forma simplificada: grados iguales, límite $${a}$ entre $1$.`, r`\lim_{x \to \infty} f(x) = ${a}`, {
        prompt: r`¿Cuál es la asíntota horizontal $y = \ldots$?`,
        answer: ans.num(a),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  intervalos                                                                 */
/* -------------------------------------------------------------------------- */

const R = (lo: number | '-inf', hi: number | 'inf'): Region => ({ lo, hi, sign: 1 });

function intervalos(rng: Rng, level: Level): Problem {
  const useEven = level === 3 || (level === 2 && rng.bool());
  const wantInc = rng.bool();
  const wantUp = rng.bool();
  const incName = wantInc ? 'creciente' : 'decreciente';
  const upName = wantUp ? 'hacia arriba' : 'hacia abajo';

  let fTex: string;
  let f1Tex: string;
  let f2Tex: string;
  let incRegions: Region[];
  let upRegions: Region[];
  let signF1: string;
  let signF2: string;
  let extrema: number;
  let n1: string;
  let n2: string;
  let poleList: number[];
  let extraStep: Problem['solution'][number];

  if (!useEven) {
    const h = pickHyper(rng, level === 1 ? 1 : 2);
    const { c, k } = h;
    fTex = hyperShift(h);
    f1Tex = r`\frac{${-k}}{(${xMinus(c)})^{2}}`;
    f2Tex = r`\frac{${2 * k}}{(${xMinus(c)})^{3}}`;
    // f' > 0 ⇔ k < 0 (en todo x ≠ c); f'' > 0 ⇔ k·(x − c) > 0
    const incAll = (wantInc && k < 0) || (!wantInc && k > 0);
    incRegions = incAll ? [R('-inf', c), R(c, 'inf')] : [];
    const upRight = (wantUp && k > 0) || (!wantUp && k < 0);
    upRegions = upRight ? [R(c, 'inf')] : [R('-inf', c)];
    const sgn1 = wantInc ? 1 : -1; // queremos f' * sgn1 > 0
    signF1 = `${-sgn1}*(${k})*(x - (${c}))^2`;
    signF2 = `${wantUp ? 1 : -1}*(${k})*(x - (${c}))`;
    extrema = 0;
    poleList = [c];
    n1 = r`$f'(x)$ tiene siempre el signo de $${-k}$ (el denominador es un cuadrado), así que $f$ es ${k > 0 ? 'decreciente' : 'creciente'} en cada intervalo de su dominio.`;
    n2 = r`El signo de $f''$ es el de $${fmt.coef(k, `(${xMinus(c)})`)}$: ${k > 0 ? 'positivo' : 'negativo'} a la derecha de $${c}$ y ${k > 0 ? 'negativo' : 'positivo'} a la izquierda.`;
    extraStep = step(
      r`$f'$ nunca vale $0$ (el numerador es la constante $${-k}$) y $f'$ no existe sólo en $x = ${c}$, que no está en el dominio. No hay números críticos: **0 extremos relativos**.`,
      r`f'(x) = ${f1Tex} \neq 0`,
    );
  } else {
    const e = pickEven(rng, 2);
    const { a, p } = e;
    const c1 = -2 * a * p * p;
    const c2 = 2 * a * p * p;
    fTex = evenTex(e);
    const den = Poly.of(1, 0, -p * p).toLatex('x');
    f1Tex = r`\frac{${fmt.coef(c1, 'x')}}{\left(${den}\right)^{2}}`;
    f2Tex = r`\frac{${c2}\left(3x^{2} + ${p * p}\right)}{\left(${den}\right)^{3}}`;
    // f' tiene el signo de −a·x ; f'' tiene el signo de a·(x² − p²)
    const incPos = a < 0; // f' > 0 para x > 0 (con a < 0)
    const posRegs: Region[] = incPos ? [R(0, p), R(p, 'inf')] : [R('-inf', -p), R(-p, 0)];
    const negRegs: Region[] = incPos ? [R('-inf', -p), R(-p, 0)] : [R(0, p), R(p, 'inf')];
    incRegions = wantInc ? posRegs : negRegs;
    const outer: Region[] = [R('-inf', -p), R(p, 'inf')];
    const inner: Region[] = [R(-p, p)];
    const upIsOuter = a > 0;
    upRegions = wantUp ? (upIsOuter ? outer : inner) : upIsOuter ? inner : outer;
    const sgn1 = wantInc ? 1 : -1;
    signF1 = `${sgn1}*(${-a})*x*(x^2 - ${p * p})^2/sqrt(1 + x^2)^5`;
    signF2 = `${wantUp ? 1 : -1}*(${a})*(x^2 - ${p * p})/(1 + x^2)`;
    extrema = 1;
    poleList = [-p, p];
    n1 = r`El signo de $f'$ es el de $${fmt.coef(-a, 'x')}$ (el denominador es un cuadrado): ${a > 0 ? 'positivo si $x<0$ y negativo si $x>0$' : 'negativo si $x<0$ y positivo si $x>0$'}.`;
    n2 = r`El signo de $f''$ es el de $${fmt.coef(a, `\\left(x^{2} - ${p * p}\\right)`)}$ (el factor $3x^{2}+${p * p}$ siempre es positivo): cambia en $x = \pm ${p}$.`;
    extraStep = step(
      r`Busca los números críticos: $f'(x) = 0$ sólo cuando el numerador se anula, es decir en $x = 0$ (en $x = \pm ${p}$ la función no existe). Ahí $f'$ cambia de signo, así que es un extremo relativo: **1 extremo relativo**.`,
      r`f'(x) = 0 \;\Rightarrow\; x = 0`,
      { prompt: r`¿En qué valor de $x$ se anula $f'$?`, answer: ans.num(0) },
    );
  }

  const incAnswer = unionEx(incRegions);
  const upAnswer = unionEx(upRegions);
  const nonDef = atX(poleList);
  return {
    variant: 'intervalos',
    statement: r`Sea $f(x) = ${fTex}$, con $f'(x) = ${f1Tex}$ y $f''(x) = ${f2Tex}$. Indica los intervalos abiertos donde $f$ es ${incName}, donde es cóncava ${upName}, y cuántos extremos relativos tiene. (Si no hay ninguno, escribe vacio; usa U para unir intervalos.)`,
    answer: ans.multi([
      [r`$f$ ${incName}`, ans.interval(incAnswer)],
      [r`Cóncava ${upName}`, ans.interval(upAnswer)],
      [r`Extremos relativos`, ans.num(extrema)],
    ]),
    oracle: [
      { kind: 'sign', expr: signF1, is: '>0', part: 0 },
      { kind: 'sign', expr: signF2, is: '>0', part: 1 },
    ] as unknown as Oracle,
    seconds: 150 + (level - 1) * 30,
    hints: [
      r`La función no está definida en ${nonDef}: esos valores nunca van dentro de un intervalo. Estudia el signo de $f'$ para el crecimiento y el de $f''$ para la concavidad.`,
      r`$f'>0$ significa creciente, $f'<0$ decreciente; $f''>0$ cóncava hacia arriba, $f''<0$ hacia abajo. Un extremo relativo necesita que $f'$ cambie de signo.`,
    ],
    solution: [
      step(r`Dominio: $f$ no está definida en ${nonDef}. Esos valores se excluyen de todos los intervalos y dividen la recta en zonas donde $f'$ y $f''$ conservan su signo.`, r`\text{Dominio: } \mathbb{R} \setminus \{${poleList.join(', ')}\}`),
      step(r`Signo de $f'$. ${n1}`, r`f' ${wantInc ? '>' : '<'} 0 \;\Rightarrow\; f \text{ ${incName}} \text{ en } ${unionTex(incRegions)}`, {
        prompt: r`¿En qué intervalos es $f$ ${incName}?`,
        answer: ans.interval(incAnswer),
      }),
      step(r`Signo de $f''$: la concavidad cambia sólo donde $f''$ cambia de signo o donde $f$ no existe. ${n2}`, r`f'' ${wantUp ? '>' : '<'} 0 \;\Rightarrow\; \text{cóncava ${upName}} \text{ en } ${unionTex(upRegions)}`, {
        prompt: r`¿En qué intervalos es $f$ cóncava ${upName}?`,
        answer: ans.interval(upAnswer),
      }),
      extraStep,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  identificar-grafica                                                        */
/* -------------------------------------------------------------------------- */

function identificar(rng: Rng, level: Level): Problem {
  const h = pickHyper(rng, level);
  const opts: Hyper[] = [h, { ...h, c: -h.c }, { ...h, a: -h.a }, { ...h, k: -h.k }];
  const order = rng.shuffle([0, 1, 2, 3]);
  const options = order.map((i) => ({ figure: hyperFigure(opts[i]!) }));
  const correct = order.indexOf(0);
  const dir = h.k > 0 ? 'decreciente' : 'creciente';
  const statement =
    level === 1
      ? r`Una función tiene asíntota vertical $x = ${h.c}$, asíntota horizontal $y = ${h.a}$ y es ${dir} en cada una de sus ramas. ¿Cuál es su gráfica?`
      : level === 2
        ? r`Identifica la gráfica de $f(x) = ${hyperShift(h)}$.`
        : r`Identifica la gráfica de $f(x) = ${hyperFrac(h)}$.`;
  const fDer = r`f'(x) = \frac{${-h.k}}{(${xMinus(h.c)})^{2}}`;
  return {
    variant: 'identificar-grafica',
    statement,
    answer: ans.choice(options, correct, { fixedOrder: false }),
    seconds: 90 + (level - 1) * 20,
    hints: [
      r`Primero ubica las asíntotas: la vertical está donde el denominador se anula y la horizontal es el límite en el infinito.`,
      r`Descarta con la pendiente: $f'$ tiene el signo de $${-h.k}$, así que cada rama es ${dir}.`,
    ],
    solution: [
      step(r`Asíntota vertical: el denominador $${xMinus(h.c)}$ se anula en $x = ${h.c}$.`, r`x = ${h.c}`, {
        prompt: r`¿Cuál es la asíntota vertical $x = \ldots$?`,
        answer: ans.num(h.c),
      }),
      step(r`Asíntota horizontal: cuando $x \to \pm\infty$, $\frac{${h.k}}{${xMinus(h.c)}} \to 0$, así que $f(x) \to ${h.a}$.`, r`y = ${h.a}`, {
        prompt: r`¿Cuál es la asíntota horizontal $y = \ldots$?`,
        answer: ans.num(h.a),
      }),
      step(r`Dirección de las ramas: la derivada $${fDer}$ tiene el signo de $${-h.k}$ en todo el dominio, así que $f$ es ${dir} en cada rama. Esto deja una única gráfica con esas asíntotas y esa dirección.`, r`f' ${h.k > 0 ? '<' : '>'} 0`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  leer-grafica                                                               */
/* -------------------------------------------------------------------------- */

function leer(rng: Rng, level: Level): Problem {
  const name = rng.pick(['f', 'g', 'h']);
  if (level < 3) {
    const h = pickHyper(rng, level);
    const dirs = ['creciente en cada rama', 'decreciente en cada rama', 'creciente en una rama y decreciente en la otra'];
    return {
      variant: 'leer-grafica',
      statement: r`La figura muestra la gráfica de $${name}$ (las rectas punteadas son asíntotas). Da el dominio de $${name}$, su asíntota horizontal y cómo es en cada rama.`,
      figure: hyperFigure(h),
      answer: ans.multi([
        [r`Dominio`, ans.interval(unionEx([R('-inf', h.c), R(h.c, 'inf')]))],
        [r`Asíntota horizontal ($y =$)`, ans.num(h.a)],
        [r`Comportamiento`, ans.choice(dirs, h.k > 0 ? 1 : 0, { fixedOrder: true })],
      ]),
      oracle: [
        { kind: 'domain', f: hyperEx(h), part: 0 },
        { kind: 'limit', f: hyperEx(h), at: 'inf', part: 1 },
      ] as unknown as Oracle,
      seconds: 100,
      hints: [
        r`El dominio excluye el valor de $x$ donde está la asíntota vertical punteada.`,
        r`Mira hacia dónde van las ramas en los extremos izquierdo y derecho de la figura: ahí se ve la asíntota horizontal. Para el comportamiento, recorre cada rama de izquierda a derecha.`,
      ],
      solution: [
        step(r`La asíntota vertical punteada está en $x = ${h.c}$: la función no está definida ahí. El dominio es todo $\mathbb{R}$ menos ese valor.`, r`\text{Dominio: } ${unionTex([R('-inf', h.c), R(h.c, 'inf')])}`, {
          prompt: r`¿Cuál es el dominio?`,
          answer: ans.interval(unionEx([R('-inf', h.c), R(h.c, 'inf')])),
        }),
        step(r`En los extremos de la figura las dos ramas se pegan a la recta horizontal punteada: $y = ${h.a}$.`, r`\lim_{x \to \pm\infty} ${name}(x) = ${h.a}`),
        step(r`Recorre cada rama de izquierda a derecha: ${h.k > 0 ? 'en las dos baja' : 'en las dos sube'}, así que ${name} es ${h.k > 0 ? 'decreciente' : 'creciente'} en cada rama.`, r`${name}' ${h.k > 0 ? '<' : '>'} 0`),
      ],
    };
  }
  const e = pickEven(rng, 3);
  const maxPoint = e.a > 0;
  const domain = unionEx([R('-inf', -e.p), R(-e.p, e.p), R(e.p, 'inf')]);
  return {
    variant: 'leer-grafica',
    statement: r`La figura muestra la gráfica de $${name}$ (las rectas punteadas son asíntotas). Da el dominio, la asíntota horizontal y clasifica el punto $(0, 0)$.`,
    figure: evenFigure(e),
    answer: ans.multi([
      [r`Dominio`, ans.interval(domain)],
      [r`Asíntota horizontal ($y =$)`, ans.num(e.a)],
      [r`El punto $(0, 0)$ es`, ans.choice(['un máximo relativo', 'un mínimo relativo', 'ni máximo ni mínimo'], maxPoint ? 0 : 1, { fixedOrder: true })],
    ]),
    oracle: [
      { kind: 'domain', f: evenEx(e), part: 0 },
      { kind: 'limit', f: evenEx(e), at: 'inf', part: 1 },
    ] as unknown as Oracle,
    seconds: 130,
    hints: [
      r`Hay dos asíntotas verticales punteadas: el dominio las excluye a ambas.`,
      r`Cerca del origen, ¿la curva queda por debajo o por encima del punto $(0, 0)$ a ambos lados?`,
    ],
    solution: [
      step(r`Las asíntotas verticales están en $x = ${-e.p}$ y $x = ${e.p}$: se excluyen del dominio, que queda en tres intervalos.`, r`\text{Dominio: } ${unionTex([R('-inf', -e.p), R(-e.p, e.p), R(e.p, 'inf')])}`, {
        prompt: r`¿Cuál es el dominio?`,
        answer: ans.interval(domain),
      }),
      step(r`Las ramas exteriores se pegan a la recta horizontal punteada $y = ${e.a}$.`, r`\lim_{x \to \pm\infty} ${name}(x) = ${e.a}`),
      step(r`En $(0, 0)$ la curva ${maxPoint ? 'queda por debajo' : 'queda por encima'} del punto a ambos lados (la rama central ${maxPoint ? 'forma una colina' : 'forma un valle'}): es ${maxPoint ? 'un máximo relativo' : 'un mínimo relativo'}.`, r`(0,\, 0) \text{ es ${maxPoint ? 'máximo' : 'mínimo'} relativo}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/trazado-curvas',

  lesson: {
    intro: r`Para trazar una curva reúnes toda la información que ya sabes sacar: el **dominio**, las **asíntotas** (verticales y horizontales), el **crecimiento** con $f'$ y la **concavidad** con $f''$. Con eso puedes reconocer la gráfica de una función sin evaluar decenas de puntos.`,

    visual: {
      text: r`Tomemos $f(x) = \dfrac{2x+1}{x-1} = 2 + \dfrac{3}{x-1}$. Las dos asíntotas, en \rojo{rojo}, son el esqueleto de la gráfica: la vertical \rojo{$x = 1$} (donde el denominador se anula) y la horizontal \rojo{$y = 2$} (el límite en el infinito). La curva \azul{$f$} se pega a ellas.

La derivada \verde{$f'(x) = \dfrac{-3}{(x-1)^{2}}$} es siempre negativa: cada rama \azul{baja}. La segunda derivada \naranja{$f''(x) = \dfrac{6}{(x-1)^{3}}$} es negativa a la izquierda de $1$ (cóncava hacia abajo) y positiva a la derecha (cóncava hacia arriba). La segunda figura muestra \verde{$f'$} y \naranja{$f''$}.`,
      figures: [
        {
          figure: graph({
            x: [-6, 8],
            y: [-4, 8],
            fns: [
              { expr: '2 + 3/(x-1)', color: 'azul', domain: [-6, 0.95], label: 'f' },
              { expr: '2 + 3/(x-1)', color: 'azul', domain: [1.05, 8] },
            ],
            vlines: [{ at: 1, color: 'rojo', dashed: true }],
            hlines: [{ at: 2, color: 'rojo', dashed: true }],
            alt: 'Hipérbola azul con asíntota vertical punteada en x igual a uno y asíntota horizontal punteada en y igual a dos. La rama izquierda queda debajo de la asíntota horizontal y baja hacia menos infinito cerca de la vertical; la rama derecha queda arriba y baja desde infinito hacia la asíntota horizontal.',
          }),
          caption: r`\azul{$f$} y sus asíntotas \rojo{$x=1$} y \rojo{$y=2$}.`,
        },
        {
          figure: graph({
            x: [-3, 5],
            y: [-8, 8],
            fns: [
              { expr: '-3/(x-1)^2', color: 'verde', domain: [-3, 0.7], label: "f'" },
              { expr: '-3/(x-1)^2', color: 'verde', domain: [1.3, 5] },
              { expr: '6/(x-1)^3', color: 'naranja', domain: [-3, 0.8], label: "f''" },
              { expr: '6/(x-1)^3', color: 'naranja', domain: [1.2, 5] },
            ],
            vlines: [{ at: 1, color: 'rojo', dashed: true }],
            alt: 'Dos curvas con asíntota vertical punteada en x igual a uno. La verde, la derivada, queda siempre por debajo del eje horizontal. La naranja, la segunda derivada, es negativa a la izquierda de uno y positiva a la derecha.',
          }),
          caption: r`\verde{$f'<0$} siempre; \naranja{$f''$} cambia de signo en la asíntota.`,
        },
      ],
    },

    auditory: {
      script:
        'Para reconocer la gráfica de una función, conviene ir armando un esqueleto. Primero el dominio: ¿qué valores de equis no se pueden usar? Ahí, normalmente, hay una asíntota vertical, siempre que el numerador no se anule también. Si el factor que anula el denominador se cancela con el numerador, no hay asíntota, sino un agujero. ' +
        'Segundo, las asíntotas horizontales: mira qué pasa cuando equis se va muy lejos, hacia la derecha y hacia la izquierda. ' +
        'Tercero, la primera derivada. Donde es positiva, la función sube; donde es negativa, baja; y un extremo aparece cuando cambia de signo. ' +
        'Cuarto, la segunda derivada. Donde es positiva, la curva se abre como una copa; donde es negativa, como una colina. ' +
        'Con estas cuatro piezas, normalmente sólo una de las gráficas posibles encaja. Una pista práctica: cuando te dan varias gráficas, descarta primero las que no tengan las asíntotas correctas, y después las que suban cuando deberían bajar.',
      mnemonic: 'Dominio, asíntotas, sube o baja, copa o colina: cuatro preguntas y la curva queda trazada.',
      selfTalk: 'Describe con tus palabras cómo usarías la primera y la segunda derivada para decidir entre dos gráficas con las mismas asíntotas.',
    },

    reading: {
      text: r`**Lista de revisión para trazar o identificar una curva.**

1. **Dominio.** Excluye los valores donde el denominador es $0$, o la raíz o el logaritmo no están definidos.
2. **Asíntotas verticales.** En $x = a$, si el denominador se anula y el numerador no; el límite lateral es $\pm\infty$. Si el factor se cancela, hay un **agujero**.
3. **Asíntotas horizontales.** $\lim_{x \to \pm\infty} f(x) = L$ da $y = L$. En un cociente de polinomios del mismo grado, $L$ es el cociente de los coeficientes principales; si el grado de arriba es menor, $L = 0$.
4. **Crecimiento.** $f' > 0$: $f$ crece; $f' < 0$: decrece. Un máximo o mínimo relativo ocurre donde $f'$ cambia de signo.
5. **Concavidad.** $f'' > 0$: cóncava hacia arriba; $f'' < 0$: cóncava hacia abajo. Un punto de inflexión ocurre donde $f''$ cambia de signo.
6. **Verificación.** La gráfica debe respetar todo lo anterior a la vez.

**Ejemplo.** Para $f(x) = 2 + \frac{3}{x-1}$: dominio $x \neq 1$; vertical $x = 1$; horizontal $y = 2$; $f' = \frac{-3}{(x-1)^{2}} < 0$ (decrece en cada rama); $f'' = \frac{6}{(x-1)^{3}}$ (negativa si $x<1$, positiva si $x>1$).

Los intervalos de crecimiento y concavidad se escriben **sin** los puntos donde $f$ no existe.`,
      terms: [
        { term: 'Asíntota vertical', def: r`Recta $x = a$ a la que la gráfica se acerca sin límite cuando $x \to a$ (con $f \to \pm\infty$).` },
        { term: 'Asíntota horizontal', def: r`Recta $y = L$ a la que se acerca la gráfica cuando $x \to \infty$ o $x \to -\infty$.` },
        { term: 'Agujero', def: r`Punto donde un factor se cancela: la función no está definida ahí, pero tiene límite finito.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$, $c$ y $k$ y observa $f(x) = a + \frac{k}{x-c}$. Antes de cada cambio, **predice** dónde quedarán las asíntotas y si las ramas suben o bajan; comprueba con las rectas \rojo{punteadas}. Prueba $k = 2$ y luego $k = -2$: ¿qué cambia en la forma de la curva? ¿Y si cambias el signo de $c$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 },
          { name: 'c', label: 'c', min: -3, max: 3, step: 1, value: 1 },
          { name: 'k', label: 'k', min: -4, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: 'a + k/(x-c)', color: 'azul', label: 'f' }],
          vlines: [{ at: 'c', color: 'rojo', dashed: true }],
          hlines: [{ at: 'a', color: 'rojo', dashed: true }],
          alt: 'Hipérbola azul con asíntota vertical punteada en x igual a c y asíntota horizontal punteada en y igual a a; cada rama sube o baja según el signo de k.',
        }),
        readouts: [
          { label: r`Asíntota vertical ($x = c$)`, expr: 'c', decimals: 0 },
          { label: r`Asíntota horizontal ($y = a$)`, expr: 'a', decimals: 0 },
          { label: r`Signo de $f'$ ($-k$)`, expr: '-k', decimals: 0 },
        ],
        prompt: r`Si $k > 0$, $f' < 0$ y cada rama baja; si $k < 0$, cada rama sube.`,
      },
    },

    formulas: [
      r`\text{vertical: } \lim_{x \to a^{\pm}} f(x) = \pm\infty \;\Rightarrow\; x = a`,
      r`\text{horizontal: } \lim_{x \to \pm\infty} f(x) = L \;\Rightarrow\; y = L`,
      r`f' > 0 \Rightarrow \text{crece}, \qquad f'' > 0 \Rightarrow \text{cóncava hacia arriba}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = \frac{(x-2)(x+1)}{(x-2)(x-3)}$ tiene asíntotas verticales en $x = 2$ y $x = 3$`,
        right: r`Hay asíntota vertical sólo en $x = 3$; en $x = 2$ hay un agujero`,
        why: r`El factor $(x-2)$ se cancela. Cerca de $x = 2$ la función se parece a $\frac{x+1}{x-3}$, que tiene un valor finito.`,
      },
      {
        wrong: r`«Como $f'' < 0$, la función decrece»`,
        right: r`$f'' < 0$ indica concavidad hacia abajo; el crecimiento lo da el signo de $f'$`,
        why: r`$f'$ habla de si sube o baja; $f''$ habla de cómo se curva. Una función puede crecer y ser cóncava hacia abajo a la vez.`,
      },
      {
        wrong: r`Escribir «crece en $(-\infty, \infty)$» para $f(x) = 2 - \frac{3}{x-1}$`,
        right: r`Crece en $(-\infty, 1)$ y en $(1, \infty)$, por separado`,
        why: r`Un intervalo no puede contener a $x = 1$, donde $f$ no existe. Cada rama es un intervalo distinto (se unen con $\cup$).`,
      },
    ],

    realWorld: r`Muchos modelos tienen asíntotas: la velocidad de un paracaidista se acerca a una velocidad límite (asíntota horizontal) y el costo promedio por pieza se acerca a un valor fijo cuando se producen muchas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'intervalos':
        return intervalos(rng, level);
      case 'identificar-grafica':
        return identificar(rng, level);
      case 'leer-grafica':
        return leer(rng, level);
      default:
        return asintotas(rng, level);
    }
  },
});
