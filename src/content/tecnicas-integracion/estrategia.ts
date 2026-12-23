/**
 * Estrategia de integración: reconocer la técnica adecuada (sustitución, partes, fracciones parciales,
 * potencias de seno y coseno, sustitución trigonométrica) y aplicarla.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, SimpleAnswer } from '@/core/types';
import { lnAbs, lnPos, termsEx, termsTex, type Term } from './_tecnicas-integracion-b';

const VARIANTS = ['elige-tecnica', 'integra-indefinida', 'integra-definida'] as const;
type Variant = (typeof VARIANTS)[number];

type Tec = 'sustitucion' | 'partes' | 'fracciones' | 'trig' | 'trig-sub';
const TEC_NAME: Record<Tec, string> = {
  sustitucion: r`Sustitución $u$`,
  partes: r`Integración por partes`,
  fracciones: r`Fracciones parciales`,
  trig: r`Potencias de seno y coseno`,
  'trig-sub': r`Sustitución trigonométrica`,
};
/** Cuándo sí se usa cada técnica (verdadero siempre; sirve para descartar). */
const TEC_WHEN: Record<Tec, string> = {
  sustitucion: r`la sustitución $u$ funciona cuando dentro del integrando aparece una función y su derivada (salvo una constante)`,
  partes: r`integrar por partes se reserva para productos de tipos distintos de funciones (polinomio por exponencial o trigonométrica, logaritmos, funciones inversas)`,
  fracciones: r`las fracciones parciales son para cocientes de polinomios cuyo denominador se puede factorizar`,
  trig: r`las potencias de seno y coseno se resuelven con identidades trigonométricas o separando un factor`,
  'trig-sub': r`la sustitución trigonométrica se usa con radicales como $\sqrt{a^{2} - x^{2}}$ o $\sqrt{x^{2} + a^{2}}$ cuando no basta una sustitución $u$`,
};

interface Def {
  lo: number | string;
  hi: number | string;
  loTex: string;
  hiTex: string;
  /** Valor exacto en sintaxis del motor. */
  valueEx: string;
  /** Si el valor es racional. */
  rational?: Frac;
  /** Evaluación en LaTeX: `F|_a^b = … = valor`. */
  evalTex: string;
}

/** `exp(n)` en sintaxis del motor, con `e` cuando n = 1 (así la respuesta no muestra `e^{1}`). */
// Con `e^(n)` y no `exp(n)`: así el valor tecleado tal como se muestra se acepta.
const eE = (n: number): string => (n === 1 ? 'e' : `e^(${n})`);

interface Inst {
  tec: Tec;
  fTex: string;
  fEx: string;
  Ftex: string;
  Fex: string;
  /** Por qué esta técnica (RichText), sin nombrarla. */
  why: string;
  /** Cómo se empieza (RichText). */
  start: string;
  /** Pasos de solución, desde la elección de la técnica hasta la antiderivada. */
  steps: SolutionStep[];
  hints: string[];
  choose: boolean;
  domain?: Record<string, [number, number]>;
  def?: Def;
  seconds: number;
  traps?: { ex: string; message: string }[];
}

const P = fmt.paren;
const ax = (a: number): string => fmt.coef(a, 'x');
const axEx = (a: number): string => ex.coef(a, 'x');
/** Función trigonométrica de `a x`, con potencia opcional (LaTeX y motor). */
const trg = (fn: 'sen' | 'cos', a: number, pow = 1): { tex: string; ex: string } => {
  const e = fn === 'sen' ? 'sin' : 'cos';
  const p = pow === 1 ? '' : `^{${pow}}`;
  return {
    tex: a === 1 ? `\\${fn}${p}${pow === 1 ? ' ' : ''}x` : `\\${fn}${p}\\left(${a}x\\right)`,
    ex: pow === 1 ? `${e}(${axEx(a)})` : `${e}(${axEx(a)})^${pow}`,
  };
};
const eTex = (c: number): string => (c === 1 ? 'e' : `e^{${c}}`);

/* -------------------------------------------------------------------------- */
/*  Familias: sustitución u                                                    */
/* -------------------------------------------------------------------------- */

function uPot(rng: Rng, level: Level): Inst {
  const n = rng.pick(level === 1 ? [2, 3] : [2, 3, 4]);
  const k = rng.int(1, 5);
  const base = r`x^{2} + ${k}`;
  const F = r`\frac{\left(${base}\right)^{${n + 1}}}{${2 * (n + 1)}}`;
  const value = Frac.of((1 + k) ** (n + 1) - k ** (n + 1), 2 * (n + 1));
  return {
    tec: 'sustitucion',
    fTex: r`x\left(${base}\right)^{${n}}`,
    fEx: `x*(x^2 + ${k})^${n}`,
    Ftex: F,
    Fex: `(x^2 + ${k})^${n + 1}/${2 * (n + 1)}`,
    why: r`Dentro del paréntesis está $${base}$ y afuera aparece $x$, que es (salvo una constante) su derivada $2x$.`,
    start: r`Haz $u = ${base}$, de modo que $\dd u = 2x\,\dd x$.`,
    choose: true,
    seconds: 90,
    hints: [r`Busca una función cuya derivada también aparezca en el integrando: la derivada de $${base}$ es $2x$.`, r`Con $u = ${base}$ solo te queda una potencia de $u$.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. ${`Dentro del paréntesis está $${base}$ y afuera aparece $x$, su derivada salvo la constante $2$.`} Elige $u = ${base}$.`, r`u = ${base}, \qquad \dd u = 2x\,\dd x`),
      step(r`Despeja $x\,\dd x$ y sustituye: la integral queda solo en $u$.`, r`\int x\left(${base}\right)^{${n}}\dd x = \frac{1}{2}\int u^{${n}}\,\dd u`, { prompt: r`Si $x\,\dd x = k\,\dd u$, ¿cuánto vale $k$?`, answer: ans.frac(1, 2) }),
      step(r`Integra la potencia: sube el exponente en uno y divide entre el nuevo exponente.`, r`\frac{1}{2}\cdot\frac{u^{${n + 1}}}{${n + 1}} = \frac{u^{${n + 1}}}{${2 * (n + 1)}}`, { prompt: r`Al integrar $u^{${n}}$, ¿cuál es el nuevo exponente de $u$?`, answer: ans.num(n + 1) }),
      step(r`Regresa a $x$ con $u = ${base}$.`, r`${F} + C`),
    ],
    def: {
      lo: 0,
      hi: 1,
      loTex: '0',
      hiTex: '1',
      valueEx: value.toExpr(),
      rational: value,
      evalTex: r`\left.${F}\right|_{0}^{1} = \frac{${(1 + k) ** (n + 1)} - ${k ** (n + 1)}}{${2 * (n + 1)}} = ${fmt.num(value)}`,
    },
    traps: [{ ex: `(x^2 + ${k})^${n + 1}/${n + 1} + C`, message: r`Al sustituir $u = ${base}$ aparece $x\,\dd x = \frac{\dd u}{2}$: falta el factor $\frac{1}{2}$.` }],
  } as Inst;
}

function uExp(rng: Rng, level: Level): Inst {
  const c = level === 1 ? rng.pick([1, 2, 3]) : rng.pick([1, 2, 3, -1, -2]);
  const e = fmt.coef(c, 'x^{2}');
  const coefF = Frac.of(1, 2 * c);
  const T: Term = { c: coefF, tex: r`e^{${e}}`, ex: `exp(${ex.coef(c, 'x^2')})` };
  const value = c > 0 ? `(${eE(c)} - 1)/${2 * c}` : '';
  return {
    tec: 'sustitucion',
    fTex: r`x\,e^{${e}}`,
    fEx: `x*exp(${ex.coef(c, 'x^2')})`,
    Ftex: termsTex([T]),
    Fex: termsEx([T]),
    why: r`El exponente es $${e}$ y afuera está $x$, que es (salvo una constante) su derivada.`,
    start: r`Haz $u = ${e}$, de modo que $\dd u = ${2 * c}x\,\dd x$.`,
    choose: true,
    seconds: 80,
    hints: [r`La derivada del exponente $${e}$ es $${fmt.coef(2 * c, 'x')}$: justo lo que sobra en el integrando.`, r`Después de sustituir queda $\int e^{u}\,\dd u$.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. El exponente es $${e}$ y afuera aparece $x$, su derivada salvo la constante $${2 * c}$. Elige $u = ${e}$.`, r`u = ${e}, \qquad \dd u = ${fmt.coef(2 * c, 'x')}\,\dd x`),
      step(r`Despeja $x\,\dd x$ y sustituye.`, r`x\,\dd x = ${fmt.frac(1, 2 * c)}\,\dd u \;\Rightarrow\; \int x\,e^{${e}}\dd x = ${fmt.frac(1, 2 * c)}\int e^{u}\,\dd u`, { prompt: r`Si $x\,\dd x = k\,\dd u$, ¿cuánto vale $k$?`, answer: ans.frac(1, 2 * c) }),
      step(r`La integral de $e^{u}$ es $e^{u}$. Regresa a $x$.`, r`${termsTex([T])} + C`),
    ],
    def: c > 0
      ? {
          lo: 0,
          hi: 1,
          loTex: '0',
          hiTex: '1',
          valueEx: value,
          evalTex: r`\left.${termsTex([T])}\right|_{0}^{1} = \frac{${eTex(c)} - 1}{${2 * c}}`,
        }
      : undefined,
    traps: [{ ex: `exp(${ex.coef(c, 'x^2')}) + C`, message: r`Con $u = ${e}$ tienes $\dd u = ${fmt.coef(2 * c, 'x')}\,\dd x$, así que $x\,\dd x = ${fmt.frac(1, 2 * c)}\,\dd u$: falta el factor $${fmt.frac(1, 2 * c)}$.` }],
  } as Inst;
}

function uLn(rng: Rng): Inst {
  const n = rng.pick([2, 3]);
  const F = r`\frac{\left(\ln x\right)^{${n + 1}}}{${n + 1}}`;
  const v = Frac.of(1, n + 1);
  return {
    tec: 'sustitucion',
    fTex: r`\frac{\left(\ln x\right)^{${n}}}{x}`,
    fEx: `ln(x)^${n}/x`,
    Ftex: F,
    Fex: `ln(x)^${n + 1}/${n + 1}`,
    why: r`Aparece $\ln x$ elevado a una potencia y el factor $\frac{1}{x}$, que es justo la derivada de $\ln x$.`,
    start: r`Haz $u = \ln x$, de modo que $\dd u = \frac{\dd x}{x}$.`,
    choose: true,
    domain: { x: [0.2, 8] },
    seconds: 70,
    hints: [r`¿Qué función aparece junto con su derivada $\frac{1}{x}$?`],
    steps: [
      step(r`Técnica: **sustitución $u$**. Hay una potencia de $\ln x$ y el factor $\frac{1}{x}$, que es su derivada. Elige $u = \ln x$.`, r`u = \ln x, \qquad \dd u = \frac{\dd x}{x}`, { prompt: r`Si $u = \ln x$, ¿cuál es $\dd u$ en términos de $x$ (el coeficiente de $\dd x$)?`, answer: ans.expr('1/x') }),
      step(r`Sustituye: toda la integral queda en $u$.`, r`\int u^{${n}}\,\dd u = \frac{u^{${n + 1}}}{${n + 1}}`),
      step(r`Regresa a $x$.`, r`${F} + C`),
    ],
    def: { lo: 1, hi: 'exp(1)', loTex: '1', hiTex: 'e', valueEx: v.toExpr(), rational: v, evalTex: r`\left.${F}\right|_{1}^{e} = \frac{1^{${n + 1}}}{${n + 1}} - \frac{0^{${n + 1}}}{${n + 1}} = ${fmt.num(v)}` },
  } as Inst;
}

function uExpFrac(rng: Rng): Inst {
  const k = rng.int(1, 4);
  const T = lnPos(1, r`e^{x} + ${k}`, `exp(x) + ${k}`);
  return {
    tec: 'sustitucion',
    fTex: r`\frac{e^{x}}{e^{x} + ${k}}`,
    fEx: `exp(x)/(exp(x) + ${k})`,
    Ftex: termsTex([T]),
    Fex: termsEx([T]),
    why: r`El numerador $e^{x}$ es exactamente la derivada del denominador $e^{x} + ${k}$.`,
    start: r`Haz $u = e^{x} + ${k}$, de modo que $\dd u = e^{x}\,\dd x$.`,
    choose: true,
    seconds: 60,
    hints: [r`Compara el numerador con la derivada del denominador.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. El numerador es la derivada del denominador. Elige $u = e^{x} + ${k}$.`, r`u = e^{x} + ${k}, \qquad \dd u = e^{x}\,\dd x`, { prompt: r`Si $u = e^{x} + ${k}$, ¿cuál es $\dd u$ en términos de $x$ (el coeficiente de $\dd x$)?`, answer: ans.expr('exp(x)') }),
      step(r`Sustituye: queda $\int \frac{\dd u}{u}$.`, r`\int \frac{\dd u}{u} = \ln|u|`),
      step(r`Regresa a $x$. Como $e^{x} + ${k} > 0$, no hace falta valor absoluto.`, r`${termsTex([T])} + C`),
    ],
  } as Inst;
}

/* Familias «tramposas»: parecen pedir otra técnica, pero basta una sustitución. */

function tr1(rng: Rng): Inst {
  const [a, b] = rng.pick([[5, 3], [5, 4], [13, 5], [10, 6], [10, 8], [2, 1], [3, 2], [4, 3]] as const);
  const R = r`\sqrt{${a * a} - x^{2}}`;
  const valueN = a - Math.sqrt(a * a - b * b);
  const intVal = Number.isInteger(valueN);
  return {
    tec: 'sustitucion',
    fTex: r`\frac{x}{${R}}`,
    fEx: `x/sqrt(${a * a} - x^2)`,
    Ftex: `-${R}`,
    Fex: `-sqrt(${a * a} - x^2)`,
    why: r`Aunque hay un radical con la forma $\sqrt{a^{2} - x^{2}}$, en el numerador está $x$, la derivada (salvo constante) de lo que hay dentro del radical: basta una sustitución $u$.`,
    start: r`Haz $u = ${a * a} - x^{2}$, de modo que $\dd u = -2x\,\dd x$.`,
    choose: true,
    domain: { x: [-a + 0.1, a - 0.1] },
    seconds: 70,
    hints: [r`Antes de pensar en sustitución trigonométrica, revisa si el numerador es la derivada de lo que está dentro del radical.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. Dentro del radical está $${a * a} - x^{2}$ y en el numerador aparece $x$, su derivada salvo la constante $-2$. No hace falta una sustitución trigonométrica. Elige $u = ${a * a} - x^{2}$.`, r`u = ${a * a} - x^{2}, \qquad \dd u = -2x\,\dd x`),
      step(r`Despeja $x\,\dd x$ y sustituye.`, r`x\,\dd x = -\frac{\dd u}{2} \;\Rightarrow\; \int \frac{x\,\dd x}{\sqrt{u}} = -\frac{1}{2}\int u^{-1/2}\,\dd u`, { prompt: r`Si $x\,\dd x = k\,\dd u$, ¿cuánto vale $k$?`, answer: ans.frac(-1, 2) }),
      step(r`Integra: $\int u^{-1/2}\,\dd u = 2u^{1/2}$.`, r`-\frac{1}{2}\cdot 2\sqrt{u} = -\sqrt{u}`),
      step(r`Regresa a $x$.`, r`-${R} + C`),
    ],
    def: intVal
      ? {
          lo: 0,
          hi: b,
          loTex: '0',
          hiTex: String(b),
          valueEx: String(valueN),
          rational: Frac.of(valueN),
          evalTex: r`\left.-${R}\right|_{0}^{${b}} = -\sqrt{${a * a - b * b}} + \sqrt{${a * a}} = ${-Math.sqrt(a * a - b * b)} + ${a} = ${valueN}`,
        }
      : undefined,
  } as Inst;
}

function tr2(rng: Rng): Inst {
  const c = rng.pick([1, 2]);
  const e = fmt.coef(c, 'x^{3}');
  const T: Term = { c: Frac.of(1, 3 * c), tex: r`e^{${e}}`, ex: `exp(${ex.coef(c, 'x^3')})` };
  return {
    tec: 'sustitucion',
    fTex: r`x^{2}\,e^{${e}}`,
    fEx: `x^2*exp(${ex.coef(c, 'x^3')})`,
    Ftex: termsTex([T]),
    Fex: termsEx([T]),
    why: r`Parece un producto para integrar por partes, pero $x^{2}$ es (salvo constante) la derivada del exponente $${e}$: basta una sustitución $u$.`,
    start: r`Haz $u = ${e}$, de modo que $\dd u = ${fmt.coef(3 * c, 'x^{2}')}\,\dd x$.`,
    choose: true,
    seconds: 70,
    domain: { x: [-1.5, 1.5] },
    hints: [r`Deriva el exponente y compara con lo que sobra en el integrando.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. Aunque es un producto, $x^{2}$ es la derivada del exponente $${e}$ salvo la constante $${3 * c}$: por partes no hace falta. Elige $u = ${e}$.`, r`u = ${e}, \qquad \dd u = ${fmt.coef(3 * c, 'x^{2}')}\,\dd x`),
      step(r`Despeja $x^{2}\,\dd x$ y sustituye.`, r`x^{2}\,\dd x = ${fmt.frac(1, 3 * c)}\,\dd u \;\Rightarrow\; ${fmt.frac(1, 3 * c)}\int e^{u}\,\dd u`, { prompt: r`Si $x^{2}\,\dd x = k\,\dd u$, ¿cuánto vale $k$?`, answer: ans.frac(1, 3 * c) }),
      step(r`Integra y regresa a $x$.`, r`${termsTex([T])} + C`),
    ],
    def: { lo: 0, hi: 1, loTex: '0', hiTex: '1', valueEx: `(${eE(c)} - 1)/${3 * c}`, evalTex: r`\left.${termsTex([T])}\right|_{0}^{1} = \frac{${eTex(c)} - 1}{${3 * c}}` },
  } as Inst;
}

function tr3(rng: Rng): Inst {
  const p = rng.intNZ(-3, 3);
  const h = rng.pick([1, 2]);
  const b = 2 * p;
  const c0 = p * p + h * h;
  const denTex = fmt.quadratic(1, b, c0);
  const num = fmt.linear(2, b);
  const T = lnPos(1, denTex, ex.quadratic(1, b, c0));
  return {
    tec: 'sustitucion',
    fTex: r`\frac{${num}}{${denTex}}`,
    fEx: `(${ex.linear(2, b)})/(${ex.quadratic(1, b, c0)})`,
    Ftex: termsTex([T]),
    Fex: termsEx([T]),
    why: r`El denominador $${denTex}$ no se factoriza en los reales (su discriminante es negativo), y el numerador $${num}$ es justo su derivada: basta una sustitución $u$.`,
    start: r`Haz $u = ${denTex}$, de modo que $\dd u = (${num})\,\dd x$.`,
    choose: true,
    seconds: 70,
    hints: [r`Calcula la derivada del denominador y compárala con el numerador.`],
    steps: [
      step(r`Técnica: **sustitución $u$**. El denominador es irreducible (no hay factores reales que separar) y el numerador es su derivada. Elige $u = ${denTex}$.`, r`u = ${denTex}, \qquad \dd u = \left(${num}\right)\dd x`, { prompt: r`Si $u = ${denTex}$, ¿cuánto vale $\dd u$ (el coeficiente de $\dd x$)? Escribe una expresión en $x$.`, answer: ans.expr(ex.linear(2, b)) }),
      step(r`Sustituye: queda $\int \frac{\dd u}{u}$.`, r`\int \frac{\dd u}{u} = \ln|u|`),
      step(r`Regresa a $x$. El argumento es siempre positivo.`, r`${termsTex([T])} + C`),
    ],
    def: {
      lo: 0,
      hi: 1,
      loTex: '0',
      hiTex: '1',
      valueEx: `ln(${Frac.of(1 + b + c0, c0).toExpr()})`,
      evalTex: r`\left.\ln\left(${denTex}\right)\right|_{0}^{1} = \ln ${1 + b + c0} - \ln ${c0} = \ln\left(${fmt.frac(1 + b + c0, c0)}\right)`,
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Familias: por partes                                                       */
/* -------------------------------------------------------------------------- */

function pXExp(rng: Rng, level: Level): Inst {
  const a = rng.pick(level === 1 ? [1, 2] : [1, 2, 3, -1, -2]);
  const e = ax(a);
  const lin = fmt.linear(a, -1);
  const F = a * a === 1 ? r`\left(${lin}\right)e^{${e}}` : r`\frac{${lin}}{${a * a}}e^{${e}}`;
  const Fex = a * a === 1 ? `(${ex.linear(a, -1)})*exp(${axEx(a)})` : `((${ex.linear(a, -1)})/${a * a})*exp(${axEx(a)})`;
  const vTex = fmt.coef(Frac.of(1, a), r`e^{${e}}`);
  const vWrap = a === 1 ? vTex : r`\left(${vTex}\right)`;
  const def: Def | undefined =
    a > 1
      ? {
          lo: 0,
          hi: 1,
          loTex: '0',
          hiTex: '1',
          valueEx: `(${ex.coef(a - 1, eE(a))} + 1)/${a * a}`,
          evalTex: r`\left.${F}\right|_{0}^{1} = \frac{${fmt.coef(a - 1, eTex(a))} + 1}{${a * a}}`,
        }
      : undefined;
  return {
    tec: 'partes',
    fTex: r`x\,e^{${e}}`,
    fEx: `x*exp(${axEx(a)})`,
    Ftex: F,
    Fex,
    why: r`Es el producto de un polinomio ($x$) y una exponencial. Ninguna sustitución $u$ sirve, porque $e^{${e}}$ no es la derivada de nada que aparezca en el integrando.`,
    start: r`Elige $u = x$ (al derivar se simplifica) y $\dd v = e^{${e}}\,\dd x$.`,
    choose: true,
    seconds: 80,
    hints: [r`Elige $u$ como el factor que se simplifica al derivarlo: $x$.`, r`Con $\dd v = e^{${e}}\,\dd x$ necesitas $v$: intégrala.`],
    steps: [
      step(r`Técnica: **integración por partes**, $\int u\,\dd v = uv - \int v\,\dd u$. Es un producto de $x$ con una exponencial: elige $u = x$ (se simplifica al derivar) y $\dd v = e^{${e}}\,\dd x$.`, r`u = x,\; \dd u = \dd x, \qquad \dd v = e^{${e}}\,\dd x,\; v = ${vTex}`, { prompt: r`¿Cuánto vale $v$? (integra $e^{${e}}$)`, answer: ans.expr(ex.coef(Frac.of(1, a), `exp(${axEx(a)})`)) }),
      step(r`Aplica la fórmula de partes.`, r`\int x\,e^{${e}}\dd x = x\cdot ${vWrap} - \int ${vWrap}\,\dd x`),
      step(r`La integral que queda es inmediata. Escribe el resultado.`, r`${F} + C`),
    ],
    def,
    traps: [{ ex: `x*exp(${axEx(a)})/(${a}) + C`, message: r`Falta restar $\int v\,\dd u$: no basta con $uv$. Esa integral que queda da el segundo término.` }],
  } as Inst;
}

function pXSen(rng: Rng, level: Level): Inst {
  const a = rng.pick(level === 1 ? [1, 2] : [1, 2, 3]);
  const co = trg('cos', a);
  const si = trg('sen', a);
  const T: Term[] = [
    { c: Frac.of(-1, a), tex: r`x${co.tex}`, ex: `x*${co.ex}` },
    { c: Frac.of(1, a * a), tex: si.tex, ex: si.ex },
  ];
  const hiTex = a === 1 ? r`\pi` : r`\frac{\pi}{${a}}`;
  return {
    tec: 'partes',
    fTex: r`x${si.tex}`,
    fEx: `x*${si.ex}`,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`Es el producto de un polinomio ($x$) y una función trigonométrica. No hay una función cuya derivada aparezca en el integrando, así que la sustitución $u$ no ayuda.`,
    start: r`Elige $u = x$ y $\dd v = ${si.tex}\,\dd x$.`,
    choose: true,
    seconds: 90,
    hints: [r`Elige $u = x$: al derivarlo desaparece.`, r`Integra $\dd v = ${si.tex}\,\dd x$ con cuidado con el signo y con el factor ${a === 1 ? '' : `$\\frac{1}{${a}}$`}.`],
    steps: [
      step(r`Técnica: **integración por partes**. Producto de $x$ con una función trigonométrica: elige $u = x$ y $\dd v = ${si.tex}\,\dd x$.`, r`u = x,\; \dd u = \dd x, \qquad \dd v = ${si.tex}\,\dd x,\; v = ${a === 1 ? '-\\cos x' : r`-\frac{1}{${a}}\cos\left(${a}x\right)`}`, { prompt: r`Si $\dd v = ${si.tex}\,\dd x$, ¿cuánto vale $v$?`, answer: ans.expr(a === 1 ? '-cos(x)' : `-cos(${a}x)/${a}`) }),
      step(r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`, r`\int x${si.tex}\,\dd x = ${a === 1 ? r`-x\cos x + \int \cos x\,\dd x` : r`-\frac{x}{${a}}\cos\left(${a}x\right) + \frac{1}{${a}}\int \cos\left(${a}x\right)\dd x`}`),
      step(r`Integra lo que queda.`, r`${termsTex(T)} + C`),
    ],
    def: { lo: 0, hi: a === 1 ? 'pi' : `pi/${a}`, loTex: '0', hiTex, valueEx: a === 1 ? 'pi' : `pi/${a * a}`, evalTex: r`\left.${termsTex(T)}\right|_{0}^{${hiTex}} = ${a === 1 ? r`\pi` : r`\frac{\pi}{${a * a}}`}` },
  } as Inst;
}

function pLn(rng: Rng, level: Level): Inst {
  const n = rng.pick(level === 1 ? [0, 1] : [0, 1, 2, 3]);
  const m = n + 1;
  const T: Term[] = [
    { c: Frac.of(1, m), tex: m === 1 ? r`x\ln x` : r`x^{${m}}\ln x`, ex: m === 1 ? 'x*ln(x)' : `x^${m}*ln(x)` },
    { c: Frac.of(-1, m * m), tex: m === 1 ? 'x' : `x^{${m}}`, ex: m === 1 ? 'x' : `x^${m}` },
  ];
  const fT = n === 0 ? r`\ln x` : n === 1 ? r`x\ln x` : r`x^{${n}}\ln x`;
  const vTex = m === 1 ? 'x' : r`\frac{x^{${m}}}{${m}}`;
  const vEx = m === 1 ? 'x' : `x^${m}/${m}`;
  return {
    tec: 'partes',
    fTex: fT,
    fEx: n === 0 ? 'ln(x)' : n === 1 ? 'x*ln(x)' : `x^${n}*ln(x)`,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: n === 0
      ? r`No hay una regla directa para $\ln x$ y no hay un producto visible, pero se puede ver como $\ln x \cdot 1$: se integra por partes.`
      : r`Es el producto de una potencia de $x$ y un logaritmo. El logaritmo se simplifica al derivar, pero no tiene una integral sencilla.`,
    start: r`Elige $u = \ln x$ (se simplifica al derivar) y $\dd v = ${n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`}\,\dd x$.`,
    choose: n > 0,
    domain: { x: [0.2, 8] },
    seconds: 90,
    hints: [r`Con logaritmos, elige siempre $u = \ln x$: derivado se vuelve $\frac{1}{x}$.`, r`Te queda $v\,\dd u = ${m === 1 ? '1' : `\\frac{x^{${n}}}{${m}}`}\,\dd x$, una potencia fácil de integrar.`],
    steps: [
      step(r`Técnica: **integración por partes**. ${n === 0 ? r`Se ve $\ln x$ como $\ln x \cdot 1$.` : r`Producto de una potencia de $x$ y un logaritmo.`} Elige $u = \ln x$ (derivado se simplifica) y $\dd v = ${n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`}\,\dd x$.`, r`u = \ln x,\; \dd u = \frac{\dd x}{x}, \qquad v = ${vTex}`, { prompt: r`Si $u = \ln x$ y $\dd v = ${n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`}\,\dd x$, ¿cuánto vale $v$?`, answer: ans.expr(vEx) }),
      step(r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`, r`\int ${fT}\,\dd x = ${vTex}\ln x - \int ${vTex}\cdot\frac{1}{x}\,\dd x = ${vTex}\ln x - ${m === 1 ? r`\int \dd x` : r`\frac{1}{${m}}\int ${n === 1 ? 'x' : `x^{${n}}`}\,\dd x`}`),
      step(r`Integra lo que queda.`, r`${termsTex(T)} + C`),
    ],
    def: n >= 1
      ? {
          lo: 1,
          hi: 'exp(1)',
          loTex: '1',
          hiTex: 'e',
          valueEx: `(${ex.coef(n, eE(m))} + 1)/${m * m}`,
          evalTex: r`\left.${termsTex(T)}\right|_{1}^{e} = \left(\frac{e^{${m}}}{${m}} - \frac{e^{${m}}}{${m * m}}\right) - \left(0 - \frac{1}{${m * m}}\right) = \frac{${fmt.coef(n, `e^{${m}}`)} + 1}{${m * m}}`,
        }
      : undefined,
    traps: [{ ex: `${vEx}*ln(x) + C`, message: r`Falta restar $\int v\,\dd u$: no basta con $uv$.` }],
  } as Inst;
}

function pArctan(): Inst {
  const T: Term[] = [
    { c: 1, tex: r`x\arctan x`, ex: 'x*atan(x)' },
    lnPos(Frac.of(-1, 2), r`x^{2} + 1`, 'x^2 + 1'),
  ];
  return {
    tec: 'partes',
    fTex: r`\arctan x`,
    fEx: 'atan(x)',
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`No hay una regla directa para $\arctan x$, pero su derivada es algebraica: se integra por partes viéndola como $\arctan x \cdot 1$.`,
    start: r`Elige $u = \arctan x$ y $\dd v = \dd x$.`,
    choose: false,
    seconds: 120,
    hints: [r`La derivada de $\arctan x$ es $\frac{1}{1 + x^{2}}$.`, r`La integral que queda, $\int \frac{x}{1 + x^{2}}\,\dd x$, se resuelve con una sustitución $u$.`],
    steps: [
      step(r`Técnica: **integración por partes** (con $\arctan x\cdot 1$). Elige $u = \arctan x$ y $\dd v = \dd x$.`, r`u = \arctan x,\; \dd u = \frac{\dd x}{1 + x^{2}}, \qquad v = x`, { prompt: r`Si $u = \arctan x$, ¿cuál es $\dd u$ (el coeficiente de $\dd x$)?`, answer: ans.expr('1/(1+x^2)') }),
      step(r`Aplica la fórmula de partes.`, r`\int \arctan x\,\dd x = x\arctan x - \int \frac{x}{1 + x^{2}}\,\dd x`),
      step(r`La integral que queda se resuelve con $w = 1 + x^{2}$, $\dd w = 2x\,\dd x$: da $\frac{1}{2}\ln\left(1 + x^{2}\right)$.`, r`${termsTex(T)} + C`),
    ],
  } as Inst;
}

/* -------------------------------------------------------------------------- */
/*  Familias: fracciones parciales                                             */
/* -------------------------------------------------------------------------- */

function quot(n: number, d: number): string {
  const s = Math.sign(d);
  return Math.abs(d) === 1 ? `${n * s}` : r`\frac{${n * s}}{${Math.abs(d)}} = ${(n * s) / Math.abs(d)}`;
}

function fracL(rng: Rng, level: Level): Inst {
  let rr = 1, ss = -1, A = 1, B = 2;
  const R = level === 1 ? 3 : 4;
  for (let i = 0; i < 200; i++) {
    [rr, ss] = rng.distinctInts(2, -R, R, [0]);
    A = rng.intNZ(-R, R);
    B = rng.intNZ(-R, R);
    if (A !== B) break;
  }
  const Dtex = r`(x ${fmt.signed(-rr)})(x ${fmt.signed(-ss)})`;
  const Dexp = `(${ex.linear(1, -rr)})*(${ex.linear(1, -ss)})`;
  const p = A + B;
  const q = -(A * ss + B * rr);
  const num = fmt.linear(p, q);
  const numEx = ex.linear(p, q);
  const denShown = level === 3 ? fmt.terms([[1, 'x^{2}'], [-(rr + ss), 'x'], [rr * ss, '']]) : Dtex;
  const T: Term[] = [lnAbs(A, rr), lnAbs(B, ss)];
  const Nr = p * rr + q;
  const Ns = p * ss + q;
  const lo = Math.max(rr, ss) + 1;
  const hi = lo + rng.int(1, 3);
  const u = Frac.of(hi - rr, lo - rr);
  const v = Frac.of(hi - ss, lo - ss);
  const lnT = (f: Frac): string => (f.d === 1 ? r`\ln ${f.n}` : r`\ln\frac{${f.n}}{${f.d}}`);
  const Rv = u.pow(A).mul(v.pow(B));
  const single = Math.abs(Rv.n) < 1e6 && Rv.d < 1e6;
  return {
    tec: 'fracciones',
    fTex: r`\frac{${num}}{${denShown}}`,
    fEx: `(${numEx})/(${Dexp})`,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`Es un cociente de polinomios (grado ${p === 0 ? '0' : '1'} sobre grado 2) y el denominador se factoriza en dos factores lineales distintos; el numerador no es la derivada del denominador.`,
    start: r`Descompón en $\frac{A}{x ${fmt.signed(-rr)}} + \frac{B}{x ${fmt.signed(-ss)}}$.`,
    choose: true,
    seconds: level === 3 ? 170 : 130,
    hints: [r`Como el grado del numerador es menor que el del denominador y hay dos factores lineales distintos, plantea $\frac{A}{x ${fmt.signed(-rr)}} + \frac{B}{x ${fmt.signed(-ss)}}$.`, r`Sustituye $x = ${rr}$ y $x = ${ss}$ para hallar $A$ y $B$.`],
    steps: [
      ...(level === 3
        ? [step(r`Primero factoriza el denominador: busca dos números que multiplicados den $${rr * ss}$ y sumados den $${-(rr + ss)}$.`, r`${denShown} = ${Dtex}`)]
        : []),
      step(r`Técnica: **fracciones parciales**. Es un cociente de polinomios con denominador factorizado en lineales distintos. Plantea la descomposición y multiplica por el denominador.`, r`\frac{${num}}{${Dtex}} = \frac{A}{x ${fmt.signed(-rr)}} + \frac{B}{x ${fmt.signed(-ss)}} \;\Rightarrow\; ${num} = A\left(x ${fmt.signed(-ss)}\right) + B\left(x ${fmt.signed(-rr)}\right)`),
      step(r`Sustituye $x = ${rr}$ (anula el término de $B$) y $x = ${ss}$ (anula el de $A$).`, r`A = ${quot(Nr, rr - ss)}, \qquad B = ${quot(Ns, ss - rr)}`, { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) }),
      step(r`Integra cada fracción: cada una da un logaritmo.`, r`${termsTex(T)} + C`),
    ],
    def: {
      lo,
      hi,
      loTex: String(lo),
      hiTex: String(hi),
      valueEx: single ? `ln(${Rv.toExpr()})` : ex.terms([[A, `ln(${u.toExpr()})`], [B, `ln(${v.toExpr()})`]]),
      evalTex: r`\left.${termsTex(T)}\right|_{${lo}}^{${hi}} = ${fmt.terms([[A, lnT(u)], [B, lnT(v)]])}${single ? r` = \ln\left(${Rv.toLatex()}\right)` : ''}`,
    },
  } as Inst;
}

function fracRep(rng: Rng): Inst {
  const rr = rng.intNZ(-4, 4);
  const A = rng.intNZ(-3, 3);
  const B = rng.intNZ(-4, 4);
  const num = fmt.linear(A, B - A * rr);
  const base = r`(x ${fmt.signed(-rr)})^{2}`;
  const T2: Term = { c: B > 0 ? -1 : 1, tex: r`\frac{${Math.abs(B)}}{x ${fmt.signed(-rr)}}`, ex: `${Math.abs(B)}/(${ex.linear(1, -rr)})` };
  const T: Term[] = [lnAbs(A, rr), T2];
  return {
    tec: 'fracciones',
    fTex: r`\frac{${num}}{${base}}`,
    fEx: `(${ex.linear(A, B - A * rr)})/(${ex.linear(1, -rr)})^2`,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`Es un cociente de polinomios con un factor lineal repetido en el denominador: el numerador no es la derivada del denominador.`,
    start: r`Descompón en $\frac{A}{x ${fmt.signed(-rr)}} + \frac{B}{(x ${fmt.signed(-rr)})^{2}}$.`,
    choose: false,
    seconds: 150,
    hints: [r`Un factor repetido $(x - r)^{2}$ lleva dos fracciones: $\frac{A}{x - r}$ y $\frac{B}{(x - r)^{2}}$.`],
    steps: [
      step(r`Técnica: **fracciones parciales** con un factor lineal repetido: plantea una fracción por cada potencia.`, r`\frac{${num}}{${base}} = \frac{A}{x ${fmt.signed(-rr)}} + \frac{B}{(x ${fmt.signed(-rr)})^{2}} \;\Rightarrow\; ${num} = A\left(x ${fmt.signed(-rr)}\right) + B`),
      step(r`Sustituye $x = ${rr}$ para obtener $B$ y compara el coeficiente de $x$ para obtener $A$.`, r`B = ${fmt.num(A)}\cdot ${fmt.paren(rr)} ${fmt.signed(B - A * rr)} = ${B}, \qquad A = ${A}`, { prompt: r`¿Cuánto vale $B$?`, answer: ans.num(B) }),
      step(r`Integra: $\int \frac{A}{x - r}\,\dd x = A\ln|x - r|$ y $\int \frac{B}{(x - r)^{2}}\,\dd x = -\frac{B}{x - r}$.`, r`${termsTex(T)} + C`),
    ],
  } as Inst;
}

/* -------------------------------------------------------------------------- */
/*  Familias: trigonométricas                                                  */
/* -------------------------------------------------------------------------- */

function trigPar(rng: Rng, level: Level): Inst {
  const a = level === 1 ? 1 : rng.pick([1, 2, 3]);
  const kind = rng.pick(['sen2', 'cos2', 'sencos'] as const);
  const piA = a === 1 ? r`\pi` : r`\frac{\pi}{${a}}`;
  if (kind === 'sencos') {
    const s = trg('sen', a, 2);
    const c = trg('cos', a, 2);
    const s4 = a === 1 ? r`\sen 4x` : r`\sen\left(${4 * a}x\right)`;
    const T: Term[] = [
      { c: Frac.of(1, 8), tex: 'x', ex: 'x' },
      { c: Frac.of(-1, 32 * a), tex: s4, ex: `sin(${4 * a}*x)` },
    ];
    const hiTex = a === 1 ? r`\frac{\pi}{2}` : r`\frac{\pi}{${2 * a}}`;
    return {
      tec: 'trig',
      fTex: `${s.tex}${c.tex}`,
      fEx: `${s.ex}*${c.ex}`,
      Ftex: termsTex(T),
      Fex: termsEx(T),
      why: r`Es un producto de potencias pares de seno y coseno: no hay una función cuya derivada aparezca, y hay que reducir las potencias con identidades.`,
      start: r`Usa $\sen\theta\cos\theta = \frac{1}{2}\sen 2\theta$ y luego $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$.`,
      choose: true,
      seconds: 150,
      hints: [r`Combina $\sen\cos$ en un solo seno de ángulo doble.`, r`Después baja la potencia con $\sen^{2}\phi = \frac{1 - \cos 2\phi}{2}$.`],
      steps: [
        step(r`Técnica: **potencias de seno y coseno** (ambas pares). Primero junta el producto con $\sen\theta\cos\theta = \frac{1}{2}\sen 2\theta$.`, r`${s.tex}${c.tex} = \left(\frac{1}{2}\sen\left(${2 * a}x\right)\right)^{2} = \frac{1}{4}\sen^{2}\left(${2 * a}x\right)`),
        step(r`Baja la potencia con $\sen^{2}\phi = \frac{1 - \cos 2\phi}{2}$ usando $\phi = ${2 * a}x$.`, r`\frac{1}{4}\cdot\frac{1 - \cos\left(${4 * a}x\right)}{2} = \frac{1 - \cos\left(${4 * a}x\right)}{8}`, { prompt: r`¿Cuánto vale la constante que multiplica a $\cos\left(${4 * a}x\right)$ (con su signo)?`, answer: ans.frac(-1, 8) }),
        step(r`Integra término a término.`, r`${termsTex(T)} + C`),
      ],
      def: { lo: 0, hi: a === 1 ? 'pi/2' : `pi/${2 * a}`, loTex: '0', hiTex, valueEx: `pi/${16 * a}`, evalTex: r`\left.${termsTex(T)}\right|_{0}^{${hiTex}} = \frac{\pi}{${16 * a}} - 0 = \frac{\pi}{${16 * a}}` },
    } as Inst;
  }
  const isSin = kind === 'sen2';
  const f = trg(isSin ? 'sen' : 'cos', a, 2);
  const dbl = a === 1 ? r`\sen 2x` : r`\sen\left(${2 * a}x\right)`;
  const T: Term[] = [
    { c: Frac.of(1, 2), tex: 'x', ex: 'x' },
    { c: Frac.of(isSin ? -1 : 1, 4 * a), tex: dbl, ex: `sin(${2 * a}*x)` },
  ];
  const ident = isSin ? r`\sen^{2}\phi = \frac{1 - \cos 2\phi}{2}` : r`\cos^{2}\phi = \frac{1 + \cos 2\phi}{2}`;
  const identEx = isSin ? '(1 - cos(2x))/2' : '(1 + cos(2x))/2';
  return {
    tec: 'trig',
    fTex: f.tex,
    fEx: f.ex,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`Es una potencia par de ${isSin ? 'seno' : 'coseno'}: la sustitución $u$ no ayuda y hay que reducir la potencia con una identidad de ángulo mitad.`,
    start: r`Usa $${ident}$.`,
    choose: true,
    seconds: 100,
    hints: [r`Baja la potencia con la identidad $${ident}$.`],
    steps: [
      step(r`Técnica: **potencias de seno y coseno** (potencia par). Reduce la potencia con $${ident}$, tomando $\phi = ${ax(a)}$.`, r`${f.tex} = \frac{1 ${isSin ? '-' : '+'} \cos\left(${2 * a}x\right)}{2}`, { prompt: r`Escribe $${isSin ? r`\sen^{2}\phi` : r`\cos^{2}\phi`}$ en términos de $\cos 2\phi$ (usa $\phi = x$).`, answer: ans.expr(identEx) }),
      step(r`Integra término a término: $\int \cos(kx)\,\dd x = \frac{\sen kx}{k}$.`, r`\frac{x}{2} ${isSin ? '-' : '+'} ${a === 1 ? r`\frac{\sen 2x}{4}` : r`\frac{\sen\left(${2 * a}x\right)}{${4 * a}}`}`),
      step(r`Escribe el resultado con la constante.`, r`${termsTex(T)} + C`),
    ],
    def: { lo: 0, hi: a === 1 ? 'pi' : `pi/${a}`, loTex: '0', hiTex: piA, valueEx: a === 1 ? 'pi/2' : `pi/${2 * a}`, evalTex: r`\left.${termsTex(T)}\right|_{0}^{${piA}} = \frac{${piA}}{2} - 0 = ${a === 1 ? r`\frac{\pi}{2}` : r`\frac{\pi}{${2 * a}}`}` },
  } as Inst;
}

const binom = (n: number, k: number): number => (k === 0 || k === n ? 1 : binom(n - 1, k - 1) + binom(n - 1, k));

function trigImpar(rng: Rng, level: Level): Inst {
  const k = level === 3 ? rng.pick([3, 5]) : 3;
  const m = rng.pick([2, 4]);
  const odd = rng.pick(['sen', 'cos'] as const);
  const even = odd === 'sen' ? 'cos' : 'sen';
  const j = (k - 1) / 2;
  const oddTex = odd === 'sen' ? r`\sen` : r`\cos`;
  const evenTex = even === 'sen' ? r`\sen` : r`\cos`;
  // Σ binom(j,i)(−1)^i w^{m+2i+1}/(m+2i+1), con w = even(x); signo global según el caso.
  const terms: Term[] = [];
  let value = Frac.of(0);
  for (let i = 0; i <= j; i++) {
    const coef = Frac.of(binom(j, i) * (i % 2 === 0 ? 1 : -1), m + 2 * i + 1);
    value = value.add(coef);
    const pw = m + 2 * i + 1;
    terms.push({ c: odd === 'sen' ? coef.neg() : coef, tex: r`${evenTex}^{${pw}}x`, ex: `${even === 'sen' ? 'sin' : 'cos'}(x)^${pw}` });
  }
  const oddEx = odd === 'sen' ? 'sin' : 'cos';
  const evenEx = even === 'sen' ? 'sin' : 'cos';
  const fTex =r`${oddTex}^{${k}}x\,${evenTex}^{${m}}x`;
  const du = odd === 'sen' ? r`\dd u = -\sen x\,\dd x` : r`\dd u = \cos x\,\dd x`;
  const sq = odd === 'sen' ? r`\sen^{2}x = 1 - \cos^{2}x` : r`\cos^{2}x = 1 - \sen^{2}x`;
  const sqTex = odd === 'sen' ? r`\sen^{2}x` : r`\cos^{2}x`;
  const sqPow = j === 1 ? r`\left(1 - ${evenTex}^{2}x\right)` : r`\left(1 - ${evenTex}^{2}x\right)^{2}`;
  const inner = j === 1 ? r`\left(1 - u^{2}\right)u^{${m}}` : r`\left(1 - u^{2}\right)^{2}u^{${m}}`;
  const polyU = j === 1 ? r`u^{${m}} - u^{${m + 2}}` : r`u^{${m}} - 2u^{${m + 2}} + u^{${m + 4}}`;
  const evalAt = value;
  return {
    tec: 'trig',
    fTex,
    fEx: `${oddEx}(x)^${k}*${evenEx}(x)^${m}`,
    Ftex: termsTex(terms),
    Fex: termsEx(terms),
    why: r`Es un producto de potencias de seno y coseno con una potencia **impar**: se separa un factor de la potencia impar y se usa la identidad pitagórica.`,
    start: r`Separa un $${oddTex}\,x$ y escribe el resto con $${sq}$.`,
    choose: false,
    seconds: 160,
    hints: [r`Separa un factor $${oddTex}\,x$ de la potencia impar; con lo que queda usa $${sq}$.`, r`Ahora $u = ${evenTex}\,x$ tiene a su derivada, $\pm${oddTex}\,x$, a la vista.`],
    steps: [
      step(
        r`Técnica: **potencias de seno y coseno** con potencia impar de ${odd === 'sen' ? 'seno' : 'coseno'}. Separa un $${oddTex}\,x$ y convierte el resto con $${sq}$.`,
        r`${fTex} = ${sqPow}${evenTex}^{${m}}x\,${oddTex}\,x`,
        { prompt: r`Escribe $${sqTex}$ usando solo $${evenTex}\,x$ (en el teclado, ${evenEx === 'sin' ? 'sen' : 'cos'}(x)).`, answer: ans.expr(`1 - ${evenEx}(x)^2`) },
      ),
      step(r`Sustituye $u = ${evenTex}\,x$, con $${du}$.`, r`${odd === 'sen' ? '-' : ''}\int ${inner}\,\dd u = ${odd === 'sen' ? '-' : ''}\int \left(${polyU}\right)\dd u`),
      step(r`Integra cada potencia y regresa a $x$.`, r`${termsTex(terms)} + C`),
    ],
    def: {
      lo: 0,
      hi: 'pi/2',
      loTex: '0',
      hiTex: r`\frac{\pi}{2}`,
      valueEx: evalAt.toExpr(),
      rational: evalAt,
      evalTex: odd === 'sen'
        ? r`\left.${termsTex(terms)}\right|_{0}^{\pi/2} = 0 - \left(${fmt.num(evalAt.neg())}\right) = ${fmt.num(evalAt)}`
        : r`\left.${termsTex(terms)}\right|_{0}^{\pi/2} = ${fmt.num(evalAt)} - 0 = ${fmt.num(evalAt)}`,
    },
  } as Inst;
}

/* -------------------------------------------------------------------------- */
/*  Familias: sustitución trigonométrica                                       */
/* -------------------------------------------------------------------------- */

function trigSub1(rng: Rng): Inst {
  const a = rng.pick([1, 2, 3, 4]);
  const a2 = a * a;
  const R = r`\sqrt{x^{2} + ${a2}}`;
  const F = r`-\frac{${R}}{${a2 === 1 ? '' : a2}x}`;
  return {
    tec: 'trig-sub',
    fTex: r`\frac{1}{x^{2}${R}}`,
    fEx: `1/(x^2*sqrt(x^2 + ${a2}))`,
    Ftex: F,
    Fex: a2 === 1 ? `-sqrt(x^2 + 1)/x` : `-sqrt(x^2 + ${a2})/(${a2}*x)`,
    why: r`Aparece el radical $\sqrt{x^{2} + ${a2}}$ (forma $\sqrt{x^{2} + a^{2}}$) y no hay una función cuya derivada acompañe al integrando: es el caso de la sustitución trigonométrica.`,
    start: r`Haz $x = ${a === 1 ? '' : a}\tan\theta$.`,
    choose: true,
    domain: { x: [0.4, 6] },
    seconds: 200,
    hints: [r`Con $x = ${a === 1 ? '' : a}\tan\theta$ el radical se vuelve $${a === 1 ? '' : a}\sec\theta$.`, r`Al final tendrás una integral de $\frac{\cos\theta}{\sen^{2}\theta}$; usa $w = \sen\theta$.`],
    steps: [
      step(r`Técnica: **sustitución trigonométrica**. El radical $\sqrt{x^{2} + ${a2}}$ sugiere $x = ${a === 1 ? '' : a}\tan\theta$ (para $x > 0$), con $\dd x = ${a === 1 ? '' : a}\sec^{2}\theta\,\dd\theta$.`, r`\sqrt{x^{2} + ${a2}} = ${a === 1 ? '' : a}\sec\theta`, { prompt: r`Con $x = ${a === 1 ? '' : a}\tan\theta$, ¿cuánto vale $\sqrt{x^{2} + ${a2}}$ en términos de $\theta$? (escribe θ como theta)`, answer: ans.expr(a === 1 ? 'sec(theta)' : `${a}*sec(theta)`) }),
      step(r`Sustituye y simplifica.`, r`\int \frac{${a === 1 ? '' : a}\sec^{2}\theta\,\dd\theta}{${a2 === 1 ? '' : a2}\tan^{2}\theta\cdot ${a === 1 ? '' : a}\sec\theta} = ${a2 === 1 ? '' : r`\frac{1}{${a2}}`}\int \frac{\cos\theta}{\sen^{2}\theta}\,\dd\theta`),
      step(r`Integra con $w = \sen\theta$: $\int w^{-2}\,\dd w = -\frac{1}{w}$.`, r`-\frac{1}{${a2 === 1 ? '' : a2}\sen\theta}`),
      step(r`Regresa a $x$: en el triángulo con cateto opuesto $x$ y cateto adyacente $${a}$, $\sen\theta = \frac{x}{\sqrt{x^{2} + ${a2}}}$.`, r`${F} + C`),
    ],
  } as Inst;
}

function trigSub2(rng: Rng): Inst {
  const a = rng.pick([2, 3, 4, 5]);
  const a2 = a * a;
  const R = r`\sqrt{${a2} - x^{2}}`;
  const T: Term[] = [
    { c: Frac.of(1, 2), tex: r`x${R}`, ex: `x*sqrt(${a2} - x^2)` },
    { c: Frac.of(a2, 2), tex: r`\operatorname{arcsen}\frac{x}{${a}}`, ex: `asin(x/${a})` },
  ];
  return {
    tec: 'trig-sub',
    fTex: R,
    fEx: `sqrt(${a2} - x^2)`,
    Ftex: termsTex(T),
    Fex: termsEx(T),
    why: r`Es un radical $\sqrt{${a2} - x^{2}}$ solo, sin ninguna otra función que ayude: pide una sustitución trigonométrica.`,
    start: r`Haz $x = ${a}\sen\theta$.`,
    choose: false,
    domain: { x: [-a + 0.1, a - 0.1] },
    seconds: 200,
    hints: [r`Con $x = ${a}\sen\theta$ el radical se vuelve $${a}\cos\theta$.`, r`Te queda $\int \cos^{2}\theta\,\dd\theta$: usa $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$.`],
    steps: [
      step(r`Técnica: **sustitución trigonométrica**. Con $\sqrt{${a2} - x^{2}}$ haz $x = ${a}\sen\theta$, de modo que $\dd x = ${a}\cos\theta\,\dd\theta$.`, r`\sqrt{${a2} - x^{2}} = ${a}\cos\theta`, { prompt: r`Con $x = ${a}\sen\theta$, ¿cuánto vale $\sqrt{${a2} - x^{2}}$ en términos de $\theta$? (escribe θ como theta)`, answer: ans.expr(`${a}*cos(theta)`) }),
      step(r`Sustituye: el integrando se vuelve $${a}\cos\theta\cdot ${a}\cos\theta$.`, r`${a2}\int \cos^{2}\theta\,\dd\theta = ${fmt.frac(a2, 2)}\int \left(1 + \cos 2\theta\right)\dd\theta = ${fmt.frac(a2, 2)}\left(\theta + \sen\theta\cos\theta\right)`),
      step(r`Regresa a $x$: $\theta = \operatorname{arcsen}\frac{x}{${a}}$, $\sen\theta = \frac{x}{${a}}$ y $\cos\theta = \frac{${R}}{${a}}$.`, r`${termsTex(T)} + C`),
    ],
    def: { lo: 0, hi: a, loTex: '0', hiTex: String(a), valueEx: `${a2}pi/4`, evalTex: r`\left.${termsTex(T)}\right|_{0}^{${a}} = ${fmt.frac(a2, 2)}\cdot\frac{\pi}{2} - 0 = \frac{${a2}\pi}{4}` },
  } as Inst;
}

function trigSub3(rng: Rng, forDef = false): Inst {
  const trip = rng.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]] as const);
  const a = forDef ? trip[0] : rng.pick([1, 2, 3, 4, 5]);
  const a2 = a * a;
  const R = r`\sqrt{x^{2} + ${a2}}`;
  const F = r`\frac{x}{${a2 === 1 ? '' : a2}${R}}`;
  const value = Frac.of(trip[1], a2 * trip[2]);
  return {
    tec: 'trig-sub',
    fTex: r`\frac{1}{\left(x^{2} + ${a2}\right)^{3/2}}`,
    fEx: `1/(x^2 + ${a2})^(3/2)`,
    Ftex: F,
    Fex: a2 === 1 ? `x/sqrt(x^2 + 1)` : `x/(${a2}*sqrt(x^2 + ${a2}))`,
    why: r`Aparece $\left(x^{2} + ${a2}\right)^{3/2}$, es decir, un radical de la forma $\sqrt{x^{2} + a^{2}}$ elevado al cubo, y no hay una función cuya derivada acompañe: es una sustitución trigonométrica.`,
    start: r`Haz $x = ${a === 1 ? '' : a}\tan\theta$.`,
    choose: true,
    seconds: 180,
    hints: [r`Con $x = ${a === 1 ? '' : a}\tan\theta$ se tiene $x^{2} + ${a2} = ${a2 === 1 ? '' : a2}\sec^{2}\theta$.`, r`Al sustituir queda una integral de $\cos\theta$.`],
    steps: [
      step(r`Técnica: **sustitución trigonométrica**. Con $x^{2} + ${a2}$ elige $x = ${a === 1 ? '' : a}\tan\theta$, de modo que $\dd x = ${a === 1 ? '' : a}\sec^{2}\theta\,\dd\theta$.`, r`\left(x^{2} + ${a2}\right)^{3/2} = ${a ** 3 === 1 ? '' : a ** 3}\sec^{3}\theta`, { prompt: r`Con $x = ${a === 1 ? '' : a}\tan\theta$, ¿cuánto vale $\left(x^{2} + ${a2}\right)^{3/2}$ en términos de $\theta$? (escribe θ como theta)`, answer: ans.expr(a === 1 ? 'sec(theta)^3' : `${a ** 3}*sec(theta)^3`) }),
      step(r`Sustituye y simplifica.`, r`\int \frac{${a === 1 ? '' : a}\sec^{2}\theta\,\dd\theta}{${a ** 3 === 1 ? '' : a ** 3}\sec^{3}\theta} = ${a2 === 1 ? '' : r`\frac{1}{${a2}}`}\int \cos\theta\,\dd\theta = ${a2 === 1 ? '' : r`\frac{1}{${a2}}`}\sen\theta`),
      step(r`Regresa a $x$: en el triángulo con cateto opuesto $x$ y cateto adyacente $${a}$, $\sen\theta = \frac{x}{${R}}$.`, r`${F} + C`),
    ],
    def: forDef
      ? { lo: 0, hi: trip[1], loTex: '0', hiTex: String(trip[1]), valueEx: value.toExpr(), rational: value, evalTex: r`\left.${F}\right|_{0}^{${trip[1]}} = \frac{${trip[1]}}{${a2}\cdot ${trip[2]}} - 0 = ${fmt.num(value)}` }
      : undefined,
  } as Inst;
}

/* -------------------------------------------------------------------------- */
/*  Selección de familias por nivel                                            */
/* -------------------------------------------------------------------------- */

type Maker = (rng: Rng, level: Level) => Inst;

function pool(level: Level, forDef: boolean): Maker[] {
  const base: Maker[] = [uPot, uExp, (g) => uLn(g), pXExp, pLn, fracL, trigPar];
  if (level === 1) return forDef ? base.filter((m) => m !== (pLn as Maker)) : base;
  const l2: Maker[] = [...base, pXSen, trigImpar, (g) => trigSub3(g, forDef), (g) => (forDef ? tr2(g) : uExpFrac(g))];
  if (level === 2) return forDef ? [...l2, (g) => tr1(g)] : l2;
  const l3: Maker[] = [...l2, (g) => tr1(g), (g) => tr2(g), (g) => tr3(g), (g) => trigSub2(g)];
  return forDef ? l3 : [...l3, (g) => trigSub1(g), () => pArctan(), (g) => fracRep(g)];
}

function makeInst(rng: Rng, level: Level, forDef: boolean, onlyChoose = false): Inst {
  for (let i = 0; i < 100; i++) {
    const inst = rng.pick(pool(level, forDef))(rng, level);
    if (onlyChoose && !inst.choose) continue;
    if (forDef && !inst.def) continue;
    return inst;
  }
  return uPot(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

const ALL_TEC: Tec[] = ['sustitucion', 'partes', 'fracciones', 'trig', 'trig-sub'];

function eligeTecnica(rng: Rng, level: Level): Problem {
  // Nivel 3: más integrales «tramposas» (que parecen pedir otra técnica).
  const inst = makeInst(rng, level, false, true);
  const others = rng.shuffle(ALL_TEC.filter((t) => t !== inst.tec)).slice(0, 3);
  const options = [TEC_NAME[inst.tec], ...others.map((t) => TEC_NAME[t])];
  return {
    variant: 'elige-tecnica',
    statement: r`¿Qué técnica resuelve de la forma más directa la siguiente integral?

$$\int ${inst.fTex}\,\dd x$$`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [r`Fíjate en la estructura: ¿hay una función y su derivada? ¿un producto de tipos distintos? ¿un cociente de polinomios? ¿un radical?`],
    solution: [
      step(r`Observa la estructura del integrando. ${inst.why}`),
      step(r`Por eso conviene **${TEC_NAME[inst.tec].toLowerCase()}**. ${inst.start}`),
      step(r`Las otras opciones se reservan para otros casos: ${others.map((t) => TEC_WHEN[t]).join('; ')}.`),
    ],
  };
}

function integraIndefinida(rng: Rng, level: Level): Problem {
  const inst = makeInst(rng, level, false);
  return {
    variant: 'integra-indefinida',
    statement: r`Calcula la integral indefinida (escribe también la constante de integración $C$):

$$\int ${inst.fTex}\,\dd x$$`,
    answer: ans.antiderivative(inst.Fex, inst.domain ? { domain: inst.domain } : {}),
    answerLatex: `${inst.Ftex} + C`,
    oracle: { kind: 'antiderivative', f: inst.fEx },
    seconds: inst.seconds,
    hints: [...inst.hints.slice(0, 1), r`Fíjate en esto: ${inst.why}`].slice(0, 2),
    solution: inst.steps,
    traps: (inst.traps ?? []).map((t) => ({ answer: t.ex, message: t.message })),
  };
}

function integraDefinida(rng: Rng, level: Level): Problem {
  const inst = makeInst(rng, level, true);
  const d = inst.def!;
  const rational = d.rational !== undefined;
  const answer: SimpleAnswer = rational ? ans.frac(d.rational!.n, d.rational!.d) : ans.exact(d.valueEx);
  return {
    variant: 'integra-definida',
    statement: r`Calcula el valor exacto de la integral definida. ${rational ? 'Escribe el resultado como entero o fracción simplificada.' : 'Deja el resultado en forma exacta (con $e$, $\\pi$ o $\\ln$ según corresponda).'}

$$\int_{${d.loTex}}^{${d.hiTex}} ${inst.fTex}\,\dd x$$`,
    answer,
    oracle: { kind: 'integral', f: inst.fEx, a: d.lo, b: d.hi },
    seconds: inst.seconds + 40,
    hints: [r`Primero encuentra una antiderivada con la técnica adecuada: ${inst.why}`, r`Después evalúa con el Teorema Fundamental del Cálculo: $F(b) - F(a)$.`],
    solution: [
      ...inst.steps.slice(0, -1),
      step(inst.steps[inst.steps.length - 1]!.text, inst.steps[inst.steps.length - 1]!.math?.replace(/ \+ C$/, ''), inst.steps[inst.steps.length - 1]!.ask),
      step(r`Aplica el Teorema Fundamental del Cálculo: evalúa la antiderivada en los límites y resta.`, d.evalTex),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/estrategia',

  lesson: {
    intro: r`No existe una fórmula única para integrar: hay que **reconocer** qué tipo de integral tienes y elegir la técnica que la deshace con menos trabajo. Primero busca si basta una fórmula básica o una sustitución $u$; si el integrando es un producto de funciones de tipos distintos, piensa en partes; si es un cociente de polinomios, en fracciones parciales; si tiene potencias de seno y coseno o radicales, en técnicas trigonométricas.`,

    visual: {
      text: r`La tabla es un mapa de decisión: lee la columna \azul{«Qué ves»} y sigue la fila hasta la \verde{técnica}. Primero revisa siempre si una \azul{función y su derivada} están a la vista (sustitución $u$): es la técnica más barata y la que más se pasa por alto. Si no, busca productos de \naranja{tipos distintos} (partes), \rojo{cocientes de polinomios} (fracciones parciales), o \morado{radicales} y potencias de seno y coseno (técnicas trigonométricas).

En la gráfica, la función $f(x) = \dfrac{x}{\sqrt{9 - x^{2}}}$ tiene un radical, pero su integral es $-\sqrt{9 - x^{2}}$, la curva \verde{verde}: una simple sustitución $u$ alcanzó, sin trigonometría.`,
      figures: [
        {
          figure: table({
            headers: [r`Qué ves`, r`Técnica`, r`Ejemplo`],
            rows: [
              [r`\azul{Una función y su derivada} (salvo constante)`, r`\verde{Sustitución $u$}`, r`$\int x e^{x^{2}}\,\dd x$`],
              [r`\naranja{Producto de tipos distintos} (polinomio por exponencial, trigonométrica o logaritmo)`, r`\verde{Por partes}`, r`$\int x\ln x\,\dd x$`],
              [r`\rojo{Cociente de polinomios}`, r`\verde{Fracciones parciales} (dividir antes si hace falta)`, r`$\int \dfrac{3x + 1}{(x-1)(x+2)}\,\dd x$`],
              [r`Potencias de seno y coseno`, r`\verde{Identidades o separar un factor}`, r`$\int \sen^{3}x\cos^{2}x\,\dd x$`],
              [r`\morado{Radical} $\sqrt{a^{2} \pm x^{2}}$ o $\sqrt{x^{2} - a^{2}}$ sin otra pista`, r`\verde{Sustitución trigonométrica}`, r`$\int \dfrac{\dd x}{x^{2}\sqrt{x^{2} + 4}}$`],
            ],
            alt: `Tabla de decisión con cinco filas: lo que se ve en el integrando, la técnica que conviene y un ejemplo.`,
          }),
          caption: r`Mapa de decisión: de lo que ves a la técnica.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 4],
            fns: [
              { expr: 'x/sqrt(9 - x^2)', color: 'azul', label: r`f` },
              { expr: '-sqrt(9 - x^2)', color: 'verde', label: r`F` },
            ],
            vlines: [{ at: -3, color: 'gris', dashed: true }, { at: 3, color: 'gris', dashed: true }],
            alt: `Dos curvas en el intervalo de menos tres a tres: la azul es la función x sobre raíz de nueve menos x al cuadrado, que se dispara cerca de los extremos, y la verde es menos la raíz de nueve menos x al cuadrado, una semicircunferencia inferior.`,
          }),
          caption: r`La \azul{función} parece pedir trigonometría, pero su antiderivada \verde{verde} sale con $u = 9 - x^{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Integrar es como arreglar algo con una caja de herramientas: lo importante es elegir la herramienta correcta. Empieza siempre por la más sencilla. ¿Ves una función y, a su lado, su derivada? Entonces usa una sustitución. ' +
        'Si no, mira la forma del integrando. ¿Es un producto de dos tipos distintos de funciones, como un polinomio por una exponencial, o un logaritmo? Entonces integra por partes. ' +
        '¿Es una fracción con polinomios arriba y abajo? Descompón en fracciones parciales, dividiendo antes si el numerador es grande. ' +
        '¿Hay potencias de seno y coseno? Usa identidades o separa un factor. ¿Hay una raíz con equis al cuadrado más o menos un número, y nada más ayuda? Entonces sustitución trigonométrica. ' +
        'Y ojo con las trampas: una raíz no siempre pide trigonometría. Si arriba aparece la derivada de lo que está dentro de la raíz, una sustitución sencilla basta.',
      mnemonic: 'Primero la sustitución; después mira la forma: producto, fracción, trigonometría o raíz.',
      selfTalk: '¿Qué pregunta te haces primero ante una integral nueva, y por qué una raíz con equis en el numerador no siempre pide sustitución trigonométrica?',
    },

    reading: {
      text: r`**Definición.** Elegir una *estrategia de integración* es decidir, a partir de la forma del integrando, qué técnica lo reduce a una integral más sencilla o inmediata.

**Procedimiento.**

1. Simplifica el integrando si se puede (álgebra, identidades) y comprueba si es una integral básica.
2. Busca una **sustitución $u$**: una función cuya derivada, salvo constante, aparezca en el integrando.
3. Clasifica por la forma:
   - producto de funciones de tipos distintos: **por partes**, $\int u\,\dd v = uv - \int v\,\dd u$, con $u$ lo que se simplifica al derivar (logaritmos y funciones inversas primero, luego polinomios);
   - cociente de polinomios: **fracciones parciales**, dividiendo antes si el grado del numerador no es menor;
   - potencias de seno y coseno: separar un factor si una potencia es impar; identidades de ángulo mitad si ambas son pares;
   - radicales $\sqrt{a^{2} - x^{2}}$, $\sqrt{a^{2} + x^{2}}$, $\sqrt{x^{2} - a^{2}}$: **sustitución trigonométrica** ($x = a\sen\theta$, $a\tan\theta$, $a\sec\theta$).
4. Si una técnica no avanza, prueba otra o combina varias (una integral puede necesitar partes y luego sustitución).
5. Verifica derivando el resultado.

**Notas.**

- Un radical no obliga a usar trigonometría: $\int \frac{x}{\sqrt{9 - x^{2}}}\,\dd x$ se resuelve con $u = 9 - x^{2}$.
- Para definidas, calcula una antiderivada y evalúa $F(b) - F(a)$ (o cambia los límites al sustituir).
- Hay integrales sin antiderivada elemental, como $\int e^{-x^{2}}\,\dd x$.`,
      terms: [
        { term: 'Sustitución $u$', def: r`Cambio de variable $u = g(x)$ que convierte $\int f(g(x))\,g'(x)\,\dd x$ en $\int f(u)\,\dd u$.` },
        { term: 'Integración por partes', def: r`Fórmula $\int u\,\dd v = uv - \int v\,\dd u$, consecuencia de la regla del producto.` },
        { term: 'Sustitución trigonométrica', def: r`Cambio $x = a\sen\theta$, $a\tan\theta$ o $a\sec\theta$ que elimina un radical de la forma $\sqrt{a^{2} \pm x^{2}}$ o $\sqrt{x^{2} - a^{2}}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz tu propio **árbol de decisión** con diez integrales. 1) Escribe en tarjetas: $\int x\cos x\,\dd x$, $\int \frac{x}{x^{2} + 1}\,\dd x$, $\int \frac{5}{(x-1)(x+4)}\,\dd x$, $\int \sen^{2}x\,\dd x$, $\int \sqrt{4 - x^{2}}\,\dd x$, $\int \ln x\,\dd x$, $\int x e^{x^{2}}\,\dd x$ y tres más que inventes. 2) **Antes de calcular**, ordénalas en cinco montones: sustitución $u$, partes, fracciones parciales, trigonométrica y radical. 3) Resuelve una de cada montón y deriva tu resultado para comprobarlo. 4) Con la gráfica, mueve $a$ y observa que $f$ y su antiderivada $F$ siguen relacionadas igual: ¿en qué puntos $F$ tiene tangente horizontal?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 1, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          fns: [
            { expr: 'x/sqrt(a^2 + x^2)', color: 'azul' },
            { expr: 'sqrt(a^2 + x^2)', color: 'verde' },
          ],
          alt: `Dos curvas: la azul es x sobre raíz de a al cuadrado más x al cuadrado, que sube de menos uno a uno, y la verde es raíz de a al cuadrado más x al cuadrado, una curva en forma de V suavizada con mínimo en x igual a cero.`,
        }),
        readouts: [
          { label: r`Mínimo de $F$ (en $x = 0$)`, expr: 'a', decimals: 1 },
          { label: r`$F(a)$ (valor de la verde en $x = a$)`, expr: 'a*sqrt(2)', decimals: 3 },
        ],
        prompt: r`La \verde{verde} $F(x) = \sqrt{a^{2} + x^{2}}$ es una antiderivada de la \azul{azul} $f(x) = \frac{x}{\sqrt{a^{2} + x^{2}}}$ (se obtiene con $u = a^{2} + x^{2}$, sin trigonometría). Mueve $a$ y observa dónde $F$ tiene tangente horizontal y qué vale $f$ ahí.`,
      },
    },

    formulas: [
      r`\int u\,\dd v = uv - \int v\,\dd u`,
      r`\int f(g(x))\,g'(x)\,\dd x = \int f(u)\,\dd u, \quad u = g(x)`,
      r`\sqrt{a^{2} - x^{2}}: x = a\sen\theta \qquad \sqrt{a^{2} + x^{2}}: x = a\tan\theta`,
      r`\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}, \qquad \cos^{2}\theta = \frac{1 + \cos 2\theta}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$\int \frac{x}{\sqrt{9 - x^{2}}}\,\dd x$: «hay un radical, uso $x = 3\sen\theta$»`,
        right: r`$u = 9 - x^{2}$, $\dd u = -2x\,\dd x$ $\Rightarrow$ $-\sqrt{9 - x^{2}} + C$`,
        why: r`La sustitución trigonométrica es el último recurso con radicales: antes revisa si el numerador es la derivada de lo que está dentro del radical.`,
      },
      {
        wrong: r`$\int x\ln x\,\dd x$: «tomo $u = x$ y $\dd v = \ln x\,\dd x$»`,
        right: r`$u = \ln x$ y $\dd v = x\,\dd x$`,
        why: r`$\ln x$ no tiene una integral sencilla, así que no puede ser $\dd v$. Elige como $u$ lo que se simplifica al derivar (el logaritmo) y como $\dd v$ lo que sabes integrar.`,
      },
      {
        wrong: r`$\int \frac{2x + 4}{x^{2} + 4x + 5}\,\dd x$: «descompongo en fracciones parciales»`,
        right: r`$u = x^{2} + 4x + 5 \Rightarrow \ln\left(x^{2} + 4x + 5\right) + C$`,
        why: r`El numerador es la derivada del denominador, que además no se factoriza: la sustitución $u$ resuelve la integral de inmediato.`,
      },
    ],

    realWorld: r`Un ingeniero o un físico que se enfrenta a una integral nueva tiene que decidir en segundos qué método probar; los programas de álgebra computacional (como los que usan los ingenieros) siguen precisamente este orden de decisión.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(level === 1 ? ['elige-tecnica', 'integra-indefinida', 'integra-indefinida'] : VARIANTS);
    switch (v) {
      case 'elige-tecnica':
        return eligeTecnica(rng, level);
      case 'integra-definida':
        return integraDefinida(rng, level);
      default:
        return integraIndefinida(rng, level);
    }
  },
});

