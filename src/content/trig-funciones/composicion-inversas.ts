/**
 * Composición con funciones inversas: sen(arccos x), tan(arcsen x)… con un triángulo de
 * referencia, y arcsen(sen θ), arccos(cos θ), arctan(tan θ) respetando los rangos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, trigExact } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';

type Inv = 'asin' | 'acos' | 'atan';
type Out = 'sin' | 'cos' | 'tan' | 'sec' | 'csc' | 'cot';
const INVS: Inv[] = ['asin', 'acos', 'atan'];
const INV_TEX: Record<Inv, string> = { asin: r`\arcsen`, acos: r`\arccos`, atan: r`\arctan` };
const OUT_TEX: Record<Out, string> = { sin: r`\sen`, cos: r`\cos`, tan: r`\tan`, sec: r`\sec`, csc: r`\csc`, cot: r`\cot` };
const BASE: Record<Inv, Out> = { asin: 'sin', acos: 'cos', atan: 'tan' };
const RANGE_SHORT: Record<Inv, string> = {
  asin: r`\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]`,
  acos: r`[0, \pi]`,
  atan: r`\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)`,
};
const f = (n: number, d = 1): Frac => Frac.of(n, d);
/** Nombre de la inversa en matemática en línea. */
const IM = (inv: Inv): string => `$${INV_TEX[inv]}$`;
/** Función de la base en matemática en línea, aplicada a θ. */
const BT = (inv: Inv): string => `$${OUT_TEX[BASE[inv]]}\\,\\theta$`;
/** inv(base θ) en LaTeX. */
const SELF: Record<Inv, string> = { asin: r`\arcsen(\sen\theta)`, acos: r`\arccos(\cos\theta)`, atan: r`\arctan(\tan\theta)` };
const BASE_NAME: Record<Inv, string> = { asin: 'seno', acos: 'coseno', atan: 'tangente' };

/** Ángulo θ (en π) está en el rango de la inversa. */
function inRange(inv: Inv, t: Frac): boolean {
  const h = f(1, 2);
  if (inv === 'asin') return t.cmp(h.neg()) >= 0 && t.cmp(h) <= 0;
  if (inv === 'acos') return t.cmp(f(0)) >= 0 && t.cmp(f(1)) <= 0;
  return t.cmp(h.neg()) > 0 && t.cmp(h) < 0;
}

/** Valor de la inversa de la función base en `t·π`, como múltiplo de π. */
function invOfTrig(inv: Inv, t: Frac): Frac {
  const x = t.toNumber() * Math.PI;
  const v = inv === 'asin' ? Math.asin(Math.sin(x)) : inv === 'acos' ? Math.acos(Math.cos(x)) : Math.atan(Math.tan(x));
  return f(Math.round((v / Math.PI) * 12), 12);
}

/** Ángulos especiales k/12 π con denominador reducido en {2, 3, 4, 6}, con |t| ≤ max. */
function specials(max: number, allowHalf: boolean): Frac[] {
  const out: Frac[] = [];
  for (let k = -12 * max; k <= 12 * max; k++) {
    const t = f(k, 12);
    if (![2, 3, 4, 6].includes(t.d)) continue;
    if (!allowHalf && t.d === 2) continue;
    out.push(t);
  }
  return out;
}

/** Triángulo rectángulo de referencia con lados rotulados (hipotenusa azul, adyacente naranja, opuesto verde). */
function triFig(opp: string, adj: string, hyp: string): Figure {
  return graph({
    x: [-1.2, 5],
    y: [-1.2, 5.2],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [0, 0], to: [3, 0], color: 'naranja', label: adj },
      { from: [3, 0], to: [3, 4], color: 'verde', label: opp },
      { from: [0, 0], to: [3, 4], color: 'azul', label: hyp },
    ],
    arcs: [{ cx: 0, cy: 0, r: 0.9, from: 0, to: 'atan(4/3)', color: 'rojo', label: r`\theta` }],
    alt: 'Triángulo rectángulo con el ángulo theta en el vértice izquierdo. El cateto horizontal es el lado adyacente, el vertical es el opuesto y la hipotenusa es el lado inclinado.',
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: función trigonométrica de una inversa, con números             */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
];

function trianguloNumerico(rng: Rng, level: Level): Problem {
  let inv: Inv = 'acos';
  let outer: Out = 'sin';
  const outers: Out[] = level === 3 ? ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'] : ['sin', 'cos', 'tan'];
  for (let i = 0; i < 100; i++) {
    inv = rng.pick(INVS);
    outer = rng.pick(outers);
    const recip = (inv === 'asin' && outer === 'csc') || (inv === 'acos' && outer === 'sec') || (inv === 'atan' && outer === 'cot');
    if (outer !== BASE[inv] && !recip) break;
  }
  const [t1, t2, hh] = rng.pick(level === 1 ? TRIPLES.slice(0, 2) : TRIPLES);
  const [p, q] = rng.bool() ? [t1, t2] : [t2, t1];
  const h = hh;
  const s = level === 1 ? 1 : rng.sign();

  // a = argumento de la inversa; (sinV, cosV) = seno y coseno del ángulo θ = inv(a)
  let a: Frac;
  let sinV: Frac;
  let cosV: Frac;
  if (inv === 'asin') {
    a = f(s * p, h);
    sinV = a;
    cosV = f(q, h);
  } else if (inv === 'acos') {
    a = f(s * p, h);
    cosV = a;
    sinV = f(q, h);
  } else {
    a = f(s * p, q);
    sinV = f(s * p, h);
    cosV = f(q, h);
  }
  const value = ((): Frac => {
    switch (outer) {
      case 'sin': return sinV;
      case 'cos': return cosV;
      case 'tan': return sinV.div(cosV);
      case 'sec': return cosV.inv();
      case 'csc': return sinV.inv();
      default: return cosV.div(sinV);
    }
  })();

  const aTex = fmt.num(a);
  const expr = `${OUT_TEX[outer]}\\left(${INV_TEX[inv]}\\left(${aTex}\\right)\\right)`;
  const baseName = inv === 'asin' ? 'seno' : inv === 'acos' ? 'coseno' : 'tangente';
  const neg = s < 0;

  // Lados del triángulo de referencia.
  const known =
    inv === 'asin'
      ? r`el cateto opuesto mide $${p}$ y la hipotenusa $${h}$`
      : inv === 'acos'
        ? r`el cateto adyacente mide $${p}$ y la hipotenusa $${h}$`
        : r`el cateto opuesto mide $${p}$ y el adyacente $${q}$`;
  const missing =
    inv === 'atan'
      ? { name: 'la hipotenusa', val: h, math: r`\sqrt{${p}^2 + ${q}^2} = \sqrt{${p * p + q * q}} = ${h}` }
      : inv === 'asin'
        ? { name: 'el cateto adyacente', val: q, math: r`\sqrt{${h}^2 - ${p}^2} = \sqrt{${h * h - p * p}} = ${q}` }
        : { name: 'el cateto opuesto', val: q, math: r`\sqrt{${h}^2 - ${p}^2} = \sqrt{${h * h - p * p}} = ${q}` };

  const quad =
    !neg
      ? r`Como $a > 0$, $\theta$ está en el primer cuadrante: seno y coseno son positivos.`
      : inv === 'acos'
        ? r`Como $a < 0$ y el rango de $\arccos$ es $[0, \pi]$, $\theta$ está en el **segundo** cuadrante: el seno es positivo y el coseno negativo.`
        : r`Como $a < 0$ y el rango de ${IM(inv)} es $${RANGE_SHORT[inv]}$, $\theta$ está en el **cuarto** cuadrante: el coseno es positivo y el seno negativo.`;

  const outerMath = ((): string => {
    switch (outer) {
      case 'sin': return r`\sen\theta = ${fmt.num(sinV)}`;
      case 'cos': return r`\cos\theta = ${fmt.num(cosV)}`;
      case 'tan': return r`\tan\theta = \frac{\sen\theta}{\cos\theta} = \frac{${fmt.num(sinV)}}{${fmt.num(cosV)}} = ${fmt.num(value)}`;
      case 'sec': return r`\sec\theta = \frac{1}{\cos\theta} = \frac{1}{${fmt.num(cosV)}} = ${fmt.num(value)}`;
      case 'csc': return r`\csc\theta = \frac{1}{\sen\theta} = \frac{1}{${fmt.num(sinV)}} = ${fmt.num(value)}`;
      default: return r`\cot\theta = \frac{\cos\theta}{\sen\theta} = \frac{${fmt.num(cosV)}}{${fmt.num(sinV)}} = ${fmt.num(value)}`;
    }
  })();

  return {
    variant: 'triangulo-numerico',
    statement: r`Calcula $${expr}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: `${outer}(${inv}(${a.toExpr()}))` },
    seconds: level === 1 ? 70 : level === 2 ? 90 : 110,
    hints: [
      r`Llama $\theta = ${INV_TEX[inv]}\left(${aTex}\right)$. Entonces ${BT(inv)} vale $${aTex}$: dibuja un triángulo rectángulo con ese ángulo.`,
      r`Con el teorema de Pitágoras halla el lado que falta; el signo lo decide el cuadrante donde cae $\theta$ según el rango de ${IM(inv)}.`,
    ],
    solution: [
      step(
        r`Llama $\theta$ al ángulo de adentro. Por definición de la inversa, $\theta$ está en su rango y su ${baseName} vale $${aTex}$.`,
        r`\theta = ${INV_TEX[inv]}\left(${aTex}\right) \iff ${OUT_TEX[BASE[inv]]}\,\theta = ${aTex}, \quad \theta \in ${RANGE_SHORT[inv]}`,
      ),
      step(
        r`Dibuja un triángulo rectángulo de referencia con el valor absoluto de la razón: ${known}. Halla el lado que falta (${missing.name}) con el teorema de Pitágoras.`,
        r`${missing.math}`,
        { prompt: r`¿Cuánto mide ${missing.name}?`, answer: ans.num(missing.val) },
      ),
      step(
        r`${quad} Con el triángulo y los signos, escribe seno y coseno de $\theta$.`,
        r`\sen\theta = ${fmt.num(sinV)}, \qquad \cos\theta = ${fmt.num(cosV)}`,
      ),
      step(
        r`Calcula lo que pide el ejercicio con esos valores.`,
        outerMath,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: expresión algebraica (completar el radicando)                  */
/* -------------------------------------------------------------------------- */

interface AlgCase {
  outer: Out;
  inv: Inv;
  /** Forma del resultado: A = √R/k, B = x/√R, C = √R/x, D = k/√R. */
  shape: 'A' | 'B' | 'C' | 'D';
  levels: Level[];
}

const ALG_CASES: AlgCase[] = [
  { outer: 'sin', inv: 'acos', shape: 'A', levels: [1, 2, 3] },
  { outer: 'cos', inv: 'asin', shape: 'A', levels: [1, 2, 3] },
  { outer: 'tan', inv: 'asin', shape: 'B', levels: [1, 2, 3] },
  { outer: 'sin', inv: 'atan', shape: 'B', levels: [1, 2, 3] },
  { outer: 'cos', inv: 'atan', shape: 'D', levels: [2, 3] },
  { outer: 'sec', inv: 'atan', shape: 'A', levels: [2, 3] },
  { outer: 'tan', inv: 'acos', shape: 'C', levels: [3] },
  { outer: 'sec', inv: 'asin', shape: 'D', levels: [3] },
  { outer: 'csc', inv: 'acos', shape: 'D', levels: [3] },
];

function algebraica(rng: Rng, level: Level): Problem {
  const c = rng.pick(ALG_CASES.filter((x) => x.levels.includes(level)));
  const k = level === 1 ? 1 : rng.pick([2, 3, 4, 5]);
  const minus = c.inv !== 'atan';
  const u = k === 1 ? 'x' : `x/${k}`;
  const uTex = k === 1 ? 'x' : r`\frac{x}{${k}}`;
  const radicand = minus ? `${k * k} - x^2` : `${k * k} + x^2`;
  const radTex = tex2(radicand);
  const fExpr = `${c.outer}(${c.inv}(${u}))`;

  const kTex = String(k);
  const shapeTex = ((): string => {
    switch (c.shape) {
      case 'A': return k === 1 ? r`\sqrt{\square}` : r`\frac{\sqrt{\square}}{${kTex}}`;
      case 'B': return r`\frac{x}{\sqrt{\square}}`;
      case 'C': return r`\frac{\sqrt{\square}}{x}`;
      default: return k === 1 ? r`\frac{1}{\sqrt{\square}}` : r`\frac{${kTex}}{\sqrt{\square}}`;
    }
  })();
  const resultTex = ((): string => {
    switch (c.shape) {
      case 'A': return k === 1 ? r`\sqrt{${radTex}}` : r`\frac{\sqrt{${radTex}}}{${kTex}}`;
      case 'B': return r`\frac{x}{\sqrt{${radTex}}}`;
      case 'C': return r`\frac{\sqrt{${radTex}}}{x}`;
      default: return k === 1 ? r`\frac{1}{\sqrt{${radTex}}}` : r`\frac{${kTex}}{\sqrt{${radTex}}}`;
    }
  })();
  // Oráculo: elevar al cuadrado el cociente que aísla la raíz.
  const oracleExpr = ((): string => {
    switch (c.shape) {
      case 'A': return `(${k}*${fExpr})^2`;
      case 'B': return `(x/${fExpr})^2`;
      case 'C': return `(x*${fExpr})^2`;
      default: return `(${k}/${fExpr})^2`;
    }
  })();

  const domain = c.inv === 'atan' ? 'para todo número real $x$' : c.shape === 'C' ? r`para $-${k} < x < ${k}$, con $x \neq 0$` : r`para $-${k} < x < ${k}$`;
  const ranges = c.inv === 'atan' ? { lo: -6, hi: 6 } : { lo: -0.9 * k, hi: 0.9 * k };

  // Lados del triángulo: opuesto / adyacente / hipotenusa
  const radLeg = r`\sqrt{${radTex}}`;
  const sides =
    c.inv === 'asin'
      ? { opp: 'x', adj: radLeg, hyp: kTex }
      : c.inv === 'acos'
        ? { opp: radLeg, adj: 'x', hyp: kTex }
        : { opp: 'x', adj: kTex, hyp: radLeg };
  const sidesGiven =
    c.inv === 'asin'
      ? { opp: 'x', adj: r`\square`, hyp: kTex }
      : c.inv === 'acos'
        ? { opp: r`\square`, adj: 'x', hyp: kTex }
        : { opp: 'x', adj: kTex, hyp: r`\square` };
  const baseName = c.inv === 'asin' ? 'seno' : c.inv === 'acos' ? 'coseno' : 'tangente';
  const ratio =
    c.outer === 'sin'
      ? { name: r`\sen\theta`, f: r`\frac{\text{opuesto}}{\text{hipotenusa}}`, v: fr(sides.opp, sides.hyp) }
      : c.outer === 'cos'
        ? { name: r`\cos\theta`, f: r`\frac{\text{adyacente}}{\text{hipotenusa}}`, v: fr(sides.adj, sides.hyp) }
        : c.outer === 'tan'
          ? { name: r`\tan\theta`, f: r`\frac{\text{opuesto}}{\text{adyacente}}`, v: fr(sides.opp, sides.adj) }
          : c.outer === 'sec'
            ? { name: r`\sec\theta`, f: r`\frac{\text{hipotenusa}}{\text{adyacente}}`, v: fr(sides.hyp, sides.adj) }
            : { name: r`\csc\theta`, f: r`\frac{\text{hipotenusa}}{\text{opuesto}}`, v: fr(sides.hyp, sides.opp) };
  const missingName = c.inv === 'asin' ? 'el cateto adyacente' : c.inv === 'acos' ? 'el cateto opuesto' : 'la hipotenusa';
  const pyth = minus ? r`\text{lado}^2 = ${kTex}^2 - x^2 = ${radTex}` : r`\text{lado}^2 = ${kTex}^2 + x^2 = ${radTex}`;

  return {
    variant: 'algebraica',
    statement: r`Completa la igualdad ${domain}:

$$${OUT_TEX[c.outer]}\left(${INV_TEX[c.inv]}\,${uTex}\right) = ${shapeTex}$$

Escribe la expresión en $x$ que va dentro de la raíz.`,
    answer: ans.expr(radicand, { vars: ['x'], domain: { x: [ranges.lo, ranges.hi] }, form: 'algebraic' }),
    oracle: { kind: 'equiv', expr: oracleExpr, vars: ['x'] },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Sea $\theta = ${INV_TEX[c.inv]}\,${uTex}$. Dibuja un triángulo rectángulo donde el ${baseName} de $\theta$ sea $${uTex}$, rotulando los lados con $x$ y ${k === 1 ? r`$1$` : r`$${kTex}$`}.`,
      r`El lado que falta sale con el teorema de Pitágoras: ${minus ? 'cateto' : 'hipotenusa'}$^2$ ${minus ? r`$= ${kTex}^2 - x^2$` : r`$= ${kTex}^2 + x^2$`}.`,
    ],
    solution: [
      step(
        r`Llama $\theta = ${INV_TEX[c.inv]}\,${uTex}$. Entonces el ${baseName} de $\theta$ es $${uTex}$, que es la razón ${c.inv === 'asin' ? r`opuesto/hipotenusa` : c.inv === 'acos' ? r`adyacente/hipotenusa` : r`opuesto/adyacente`}. Rotula un triángulo rectángulo con ${c.inv === 'asin' ? `opuesto $x$ e hipotenusa $${kTex}$` : c.inv === 'acos' ? `adyacente $x$ e hipotenusa $${kTex}$` : `opuesto $x$ y adyacente $${kTex}$`}.`,
        undefined,
        undefined,
        triFig(sidesGiven.opp, sidesGiven.adj, sidesGiven.hyp),
      ),
      step(
        r`Con el teorema de Pitágoras calcula ${missingName}.`,
        `${pyth} \\;\\Rightarrow\\; \\text{lado} = ${radLeg}`,
        { prompt: r`¿Qué expresión queda dentro de la raíz?`, answer: ans.expr(radicand, { vars: ['x'], domain: { x: [ranges.lo, ranges.hi] }, form: 'algebraic' }) },
        triFig(sides.opp, sides.adj, sides.hyp),
      ),
      step(
        r`Escribe la función pedida como razón de lados del triángulo.`,
        `${ratio.name} = ${ratio.f} = ${ratio.v}`,
      ),
      step(
        r`Simplifica. La raíz es positiva porque es la longitud de un lado; el signo de la respuesta lo aporta $x$ cuando $\theta$ cae en un cuadrante donde la función es negativa. Así, ${domain}:`,
        `${OUT_TEX[c.outer]}\\left(${INV_TEX[c.inv]}\\,${uTex}\\right) = ${resultTex}`,
      ),
    ],
  };
}

/** Fracción LaTeX que omite el denominador 1. */
function fr(n: string, d: string): string {
  return d === '1' ? n : `\\frac{${n}}{${d}}`;
}

/** `a - x^2` o `a + x^2` (sintaxis del motor simple) a LaTeX. */
function tex2(expr: string): string {
  const m = /^(\d+) ([-+]) x\^2$/.exec(expr);
  if (!m) return expr;
  return `${m[1]} ${m[2]} x^{2}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: inversa de una trigonométrica (arcsen(sen θ), …)               */
/* -------------------------------------------------------------------------- */

function inversaDeTrig(rng: Rng, level: Level): Problem {
  const inv = rng.pick(INVS);
  const pool = specials(level === 1 ? 1 : level === 2 ? 2 : 3, inv !== 'atan');
  const cand = pool.filter((t) => (level === 1 ? inRange(inv, t) : !inRange(inv, t)));
  const theta = rng.pick(cand);
  const res = invOfTrig(inv, theta);
  const base = BASE[inv];
  const aa = trigExact(base as 'sin' | 'cos' | 'tan', theta.n, theta.d);
  const inside = inRange(inv, theta);
  const thetaTex = fmt.pi(theta);
  const expr = `${INV_TEX[inv]}\\left(${OUT_TEX[base]}\\,${thetaTex.includes('frac') || theta.n < 0 ? `\\left(${thetaTex}\\right)` : thetaTex}\\right)`;
  const oracleExpr = `${inv}(${base}(${ex.pi(theta)}))`;
  const baseM = `$${OUT_TEX[base]}$`;

  const steps = [
    step(
      r`Para que $${SELF[inv]}$ sea igual a $\theta$, el ángulo debe estar en el rango de la inversa, $${RANGE_SHORT[inv]}$. Comprueba si $${thetaTex}$ está ahí.`,
      undefined,
      { prompt: r`¿$${thetaTex}$ está en el rango $${RANGE_SHORT[inv]}$?`, answer: ans.trueFalse(inside) },
    ),
  ];
  if (inside) {
    steps.push(
      step(
        r`Sí está. Entonces la inversa «deshace» a la función trigonométrica y devuelve el mismo ángulo.`,
        `${expr} = ${thetaTex}`,
      ),
      step(
        r`Comprobación: ${baseM} de $${thetaTex}$ es $${aa.latex}$, y el ángulo del rango con ese valor es justamente $${thetaTex}$.`,
        `${OUT_TEX[base]}\\left(${thetaTex}\\right) = ${aa.latex}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`No está, así que no se cancelan. Evalúa primero la función de adentro con valores exactos (usa el ángulo de referencia y el cuadrante).`,
        `${OUT_TEX[base]}\\left(${thetaTex}\\right) = ${aa.latex}`,
        { prompt: r`¿Cuánto vale $${OUT_TEX[base]}\left(${thetaTex}\right)$?`, answer: ans.exact(aa.expr) },
      ),
      step(
        r`Ahora evalúa la inversa en ese número: busca el ángulo que **sí está en el rango** $${RANGE_SHORT[inv]}$ y tiene ese valor.`,
        `${INV_TEX[inv]}\\left(${aa.latex}\\right) = ${fmt.pi(res)}`,
      ),
      step(
        r`Observa que el resultado $${fmt.pi(res)}$ no es $${thetaTex}$: es el ángulo equivalente que cae en el rango, con el mismo valor de ${baseM}, porque la función repite sus valores y la inversa elige uno solo.`,
      ),
    );
  }

  return {
    variant: 'inversa-de-trig',
    statement: r`Evalúa $${expr}$. Escribe el resultado en radianes, en forma exacta (con $\pi$).`,
    answer: ans.exact(ex.pi(res)),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`Revisa primero si $${thetaTex}$ está en el rango $${RANGE_SHORT[inv]}$ de la inversa. Si no, no puedes cancelar.`,
      r`Calcula el valor de adentro con valores exactos y después busca, dentro del rango de la inversa, el ángulo que tiene ese valor.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuándo se cancela?                                            */
/* -------------------------------------------------------------------------- */

function cuandoCancela(rng: Rng, level: Level): Problem {
  const inv = rng.pick(INVS);
  const pool = specials(level === 1 ? 1 : 2, inv !== 'atan');
  const ins = pool.filter((t) => inRange(inv, t));
  const outs = pool.filter((t) => !inRange(inv, t));
  const total = level === 1 ? 4 : 5;
  const nOk = rng.int(1, 3);
  const good = rng.pickN(ins, nOk);
  const bad = rng.pickN(outs, total - nOk);
  const all = rng.shuffle([...good.map((t) => ({ t, ok: true })), ...bad.map((t) => ({ t, ok: false }))]);
  const base = BASE[inv];
  const lhs = SELF[inv];
  const options = all.map((o) => `$\\theta = ${fmt.pi(o.t)}$`);
  const correct = all.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0);
  const firstBad = all.find((o) => !o.ok)!;
  const fbVal = invOfTrig(inv, firstBad.t);
  const fbA = trigExact(base as 'sin' | 'cos' | 'tan', firstBad.t.n, firstBad.t.d);
  const fbTex = fmt.pi(firstBad.t);

  return {
    variant: 'cuando-cancela',
    statement: r`Selecciona **todos** los valores de $\theta$ para los que $${lhs} = \theta$.`,
    answer: ans.multichoice(options, correct),
    seconds: 60,
    hints: [r`La inversa solo devuelve el mismo ángulo cuando este ya está en su rango: $${RANGE_SHORT[inv]}$.`],
    solution: [
      step(
        r`La inversa devuelve siempre un ángulo de su rango $${RANGE_SHORT[inv]}$. Por eso $${lhs} = \theta$ **solo** es cierto cuando $\theta$ ya está en ese rango.`,
        r`${lhs} = \theta \iff \theta \in ${RANGE_SHORT[inv]}`,
      ),
      step(
        r`Ejemplo con un ángulo que no está en el rango, $\theta = ${fbTex}$: primero se evalúa adentro y después la inversa entrega el ángulo equivalente del rango.`,
        r`${INV_TEX[inv]}\left(${OUT_TEX[base]}\,${firstBad.t.n < 0 || fbTex.includes('frac') ? `\\left(${fbTex}\\right)` : fbTex}\right) = ${INV_TEX[inv]}\left(${fbA.latex}\right) = ${fmt.pi(fbVal)} \neq ${fbTex}`,
        { prompt: r`¿Cuánto vale ese resultado, $${SELF[inv]}$, para $\theta = ${fbTex}$?`, answer: ans.exact(ex.pi(fbVal)) },
      ),
      step(
        r`Revisa cada opción:

${all
  .map((o) => {
    const t = fmt.pi(o.t);
    return o.ok ? `- $\\theta = ${t}$: está en $${RANGE_SHORT[inv]}$, así que **sí** se cumple.` : `- $\\theta = ${t}$: no está en el rango; el resultado es $${fmt.pi(invOfTrig(inv, o.t))}$, así que **no** se cumple.`;
  })
  .join('\n')}`,
      ),
      step(r`Las opciones correctas son las que están dentro del rango: ${all.filter((o) => o.ok).map((o) => `$\\theta = ${fmt.pi(o.t)}$`).join(', ')}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const VARIANTS = ['triangulo-numerico', 'algebraica', 'inversa-de-trig', 'cuando-cancela'] as const;
type Variant = (typeof VARIANTS)[number];

export default defineTopic({
  id: 'trig-funciones/composicion-inversas',

  lesson: {
    intro: r`Cuando una función trigonométrica se junta con una inversa pasa una de dos cosas. Si la inversa va adentro, como en $\sen(\arccos x)$, el ángulo es «desconocido» pero su razón no: un triángulo rectángulo da el resultado. Si la inversa va afuera, como en $\arcsen(\sen\theta)$, solo devuelve $\theta$ cuando $\theta$ está en su rango; si no, entrega el ángulo equivalente que sí cae ahí.`,

    visual: {
      text: r`En la primera figura, $\theta = \arccos\frac{3}{5}$ es el ángulo del triángulo: su coseno es \naranja{adyacente} sobre \azul{hipotenusa} $= \frac{\naranja{3}}{\azul{5}}$. Con Pitágoras el \verde{cateto opuesto} mide $4$, y entonces

$$\sen\left(\arccos\tfrac{3}{5}\right) = \frac{\verde{\text{opuesto}}}{\azul{\text{hipotenusa}}} = \frac{\verde{4}}{\azul{5}}$$

En la segunda figura la curva \azul{azul} es $y = \arcsen(\sen x)$ y la recta punteada es $y = x$. Solo coinciden entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$; fuera de ahí la \azul{azul} sube y baja como zigzag sin pasar de $\pm\frac{\pi}{2}$. El punto \rojo{rojo} muestra que $\arcsen\left(\sen\frac{5\pi}{6}\right) = \frac{\pi}{6}$, no $\frac{5\pi}{6}$.`,
      figures: [
        {
          figure: triFig('4', '3', '5'),
          caption: r`Para $\theta = \arccos\frac{3}{5}$: \naranja{adyacente $3$}, \azul{hipotenusa $5$} y, por Pitágoras, \verde{opuesto $4$}. Por eso $\sen\theta = \frac{4}{5}$.`,
        },
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-3.6, 3.6],
            piTicks: true,
            fns: [
              { expr: 'asin(sin(x))', color: 'azul', label: r`\arcsen(\sen x)` },
              { expr: 'x', color: 'gris', dashed: true },
            ],
            points: [
              { x: 'pi/6', y: 'pi/6', color: 'rojo' },
              { x: '5pi/6', y: 'pi/6', color: 'rojo', label: r`\left(\frac{5\pi}{6}, \frac{\pi}{6}\right)` },
            ],
            alt: 'Curva azul en zigzag entre menos pi medios y pi medios que coincide con la recta punteada y igual x solo cerca del origen. Un punto rojo marca la altura pi sextos en la abscisa cinco pi sextos.',
          }),
          caption: r`$\arcsen(\sen x)$ (\azul{azul}) coincide con $x$ solo en $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$. En $x = \frac{5\pi}{6}$ vale \rojo{$\frac{\pi}{6}$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que el arco coseno de tres quintos es un ángulo escondido. No sabes cuánto mide, pero sabes algo importante: su coseno es tres quintos. Dibuja un triángulo rectángulo con ese ángulo: el cateto de abajo mide tres y la hipotenusa mide cinco. Con Pitágoras, el otro cateto mide cuatro. Ahora cualquier razón es fácil: el seno es cuatro quintos. Esa es la técnica: seno de arco coseno se resuelve con un triángulo. Cuida el signo: si el número es negativo, piensa en qué cuadrante cae el ángulo según el rango de la inversa. ' +
        'Ahora el orden contrario: arco seno del seno de un ángulo. La inversa solo regresa el mismo ángulo si este cae dentro de su rango. Si no, regresa el ángulo del rango que tiene el mismo seno. Por ejemplo, el arco seno del seno de cinco pi sextos no es cinco pi sextos, sino pi sextos, porque los dos ángulos tienen seno un medio.',
      mnemonic: 'Inversa adentro: dibuja el triángulo. Inversa afuera: revisa el rango.',
      selfTalk: 'Explica con tus palabras por qué el arco seno del seno de cinco pi sextos da pi sextos y no cinco pi sextos, y cómo hallarías el seno del arco coseno de tres quintos.',
    },

    reading: {
      text: r`**Cancelaciones.** Para que la composición esté definida y se cancele:

- $\sen(\arcsen a) = a$ y $\cos(\arccos a) = a$ si $-1 \leq a \leq 1$; $\tan(\arctan a) = a$ para todo real $a$.
- $\arcsen(\sen\theta) = \theta$ si y solo si $-\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}$; $\arccos(\cos\theta) = \theta$ si y solo si $0 \leq \theta \leq \pi$; $\arctan(\tan\theta) = \theta$ si y solo si $-\frac{\pi}{2} < \theta < \frac{\pi}{2}$.

**Procedimiento A** (otra función trigonométrica de una inversa, como $\sen(\arccos a)$):

1. Sea $\theta$ el ángulo de la inversa; $\theta$ está en su rango y la razón vale $a$.
2. Dibuja un triángulo rectángulo de referencia con la razón $|a|$ y halla el lado faltante con Pitágoras.
3. Decide los signos según el cuadrante del rango: $\arcsen$ y $\arctan$ con $a<0$ dan cuarto cuadrante; $\arccos$ con $a<0$ da segundo cuadrante.
4. Calcula la razón pedida con los lados y los signos.

**Procedimiento B** (inversa de una función trigonométrica, como $\arcsen(\sen\theta)$): evalúa primero la función de adentro y después la inversa en ese número, eligiendo el ángulo **del rango**.

**Resultados algebraicos** (con el dominio indicado): $\sen(\arccos x) = \cos(\arcsen x) = \sqrt{1 - x^2}$ para $|x| \leq 1$; $\tan(\arcsen x) = \frac{x}{\sqrt{1 - x^2}}$ para $|x| < 1$; $\sen(\arctan x) = \frac{x}{\sqrt{1 + x^2}}$ y $\cos(\arctan x) = \frac{1}{\sqrt{1 + x^2}}$ para todo real $x$.

**Notas.** La raíz que sale de Pitágoras es siempre la positiva, porque representa la longitud de un lado; el signo del resultado lo decide el cuadrante del ángulo (y por eso aparece $x$ con su signo cuando la función es negativa en ese cuadrante).`,
      terms: [
        { term: 'Triángulo de referencia', def: r`Triángulo rectángulo cuyos lados representan la razón trigonométrica $|a|$; permite hallar las demás razones con Pitágoras.` },
        { term: 'Rango de la inversa', def: r`Conjunto de ángulos que la función inversa puede devolver: $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$ para $\arcsen$, $[0, \pi]$ para $\arccos$ y $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$ para $\arctan$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, el punto \azul{azul} es $(\theta, \arcsen(\sen\theta))$ y el punto \verde{verde} es el ángulo equivalente en el rango. 1) Mueve $\theta$ entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$ (aprox. entre $-1.57$ y $1.57$): ¿qué pasa con los dos puntos y con las lecturas? 2) Pon $\theta = 2$: **predice** el valor de $\arcsen(\sen\theta)$ antes de mirar la lectura y comprueba con $\pi - 2$. 3) Calcula otros ángulos con el mismo valor que $\theta = 2$ (uno es $\pi - 2$; busca uno negativo) y acércate a ellos con el deslizador: ¿qué relación tienen con $2$? 4) Haz una regla: ¿cómo se obtiene $\arcsen(\sen\theta)$ cuando $\frac{\pi}{2} < \theta < \frac{3\pi}{2}$?`,
      explore: {
        params: [{ name: 'a', label: r`\theta`, min: -6, max: 6, step: 0.25, value: 2 }],
        graph: graph({
          x: [-6.5, 6.5],
          y: [-3.6, 3.6],
          piTicks: true,
          fns: [
            { expr: 'asin(sin(x))', color: 'azul' },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          segments: [{ from: ['a', 'asin(sin(a))'], to: ['asin(sin(a))', 'asin(sin(a))'], color: 'gris', dashed: true }],
          points: [
            { x: 'a', y: 'asin(sin(a))', color: 'azul' },
            { x: 'asin(sin(a))', y: 'asin(sin(a))', color: 'verde' },
          ],
          alt: 'Curva azul en zigzag de arcoseno del seno de x y recta punteada y igual x. Un punto azul sobre el zigzag, con abscisa theta, y un punto verde sobre la recta con el ángulo equivalente del rango.',
        }),
        readouts: [
          { label: r`$\theta$`, expr: 'a', decimals: 2 },
          { label: r`$\sen\theta$`, expr: 'sin(a)', decimals: 3 },
          { label: r`$\arcsen(\sen\theta)$`, expr: 'asin(sin(a))', decimals: 3 },
        ],
        prompt: r`El punto \azul{azul} solo está sobre la recta cuando $\theta$ cae en $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$; fuera de ahí, el punto \verde{verde} es el ángulo del rango con el mismo seno.`,
      },
    },

    formulas: [
      r`\sen(\arccos x) = \cos(\arcsen x) = \sqrt{1 - x^2}`,
      r`\tan(\arcsen x) = \frac{x}{\sqrt{1 - x^2}}, \quad \sen(\arctan x) = \frac{x}{\sqrt{1 + x^2}}, \quad \cos(\arctan x) = \frac{1}{\sqrt{1 + x^2}}`,
      r`\arcsen(\sen\theta) = \theta \iff -\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}`,
      r`\arccos(\cos\theta) = \theta \iff 0 \leq \theta \leq \pi, \qquad \arctan(\tan\theta) = \theta \iff -\frac{\pi}{2} < \theta < \frac{\pi}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\arcsen\left(\sen\frac{5\pi}{6}\right) = \frac{5\pi}{6}$`,
        right: r`$\arcsen\left(\sen\frac{5\pi}{6}\right) = \arcsen\frac{1}{2} = \frac{\pi}{6}$`,
        why: r`La inversa y la función solo se cancelan si el ángulo está en el rango de la inversa. $\frac{5\pi}{6}$ no está en $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$: evalúa primero adentro y luego usa el rango.`,
      },
      {
        wrong: r`$\sen\left(\arccos\frac{3}{5}\right) = \frac{3}{5}$`,
        right: r`$\sen\left(\arccos\frac{3}{5}\right) = \frac{4}{5}$`,
        why: r`$\sen$ y $\arccos$ no son inversas entre sí (lo son $\sen$ y $\arcsen$). El $\frac{3}{5}$ es el coseno del ángulo; para el seno hace falta el otro cateto, que sale con Pitágoras.`,
      },
      {
        wrong: r`$\sen(\arccos x) = 1 - x^2$`,
        right: r`$\sen(\arccos x) = \sqrt{1 - x^2}$`,
        why: r`De $\sen^2\theta + \cos^2\theta = 1$ sale $\sen^2\theta = 1 - x^2$, así que falta la raíz. Y como $\theta = \arccos x$ está en $[0, \pi]$, el seno no es negativo: se toma la raíz positiva.`,
      },
    ],

    realWorld: r`Si un vector de longitud $5$ tiene componente horizontal $3$, su componente vertical es $4$ sin calcular el ángulo: es el triángulo de $\sen(\arccos\frac{3}{5})$. En ingeniería y gráficos se pasa de coordenadas a ángulos y de vuelta, cuidando siempre en qué rango devuelve el ángulo cada inversa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'algebraica':
        return algebraica(rng, level);
      case 'inversa-de-trig':
        return inversaDeTrig(rng, level);
      case 'cuando-cancela':
        return cuandoCancela(rng, level);
      default:
        return trianguloNumerico(rng, level);
    }
  },
});
