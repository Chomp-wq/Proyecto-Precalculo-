/**
 * Derivación logarítmica: derivar x^x y funciones parecidas (variable en la base y en el
 * exponente), y productos o cocientes con muchos factores, tomando logaritmos.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['variable-variable', 'producto-cociente', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

const POS: Record<string, [number, number]> = { x: [0.3, 5] };

/* -------------------------------------------------------------------------- */
/*  Factores b^e (b positivo para x > 0)                                       */
/* -------------------------------------------------------------------------- */

interface Fac {
  b: Poly;
  /** Exponente positivo; `den` indica que el factor está en el denominador. */
  e: Frac;
  den: boolean;
}

const isX = (b: Poly): boolean => b.degree === 1 && b.coef(0).isZero() && b.lead.equals(1);
const HALF = Frac.of(1, 2);
const THIRD = Frac.of(1, 3);

function facTex(f: Fac, alone: boolean): string {
  const bt = f.b.toLatex('x');
  if (f.e.equals(HALF)) return r`\sqrt{${bt}}`;
  if (f.e.equals(THIRD)) return r`\sqrt[3]{${bt}}`;
  const n = f.e.n;
  const base = isX(f.b) ? 'x' : n === 1 && alone ? bt : r`\left(${bt}\right)`;
  return n === 1 ? base : `${base}^{${n}}`;
}

function facEx(f: Fac): string {
  const be = f.b.toExpr('x');
  if (f.e.equals(1)) return `(${be})`;
  const eEx = f.e.isInt() ? `${f.e.n}` : `(${f.e.toExpr()})`;
  return isX(f.b) ? `x^${eEx}` : `(${be})^${eEx}`;
}

function funTex(fs: Fac[]): string {
  const nums = fs.filter((f) => !f.den);
  const dens = fs.filter((f) => f.den);
  const join = (g: Fac[]): string => g.map((f) => facTex(f, g.length === 1)).join('');
  if (dens.length === 0) return join(nums);
  return r`\frac{${nums.length ? join(nums) : '1'}}{${join(dens)}}`;
}

function funEx(fs: Fac[]): string {
  const nums = fs.filter((f) => !f.den).map(facEx);
  const dens = fs.filter((f) => f.den).map(facEx);
  const n = nums.length ? nums.join('*') : '1';
  return dens.length ? `${n}/(${dens.join('*')})` : n;
}

/** ln f desarrollado con las leyes de los logaritmos. */
function lnExpandedTex(fs: Fac[]): string {
  return fmt.terms(
    fs.map((f): [Frac, string] => [
      f.den ? f.e.neg() : f.e,
      isX(f.b) ? r`\ln x` : r`\ln\left(${f.b.toLatex('x')}\right)`,
    ]),
  );
}

interface Piece {
  neg: boolean;
  tex: string;
  ex: string;
}

/** Término e·b'/b, en positivo, reducido. */
function logTerm(f: Fac): Piece {
  const n0 = f.b.deriv().scale(f.e);
  let q = 1;
  for (const k of n0.coefs()) q = lcm(q, k.d);
  let nn = n0.scale(q);
  let g = q;
  for (const k of nn.coefNums()) g = gcd(g, Math.abs(k));
  nn = nn.scale(Frac.of(1, g));
  q = q / g;
  const bt = f.b.toLatex('x');
  const be = f.b.toExpr('x');
  const denTex = q === 1 ? bt : isX(f.b) ? `${q}x` : r`${q}\left(${bt}\right)`;
  const denEx = q === 1 ? `(${be})` : `(${q}*(${be}))`;
  return { neg: f.den, tex: r`\frac{${nn.toLatex('x')}}{${denTex}}`, ex: `(${nn.toExpr('x')})/${denEx}` };
}

function joinPieces(ps: Piece[]): { tex: string; ex: string } {
  let tex = '';
  let ex = '';
  ps.forEach((p, i) => {
    if (i === 0) {
      tex = (p.neg ? '-' : '') + p.tex;
      ex = (p.neg ? '-' : '') + p.ex;
    } else {
      tex += (p.neg ? ' - ' : ' + ') + p.tex;
      ex += (p.neg ? ' - ' : ' + ') + p.ex;
    }
  });
  return { tex, ex };
}

function randBase(rng: Rng, level: Level, used: string[]): Poly {
  for (let i = 0; i < 60; i++) {
    const kinds = level === 1 ? ['x', 'lin1', 'lin1'] : ['x', 'lin1', 'lin1', 'lin2', 'quad', 'quad'];
    const k = rng.pick(kinds);
    let b: Poly;
    if (k === 'x') b = Poly.x();
    else if (k === 'lin1') b = Poly.of(1, rng.int(1, 5));
    else if (k === 'lin2') b = Poly.of(rng.int(2, 4), rng.int(1, 5));
    else b = Poly.of(1, 0, rng.int(1, 4));
    if (!used.includes(b.toExpr('x'))) return b;
  }
  return Poly.of(1, 7);
}

/** Factores de una función producto/cociente según el nivel. */
function randFactors(rng: Rng, level: Level, integerOnly = false): Fac[] {
  const count = level === 1 ? 2 : 3;
  const used: string[] = [];
  const fs: Fac[] = [];
  const denIdx = level === 1 ? -1 : rng.int(1, count - 1); // un factor en el denominador
  for (let i = 0; i < count; i++) {
    const b = randBase(rng, level, used);
    used.push(b.toExpr('x'));
    fs.push({ b, e: Frac.of(level === 1 ? rng.int(2, 4) : rng.int(1, 3)), den: i === denIdx });
  }
  if (level === 3 && !integerOnly) {
    const cand = fs.filter((f) => !f.den && !isX(f.b));
    const pick = cand.length ? rng.pick(cand) : fs[0];
    pick.e = rng.pick([HALF, THIRD]);
  }
  // Los numeradores primero.
  return [...fs.filter((f) => !f.den), ...fs.filter((f) => f.den)];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: x^h(x) y bases variables                                       */
/* -------------------------------------------------------------------------- */

interface VV {
  fTex: string;
  fEx: string;
  /** Exponente (motor), si la base es x. */
  hEx?: string;
  /** Base (motor), si el exponente es x. */
  baseEx?: string;
  lnTex: string;
  dTex: string;
  dEx: string;
  dom: [number, number];
}

const VV_L2: VV[] = [
  { fTex: r`x^{x^{2}}`, fEx: 'x^(x^2)', hEx: 'x^2', lnTex: r`x^{2}\ln x`, dTex: r`2x\ln x + x`, dEx: '2x*ln(x) + x', dom: [0.3, 3] },
  { fTex: r`x^{\sen x}`, fEx: 'x^(sin(x))', hEx: 'sin(x)', lnTex: r`\sen x\,\ln x`, dTex: r`\cos x\,\ln x + \frac{\sen x}{x}`, dEx: 'cos(x)*ln(x) + sin(x)/x', dom: [0.3, 5] },
  { fTex: r`x^{\cos x}`, fEx: 'x^(cos(x))', hEx: 'cos(x)', lnTex: r`\cos x\,\ln x`, dTex: r`-\sen x\,\ln x + \frac{\cos x}{x}`, dEx: '-sin(x)*ln(x) + cos(x)/x', dom: [0.3, 5] },
  { fTex: r`x^{\ln x}`, fEx: 'x^(ln(x))', hEx: 'ln(x)', lnTex: r`\left(\ln x\right)^{2}`, dTex: r`\frac{2\ln x}{x}`, dEx: '2ln(x)/x', dom: [0.3, 4] },
  { fTex: r`x^{1/x}`, fEx: 'x^(1/x)', hEx: '1/x', lnTex: r`\frac{\ln x}{x}`, dTex: r`\frac{1 - \ln x}{x^{2}}`, dEx: '(1 - ln(x))/x^2', dom: [0.3, 5] },
  { fTex: r`x^{\sqrt{x}}`, fEx: 'x^(sqrt(x))', hEx: 'sqrt(x)', lnTex: r`\sqrt{x}\,\ln x`, dTex: r`\frac{\ln x + 2}{2\sqrt{x}}`, dEx: '(ln(x) + 2)/(2sqrt(x))', dom: [0.3, 5] },
  { fTex: r`x^{e^{x}}`, fEx: 'x^(e^x)', hEx: 'e^x', lnTex: r`e^{x}\ln x`, dTex: r`e^{x}\ln x + \frac{e^{x}}{x}`, dEx: 'e^x*ln(x) + e^x/x', dom: [0.3, 3] },
];

function vvL3(rng: Rng): VV {
  const a = rng.int(1, 3);
  const c = rng.int(2, 3);
  const list: VV[] = [
    { fTex: r`\left(x^{2}+${a}\right)^{x}`, fEx: `(x^2+${a})^x`, baseEx: `x^2+${a}`, lnTex: r`x\ln\left(x^{2}+${a}\right)`, dTex: r`\ln\left(x^{2}+${a}\right) + \frac{2x^{2}}{x^{2}+${a}}`, dEx: `ln(x^2+${a}) + 2x^2/(x^2+${a})`, dom: [0.3, 4] },
    { fTex: r`\left(x+${a}\right)^{x}`, fEx: `(x+${a})^x`, baseEx: `x+${a}`, lnTex: r`x\ln\left(x+${a}\right)`, dTex: r`\ln\left(x+${a}\right) + \frac{x}{x+${a}}`, dEx: `ln(x+${a}) + x/(x+${a})`, dom: [0.3, 5] },
    { fTex: r`\left(${c}x\right)^{x}`, fEx: `(${c}x)^x`, baseEx: `${c}x`, lnTex: r`x\ln\left(${c}x\right)`, dTex: r`\ln\left(${c}x\right) + 1`, dEx: `ln(${c}x) + 1`, dom: [0.3, 4] },
    { fTex: r`\left(\ln x\right)^{x}`, fEx: '(ln(x))^x', baseEx: 'ln(x)', lnTex: r`x\ln\left(\ln x\right)`, dTex: r`\ln\left(\ln x\right) + \frac{1}{\ln x}`, dEx: 'ln(ln(x)) + 1/ln(x)', dom: [1.5, 5] },
    { fTex: r`\left(1+\frac{1}{x}\right)^{x}`, fEx: '(1+1/x)^x', baseEx: '1+1/x', lnTex: r`x\ln\left(1+\frac{1}{x}\right)`, dTex: r`\ln\left(1+\frac{1}{x}\right) - \frac{1}{x+1}`, dEx: 'ln(1+1/x) - 1/(x+1)', dom: [0.3, 5] },
    { fTex: r`\left(\sen x\right)^{x}`, fEx: '(sin(x))^x', baseEx: 'sin(x)', lnTex: r`x\ln\left(\sen x\right)`, dTex: r`\ln\left(\sen x\right) + x\cot x`, dEx: 'ln(sin(x)) + x*cos(x)/sin(x)', dom: [0.3, 2.9] },
    { fTex: r`\left(\cos x\right)^{x}`, fEx: '(cos(x))^x', baseEx: 'cos(x)', lnTex: r`x\ln\left(\cos x\right)`, dTex: r`\ln\left(\cos x\right) - x\tan x`, dEx: 'ln(cos(x)) - x*tan(x)', dom: [0.1, 1.4] },
  ];
  return rng.pick(list);
}

function variableVariable(rng: Rng, level: Level): Problem {
  let e: VV;
  let traps: Problem['traps'] = [];
  if (level === 1) {
    const k = rng.pick([1, 1, 2, 3]);
    const hTex = k === 1 ? 'x' : `${k}x`;
    e = {
      fTex: `x^{${hTex}}`,
      fEx: k === 1 ? 'x^x' : `x^(${k}x)`,
      hEx: k === 1 ? 'x' : `${k}*x`,
      lnTex: `${hTex}\\ln x`,
      dTex: k === 1 ? r`\ln x + 1` : r`${k}\ln x + ${k}`,
      dEx: k === 1 ? 'ln(x) + 1' : `${k}*ln(x) + ${k}`,
      dom: [0.3, 4],
    };
  } else if (level === 2) e = rng.pick(VV_L2);
  else e = rng.bool(0.25) ? rng.pick(VV_L2) : vvL3(rng);

  const answerEx = `${e.fEx}*(${e.dEx})`;
  if (e.hEx !== undefined) {
    traps = [
      {
        answer: `(${e.hEx})*x^((${e.hEx}) - 1)`,
        message: r`Usaste la regla de la potencia, que solo vale cuando el exponente es una constante. Aquí el exponente también depende de $x$: toma logaritmos.`,
      },
    ];
  } else if (e.baseEx !== undefined) {
    traps = [
      {
        answer: `${e.fEx}*ln(${e.baseEx})`,
        message: r`Trataste la base como si fuera constante (regla de $a^{x}$). Pero la base también depende de $x$, y falta el término que sale de derivar el logaritmo de la base.`,
      },
    ];
  }
  const lead = rng.pick([
    r`Usa derivación logarítmica para hallar $f'(x)$ si $f(x) = ${e.fTex}$ (para los valores de $x$ donde está definida).`,
    r`Deriva $f(x) = ${e.fTex}$ tomando logaritmos en ambos lados.`,
  ]);
  return {
    variant: 'variable-variable',
    statement: lead,
    answer: ans.expr(answerEx, { domain: { x: e.dom } }),
    oracle: { kind: 'derivative', f: e.fEx },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    traps,
    hints: [
      r`La variable aparece en la base y en el exponente, así que ni la regla de la potencia ni la de $a^{x}$ sirven. Escribe $y = f(x)$ y toma $\ln$ de los dos lados.`,
      r`Con la ley del exponente queda $\ln y = ${e.lnTex}$. Deriva ambos lados (el izquierdo da $\frac{y'}{y}$) y al final multiplica por $y$.`,
    ],
    solution: [
      step(
        r`La variable está en la base y en el exponente: no se puede usar la regla de la potencia ni la de $a^{x}$. Escribe $y = ${e.fTex}$, toma logaritmo natural en ambos lados y baja el exponente con $\ln a^{b} = b\ln a$.`,
        r`\ln y = ${e.lnTex}`,
      ),
      step(
        r`Deriva ambos lados respecto a $x$. A la izquierda, por la regla de la cadena, $(\ln y)' = \frac{y'}{y}$; a la derecha usa las reglas de siempre (producto, cadena).`,
        r`\frac{y'}{y} = ${e.dTex}`,
        { prompt: r`Deriva el lado derecho: ¿cuánto vale $\dfrac{d}{dx}\left[${e.lnTex}\right]$?`, answer: ans.expr(e.dEx, { domain: { x: e.dom } }) },
      ),
      step(
        r`Multiplica por $y$ para despejar $y'$ y sustituye $y$ por la función original.`,
        r`f'(x) = ${e.fTex}\left(${e.dTex}\right)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: producto y cociente                                            */
/* -------------------------------------------------------------------------- */

function productoCociente(rng: Rng, level: Level): Problem {
  const fs = randFactors(rng, level);
  const fTex = funTex(fs);
  const fEx = funEx(fs);
  const sum = joinPieces(fs.map(logTerm));
  const lnTex = lnExpandedTex(fs);
  const steps: SolutionStep[] = [
    step(
      r`Escribe $y = f(x)$, toma $\ln$ en ambos lados y desarma el producto y el cociente con $\ln(ab) = \ln a + \ln b$, $\ln\frac{a}{b} = \ln a - \ln b$ y $\ln a^{n} = n\ln a$.`,
      r`\ln y = ${lnTex}`,
    ),
    step(
      r`Deriva ambos lados: $(\ln y)' = \frac{y'}{y}$ y cada término de la derecha es la derivada de un logaritmo, $\left(\ln u\right)' = \frac{u'}{u}$.`,
      r`\frac{y'}{y} = ${sum.tex}`,
      { prompt: r`¿Cuánto vale $\dfrac{f'(x)}{f(x)}$?`, answer: ans.expr(sum.ex, { domain: POS }) },
    ),
    step(r`Multiplica por $y = f(x)$ y sustituye la función original.`, r`f'(x) = ${fTex}\left(${sum.tex}\right)`),
  ];
  return {
    variant: 'producto-cociente',
    statement: r`Usa derivación logarítmica para hallar $f'(x)$ si $f(x) = ${fTex}$, con $x > 0$. Puedes dejar $f(x)$ sin desarrollar.`,
    answer: ans.expr(`(${fEx})*(${sum.ex})`, { domain: POS }),
    oracle: { kind: 'derivative', f: fEx },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Toma $\ln$ de los dos lados y usa las leyes de los logaritmos para convertir productos en sumas, cocientes en restas y potencias en coeficientes: así no necesitas la regla del producto ni la del cociente.`,
      r`Al derivar $\ln y$ obtienes $\frac{y'}{y}$ igualado a una suma de fracciones de la forma $\frac{u'}{u}$. Después multiplica por $f(x)$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  for (let t = 0; t < 120; t++) {
    const fs = randFactors(rng, level === 3 ? 2 : level, true);
    const a = level === 1 ? 1 : rng.pick([1, 2]);
    let fVal = Frac.ONE;
    let sVal = Frac.ZERO;
    for (const f of fs) {
      const bv = f.b.eval(a);
      const pw = bv.pow(f.e.n);
      fVal = f.den ? fVal.div(pw) : fVal.mul(pw);
      const term = f.b.deriv().eval(a).div(bv).mul(f.e);
      sVal = f.den ? sVal.sub(term) : sVal.add(term);
    }
    const val = fVal.mul(sVal);
    if (val.isZero() || Math.abs(val.n) > (level === 1 ? 2000 : 30000) || val.d > 400) continue;
    const fTex = funTex(fs);
    const fEx = funEx(fs);
    const sum = joinPieces(fs.map(logTerm));
    const sumAt = fmt.num(sVal);
    return {
      variant: 'en-un-punto',
      statement: r`Sea $f(x) = ${fTex}$. Usa derivación logarítmica para calcular $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(val),
      oracle: { kind: 'derivative', f: fEx, at: a },
      seconds: level === 1 ? 100 : 160,
      hints: [
        r`Primero halla $\frac{f'(x)}{f(x)} = (\ln f)'$ con las leyes de los logaritmos; después sustituye $x = ${a}$ y multiplica por $f(${a})$.`,
        r`No hace falta despejar $f'(x)$ en general: $f'(${a}) = f(${a})\cdot\left(\frac{f'}{f}\right)(${a})$.`,
      ],
      solution: [
        step(
          r`Toma $\ln$ en ambos lados y desarma el producto y el cociente con las leyes de los logaritmos.`,
          r`\ln y = ${lnExpandedTex(fs)}`,
        ),
        step(
          r`Deriva ambos lados: a la izquierda queda $\frac{y'}{y}$ y a la derecha la suma de $\frac{u'}{u}$ de cada término.`,
          r`\frac{f'(x)}{f(x)} = ${sum.tex}`,
          { prompt: r`¿Cuánto vale $\dfrac{f'(x)}{f(x)}$?`, answer: ans.expr(sum.ex, { domain: POS }) },
        ),
        step(
          r`Evalúa en $x = ${a}$ las dos partes que necesitas: el valor de la función y el de la suma.`,
          r`f(${a}) = ${fmt.num(fVal)}, \qquad \frac{f'(${a})}{f(${a})} = ${sumAt}`,
          { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fVal) },
        ),
        step(
          r`Como $f'(${a}) = f(${a})\cdot\frac{f'(${a})}{f(${a})}$, multiplica.`,
          r`f'(${a}) = ${fmt.paren(fVal)}\cdot ${fmt.paren(sVal)} = ${fmt.num(val)}`,
        ),
      ],
    };
  }
  return productoCociente(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/derivacion-logaritmica',

  lesson: {
    intro: r`La **derivación logarítmica** consiste en tomar $\ln$ a ambos lados antes de derivar. El logaritmo convierte potencias en coeficientes, productos en sumas y cocientes en restas, así que lo difícil se vuelve fácil. Es el único camino práctico para funciones como $x^{x}$, donde la variable está a la vez en la base y en el exponente, y ahorra mucho trabajo en productos y cocientes con muchos factores.`,

    visual: {
      text: r`Mira primero la tabla: el logaritmo cambia el nivel de cada operación, y por eso derivar $\ln y$ es mucho más cómodo que derivar $y$. Después mira la gráfica de $\azul{y = x^{x}}$ y la de su derivada $\rojo{y' = x^{x}\left(\ln x + 1\right)}$: donde la curva azul toca su punto más bajo, la roja cruza el eje $x$ porque \rojo{$\ln x + 1 = 0$}, es decir, en $x = \frac{1}{e}$.

El plan siempre es el mismo: $y \;\to\; \ln y \;\to\; \frac{y'}{y} \;\to\; y' = y\cdot\left(\ln y\right)'$.`,
      figures: [
        {
          figure: table({
            headers: [r`Antes (en $y$)`, r`Después (en $\ln y$)`],
            rows: [
              [r`Producto: $u\,v$`, r`Suma: $\ln u + \ln v$`],
              [r`Cociente: $\dfrac{u}{v}$`, r`Resta: $\ln u - \ln v$`],
              [r`Potencia: $u^{n}$`, r`Producto: $n\ln u$`],
              [r`Variable en el exponente: $x^{x}$`, r`Producto: $x\ln x$`],
            ],
            alt: 'Tabla de cuatro filas que muestra cómo el logaritmo natural transforma un producto en suma, un cociente en resta, una potencia en un producto y x a la x en x por ln de x.',
          }),
          caption: r`El logaritmo baja un nivel de dificultad: de productos a sumas, de potencias a productos.`,
        },
        {
          figure: graph({
            x: [0, 1.8],
            y: [-1.5, 5],
            fns: [
              { expr: 'x^x', color: 'azul', domain: [0.02, 1.8], label: r`y = x^{x}` },
              { expr: 'x^x*(ln(x) + 1)', color: 'rojo', domain: [0.02, 1.8], label: r`y'` },
            ],
            points: [
              { x: 0.368, y: 0.692, color: 'azul', label: r`\left(\tfrac{1}{e},\ \text{mínimo}\right)` },
              { x: 0.368, y: 0, color: 'rojo' },
            ],
            alt: 'Gráfica de equis a la equis en azul, que baja hasta un mínimo cerca de cero punto treinta y siete y luego sube, y de su derivada en rojo, que es negativa antes de ese punto, cruza el eje horizontal justo ahí y es positiva después.',
          }),
          caption: r`La curva \azul{azul} es $x^{x}$; la \rojo{roja} es su derivada. Donde la roja vale cero, la azul tiene su mínimo.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay funciones que no se pueden derivar con las reglas de siempre. Por ejemplo, equis elevada a equis: la variable está abajo, en la base, y también arriba, en el exponente. Ni la regla de la potencia ni la de la exponencial sirven. ' +
        'El truco es tomar logaritmo natural de los dos lados. El logaritmo baja el exponente y lo convierte en un producto: el logaritmo de y es equis por logaritmo de equis. ' +
        'Ahora sí sabes derivar eso, con la regla del producto. Del lado izquierdo, la derivada del logaritmo de y es y prima entre y, por la regla de la cadena. ' +
        'Al final solo falta un paso, y es el que más se olvida: multiplicar por y. Así, la derivada de equis a la equis es equis a la equis, por logaritmo de equis más uno. ' +
        'El mismo truco sirve para productos y cocientes largos: el logaritmo los convierte en sumas y restas, y cada sumando se deriva fácil.',
      mnemonic: 'Logaritmo, deriva, y multiplica por y: ln, deriva, por y.',
      selfTalk: '¿Por qué tomar logaritmos ayuda cuando la variable está en la base y en el exponente, y qué paso final no debes olvidar?',
    },

    reading: {
      text: r`**Idea.** Si $y = f(x) > 0$, entonces $\ln y = \ln f(x)$. Derivando ambos lados con la regla de la cadena, $\frac{y'}{y} = \left(\ln f(x)\right)'$, y por tanto
$$f'(x) = f(x)\cdot\left(\ln f(x)\right)'.$$

**Procedimiento.**

1. Escribe $y = f(x)$ y toma $\ln$ en ambos lados.
2. Simplifica con las leyes de los logaritmos: $\ln(ab) = \ln a + \ln b$, $\ln\frac{a}{b} = \ln a - \ln b$, $\ln a^{r} = r\ln a$.
3. Deriva ambos lados respecto a $x$ (el izquierdo da $\frac{y'}{y}$).
4. Multiplica por $y$ y sustituye $y$ por $f(x)$.

**Notas.**

- Es obligatoria cuando $x$ está en la base y en el exponente: $\left(x^{x}\right)' = x^{x}\left(\ln x + 1\right)$ para $x > 0$.
- No confundas casos: $\left(x^{n}\right)' = nx^{n-1}$ solo con exponente constante, y $\left(a^{x}\right)' = a^{x}\ln a$ solo con base constante.
- Si $f$ puede ser negativa, se usa $\ln|f(x)|$; como $\left(\ln|f|\right)' = \frac{f'}{f}$, el procedimiento y el resultado son los mismos.
- El cociente $\frac{f'}{f} = (\ln f)'$ se llama *derivada logarítmica* y mide la razón de cambio relativa de $f$.`,
      terms: [
        { term: 'Derivación logarítmica', def: r`Técnica que deriva $\ln y$ en lugar de $y$ y luego despeja $y' = y\,(\ln y)'$.` },
        { term: 'Derivada logarítmica', def: r`El cociente $\frac{f'(x)}{f(x)} = \left(\ln f(x)\right)'$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $a$ mueves el punto sobre la curva $y = x^{x}$ y ves su recta tangente. **Predice** primero: ¿en qué valor de $a$ la tangente será horizontal? Después muévelo y comprueba con la lectura de $\ln a + 1$. Busca (1) el valor de $a$ donde la pendiente es casi cero, (2) un valor donde la pendiente es negativa y otro donde es positiva, y (3) la pendiente en $a = 1$. ¿Qué signo tiene $\ln a + 1$ en cada caso, y por qué eso manda sobre el signo de la pendiente?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.1, max: 1.8, step: 0.01, value: 1 }],
        graph: graph({
          x: [0, 2],
          y: [-1, 5],
          fns: [
            { expr: 'x^x', color: 'azul', domain: [0.02, 2] },
            { expr: 'a^a + a^a*(ln(a) + 1)*(x - a)', color: 'rojo', domain: [0, 2] },
          ],
          points: [{ x: 'a', y: 'a^a', color: 'rojo' }],
          alt: 'Curva azul de equis a la equis con un punto rojo que se mueve sobre ella y su recta tangente roja en ese punto.',
        }),
        readouts: [
          { label: r`Factor $\ln a + 1$`, expr: 'ln(a) + 1', decimals: 3 },
          { label: r`Pendiente $a^{a}\left(\ln a + 1\right)$`, expr: 'a^a*(ln(a) + 1)', decimals: 3 },
        ],
        prompt: r`La \rojo{tangente roja} toca la curva \azul{azul} en el punto $\left(a, a^{a}\right)$. Mueve $a$ hasta que la tangente quede horizontal.`,
      },
    },

    formulas: [
      r`f'(x) = f(x)\,\left(\ln f(x)\right)'`,
      r`\left(x^{x}\right)' = x^{x}\left(\ln x + 1\right)`,
      r`\frac{y'}{y} = \left(\ln y\right)'`,
      r`\ln(ab) = \ln a + \ln b, \quad \ln\frac{a}{b} = \ln a - \ln b, \quad \ln a^{r} = r\ln a`,
    ],

    mistakes: [
      {
        wrong: r`$\left(x^{x}\right)' = x\cdot x^{x-1}$`,
        right: r`$\left(x^{x}\right)' = x^{x}\left(\ln x + 1\right)$`,
        why: r`La regla de la potencia exige un exponente **constante**. Si el exponente también depende de $x$, hay que tomar logaritmos.`,
      },
      {
        wrong: r`$\left(x^{x}\right)' = x^{x}\ln x$`,
        right: r`$\left(x^{x}\right)' = x^{x}\left(\ln x + 1\right)$`,
        why: r`Se derivó como $a^{x}$ (base constante). Al derivar $x\ln x$ se necesita la regla del producto, y el segundo sumando $x\cdot\frac{1}{x} = 1$ es el que se pierde.`,
      },
      {
        wrong: r`$\frac{y'}{y} = \ln x + 1 \;\Rightarrow\; y' = \ln x + 1$`,
        right: r`$y' = y\left(\ln x + 1\right) = x^{x}\left(\ln x + 1\right)$`,
        why: r`Lo que se obtuvo es $\frac{y'}{y}$, no $y'$. Falta multiplicar por $y$ y sustituir la función original.`,
      },
    ],

    realWorld: r`El cociente $\frac{f'}{f} = (\ln f)'$ es la razón de cambio relativa: mide qué porcentaje crece una población o un capital por unidad de tiempo, y por eso se usa en economía y biología. También es la forma de derivar con facilidad modelos con muchos factores multiplicándose.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'producto-cociente':
        return productoCociente(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return variableVariable(rng, level);
    }
  },
});
