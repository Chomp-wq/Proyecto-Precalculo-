/**
 * Integración por partes: ∫u dv = uv − ∫v du eligiendo u y dv (una sola aplicación).
 * Polinomio × exponencial/seno/coseno, logaritmos, inversas trigonométricas y elección de u.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  F, LEAD_INT, antiTraps, argTex, expEx, expTex, fnEx, fnTex, monoTex, powEx, powTex, sumEx, sumTex, type Term,
} from './_tecnicas-integracion-a';

const VARIANTS = ['polinomio-exp-trig', 'logaritmo', 'inversa-trigonometrica', 'elegir-u'] as const;
type Variant = (typeof VARIANTS)[number];

const POS: Record<string, [number, number]> = { x: [0.5, 8] };

/* -------------------------------------------------------------------------- */
/*  Variante 1: (ax + b)·e^{kx}, (ax + b)·sen(kx), (ax + b)·cos(kx)           */
/* -------------------------------------------------------------------------- */

function polinomioExpTrig(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['exp', 'sen', 'cos'] as const);
  let a = 1;
  let b = 0;
  let k = 1;
  if (level === 1) {
    k = kind === 'exp' ? rng.pick([1, 2, 3, -1]) : rng.pick([1, 1, 2, 3]);
  } else if (level === 2) {
    a = rng.pick([1, 1, 2, 3, -1]);
    b = rng.bool(0.5) ? rng.intNZ(-5, 5) : 0;
    k = kind === 'exp' ? rng.pick([1, 2, 3, -1, -2]) : rng.pick([1, 2, 3, 4]);
  } else {
    a = rng.intNZ(-5, 5);
    b = rng.intNZ(-6, 6);
    k = kind === 'exp' ? rng.pick([2, 3, 4, -2, -3, 5]) : rng.pick([2, 3, 4, 5]);
  }
  const kFac = fmt.frac(1, k);
  const pTex = fmt.linear(a, b);
  const pShow = b === 0 ? pTex : `\\left(${pTex}\\right)`;
  const pEx = ex.linear(a, b);
  const Ftex = kind === 'exp' ? expTex(k) : fnTex(kind, k);
  const Fex = kind === 'exp' ? expEx(k) : fnEx(kind, k);
  // v = ∫ dv = vc · G, con G = e^{kx}, cos(kx) o sen(kx)
  const Gtex = kind === 'exp' ? expTex(k) : fnTex(kind === 'sen' ? 'cos' : 'sen', k);
  const Gex = kind === 'exp' ? expEx(k) : fnEx(kind === 'sen' ? 'cos' : 'sen', k);
  const vc = kind === 'sen' ? F(-1, k) : F(1, k);
  const vTex = fmt.coef(vc, Gtex);
  const vEx = ex.coef(vc, Gex);
  const rest = F(a).mul(vc); // coeficiente de G en ∫ v du
  const restTex = fmt.coef(rest, Gtex);
  // ∫ G dx = wc · H
  const Htex = kind === 'exp' ? expTex(k) : fnTex(kind === 'sen' ? 'sen' : 'cos', k);
  const Hex = kind === 'exp' ? expEx(k) : fnEx(kind === 'sen' ? 'sen' : 'cos', k);
  const wc = kind === 'exp' ? F(1, k) : kind === 'sen' ? F(1, k) : F(-1, k);
  // Antiderivada: p·v − rest·∫G dx
  const xT = (c: Frac | number, tex: string, e: string): Term => ({ c, tex, ex: e });
  const terms: Term[] = [];
  const pa = F(a).mul(vc);
  const pb = F(b).mul(vc);
  const tail = rest.mul(wc).neg(); // −rest·wc
  if (kind === 'exp') {
    terms.push(xT(pa, `x${expTex(k)}`, `x*${expEx(k)}`));
    terms.push(xT(pb.add(tail), expTex(k), expEx(k)));
  } else {
    terms.push(xT(pa, `x${Gtex}`, `x*${Gex}`));
    terms.push(xT(pb, Gtex, Gex));
    terms.push(xT(tail, Htex, Hex));
  }
  const answerEx = sumEx(terms);
  const f = `(${pEx})*${Fex}`;
  const integrand = `${pShow}\\,${Ftex}`;

  const wrongSign = sumEx(
    kind === 'exp'
      ? [xT(pa, `x${expTex(k)}`, `x*${expEx(k)}`), xT(pb.sub(tail), expTex(k), expEx(k))]
      : [xT(pa, '', `x*${Gex}`), xT(pb, '', Gex), xT(tail.neg(), '', Hex)],
  );
  const noK =
    kind === 'exp'
      ? sumEx([xT(pa, '', `x*${expEx(k)}`), xT(F(b).mul(vc).sub(F(a).mul(vc)), '', expEx(k))])
      : sumEx([xT(pa, '', `x*${Gex}`), xT(pb, '', Gex), xT(rest.neg().mul(kind === 'sen' ? 1 : -1).mul(k), '', Hex)]);

  const solution = [
    step(
      r`Es un producto de un polinomio y ${kind === 'exp' ? 'una exponencial' : kind === 'sen' ? 'un seno' : 'un coseno'}: conviene integrar por partes. Elige $u$ como el polinomio (al derivarlo baja de grado) y $\dd v$ como el resto, que sí sabes integrar.`,
      r`u = ${pTex}, \qquad \dd v = ${Ftex}\,\dd x`,
    ),
    step(
      r`Deriva $u$ e integra $\dd v$ para obtener $\dd u$ y $v$${k === 1 ? '' : r` (al integrar ${kind === 'exp' ? r`$e^{${argTex(k)}}$` : r`$${fnTex(kind, k)}$`} aparece el factor $${kFac}$ de la regla de la cadena al revés)`}.`,
      r`\dd u = ${a === 1 ? '' : fmt.num(a) + r`\,`}\dd x, \qquad v = ${vTex}`,
      { prompt: r`¿Cuánto vale $v = \int ${Ftex}\,\dd x$ (sin constante)?`, answer: ans.expr(vEx, { vars: ['x'] }) },
    ),
    step(
      r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`,
      r`\int ${integrand}\,\dd x = ${pShow}\left(${vTex}\right) - \int ${restTex}\,\dd x`,
    ),
    step(
      r`La integral que queda es inmediata: intégrala, y escribe todo junto con la constante $C$.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];

  return {
    variant: 'polinomio-exp-trig',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
    hints: [
      r`Elige $u = ${pTex}$: al derivarlo se simplifica. Entonces $\dd v = ${Ftex}\,\dd x$.`,
      k === 1
        ? r`Con $u = ${pTex}$, la fórmula da $uv - \int v\,\dd u$; la integral que queda es más sencilla que la original.`
        : r`Al integrar $\dd v$ no olvides el factor $${kFac}$; y al final la integral que queda lo trae otra vez.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      {
        expr: wrongSign,
        message: r`Cuida el signo en $uv - \int v\,\dd u$: la integral restada cambia el signo de todo lo que aporta.`,
      },
      {
        expr: noK,
        message: r`Revisa el factor $${kFac}$: aparece cada vez que integras ${kind === 'exp' ? r`$e^{${argTex(k)}}$` : r`$${fnTex(kind === 'sen' ? 'sen' : 'cos', k)}$`}, y en la segunda integración se multiplica con el primero.`,
      },
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: c·x^n·ln x                                                      */
/* -------------------------------------------------------------------------- */

function logaritmo(rng: Rng, level: Level): Problem {
  let n = F(1);
  let c = 1;
  if (level === 1) {
    n = rng.pick([F(0), F(1), F(2), F(1)]);
  } else if (level === 2) {
    n = rng.pick([F(1), F(2), F(3), F(4), F(-2)]);
    c = rng.bool(0.5) ? n.add(1).n * rng.pick([1, 2]) : 1; // múltiplo de n + 1: coeficientes más amables
    if (c === 0) c = 1;
  } else {
    n = rng.pick([F(1, 2), F(-1, 2), F(3, 2), F(-3), F(-2), F(5), F(3)]);
    c = rng.intNZ(-4, 6);
  }
  const m = n.add(1); // n + 1 ≠ 0
  const cF = F(c);
  const A = cF.div(m); // coeficiente de x^{n+1} ln x
  const B = A.div(m).neg(); // coeficiente de x^{n+1}
  const mono = monoTex(cF, n);
  const integrand =
    n.sign() >= 0
      ? n.isZero()
        ? fmt.coef(c, r`\ln x`)
        : r`${mono}\,\ln x`
      : r`\frac{${fmt.coef(c, r`\ln x`)}}{${powTex(n.neg())}}`;
  const vFrac = cF.div(m); // v = vFrac · x^{n+1}
  const vTex = monoTex(vFrac, m);
  const vEx = ex.coef(vFrac, powEx(m));
  const dvTex = n.isZero() && c === 1 ? r`\dd x` : r`${mono}\,\dd x`;
  const dvInt = n.isZero() && c === 1 ? '' : mono;
  const fEx = `(${c})*x^(${n.toExpr()})*ln(x)`;
  const bodyLn = (e: Frac): string => (e.sign() < 0 ? r`\frac{\ln x}{${powTex(e.neg())}}` : r`${powTex(e)}\ln x`);
  const bodyPw = (e: Frac): string => (e.sign() < 0 ? r`\frac{1}{${powTex(e.neg())}}` : powTex(e));
  const terms: Term[] = [
    { c: A, tex: bodyLn(m), ex: `${powEx(m)}*ln(x)` },
    { c: B, tex: bodyPw(m), ex: powEx(m) },
  ];
  const answerEx = sumEx(terms);

  const solution = [
    step(
      r`No sabemos integrar $\ln x$ directamente, pero sí derivarla. Por eso elige $u = \ln x$ y deja el resto como $\dd v$.`,
      r`u = \ln x, \qquad \dd v = ${dvTex}`,
    ),
    step(
      r`Deriva $u$ e integra $\dd v$ con la regla de la potencia (suma $1$ al exponente y divide entre el nuevo exponente).`,
      r`\dd u = \frac{1}{x}\,\dd x, \qquad v = ${vTex}`,
      { prompt: r`¿Cuánto vale $v = \int ${dvInt}\,\dd x$ (sin constante)?`, answer: ans.expr(vEx, { vars: ['x'], domain: POS }) },
    ),
    step(
      r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$. Al multiplicar $v$ por $\frac{1}{x}$ la potencia baja un grado y queda una integral de una potencia.`,
      r`\int ${integrand}\,\dd x = \ln x\left(${vTex}\right) - \int ${monoTex(vFrac, n)}\,\dd x`,
    ),
    step(
      r`Integra la potencia que queda y escribe el resultado junto con $C$.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];

  return {
    variant: 'logaritmo',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx, { domain: POS }),
    oracle: { kind: 'antiderivative', f: fEx },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Aquí conviene $u = \ln x$ (su derivada $\frac{1}{x}$ es mucho más simple) y $\dd v = ${dvTex}$.`,
      r`Después de aplicar la fórmula, $v\cdot\frac{1}{x}$ es una potencia de $x$: intégrala con la regla de la potencia.`,
    ],
    solution,
    traps: antiTraps(
      answerEx,
      [
        {
          expr: sumEx([{ c: A, tex: '', ex: `${powEx(m)}*ln(x)` }, { c: B.neg(), tex: '', ex: powEx(m) }]),
          message: r`Cuida el signo: en $uv - \int v\,\dd u$ la integral se **resta**.`,
        },
        {
          expr: sumEx([{ c: cF, tex: '', ex: `${powEx(m)}*ln(x)` }, { c: cF.neg().div(m), tex: '', ex: powEx(m) }]),
          message: r`Al integrar $\dd v$ debes dividir entre el nuevo exponente: no basta con sumar $1$ al exponente.`,
        },
        {
          expr: sumEx([{ c: A, tex: '', ex: `${powEx(m)}*ln(x)` }, { c: A.neg(), tex: '', ex: powEx(m) }]),
          message: r`En la segunda integración también hay que dividir entre el nuevo exponente $n + 1$: por eso el segundo sumando lleva $\frac{1}{(n+1)^{2}}$.`,
        },
      ],
      POS,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: funciones trigonométricas inversas                             */
/* -------------------------------------------------------------------------- */

type InvCase = 'arctan' | 'arcsen' | 'arccos' | 'x-arctan' | 'x2-arctan';

function inversaTrigonometrica(rng: Rng, level: Level): Problem {
  const cases: InvCase[] =
    level === 1 ? ['arctan', 'arcsen', 'arccos'] : level === 2 ? ['arctan', 'arcsen', 'arccos', 'x-arctan'] : ['x-arctan', 'x2-arctan', 'arctan', 'arcsen'];
  const kind = rng.pick(cases);
  const small = kind === 'arcsen' || kind === 'arccos'; // el dominio |x| < 1/k debe ser razonable
  const k = level === 1 ? 1 : kind === 'x-arctan' || kind === 'x2-arctan' ? 1 : rng.pick(level === 2 ? [1, 2, 3] : small ? [2, 3] : [2, 3, 4, 5]);
  const dom: Record<string, [number, number]> | undefined = kind === 'arcsen' || kind === 'arccos' ? { x: [-0.8 / k, 0.8 / k] } : undefined;
  const kx = argTex(k);
  const k2 = k * k;
  const radTex = k === 1 ? r`\sqrt{1 - x^{2}}` : r`\sqrt{1 - ${k2}x^{2}}`;
  const radEx = k === 1 ? 'sqrt(1 - x^2)' : `sqrt(1 - ${k2}x^2)`;
  const lnTex = k === 1 ? r`\ln\left(1 + x^{2}\right)` : r`\ln\left(1 + ${k2}x^{2}\right)`;
  const lnEx = k === 1 ? 'ln(1 + x^2)' : `ln(1 + ${k2}x^2)`;
  const argT = k === 1 ? 'x' : kx;
  const argE = k === 1 ? 'x' : argEx2(k);
  let integrand = '';
  let f = '';
  let terms: Term[] = [];
  let sol: ReturnType<typeof step>[] = [];
  let hints: string[] = [];
  let traps: { expr: string; message: string }[] = [];

  if (kind === 'arctan') {
    integrand = r`\arctan${k === 1 ? ' x' : `(${kx})`}`;
    f = `atan(${argE})`;
    terms = [
      { c: 1, tex: r`x\arctan${k === 1 ? ' x' : `(${kx})`}`, ex: `x*atan(${argE})` },
      { c: F(-1, 2 * k), tex: lnTex, ex: lnEx },
    ];
    sol = [
      step(r`Es una función que no sabemos integrar, pero sí derivar: elige $u = ${integrand}$ y deja $\dd v = \dd x$ (aunque parezca poco, funciona).`, r`u = ${integrand}, \qquad \dd v = \dd x`),
      step(
        r`Deriva $u$ con la regla de la cadena e integra $\dd v$.`,
        k === 1 ? r`\dd u = \frac{1}{1 + x^{2}}\,\dd x, \qquad v = x` : r`\dd u = \frac{${k}}{1 + ${k2}x^{2}}\,\dd x, \qquad v = x`,
        { prompt: r`¿Cuánto vale $v$?`, answer: ans.expr('x', { vars: ['x'] }) },
      ),
      step(
        r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`,
        k === 1
          ? r`\int ${integrand}\,\dd x = x\arctan x - \int \frac{x}{1 + x^{2}}\,\dd x`
          : r`\int ${integrand}\,\dd x = x\arctan(${kx}) - \int \frac{${k}x}{1 + ${k2}x^{2}}\,\dd x`,
      ),
      step(
        r`Resuelve la integral que queda con la sustitución $w = 1 + ${k === 1 ? '' : k2}x^{2}$, de modo que $\dd w = ${2 * k2 === 2 ? '2' : 2 * k2}x\,\dd x$.`,
        k === 1
          ? r`\int \frac{x}{1 + x^{2}}\,\dd x = \frac{1}{2}\ln\left(1 + x^{2}\right)`
          : r`\int \frac{${k}x}{1 + ${k2}x^{2}}\,\dd x = \frac{${k}}{${2 * k2}}\ln\left(1 + ${k2}x^{2}\right) = \frac{1}{${2 * k}}\ln\left(1 + ${k2}x^{2}\right)`,
      ),
      step(r`Junta todo con la constante.`, r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`),
    ];
    hints = [
      r`Elige $u = ${integrand}$ y $\dd v = \dd x$. Así $v = x$ y $\dd u$ es una fracción racional.`,
      r`La integral que queda tiene la forma $\int\frac{x}{1 + ${k === 1 ? '' : k2}x^{2}}\,\dd x$: sustituye $w = 1 + ${k === 1 ? '' : k2}x^{2}$.`,
    ];
    traps = [
      { expr: sumEx([{ c: 1, tex: '', ex: `x*atan(${argE})` }, { c: F(1, 2 * k), tex: '', ex: lnEx }]), message: r`Cuida el signo: en $uv - \int v\,\dd u$ la integral se resta.` },
      { expr: sumEx([{ c: 1, tex: '', ex: `x*atan(${argE})` }, { c: F(-1, 2), tex: '', ex: lnEx }]), message: r`Al sustituir $w$ debes dividir entre la derivada de $w$: revisa el factor que acompaña al logaritmo.` },
    ];
  } else if (kind === 'arcsen' || kind === 'arccos') {
    const sgn = kind === 'arcsen' ? 1 : -1;
    const fnT = kind === 'arcsen' ? r`\arcsen` : r`\arccos`;
    const fnE = kind === 'arcsen' ? 'asin' : 'acos';
    integrand = r`${fnT}${k === 1 ? ' x' : `(${kx})`}`;
    f = `${fnE}(${argE})`;
    terms = [
      { c: 1, tex: r`x${fnT}${k === 1 ? ' x' : `(${kx})`}`, ex: `x*${fnE}(${argE})` },
      { c: F(sgn, k), tex: radTex, ex: radEx },
    ];
    sol = [
      step(r`No sabemos integrar $${integrand}$, pero sí derivarla: elige $u = ${integrand}$ y $\dd v = \dd x$.`, r`u = ${integrand}, \qquad \dd v = \dd x`),
      step(
        r`Deriva $u$ (regla de la cadena) e integra $\dd v$.`,
        k === 1 ? r`\dd u = ${sgn === 1 ? '' : '-'}\frac{1}{\sqrt{1 - x^{2}}}\,\dd x, \qquad v = x` : r`\dd u = ${sgn === 1 ? '' : '-'}\frac{${k}}{\sqrt{1 - ${k2}x^{2}}}\,\dd x, \qquad v = x`,
        { prompt: r`¿Cuánto vale $v$?`, answer: ans.expr('x', { vars: ['x'] }) },
      ),
      step(
        r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`,
        k === 1
          ? r`\int ${integrand}\,\dd x = x${fnT} x ${sgn === 1 ? '-' : '+'} \int \frac{x}{\sqrt{1 - x^{2}}}\,\dd x`
          : r`\int ${integrand}\,\dd x = x${fnT}(${kx}) ${sgn === 1 ? '-' : '+'} \int \frac{${k}x}{\sqrt{1 - ${k2}x^{2}}}\,\dd x`,
      ),
      step(
        r`Resuelve la integral que queda con $w = 1 - ${k === 1 ? '' : k2}x^{2}$, de modo que $\dd w = -${2 * k2}x\,\dd x$.`,
        k === 1
          ? r`\int \frac{x}{\sqrt{1 - x^{2}}}\,\dd x = -\sqrt{1 - x^{2}}`
          : r`\int \frac{${k}x}{\sqrt{1 - ${k2}x^{2}}}\,\dd x = -\frac{1}{${k}}\sqrt{1 - ${k2}x^{2}}`,
      ),
      step(r`Junta todo con la constante (cuida los signos).`, r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`),
    ];
    hints = [
      r`Elige $u = ${integrand}$ y $\dd v = \dd x$, así $v = x$.`,
      r`La integral que queda lleva una raíz en el denominador y $x$ en el numerador: sustituye $w = 1 - ${k === 1 ? '' : k2}x^{2}$.`,
    ];
    traps = [
      { expr: sumEx([{ c: 1, tex: '', ex: `x*${fnE}(${argE})` }, { c: F(-sgn, k), tex: '', ex: radEx }]), message: r`Revisa el signo del segundo término: depende de si la derivada de la función inversa es positiva o negativa.` },
    ];
  } else if (kind === 'x-arctan') {
    integrand = r`x\arctan x`;
    f = 'x*atan(x)';
    terms = [
      { c: F(1, 2), tex: r`x^{2}\arctan x`, ex: 'x^2*atan(x)' },
      { c: F(1, 2), tex: r`\arctan x`, ex: 'atan(x)' },
      { c: F(-1, 2), tex: 'x', ex: 'x' },
    ];
    sol = [
      step(r`Aparece una función inversa multiplicada por $x$. La inversa no se integra directo pero sí se deriva: $u = \arctan x$ y $\dd v = x\,\dd x$.`, r`u = \arctan x, \qquad \dd v = x\,\dd x`),
      step(r`Deriva $u$ e integra $\dd v$.`, r`\dd u = \frac{1}{1 + x^{2}}\,\dd x, \qquad v = \frac{x^{2}}{2}`, { prompt: r`¿Cuánto vale $v$?`, answer: ans.expr('x^2/2', { vars: ['x'] }) }),
      step(r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`, r`\int x\arctan x\,\dd x = \frac{x^{2}}{2}\arctan x - \frac{1}{2}\int \frac{x^{2}}{1 + x^{2}}\,\dd x`),
      step(r`La fracción es impropia (numerador y denominador del mismo grado): suma y resta $1$ en el numerador, $\frac{x^{2}}{1+x^{2}} = 1 - \frac{1}{1 + x^{2}}$.`, r`\int \frac{x^{2}}{1 + x^{2}}\,\dd x = x - \arctan x`),
      step(r`Sustituye y distribuye el $-\frac{1}{2}$.`, r`\int x\arctan x\,\dd x = ${sumTex(terms)} + C`),
    ];
    hints = [
      r`Elige $u = \arctan x$ y $\dd v = x\,\dd x$.`,
      r`La integral que queda es $\int\frac{x^{2}}{1+x^{2}}\,\dd x$: reescribe $\frac{x^{2}}{1+x^{2}} = 1 - \frac{1}{1+x^{2}}$.`,
    ];
    traps = [
      { expr: 'x^2/2*atan(x) - 1/2*x - 1/2*atan(x)', message: r`Cuida el signo del $\arctan x$ que sale de la fracción: es $-\left(x - \arctan x\right)$ multiplicado por $-\frac{1}{2}$.` },
      { expr: 'x^2/2*atan(x) - 1/2*ln(1 + x^2)', message: r`La fracción $\frac{x^{2}}{1 + x^{2}}$ no es de la forma $\frac{w'}{w}$: primero hay que reescribirla como $1 - \frac{1}{1 + x^{2}}$.` },
    ];
  } else {
    integrand = r`x^{2}\arctan x`;
    f = 'x^2*atan(x)';
    terms = [
      { c: F(1, 3), tex: r`x^{3}\arctan x`, ex: 'x^3*atan(x)' },
      { c: F(-1, 6), tex: 'x^{2}', ex: 'x^2' },
      { c: F(1, 6), tex: r`\ln\left(1 + x^{2}\right)`, ex: 'ln(1 + x^2)' },
    ];
    sol = [
      step(r`Otra vez una inversa por una potencia de $x$: $u = \arctan x$ y $\dd v = x^{2}\,\dd x$.`, r`u = \arctan x, \qquad \dd v = x^{2}\,\dd x`),
      step(r`Deriva $u$ e integra $\dd v$.`, r`\dd u = \frac{1}{1 + x^{2}}\,\dd x, \qquad v = \frac{x^{3}}{3}`, { prompt: r`¿Cuánto vale $v$?`, answer: ans.expr('x^3/3', { vars: ['x'] }) }),
      step(r`Aplica $\int u\,\dd v = uv - \int v\,\dd u$.`, r`\int x^{2}\arctan x\,\dd x = \frac{x^{3}}{3}\arctan x - \frac{1}{3}\int \frac{x^{3}}{1 + x^{2}}\,\dd x`),
      step(r`Divide $x^{3}$ entre $1 + x^{2}$: $\frac{x^{3}}{1 + x^{2}} = x - \frac{x}{1 + x^{2}}$. Integra cada sumando (el segundo con $w = 1 + x^{2}$).`, r`\int \frac{x^{3}}{1 + x^{2}}\,\dd x = \frac{x^{2}}{2} - \frac{1}{2}\ln\left(1 + x^{2}\right)`),
      step(r`Sustituye y multiplica por $-\frac{1}{3}$.`, r`\int x^{2}\arctan x\,\dd x = ${sumTex(terms)} + C`),
    ];
    hints = [
      r`Elige $u = \arctan x$ y $\dd v = x^{2}\,\dd x$, así que $v = \frac{x^{3}}{3}$.`,
      r`Para $\int\frac{x^{3}}{1+x^{2}}\,\dd x$ haz la división: $\frac{x^{3}}{1+x^{2}} = x - \frac{x}{1+x^{2}}$.`,
    ];
    traps = [
      { expr: 'x^3/3*atan(x) + 1/6*x^2 - 1/6*ln(1 + x^2)', message: r`Cuida el signo: la integral se resta y además la fracción tiene un signo negativo.` },
    ];
  }

  const answerEx = sumEx(terms);
  return {
    variant: 'inversa-trigonometrica',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx, dom ? { domain: dom } : {}),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints,
    solution: sol,
    traps: antiTraps(answerEx, traps, dom),
  };
}

function argEx2(k: number): string {
  return ex.coef(k, 'x');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir u y dv                                                   */
/* -------------------------------------------------------------------------- */

function elegirU(rng: Rng, level: Level): Problem {
  type Spec = { integrand: string; u: string; dv: string; uDer: string; v: string; vEx: string; why: string; uWhole: string };
  const pick = rng.pick([0, 1, 2, 3, 4]);
  const k = level === 1 ? rng.pick([1, 2]) : rng.pick([2, 3, 4, 5]);
  const n = level === 3 ? rng.pick([2, 3]) : 1;
  const poly = n === 1 ? 'x' : `x^{${n}}`;
  const duPoly = n === 1 ? r`\dd x` : n === 2 ? r`2x\,\dd x` : r`${n}x^{${n - 1}}\,\dd x`;
  const vExp = F(1, k);
  const vSen = F(-1, k);
  let spec: Spec;
  switch (pick) {
    case 0:
      spec = {
        integrand: r`${poly}\,${expTex(k)}`, u: poly, dv: r`${expTex(k)}\,\dd x`, uDer: duPoly,
        v: fmt.coef(vExp, expTex(k)), vEx: ex.coef(vExp, expEx(k)), why: r`el polinomio baja de grado al derivarlo y la exponencial se integra sin esfuerzo`, uWhole: expTex(k),
      };
      break;
    case 1:
      spec = {
        integrand: r`${poly}\,${fnTex('sen', k)}`, u: poly, dv: r`${fnTex('sen', k)}\,\dd x`, uDer: duPoly,
        v: fmt.coef(vSen, fnTex('cos', k)), vEx: ex.coef(vSen, fnEx('cos', k)), why: r`el polinomio baja de grado al derivarlo y el seno se integra sin esfuerzo`, uWhole: fnTex('sen', k),
      };
      break;
    case 2:
      spec = {
        integrand: r`${poly}\,${fnTex('cos', k)}`, u: poly, dv: r`${fnTex('cos', k)}\,\dd x`, uDer: duPoly,
        v: fmt.coef(vExp, fnTex('sen', k)), vEx: ex.coef(vExp, fnEx('sen', k)), why: r`el polinomio baja de grado al derivarlo y el coseno se integra sin esfuerzo`, uWhole: fnTex('cos', k),
      };
      break;
    case 3:
      spec = {
        integrand: r`x^{${n + 1}}\ln x`, u: r`\ln x`, dv: r`x^{${n + 1}}\,\dd x`, uDer: r`\frac{1}{x}\,\dd x`,
        v: r`\frac{x^{${n + 2}}}{${n + 2}}`, vEx: `x^${n + 2}/${n + 2}`, why: r`no sabemos integrar $\ln x$ pero su derivada $\frac{1}{x}$ es muy simple, y la potencia se integra fácil`, uWhole: r`x^{${n + 1}}`,
      };
      break;
    default:
      spec = {
        integrand: r`x\arctan${k === 1 ? ' x' : `(${argTex(k)})`}`, u: r`\arctan${k === 1 ? ' x' : `(${argTex(k)})`}`, dv: r`x\,\dd x`, uDer: k === 1 ? r`\frac{1}{1 + x^{2}}\,\dd x` : r`\frac{${k}}{1 + ${k * k}x^{2}}\,\dd x`,
        v: r`\frac{x^{2}}{2}`, vEx: 'x^2/2', why: r`la función inversa no se integra directo, pero su derivada es una fracción racional, y $x$ se integra fácil`, uWhole: 'x',
      };
  }
  // opciones: correcta, intercambiada, u = integrando completo, integrar factor por factor
  const opt = (u: string, dv: string): string => r`$u = ${u},\ \dd v = ${dv}$`;
  const whole = spec.integrand;
  const swapDv = pick === 3 ? r`\ln x\,\dd x` : pick === 4 ? r`\arctan${k === 1 ? ' x' : `(${argTex(k)})`}\,\dd x` : spec.dv;
  const swapU = pick === 3 ? r`x^{${n + 1}}` : pick === 4 ? 'x' : spec.uWhole;
  const correct = opt(spec.u, spec.dv.replace(/\\dd x$/, r`\dd x`));
  const swapped = opt(swapU, pick <= 2 ? r`${poly}\,\dd x` : swapDv);
  const options = [
    correct,
    swapped,
    opt(whole, r`\dd x`),
    r`No hay que elegir: se integra cada factor por separado y se multiplican los resultados`,
  ];
  const sol = [
    step(
      r`Regla práctica: $u$ es lo que **se simplifica al derivar** (o que no sabes integrar) y $\dd v$ es lo que **sabes integrar**. Aquí, ${spec.why}.`,
      r`u = ${spec.u}, \qquad \dd v = ${spec.dv}`,
    ),
    step(
      r`Con esa elección, $\dd u$ y $v$ salen directo.`,
      r`\dd u = ${spec.uDer}, \qquad v = ${spec.v}`,
      { prompt: r`Si $\dd v = ${spec.dv}$, ¿cuánto vale $v$ (sin constante)?`, answer: ans.expr(spec.vEx, { vars: ['x'], domain: POS }) },
    ),
    step(
      r`Con las otras elecciones la integral $\int v\,\dd u$ quedaría igual de difícil o peor (más grado, o una integral que no sabemos hacer). Por eso la primera opción es la adecuada; el producto de integrales **no** es la integral del producto.`,
    ),
  ];
  return {
    variant: 'elegir-u',
    statement: r`Para calcular $\displaystyle\int ${spec.integrand}\,\dd x$ por partes, ¿qué elección de $u$ y $\dd v$ conviene?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [r`Pregúntate qué factor se vuelve más sencillo al derivarlo y cuál puedes integrar sin dificultad.`],
    solution: sol,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/por-partes',

  lesson: {
    intro: r`La **integración por partes** es la regla del producto leída al revés: $\int u\,\dd v = uv - \int v\,\dd u$. Sirve cuando el integrando es un producto de dos funciones de naturaleza distinta (un polinomio por una exponencial o un seno, un logaritmo por una potencia…) y la clave es elegir bien quién es $u$ y quién es $\dd v$, para que la integral que queda sea más simple que la original.`,

    visual: {
      text: r`Dibuja la curva de $u$ contra $v$. El rectángulo completo mide $u\,v$ y la curva lo parte en dos regiones: la región \azul{azul}, debajo de la curva, es $\int u\,\dd v$, y la región \verde{verde}, arriba de la curva, es $\int v\,\dd u$. Como las dos regiones juntas forman todo el rectángulo:

$$\azul{\int u\,\dd v} = uv - \verde{\int v\,\dd u}$$

La segunda figura resume cómo elegir: pon como $u$ lo que se simplifica al derivarlo y como $\dd v$ lo que puedes integrar fácil.`,
      figures: [
        {
          figure: graph({
            x: [-0.4, 4.6],
            y: [-0.4, 2.6],
            fns: [{ expr: 'sqrt(x)', color: 'rojo' }],
            areas: [
              { expr: 'sqrt(x)', from: 0, to: 4, color: 'azul' },
              { expr: '2', expr2: 'sqrt(x)', from: 0, to: 4, color: 'verde' },
            ],
            points: [{ x: 4, y: 2, color: 'rojo', label: r`(v,\,u)` }],
            labels: [
              { x: 2.6, y: 0.7, text: r`\int u\,\dd v`, color: 'azul' },
              { x: 0.9, y: 1.75, text: r`\int v\,\dd u`, color: 'verde' },
            ],
            xLabel: 'v',
            yLabel: 'u',
            alt: 'Una curva creciente que parte del origen dentro de un rectángulo. La región debajo de la curva está en azul y la región entre la curva y el borde superior del rectángulo está en verde.',
          }),
          caption: r`El rectángulo mide $uv$: la parte \azul{azul} es $\int u\,\dd v$ y la parte \verde{verde} es $\int v\,\dd u$.`,
        },
        {
          figure: table({
            headers: [r`Si el producto tiene…`, r`Elige $u$`, r`Elige $\dd v$`],
            rows: [
              [r`$\ln x$ o una inversa ($\arctan x$, $\arcsen x$)`, r`la función logarítmica o inversa`, r`el resto (a veces solo $\dd x$)`],
              [r`un polinomio por $e^{kx}$, $\sen kx$ o $\cos kx$`, r`el polinomio`, r`la exponencial o la trigonométrica`],
              [r`una potencia por $\ln x$`, r`$\ln x$`, r`la potencia con $\dd x$`],
            ],
            alt: 'Tabla de tres filas que indica qué elegir como u y como dv según los factores del integrando.',
          }),
          caption: r`$u$: lo que se simplifica al derivar. $\dd v$: lo que se integra sin esfuerzo.`,
        },
      ],
    },

    auditory: {
      script:
        'La integración por partes sirve cuando tienes dos funciones multiplicadas y ninguna sustitución sencilla funciona. La idea viene de la regla del producto para derivadas, pero al revés. ' +
        'La fórmula dice así: la integral de u por d v es igual a u por v, menos la integral de v por d u. ' +
        'Lo importante es elegir bien. Llamas u a la parte que se vuelve más simple cuando la derivas, y d v a la parte que sabes integrar sin problema. ' +
        'Por ejemplo, con equis por e a la equis, eliges u igual a equis, porque al derivarla queda uno, y d v igual a e a la equis, que se integra solita. ' +
        'Con logaritmo natural de equis por una potencia, eliges u igual al logaritmo, porque aunque no sepas integrarlo sí sabes derivarlo. ' +
        'Después derivas u, integras d v, y armas la fórmula. Si la integral que queda es más fácil que la original, elegiste bien. ' +
        'Si quedó peor, intercambia los papeles. Y recuerda: la integral de un producto no es el producto de las integrales.',
      mnemonic: 'Lo que se simplifica al derivar es u; lo que se integra fácil es d v.',
      selfTalk: '¿Cómo le explicarías a alguien por qué en una integral de equis por e a la equis conviene derivar la equis y no la exponencial?',
    },

    reading: {
      text: r`**Fórmula.** Si $u$ y $v$ son funciones derivables, a partir de $\left(uv\right)' = u'v + uv'$ se obtiene

$$\int u\,\dd v = uv - \int v\,\dd u, \qquad \dd u = u'\,\dd x,\ \ \dd v = v'\,\dd x .$$

**Procedimiento.**

1. Elige $u$ y $\dd v$ de modo que el integrando sea $u\,\dd v$.
2. Calcula $\dd u$ (derivando $u$) y $v$ (integrando $\dd v$; basta una antiderivada, sin constante).
3. Sustituye en $uv - \int v\,\dd u$.
4. Calcula la integral que queda y escribe la constante $C$.

**Notas.**

- Criterio de elección: $u$ es lo que se simplifica al derivarse (polinomios, $\ln x$, funciones trigonométricas inversas) y $\dd v$ es lo que se integra con facilidad ($e^{kx}$, $\sen kx$, $\cos kx$, potencias).
- Si $\dd v$ es solo $\dd x$ (como en $\int\ln x\,\dd x$ o $\int\arctan x\,\dd x$), entonces $v = x$.
- Si la nueva integral resulta más difícil que la original, cambia la elección de $u$ y $\dd v$.
- Al integrar $\dd v$ no olvides el factor $\frac{1}{k}$ cuando el argumento es $kx$.
- Si el polinomio es de grado $n$, la fórmula hay que aplicarla $n$ veces (se verá en el siguiente tema).`,
      terms: [
        { term: 'Integración por partes', def: r`Técnica que transforma $\int u\,\dd v$ en $uv - \int v\,\dd u$.` },
        { term: 'Diferencial', def: r`Expresión $\dd u = u'(x)\,\dd x$ asociada a una función $u(x)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $b$ y $m$ para cambiar el rectángulo y la curva $u = v^{m}$. **Predice** primero: si aumentas $m$, ¿la región \azul{azul} ($\int u\,\dd v$) o la \verde{verde} ($\int v\,\dd u$) se hace más grande? Luego comprueba con las lecturas que \azul{azul} + \verde{verde} es siempre el área del rectángulo $uv$. Finalmente elige tú: para $\int x\,e^{x}\,\dd x$, escribe $u$, $\dd v$, $\dd u$ y $v$ en papel y calcula $uv - \int v\,\dd u$; después derívalo para comprobar que recuperas $x\,e^{x}$.`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'm', label: 'm', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-0.4, 3.4],
          y: [-0.6, 9.6],
          fns: [{ expr: 'x^m', color: 'rojo', domain: [0, 3] }],
          areas: [
            { expr: 'x^m', from: 0, to: 'b', color: 'azul' },
            { expr: 'b^m', expr2: 'x^m', from: 0, to: 'b', color: 'verde' },
          ],
          points: [{ x: 'b', y: 'b^m', color: 'rojo' }],
          xLabel: 'v',
          yLabel: 'u',
          alt: 'La curva u igual a v elevada a m dentro de un rectángulo de base b. La región debajo de la curva está en azul y la región entre la curva y el borde superior en verde.',
        }),
        readouts: [
          { label: r`Rectángulo $uv$`, expr: 'b*b^m', decimals: 2 },
          { label: r`Región azul: $\int u\,\dd v$`, expr: 'b*b^m/(m+1)', decimals: 2 },
          { label: r`Región verde: $\int v\,\dd u$`, expr: 'm*b*b^m/(m+1)', decimals: 2 },
        ],
        prompt: r`La suma de la lectura \azul{azul} y la \verde{verde} es siempre la del rectángulo: eso es $\int u\,\dd v = uv - \int v\,\dd u$.`,
      },
    },

    formulas: [
      r`\int u\,\dd v = uv - \int v\,\dd u`,
      r`\int x\,e^{x}\,\dd x = x\,e^{x} - e^{x} + C`,
      r`\int \ln x\,\dd x = x\ln x - x + C`,
      r`\int \arctan x\,\dd x = x\arctan x - \tfrac{1}{2}\ln\left(1 + x^{2}\right) + C`,
    ],

    mistakes: [
      {
        wrong: r`$\int x\,e^{x}\,\dd x = \frac{x^{2}}{2}\cdot e^{x}$`,
        right: r`$\int x\,e^{x}\,\dd x = x\,e^{x} - e^{x} + C$`,
        why: r`La integral de un producto **no** es el producto de las integrales. Hay que usar la fórmula $uv - \int v\,\dd u$.`,
      },
      {
        wrong: r`$\int x\,e^{x}\,\dd x$ con $u = e^{x}$, $\dd v = x\,\dd x$: queda $\frac{x^{2}}{2}e^{x} - \int\frac{x^{2}}{2}e^{x}\,\dd x$`,
        right: r`$u = x$, $\dd v = e^{x}\,\dd x$: queda $x\,e^{x} - \int e^{x}\,\dd x$`,
        why: r`La mala elección empeora la integral: ahora tiene $x^{2}$ en vez de $x$. Elige como $u$ lo que baja de grado al derivarse.`,
      },
      {
        wrong: r`$\int x\,e^{2x}\,\dd x = x\,e^{2x} - \int e^{2x}\,\dd x$`,
        right: r`$\int x\,e^{2x}\,\dd x = \frac{x}{2}e^{2x} - \frac{1}{2}\int e^{2x}\,\dd x$`,
        why: r`Al integrar $\dd v = e^{2x}\,\dd x$ se obtiene $v = \frac{1}{2}e^{2x}$, no $e^{2x}$: falta el factor $\frac{1}{2}$ de la regla de la cadena.`,
      },
    ],

    realWorld: r`Aparece al calcular el trabajo o la carga acumulada cuando una cantidad que crece (un polinomio) se multiplica por otra que decae exponencialmente, y en transformadas de Fourier y Laplace de ingeniería.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['polinomio-exp-trig', 'logaritmo', 'inversa-trigonometrica', 'elegir-u'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'logaritmo':
        return logaritmo(rng, level);
      case 'inversa-trigonometrica':
        return inversaTrigonometrica(rng, level);
      case 'elegir-u':
        return elegirU(rng, level);
      default:
        return polinomioExpTrig(rng, level);
    }
  },
});
