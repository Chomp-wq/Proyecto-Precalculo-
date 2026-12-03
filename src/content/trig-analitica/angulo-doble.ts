/**
 * Fórmulas de ángulo doble: sen 2θ, cos 2θ y tan 2θ.
 */
import { defineTopic, r, ans, step, fmt, graph, table, evaluate, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { Alg, FN_TEX, QUAD_SIGNS, ROMAN, TRIPLES, cosDeg, radEx, sinDeg, tanDeg, type Quadrant } from './_trig-analitica-a';

const VARIANTS = ['desde-datos', 'reconocer-forma', 'simplificar-x', 'identificar'] as const;
type Variant = (typeof VARIANTS)[number];
type Basic = 'sin' | 'cos' | 'tan';

const parFrac = (v: Frac): string => (v.sign() < 0 ? `\\left(${v.toLatex()}\\right)` : v.toLatex());
const divTex = (n: Frac, d: Frac): string => (d.equals(Frac.of(1)) ? n.toLatex() : `\\frac{${n.toLatex()}}{${d.toLatex()}}`);
const sq = (v: Frac): string => `\\left(${v.toLatex()}\\right)^{2}`;
const signWord = (v: number): string => (v > 0 ? 'positivo' : 'negativo');

/* -------------------------------------------------------------------------- */
/*  Variante 1: desde un dato y el cuadrante                                   */
/* -------------------------------------------------------------------------- */

function desdeDatos(rng: Rng, level: Level): Problem {
  const given: Basic = level === 1 ? rng.pick(['sin', 'cos'] as const) : level === 2 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan'] as const);
  const target: Basic =
    level === 1 ? rng.pick(['sin', 'cos'] as const) : level === 2 ? rng.pick(['sin', 'cos', 'tan'] as const) : rng.pick(['sin', 'cos', 'tan', 'tan'] as const);
  const quads: Quadrant[] = level === 1 ? [1] : [1, 2, 3, 4];

  const q = rng.pick(quads);
  const tr = rng.pick(TRIPLES);
  const s = Frac.of(QUAD_SIGNS[q].sin * tr[0], tr[2]);
  const c = Frac.of(QUAD_SIGNS[q].cos * tr[1], tr[2]);
  const t = s.div(c);
  const s2 = Frac.of(2).mul(s).mul(c);
  const c2 = c.mul(c).sub(s.mul(s));
  const t2 = Frac.of(2).mul(t).div(Frac.of(1).sub(t.mul(t)));
  const value = target === 'sin' ? s2 : target === 'cos' ? c2 : t2;

  const givenTex = given === 'sin' ? s : given === 'cos' ? c : t;
  const fG = FN_TEX[given];
  const fT = FN_TEX[target];
  const statement = r`Sea $\theta$ un ángulo del cuadrante ${ROMAN[q]} con $${fG}\theta = ${givenTex.toLatex()}$. Halla $${fT}\,2\theta$ como fracción reducida.`;

  const solution = [];
  // Paso 1: lo que falta.
  if (target === 'cos') {
    // cos 2θ no necesita el cuadrante: se usa la forma con la función dada (o la mixta con tan).
    if (given === 'sin') {
      solution.push(
        step(
          r`Como conoces $\sen\theta$, usa la forma de $\cos 2\theta$ que solo lleva seno: no hace falta el cuadrante.`,
          `\\cos 2\\theta = 1 - 2\\sen^{2}\\theta = 1 - 2\\left(${s.toLatex()}\\right)^{2}`,
          { prompt: r`¿Cuánto vale $\sen^{2}\theta$?`, answer: ans.frac(s.mul(s)) },
        ),
        step(r`Calcula.`, `= 1 - ${Frac.of(2).mul(s).mul(s).toLatex()} = ${c2.toLatex()}`),
      );
    } else if (given === 'cos') {
      solution.push(
        step(
          r`Como conoces $\cos\theta$, usa la forma de $\cos 2\theta$ que solo lleva coseno: no hace falta el cuadrante.`,
          `\\cos 2\\theta = 2\\cos^{2}\\theta - 1 = 2\\left(${c.toLatex()}\\right)^{2} - 1`,
          { prompt: r`¿Cuánto vale $\cos^{2}\theta$?`, answer: ans.frac(c.mul(c)) },
        ),
        step(r`Calcula.`, `= ${Frac.of(2).mul(c).mul(c).toLatex()} - 1 = ${c2.toLatex()}`),
      );
    } else {
      // dada la tangente: se hallan seno y coseno
      solution.push(
        step(
          r`Con $\tan\theta = ${t.toLatex()}$ y el cuadrante ${ROMAN[q]}, forma el triángulo de referencia: catetos ${Math.min(tr[0], tr[1])} y ${Math.max(tr[0], tr[1])} e hipotenusa ${tr[2]}. El seno es ${signWord(QUAD_SIGNS[q].sin)} y el coseno ${signWord(QUAD_SIGNS[q].cos)}.`,
          `\\sen\\theta = ${s.toLatex()}, \\quad \\cos\\theta = ${c.toLatex()}`,
          { prompt: r`¿Cuánto vale $\cos\theta$?`, answer: ans.frac(c) },
        ),
        step(
          r`Usa $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$.`,
          `\\cos 2\\theta = ${sq(c)} - ${sq(s)} = ${c.mul(c).toLatex()} - ${s.mul(s).toLatex()} = ${c2.toLatex()}`,
        ),
      );
    }
  } else {
    // Hallar lo que falta (seno, coseno o ambos)
    if (given === 'sin') {
      solution.push(
        step(
          r`Halla $\cos\theta$ con $\sen^{2}\theta + \cos^{2}\theta = 1$: $\cos^{2}\theta = 1 - \left(${s.toLatex()}\right)^{2} = ${c.mul(c).toLatex()}$, así que $\cos\theta = \pm ${c.abs().toLatex()}$. En el cuadrante ${ROMAN[q]} el coseno es ${signWord(QUAD_SIGNS[q].cos)}.`,
          `\\cos\\theta = ${c.toLatex()}`,
          { prompt: r`¿Cuánto vale $\cos\theta$?`, answer: ans.frac(c) },
        ),
      );
    } else if (given === 'cos') {
      solution.push(
        step(
          r`Halla $\sen\theta$ con $\sen^{2}\theta + \cos^{2}\theta = 1$: $\sen^{2}\theta = 1 - \left(${c.toLatex()}\right)^{2} = ${s.mul(s).toLatex()}$, así que $\sen\theta = \pm ${s.abs().toLatex()}$. En el cuadrante ${ROMAN[q]} el seno es ${signWord(QUAD_SIGNS[q].sin)}.`,
          `\\sen\\theta = ${s.toLatex()}`,
          { prompt: r`¿Cuánto vale $\sen\theta$?`, answer: ans.frac(s) },
        ),
      );
    } else {
      solution.push(
        step(
          r`Con $\tan\theta = ${t.toLatex()}$ y el cuadrante ${ROMAN[q]}, forma el triángulo de referencia: catetos ${Math.min(tr[0], tr[1])} y ${Math.max(tr[0], tr[1])} e hipotenusa ${tr[2]}. El seno es ${signWord(QUAD_SIGNS[q].sin)} y el coseno ${signWord(QUAD_SIGNS[q].cos)}.`,
          `\\sen\\theta = ${s.toLatex()}, \\quad \\cos\\theta = ${c.toLatex()}`,
          { prompt: r`¿Cuánto vale $\cos\theta$?`, answer: ans.frac(c) },
        ),
      );
    }
    if (target === 'sin') {
      solution.push(
        step(
          r`Aplica $\sen 2\theta = 2\sen\theta\cos\theta$ y sustituye.`,
          `\\sen 2\\theta = 2 \\cdot ${parFrac(s)} \\cdot ${parFrac(c)}`,
        ),
        step(r`Multiplica.`, `= ${s2.toLatex()}`),
      );
    } else {
      solution.push(
        step(
          r`Calcula la tangente con $\tan\theta = \frac{\sen\theta}{\cos\theta}$.`,
          `\\tan\\theta = ${t.toLatex()}`,
          { prompt: r`¿Cuánto vale $\tan\theta$?`, answer: ans.frac(t) },
        ),
        step(
          r`Aplica $\tan 2\theta = \frac{2\tan\theta}{1 - \tan^{2}\theta}$ y sustituye.`,
          `\\tan 2\\theta = \\frac{2\\cdot ${parFrac(t)}}{1 - ${sq(t)}}`,
        ),
        step(
          r`Opera numerador y denominador, y divide.`,
          `= ${divTex(Frac.of(2).mul(t), Frac.of(1).sub(t.mul(t)))} = ${t2.toLatex()}`,
        ),
      );
    }
  }

  // Oráculo independiente: reconstruye el ángulo con funciones inversas.
  let theta: string;
  if (given === 'sin') theta = QUAD_SIGNS[q].cos > 0 ? `asin((${s.toExpr()}))` : `(pi - asin((${s.toExpr()})))`;
  else if (given === 'cos') theta = QUAD_SIGNS[q].sin > 0 ? `acos((${c.toExpr()}))` : `(2pi - acos((${c.toExpr()})))`;
  else theta = QUAD_SIGNS[q].cos > 0 ? `atan((${t.toExpr()}))` : `(pi + atan((${t.toExpr()})))`;

  const forms: Record<Basic, string> = {
    sin: r`\sen 2\theta = 2\sen\theta\cos\theta`,
    cos: r`\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta`,
    tan: r`\tan 2\theta = \frac{2\tan\theta}{1 - \tan^{2}\theta}`,
  };

  return {
    statement,
    answer: ans.frac(value),
    solution,
    hints: [
      target === 'cos' && given !== 'tan'
        ? r`$\cos 2\theta$ tiene tres formas; una de ellas usa solo ${given === 'sin' ? 'el seno' : 'el coseno'}.`
        : r`Necesitas ${given === 'sin' ? r`$\cos\theta$` : given === 'cos' ? r`$\sen\theta$` : r`$\sen\theta$ y $\cos\theta$`}: obtenlo con la identidad pitagórica y el signo del cuadrante.`,
      r`Fórmula: $${forms[target]}$.`,
    ],
    variant: 'desde-datos',
    seconds: target === 'tan' ? 200 : 120,
    oracle: { kind: 'value', expr: `${target}(2*${theta})` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reconocer la forma y evaluar                                   */
/* -------------------------------------------------------------------------- */

type Form = 'A' | 'B' | 'C' | 'D' | 'E';

function reconocer(rng: Rng, level: Level): Problem {
  const form: Form = rng.pick(level === 1 ? (['A', 'B', 'C', 'D'] as const) : (['A', 'B', 'C', 'D', 'E'] as const));
  const m = level === 1 ? 1 : level === 2 ? rng.pick([1, 1, 2]) : rng.pick([2, 3, 4]);
  const D2s =
    form === 'E'
      ? level === 3
        ? [30, 60, 120, 150, 210, 240, 300, 330]
        : [30, 60, 120, 150]
      : level === 3
        ? [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330]
        : [30, 45, 60, 120, 135, 150];
  const D2 = rng.pick(D2s);
  const rad = level > 1 && rng.bool(level === 2 ? 0.4 : 0.6);
  const thetaPi = Frac.of(D2, 360); // θ / π
  const thTex = rad ? fmt.pi(thetaPi.n, thetaPi.d) : `${D2 / 2}^\\circ`;
  const twoTex = rad ? fmt.pi(Frac.of(D2, 180).n, Frac.of(D2, 180).d) : `${D2}^\\circ`;
  const twoEx = radEx(D2);
  const arg = (f: string, p = 1): string => {
    const head = p === 1 ? f : `${f}^{${p}}`;
    return rad ? `${head}\\left(${thTex}\\right)` : `${head} ${thTex}`;
  };
  const S = FN_TEX.sin;
  const C = FN_TEX.cos;
  const T = FN_TEX.tan;
  const k2 = 2 * m === 1 ? '' : String(2 * m);
  const kM = m === 1 ? '' : String(m);

  let expr: string;
  let fn: Basic;
  let identity: string;
  let nameStep: string;
  switch (form) {
    case 'A':
      expr = `${k2}${arg(S)}${arg(C)}`;
      fn = 'sin';
      identity = r`2\sen\theta\cos\theta = \sen 2\theta`;
      nameStep = r`Reconoce $2\sen\theta\cos\theta = \sen 2\theta$${m === 1 ? '' : r`; el factor ${k2} es $${m}\cdot 2$`}.`;
      break;
    case 'B':
      expr = m === 1 ? `${arg(C, 2)} - ${arg(S, 2)}` : `${kM}\\left(${arg(C, 2)} - ${arg(S, 2)}\\right)`;
      fn = 'cos';
      identity = r`\cos^{2}\theta - \sen^{2}\theta = \cos 2\theta`;
      nameStep = r`Reconoce $\cos^{2}\theta - \sen^{2}\theta = \cos 2\theta$.`;
      break;
    case 'C':
      expr = `${m} - ${k2}${arg(S, 2)}`;
      fn = 'cos';
      identity = r`1 - 2\sen^{2}\theta = \cos 2\theta`;
      nameStep = r`${m === 1 ? 'Reconoce' : `Saca factor común ${m} y reconoce`} $1 - 2\sen^{2}\theta = \cos 2\theta$.`;
      break;
    case 'D':
      expr = `${k2}${arg(C, 2)} - ${m}`;
      fn = 'cos';
      identity = r`2\cos^{2}\theta - 1 = \cos 2\theta`;
      nameStep = r`${m === 1 ? 'Reconoce' : `Saca factor común ${m} y reconoce`} $2\cos^{2}\theta - 1 = \cos 2\theta$.`;
      break;
    default:
      expr = `\\frac{${k2}${arg(T)}}{1 - ${arg(T, 2)}}`;
      fn = 'tan';
      identity = r`\frac{2\tan\theta}{1 - \tan^{2}\theta} = \tan 2\theta`;
      nameStep = r`Reconoce $\frac{2\tan\theta}{1 - \tan^{2}\theta} = \tan 2\theta$${m === 1 ? '' : r`; el factor ${k2} es $${m}\cdot 2$`}.`;
  }
  // Para m > 1 en la forma E se multiplica el numerador: m·tan 2θ.
  const base: Alg = fn === 'sin' ? sinDeg(D2) : fn === 'cos' ? cosDeg(D2) : (tanDeg(D2) as Alg);
  const res = base.scale(m);
  const F = FN_TEX[fn];
  const lhsTwo = rad ? `${F}\\left(${twoTex}\\right)` : `${F} ${twoTex}`;
  const angleAsk = rad
    ? { prompt: r`¿Cuánto vale $2\theta$? Escríbelo en radianes (por ejemplo, 5pi/12).`, answer: ans.exact(twoEx) }
    : { prompt: r`¿Cuánto vale $2\theta$, en grados?`, answer: ans.num(D2) };
  const mTxt = m === 1 ? '' : `${m}\\,`;

  return {
    statement: r`Usa una fórmula de ángulo doble para hallar el valor exacto de

$$${expr}$$`,
    answer: ans.exact(res.toExpr()),
    solution: [
      step(nameStep, `${expr} = ${mTxt}${F} 2\\theta`),
      step(r`Con $\theta = ${thTex}$ el ángulo doble es $2\theta = ${twoTex}$.`, `${mTxt}${lhsTwo}`, angleAsk),
      step(r`Evalúa con el valor exacto del ángulo notable.`, m === 1 ? `= ${res.toLatex()}` : `= ${m}\\cdot ${parAlg(base)} = ${res.toLatex()}`),
    ],
    hints: [
      r`Compara con las fórmulas de ángulo doble: $${identity}$.`,
      m === 1 ? r`Una vez condensada la expresión, evalúa en un ángulo notable.` : r`Primero saca el factor común para dejar exactamente la forma de la fórmula; luego evalúa.`,
    ],
    answerLatex: res.toLatex(),
    variant: 'reconocer-forma',
    seconds: 100,
    oracle: { kind: 'value', expr: `${m}*${fn}(${twoEx})` },
  };
}

const parAlg = (v: Alg): string => {
  const l = v.toLatex();
  return l.startsWith('-') ? `\\left(${l}\\right)` : l;
};

/* -------------------------------------------------------------------------- */
/*  Variante 3: simplificar expresiones en x                                   */
/* -------------------------------------------------------------------------- */

interface Tpl {
  /** LaTeX del enunciado (sin coeficiente). */
  tex: string;
  /** Sintaxis del motor del enunciado. */
  e: string;
  /** Resultado (LaTeX, motor, ¿necesita paréntesis con coeficiente?). */
  resTex: string;
  resEx: string;
  compound: boolean;
  /** Cómo se reescribe con ángulo doble (paso 1). */
  step1: string;
  step1Math: string;
  /** Paso final. */
  step2: string;
  step2Math: string;
  /** Pregunta intermedia opcional. */
  ask?: { prompt: string; answer: ReturnType<typeof ans.num> };
  hints: [string, string];
  lvl: Level[];
}

const S = FN_TEX.sin;
const C = FN_TEX.cos;
const TN = FN_TEX.tan;

function templates(a: number): Tpl[] {
  // a = multiplicador del argumento: se usa x, 2x, … para la repetición; 1 por omisión.
  const x = a === 1 ? 'x' : `${a}x`;
  const x2 = `${2 * a}x`;
  const sin = (arg: string): string => `sin(${arg})`;
  const cos = (arg: string): string => `cos(${arg})`;
  const tn = (arg: string): string => `tan(${arg})`;
  const t = (f: string, arg: string, p = 1): string => {
    const simple = /^[a-z]$/.test(arg);
    const head = p === 1 ? f : `${f}^{${p}}`;
    return simple ? `${head} ${arg}` : `${head}(${arg})`;
  };
  return [
    {
      tex: `\\frac{${t(S, x2)}}{2${t(S, x)}}`,
      e: `${sin(x2)}/(2${sin(x)})`,
      resTex: t(C, x),
      resEx: cos(x),
      compound: false,
      step1: r`Escribe el numerador con $\sen 2\theta = 2\sen\theta\cos\theta$ (aquí $\theta = ${x}$).`,
      step1Math: `\\frac{2${t(S, x)}${t(C, x)}}{2${t(S, x)}}`,
      step2: r`Cancela los factores comunes $2$ y $${t(S, x)}$ (donde $${t(S, x)} \neq 0$).`,
      step2Math: t(C, x),
      hints: [r`Reescribe el seno del ángulo doble del numerador.`, r`Después de reescribir, busca factores iguales arriba y abajo.`],
      lvl: [1, 2, 3],
    },
    {
      tex: `\\frac{${t(S, x2)}}{2${t(C, x)}}`,
      e: `${sin(x2)}/(2${cos(x)})`,
      resTex: t(S, x),
      resEx: sin(x),
      compound: false,
      step1: r`Escribe el numerador con $\sen 2\theta = 2\sen\theta\cos\theta$ (aquí $\theta = ${x}$).`,
      step1Math: `\\frac{2${t(S, x)}${t(C, x)}}{2${t(C, x)}}`,
      step2: r`Cancela los factores comunes $2$ y $${t(C, x)}$ (donde $${t(C, x)} \neq 0$).`,
      step2Math: t(S, x),
      hints: [r`Reescribe el seno del ángulo doble del numerador.`, r`Después de reescribir, busca factores iguales arriba y abajo.`],
      lvl: [1, 2, 3],
    },
    {
      tex: `\\frac{1 - ${t(C, x2)}}{2${t(S, x)}}`,
      e: `(1 - ${cos(x2)})/(2${sin(x)})`,
      resTex: t(S, x),
      resEx: sin(x),
      compound: false,
      step1: r`Usa la forma $\cos 2\theta = 1 - 2\sen^{2}\theta$ para el ángulo doble ($\theta = ${x}$): despeja $1 - \cos 2\theta = 2\sen^{2}\theta$.`,
      step1Math: `\\frac{2${t(S, x, 2)}}{2${t(S, x)}}`,
      step2: r`Cancela $2$ y un factor $${t(S, x)}$ (donde $${t(S, x)} \neq 0$).`,
      step2Math: t(S, x),
      ask: { prompt: r`¿Con qué coeficiente queda el numerador: $1 - \cos 2\theta = k\,\sen^{2}\theta$? Escribe $k$.`, answer: ans.num(2) },
      hints: [r`Despeja $1 - \cos 2\theta$ de $\cos 2\theta = 1 - 2\sen^{2}\theta$.`, r`Cancela los factores iguales.`],
      lvl: [2, 3],
    },
    {
      tex: `\\frac{1 + ${t(C, x2)}}{2${t(C, x)}}`,
      e: `(1 + ${cos(x2)})/(2${cos(x)})`,
      resTex: t(C, x),
      resEx: cos(x),
      compound: false,
      step1: r`Usa la forma $\cos 2\theta = 2\cos^{2}\theta - 1$ ($\theta = ${x}$): despeja $1 + \cos 2\theta = 2\cos^{2}\theta$.`,
      step1Math: `\\frac{2${t(C, x, 2)}}{2${t(C, x)}}`,
      step2: r`Cancela $2$ y un factor $${t(C, x)}$ (donde $${t(C, x)} \neq 0$).`,
      step2Math: t(C, x),
      hints: [r`Despeja $1 + \cos 2\theta$ de $\cos 2\theta = 2\cos^{2}\theta - 1$.`, r`Cancela los factores iguales.`],
      lvl: [2, 3],
    },
    {
      tex: `\\frac{${t(S, x2)}}{1 + ${t(C, x2)}}`,
      e: `${sin(x2)}/(1 + ${cos(x2)})`,
      resTex: t(TN, x),
      resEx: tn(x),
      compound: false,
      step1: r`Reescribe el numerador con $\sen 2\theta = 2\sen\theta\cos\theta$ y el denominador con $1 + \cos 2\theta = 2\cos^{2}\theta$ ($\theta = ${x}$).`,
      step1Math: `\\frac{2${t(S, x)}${t(C, x)}}{2${t(C, x, 2)}}`,
      step2: r`Cancela $2$ y un factor $${t(C, x)}$, y reconoce el cociente $\frac{\sen}{\cos}$.`,
      step2Math: `\\frac{${t(S, x)}}{${t(C, x)}} = ${t(TN, x)}`,
      hints: [r`Cada parte tiene una fórmula de ángulo doble distinta: seno arriba, coseno abajo.`, r`Al cancelar queda un cociente que tiene nombre.`],
      lvl: [2, 3],
    },
    {
      tex: `\\frac{1 - ${t(C, x2)}}{${t(S, x2)}}`,
      e: `(1 - ${cos(x2)})/${sin(x2)}`,
      resTex: t(TN, x),
      resEx: tn(x),
      compound: false,
      step1: r`Reescribe el numerador con $1 - \cos 2\theta = 2\sen^{2}\theta$ y el denominador con $\sen 2\theta = 2\sen\theta\cos\theta$ ($\theta = ${x}$).`,
      step1Math: `\\frac{2${t(S, x, 2)}}{2${t(S, x)}${t(C, x)}}`,
      step2: r`Cancela $2$ y un factor $${t(S, x)}$, y reconoce el cociente $\frac{\sen}{\cos}$.`,
      step2Math: `\\frac{${t(S, x)}}{${t(C, x)}} = ${t(TN, x)}`,
      hints: [r`Cada parte tiene una fórmula de ángulo doble distinta.`, r`Al cancelar queda un cociente que tiene nombre.`],
      lvl: [2, 3],
    },
    {
      tex: `\\frac{${t(C, x2)}}{${t(C, x)} + ${t(S, x)}}`,
      e: `${cos(x2)}/(${cos(x)} + ${sin(x)})`,
      resTex: `${t(C, x)} - ${t(S, x)}`,
      resEx: `${cos(x)} - ${sin(x)}`,
      compound: true,
      step1: r`Usa $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$ y factoriza como diferencia de cuadrados ($\theta = ${x}$).`,
      step1Math: `\\frac{(${t(C, x)} - ${t(S, x)})(${t(C, x)} + ${t(S, x)})}{${t(C, x)} + ${t(S, x)}}`,
      step2: r`Cancela el factor común (donde $${t(C, x)} + ${t(S, x)} \neq 0$).`,
      step2Math: `${t(C, x)} - ${t(S, x)}`,
      hints: [r`Elige la forma $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$ y factorízala.`, r`Busca un factor igual al denominador.`],
      lvl: [3],
    },
    {
      tex: `\\frac{${t(C, x2)}}{${t(C, x)} - ${t(S, x)}}`,
      e: `${cos(x2)}/(${cos(x)} - ${sin(x)})`,
      resTex: `${t(C, x)} + ${t(S, x)}`,
      resEx: `${cos(x)} + ${sin(x)}`,
      compound: true,
      step1: r`Usa $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$ y factoriza como diferencia de cuadrados ($\theta = ${x}$).`,
      step1Math: `\\frac{(${t(C, x)} - ${t(S, x)})(${t(C, x)} + ${t(S, x)})}{${t(C, x)} - ${t(S, x)}}`,
      step2: r`Cancela el factor común (donde $${t(C, x)} - ${t(S, x)} \neq 0$).`,
      step2Math: `${t(C, x)} + ${t(S, x)}`,
      hints: [r`Elige la forma $\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta$ y factorízala.`, r`Busca un factor igual al denominador.`],
      lvl: [3],
    },
    {
      tex: `\\frac{2${t(TN, x)}}{1 + ${t(TN, x, 2)}}`,
      e: `2${tn(x)}/(1 + ${tn(x)}^2)`,
      resTex: t(S, x2),
      resEx: sin(x2),
      compound: false,
      step1: r`Usa la identidad pitagórica $1 + \tan^{2}\theta = \sec^{2}\theta$ en el denominador ($\theta = ${x}$) y pasa todo a seno y coseno.`,
      step1Math: `\\frac{2\\,\\frac{${t(S, x)}}{${t(C, x)}}}{\\frac{1}{${t(C, x, 2)}}}`,
      step2: r`Dividir entre $\frac{1}{\cos^{2}}$ es multiplicar por $\cos^{2}$; cancela un $${t(C, x)}$ y reconoce $2\sen\theta\cos\theta = \sen 2\theta$.`,
      step2Math: `2${t(S, x)}${t(C, x)} = ${t(S, x2)}`,
      hints: [r`Recuerda que $1 + \tan^{2}\theta = \sec^{2}\theta$.`, r`Al final el numerador y el denominador dejan $2\sen\theta\cos\theta$.`],
      lvl: [3],
    },
    {
      tex: `\\frac{${t(S, `${4 * a}x`)}}{2${t(S, x2)}}`,
      e: `${sin(`${4 * a}x`)}/(2${sin(x2)})`,
      resTex: t(C, x2),
      resEx: cos(x2),
      compound: false,
      step1: r`Aplica $\sen 2\theta = 2\sen\theta\cos\theta$ con $\theta = ${x2}$ (el ángulo doble de $${x2}$ es $${4 * a}x$).`,
      step1Math: `\\frac{2${t(S, x2)}${t(C, x2)}}{2${t(S, x2)}}`,
      step2: r`Cancela $2$ y $${t(S, x2)}$ (donde $${t(S, x2)} \neq 0$).`,
      step2Math: t(C, x2),
      hints: [r`Fíjate: $${4 * a}x$ es el doble de $${x2}$.`, r`Aplica la fórmula con $\theta = ${x2}$.`],
      lvl: [2, 3],
    },
  ];
}

function simplificarX(rng: Rng, level: Level): Problem {
  const a = level === 3 ? rng.pick([1, 1, 3]) : 1;
  const k = level === 1 ? 1 : level === 2 ? rng.pick([1, 1, 3]) : rng.pick([2, 3, 5]);
  const list = templates(a).filter((tp) => tp.lvl.includes(level));
  const tp = rng.pick(list);
  const orig = k === 1 ? tp.e : `${k}*(${tp.e})`;
  const origTex = k === 1 ? tp.tex : `${k}\\cdot ${tp.tex}`;
  const resEx = k === 1 ? tp.resEx : `${k}*(${tp.resEx})`;
  const coef = (body: string, compound: boolean): string => (k === 1 ? body : compound ? `${k}\\left(${body}\\right)` : `${k}${body}`);
  const resTex = coef(tp.resTex, tp.compound);
  const eqAt = tp.step2Math.lastIndexOf(' = ');
  const step2Math =
    k === 1
      ? tp.step2Math
      : eqAt >= 0
        ? `${k}\\left(${tp.step2Math.slice(0, eqAt)}\\right) = ${coef(tp.step2Math.slice(eqAt + 3), tp.compound)}`
        : resTex;
  const solution = [
    step(tp.step1, k === 1 ? tp.step1Math : `${k}\\left(${tp.step1Math}\\right)`, tp.ask),
    step(tp.step2, step2Math),
  ];
  return {
    statement: r`Simplifica la expresión usando fórmulas de ángulo doble. Escribe el resultado en su forma más simple.

$$${origTex}$$`,
    answer: ans.expr(resEx, { form: 'simplified' }),
    solution,
    hints: tp.hints,
    answerLatex: resTex,
    variant: 'simplificar-x',
    seconds: 110,
    oracle: { kind: 'equiv', expr: orig },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: identificar la identidad verdadera                             */
/* -------------------------------------------------------------------------- */

interface Eq {
  l: string;
  rr: string;
  lt: string;
  rt: string;
}
const eq = (lt: string, rt: string, l: string, rr: string): Eq => ({ lt, rt, l, rr });

const TRUE_EQ: Record<Basic, Eq[]> = {
  sin: [eq(r`\sen(2x)`, r`2\sen(x)\cos(x)`, 'sin(2x)', '2*sin(x)*cos(x)')],
  cos: [
    eq(r`\cos(2x)`, r`\cos^{2}(x) - \sen^{2}(x)`, 'cos(2x)', 'cos(x)^2 - sin(x)^2'),
    eq(r`\cos(2x)`, r`2\cos^{2}(x) - 1`, 'cos(2x)', '2*cos(x)^2 - 1'),
    eq(r`\cos(2x)`, r`1 - 2\sen^{2}(x)`, 'cos(2x)', '1 - 2*sin(x)^2'),
  ],
  tan: [eq(r`\tan(2x)`, r`\frac{2\tan(x)}{1 - \tan^{2}(x)}`, 'tan(2x)', '2*tan(x)/(1 - tan(x)^2)')],
};
const FALSE_EQ: Record<Basic, Eq[]> = {
  sin: [
    eq(r`\sen(2x)`, r`2\sen(x)`, 'sin(2x)', '2*sin(x)'),
    eq(r`\sen(2x)`, r`\sen(x)\cos(x)`, 'sin(2x)', 'sin(x)*cos(x)'),
    eq(r`\sen(2x)`, r`2\sen(x) + 2\cos(x)`, 'sin(2x)', '2*sin(x) + 2*cos(x)'),
    eq(r`\sen(2x)`, r`\sen^{2}(x) + \cos^{2}(x)`, 'sin(2x)', 'sin(x)^2 + cos(x)^2'),
    eq(r`\sen(2x)`, r`2\sen^{2}(x)`, 'sin(2x)', '2*sin(x)^2'),
  ],
  cos: [
    eq(r`\cos(2x)`, r`2\cos(x)`, 'cos(2x)', '2*cos(x)'),
    eq(r`\cos(2x)`, r`2\cos^{2}(x) + 1`, 'cos(2x)', '2*cos(x)^2 + 1'),
    eq(r`\cos(2x)`, r`1 + 2\sen^{2}(x)`, 'cos(2x)', '1 + 2*sin(x)^2'),
    eq(r`\cos(2x)`, r`\cos^{2}(x) + \sen^{2}(x)`, 'cos(2x)', 'cos(x)^2 + sin(x)^2'),
    eq(r`\cos(2x)`, r`\sen^{2}(x) - \cos^{2}(x)`, 'cos(2x)', 'sin(x)^2 - cos(x)^2'),
    eq(r`\cos(2x)`, r`1 - 2\cos^{2}(x)`, 'cos(2x)', '1 - 2*cos(x)^2'),
  ],
  tan: [
    eq(r`\tan(2x)`, r`2\tan(x)`, 'tan(2x)', '2*tan(x)'),
    eq(r`\tan(2x)`, r`\frac{2\tan(x)}{1 + \tan^{2}(x)}`, 'tan(2x)', '2*tan(x)/(1 + tan(x)^2)'),
    eq(r`\tan(2x)`, r`\frac{\tan(x)}{1 - \tan^{2}(x)}`, 'tan(2x)', 'tan(x)/(1 - tan(x)^2)'),
    eq(r`\tan(2x)`, r`\frac{2\tan(x)}{1 - \tan(x)}`, 'tan(2x)', '2*tan(x)/(1 - tan(x))'),
  ],
};

const TEST_X = [0.37, 0.91, 1.3, 0.52];
const holds = (e: Eq): boolean => TEST_X.every((x) => Math.abs(evaluate(e.l, { x }) - evaluate(e.rr, { x })) < 1e-9);

function identificar(rng: Rng, level: Level): Problem {
  const fam = rng.pick(['sin', 'cos', 'tan'] as const);
  const good = rng.pick(TRUE_EQ[fam]);
  let bad: Eq[];
  if (level === 3) {
    const all = [...FALSE_EQ.sin, ...FALSE_EQ.cos, ...FALSE_EQ.tan];
    bad = rng.pickN(all, 3);
  } else {
    bad = rng.pickN(FALSE_EQ[fam], 3);
  }
  if (!holds(good) || bad.some(holds)) throw new Error('identificar: verificación numérica falló');
  const famTex = fam === 'sin' ? r`\sen 2x` : fam === 'cos' ? r`\cos 2x` : r`\tan 2x`;
  const all = [good, ...bad];
  const opts = all.map((e) => `$${e.lt} = ${e.rt}$`);
  // Contraejemplos.
  const bullets = bad.map((e) => {
    const x = [Math.PI / 6, Math.PI / 4, Math.PI / 3, 0.5].find((v) => {
      const a = evaluate(e.l, { x: v });
      const b = evaluate(e.rr, { x: v });
      return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) > 0.05;
    });
    const lab = x === undefined ? '' : x === Math.PI / 6 ? r`30^\circ` : x === Math.PI / 4 ? r`45^\circ` : x === Math.PI / 3 ? r`60^\circ` : r`0.5`;
    const f = (v: number): string => String(Math.round(v * 1000) / 1000);
    return r`- $${e.lt} = ${e.rt}$ falla con $x = ${lab}$: el lado izquierdo vale $${f(evaluate(e.l, { x: x ?? 0.5 }))}$ y el derecho $${f(evaluate(e.rr, { x: x ?? 0.5 }))}$.`;
  });
  return {
    statement:
      level === 3
        ? rng.pick([
            r`¿Cuál de estas igualdades es una identidad, es decir, se cumple para todos los valores de $x$ donde ambos lados están definidos?`,
            r`Solo una de estas igualdades se cumple para todo $x$ donde ambos lados existen. ¿Cuál es?`,
            r`Una de las siguientes fórmulas de ángulo doble es correcta. ¿Cuál?`,
            r`¿Cuál de estas igualdades es verdadera para todos los valores de $x$ en que está definida?`,
          ])
        : rng.pick([
            r`¿Cuál de estas igualdades sobre $${famTex}$ es una identidad, es decir, se cumple para todos los valores de $x$ donde ambos lados están definidos?`,
            r`Solo una de estas igualdades para $${famTex}$ se cumple para todo $x$ donde ambos lados existen. ¿Cuál es?`,
            r`Elige la fórmula de ángulo doble correcta para $${famTex}$.`,
          ]),
    answer: ans.choice(opts, 0),
    solution: [
      step(r`Recuerda las fórmulas de ángulo doble y compara cada opción con ellas.`, `${good.lt} = ${good.rt}`),
      step(r`Las demás se descartan con un contraejemplo (si falla con un solo valor de $x$, no es identidad):

${bullets.join('\n')}`),
    ],
    hints: [r`Prueba con un valor sencillo como $x = 30^\circ$: una identidad debe cumplirse siempre.`, r`Recuerda las tres formas de $\cos 2x$, la de $\sen 2x$ y la de $\tan 2x$.`],
    variant: 'identificar',
    seconds: 60,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/angulo-doble',

  lesson: {
    intro: r`Las fórmulas de ángulo doble expresan $\sen 2\theta$, $\cos 2\theta$ y $\tan 2\theta$ con las funciones de $\theta$. Salen de las fórmulas de suma tomando $A = B = \theta$. Sirven para calcular valores cuando solo conoces un dato del ángulo, para reconocer una expresión como una sola función de $2\theta$ y para simplificar. Cuidado: $\sen 2\theta$ **no** es $2\sen\theta$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sen 2x$: oscila el doble de rápido que $\sen x$. La curva \rojo{roja} punteada es $2\sen x\cos x$ y coincide con ella en todo punto; la curva gris, $2\sen x$, es el error clásico y se aparta. En la segunda figura, el rayo \azul{azul} forma el ángulo $\theta$ y el \verde{verde} forma $2\theta$: el ángulo doble apunta "el doble de lejos". La coordenada vertical del punto verde es $\sen 2\theta$ y la horizontal es $\cos 2\theta$, y las fórmulas las calculan a partir de $\sen\theta$ y $\cos\theta$ del rayo azul.`,
      figures: [
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-2.3, 2.3],
            piTicks: true,
            fns: [
              { expr: 'sin(2x)', color: 'azul' },
              { expr: '2*sin(x)*cos(x)', color: 'rojo', dashed: true },
              { expr: '2*sin(x)', color: 'gris' },
            ],
            alt: `Tres curvas: la gráfica de seno de dos x en azul y la de dos seno de x por coseno de x en rojo punteado, que coinciden, y la de dos seno de x en gris, que tiene el doble de altura y oscila más lento.`,
          }),
          caption: r`\azul{$\sen 2x$} y \rojo{$2\sen x\cos x$} coinciden; $2\sen x$ (gris) es otra curva.`,
        },
        {
          figure: graph({
            x: [-0.3, 1.3],
            y: [-0.2, 1.2],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 1.5708], color: 'gris' }],
            segments: [
              { from: [0, 0], to: ['cos(0.6)', 'sin(0.6)'], color: 'azul', label: r`\theta` },
              { from: [0, 0], to: ['cos(1.2)', 'sin(1.2)'], color: 'verde', label: r`2\theta` },
            ],
            points: [
              { x: 'cos(0.6)', y: 'sin(0.6)', color: 'azul' },
              { x: 'cos(1.2)', y: 'sin(1.2)', color: 'verde' },
            ],
            alt: `Cuarto de círculo unitario con dos rayos desde el origen: uno azul con el ángulo theta y uno verde con el doble de ese ángulo.`,
          }),
          caption: r`El rayo \verde{verde} forma $2\theta$ y el \azul{azul} forma $\theta$.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Ángulo doble`],
            rows: [
              [r`Seno`, r`$\sen 2\theta = 2\sen\theta\cos\theta$`],
              [r`Coseno`, r`$\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta = 2\cos^{2}\theta - 1 = 1 - 2\sen^{2}\theta$`],
              [r`Tangente`, r`$\tan 2\theta = \dfrac{2\tan\theta}{1 - \tan^{2}\theta}$`],
            ],
            alt: `Tabla con las fórmulas de ángulo doble para seno, coseno (tres formas) y tangente.`,
          }),
          caption: r`El coseno tiene tres formas: elige la que use el dato que conoces.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando duplicas un ángulo, las funciones no se duplican. El seno de dos theta no es dos veces el seno de theta. Prueba con treinta grados: el seno de sesenta es raíz de tres entre dos, pero dos veces el seno de treinta es uno. ' +
        'La fórmula correcta para el seno es: dos, por seno de theta, por coseno de theta. Se necesitan las dos funciones. ' +
        'El coseno de dos theta tiene tres formas, y todas valen lo mismo. Coseno cuadrado menos seno cuadrado. O dos veces coseno cuadrado, menos uno. O uno, menos dos veces seno cuadrado. Elige la que use lo que ya conoces. ' +
        'La tangente de dos theta es dos veces la tangente de theta, entre uno menos la tangente al cuadrado. ' +
        'Y si solo te dan el seno y el cuadrante, primero encuentra el coseno con la identidad pitagórica, y fíjate en su signo.',
      mnemonic: 'Doble de seno: dos por seno por coseno. Doble de coseno: tres caras, una sola verdad.',
      selfTalk: 'Explica en voz alta por qué el seno del doble de un ángulo no es el doble del seno, y da un ejemplo con números.',
    },

    reading: {
      text: r`**Definición.** Para todo ángulo $\theta$ (con las funciones definidas):

$$\sen 2\theta = 2\sen\theta\cos\theta$$
$$\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta = 2\cos^{2}\theta - 1 = 1 - 2\sen^{2}\theta$$
$$\tan 2\theta = \frac{2\tan\theta}{1 - \tan^{2}\theta}$$

Se obtienen de las fórmulas de suma con $A = B = \theta$; las dos últimas formas del coseno salen de $\sen^{2}\theta + \cos^{2}\theta = 1$.

**Procedimiento (valor a partir de un dato).**

1. Si conoces una sola función, halla las demás con $\sen^{2}\theta + \cos^{2}\theta = 1$, tomando el signo que corresponde al cuadrante.
2. Elige la fórmula de la función de $2\theta$ que te piden (en $\cos 2\theta$, la que use solo lo que ya tienes).
3. Sustituye y calcula.

**Procedimiento (reconocer o simplificar).** Busca los patrones $2\sen\theta\cos\theta$, $\cos^{2}\theta - \sen^{2}\theta$, $1 - 2\sen^{2}\theta$, $2\cos^{2}\theta - 1$ o $\frac{2\tan\theta}{1 - \tan^{2}\theta}$ y reemplázalos por la función del ángulo doble; también al revés, $1 - \cos 2\theta = 2\sen^{2}\theta$ y $1 + \cos 2\theta = 2\cos^{2}\theta$.

**Notas.**

- El ángulo doble puede ser cualquier múltiplo: $\sen 4x = 2\sen 2x\cos 2x$ (aquí $\theta = 2x$).
- $\tan 2\theta$ requiere $\tan\theta$ definida y $\tan^{2}\theta \neq 1$.`,
      terms: [
        { term: 'Ángulo doble', def: r`El ángulo $2\theta$, el doble de $\theta$.` },
        { term: 'Identidad de ángulo doble', def: r`Igualdad que expresa una función de $2\theta$ con funciones de $\theta$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ y mira cómo se desplazan los puntos \azul{azul} y \rojo{rojo} sobre las curvas $\sen 2x$ y $2\sen x\cos x$. **Predice**: ¿qué pasará con el punto rojo cuando el azul llegue a su máximo? Recorre el deslizador y comprueba. Luego compara las lecturas de abajo: ¿cuáles dos siempre valen lo mismo y cuál no? Elige $a = 0.5$ y verifica a mano con una calculadora que $\cos 2a$ vale lo mismo con las tres formas de la fórmula. Por último, intenta inventar un valor de $a$ donde $2\sen a$ sí coincida con $\sen 2a$ (pista: prueba $a = 0$).`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 0.25, value: 0.5 }],
        graph: graph({
          x: [-6.6, 6.6],
          y: [-2.3, 2.3],
          piTicks: true,
          fns: [
            { expr: 'sin(2x)', color: 'azul' },
            { expr: '2*sin(x)*cos(x)', color: 'rojo', dashed: true },
            { expr: '2*sin(x)', color: 'gris' },
          ],
          points: [
            { x: 'a', y: 'sin(2*a)', color: 'azul' },
            { x: 'a', y: '2*sin(a)*cos(a)', color: 'rojo' },
          ],
          alt: `Las curvas seno de dos x y dos seno de x por coseno de x coinciden; un punto azul y uno rojo, en la misma posición, se mueven sobre ellas al cambiar a. La curva gris dos seno de x es distinta.`,
        }),
        readouts: [
          { label: r`$\sen 2a$`, expr: 'sin(2*a)', decimals: 3 },
          { label: r`$2\sen a\cos a$`, expr: '2*sin(a)*cos(a)', decimals: 3 },
          { label: r`$2\sen a$`, expr: '2*sin(a)', decimals: 3 },
          { label: r`$\cos 2a$`, expr: 'cos(2*a)', decimals: 3 },
          { label: r`$1 - 2\sen^{2}a$`, expr: '1 - 2*sin(a)^2', decimals: 3 },
        ],
        prompt: r`Los dos puntos siempre van juntos; la curva gris se separa de ellos.`,
      },
    },

    formulas: [
      r`\sen 2\theta = 2\sen\theta\cos\theta`,
      r`\cos 2\theta = \cos^{2}\theta - \sen^{2}\theta`,
      r`\cos 2\theta = 2\cos^{2}\theta - 1 = 1 - 2\sen^{2}\theta`,
      r`\tan 2\theta = \frac{2\tan\theta}{1 - \tan^{2}\theta}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen 2\theta = 2\sen\theta$`,
        right: r`$\sen 2\theta = 2\sen\theta\cos\theta$`,
        why: r`Duplicar el ángulo no duplica el seno. Con $\theta = 30^\circ$: $\sen 60^\circ = \frac{\sqrt{3}}{2}$, pero $2\sen 30^\circ = 1$.`,
      },
      {
        wrong: r`$\cos 2\theta = 2\cos^{2}\theta + 1$`,
        right: r`$\cos 2\theta = 2\cos^{2}\theta - 1$`,
        why: r`Con $\theta = 0$ se ve: $\cos 0 = 1$ y $2\cdot 1 - 1 = 1$, mientras que $2\cdot 1 + 1 = 3$. El valor de $\cos 2\theta$ nunca supera $1$.`,
      },
      {
        wrong: r`$\tan 2\theta = \frac{2\tan\theta}{1 + \tan^{2}\theta}$`,
        right: r`$\tan 2\theta = \frac{2\tan\theta}{1 - \tan^{2}\theta}$`,
        why: r`Con el signo $+$ la expresión es, en realidad, $\sen 2\theta$. Para la tangente, el denominador lleva menos.`,
      },
    ],

    realWorld: r`Las fórmulas de ángulo doble aparecen al estudiar el alcance de un proyectil (que depende de $\sen 2\theta$) y en cálculo, al integrar $\sen^{2}x$ y $\cos^{2}x$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'reconocer-forma':
        return reconocer(rng, level);
      case 'simplificar-x':
        return simplificarX(rng, level);
      case 'identificar':
        return identificar(rng, level);
      default:
        return desdeDatos(rng, level);
    }
  },
});

