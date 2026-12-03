/**
 * Fórmulas de ángulo mitad y de reducción de potencias.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, evaluate, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { Alg, FN_TEX, ROMAN, TRIPLES, cosDeg, sinDeg, type Quadrant } from './_trig-analitica-a';

const VARIANTS = ['desde-datos', 'valor-exacto', 'evaluar-potencia', 'reducir-coeficientes'] as const;
type Variant = (typeof VARIANTS)[number];

const parAlg = (v: Alg): string => {
  const l = v.toLatex();
  return l.startsWith('-') ? `\\left(${l}\\right)` : l;
};
const parFrac = (v: Frac): string => (v.sign() < 0 ? `\\left(${v.toLatex()}\\right)` : v.toLatex());
/** Ángulo (en grados, quizá con .5) → LaTeX. */
const angTex = (deg: number, rad: boolean): string => {
  if (!rad) return `${deg}^\\circ`;
  const f = Frac.of(Math.round(deg * 2), 360);
  return fmt.pi(f.n, f.d);
};
const angEx = (deg: number): string => {
  const f = Frac.of(Math.round(deg * 2), 360);
  return ex.pi(f.n, f.d);
};
/** Función con argumento: `\sen 22.5^\circ` o `\sen\left(\frac{\pi}{8}\right)`. */
const fnA = (f: 'sin' | 'cos' | 'tan', arg: string, pow = 1): string => {
  const head = pow === 1 ? FN_TEX[f] : `${FN_TEX[f]}^{${pow}}`;
  return arg.includes('\\frac') ? `${head}\\left(${arg}\\right)` : `${head} ${arg}`;
};
const divTex = (n: Frac, d: Frac): string => (d.equals(Frac.of(1)) ? n.toLatex() : `\\frac{${n.toLatex()}}{${d.toLatex()}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: desde cos θ y el cuadrante de θ                                */
/* -------------------------------------------------------------------------- */

const OPEN_INT: Record<Quadrant, string> = {
  1: r`\left(0, \frac{\pi}{2}\right)`,
  2: r`\left(\frac{\pi}{2}, \pi\right)`,
  3: r`\left(\pi, \frac{3\pi}{2}\right)`,
  4: r`\left(\frac{3\pi}{2}, 2\pi\right)`,
};
const HALF_INT: Record<Quadrant, string> = {
  1: r`\left(0, \frac{\pi}{4}\right)`,
  2: r`\left(\frac{\pi}{4}, \frac{\pi}{2}\right)`,
  3: r`\left(\frac{\pi}{2}, \frac{3\pi}{4}\right)`,
  4: r`\left(\frac{3\pi}{4}, \pi\right)`,
};

function desdeDatos(rng: Rng, level: Level): Problem {
  const target = level === 1 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan'] as const);
  const qa = level === 1 ? 1 : rng.pick([1, 2] as const);
  const tr = rng.pick(TRIPLES);
  const sa = Frac.of(tr[0], tr[2]);
  const ca = Frac.of(qa === 1 ? tr[1] : -tr[1], tr[2]);
  const cT = ca.mul(ca).sub(sa.mul(sa)); // cos θ
  const sT = Frac.of(2).mul(sa).mul(ca); // sen θ
  const qT: Quadrant = (cT.sign() > 0 ? (sT.sign() > 0 ? 1 : 4) : sT.sign() > 0 ? 2 : 3) as Quadrant;
  const value = target === 'sin' ? sa : target === 'cos' ? ca : sa.div(ca);
  const aQuad: Quadrant = qa;

  const F = FN_TEX[target];
  const statement = r`Sea $\theta$ un ángulo del cuadrante ${ROMAN[qT]}, con $0 \le \theta < 2\pi$, tal que $\cos\theta = ${cT.toLatex()}$. Halla $${F}\frac{\theta}{2}$ como fracción reducida.`;

  const solution = [];
  const signSen = r`el seno es positivo en el cuadrante ${ROMAN[aQuad]}`;
  const signCos = ca.sign() > 0 ? r`el coseno es positivo en el cuadrante ${ROMAN[aQuad]}` : r`el coseno es negativo en el cuadrante ${ROMAN[aQuad]}`;
  const where = step(
    r`Como $\theta \in ${OPEN_INT[qT]}$, el ángulo mitad cumple $\frac{\theta}{2} \in ${HALF_INT[qT]}$: está en el cuadrante ${ROMAN[aQuad]}, donde ${target === 'sin' ? signSen : target === 'cos' ? signCos : ca.sign() > 0 ? r`la tangente es positiva` : r`la tangente es negativa`}.`,
  );
  if (target === 'tan') {
    solution.push(
      step(
        r`Para $\tan\frac{\theta}{2}$ conviene la forma $\frac{\sen\theta}{1 + \cos\theta}$, que no lleva $\pm$. Halla $\sen\theta$ con $\sen^{2}\theta = 1 - \cos^{2}\theta$ y el signo del cuadrante ${ROMAN[qT]}.`,
        `\\sen\\theta = ${sT.toLatex()}`,
        { prompt: r`¿Cuánto vale $\sen\theta$?`, answer: ans.frac(sT) },
      ),
      step(
        r`Sustituye en $\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}$.`,
        `\\tan\\frac{\\theta}{2} = \\frac{${sT.toLatex()}}{1 + ${parFrac(cT)}}`,
      ),
      step(r`Opera y divide.`, `= ${divTex(sT, Frac.of(1).add(cT))} = ${value.toLatex()}`),
    );
  } else {
    const rad = target === 'sin' ? Frac.of(1).sub(cT).div(2) : Frac.of(1).add(cT).div(2);
    const formula =
      target === 'sin'
        ? r`\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}`
        : r`\cos\frac{\theta}{2} = \pm\sqrt{\frac{1 + \cos\theta}{2}}`;
    solution.push(
      where,
      step(
        r`Sustituye $\cos\theta = ${cT.toLatex()}$ en la fórmula y calcula lo que hay dentro de la raíz.`,
        `${F}\\frac{\\theta}{2} = \\pm\\sqrt{\\frac{1 ${target === 'sin' ? '-' : '+'} ${parFrac(cT)}}{2}}`,
        { prompt: r`¿Cuánto vale la fracción dentro de la raíz?`, answer: ans.frac(rad) },
      ),
      step(
        r`Extrae la raíz y elige el signo según el cuadrante.`,
        `${F}\\frac{\\theta}{2} = ${value.sign() < 0 ? '-' : ''}\\sqrt{${rad.toLatex()}} = ${value.toLatex()}`,
      ),
    );
  }

  const theta = sT.sign() > 0 ? `acos((${cT.toExpr()}))` : `(2pi - acos((${cT.toExpr()})))`;
  return {
    statement,
    answer: ans.frac(value),
    solution,
    hints: [
      target === 'tan'
        ? r`Usa $\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}$; necesitas $\sen\theta$.`
        : r`La fórmula lleva $\pm$: el signo lo decide el cuadrante de $\frac{\theta}{2}$, no el de $\theta$.`,
      r`Si $\theta$ está entre dos ángulos, $\frac{\theta}{2}$ está entre las mitades de esos ángulos.`,
    ],
    variant: 'desde-datos',
    seconds: 150,
    oracle: { kind: 'value', expr: `${target}(${theta}/2)` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor exacto con la fórmula de ángulo mitad                     */
/* -------------------------------------------------------------------------- */

function valorExacto(rng: Rng, level: Level): Problem {
  const fn = level === 1 ? rng.pick(['sin', 'cos'] as const) : rng.pick(['sin', 'cos', 'tan'] as const);
  const thetas = level === 1 ? [30, 45] : level === 2 ? [30, 45, 135, 150] : [30, 45, 135, 150, 210, 225, 315, 330];
  const th = rng.pick(thetas);
  const al = th / 2;
  const rad = level > 1 && rng.bool(level === 2 ? 0.4 : 0.5);
  const A = angTex(al, rad);
  const Th = angTex(th, rad);
  const cT = cosDeg(th);
  const sT = sinDeg(th);
  const alRad = (al * Math.PI) / 180;

  const thetaAsk = rad
    ? { prompt: r`¿Cuánto vale $2\alpha$ si $\alpha = ${A}$? Escríbelo en radianes (por ejemplo, 5pi/12).`, answer: ans.exact(angEx(th)) }
    : { prompt: r`¿Cuánto vale $2\alpha$ si $\alpha = ${A}$, en grados?`, answer: ans.num(th) };
  const first = step(
    r`Escribe el ángulo como la mitad de uno cuyo seno y coseno conoces: $\alpha = \frac{\theta}{2}$ con $\theta = 2\alpha = ${Th}$.`,
    `${A} = \\frac{${Th}}{2}`,
    thetaAsk,
  );

  if (fn === 'tan') {
    const num = sT;
    const den = Alg.ONE.add(cT);
    const res = num.div(den);
    if (Math.abs(res.toNumber() - Math.tan(alRad)) > 1e-9) throw new Error('angulo-mitad: tan no coincide');
    return {
      statement: r`Usa la fórmula del ángulo mitad para hallar el valor exacto de $${fnA('tan', A)}$.`,
      answer: ans.exact(res.toExpr()),
      solution: [
        first,
        step(
          r`Para la tangente conviene la forma sin $\pm$: $\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}$.`,
          `${fnA('tan', A)} = \\frac{${fnA('sin', Th)}}{1 + ${fnA('cos', Th)}}`,
        ),
        step(
          r`Sustituye los valores exactos de $\sen ${Th}$ y $\cos ${Th}$.`,
          `= \\frac{${num.toLatex()}}{1 + ${parAlg(cT)}} = \\frac{${num.toLatex()}}{${den.toLatex()}}`,
          { prompt: r`¿Cuánto vale $\cos ${Th}$?`, answer: ans.exact(cT.toExpr()) },
        ),
        step(r`Divide y racionaliza el denominador.`, `= ${res.toLatex()}`),
      ],
      hints: [
        r`El ángulo $${A}$ es la mitad de $${Th}$, cuyo seno y coseno conoces.`,
        r`Fórmula: $\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}$.`,
      ],
      answerLatex: res.toLatex(),
      variant: 'valor-exacto',
      seconds: 150,
      oracle: { kind: 'value', expr: `tan(${angEx(al)})` },
    };
  }

  // sen y cos: radical anidado.  cos θ = s/2 con s = ±√2 o ±√3.
  const s = cT.scale(2);
  const radTex = !s.b.isZero() ? '\\sqrt{2}' : '\\sqrt{3}';
  const radEx = !s.b.isZero() ? 'sqrt(2)' : 'sqrt(3)';
  const k = (!s.b.isZero() ? s.b : s.c).toNumber(); // ±1
  const plus = fn === 'cos'; // cos: 2 + s ; sen: 2 − s
  const kk = plus ? k : -k;
  const innerTex = fmt.terms([[2, ''], [kk, radTex]]);
  const innerEx = ex.terms([[2, ''], [kk, radEx]]);
  const negative = fn === 'cos' && al > 90;
  const sign = negative ? '-' : '';
  const resTex = `${sign}\\frac{\\sqrt{${innerTex}}}{2}`;
  const resEx = `${sign}sqrt(${innerEx})/2`;
  const truth = fn === 'sin' ? Math.sin(alRad) : Math.cos(alRad);
  if (Math.abs(evaluate(resEx) - truth) > 1e-9) throw new Error(`angulo-mitad: ${fn} ${al}° no coincide`);

  const signText =
    fn === 'sin'
      ? r`$${A}$ está en el cuadrante ${al < 90 ? 'I' : 'II'}, donde el seno es positivo: se toma $+$.`
      : negative
        ? r`$${A}$ está en el cuadrante II, donde el coseno es negativo: se toma $-$.`
        : r`$${A}$ está en el cuadrante I, donde el coseno es positivo: se toma $+$.`;
  const formulaGen =
    fn === 'sin' ? r`\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}` : r`\cos\frac{\theta}{2} = \pm\sqrt{\frac{1 + \cos\theta}{2}}`;
  const sgnOp = fn === 'sin' ? '-' : '+';

  return {
    statement: r`Usa la fórmula del ángulo mitad para hallar el valor exacto de $${fnA(fn, A)}$. Puedes dejar un radical dentro de otro.`,
    answer: ans.exact(resEx),
    solution: [
      first,
      step(r`Escribe la fórmula del ángulo mitad. ${signText}`, formulaGen),
      step(
        r`Sustituye el valor exacto de $\cos ${Th}$.`,
        `${fnA(fn, A)} = ${sign}\\sqrt{\\frac{1 ${sgnOp} ${parAlg(cT)}}{2}}`,
        { prompt: r`¿Cuánto vale $\cos ${Th}$?`, answer: ans.exact(cT.toExpr()) },
      ),
      step(
        r`El numerador vale $1 ${sgnOp} ${parAlg(cT)} = \frac{${innerTex}}{2}$; al dividir entre $2$ queda $\frac{${innerTex}}{4}$, y $\sqrt{4} = 2$ sale de la raíz.`,
        `= ${sign}\\sqrt{\\frac{${innerTex}}{4}} = ${resTex}`,
      ),
    ],
    hints: [
      r`El ángulo $${A}$ es la mitad de $${Th}$, cuyo coseno conoces.`,
      r`Fórmula: $${formulaGen}$. Elige el signo con el cuadrante de $${A}$.`,
    ],
    answerLatex: resTex,
    variant: 'valor-exacto',
    seconds: 150,
    oracle: { kind: 'value', expr: `${fn}(${angEx(al)})` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: evaluar una potencia con reducción de potencias                 */
/* -------------------------------------------------------------------------- */

function evaluarPotencia(rng: Rng, level: Level): Problem {
  type P = 'sin2' | 'cos2' | 'tan2' | 'sin4' | 'cos4';
  const pool: P[] = level === 1 ? ['sin2', 'cos2'] : level === 2 ? ['sin2', 'cos2', 'tan2'] : ['sin2', 'cos2', 'tan2', 'sin4', 'cos4', 'sin4', 'cos4'];
  const p = rng.pick(pool);
  const alphas = p === 'sin4' || p === 'cos4' ? [15, 22.5, 67.5, 75] : level === 1 ? [15, 22.5] : [15, 22.5, 67.5, 75];
  const al = rng.pick(alphas);
  const rad = level > 1 && rng.bool(0.5);
  const A = angTex(al, rad);
  const D2 = 2 * al;
  const c2 = cosDeg(D2);
  const c4 = cosDeg(2 * D2);
  const one = Alg.ONE;
  const alRad = (al * Math.PI) / 180;
  let res: Alg;
  let truth: number;
  let name: 'sin' | 'cos' | 'tan';
  let pow: number;
  let formula: string;
  switch (p) {
    case 'sin2':
      res = one.sub(c2).scale(Frac.of(1, 2));
      truth = Math.sin(alRad) ** 2;
      name = 'sin';
      pow = 2;
      formula = r`\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}`;
      break;
    case 'cos2':
      res = one.add(c2).scale(Frac.of(1, 2));
      truth = Math.cos(alRad) ** 2;
      name = 'cos';
      pow = 2;
      formula = r`\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}`;
      break;
    case 'tan2':
      res = one.sub(c2).div(one.add(c2));
      truth = Math.tan(alRad) ** 2;
      name = 'tan';
      pow = 2;
      formula = r`\tan^{2}\theta = \frac{1 - \cos 2\theta}{1 + \cos 2\theta}`;
      break;
    case 'sin4':
      res = Alg.of(3).sub(c2.scale(4)).add(c4).scale(Frac.of(1, 8));
      truth = Math.sin(alRad) ** 4;
      name = 'sin';
      pow = 4;
      formula = r`\sen^{4}\theta = \frac{3 - 4\cos 2\theta + \cos 4\theta}{8}`;
      break;
    default:
      res = Alg.of(3).add(c2.scale(4)).add(c4).scale(Frac.of(1, 8));
      truth = Math.cos(alRad) ** 4;
      name = 'cos';
      pow = 4;
      formula = r`\cos^{4}\theta = \frac{3 + 4\cos 2\theta + \cos 4\theta}{8}`;
  }
  if (Math.abs(res.toNumber() - truth) > 1e-9) throw new Error(`angulo-mitad: ${p} ${al}° no coincide`);

  const D2Tex = angTex(D2, rad);
  const D4Tex = angTex(2 * D2, rad);
  const lhs = fnA(name, A, pow);
  let sub: string;
  switch (p) {
    case 'sin2':
      sub = `\\frac{1 - ${parAlg(c2)}}{2}`;
      break;
    case 'cos2':
      sub = `\\frac{1 + ${parAlg(c2)}}{2}`;
      break;
    case 'tan2':
      sub = `\\frac{1 - ${parAlg(c2)}}{1 + ${parAlg(c2)}}`;
      break;
    case 'sin4':
      sub = `\\frac{3 - 4\\cdot ${parAlg(c2)} + ${parAlg(c4)}}{8}`;
      break;
    default:
      sub = `\\frac{3 + 4\\cdot ${parAlg(c2)} + ${parAlg(c4)}}{8}`;
  }
  const solution = [
    step(
      pow === 4
        ? r`Aplica la reducción de potencias dos veces: $\sen^{4}\theta = \left(\sen^{2}\theta\right)^{2}$ y luego $\cos^{2}2\theta = \frac{1 + \cos 4\theta}{2}$. El resultado es una fórmula con coseno de ángulos múltiplos.`
        : r`Elige la fórmula de reducción de potencias para ${name === 'sin' ? 'el seno' : name === 'cos' ? 'el coseno' : 'la tangente'} al cuadrado.`,
      formula,
    ),
    step(
      r`Con $\theta = ${A}$, el ángulo doble es $2\theta = ${D2Tex}$${pow === 4 ? r` y el cuádruple es $4\theta = ${D4Tex}$` : ''}. Sustituye sus valores exactos.`,
      `${lhs} = ${sub}`,
      { prompt: r`¿Cuánto vale $\cos ${D2Tex}$?`, answer: ans.exact(c2.toExpr()) },
    ),
    step(r`Opera${p === 'tan2' ? ' y racionaliza' : ''}.`, `= ${res.toLatex()}`),
  ];
  return {
    statement: r`Usa una fórmula de reducción de potencias para hallar el valor exacto de $${lhs}$.`,
    answer: ans.exact(res.toExpr()),
    solution,
    hints: [
      r`Reduce la potencia a cosenos de ángulos múltiplos: $${formula}$.`,
      r`Necesitas el coseno de $${D2Tex}$${pow === 4 ? r` y de $${D4Tex}$` : ''}, que son ángulos notables.`,
    ],
    answerLatex: res.toLatex(),
    variant: 'evaluar-potencia',
    seconds: pow === 4 ? 200 : 120,
    oracle: { kind: 'value', expr: `${name}(${angEx(al)})^${pow}` },
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reducir una potencia (coeficientes)                            */
/* -------------------------------------------------------------------------- */

function reducirCoeficientes(rng: Rng, level: Level): Problem {
  type K = 'sin2' | 'cos2' | 'sin4' | 'cos4' | 'sc2';
  const kind: K = rng.pick(level === 1 ? (['sin2', 'cos2'] as const) : level === 2 ? (['sin2', 'cos2', 'sc2'] as const) : (['sin4', 'cos4', 'sc2', 'sin2', 'cos2'] as const));
  const kArg = level === 1 ? 1 : rng.pick(level === 2 ? [1, 2, 3] : [1, 2, 3, 4]);
  const n = level === 1 ? 1 : rng.pick(kind === 'sc2' ? [8, 16, 32] : kind === 'sin4' || kind === 'cos4' ? [8, 16, 4] : [2, 4, 6, 10]);
  const th = kArg === 1 ? 'x' : `${kArg}x`;
  const m1 = `${2 * kArg}x`;
  const m2 = `${4 * kArg}x`;
  const c = (arg: string): string => `\\cos(${arg})`;
  const nS = n === 1 ? '' : String(n);
  let base: string;
  let consts: Frac[]; // coeficientes de [1, cos 2θ, cos 4θ]
  let lhsEx: string;
  switch (kind) {
    case 'sin2':
      base = `${nS}\\sen^{2}(${th})`;
      consts = [Frac.of(1, 2), Frac.of(-1, 2), Frac.of(0)];
      lhsEx = `sin(${th})^2`;
      break;
    case 'cos2':
      base = `${nS}\\cos^{2}(${th})`;
      consts = [Frac.of(1, 2), Frac.of(1, 2), Frac.of(0)];
      lhsEx = `cos(${th})^2`;
      break;
    case 'sin4':
      base = `${nS}\\sen^{4}(${th})`;
      consts = [Frac.of(3, 8), Frac.of(-1, 2), Frac.of(1, 8)];
      lhsEx = `sin(${th})^4`;
      break;
    case 'cos4':
      base = `${nS}\\cos^{4}(${th})`;
      consts = [Frac.of(3, 8), Frac.of(1, 2), Frac.of(1, 8)];
      lhsEx = `cos(${th})^4`;
      break;
    default:
      base = `${nS}\\sen^{2}(${th})\\cos^{2}(${th})`;
      consts = [Frac.of(1, 8), Frac.of(0), Frac.of(-1, 8)];
      lhsEx = `sin(${th})^2*cos(${th})^2`;
  }
  const vals = consts.map((q) => q.mul(n));
  // Verificación numérica independiente.
  for (const x of [0.3, 0.77, 1.9]) {
    const left = n * evaluate(lhsEx, { x });
    const right = vals[0]!.toNumber() + vals[1]!.toNumber() * Math.cos(2 * kArg * x) + vals[2]!.toNumber() * Math.cos(4 * kArg * x);
    if (Math.abs(left - right) > 1e-9) throw new Error(`angulo-mitad: ${kind} no coincide`);
  }
  const fourth = kind === 'sin4' || kind === 'cos4';
  const two = kind === 'sin2' || kind === 'cos2';
  // Forma pedida: qué cosenos aparecen.
  const form = two
    ? `a + b\\,${c(m1)}`
    : kind === 'sc2'
      ? `a + b\\,${c(m2)}`
      : `a + b\\,${c(m1)} + c\\,${c(m2)}`;
  const parts: [string, ReturnType<typeof ans.frac>][] = [[r`$a =$`, ans.frac(vals[0]!)]];
  if (two) parts.push([r`$b =$`, ans.frac(vals[1]!)]);
  else if (kind === 'sc2') parts.push([r`$b =$`, ans.frac(vals[2]!)]);
  else parts.push([r`$b =$`, ans.frac(vals[1]!)], [r`$c =$`, ans.frac(vals[2]!)]);

  const finalTex = (): string => {
    const terms: string[] = [];
    if (!vals[0]!.isZero()) terms.push(vals[0]!.toLatex());
    const add = (q: Frac, arg: string): void => {
      if (q.isZero()) return;
      const absq = q.abs();
      const body = absq.equals(Frac.of(1)) ? c(arg) : `${absq.toLatex()}${c(arg)}`;
      terms.push(terms.length === 0 ? (q.sign() < 0 ? `-${body}` : body) : `${q.sign() < 0 ? '-' : '+'} ${body}`);
    };
    add(vals[1]!, m1);
    add(vals[2]!, m2);
    return terms.join(' ');
  };

  const t1 =
    kind === 'sin2'
      ? r`Usa $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$ con $\theta = ${th}$.`
      : kind === 'cos2'
        ? r`Usa $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$ con $\theta = ${th}$.`
        : kind === 'sin4'
          ? r`Escribe $\sen^{4}\theta = \left(\sen^{2}\theta\right)^{2} = \left(\frac{1 - \cos 2\theta}{2}\right)^{2}$ con $\theta = ${th}$ y desarrolla el cuadrado.`
          : kind === 'cos4'
            ? r`Escribe $\cos^{4}\theta = \left(\cos^{2}\theta\right)^{2} = \left(\frac{1 + \cos 2\theta}{2}\right)^{2}$ con $\theta = ${th}$ y desarrolla el cuadrado.`
            : r`Agrupa $\sen^{2}\theta\cos^{2}\theta = (\sen\theta\cos\theta)^{2} = \left(\frac{\sen 2\theta}{2}\right)^{2} = \frac{\sen^{2}2\theta}{4}$ con $\theta = ${th}$.`;
  const m1c = c(m1);
  const m2c = c(m2);
  const t1math =
    kind === 'sin2'
      ? `${nS}\\sen^{2}(${th}) = ${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 - ${m1c}}{2}`
      : kind === 'cos2'
        ? `${nS}\\cos^{2}(${th}) = ${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 + ${m1c}}{2}`
        : kind === 'sin4'
          ? `${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 - 2${m1c} + \\cos^{2}(${m1})}{4}`
          : kind === 'cos4'
            ? `${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 + 2${m1c} + \\cos^{2}(${m1})}{4}`
            : `${nS === '' ? '' : `${nS}\\cdot `}\\frac{\\sen^{2}(${m1})}{4}`;
  const solution = [step(t1, t1math)];
  if (fourth) {
    solution.push(
      step(
        r`Todavía queda un cuadrado: reduce $\cos^{2}(${m1}) = \frac{1 + ${m2c}}{2}$ (la misma fórmula, con el ángulo doble).`,
        `${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 ${kind === 'cos4' ? '+' : '-'} 2${m1c} + \\frac{1 + ${m2c}}{2}}{4}`,
      ),
    );
  } else if (kind === 'sc2') {
    solution.push(
      step(
        r`Reduce $\sen^{2}(${m1}) = \frac{1 - ${m2c}}{2}$ (la misma fórmula, con el ángulo doble).`,
        `${nS === '' ? '' : `${nS}\\cdot `}\\frac{1 - ${m2c}}{8}`,
      ),
    );
  }
  solution.push(
    step(
      r`Reparte el coeficiente y reúne: los números son las constantes que se piden.`,
      `${base} = ${finalTex()}`,
      { prompt: r`¿Cuánto vale $a$ (el término sin coseno)?`, answer: ans.frac(vals[0]!) },
    ),
  );

  return {
    statement: r`Con una fórmula de reducción de potencias, escribe $$${base} = ${form}$$ y halla los valores de las constantes.`,
    answer: ans.multi(parts),
    solution,
    hints: [
      two
        ? r`Reduce la potencia de ${kind === 'sin2' ? 'seno' : 'coseno'} con ${kind === 'sin2' ? r`$\frac{1 - \cos 2\theta}{2}$` : r`$\frac{1 + \cos 2\theta}{2}$`}, tomando $\theta = ${th}$.`
        : r`Reduce en dos pasos: primero el cuadrado y después el coseno al cuadrado que aparezca.`,
      n === 1 ? r`Compara con la forma pedida: $a$ es el número suelto.` : r`No olvides multiplicar el coeficiente ${n} por cada término.`,
    ],
    variant: 'reducir-coeficientes',
    seconds: fourth ? 180 : 120,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/angulo-mitad',

  lesson: {
    intro: r`Las fórmulas de ángulo mitad calculan $\sen\frac{\theta}{2}$, $\cos\frac{\theta}{2}$ y $\tan\frac{\theta}{2}$ a partir del coseno de $\theta$; así obtienes valores exactos de ángulos como $15^\circ$ o $22.5^\circ$. Las de reducción de potencias cambian $\sen^{2}$ y $\cos^{2}$ por cosenos de ángulos dobles, lo que en cálculo permite integrarlos. Las dos familias salen de $\cos 2\theta = 1 - 2\sen^{2}\theta = 2\cos^{2}\theta - 1$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $\sen^{2}x$ y la \rojo{roja} punteada es $\frac{1 - \cos 2x}{2}$: coinciden. Observa que $\sen^{2}x$ oscila entre $0$ y $1$ alrededor de la recta \verde{verde} $y = \frac{1}{2}$, y que lo hace al doble de velocidad que $\sen x$: por eso aparece $\cos 2x$. En la segunda figura, el rayo \azul{azul} forma el ángulo $\frac{\theta}{2}$ y el \verde{verde} forma $\theta$. El signo de $\sen\frac{\theta}{2}$ y de $\cos\frac{\theta}{2}$ lo decide el cuadrante del rayo azul, no el del verde.`,
      figures: [
        {
          figure: graph({
            x: [-6.6, 6.6],
            y: [-0.4, 1.4],
            piTicks: true,
            fns: [
              { expr: 'sin(x)^2', color: 'azul' },
              { expr: '(1 - cos(2x))/2', color: 'rojo', dashed: true },
              { expr: '0.5', color: 'verde', dashed: true },
            ],
            alt: `Las gráficas de seno cuadrado de x en azul y de uno menos coseno de dos x entre dos en rojo punteado coinciden. Oscilan entre cero y uno alrededor de la recta horizontal y igual a un medio, en verde.`,
          }),
          caption: r`\azul{$\sen^{2}x$} $=$ \rojo{$\frac{1 - \cos 2x}{2}$}: oscila alrededor de \verde{$\frac{1}{2}$}.`,
        },
        {
          figure: graph({
            x: [-1.3, 1.3],
            y: [-0.2, 1.2],
            equalAspect: true,
            parametric: [{ x: 'cos(t)', y: 'sin(t)', t: [0, 3.1416], color: 'gris' }],
            segments: [
              { from: [0, 0], to: ['cos(0.9)', 'sin(0.9)'], color: 'azul', label: r`\frac{\theta}{2}` },
              { from: [0, 0], to: ['cos(1.8)', 'sin(1.8)'], color: 'verde', label: r`\theta` },
            ],
            points: [
              { x: 'cos(0.9)', y: 'sin(0.9)', color: 'azul' },
              { x: 'cos(1.8)', y: 'sin(1.8)', color: 'verde' },
            ],
            alt: `Semicírculo unitario con dos rayos desde el origen: uno azul con el ángulo mitad y uno verde con el ángulo completo, que es el doble.`,
          }),
          caption: r`El rayo \azul{azul} ($\frac{\theta}{2}$) está en otro cuadrante que el \verde{verde} ($\theta$).`,
        },
        {
          figure: table({
            headers: [r`Fórmula`, r`Expresión`],
            rows: [
              [r`Seno mitad`, r`$\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}$`],
              [r`Coseno mitad`, r`$\cos\frac{\theta}{2} = \pm\sqrt{\frac{1 + \cos\theta}{2}}$`],
              [r`Tangente mitad`, r`$\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta} = \frac{1 - \cos\theta}{\sen\theta}$`],
              [r`Reducción`, r`$\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$, $\ \cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$`],
            ],
            alt: `Tabla con las fórmulas de ángulo mitad para seno, coseno y tangente, y las de reducción de potencias.`,
          }),
          caption: r`El $\pm$ se resuelve con el cuadrante de $\frac{\theta}{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Las fórmulas de ángulo mitad responden a esta pregunta: si conozco el coseno de un ángulo, cuánto valen el seno y el coseno de su mitad. ' +
        'El seno de theta medios es más o menos la raíz cuadrada de uno menos coseno de theta, todo entre dos. El coseno de theta medios es más o menos la raíz de uno más coseno de theta, todo entre dos. ' +
        'Fíjate en el signo: el seno lleva un menos adentro y el coseno un más. ' +
        'Ese más o menos de afuera no es decoración. Lo decide el cuadrante de la mitad del ángulo. Si la mitad cae en el segundo cuadrante, el seno es positivo, pero el coseno es negativo. ' +
        'Para la tangente hay una forma sin signos ambiguos: seno de theta entre uno más coseno de theta. ' +
        'Y la reducción de potencias dice que seno cuadrado es un medio de uno menos coseno del doble, y coseno cuadrado es un medio de uno más coseno del doble.',
      mnemonic: 'Seno mitad resta, coseno mitad suma; y el cuadrante de la mitad decide el signo.',
      selfTalk: 'Explica con tus palabras por qué, para el coseno de la mitad de un ángulo, no basta saber el cuadrante del ángulo original.',
    },

    reading: {
      text: r`**Definición.** Para cualquier ángulo $\theta$:

$$\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}, \qquad \cos\frac{\theta}{2} = \pm\sqrt{\frac{1 + \cos\theta}{2}}$$
$$\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta} = \frac{1 - \cos\theta}{\sen\theta} = \pm\sqrt{\frac{1 - \cos\theta}{1 + \cos\theta}}$$

El signo se elige según el cuadrante de $\frac{\theta}{2}$. **Reducción de potencias:**

$$\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}, \quad \cos^{2}\theta = \frac{1 + \cos 2\theta}{2}, \quad \tan^{2}\theta = \frac{1 - \cos 2\theta}{1 + \cos 2\theta}$$

**Procedimiento.**

1. Si el ángulo es $\alpha$, escríbelo como $\frac{\theta}{2}$ con $\theta = 2\alpha$ conocido.
2. Elige la fórmula y determina el signo con el cuadrante de $\alpha$.
3. Sustituye $\cos\theta$ y simplifica (en la tangente, racionaliza).
4. Para potencias mayores, aplica la reducción repetidamente: $\sen^{4}\theta = \frac{3 - 4\cos 2\theta + \cos 4\theta}{8}$.

**Notas.**

- Las fórmulas de ángulo mitad son las de reducción con $\theta$ en lugar de $2\theta$.
- Un radical anidado como $\sqrt{2 - \sqrt{3}}$ a veces se puede simplificar a $\frac{\sqrt{6} - \sqrt{2}}{2}$; ambas formas valen lo mismo.
- $\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}$ requiere $\cos\theta \neq -1$.`,
      terms: [
        { term: 'Ángulo mitad', def: r`El ángulo $\frac{\theta}{2}$, la mitad de $\theta$.` },
        { term: 'Reducción de potencias', def: r`Reescribir $\sen^{2}\theta$ o $\cos^{2}\theta$ con cosenos de ángulos múltiplos, sin potencias.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ (un ángulo $\theta$ de $0$ a $2\pi$) y compara las lecturas. **Predice**: ¿para qué valores de $a$ crees que $\cos\frac{a}{2}$ y $\sqrt{\frac{1 + \cos a}{2}}$ dejarán de ser iguales? Comprueba con el deslizador cerca de $a = 3$ y luego de $a = 5$. Después responde: ¿en qué cuadrante está $\frac{a}{2}$ cuando $a = 5$, y por qué el coseno de la mitad es negativo ahí? Por último, mira la gráfica: el punto \azul{azul} marca $\sen^{2}a$ y el \rojo{rojo} marca $\frac{1 - \cos 2a}{2}$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 6.2, step: 0.2, value: 1 }],
        graph: graph({
          x: [-0.5, 6.8],
          y: [-0.4, 1.4],
          piTicks: true,
          fns: [
            { expr: 'sin(x)^2', color: 'azul' },
            { expr: '(1 - cos(2x))/2', color: 'rojo', dashed: true },
          ],
          points: [
            { x: 'a', y: 'sin(a)^2', color: 'azul' },
            { x: 'a', y: '(1 - cos(2*a))/2', color: 'rojo' },
          ],
          alt: `Las gráficas de seno cuadrado de x y de uno menos coseno de dos x entre dos coinciden; dos puntos en la misma posición se mueven sobre ellas al cambiar a.`,
        }),
        readouts: [
          { label: r`$\cos\frac{a}{2}$`, expr: 'cos(a/2)', decimals: 3 },
          { label: r`$\sqrt{\frac{1 + \cos a}{2}}$`, expr: 'sqrt((1 + cos(a))/2)', decimals: 3 },
          { label: r`$\sen\frac{a}{2}$`, expr: 'sin(a/2)', decimals: 3 },
          { label: r`$\sqrt{\frac{1 - \cos a}{2}}$`, expr: 'sqrt((1 - cos(a))/2)', decimals: 3 },
        ],
        prompt: r`Pasado $a = \pi$, $\cos\frac{a}{2}$ se vuelve negativo y la raíz no: el signo $\pm$ importa.`,
      },
    },

    formulas: [
      r`\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}`,
      r`\cos\frac{\theta}{2} = \pm\sqrt{\frac{1 + \cos\theta}{2}}`,
      r`\tan\frac{\theta}{2} = \frac{\sen\theta}{1 + \cos\theta}`,
      r`\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}, \quad \cos^{2}\theta = \frac{1 + \cos 2\theta}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen\frac{\theta}{2} = \frac{\sen\theta}{2}$`,
        right: r`$\sen\frac{\theta}{2} = \pm\sqrt{\frac{1 - \cos\theta}{2}}$`,
        why: r`Una función de la mitad no es la mitad de la función. Con $\theta = 60^\circ$: $\sen 30^\circ = \frac{1}{2}$, pero $\frac{\sen 60^\circ}{2} = \frac{\sqrt{3}}{4}$.`,
      },
      {
        wrong: r`$\cos 165^\circ = +\sqrt{\frac{1 + \cos 330^\circ}{2}}$`,
        right: r`$\cos 165^\circ = -\sqrt{\frac{1 + \cos 330^\circ}{2}}$`,
        why: r`El signo lo da el cuadrante del ángulo mitad ($165^\circ$ está en el cuadrante II, donde el coseno es negativo), no el de $330^\circ$.`,
      },
      {
        wrong: r`$\sen^{2}x = \frac{1 - \cos x}{2}$`,
        right: r`$\sen^{2}x = \frac{1 - \cos 2x}{2}$`,
        why: r`En la reducción de potencias aparece el ángulo doble. Comprueba con $x = 90^\circ$: $\sen^{2}90^\circ = 1$ y $\frac{1 - \cos 180^\circ}{2} = 1$, pero $\frac{1 - \cos 90^\circ}{2} = \frac{1}{2}$.`,
      },
    ],

    realWorld: r`En cálculo, $\int\sen^{2}x\,\dd x$ solo se resuelve con la reducción de potencias; en ingeniería eléctrica, la potencia de una corriente alterna depende de $\sen^{2}$ y se promedia con la misma fórmula.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'valor-exacto':
        return valorExacto(rng, level);
      case 'evaluar-potencia':
        return evaluarPotencia(rng, level);
      case 'reducir-coeficientes':
        return reducirCoeficientes(rng, level);
      default:
        return desdeDatos(rng, level);
    }
  },
});
