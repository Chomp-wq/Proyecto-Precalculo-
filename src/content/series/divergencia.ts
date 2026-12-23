/**
 * Prueba de la divergencia (del n-ésimo término) y propiedades de las series convergentes.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['prueba', 'propiedades', 'conclusion'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (n: number, d = 1): Frac => Frac.of(n, d);

const DIV_OPTS = [r`La serie diverge`, r`La prueba no es concluyente`, r`La serie converge`];
const THREE_OPTS = [r`Converge`, r`Diverge`, r`No se puede asegurar con esa información`];

/* -------------------------------------------------------------------------- */
/*  Variante 1: aplicar la prueba (límite del término general)                 */
/* -------------------------------------------------------------------------- */

interface LimitCase {
  tex: string;
  expr: string;
  limit: SimpleAnswer;
  /** El límite en LaTeX para la solución. */
  limTex: string;
  isZero: boolean;
  steps: SolutionStep[];
  hint: string;
}

/** Suma `c_0 + c_1/n + c_2/n^2 + ...` omitiendo los coeficientes nulos. */
function dividedTex(coefs: number[]): string {
  let out = '';
  coefs.forEach((c, k) => {
    if (c === 0) return;
    const body = k === 0 ? `${Math.abs(c)}` : r`\frac{${Math.abs(c)}}{n${k === 1 ? '' : `^{${k}}`}}`;
    if (out === '') out = `${c < 0 ? '-' : ''}${body}`;
    else out += ` ${c < 0 ? '-' : '+'} ${body}`;
  });
  return out;
}

/** `\frac{num}{den}`, o solo `num` si el denominador es 1. */
const fracTex = (num: string, den: string): string => (den === '1' ? num : r`\frac{${num}}{${den}}`);

function rationalCase(rng: Rng, level: Level): LimitCase {
  const shapes: [number, number][] = level === 1 ? [[1, 1], [2, 2], [1, 2], [2, 1]] : [[1, 1], [2, 2], [1, 2], [2, 1], [2, 3]];
  const [dn, dd] = rng.pick(shapes);
  const mk = (deg: number, positiveOnly: boolean): number[] => {
    const lead = rng.int(1, 6);
    const rest = Array.from({ length: deg }, () => (positiveOnly ? rng.int(0, 5) : rng.int(-5, 5)));
    return [lead, ...rest];
  };
  const numC = mk(dn, false);
  const denC = mk(dd, true);
  const top = Math.max(dn, dd);
  // Al dividir entre n^top, el coeficiente de n^j pasa a tener n^{top-j} abajo.
  const shift = (c: number[], deg: number): number[] => {
    const out = Array(top + 1).fill(0);
    c.forEach((v, idx) => {
      out[top - (deg - idx)] = v;
    });
    return out;
  };
  const nShift = shift(numC, dn);
  const dShift = shift(denC, dd);
  const numP = Poly.of(...numC);
  const denP = Poly.of(...denC);
  let limit: SimpleAnswer;
  let limTex: string;
  let isZero = false;
  let limStep: string;
  if (dn === dd) {
    const L = F(numC[0]!, denC[0]!);
    limit = ans.frac(L);
    limTex = fmt.num(L);
    limStep = r`El numerador tiende a $${numC[0]}$ y el denominador a $${denC[0]}$.`;
  } else if (dn < dd) {
    limit = ans.num(0);
    limTex = '0';
    isZero = true;
    limStep = r`El numerador tiende a $0$ y el denominador a $${denC[0]}$.`;
  } else {
    limit = ans.special('inf');
    limTex = r`\infty`;
    limStep = r`El numerador tiende a $${numC[0]}$ y el denominador tiende a $0$ por valores positivos, así que el cociente crece sin límite.`;
  }
  const dTop = (c: number[]): string => dividedTex(c);
  return {
    tex: r`\frac{${numP.toLatex('n')}}{${denP.toLatex('n')}}`,
    expr: `(${numP.toExpr('n')})/(${denP.toExpr('n')})`,
    limit,
    limTex,
    isZero,
    hint: r`Divide el numerador y el denominador entre la mayor potencia de $n$ que aparece.`,
    steps: [
      step(
        r`Divide el numerador y el denominador entre $${top === 1 ? 'n' : `n^{${top}}`}$, la mayor potencia de $n$ que aparece.`,
        r`a_n = ${fracTex(dTop(nShift), dTop(dShift))}`,
      ),
      step(limStep + r` Los términos con $n$ en el denominador tienden a $0$.`, r`\lim_{n \to \infty} a_n = ${limTex}`, {
        prompt: r`¿Cuánto vale $\lim_{n \to \infty} \frac{1}{n}$?`,
        answer: ans.num(0),
      }),
    ],
  };
}

function special(rng: Rng, level: Level): LimitCase {
  const pools: Record<number, string[]> = {
    1: ['uno-sobre-n', 'n-sobre-cuadrado', 'dos-n'],
    2: ['euler', 'seno', 'arctan', 'exp-cero', 'ln-sobre-n', 'cos', 'raiz-inv'],
    3: ['euler2', 'raiz-n', 'conjugado', 'seno', 'arctan', 'ln-ratio', 'euler'],
  };
  const kind = rng.pick(pools[level]!);
  switch (kind) {
    case 'uno-sobre-n':
      return {
        tex: r`\frac{1}{n}`, expr: '1/n', limit: ans.num(0), limTex: '0', isZero: true,
        hint: r`Mira a dónde tiende $\frac{1}{n}$ cuando $n$ crece.`,
        steps: [step(r`Cuando $n$ crece, $\frac{1}{n}$ se hace tan pequeño como quieras.`, r`\lim_{n \to \infty} \frac{1}{n} = 0`)],
      };
    case 'n-sobre-cuadrado': {
      const k = rng.int(1, 4);
      return {
        tex: r`\frac{${k === 1 ? '' : k}n}{n^{2} + 1}`, expr: `${k}*n/(n^2+1)`, limit: ans.num(0), limTex: '0', isZero: true,
        hint: r`Divide entre $n^{2}$, la mayor potencia que aparece.`,
        steps: [
          step(r`El denominador tiene mayor grado que el numerador. Divide ambos entre $n^{2}$.`, r`a_n = \frac{\frac{${k}}{n}}{1 + \frac{1}{n^{2}}}`),
          step(r`Los términos con $n$ abajo tienden a $0$: el numerador tiende a $0$ y el denominador a $1$.`, r`\lim_{n \to \infty} a_n = 0`),
        ],
      };
    }
    case 'dos-n': {
      const b = rng.int(2, 4);
      const c = rng.int(1, 5);
      const a = rng.int(1, 4);
      // a·b^n / (b^n + c) → a
      return {
        tex: r`\frac{${a === 1 ? '' : r`${a}\cdot `}${b}^{n}}{${b}^{n} + ${c}}`,
        expr: `${a}*${b}^n/(${b}^n+${c})`,
        limit: ans.num(a),
        limTex: `${a}`,
        isZero: false,
        hint: r`Divide el numerador y el denominador entre $${b}^{n}$.`,
        steps: [
          step(r`Divide el numerador y el denominador entre $${b}^{n}$, el término que domina.`, r`a_n = \frac{${a}}{1 + \frac{${c}}{${b}^{n}}}`),
          step(r`Como $${b} > 1$, $\frac{${c}}{${b}^{n}} \to 0$.`, r`\lim_{n \to \infty} a_n = \frac{${a}}{1 + 0} = ${a}`),
        ],
      };
    }
    case 'euler': {
      const k = rng.pick([1, 2, 3, -1, -2]);
      const E = k === 1 ? 'e' : `e^(${k})`;
      return {
        tex: r`\left(1 ${k < 0 ? '-' : '+'} \frac{${Math.abs(k)}}{n}\right)^{n}`,
        expr: `(1 + (${k})/n)^n`,
        limit: ans.exact(E),
        limTex: k === 1 ? 'e' : `e^{${k}}`,
        isZero: false,
        hint: r`Recuerda el límite notable $\left(1 + \frac{k}{n}\right)^{n} \to e^{k}$.`,
        steps: [
          step(r`Es el límite notable $\lim_{n \to \infty} \left(1 + \frac{k}{n}\right)^{n} = e^{k}$ con $k = ${k}$.`, r`\lim_{n \to \infty} a_n = ${k === 1 ? 'e' : `e^{${k}}`}`),
        ],
      };
    }
    case 'euler2': {
      const k = rng.pick([1, 2, 3]);
      const m = rng.pick([2, 3]);
      return {
        tex: r`\left(1 + \frac{${k}}{n}\right)^{${m}n}`,
        expr: `(1 + ${k}/n)^(${m}*n)`,
        limit: ans.exact(`e^(${k * m})`),
        limTex: `e^{${k * m}}`,
        isZero: false,
        hint: r`Escribe $\left(1 + \frac{${k}}{n}\right)^{${m}n} = \left[\left(1 + \frac{${k}}{n}\right)^{n}\right]^{${m}}$.`,
        steps: [
          step(
            r`Separa el exponente: $\left(1 + \frac{${k}}{n}\right)^{${m}n} = \left[\left(1 + \frac{${k}}{n}\right)^{n}\right]^{${m}}$. El corchete tiende a $${k === 1 ? 'e' : `e^{${k}}`}$.`,
            k === 1 ? r`\lim_{n \to \infty} a_n = e^{${m}}` : r`\lim_{n \to \infty} a_n = \left(e^{${k}}\right)^{${m}} = e^{${k * m}}`,
          ),
        ],
      };
    }
    case 'seno': {
      const k = rng.int(2, 5);
      return {
        tex: r`n \, \sen\left(\frac{${k}}{n}\right)`,
        expr: `n*sin(${k}/n)`,
        limit: ans.num(k),
        limTex: `${k}`,
        isZero: false,
        hint: r`Haz $u = \frac{${k}}{n}$: $n = \frac{${k}}{u}$ y $u \to 0$. Usa $\frac{\sen u}{u} \to 1$.`,
        steps: [
          step(
            r`Con $u = \frac{${k}}{n}$ (tiende a $0$) se tiene $n = \frac{${k}}{u}$, así que $a_n = ${k} \cdot \frac{\sen u}{u}$.`,
            r`a_n = ${k} \cdot \frac{\sen u}{u}`,
          ),
          step(r`Usa el límite notable $\frac{\sen u}{u} \to 1$ cuando $u \to 0$.`, r`\lim_{n \to \infty} a_n = ${k} \cdot 1 = ${k}`),
        ],
      };
    }
    case 'arctan': {
      const k = rng.int(1, 3);
      return {
        tex: r`${k === 1 ? '' : k}\arctan n`,
        expr: `${k}*atan(n)`,
        limit: ans.exact(k === 1 ? 'pi/2' : k === 2 ? 'pi' : `${k}*pi/2`),
        limTex: k === 1 ? r`\frac{\pi}{2}` : k === 2 ? r`\pi` : r`\frac{${k}\pi}{2}`,
        isZero: false,
        hint: r`La arcotangente tiene una asíntota horizontal: ¿a qué altura queda?`,
        steps: [
          step(r`$\arctan n$ tiende a la asíntota horizontal $\frac{\pi}{2}$ cuando $n \to \infty$.`, k === 1 ? r`\lim_{n \to \infty} a_n = \frac{\pi}{2}` : k === 2 ? r`\lim_{n \to \infty} a_n = 2\cdot\frac{\pi}{2} = \pi` : r`\lim_{n \to \infty} a_n = ${k}\cdot\frac{\pi}{2} = \frac{${k}\pi}{2}`),
        ],
      };
    }
    case 'exp-cero':
      return {
        tex: r`\frac{n}{e^{n}}`, expr: 'n/exp(n)', limit: ans.num(0), limTex: '0', isZero: true,
        hint: r`La exponencial crece más rápido que cualquier potencia. Puedes usar L'Hôpital.`,
        steps: [
          step(r`Es una forma $\frac{\infty}{\infty}$. Aplica L'Hôpital (derivando en $x$ y regresando a $n$).`, r`\lim_{x \to \infty} \frac{x}{e^{x}} = \lim_{x \to \infty} \frac{1}{e^{x}} = 0`),
        ],
      };
    case 'ln-sobre-n':
      return {
        tex: r`\frac{\ln n}{n}`, expr: 'ln(n)/n', limit: ans.num(0), limTex: '0', isZero: true,
        hint: r`Es una forma $\frac{\infty}{\infty}$: usa L'Hôpital.`,
        steps: [step(r`Es una forma $\frac{\infty}{\infty}$. Aplica L'Hôpital.`, r`\lim_{x \to \infty} \frac{\ln x}{x} = \lim_{x \to \infty} \frac{1}{x} = 0`)],
      };
    case 'cos':
      return {
        tex: r`\cos\left(\frac{1}{n}\right)`, expr: 'cos(1/n)', limit: ans.num(1), limTex: '1', isZero: false,
        hint: r`Cuando $n \to \infty$, el argumento $\frac{1}{n}$ tiende a $0$ y el coseno es continuo.`,
        steps: [step(r`Como $\frac{1}{n} \to 0$ y el coseno es continuo, $\cos\frac{1}{n} \to \cos 0$.`, r`\lim_{n \to \infty} a_n = \cos 0 = 1`)],
      };
    case 'raiz-inv':
      return {
        tex: r`\frac{1}{\sqrt{n}}`, expr: '1/sqrt(n)', limit: ans.num(0), limTex: '0', isZero: true,
        hint: r`El denominador crece sin límite.`,
        steps: [step(r`Cuando $n$ crece, $\sqrt{n}$ crece sin límite y su inverso tiende a $0$.`, r`\lim_{n \to \infty} \frac{1}{\sqrt{n}} = 0`)],
      };
    case 'raiz-n':
      return {
        tex: r`\sqrt[n]{n}`, expr: 'n^(1/n)', limit: ans.num(1), limTex: '1', isZero: false,
        hint: r`Toma logaritmo: $\ln a_n = \frac{\ln n}{n}$.`,
        steps: [
          step(r`Toma logaritmo natural: $\ln a_n = \frac{\ln n}{n}$, que tiende a $0$ (L'Hôpital).`, r`\ln a_n = \frac{\ln n}{n} \to 0`),
          step(r`Si $\ln a_n \to 0$, entonces $a_n = e^{\ln a_n} \to e^{0}$.`, r`\lim_{n \to \infty} a_n = e^{0} = 1`),
        ],
      };
    case 'conjugado': {
      const b = rng.int(1, 4);
      return {
        tex: r`\sqrt{n^{2} + ${2 * b}n} - n`,
        expr: `sqrt(n^2 + ${2 * b}*n) - n`,
        limit: ans.num(b),
        limTex: `${b}`,
        isZero: false,
        hint: r`Multiplica y divide por el conjugado $\sqrt{n^{2} + ${2 * b}n} + n$.`,
        steps: [
          step(
            r`Es una forma $\infty - \infty$. Multiplica y divide por el conjugado.`,
            r`a_n = \frac{(n^{2} + ${2 * b}n) - n^{2}}{\sqrt{n^{2} + ${2 * b}n} + n} = \frac{${2 * b}n}{\sqrt{n^{2} + ${2 * b}n} + n}`,
          ),
          step(
            r`Divide arriba y abajo entre $n$ (con $\sqrt{n^{2}} = n$ para $n > 0$).`,
            r`a_n = \frac{${2 * b}}{\sqrt{1 + \frac{${2 * b}}{n}} + 1} \to \frac{${2 * b}}{1 + 1} = ${b}`,
          ),
        ],
      };
    }
    default: {
      // ln-ratio
      const a = rng.int(2, 4);
      return {
        tex: r`\frac{\ln(${a}n)}{\ln(${a}n + 1)}`,
        expr: `ln(${a}*n)/ln(${a}*n + 1)`,
        limit: ans.num(1),
        limTex: '1',
        isZero: false,
        hint: r`Escribe $\ln(${a}n + 1) = \ln(${a}n) + \ln\left(1 + \frac{1}{${a}n}\right)$.`,
        steps: [
          step(
            r`Escribe el denominador como $\ln(${a}n + 1) = \ln(${a}n) + \ln\left(1 + \frac{1}{${a}n}\right)$ y divide arriba y abajo entre $\ln(${a}n)$.`,
            r`a_n = \frac{1}{1 + \frac{\ln\left(1 + \frac{1}{${a}n}\right)}{\ln(${a}n)}}`,
          ),
          step(r`Cuando $n \to \infty$, $\ln\left(1 + \frac{1}{${a}n}\right) \to 0$ y $\ln(${a}n) \to \infty$, así que el cociente tiende a $0$.`, r`\lim_{n \to \infty} a_n = \frac{1}{1 + 0} = 1`),
        ],
      };
    }
  }
}

function prueba(rng: Rng, level: Level): Problem {
  const c = rng.bool(level === 1 ? 0.7 : 0.35) ? rationalCase(rng, level) : special(rng, level);
  const conclusionIdx = c.isZero ? 1 : 0;
  const conclusionStep = c.isZero
    ? step(
        r`El límite es $0$, así que la prueba de la divergencia **no concluye nada**: la serie podría converger (como $\sum \frac{1}{n^{2}}$) o divergir (como $\sum \frac{1}{n}$). Para decidir hace falta otro criterio.`,
        r`\lim_{n \to \infty} a_n = 0 \;\Rightarrow\; \text{la prueba no es concluyente}`,
      )
    : step(
        r`El límite no es $0$ (${c.limTex === r`\infty` ? 'es infinito' : 'vale ' + '$' + c.limTex + '$'}), así que los términos no se hacen pequeños y la suma no puede estabilizarse: por la prueba de la divergencia, la serie **diverge**.`,
        r`\lim_{n \to \infty} a_n \ne 0 \;\Rightarrow\; \sum a_n \text{ diverge}`,
      );
  return {
    variant: 'prueba',
    statement: r`Aplica la prueba de la divergencia a la serie $\displaystyle\sum_{n=1}^{\infty} ${c.tex}$: calcula $\lim_{n \to \infty} a_n$ (si es infinito, escribe «inf») y concluye.`,
    answer: ans.multi([
      [r`$\lim_{n \to \infty} a_n$`, c.limit],
      [r`Conclusión`, ans.choice(DIV_OPTS, conclusionIdx, { fixedOrder: true })],
    ]),
    oracle: { kind: 'limit', f: c.expr, var: 'n', at: 'inf', part: 0 },
    seconds: level === 1 ? 90 : 150,
    hints: [
      c.hint,
      r`Prueba de la divergencia: si $\lim a_n \ne 0$ (o no existe), la serie diverge. Si $\lim a_n = 0$, no se puede concluir nada.`,
    ],
    solution: [...c.steps, conclusionStep],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: propiedades (suma, múltiplo, corrimiento de índice)            */
/* -------------------------------------------------------------------------- */

/** Número entre paréntesis si es negativo. */
const par = (x: Frac): string => (x.sign() < 0 ? r`\left(${fmt.num(x)}\right)` : fmt.num(x));

const frac = (rng: Rng, lo: number, hi: number): Frac => {
  const d = rng.int(2, 7);
  let n = rng.intNZ(lo, hi);
  while (Frac.of(n, d).isInt()) n = rng.intNZ(lo, hi);
  return F(n, d);
};

function propiedades(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const A = rng.bool() ? frac(rng, -9, 9) : F(rng.intNZ(-8, 8));
    const B = rng.bool() ? frac(rng, -9, 9) : F(rng.intNZ(-8, 8));
    const p = rng.int(2, 5);
    const q = rng.intNZ(-4, 4);
    const S = A.mul(p).add(B.mul(q));
    const qTex = q < 0 ? `- ${-q === 1 ? '' : -q}` : `+ ${q === 1 ? '' : q}`;
    return {
      variant: 'propiedades',
      statement: r`Las series $\displaystyle\sum_{n=1}^{\infty} a_n = ${fmt.num(A)}$ y $\displaystyle\sum_{n=1}^{\infty} b_n = ${fmt.num(B)}$ convergen. Calcula $\displaystyle\sum_{n=1}^{\infty} \left(${p}a_n ${qTex}b_n\right)$.`,
      answer: ans.frac(S),
      oracle: { kind: 'value', expr: `${p}*(${A.toExpr()}) + (${q})*(${B.toExpr()})` },
      seconds: 80,
      hints: [r`Si $\sum a_n$ y $\sum b_n$ convergen, entonces $\sum (p\,a_n + q\,b_n) = p\sum a_n + q\sum b_n$.`],
      solution: [
        step(
          r`Como las dos series convergen, puedes separar la suma y sacar las constantes.`,
          r`\sum \left(${p}a_n ${qTex}b_n\right) = ${p}\sum a_n ${qTex}\sum b_n`,
        ),
        step(r`Sustituye los valores y calcula.`, r`${p}\cdot ${par(A)} ${q < 0 ? '-' : '+'} ${Math.abs(q) === 1 ? '' : `${Math.abs(q)}\\cdot `}${par(B)} = ${fmt.num(S)}`, {
          prompt: r`¿Cuánto vale $${p}\cdot ${par(A)}$?`,
          answer: ans.frac(A.mul(p)),
        }),
      ],
    };
  }
  if (level === 2) {
    const A = rng.bool() ? frac(rng, -9, 9) : F(rng.intNZ(-8, 8));
    const m = rng.int(2, 3);
    // Σ_{n=1}^∞ a_n = A, a_1.. a_{m-1} dados → Σ_{n=m}^∞ a_n = A − (a_1+…+a_{m-1})
    const firsts = Array.from({ length: m - 1 }, (_, j) => F(rng.int(1, 6), rng.int(1, 3)).add(j));
    const head = firsts.reduce((s, x) => s.add(x), F(0));
    const tail = A.sub(head);
    const c = rng.int(2, 4);
    const S = tail.mul(c);
    const list = firsts.map((x, j) => `a_{${j + 1}} = ${fmt.num(x)}`).join(r`,\; `);
    return {
      variant: 'propiedades',
      statement: r`Se sabe que $\displaystyle\sum_{n=1}^{\infty} a_n = ${fmt.num(A)}$ y que $${list}$. Calcula $\displaystyle\sum_{n=${m}}^{\infty} ${c}a_n$.`,
      answer: ans.frac(S),
      oracle: { kind: 'value', expr: `${c}*((${A.toExpr()}) - (${head.toExpr()}))` },
      seconds: 120,
      hints: [
        r`La suma desde $n = 1$ es la suma desde $n = ${m}$ más los primeros ${m - 1} ${m - 1 === 1 ? 'término' : 'términos'}.`,
        r`Quitar términos de una serie convergente no cambia que converja: solo cambia su suma.`,
      ],
      solution: [
        step(
          r`Separa los primeros ${m - 1} ${m - 1 === 1 ? 'término' : 'términos'}: $\sum_{n=1}^{\infty} a_n = ${firsts.map((_, j) => `a_{${j + 1}}`).join(' + ')} + \sum_{n=${m}}^{\infty} a_n$.`,
          r`\sum_{n=${m}}^{\infty} a_n = ${fmt.num(A)} - ${firsts.length === 1 ? fmt.num(firsts[0]!) : `\\left(${firsts.map((x) => fmt.num(x)).join(' + ')}\\right)`} = ${fmt.num(tail)}`,
          { prompt: r`¿Cuánto vale $\sum_{n=${m}}^{\infty} a_n$?`, answer: ans.frac(tail) },
        ),
        step(r`La serie desde $n = ${m}$ converge, así que puedes sacar la constante $${c}$.`, r`\sum_{n=${m}}^{\infty} ${c}a_n = ${c}\cdot ${par(tail)} = ${fmt.num(S)}`),
      ],
    };
  }
  // nivel 3: combinación de una geométrica y una telescópica
  const g = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const);
  const p = rng.int(1, 4);
  const q = rng.int(1, 4);
  const sgn = rng.bool() ? 1 : -1;
  // Σ_{n=1}^∞ [ p·(g0/g1)^n  + sgn·q/(n(n+1)) ]
  const geom = F(g[0], g[1]).div(F(1).sub(F(g[0], g[1]))).mul(p);
  const tele = F(sgn * q);
  const S = geom.add(tele);
  const geomTex = r`${p === 1 ? '' : p}\left(\frac{${g[0]}}{${g[1]}}\right)^{n}`;
  const teleTex = r`\frac{${q}}{n(n+1)}`;
  return {
    variant: 'propiedades',
    statement: r`Calcula $\displaystyle\sum_{n=1}^{\infty} \left(${geomTex} ${sgn < 0 ? '-' : '+'} ${teleTex}\right)$ separándola en dos series convergentes. Escribe la respuesta como entero o fracción simplificada.`,
    answer: ans.frac(S),
    oracle: { kind: 'sum', term: `${p}*(${g[0]}/${g[1]})^n + (${sgn * q})/(n*(n+1))`, from: 1, to: 'inf' },
    seconds: 150,
    hints: [
      r`Si las dos series convergen, la suma de la serie es la suma de las sumas. Una es geométrica y la otra, telescópica.`,
      r`Para la telescópica usa $\frac{1}{n(n+1)} = \frac{1}{n} - \frac{1}{n+1}$.`,
    ],
    solution: [
      step(
        r`Cada parte es una serie convergente (geométrica con $|r| < 1$ y telescópica), así que puedes sumarlas por separado.`,
        r`\sum \left(${geomTex} ${sgn < 0 ? '-' : '+'} ${teleTex}\right) = ${p === 1 ? '' : p}\sum \left(\frac{${g[0]}}{${g[1]}}\right)^{n} ${sgn < 0 ? '-' : '+'} ${q === 1 ? '' : q}\sum \frac{1}{n(n+1)}`,
      ),
      step(
        r`Geométrica desde $n = 1$: primer término $\frac{${g[0]}}{${g[1]}}$ y razón $\frac{${g[0]}}{${g[1]}}$, así que vale $\frac{r}{1 - r}$.`,
        r`\sum_{n=1}^{\infty} \left(\frac{${g[0]}}{${g[1]}}\right)^{n} = ${fmt.num(F(g[0], g[1]).div(F(1).sub(F(g[0], g[1]))))}`,
        { prompt: r`¿Cuánto vale $1 - \frac{${g[0]}}{${g[1]}}$?`, answer: ans.frac(F(1).sub(F(g[0], g[1]))) },
      ),
      step(
        r`Telescópica: $S_N = 1 - \frac{1}{N+1} \to 1$.`,
        r`\sum_{n=1}^{\infty} \frac{1}{n(n+1)} = 1`,
      ),
      step(
        r`Combina con sus coeficientes.`,
        r`S = ${p}\cdot ${fmt.num(F(g[0], g[1]).div(F(1).sub(F(g[0], g[1]))))} ${sgn < 0 ? '-' : '+'} ${q === 1 ? '1' : `${q}\\cdot 1`} = ${fmt.num(S)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿qué se puede concluir?                                        */
/* -------------------------------------------------------------------------- */

interface Scenario {
  statement: string;
  idx: number;
  steps: SolutionStep[];
  hint: string;
}

function scenario(rng: Rng, level: Level): Scenario {
  const kinds = level === 1 ? ['lim-pos', 'lim-cero', 'lim-inf', 'no-existe'] : level === 2 ? ['conv-div', 'conv-conv', 'div-const', 'lim-pos'] : ['div-div', 'conv-div', 'conv-conv', 'div-div', 'lim-cero'];
  const kind = rng.pick(kinds);
  const L = F(rng.int(1, 7), rng.int(1, 4));
  const Ls = fmt.num(L);
  const c = rng.int(2, 6);
  switch (kind) {
    case 'lim-pos':
      return {
        statement: r`Se sabe que $\displaystyle\lim_{n \to \infty} a_n = ${Ls}$. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} a_n$?`,
        idx: 1,
        hint: r`Compara el límite con $0$.`,
        steps: [step(r`El límite de los términos es $${Ls} \ne 0$. Por la prueba de la divergencia, la serie **diverge**.`, r`\lim_{n \to \infty} a_n = ${Ls} \ne 0 \;\Rightarrow\; \sum a_n \text{ diverge}`)],
      };
    case 'lim-cero':
      return {
        statement: r`Se sabe que $\displaystyle\lim_{n \to \infty} a_n = 0$. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} a_n$?`,
        idx: 2,
        hint: r`Piensa en $a_n = \frac{1}{n}$ y en $a_n = \frac{1}{n^{2}}$: los dos tienden a $0$.`,
        steps: [
          step(
            r`Que los términos tiendan a $0$ es una condición **necesaria** para converger, pero no suficiente. Hay series con $a_n \to 0$ que convergen (por ejemplo $\sum \frac{1}{n^{2}}$) y otras que divergen (por ejemplo $\sum \frac{1}{n}$).`,
            r`a_n \to 0 \;\not\Rightarrow\; \sum a_n \text{ converge}`,
          ),
          step(r`Con esa información sola no se puede asegurar nada.`),
        ],
      };
    case 'lim-inf':
      return {
        statement: r`Se sabe que $\displaystyle\lim_{n \to \infty} a_n = \infty$. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} a_n$?`,
        idx: 1,
        hint: r`Compara el límite con $0$.`,
        steps: [step(r`Los términos crecen sin límite, así que su límite no es $0$. Por la prueba de la divergencia, la serie **diverge**.`)],
      };
    case 'no-existe':
      return {
        statement: r`El término general es $a_n = (-1)^{n}\,\dfrac{n}{n+1}$. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} a_n$?`,
        idx: 1,
        hint: r`Mira los valores de $a_n$ para $n$ par y para $n$ impar.`,
        steps: [
          step(
            r`Para $n$ par, $a_n = \frac{n}{n+1} \to 1$; para $n$ impar, $a_n = -\frac{n}{n+1} \to -1$. Los términos se acercan a dos valores distintos: el límite no existe.`,
            r`\lim_{n \to \infty} a_n \text{ no existe}`,
          ),
          step(r`Si el límite no es $0$ (o no existe), la prueba de la divergencia dice que la serie **diverge**.`),
        ],
      };
    case 'conv-div':
      return {
        statement: r`$\displaystyle\sum_{n=1}^{\infty} a_n$ converge y $\displaystyle\sum_{n=1}^{\infty} b_n$ diverge. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} (a_n + b_n)$?`,
        idx: 1,
        hint: r`Si $\sum (a_n + b_n)$ convergiera, ¿qué pasaría con $\sum b_n = \sum \left[(a_n + b_n) - a_n\right]$?`,
        steps: [
          step(
            r`Por contradicción: si $\sum (a_n + b_n)$ convergiera, entonces $\sum b_n = \sum (a_n + b_n) - \sum a_n$ sería diferencia de dos series convergentes y convergería. Pero $\sum b_n$ diverge.`,
            r`\text{converge} + \text{diverge} = \text{diverge}`,
          ),
          step(r`Por tanto la serie suma **diverge**.`),
        ],
      };
    case 'conv-conv':
      return {
        statement: r`$\displaystyle\sum_{n=1}^{\infty} a_n$ y $\displaystyle\sum_{n=1}^{\infty} b_n$ convergen. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} (${c}a_n - b_n)$?`,
        idx: 0,
        hint: r`Las series convergentes se pueden sumar, restar y multiplicar por constantes.`,
        steps: [step(r`La suma o diferencia de series convergentes y los múltiplos constantes también convergen: $\sum (${c}a_n - b_n) = ${c}\sum a_n - \sum b_n$. La serie **converge**.`)],
      };
    case 'div-const':
      return {
        statement: r`$\displaystyle\sum_{n=1}^{\infty} a_n$ diverge. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} ${c}a_n$?`,
        idx: 1,
        hint: r`Si $\sum ${c}a_n$ convergiera, ¿qué le pasaría a $\sum a_n = \frac{1}{${c}}\sum ${c}a_n$?`,
        steps: [step(r`Si $\sum ${c}a_n$ convergiera, entonces $\sum a_n = \frac{1}{${c}} \sum ${c}a_n$ también convergería, contra lo que se sabe. Así que $\sum ${c}a_n$ **diverge**.`)],
      };
    default: // div-div
      return {
        statement: r`$\displaystyle\sum_{n=1}^{\infty} a_n$ y $\displaystyle\sum_{n=1}^{\infty} b_n$ divergen. ¿Qué puedes asegurar sobre $\displaystyle\sum_{n=1}^{\infty} (a_n - b_n)$?`,
        idx: 2,
        hint: r`Prueba con $a_n = b_n = 1$ y con $a_n = 2$, $b_n = 1$.`,
        steps: [
          step(
            r`Con $a_n = b_n = 1$ las dos series divergen, pero $\sum (a_n - b_n) = \sum 0 = 0$ **converge**.`,
            r`a_n = b_n = 1 \;\Rightarrow\; \sum (a_n - b_n) = 0`,
          ),
          step(
            r`Con $a_n = 2$ y $b_n = 1$ las dos divergen y $\sum (a_n - b_n) = \sum 1$ **diverge**. Como ambos casos son posibles, no se puede asegurar nada.`,
          ),
        ],
      };
  }
}

function conclusion(rng: Rng, level: Level): Problem {
  const s = scenario(rng, level);
  return {
    variant: 'conclusion',
    statement: s.statement,
    answer: ans.choice(THREE_OPTS, s.idx, { fixedOrder: true }),
    seconds: 70,
    hints: [s.hint],
    solution: s.steps.length >= 2 ? s.steps : [...s.steps, step(r`Respuesta: **${THREE_OPTS[s.idx]!.replace(/^./, (ch) => ch.toLowerCase())}**.`)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const TERM_POINTS = Array.from({ length: 14 }, (_, i) => ({ x: i + 1, y: `${i + 1}/(2*${i + 1} + 1)`, color: 'azul' as const }));
const HARM_POINTS = Array.from({ length: 14 }, (_, i) => ({ x: i + 1, y: `1/${i + 1}`, color: 'rojo' as const }));
const EXPLORE_POINTS = Array.from({ length: 15 }, (_, i) => ({ x: i + 1, y: `L + k/${i + 1}`, color: 'azul' as const }));

export default defineTopic({
  id: 'series/divergencia',

  lesson: {
    intro: r`Para que una serie $\sum a_n$ converja, sus términos tienen que hacerse cada vez más pequeños: si siguieran midiendo algo fijo, sumarías ese tamaño una y otra vez y el total crecería sin parar. Eso es la **prueba de la divergencia**: si $\lim a_n \ne 0$ (o no existe), la serie diverge. Cuidado: si $\lim a_n = 0$, la prueba **no** concluye nada.`,

    visual: {
      text: r`Los puntos \azul{azules} son los términos $a_n = \frac{n}{2n+1}$ y se acercan a \verde{$\frac{1}{2}$}, no a $0$. Después de muchos términos cada uno aporta casi \verde{$\frac{1}{2}$}, así que $S_N$ crece como $\frac{N}{2}$: la serie diverge.

$$\lim_{n \to \infty} a_n \ne 0 \;\Longrightarrow\; \sum a_n \text{ diverge}$$

En cambio, los puntos \rojo{rojos} son $\frac{1}{n}$: tienden a $0$ y aun así la serie armónica $\sum \frac{1}{n}$ diverge (lo verás con la prueba de la integral). Que los términos tiendan a $0$ **no basta**.`,
      figures: [
        {
          figure: graph({
            x: [0, 15],
            y: [0, 0.8],
            points: TERM_POINTS,
            hlines: [{ at: 0.5, color: 'verde', label: r`L = 1/2` }],
            xLabel: 'n',
            alt: 'Catorce puntos azules, los términos n entre dos n más uno, que suben y se acercan a una recta verde horizontal en un medio, lejos del cero.',
          }),
          caption: r`Los términos \azul{$a_n$} tienden a \verde{$\frac{1}{2}$}: la serie diverge.`,
        },
        {
          figure: graph({
            x: [0, 15],
            y: [0, 1.1],
            points: HARM_POINTS,
            hlines: [{ at: 0, color: 'gris', label: '0' }],
            xLabel: 'n',
            alt: 'Catorce puntos rojos, los términos uno entre n, que bajan y se acercan al cero.',
          }),
          caption: r`Los términos \rojo{$\frac{1}{n}$} tienden a $0$, y aun así $\sum \frac{1}{n}$ diverge: la prueba no concluye.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que vas sumando números sin parar. Si cada número que sumas es siempre más o menos igual a un valor que no es cero, por ejemplo casi un medio, entonces tu total sigue creciendo y creciendo, sin acercarse a ningún tope. Esa es la idea de la prueba de la divergencia. ' +
        'Dicho con calma: si los términos de la serie no se acercan a cero, la serie diverge. Y tampoco hay que fijarse solo en que el límite sea distinto de cero; si el límite ni siquiera existe, porque los términos oscilan, también diverge. ' +
        'Ahora la advertencia más importante. Si los términos sí se acercan a cero, la prueba se queda callada: la serie podría converger o divergir. El ejemplo clásico es la serie armónica: sumas uno, más un medio, más un tercio, y así. Los términos tienden a cero y, aun así, la suma crece sin límite. ' +
        'Por eso, primero calculas el límite del término general. Si no es cero, terminaste. Si es cero, necesitas otra prueba.',
      mnemonic: 'Límite distinto de cero: diverge. Límite igual a cero: la prueba no dice nada.',
      selfTalk: '¿A dónde se acerca el término general? Si no es a cero, la serie diverge. Si es a cero, no concluyo nada y busco otro criterio.',
    },

    reading: {
      text: r`**Teorema (condición necesaria).** Si $\sum_{n=1}^{\infty} a_n$ converge, entonces $\lim_{n \to \infty} a_n = 0$.

*Justificación.* Si $S_N \to S$, entonces $a_N = S_N - S_{N-1} \to S - S = 0$.

**Prueba de la divergencia (contrarrecíproco).** Si $\lim a_n \ne 0$ o no existe, entonces $\sum a_n$ diverge. **Si $\lim a_n = 0$, la prueba no es concluyente**: por ejemplo $\sum \frac{1}{n}$ diverge y $\sum \frac{1}{n^{2}}$ converge, y ambas tienen $a_n \to 0$.

**Propiedades de las series convergentes.** Si $\sum a_n = A$ y $\sum b_n = B$ convergen y $c$ es constante:

- $\sum (a_n + b_n) = A + B$ y $\sum (a_n - b_n) = A - B$.
- $\sum c\,a_n = c\,A$.
- Quitar o añadir una cantidad finita de términos no cambia si converge, solo su suma.
- Si $\sum a_n$ converge y $\sum b_n$ diverge, $\sum (a_n + b_n)$ diverge. Si $c \ne 0$ y $\sum a_n$ diverge, $\sum c\,a_n$ diverge.
- Si **ambas** divergen, la suma o la diferencia puede converger o divergir: no se puede asegurar nada.

**Procedimiento.** Calcula $\lim a_n$. Si es distinto de $0$ o no existe, concluye que diverge. Si es $0$, usa otra prueba.`,
      terms: [
        { term: 'Prueba de la divergencia', def: r`Si $\lim a_n \ne 0$ o no existe, la serie $\sum a_n$ diverge.` },
        { term: 'Condición necesaria', def: r`Requisito que debe cumplirse para converger ($a_n \to 0$), pero que no garantiza la convergencia.` },
        { term: 'Serie armónica', def: r`La serie $\sum \frac{1}{n}$: sus términos tienden a $0$, pero diverge.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores, los términos son $a_n = L + \frac{k}{n}$, que tienden a $L$. 1) Con $L = 0$: ¿a dónde van los puntos? ¿Puedes decidir ya si la serie converge? 2) Sube $L$ a $1$: ¿cuánto aporta cada término cuando $n$ es grande? Estima, a ojo, cuánto vale la suma de los primeros $100$ términos. 3) Cambia $k$ y comprueba que el límite no cambia. 4) Escribe en tu cuaderno por qué $L \ne 0$ implica divergencia, y qué ejemplo muestra que $L = 0$ no basta.`,
      explore: {
        params: [
          { name: 'L', label: 'L', min: 0, max: 3, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [0, 16],
          y: [-3, 6],
          points: EXPLORE_POINTS,
          hlines: [{ at: 'L', color: 'verde', label: 'L' }],
          xLabel: 'n',
          alt: 'Quince puntos azules, los términos de una sucesión, que se acercan a una recta verde horizontal que marca el límite.',
        }),
        readouts: [
          { label: r`Límite de los términos $L$`, expr: 'L', decimals: 1 },
          { label: r`Aporte aproximado de 100 términos: $100\,L$`, expr: '100*L', decimals: 0 },
        ],
        prompt: r`Si el límite $L$ de los \azul{términos} no es $0$, ¿qué pasa con la suma $100\,L$ al usar más términos?`,
      },
    },

    formulas: [
      r`\sum a_n \text{ converge} \;\Rightarrow\; \lim_{n \to \infty} a_n = 0`,
      r`\lim_{n \to \infty} a_n \ne 0 \;\Rightarrow\; \sum a_n \text{ diverge}`,
      r`\sum (p\,a_n + q\,b_n) = p\sum a_n + q\sum b_n`,
    ],

    mistakes: [
      {
        wrong: r`$\lim \frac{1}{n} = 0$, así que $\sum \frac{1}{n}$ converge.`,
        right: r`$\sum \frac{1}{n}$ diverge (serie armónica).`,
        why: r`$a_n \to 0$ es necesario, pero **no suficiente**. Cuando el límite es $0$ la prueba de la divergencia no concluye nada.`,
      },
      {
        wrong: r`$\lim_{n \to \infty} \frac{n}{2n+1} = 0$, no se puede decidir.`,
        right: r`$\lim_{n \to \infty} \frac{n}{2n+1} = \frac{1}{2} \ne 0$, así que la serie diverge.`,
        why: r`Calcula bien el límite: grados iguales dan el cociente de coeficientes principales. Un límite distinto de $0$ sí decide.`,
      },
      {
        wrong: r`Si $\sum a_n$ y $\sum b_n$ divergen, entonces $\sum (a_n - b_n)$ diverge.`,
        right: r`Puede converger: con $a_n = b_n = 1$ la diferencia es $0$.`,
        why: r`Las propiedades de suma y resta valen cuando las series **convergen**. Si ambas divergen, no se puede asegurar nada.`,
      },
    ],

    realWorld: r`Es un filtro rápido en cálculo y análisis numérico: antes de usar pruebas más costosas, revisa si los términos se desvanecen. También aparece al sumar flujos de dinero o dosis repetidas: si cada pago no tiende a cero, el total no puede estabilizarse.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'propiedades':
        return propiedades(rng, level);
      case 'conclusion':
        return conclusion(rng, level);
      default:
        return prueba(rng, level);
    }
  },
});
