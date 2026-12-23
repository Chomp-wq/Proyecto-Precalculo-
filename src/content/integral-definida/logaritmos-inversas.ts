/**
 * Integrales que producen ln|u|, arctan y arcsen (con sustitución sencilla).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  Inn, P, PI, cAnswer, cConst, cEx, cParen, cScale, cSub, cTex, cValue, fr, indefTex, intTex, ptEx, ptNum, ptTex, barTex, type Const, type Pt,
} from './_integral-definida-b';

const VARIANTS = ['logaritmo', 'arcotangente', 'arcoseno', 'definida'] as const;
type Variant = (typeof VARIANTS)[number];

type Step = ReturnType<typeof step>;

interface Spec {
  tex: string;
  ex: string;
  finalEx: string;
  domain?: [number, number];
  steps: Step[];
  hints: string[];
  traps?: { answer: string; message: string }[];
}

const LEADS = [
  (I: string) => r`Calcula $${I}$. Escribe la respuesta con $+ C$.`,
  (I: string) => r`Halla $${I}$. No olvides la constante de integración.`,
  (I: string) => r`Encuentra la antiderivada general: $${I}$.`,
];

const coefTex = (k: Frac, body: string): string => fmt.coef(k, body);
const coefEx = (k: Frac, body: string): string => ex.coef(k, body);
const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
const sgn = (n: number): string => (n < 0 ? '-' : '+');

/** Fracción k/body en LaTeX con k entero con signo. */
const fracTex = (k: number, den: string): string => (k < 0 ? r`-\frac{${-k}}{${den}}` : r`\frac{${k}}{${den}}`);

/* -------------------------------------------------------------------------- */
/*  Logaritmos                                                                 */
/* -------------------------------------------------------------------------- */

function lnSpec(rng: Rng, level: Level): Spec {
  const kinds = level === 1 ? ['lin', 'lin', 'cuad'] : level === 2 ? ['lin', 'cuad', 'cubo', 'exp', 'sen'] : ['lin-neg', 'tan', 'cot', 'xlnx', 'exp', 'sen', 'cubo'];
  const kind = rng.pick(kinds);

  if (kind === 'lin' || kind === 'lin-neg') {
    const a = kind === 'lin-neg' ? rng.pick([-2, -3, -4, -5]) : level === 1 ? rng.pick([1, 2, 3, 4, 5]) : rng.pick([2, 3, 4, 5, 6]);
    const b = level === 1 ? rng.int(1, 6) : rng.intNZ(-7, 7);
    const m = rng.intNZ(-4, 4);
    const k = level === 1 || rng.bool(0.4) ? a * Math.abs(m) * (a < 0 ? -1 : 1) : a < 0 ? rng.int(1, 7) : rng.intNZ(-7, 7);
    const lin = Inn.lin(a, b);
    const root = -b / a;
    const domain: [number, number] = a > 0 ? [root + 0.3, root + 5] : [root - 5, root - 0.3];
    const coef = fr(k, a);
    const finalEx = coefEx(coef, `ln(abs(${lin.ex}))`);
    const trapEx = Math.abs(a) > 1 ? coefEx(fr(k), `ln(abs(${lin.ex}))`) : undefined;
    return {
      tex: indefTex(fracTex(k, lin.tex)),
      ex: `${k}/(${lin.ex})`,
      finalEx,
      domain,
      steps: [
        step(r`El denominador es una función lineal: elige $u$ como ese denominador.`, r`u = ${lin.tex}`),
        step(r`Deriva para hallar $\dd u$ y despeja $\dd x$.`, r`\dd u = ${lin.dTex}\,\dd x \quad\Longrightarrow\quad \dd x = ${fmt.coef(fr(1, a), r`\dd u`)}`, {
          prompt: r`¿Cuánto vale $\dfrac{\dd u}{\dd x}$?`,
          answer: ans.num(a),
        }),
        step(r`Sustituye: el factor constante sale de la integral y queda $\int \frac{\dd u}{u}$.`, r`${indefTex(fracTex(k, lin.tex))} = ${coefTex(coef, r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`La antiderivada de $\frac{1}{u}$ es $\ln|u|$ (el valor absoluto porque $u$ puede ser negativo). Regresa a $x$.`, r`${coefTex(coef, r`\ln|u|`)} + C = ${coefTex(coef, r`\ln\left|${lin.tex}\right|`)} + C`),
      ],
      hints: [
        r`Todo lo que no es $\frac{1}{u}$ es una constante. Elige $u = ${lin.tex}$, cuyo diferencial es $\dd u = ${lin.dTex}\,\dd x$.`,
        r`Recuerda $\int \frac{\dd u}{u} = \ln|u| + C$ y que debes dividir entre $${a}$ por el factor de $\dd u$.`,
      ],
      traps: trapEx ? [{ answer: `${trapEx} + C`, message: r`Falta dividir entre $${a}$: como $\dd u = ${lin.dTex}\,\dd x$, hay que compensar ese factor.` }] : [],
    };
  }

  if (kind === 'cuad') {
    const c = rng.int(1, 9);
    const m = rng.int(1, level === 1 ? 4 : 5) * (level === 1 ? 1 : rng.pick([1, -1]));
    const k = 2 * m;
    const coef = fr(k, 2);
    return {
      tex: indefTex(fracTex(k, '') === '' ? '' : r`\frac{${k < 0 ? '-' : ''}${Math.abs(k)}x}{x^{2} + ${c}}`),
      ex: `${k}*x/(x^2 + ${c})`,
      finalEx: coefEx(coef, `ln(x^2 + ${c})`),
      steps: [
        step(r`Elige $u$ como el denominador: su derivada, $2x$, es (salvo una constante) el numerador.`, r`u = x^{2} + ${c}, \qquad \dd u = 2x\,\dd x`, {
          prompt: r`Si $u = x^{2} + ${c}$, ¿cuánto vale $\dfrac{\dd u}{\dd x}$?`,
          answer: ans.expr('2x'),
        }),
        step(r`Escribe el numerador con $\dd u$: $${k}x\,\dd x = ${fmt.coef(coef, r`\dd u`)}$.`, r`${indefTex(r`\frac{${k < 0 ? '-' : ''}${Math.abs(k)}x}{x^{2} + ${c}}`)} = ${coefTex(coef, r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`Integra: $\ln|u|$. Como $x^{2} + ${c} > 0$, no hacen falta barras al regresar a $x$.`, r`${coefTex(coef, r`\ln\left(x^{2} + ${c}\right)`)} + C`),
      ],
      hints: [
        r`El numerador es casi la derivada del denominador. Prueba $u = x^{2} + ${c}$ y $\dd u = 2x\,\dd x$.`,
        r`Después de sustituir te queda una constante por $\int \frac{\dd u}{u}$.`,
      ],
    };
  }

  if (kind === 'cubo') {
    const c = rng.int(1, 8);
    const m = rng.int(1, 4) * rng.pick([1, -1]);
    const k = 3 * m;
    const coef = fr(k, 3);
    const num = r`${k < 0 ? '-' : ''}${Math.abs(k)}x^{2}`;
    return {
      tex: indefTex(r`\frac{${num}}{x^{3} + ${c}}`),
      ex: `${k}*x^2/(x^3 + ${c})`,
      finalEx: coefEx(coef, `ln(abs(x^3 + ${c}))`),
      domain: [0.2, 4],
      steps: [
        step(r`Elige $u$ como el denominador: su derivada, $3x^{2}$, aparece en el numerador salvo una constante.`, r`u = x^{3} + ${c}, \qquad \dd u = 3x^{2}\,\dd x`, {
          prompt: r`Si $u = x^{3} + ${c}$, ¿cuánto vale $\dfrac{\dd u}{\dd x}$?`,
          answer: ans.expr('3x^2'),
        }),
        step(r`El numerador es $${k}x^{2}\,\dd x = ${fmt.coef(coef, r`\dd u`)}$. Reescribe todo en $u$.`, r`${indefTex(r`\frac{${num}}{x^{3} + ${c}}`)} = ${coefTex(coef, r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`Integra y regresa a $x$.`, r`${coefTex(coef, r`\ln\left|x^{3} + ${c}\right|`)} + C`),
      ],
      hints: [r`Prueba $u = x^{3} + ${c}$, con $\dd u = 3x^{2}\,\dd x$.`, r`El resultado es una constante por $\ln|u|$.`],
    };
  }

  if (kind === 'exp') {
    const c = rng.int(1, 6);
    const k = rng.intNZ(-5, 5);
    const num = r`${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}e^{x}`;
    return {
      tex: indefTex(r`\frac{${num}}{e^{x} + ${c}}`),
      ex: `${k}*e^x/(e^x + ${c})`,
      finalEx: coefEx(fr(k), `ln(e^x + ${c})`),
      steps: [
        step(r`Elige $u$ como el denominador: su derivada $e^{x}$ es el numerador (salvo la constante).`, r`u = e^{x} + ${c}, \qquad \dd u = e^{x}\,\dd x`),
        step(r`Reescribe la integral en $u$.`, r`${indefTex(r`\frac{${num}}{e^{x} + ${c}}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(fr(k), 1),
        }),
        step(r`Integra. Como $e^{x} + ${c} > 0$, basta $\ln$ sin barras.`, r`${coefTex(fr(k), r`\ln\left(e^{x} + ${c}\right)`)} + C`),
      ],
      hints: [r`Prueba $u = e^{x} + ${c}$, cuyo diferencial es $\dd u = e^{x}\,\dd x$.`, r`Queda una constante por $\int \frac{\dd u}{u}$.`],
    };
  }

  if (kind === 'sen') {
    const c = rng.int(2, 5);
    const k = rng.intNZ(-5, 5);
    const num = r`${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}\cos x`;
    return {
      tex: indefTex(r`\frac{${num}}{\sen x + ${c}}`),
      ex: `${k}*cos(x)/(sin(x) + ${c})`,
      finalEx: coefEx(fr(k), `ln(sin(x) + ${c})`),
      steps: [
        step(r`Elige $u$ como el denominador: $\dd u = \cos x\,\dd x$ aparece en el numerador.`, r`u = \sen x + ${c}, \qquad \dd u = \cos x\,\dd x`),
        step(r`Reescribe la integral en $u$.`, r`${indefTex(r`\frac{${num}}{\sen x + ${c}}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(fr(k), 1),
        }),
        step(r`Integra. Como $\sen x + ${c} \geq ${c - 1} > 0$, no hacen falta barras.`, r`${coefTex(fr(k), r`\ln\left(\sen x + ${c}\right)`)} + C`),
      ],
      hints: [r`Prueba $u = \sen x + ${c}$ y $\dd u = \cos x\,\dd x$.`, r`Es una constante por $\ln|u|$.`],
    };
  }

  if (kind === 'xlnx') {
    const k = rng.intNZ(-4, 4);
    return {
      tex: indefTex(fracTex(k, r`x\ln x`)),
      ex: `${k}/(x*ln(x))`,
      finalEx: coefEx(fr(k), 'ln(abs(ln(x)))'),
      domain: [1.5, 7],
      steps: [
        step(r`Elige $u = \ln x$: su derivada $\frac{1}{x}$ aparece como parte del denominador.`, r`u = \ln x, \qquad \dd u = \frac{1}{x}\,\dd x`),
        step(r`Separa $\frac{1}{x}\,\dd x$ y reescribe en $u$.`, r`${indefTex(fracTex(k, r`x\ln x`))} = ${coefTex(fr(k), r`\int \frac{1}{\ln x}\cdot\frac{\dd x}{x}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{u}`)}`),
        step(r`Integra y regresa a $x$ (válido para $x > 1$, donde $\ln x > 0$).`, r`${coefTex(fr(k), r`\ln\left|\ln x\right|`)} + C`),
      ],
      hints: [r`Prueba $u = \ln x$; su diferencial es $\dd u = \frac{\dd x}{x}$.`, r`Queda $\int \frac{\dd u}{u}$.`],
    };
  }

  if (kind === 'tan') {
    const k = rng.intNZ(-5, 5);
    const coef = fr(-k);
    return {
      tex: indefTex(coefTex(fr(k), r`\tan x`)),
      ex: `${k}*tan(x)`,
      finalEx: coefEx(coef, 'ln(abs(cos(x)))'),
      domain: [-1.2, 1.2],
      steps: [
        step(r`Escribe la tangente como cociente.`, r`${indefTex(coefTex(fr(k), r`\tan x`))} = ${indefTex(r`\frac{${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}\sen x}{\cos x}`)}`),
        step(r`Elige $u$ como el denominador; su derivada es $-\sen x$.`, r`u = \cos x, \qquad \dd u = -\sen x\,\dd x`, {
          prompt: r`Si $u = \cos x$, ¿cuánto vale $\dfrac{\dd u}{\dd x}$?`,
          answer: ans.expr('-sin(x)'),
        }),
        step(r`Reescribe: $\sen x\,\dd x = -\dd u$.`, r`${coefTex(coef, r`\int \frac{\dd u}{u}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`Integra y regresa a $x$.`, r`${coefTex(coef, r`\ln\left|\cos x\right|`)} + C`),
      ],
      hints: [r`Escribe $\tan x = \frac{\sen x}{\cos x}$ y elige $u = \cos x$.`, r`Cuidado con el signo: $\dd u = -\sen x\,\dd x$.`],
    };
  }

  // cot
  const k = rng.intNZ(-5, 5);
  return {
    tex: indefTex(coefTex(fr(k), r`\cot x`)),
    ex: `${k}*cos(x)/sin(x)`,
    finalEx: coefEx(fr(k), 'ln(abs(sin(x)))'),
    domain: [0.3, 2.8],
    steps: [
      step(r`Escribe la cotangente como cociente.`, r`${indefTex(coefTex(fr(k), r`\cot x`))} = ${indefTex(r`\frac{${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}\cos x}{\sen x}`)}`),
      step(r`Elige $u$ como el denominador: $\dd u = \cos x\,\dd x$ es el numerador.`, r`u = \sen x, \qquad \dd u = \cos x\,\dd x`),
      step(r`Reescribe en $u$.`, r`${coefTex(fr(k), r`\int \frac{\dd u}{u}`)}`, { prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{u}$?`, answer: ans.frac(fr(k), 1) }),
      step(r`Integra y regresa a $x$.`, r`${coefTex(fr(k), r`\ln\left|\sen x\right|`)} + C`),
    ],
    hints: [r`Escribe $\cot x = \frac{\cos x}{\sen x}$ y elige $u = \sen x$.`, r`Queda $\int \frac{\dd u}{u}$.`],
  };
}

/* -------------------------------------------------------------------------- */
/*  Arcotangente                                                               */
/* -------------------------------------------------------------------------- */

const argTex = (a: number, c: number, h = 0): string => {
  const inner = h === 0 ? (a === 1 ? 'x' : `${a}x`) : `x ${sgn(h)} ${Math.abs(h)}`;
  return c === 1 ? inner : r`\frac{${inner}}{${c}}`;
};
const argEx = (a: number, c: number, h = 0): string => {
  const inner = h === 0 ? (a === 1 ? 'x' : `${a}*x`) : `x ${sgn(h)} ${Math.abs(h)}`;
  return c === 1 ? inner : `(${inner})/${c}`;
};

function arctanSpec(rng: Rng, level: Level): Spec {
  const kind = level === 1 ? 'simple' : level === 2 ? rng.pick(['simple', 'escala', 'escala']) : rng.pick(['cuadrado', 'cuadrado', 'exp', 'sen']);

  if (kind === 'simple' || kind === 'escala') {
    const a = kind === 'simple' ? 1 : rng.pick([2, 3, 4]);
    const c = rng.pick([1, 2, 3, 4, 5].filter((v) => gcd(a, v) === 1));
    const m = c * a;
    const k = level === 1 ? c * rng.int(1, 3) : rng.intNZ(-8, 8);
    const coef = fr(k, a * c);
    const den = fmt.terms([[fr(a * a), 'x^{2}'], [fr(c * c), '']]);
    const denEx = ex.terms([[fr(a * a), 'x^2'], [fr(c * c), '']]);
    const body = fracTex(k, den);
    return {
      tex: indefTex(body),
      ex: `${k}/(${denEx})`,
      finalEx: coefEx(coef, `arctan(${argEx(a, c)})`),
      steps: [
        step(r`Saca $${c * c}$ como factor común del denominador para obtener la forma $1 + u^{2}$.`, r`${body} = ${fracTex(k, r`${c * c}\left(1 + ${a === 1 && c === 1 ? 'x' : r`\left(${argTex(a, c)}\right)`}^{2}\right)`)}`),
        step(r`Elige $u$ como lo que está al cuadrado y despeja $\dd x$.`, r`u = ${argTex(a, c)}, \qquad \dd u = ${fmt.coef(fr(a, c), r`\dd x`)}`),
        step(r`Sustituye. Todos los números salen de la integral y queda $\int \frac{\dd u}{1 + u^{2}}$.`, r`${indefTex(body)} = ${coefTex(coef, r`\int \frac{\dd u}{1 + u^{2}}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{1 + u^{2}}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`La antiderivada de $\frac{1}{1 + u^{2}}$ es $\arctan u$. Regresa a $x$.`, r`${coefTex(coef, r`\arctan u`)} + C = ${coefTex(coef, r`\arctan\left(${argTex(a, c)}\right)`)} + C`),
      ].map((s, i, arr) => (m === 0 ? arr[i]! : s)),
      hints: [
        r`Busca la forma $\int \frac{\dd u}{1 + u^{2}}$: factoriza $${c * c}$ en el denominador y toma $u = ${argTex(a, c)}$.`,
        r`Al integrar queda un múltiplo de $\arctan\left(${argTex(a, c)}\right)$; no olvides dividir entre $${a * c}$.`,
      ],
      traps: a * c > 1 ? [{ answer: `${coefEx(fr(k), `arctan(${argEx(a, c)})`)} + C`, message: r`Falta ajustar el coeficiente: al sustituir $u = ${argTex(a, c)}$ aparece un factor $\frac{1}{${a * c}}$ de $\dd x$.` }] : [],
    };
  }

  if (kind === 'cuadrado') {
    const c = rng.int(1, 4);
    const h = rng.intNZ(-4, 4);
    const k = c * rng.intNZ(-4, 4);
    const coef = fr(k, c);
    const den = fmt.terms([[fr(1), 'x^{2}'], [fr(2 * h), 'x'], [fr(h * h + c * c), '']]);
    const denEx = ex.terms([[fr(1), 'x^2'], [fr(2 * h), 'x'], [fr(h * h + c * c), '']]);
    const body = fracTex(k, den);
    const sq = r`\left(x ${sgn(h)} ${Math.abs(h)}\right)^{2} + ${c * c}`;
    return {
      tex: indefTex(body),
      ex: `${k}/(${denEx})`,
      finalEx: coefEx(coef, `arctan(${argEx(1, c, h)})`),
      steps: [
        step(r`El denominador no tiene la forma $1 + u^{2}$. Completa el cuadrado: $x^{2} ${sgn(2 * h)} ${2 * Math.abs(h)}x$ pide sumar y restar $${h * h}$.`, r`${den} = ${sq}`, {
          prompt: r`Al completar el cuadrado, el denominador queda como $(x + h)^{2}$ más un número. ¿Cuánto vale $h$?`,
          answer: ans.num(h),
        }),
        step(r`Saca $${c * c}$ como factor común para obtener $1 + u^{2}$ con $u = ${argTex(1, c, h)}$.`, r`${indefTex(body)} = ${coefTex(coef, r`\int \frac{\dd u}{1 + u^{2}}`)}`, {
          prompt: r`Si $u = ${argTex(1, c, h)}$, ¿qué número multiplica a $\int \frac{\dd u}{1 + u^{2}}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`Integra con $\arctan u$ y regresa a $x$.`, r`${coefTex(coef, r`\arctan\left(${argTex(1, c, h)}\right)`)} + C`),
      ],
      hints: [r`Completa el cuadrado en el denominador: $${den} = (x ${sgn(h)} ${Math.abs(h)})^{2} + ${c * c}$.`, r`Después usa $u = ${argTex(1, c, h)}$ y la forma $\int \frac{\dd u}{1 + u^{2}} = \arctan u$.`],
    };
  }

  if (kind === 'exp') {
    const k = rng.intNZ(-5, 5);
    const num = r`${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}e^{x}`;
    return {
      tex: indefTex(r`\frac{${num}}{1 + e^{2x}}`),
      ex: `${k}*e^x/(1 + e^(2x))`,
      finalEx: coefEx(fr(k), 'arctan(e^x)'),
      steps: [
        step(r`Nota que $e^{2x} = \left(e^{x}\right)^{2}$ y que la derivada de $e^{x}$ aparece en el numerador. Elige $u = e^{x}$.`, r`u = e^{x}, \qquad \dd u = e^{x}\,\dd x`),
        step(r`Reescribe en $u$.`, r`${indefTex(r`\frac{${num}}{1 + e^{2x}}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{1 + u^{2}}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{1 + u^{2}}$?`,
          answer: ans.frac(fr(k), 1),
        }),
        step(r`Integra con $\arctan u$ y regresa a $x$.`, r`${coefTex(fr(k), r`\arctan\left(e^{x}\right)`)} + C`),
      ],
      hints: [r`Escribe $e^{2x} = (e^{x})^{2}$ y prueba $u = e^{x}$.`, r`Queda un múltiplo de $\arctan u$.`],
    };
  }

  const k = rng.intNZ(-5, 5);
  const num = r`${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}\cos x`;
  return {
    tex: indefTex(r`\frac{${num}}{1 + \sen^{2} x}`),
    ex: `${k}*cos(x)/(1 + sin(x)^2)`,
    finalEx: coefEx(fr(k), 'arctan(sin(x))'),
    steps: [
      step(r`Elige $u = \sen x$: su derivada $\cos x$ está en el numerador y el denominador es $1 + u^{2}$.`, r`u = \sen x, \qquad \dd u = \cos x\,\dd x`),
      step(r`Reescribe en $u$.`, r`${indefTex(r`\frac{${num}}{1 + \sen^{2} x}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{1 + u^{2}}`)}`, {
        prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{1 + u^{2}}$?`,
        answer: ans.frac(fr(k), 1),
      }),
      step(r`Integra con $\arctan u$ y regresa a $x$.`, r`${coefTex(fr(k), r`\arctan\left(\sen x\right)`)} + C`),
    ],
    hints: [r`Prueba $u = \sen x$, con $\dd u = \cos x\,\dd x$.`, r`Queda un múltiplo de $\arctan u$.`],
  };
}

/* -------------------------------------------------------------------------- */
/*  Arcoseno                                                                   */
/* -------------------------------------------------------------------------- */

function arcsinSpec(rng: Rng, level: Level): Spec {
  const kind = level === 1 ? 'simple' : level === 2 ? rng.pick(['simple', 'escala']) : rng.pick(['desplazado', 'desplazado', 'exp']);

  if (kind === 'simple' || kind === 'escala') {
    const a = kind === 'simple' ? 1 : rng.pick([2, 3, 4]);
    const c = rng.pick([1, 2, 3, 4, 5, 6].filter((v) => gcd(a, v) === 1));
    const k = level === 1 ? rng.intNZ(-5, 5) : a * rng.intNZ(-4, 4);
    const coef = fr(k, a);
    const rad = a === 1 ? r`${c * c} - x^{2}` : r`${c * c} - ${a * a}x^{2}`;
    const radEx = a === 1 ? `${c * c} - x^2` : `${c * c} - ${a * a}*x^2`;
    const lim = (0.8 * c) / a;
    const body = fracTex(k, r`\sqrt{${rad}}`);
    return {
      tex: indefTex(body),
      ex: `${k}/sqrt(${radEx})`,
      finalEx: coefEx(coef, `arcsin(${argEx(a, c)})`),
      domain: [-lim, lim],
      steps: [
        step(c === 1 ? r`El radicando ya tiene la forma $1 - u^{2}$ con $u = ${argTex(a, c)}$.` : r`Escribe el radicando como $${c * c}\left(1 - u^{2}\right)$ con $u = ${argTex(a, c)}$, para sacar $${c}$ de la raíz.`, r`\sqrt{${rad}} = ${c === 1 ? '' : c}\sqrt{1 - \left(${argTex(a, c)}\right)^{2}}`),
        step(r`Despeja $\dd x$ con $\dd u = ${fmt.coef(fr(a, c), r`\dd x`)}$ y reescribe: aparece $\int \frac{\dd u}{\sqrt{1 - u^{2}}}$.`, r`${indefTex(body)} = ${coefTex(coef, r`\int \frac{\dd u}{\sqrt{1 - u^{2}}}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{\sqrt{1 - u^{2}}}$?`,
          answer: ans.frac(coef, 1),
        }),
        step(r`La antiderivada de $\frac{1}{\sqrt{1 - u^{2}}}$ es $\arcsen u$. Regresa a $x$.`, r`${coefTex(coef, r`\arcsen\left(${argTex(a, c)}\right)`)} + C`),
      ],
      hints: [
        r`Busca la forma $\frac{1}{\sqrt{1 - u^{2}}}$: saca $${c * c}$ del radicando y toma $u = ${argTex(a, c)}$.`,
        r`La antiderivada es un múltiplo de $\arcsen\left(${argTex(a, c)}\right)$; revisa el factor de $\dd x$.`,
      ],
    };
  }

  if (kind === 'desplazado') {
    const h = rng.intNZ(-2, 2);
    // El intervalo (-h - c, -h + c) contiene al 0: así el motor encuentra puntos de prueba válidos.
    const c = rng.int(Math.abs(h) + 1, 5);
    const k = rng.intNZ(-5, 5);
    const rad = r`${c * c} - \left(x ${sgn(h)} ${Math.abs(h)}\right)^{2}`;
    const radEx = `${c * c} - (x ${sgn(h)} ${Math.abs(h)})^2`;
    const body = fracTex(k, r`\sqrt{${rad}}`);
    const center = -h;
    return {
      tex: indefTex(body),
      ex: `${k}/sqrt(${radEx})`,
      finalEx: coefEx(fr(k), `arcsin(${argEx(1, c, h)})`),
      domain: [center - 0.8 * c, center + 0.8 * c],
      steps: [
        step(r`Saca $${c * c}$ del radicando para obtener $1 - u^{2}$, con $u = ${argTex(1, c, h)}$.`, r`\sqrt{${rad}} = ${c === 1 ? '' : c}\sqrt{1 - \left(${argTex(1, c, h)}\right)^{2}}`),
        step(r`Como $\dd u = ${fmt.coef(fr(1, c), r`\dd x`)}$, el factor $${c}$ del radical se cancela.`, r`${indefTex(body)} = ${coefTex(fr(k), r`\int \frac{\dd u}{\sqrt{1 - u^{2}}}`)}`, {
          prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{\sqrt{1 - u^{2}}}$?`,
          answer: ans.frac(fr(k), 1),
        }),
        step(r`Integra con $\arcsen u$ y regresa a $x$.`, r`${coefTex(fr(k), r`\arcsen\left(${argTex(1, c, h)}\right)`)} + C`),
      ],
      hints: [r`El radicando es $${c * c}$ menos un cuadrado: saca $${c * c}$ y toma $u = ${argTex(1, c, h)}$.`, r`Queda un múltiplo de $\arcsen u$.`],
    };
  }

  const k = rng.intNZ(-5, 5);
  const num = r`${k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}e^{x}`;
  return {
    tex: indefTex(r`\frac{${num}}{\sqrt{1 - e^{2x}}}`),
    ex: `${k}*e^x/sqrt(1 - e^(2x))`,
    finalEx: coefEx(fr(k), 'arcsin(e^x)'),
    domain: [-4, -0.3],
    steps: [
      step(r`Escribe $e^{2x} = \left(e^{x}\right)^{2}$ y elige $u = e^{x}$: su derivada está en el numerador.`, r`u = e^{x}, \qquad \dd u = e^{x}\,\dd x`),
      step(r`Reescribe en $u$.`, r`${indefTex(r`\frac{${num}}{\sqrt{1 - e^{2x}}}`)} = ${coefTex(fr(k), r`\int \frac{\dd u}{\sqrt{1 - u^{2}}}`)}`, {
        prompt: r`¿Qué número multiplica a $\int \frac{\dd u}{\sqrt{1 - u^{2}}}$?`,
        answer: ans.frac(fr(k), 1),
      }),
      step(r`Integra con $\arcsen u$ y regresa a $x$ (válido donde $e^{x} < 1$, es decir $x < 0$).`, r`${coefTex(fr(k), r`\arcsen\left(e^{x}\right)`)} + C`),
    ],
    hints: [r`Prueba $u = e^{x}$ y $\dd u = e^{x}\,\dd x$.`, r`Queda un múltiplo de $\arcsen u$.`],
  };
}

function indefinite(rng: Rng, level: Level, variant: Variant): Problem {
  const s = variant === 'logaritmo' ? lnSpec(rng, level) : variant === 'arcotangente' ? arctanSpec(rng, level) : arcsinSpec(rng, level);
  return {
    variant,
    statement: rng.pick(LEADS)(s.tex),
    answer: ans.antiderivative(s.finalEx, s.domain ? { domain: { x: s.domain } } : {}),
    oracle: { kind: 'antiderivative', f: s.ex },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: s.hints,
    solution: s.steps,
    traps: s.traps ?? [],
  };
}

/* -------------------------------------------------------------------------- */
/*  Definidas con resultado exacto                                             */
/* -------------------------------------------------------------------------- */

interface DefSpec {
  fTex: string;
  fEx: string;
  a: Pt;
  b: Pt;
  val: Const;
  steps: Step[];
  hints: string[];
}

const lnC = (n: number, c: Frac): Const => ({ rat: Frac.ZERO, ext: { [`ln(${n})`]: c } });
const piC = (c: Frac): Const => ({ rat: Frac.ZERO, ext: { pi: c } });

function defSpec(rng: Rng, level: Level): DefSpec {
  const kinds = level === 1 ? ['ln-lin', 'atan', 'asin'] : level === 2 ? ['ln-lin', 'ln-cuad', 'atan', 'asin', 'tan'] : ['ln-lin', 'ln-cuad', 'atan', 'asin', 'tan', 'atan-esc'];
  for (let i = 0; i < 200; i++) {
    const kind = rng.pick(kinds);
    if (kind === 'ln-lin') {
      const p = rng.pick(level === 1 ? [1, 2] : [1, 2, 3, 4]);
      const q = rng.int(1, 3);
      const b = rng.int(1, 5);
      const nn = p * b + q;
      if (nn % q !== 0 || nn / q < 2 || nn / q > 9) continue;
      const n = nn / q;
      // ∫_0^b k/(px+q) = (k/p) ln((pb+q)/q) = (k/p) ln n
      const k = level === 1 ? p * rng.int(1, 4) : rng.intNZ(-6, 6);
      const lin = Inn.lin(p, q);
      const coef = fr(k, p);
      const val = lnC(n, coef);
      const F = coefTex(coef, r`\ln\left|${lin.tex}\right|`);
      return {
        fTex: fracTex(k, lin.tex),
        fEx: `${k}/(${lin.ex})`,
        a: P(0),
        b: P(b),
        val,
        steps: [
          step(r`Con $u = ${lin.tex}$ se tiene $\dd u = ${fmt.coef(fr(p), r`\dd x`)}$; una antiderivada es un múltiplo de $\ln|u|$.`, r`\int ${fracTex(k, lin.tex)}\,\dd x = ${F}`, {
            prompt: r`¿Qué número multiplica a $\ln\left|${lin.tex}\right|$?`,
            answer: ans.frac(coef, 1),
          }),
          step(r`Evalúa en los límites: superior menos inferior. En este intervalo $${lin.tex} > 0$.`, r`${barTex(F, '0', String(b))} = ${coefTex(coef, r`\left(\ln ${nn} - \ln ${q}\right)`)}`),
          step(r`Usa $\ln a - \ln b = \ln\frac{a}{b}$ para simplificar.`, r`${coefTex(coef, r`\ln ${n}`)} = ${cTex(val)}`),
        ],
        hints: [r`Una antiderivada de $\frac{k}{${lin.tex}}$ es un múltiplo de $\ln\left|${lin.tex}\right|$; recuerda dividir entre $${p}$.`, r`Al evaluar queda una diferencia de logaritmos: combínala en un solo $\ln$.`],
      };
    }
    if (kind === 'ln-cuad') {
      const cc = rng.pick([1, 2, 4, 5, 8]);
      const b = rng.int(1, 4);
      const nn = b * b + cc;
      if (nn % cc !== 0 || nn / cc < 2) continue;
      const n = nn / cc;
      const m = rng.int(1, 4);
      const k = 2 * m;
      const coef = fr(k, 2);
      const val = lnC(n, coef);
      const F = coefTex(coef, r`\ln\left(x^{2} + ${cc}\right)`);
      return {
        fTex: r`\frac{${k}x}{x^{2} + ${cc}}`,
        fEx: `${k}*x/(x^2 + ${cc})`,
        a: P(0),
        b: P(b),
        val,
        steps: [
          step(r`Con $u = x^{2} + ${cc}$, $\dd u = 2x\,\dd x$: el numerador $${k}x\,\dd x$ es $${m}\,\dd u$.`, r`\int \frac{${k}x}{x^{2} + ${cc}}\,\dd x = ${F}`, {
            prompt: r`¿Qué número multiplica a $\ln\left(x^{2} + ${cc}\right)$?`,
            answer: ans.frac(coef, 1),
          }),
          step(r`Evalúa en los límites.`, r`${barTex(F, '0', String(b))} = ${coefTex(coef, r`\left(\ln ${nn} - \ln ${cc}\right)`)}`),
          step(r`Combina los logaritmos en uno solo.`, r`${coefTex(coef, r`\ln ${n}`)} = ${cTex(val)}`),
        ],
        hints: [r`Prueba $u = x^{2} + ${cc}$, con $\dd u = 2x\,\dd x$.`, r`Al evaluar, $\ln ${nn} - \ln ${cc} = \ln ${n}$.`],
      };
    }
    if (kind === 'tan') {
      const k = rng.intNZ(-4, 4);
      const lim = rng.pick([
        { b: PI(1, 3), n: 2, f: fr(1), bTex: r`\frac{\pi}{3}`, cosB: r`\frac{1}{2}`, why: r`\cos\frac{\pi}{3} = \frac{1}{2}` },
        { b: PI(1, 4), n: 2, f: fr(1, 2), bTex: r`\frac{\pi}{4}`, cosB: r`\frac{\sqrt{2}}{2}`, why: r`\cos\frac{\pi}{4} = \frac{\sqrt{2}}{2}` },
      ]);
      const coef = fr(k).mul(lim.f);
      const val = lnC(lim.n, coef);
      return {
        fTex: coefTex(fr(k), r`\tan x`),
        fEx: `${k}*tan(x)`,
        a: P(0),
        b: lim.b,
        val,
        steps: [
          step(r`Con $\tan x = \frac{\sen x}{\cos x}$ y $u = \cos x$: una antiderivada de $\tan x$ es $-\ln|\cos x|$.`, r`\int ${coefTex(fr(k), r`\tan x`)}\,\dd x = ${coefTex(fr(-k), r`\ln\left|\cos x\right|`)}`),
          step(r`Evalúa en los límites: $\cos 0 = 1$ y $${lim.why}$.`, r`${coefTex(fr(-k), r`\left(\ln ${lim.cosB} - \ln 1\right)`)}`),
          step(r`Como $\ln\frac{1}{2} = -\ln 2$ y $\ln\frac{\sqrt{2}}{2} = -\frac{1}{2}\ln 2$, simplifica.`, r`${cTex(val)}`),
        ],
        hints: [r`$\int \tan x\,\dd x = -\ln|\cos x| + C$.`, r`Al evaluar aparece $\ln$ de un valor menor que $1$: es negativo, y el signo menos delante lo compensa.`],
      };
    }
    if (kind === 'atan' || kind === 'atan-esc') {
      const c = rng.int(1, 4);
      const [aU, bU, lab] = rng.pick([
        [0, 1, 4],
        [-1, 1, 2],
        [-1, 0, 4],
      ] as const);
      const aa = aU * c;
      const bb = bU * c;
      const k = level === 1 ? c * rng.int(1, 3) : rng.intNZ(-6, 6);
      const coef = fr(k, c);
      // ∫ k/(x²+c²) = (k/c)[arctan(x/c)]; π/4 por cada unidad.
      const val = piC(coef.mul(fr(lab === 2 ? 1 : 1, lab === 2 ? 2 : 4)));
      void lab;
      const den = r`x^{2} + ${c * c}`;
      const AT = c === 1 ? r`\arctan x` : r`\arctan\frac{x}{${c}}`;
      const UU = c === 1 ? 'x' : r`\frac{x}{${c}}`;
      const F = coefTex(coef, AT);
      const real = val;
      return {
        fTex: fracTex(k, den),
        fEx: `${k}/(x^2 + ${c * c})`,
        a: P(aa),
        b: P(bb),
        val: real,
        steps: [
          step(r`Saca $${c * c}$ del denominador y usa $u = ${UU}$: una antiderivada es un múltiplo de $${AT}$.`, r`\int ${fracTex(k, den)}\,\dd x = ${F}`, {
            prompt: r`¿Qué número multiplica a $${AT}$?`,
            answer: ans.frac(coef, 1),
          }),
          step(r`Evalúa en los límites. Los valores de $\arctan$ en $-1$, $0$ y $1$ son $-\frac{\pi}{4}$, $0$ y $\frac{\pi}{4}$.`, r`${barTex(F, String(aa), String(bb))} = ${coefTex(coef, r`\left(\arctan ${bU} - \arctan ${aU < 0 ? r`\left(${aU}\right)` : aU}\right)`)}`),
          step(r`Simplifica con esos valores.`, r`${cTex(real)}`),
        ],
        hints: [r`La antiderivada es un múltiplo de $${AT}$${c === 1 ? '.' : r`; revisa el factor $\frac{1}{${c}}$.`}`, r`Con $\arctan 1 = \frac{\pi}{4}$ y $\arctan 0 = 0$ evalúas sin calculadora.`],
      };
    }
    // asin
    const c = rng.pick([2, 4, 6]);
    const lim = rng.pick([
      { a: 0, b: c / 2, v: fr(1, 6), A: '0', B: r`\frac{\pi}{6}` },
      { a: -c / 2, b: c / 2, v: fr(1, 3), A: '', B: '' },
    ]);
    const k = level === 1 ? rng.int(1, 5) : rng.intNZ(-6, 6);
    const val = piC(fr(k).mul(lim.v));
    const F = coefTex(fr(k), r`\arcsen\frac{x}{${c}}`);
    const rad = r`${c * c} - x^{2}`;
    return {
      fTex: fracTex(k, r`\sqrt{${rad}}`),
      fEx: `${k}/sqrt(${c * c} - x^2)`,
      a: P(lim.a),
      b: P(lim.b),
      val,
      steps: [
        step(r`Con $u = \frac{x}{${c}}$ el radical queda $${c}\sqrt{1 - u^{2}}$ y $\dd x = ${c}\,\dd u$: una antiderivada es $\arcsen\frac{x}{${c}}$.`, r`\int ${fracTex(k, r`\sqrt{${rad}}`)}\,\dd x = ${F}`, {
          prompt: r`¿Qué número multiplica a $\arcsen\frac{x}{${c}}$?`,
          answer: ans.num(k),
        }),
        step(r`Evalúa en los límites. Como $\arcsen\frac{1}{2} = \frac{\pi}{6}$, $\arcsen 0 = 0$ y $\arcsen\left(-\frac{1}{2}\right) = -\frac{\pi}{6}$, no necesitas calculadora.`, r`${barTex(F, String(lim.a), String(lim.b))} = ${coefTex(fr(k), lim.a === 0 ? r`\left(\arcsen\frac{1}{2} - \arcsen 0\right)` : r`\left(\arcsen\frac{1}{2} - \arcsen\left(-\frac{1}{2}\right)\right)`)}`),
        step(r`Simplifica.`, r`${cTex(val)}`),
      ],
      hints: [r`La antiderivada es $${k}\arcsen\frac{x}{${c}}$: aquí el factor de $\dd u$ y el del radical se cancelan.`, r`Los límites hacen que $\frac{x}{${c}}$ valga $0$ o $\pm\frac{1}{2}$: usa $\arcsen\frac{1}{2} = \frac{\pi}{6}$.`],
    };
  }
  throw new Error('definida: sin ejercicio válido');
}

function definida(rng: Rng, level: Level): Problem {
  const s = defSpec(rng, level);
  const aT = ptTex(s.a);
  const bT = ptTex(s.b);
  const I = intTex(aT, bT, s.fTex);
  const v = cValue(s.val);
  void v;
  return {
    variant: 'definida',
    statement: rng.pick([r`Evalúa $${I}$. Da el valor exacto.`, r`Calcula el valor exacto de $${I}$.`]),
    answer: cAnswer(s.val),
    oracle: { kind: 'integral', f: s.fEx, a: s.a.pi ? ptEx(s.a) : ptNum(s.a), b: s.b.pi ? ptEx(s.b) : ptNum(s.b) },
    seconds: level === 1 ? 100 : level === 2 ? 150 : 200,
    hints: s.hints,
    solution: s.steps,
    traps: [],
  };
}

void cConst;
void cEx;
void cParen;
void cScale;
void cSub;

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/logaritmos-inversas',

  lesson: {
    intro: r`Tres antiderivadas completan tu tabla: $\int \frac{\dd u}{u} = \ln|u| + C$, $\int \frac{\dd u}{1 + u^{2}} = \arctan u + C$ y $\int \frac{\dd u}{\sqrt{1 - u^{2}}} = \arcsen u + C$. Con una sustitución sencilla, una gran variedad de fracciones se reduce a una de estas tres formas.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{1}{1 + x^{2}}$ y la \naranja{naranja} es $F(x) = \arctan x$. La naranja crece más rápido donde la azul es más alta (cerca de $x = 0$) y se aplana a ambos lados: nunca pasa de $\frac{\pi}{2}$ ni baja de $-\frac{\pi}{2}$. Eso significa que el área \azul{total} bajo la campana es exactamente $\pi$.

Tres formas, tres antiderivadas:

$$\int \frac{\dd \rojo{u}}{\rojo{u}} = \ln|\rojo{u}| + C \qquad \int \frac{\dd \rojo{u}}{1 + \rojo{u}^{2}} = \arctan \rojo{u} + C \qquad \int \frac{\dd \rojo{u}}{\sqrt{1 - \rojo{u}^{2}}} = \arcsen \rojo{u} + C$$

Tu trabajo es reconocer cuál es y elegir \rojo{$u$}.`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-2, 2],
            fns: [
              { expr: '1/(1+x^2)', color: 'azul', label: r`f(x)` },
              { expr: 'atan(x)', color: 'naranja', label: r`F(x)=\arctan x` },
            ],
            areas: [{ expr: '1/(1+x^2)', from: -4, to: 4, color: 'azul' }],
            alt: `Campana azul uno entre uno más x al cuadrado con su área sombreada entre menos cuatro y cuatro, y curva naranja arcotangente de x que crece y se aplana hacia más y menos pi medios.`,
          }),
          caption: r`\azul{$\frac{1}{1 + x^{2}}$} y su antiderivada \naranja{$\arctan x$}.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-3, 3],
            fns: [
              { expr: '1/x', color: 'azul', label: r`f(x)=\frac{1}{x}` },
              { expr: 'ln(abs(x))', color: 'naranja', label: r`F(x)=\ln|x|` },
            ],
            alt: `Hipérbola azul uno entre x y curva naranja logaritmo de valor absoluto de x, definida a la izquierda y a la derecha del cero.`,
          }),
          caption: r`\azul{$\frac{1}{x}$} y \naranja{$\ln|x|$}: la antiderivada existe a ambos lados de $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay tres antiderivadas que conviene reconocer de inmediato. La primera: la integral de uno entre u es el logaritmo natural del valor absoluto de u. La segunda: la integral de uno entre uno más u al cuadrado es el arcotangente de u. La tercera: la integral de uno entre la raíz de uno menos u al cuadrado es el arcoseno de u. ' +
        'Casi nunca aparecen tan limpias, así que el trabajo es disfrazar la integral para que se parezca a una de ellas. ' +
        'Si el denominador es lineal, tomas u igual al denominador y divides entre el número que acompaña a equis. ' +
        'Si el numerador es la derivada del denominador, también tomas u igual al denominador. ' +
        'Si ves una suma de cuadrados, sacas el número de factor común hasta tener uno más algo al cuadrado, y ese algo es u. ' +
        'Si ves una raíz con un número menos algo al cuadrado, sacas el número de la raíz y haces lo mismo. ' +
        'Cuando el denominador es un trinomio, completa el cuadrado primero.',
      mnemonic: 'Uno entre u da logaritmo; uno más u cuadrada, arcotangente; raíz de uno menos u cuadrada, arcoseno.',
      selfTalk: 'Cuando veas una fracción, pregúntate: ¿se parece a uno entre u, a uno más u al cuadrado o a la raíz de uno menos u al cuadrado? Y luego, ¿qué debe ser u?',
    },

    reading: {
      text: r`**Antiderivadas básicas.**

$$\int \frac{\dd u}{u} = \ln|u| + C \quad (u \neq 0), \qquad \int \frac{\dd u}{1 + u^{2}} = \arctan u + C, \qquad \int \frac{\dd u}{\sqrt{1 - u^{2}}} = \arcsen u + C \quad (|u| < 1).$$

**Procedimiento.**

1. Identifica la forma: logaritmo ($\frac{1}{u}$), arcotangente ($1 + u^{2}$ en el denominador) o arcoseno ($\sqrt{1 - u^{2}}$).
2. Elige $u$ y calcula $\dd u$. Para $\frac{\text{constante}}{ax + b}$: $u = ax + b$. Para $\frac{g'(x)}{g(x)}$: $u = g(x)$.
3. Si hay una constante $c^{2}$ en el denominador o en el radicando, sácala como factor y toma $u = \frac{x}{c}$.
4. Si el denominador es $x^{2} + px + q$ con discriminante negativo, **completa el cuadrado**: $x^{2} + px + q = (x + h)^{2} + c^{2}$.
5. Integra, regresa a $x$ y comprueba derivando.

**Fórmulas con parámetro** ($a, c > 0$):

$$\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c} + C, \qquad \int \frac{\dd x}{\sqrt{c^{2} - x^{2}}} = \arcsen\frac{x}{c} + C, \qquad \int \frac{\dd x}{ax + b} = \frac{1}{a}\ln|ax + b| + C.$$

**Notas.** La antiderivada de $\frac{1}{x}$ es $\ln|x|$, **con valor absoluto**: así vale en $x < 0$ también. En integrales definidas, el intervalo no debe contener un punto donde el denominador sea $0$.`,
      terms: [
        { term: 'Logaritmo natural', def: r`$\ln|u|$: antiderivada de $\frac{1}{u}$ en cada intervalo donde $u \neq 0$.` },
        { term: 'Arcotangente', def: r`$\arctan u$: el ángulo en $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$ cuya tangente es $u$.` },
        { term: 'Completar el cuadrado', def: r`Reescribir $x^{2} + px + q$ como $(x + h)^{2} + c^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$: la curva \naranja{naranja} es $\arctan x$ y el punto marca su valor en $x = b$. **Predice:** ¿cuánto vale el área bajo $\frac{1}{1 + x^{2}}$ de $0$ a $b$ cuando $b = 1$? Luego: 1) lee el valor de $\arctan b$ para $b = 0.5, 1, 2$; 2) con $b = 1$ comprueba que da $\frac{\pi}{4} \approx 0.785$; 3) sigue aumentando $b$ y anota hacia qué valor se acerca. En papel, calcula $\int_{0}^{3} \frac{6}{x^{2} + 9}\,\dd x$ con $u = \frac{x}{3}$ y comprueba que da $\frac{\pi}{2}$.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 6, step: 0.5, value: 1 }],
        graph: graph({
          x: [-1, 7],
          y: [-0.5, 2],
          fns: [
            { expr: '1/(1+x^2)', color: 'azul', label: r`f(x)=\frac{1}{1+x^{2}}` },
            { expr: 'atan(x)', color: 'naranja', label: r`F(x)=\arctan x` },
          ],
          areas: [{ expr: '1/(1+x^2)', from: 0, to: 'b', color: 'azul' }],
          points: [{ x: 'b', y: 'atan(b)', color: 'naranja' }],
          alt: `Campana azul uno entre uno más x al cuadrado con área sombreada de cero a b y curva naranja arcotangente con un punto en x igual a b.`,
        }),
        readouts: [
          { label: r`Área $= \arctan b$`, expr: 'atan(b)', decimals: 3 },
          { label: r`$\frac{\pi}{2} - \arctan b$ (lo que falta)`, expr: 'pi/2 - atan(b)', decimals: 3 },
        ],
        prompt: r`El área \azul{sombreada} es la altura del punto \naranja{naranja}: $\arctan b$. Nunca llega a $\frac{\pi}{2} \approx 1.571$.`,
      },
    },

    formulas: [
      r`\int \frac{\dd x}{ax + b} = \frac{1}{a}\ln|ax + b| + C`,
      r`\int \frac{g'(x)}{g(x)}\,\dd x = \ln|g(x)| + C`,
      r`\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c} + C`,
      r`\int \frac{\dd x}{\sqrt{c^{2} - x^{2}}} = \arcsen\frac{x}{c} + C`,
    ],

    mistakes: [
      {
        wrong: r`$\int \frac{6}{3x + 1}\,\dd x = 6\ln|3x + 1| + C$`,
        right: r`$\int \frac{6}{3x + 1}\,\dd x = 2\ln|3x + 1| + C$`,
        why: r`Con $u = 3x + 1$, $\dd u = 3\,\dd x$: falta dividir entre $3$. Comprueba derivando: $\frac{\dd}{\dd x}\,6\ln|3x + 1| = \frac{18}{3x + 1}$.`,
      },
      {
        wrong: r`$\int \frac{1}{x^{2} + 9}\,\dd x = \arctan\frac{x}{3} + C$`,
        right: r`$\int \frac{1}{x^{2} + 9}\,\dd x = \frac{1}{3}\arctan\frac{x}{3} + C$`,
        why: r`Al sacar $9$ del denominador y tomar $u = \frac{x}{3}$, $\dd x = 3\,\dd u$ y queda un factor $\frac{1}{3}$. Si no, la derivada saldría $\frac{3}{x^{2} + 9}$.`,
      },
      {
        wrong: r`$\int \frac{\dd x}{x} = \ln x + C$ (en cualquier intervalo)`,
        right: r`$\int \frac{\dd x}{x} = \ln|x| + C$`,
        why: r`$\ln x$ solo existe para $x > 0$. Con el valor absoluto, la antiderivada vale también para $x < 0$.`,
      },
    ],

    realWorld: r`Estas integrales aparecen en la ley de enfriamiento y el crecimiento de poblaciones (logaritmos) y en circuitos eléctricos y oscilaciones (arcotangente y arcoseno).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    return v === 'definida' ? definida(rng, level) : indefinite(rng, level, v);
  },
});
