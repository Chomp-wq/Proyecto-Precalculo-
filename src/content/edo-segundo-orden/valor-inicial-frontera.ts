/**
 * Problemas de valor inicial y de frontera para a·y'' + b·y' + c·y = 0:
 * hallar las constantes C₁ y C₂ de la solución general a partir de condiciones.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Homog, type Kind, charLhs, charSteps, eTex, exSum, f, generalForm, initialValues, mkComplejas, mkReales, odeEq,
  particularForm, pickHomog, rateOf, rates, residual, trigArg, rootsTex, cplxTex,
} from './_edo-segundo-orden';

const VARIANTS = ['constantes', 'valor-inicial', 'frontera', 'cuantas-soluciones'] as const;
type Variant = (typeof VARIANTS)[number];

const KINDS: Kind[] = ['reales', 'repetida', 'complejas'];
const num = (x: Frac): string => fmt.num(x);
const fracAns = (x: Frac) => ans.frac(x.n, x.d);

/* -------------------------------------------------------------------------- */
/*  Piezas comunes del valor inicial                                           */
/* -------------------------------------------------------------------------- */

/** Derivada de la solución general, en LaTeX, con C₁ y C₂ como símbolos. */
function derivTex(h: Homog): string {
  if (h.kind === 'reales') {
    const [k1, k2] = rates(h);
    return fmt.terms([[h.r1, `C_{1}${eTex(k1)}`], [h.r2, `C_{2}${eTex(k2)}`]]);
  }
  if (h.kind === 'repetida') {
    const [k] = rates(h);
    return r`\left(${fmt.terms([[h.r1, 'C_{1}'], [1, 'C_{2}'], [h.r1, 'C_{2}x']])}\right)${eTex(k)}`;
  }
  const arg = trigArg(h.beta);
  if (h.alpha.isZero()) {
    return fmt.terms([[h.beta, r`C_{2}\cos ${arg}`], [h.beta.neg(), r`C_{1}\sen ${arg}`]]);
  }
  const k = rateOf(h.alpha);
  const cosCoef = fmt.terms([[h.alpha, 'C_{1}'], [h.beta, 'C_{2}']]);
  const senCoef = fmt.terms([[h.alpha, 'C_{2}'], [h.beta.neg(), 'C_{1}']]);
  return r`${eTex(k)}\left[\left(${cosCoef}\right)\cos ${arg} + \left(${senCoef}\right)\sen ${arg}\right]`;
}

/** Coeficientes de C₁ y C₂ en y(0) y en y'(0). */
function condCoefs(h: Homog): { y0: [Frac, Frac]; v0: [Frac, Frac] } {
  if (h.kind === 'reales') return { y0: [f(1), f(1)], v0: [h.r1, h.r2] };
  if (h.kind === 'repetida') return { y0: [f(1), f(0)], v0: [h.r1, f(1)] };
  return { y0: [f(1), f(0)], v0: [h.alpha, h.beta] };
}

const lin = (c: [Frac, Frac]): string => fmt.terms([[c[0], 'C_{1}'], [c[1], 'C_{2}']]);

/** Pasos: derivar, imponer y(0), imponer y'(0) y resolver el sistema. */
function ivpSteps(h: Homog, C1: Frac, C2: Frac, y0: Frac, v0: Frac): SolutionStep[] {
  const cc = condCoefs(h);
  const evalNote =
    h.kind === 'reales'
      ? r`Al evaluar en $x = 0$ las exponenciales valen $e^{0} = 1$.`
      : h.kind === 'repetida'
        ? r`Al evaluar en $x = 0$, $e^{0} = 1$ y el término con $x$ se anula.`
        : r`Al evaluar en $x = 0$: $e^{0} = 1$, $\cos 0 = 1$ y $\sen 0 = 0$.`;
  let solve: SolutionStep;
  if (h.kind === 'reales') {
    const lhs = fmt.coef(h.r2.sub(h.r1), 'C_{2}');
    solve = step(
      r`Despeja $C_{1} = ${num(y0)} - C_{2}$ de la primera ecuación y sustitúyelo en la segunda; queda una ecuación solo con $C_{2}$.`,
      r`${lhs} = ${num(v0.sub(h.r1.mul(y0)))} \;\Rightarrow\; C_{2} = ${num(C2)}, \quad C_{1} = ${num(C1)}`,
      { prompt: r`¿Cuánto vale $C_{2}$?`, answer: fracAns(C2) },
    );
  } else if (h.kind === 'repetida') {
    solve = step(
      r`La primera ecuación da $C_{1}$ directamente; sustitúyelo en la segunda para despejar $C_{2}$.`,
      r`C_{1} = ${num(C1)}, \qquad C_{2} = ${num(v0)} - ${fmt.paren(h.r1)}\cdot ${fmt.paren(C1)} = ${num(C2)}`,
      { prompt: r`¿Cuánto vale $C_{2}$?`, answer: fracAns(C2) },
    );
  } else {
    solve = step(
      r`La primera ecuación da $C_{1}$ directamente; sustitúyelo en la segunda para despejar $C_{2}$.`,
      r`C_{1} = ${num(C1)}, \qquad ${fmt.coef(h.beta, 'C_{2}')} = ${num(v0)}${h.alpha.isZero() ? '' : r` - ${fmt.paren(h.alpha)}\cdot ${fmt.paren(C1)} = ${num(v0.sub(h.alpha.mul(y0)))}`}${h.beta.equals(1) ? '' : r` \;\Rightarrow\; C_{2} = ${num(C2)}`}`,
      { prompt: r`¿Cuánto vale $C_{2}$?`, answer: fracAns(C2) },
    );
  }
  return [
    step(
      r`Como hay dos constantes necesitas dos ecuaciones. Una condición es sobre $y'$, así que primero deriva la solución general.`,
      r`y' = ${derivTex(h)}`,
    ),
    step(r`Impón $y(0) = ${num(y0)}$. ${evalNote}`, r`y(0) = ${lin(cc.y0)} = ${num(y0)}`),
    step(r`Impón $y'(0) = ${num(v0)}$ en la derivada.`, r`y'(0) = ${lin(cc.v0)} = ${num(v0)}`),
    solve,
  ];
}

/** Constantes enteras no nulas para construir el ejercicio «de atrás hacia adelante». */
function pickConstants(rng: Rng, level: Level): [Frac, Frac] {
  const m = level === 1 ? 4 : 5;
  for (let i = 0; i < 50; i++) {
    const a = rng.intNZ(-m, m);
    const b = rng.intNZ(-m, m);
    if (level === 1 && a === b) continue;
    return [f(a), f(b)];
  }
  return [f(2), f(-1)];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar C₁ y C₂ en una solución general dada                    */
/* -------------------------------------------------------------------------- */

function constantes(rng: Rng, level: Level): Problem {
  const h = pickHomog(rng, level, rng.pick(KINDS));
  const [C1, C2] = pickConstants(rng, level);
  const { y0, v0 } = initialValues(h, C1, C2);
  const gen = generalForm(h);
  return {
    variant: 'constantes',
    statement: r`La solución general de una ecuación diferencial es $y = ${gen.ltx}$. Halla los valores de $C_{1}$ y $C_{2}$ que cumplen $y(0) = ${num(y0)}$ y $y'(0) = ${num(v0)}$. Escribe tu respuesta como el par $(C_{1}, C_{2})$.`,
    answer: ans.tuple([C1, C2]),
    seconds: level === 1 ? 90 : level === 2 ? 120 : 150,
    hints: [
      r`Evalúa $y$ en $x = 0$ para la primera ecuación. Para la segunda, deriva $y$ y evalúa $y'$ en $x = 0$.`,
      r`Con las dos ecuaciones tienes un sistema de $2 \times 2$ en $C_{1}$ y $C_{2}$: resuélvelo por sustitución.`,
    ],
    solution: [
      ...ivpSteps(h, C1, C2, y0, v0),
      step(r`Las constantes son $C_{1} = ${num(C1)}$ y $C_{2} = ${num(C2)}$. Comprueba: con ellas, $y(0)$ y $y'(0)$ dan los valores del enunciado.`, r`(C_{1}, C_{2}) = ${fmt.point(num(C1), num(C2))}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: problema de valor inicial completo                             */
/* -------------------------------------------------------------------------- */

function valorInicial(rng: Rng, level: Level): Problem {
  const h = pickHomog(rng, level, rng.pick(KINDS));
  const [C1, C2] = pickConstants(rng, level);
  const { y0, v0 } = initialValues(h, C1, C2);
  const sol = particularForm(h, C1, C2);
  const gen = generalForm(h);
  return {
    variant: 'valor-inicial',
    statement: r`Resuelve el problema de valor inicial $${odeEq(h)}$, con $y(0) = ${num(y0)}$ y $y'(0) = ${num(v0)}$.`,
    answer: ans.expr(sol.ex),
    oracle: {
      kind: 'ode',
      residual: residual(h.a, h.b, h.c),
      order: 2,
      initial: [{ x: 0, order: 0, value: y0.toNumber() }, { x: 0, order: 1, value: v0.toNumber() }],
    },
    seconds: level === 1 ? 150 : level === 2 ? 190 : 240,
    hints: [
      r`Primero halla la solución general con la ecuación característica; después usa las dos condiciones para encontrar $C_{1}$ y $C_{2}$.`,
      r`Para usar $y'(0)$ necesitas derivar la solución general.`,
    ],
    solution: [
      ...charSteps(h).slice(0, 1),
      step(
        h.kind === 'reales'
          ? r`Resuelve la ecuación característica: tiene dos raíces reales distintas, $r_{1} = ${rootsTex(h)[0]}$ y $r_{2} = ${rootsTex(h)[1]}$. La solución general es:`
          : h.kind === 'repetida'
            ? r`Resuelve la ecuación característica: tiene la raíz repetida $r = ${num(h.r1)}$. La solución general es:`
            : r`Resuelve la ecuación característica: las raíces son complejas, $r = ${cplxTex(h.alpha, h.beta, '\\pm')}$. La solución general es:`,
        r`y = ${gen.ltx}`,
        { prompt: r`¿Cuál es el discriminante $b^{2} - 4ac$ de la ecuación característica?`, answer: ans.num(h.b * h.b - 4 * h.a * h.c) },
      ),
      ...ivpSteps(h, C1, C2, y0, v0),
      step(r`Sustituye $C_{1} = ${num(C1)}$ y $C_{2} = ${num(C2)}$ en la solución general. Esa es la única solución del problema.`, r`y = ${sol.ltx}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: problema de frontera                                           */
/* -------------------------------------------------------------------------- */

/** y'' + ω²y = 0, y(0) = A, y(π/(2ω)) = B  (nivel 3: y(π/(6ω)) = B, con raíces en la respuesta). */
function fronteraOscilatoria(rng: Rng, level: Level): Problem {
  const w = rng.int(1, level === 1 ? 3 : 4);
  const h = mkComplejas(f(0), f(w));
  const arg = trigArg(f(w));
  const A = rng.intNZ(-4, 4);
  const B = rng.intNZ(-4, 4);
  const six = level === 3;
  const L = six ? fmt.pi(1, 6 * w) : fmt.pi(1, 2 * w);
  const Lex = six ? `pi/${6 * w}` : `pi/${2 * w}`;
  const gen = generalForm(h);
  const cosAt = six ? r`\frac{\sqrt{3}}{2}` : '0';
  const senAt = six ? r`\frac{1}{2}` : '1';
  const waveArg = six ? fmt.pi(1, 6) : fmt.pi(1, 2);

  // Solución: C₁ = A; C₂ = B (L = π/2ω) o C₂ = 2B − √3·A (L = π/6ω).
  const C2tex = six ? fmt.terms([[2 * B, ''], [-A, r`\sqrt{3}`]]) : String(B);
  const C2ex = six ? ex.terms([[2 * B, ''], [-A, 'sqrt(3)']]) : String(B);
  const wx = w === 1 ? 'x' : `${w}x`;
  const answerEx = six ? `${exSum([[A, `cos(${wx})`]])} + (${C2ex})*sin(${wx})` : exSum([[A, `cos(${wx})`], [B, `sin(${wx})`]]);

  const solution: SolutionStep[] = [
    step(
      r`La ecuación característica $${charLhs(1, 0, w * w)} = 0$ tiene raíces $r = \pm ${fmt.coef(w, 'i')}$ (complejas con $\alpha = 0$), así que la solución general es:`,
      r`y = ${gen.ltx}`,
    ),
    step(r`Impón la condición en $x = 0$: como $\cos 0 = 1$ y $\sen 0 = 0$, queda $C_{1}$.`, r`y(0) = C_{1} = ${A}`, {
      prompt: r`¿Cuánto vale $C_{1}$?`,
      answer: ans.num(A),
    }),
    step(
      r`Impón la condición en $x = ${L}$: el ángulo $${w === 1 ? '' : w}x$ vale $${waveArg}$, donde $\cos ${waveArg} = ${cosAt}$ y $\sen ${waveArg} = ${senAt}$.`,
      six
        ? r`y\left(${L}\right) = ${fmt.paren(A)}\cdot \frac{\sqrt{3}}{2} + \frac{1}{2}C_{2} = ${B}`
        : r`y\left(${L}\right) = ${fmt.paren(A)}\cdot 0 + C_{2}\cdot 1 = ${B}`,
    ),
    step(
      six ? r`Despeja $C_{2}$ multiplicando por $2$.` : r`Por tanto $C_{2}$ es el valor dado en la segunda condición.`,
      r`C_{2} = ${C2tex}`,
      six
        ? { prompt: r`Escribe $C_{2}$ en forma exacta (con $\sqrt{3}$).`, answer: ans.exact(C2ex) }
        : { prompt: r`¿Cuánto vale $C_{2}$?`, answer: ans.num(B) },
    ),
    step(
      r`Sustituye las dos constantes en la solución general.`,
      six
        ? r`y = ${fmt.coef(A, r`\cos ${arg}`)} + \left(${C2tex}\right)\sen ${arg}`
        : r`y = ${fmt.terms([[A, r`\cos ${arg}`], [B, r`\sen ${arg}`]])}`,
    ),
  ];

  return {
    variant: 'frontera',
    statement: r`Resuelve el problema de frontera $${odeEq(h)}$, con $y(0) = ${A}$ y $y\left(${L}\right) = ${B}$.`,
    answer: ans.expr(answerEx),
    oracle: {
      kind: 'ode',
      residual: residual(1, 0, w * w),
      order: 2,
      initial: [{ x: 0, order: 0, value: A }, { x: Lex, order: 0, value: B }],
    },
    seconds: six ? 200 : 140,
    hints: [
      r`La solución general es $C_{1}\cos ${arg} + C_{2}\sen ${arg}$. Impón cada condición por separado: cada una da una ecuación.`,
      r`Calcula el seno y el coseno del ángulo que aparece al evaluar en $x = ${L}$.`,
    ],
    solution,
  };
}

/** y'' − k²y = 0, y(0) = A, y(ln 2 / k) = B. */
function fronteraExponencial(rng: Rng, level: Level): Problem {
  const k = rng.int(1, level === 3 ? 4 : 3);
  const h = mkReales(f(-k), f(k));
  const gen = generalForm(h);
  let P = 1, m = 1;
  for (let i = 0; i < 50; i++) {
    P = rng.intNZ(-4, 4);
    m = rng.intNZ(-3, 3);
    if (P + 2 * m !== 0 && 2 * P + m !== 0) break;
  }
  const Q = 2 * m; // coeficiente de e^{-kx}
  const A = P + Q;
  const B = 2 * P + m;
  const Ltex = k === 1 ? r`\ln 2` : r`\frac{\ln 2}{${k}}`;
  const sol = particularForm(h, f(Q), f(P));
  const kx = fmt.coef(k, 'x');
  return {
    variant: 'frontera',
    statement: r`Resuelve el problema de frontera $${odeEq(h)}$, con $y(0) = ${A}$ y $y\left(${Ltex}\right) = ${B}$.`,
    answer: ans.expr(sol.ex),
    oracle: {
      kind: 'ode',
      residual: residual(1, 0, -k * k),
      order: 2,
      initial: [{ x: 0, order: 0, value: A }, { x: `ln(2)/${k}`, order: 0, value: B }],
    },
    seconds: 200,
    hints: [
      r`Las raíces son $r = \pm ${k}$, así que la solución general es $C_{1}e^{-${kx}} + C_{2}e^{${kx}}$.`,
      r`Al evaluar en $x = ${Ltex}$ aparece $e^{${kx}} = e^{\ln 2} = 2$ y $e^{-${kx}} = \frac{1}{2}$.`,
    ],
    solution: [
      step(r`La ecuación característica $${charLhs(1, 0, -k * k)} = 0$ tiene raíces $r = \pm ${k}$. La solución general es:`, r`y = ${gen.ltx}`),
      step(r`Impón $y(0) = ${A}$. Como $e^{0} = 1$, las dos exponenciales valen $1$.`, r`C_{1} + C_{2} = ${A}`),
      step(
        r`Impón $y\left(${Ltex}\right) = ${B}$. Al evaluar, $${kx} = \ln 2$, así que $e^{${kx}} = 2$ y $e^{-${kx}} = \frac{1}{2}$.`,
        r`\frac{1}{2}C_{1} + 2C_{2} = ${B}`,
      ),
      step(
        r`Despeja $C_{1} = ${A} - C_{2}$ de la primera ecuación y sustitúyelo en la segunda para hallar $C_{2}$.`,
        r`\frac{${A} - C_{2}}{2} + 2C_{2} = ${B} \;\Rightarrow\; \frac{3}{2}C_{2} = ${fmt.frac(2 * B - A, 2)} \;\Rightarrow\; C_{2} = ${P},\quad C_{1} = ${Q}`,
        { prompt: r`¿Cuánto vale $C_{2}$?`, answer: ans.num(P) },
      ),
      step(r`Sustituye las constantes en la solución general.`, r`y = ${sol.ltx}`),
    ],
  };
}

function frontera(rng: Rng, level: Level): Problem {
  const exponential = level === 1 ? false : rng.bool(level === 2 ? 0.5 : 0.4);
  return exponential ? fronteraExponencial(rng, level) : fronteraOscilatoria(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuántas soluciones tiene el problema de frontera?             */
/* -------------------------------------------------------------------------- */

function cuantasSoluciones(rng: Rng, level: Level): Problem {
  const w = rng.int(1, level === 3 ? 4 : 3);
  const type = rng.pick<'unica' | 'ninguna' | 'infinitas'>(['unica', 'ninguna', 'infinitas']);
  const h = mkComplejas(f(0), f(w));
  const arg = trigArg(f(w));
  const gen = generalForm(h);
  const A = level === 1 ? rng.pick([0, 0, 1, 2, -1]) : rng.int(-3, 3);
  let B = rng.int(-3, 3);
  let L: string;
  let wl: string; // ω·L en LaTeX
  let senWL: number;
  let cosWL: number;
  if (type === 'unica') {
    const j = rng.int(1, 2); // ωL = (2j − 1)π/2
    L = fmt.pi(2 * j - 1, 2 * w);
    wl = fmt.pi(2 * j - 1, 2);
    cosWL = 0;
    senWL = j === 1 ? 1 : -1;
    if (B === 0 && A === 0) B = 1;
  } else {
    const mm = rng.int(1, level === 1 ? 1 : 3); // ωL = mπ
    L = fmt.pi(mm, w);
    wl = fmt.pi(mm);
    cosWL = mm % 2 === 0 ? 1 : -1;
    senWL = 0;
    const target = cosWL * A;
    if (type === 'infinitas') B = target;
    else if (B === target) B = target + rng.pick([1, 2, -1]);
  }
  const idx = type === 'ninguna' ? 0 : type === 'unica' ? 1 : 2;
  const options = ['No tiene solución', 'Tiene exactamente una solución', 'Tiene infinitas soluciones', 'Tiene exactamente dos soluciones'];
  const last: SolutionStep =
    type === 'unica'
      ? step(
          r`Como $\sen ${wl} = ${senWL}$ no es cero, la segunda condición se puede despejar: $C_{2}$ queda determinada y el problema tiene **exactamente una** solución.`,
          r`C_{2} = ${B * senWL}`,
        )
      : type === 'infinitas'
        ? step(
            r`Queda $${B} = ${B}$, que siempre se cumple y no dice nada sobre $C_{2}$: $C_{2}$ es libre y el problema tiene **infinitas** soluciones, todas de la forma $y = ${fmt.terms([[A, r`\cos ${arg}`], [1, r`C_{2}\sen ${arg}`]])}$.`,
          )
        : step(
            r`Queda $${cosWL * A} = ${B}$, que es falso y no depende de $C_{2}$: ningún valor de las constantes cumple las dos condiciones, así que el problema **no tiene solución**.`,
          );
  const middle =
    type === 'unica'
      ? step(
          r`Impón $y\left(${L}\right) = ${B}$. El ángulo vale $${wl}$, donde $\cos ${wl} = 0$ y $\sen ${wl} = ${senWL}$.`,
          r`C_{1}\cdot 0 + C_{2}\cdot ${fmt.paren(senWL)} = ${B}`,
          { prompt: r`¿Cuánto vale $\sen ${wl}$?`, answer: ans.num(senWL) },
        )
      : step(
          r`Impón $y\left(${L}\right) = ${B}$. El ángulo vale $${wl}$, donde $\cos ${wl} = ${cosWL}$ y $\sen ${wl} = 0$, así que el término con $C_{2}$ desaparece.`,
          r`${fmt.paren(A)}\cdot ${fmt.paren(cosWL)} + C_{2}\cdot 0 = ${B}`,
          { prompt: r`¿Cuánto vale $\sen ${wl}$?`, answer: ans.num(0) },
        );
  return {
    variant: 'cuantas-soluciones',
    statement: r`Considera el problema de frontera $${odeEq(h)}$, con $y(0) = ${A}$ y $y\left(${L}\right) = ${B}$. ¿Cuántas soluciones tiene?`,
    answer: ans.choice(options, idx),
    seconds: 100,
    hints: [
      r`Escribe la solución general $C_{1}\cos ${arg} + C_{2}\sen ${arg}$ e impón cada condición. ¿Qué pasa con el término de $C_{2}$ en la segunda?`,
    ],
    solution: [
      step(r`La solución general de $${odeEq(h)}$ es:`, r`y = ${gen.ltx}`),
      step(r`Impón $y(0) = ${A}$: como $\cos 0 = 1$ y $\sen 0 = 0$, queda $C_{1}$.`, r`C_{1} = ${A}`),
      middle,
      last,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'edo-segundo-orden/valor-inicial-frontera',

  lesson: {
    intro: r`La solución general de una ecuación de segundo orden es una familia con dos constantes arbitrarias. Para quedarte con **una** solución necesitas dos condiciones. Si ambas se dan en el mismo punto (el valor de $y$ y el de $y'$) es un **problema de valor inicial**; si se dan en dos puntos distintos es un **problema de frontera**. El primero siempre tiene una única solución; el segundo puede tener una, ninguna o infinitas.`,

    visual: {
      text: r`En la primera figura, todas las curvas pasan por el mismo punto \rojo{(0, 1)}: con solo el valor de $y$ no basta. Lo que distingue a la curva \azul{azul} de las \gris{grises} es la **pendiente** en ese punto, la recta \naranja{naranja}. Por eso un problema de valor inicial fija $y(0)$ y $y'(0)$.

En la segunda figura la condición se reparte en dos puntos \rojo{rojos}: la curva \azul{azul} debe pasar por ambos. Aquí puede pasar algo curioso, que ves en la tercera figura: todas las curvas $C\sen x$ pasan por $(0, 0)$ y por $(\pi, 0)$, así que ese problema de frontera tiene **infinitas** soluciones; pero ninguna de ellas llega al punto \naranja{$(\pi, 1)$}, de modo que, si se pide ese punto, **no hay** solución.`,
      figures: [
        {
          figure: graph({
            x: [-1, 3.5],
            y: [-3, 3],
            fns: [
              { expr: 'cos(2x) + sin(2x)', color: 'azul', label: r`y'(0) = 2` },
              { expr: 'cos(2x)', color: 'gris' },
              { expr: 'cos(2x) - sin(2x)', color: 'gris' },
            ],
            segments: [{ from: [-0.5, 0], to: [0.5, 2], color: 'naranja' }],
            points: [{ x: 0, y: 1, color: 'rojo', label: r`(0, 1)` }],
            alt: `Tres curvas oscilantes que pasan por el punto cero coma uno con pendientes distintas; la azul tiene pendiente dos y su recta tangente naranja se muestra en ese punto.`,
          }),
          caption: r`Mismo punto \rojo{(0, 1)}, pendientes distintas: la condición $y'(0)$ elige la curva \azul{azul}.`,
        },
        {
          figure: graph({
            x: [-0.5, 3],
            y: [-4, 4],
            fns: [{ expr: 'cos(2x) + 3 sin(2x)', color: 'azul' }],
            points: [
              { x: 0, y: 1, color: 'rojo', label: r`(0, 1)` },
              { x: 'pi/4', y: 3, color: 'rojo', label: r`\left(\frac{\pi}{4}, 3\right)` },
            ],
            alt: `Una curva azul oscilante que pasa por dos puntos rojos: el punto cero coma uno y el punto pi cuartos coma tres.`,
          }),
          caption: r`Problema de frontera: la curva \azul{$y = \cos 2x + 3\sen 2x$} pasa por los dos puntos \rojo{rojos}.`,
        },
        {
          figure: graph({
            x: [-0.5, 3.8],
            y: [-2.5, 2.5],
            fns: [
              { expr: '0.5 sin(x)', color: 'azul' },
              { expr: 'sin(x)', color: 'verde' },
              { expr: '-1.5 sin(x)', color: 'morado' },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 'pi', y: 0, color: 'rojo', label: r`(\pi, 0)` },
              { x: 'pi', y: 1, color: 'naranja', open: true, label: r`(\pi, 1)` },
            ],
            alt: `Tres curvas seno con distintas amplitudes que pasan todas por el origen y por el punto pi coma cero, marcados en rojo; un punto naranja hueco en pi coma uno queda fuera de todas ellas.`,
          }),
          caption: r`Con $y(0) = 0$ y $y(\pi) = 0$ hay infinitas curvas; con $y(\pi) = 1$ (punto \naranja{naranja}) no hay ninguna.`,
        },
      ],
    },

    auditory: {
      script:
        'La solución general de una ecuación de segundo orden trae dos constantes sin determinar, como dos perillas sin ajustar. Para fijarlas necesitas dos datos. ' +
        'Si los dos datos son sobre un mismo punto, por ejemplo cuánto vale la función al principio y qué tan rápido cambia, tienes un problema de valor inicial. ' +
        'Eso significa que tienes que derivar la solución general, para poder usar la condición de la velocidad. Sustituyes ambos datos, te queda un sistema de dos ecuaciones con dos incógnitas, lo resuelves, y listo: solo hay una curva posible. ' +
        'Si los dos datos son de dos puntos distintos, por ejemplo cuánto vale la función en dos lugares, tienes un problema de frontera. ' +
        'El procedimiento es el mismo, pero ahora la garantía desaparece: puede haber una sola solución, puede no haber ninguna, o puede haber infinitas. ' +
        'Piensa en una cuerda de guitarra sujeta en dos extremos: solo vibra de ciertas maneras especiales.',
      mnemonic: 'Dos constantes, dos condiciones. Mismo punto: valor inicial y solución única. Dos puntos: frontera y sorpresas.',
      selfTalk: 'Explica en voz alta por qué para usar la condición sobre la velocidad tienes que derivar la solución general, y por qué un problema de frontera puede no tener solución.',
    },

    reading: {
      text: r`**Definición.** Un **problema de valor inicial** (PVI) para $ay'' + by' + cy = 0$ añade dos condiciones en el mismo punto:
$$y(x_{0}) = y_{0}, \qquad y'(x_{0}) = v_{0}.$$
Un **problema de frontera** (PF) añade condiciones en dos puntos distintos, como $y(x_{1}) = A$ y $y(x_{2}) = B$ (o con $y'$ en alguno de ellos).

**Teorema.** Si $a, b, c$ son constantes y $a \neq 0$, todo PVI tiene exactamente una solución, definida para todo $x$. Un PF puede tener una solución, ninguna o infinitas.

**Procedimiento.**

1. Halla la solución general $y = C_{1}y_{1} + C_{2}y_{2}$ con la ecuación característica.
2. Si alguna condición involucra a $y'$, deriva la solución general.
3. Sustituye cada condición en la expresión que le corresponde ($y$ o $y'$): obtienes un sistema lineal $2 \times 2$ en $C_{1}$ y $C_{2}$.
4. Resuelve el sistema y sustituye $C_{1}$ y $C_{2}$ en la solución general.

**Notas.**

- Es muy cómodo imponer las condiciones en $x_{0} = 0$, porque $e^{0} = 1$, $\cos 0 = 1$ y $\sen 0 = 0$.
- En un PF, el sistema puede ser incompatible (ninguna solución) o tener una variable libre (infinitas). Por ejemplo, $y'' + y = 0$ con $y(0) = 0$ y $y(\pi) = B$: da $C_{1} = 0$ y $C_{2}\sen \pi = B$, es decir $0 = B$; si $B \neq 0$ no hay solución y si $B = 0$, cualquier $C_{2}$ sirve.`,
      terms: [
        { term: 'Problema de valor inicial', def: r`Ecuación diferencial con condiciones sobre $y$ y $y'$ en un mismo punto; tiene solución única.` },
        { term: 'Problema de frontera', def: r`Ecuación diferencial con condiciones en dos puntos distintos; puede no tener solución o tener infinitas.` },
        { term: 'Solución particular', def: r`Solución sin constantes arbitrarias, que se obtiene al fijar $C_{1}$ y $C_{2}$ con las condiciones.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, la curva es la solución de $y'' + 4y = 0$ con $y(0) = a$ y $y'(0) = b$. Mueve $a$ y $b$ y **predice** antes de cada movimiento si cambiará el punto de partida, la inclinación de la tangente o ambos. Luego consigue: 1) una curva que empiece en $y = 2$ y vaya hacia arriba; 2) una que empiece en $y = 2$ y vaya hacia abajo; 3) una que empiece en el origen. Fíjate: ¿qué lectura te dice la altura máxima que alcanza la curva?`,
      explore: {
        params: [
          { name: 'a', label: r`y(0)`, min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: r`y'(0)`, min: -4, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-1, 4],
          y: [-6, 6],
          fns: [{ expr: 'a*cos(2x) + (b/2)*sin(2x)', color: 'azul' }],
          segments: [{ from: [-0.5, 'a - 0.5*b'], to: [0.5, 'a + 0.5*b'], color: 'naranja' }],
          points: [{ x: 0, y: 'a', color: 'rojo' }],
          alt: `Curva azul oscilante que parte del punto rojo de altura a sobre el eje vertical; la recta naranja es su tangente en ese punto, con pendiente b.`,
        }),
        readouts: [
          { label: r`Valor inicial $y(0)$`, expr: 'a', decimals: 1 },
          { label: r`Pendiente inicial $y'(0)$`, expr: 'b', decimals: 1 },
          { label: r`Altura máxima de la oscilación`, expr: 'sqrt(a^2 + (b/2)^2)', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es $y = a\cos 2x + \frac{b}{2}\sen 2x$. El punto \rojo{rojo} marca $y(0)$ y la recta \naranja{naranja} muestra $y'(0)$.`,
      },
    },

    formulas: [
      r`y(x_{0}) = y_{0}, \quad y'(x_{0}) = v_{0}`,
      r`y(x_{1}) = A, \quad y(x_{2}) = B`,
      r`e^{0} = 1, \quad \cos 0 = 1, \quad \sen 0 = 0`,
    ],

    mistakes: [
      {
        wrong: r`Con $y = C_{1}e^{2x} + C_{2}e^{-x}$ y $y'(0) = 4$: $C_{1} + C_{2} = 4$`,
        right: r`$y' = 2C_{1}e^{2x} - C_{2}e^{-x}$, así que $2C_{1} - C_{2} = 4$`,
        why: r`La condición $y'(0) = 4$ es sobre la derivada, no sobre $y$. Primero deriva la solución general y después evalúa en $x = 0$.`,
      },
      {
        wrong: r`«$C_{1} = 2$ y $C_{2} = -1$» y ahí termina`,
        right: r`$y = 2e^{x} - e^{-x}$`,
        why: r`Hallar las constantes no es la respuesta: se pide la solución. Sustituye $C_{1}$ y $C_{2}$ en la solución general.`,
      },
      {
        wrong: r`«Todo problema de frontera tiene una única solución, como los de valor inicial»`,
        right: r`$y'' + y = 0$, $y(0) = 0$, $y(\pi) = 1$ no tiene solución`,
        why: r`La unicidad se garantiza solo cuando las dos condiciones están en el mismo punto. En un problema de frontera el sistema para $C_{1}$ y $C_{2}$ puede ser incompatible o tener infinitas soluciones.`,
      },
    ],

    realWorld: r`Las condiciones iniciales (dónde empieza y con qué velocidad) determinan el movimiento de un resorte; las condiciones de frontera (extremos fijos) determinan cómo vibra una cuerda de guitarra o una viga apoyada en dos puntos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'valor-inicial':
        return valorInicial(rng, level);
      case 'frontera':
        return frontera(rng, level);
      case 'cuantas-soluciones':
        return cuantasSoluciones(rng, level);
      default:
        return constantes(rng, level);
    }
  },
});
