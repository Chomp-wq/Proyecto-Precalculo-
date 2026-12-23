/**
 * Longitud de arco de una curva y = f(x): L = ∫ √(1 + [f′(x)]²) dx.
 * Los ejemplos están diseñados para que 1 + (f′)² sea un cuadrado perfecto.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { curveFigure, fr } from './_mas-aplicaciones-integral';

const VARIANTS = ['potencia-32', 'reciproca', 'catenaria', 'plantear'] as const;
type Variant = (typeof VARIANTS)[number];

const UNITS: [string, string][] = [
  ['m', 'metros'],
  ['km', 'kilómetros'],
  ['cm', 'centímetros'],
];

/** Integrando √(1 + (f′)²) construido con la derivada simbólica de f (comprobación independiente). */
const arcIntegrand = (f: string): string => `sqrt(1 + (${toExpr(diff(f, 'x'))})^2)`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: y = (2k/3) x^{3/2}                                             */
/* -------------------------------------------------------------------------- */

function potencia(rng: Rng, level: Level): Problem {
  const k = rng.pick(level === 1 ? [1] : level === 2 ? [1, 2] : [1, 2, 4]);
  // 1 + k²x = m²  ⇒  x = (m² − 1)/k²
  const ms: number[] = [];
  for (let m = 2; m <= 40; m++) {
    const x = (m * m - 1) / (k * k);
    if (Number.isInteger(x) && x >= 1 && x <= (level === 1 ? 8 : 15)) ms.push(m);
  }
  const mB = rng.pick(level === 1 ? ms.slice(0, 2) : ms);
  const lowers = ms.filter((m) => m < mB);
  const mA = level === 3 && lowers.length > 0 && rng.bool(0.7) ? rng.pick(lowers) : 1;
  const a = (mA * mA - 1) / (k * k);
  const b = (mB * mB - 1) / (k * k);
  const L = fr(2 * (mB ** 3 - mA ** 3), 3 * k * k);
  const [uSym, uName] = rng.pick(UNITS);
  const coefF = fr(2 * k, 3);
  const fTex = fmt.terms([[coefF, r`x^{3/2}`]]);
  const fEx = `(${2 * k}/3)*x^(3/2)`;
  const dTex = fmt.coef(k, r`\sqrt{x}`);
  const innerTex = fmt.terms([[1, ''], [k * k, 'x']]);
  const innerEx = ex.terms([[1, ''], [k * k, 'x']]);
  const c = fr(2, 3 * k * k);
  const antiTex = r`${fmt.num(c)}\left(1 + ${fmt.coef(k * k, 'x')}\right)^{3/2}`;

  // Trampas: olvidar la raíz y olvidar el factor 1/k² de la sustitución.
  const noRoot = fr(b - a).add(fr(k * k * (b * b - a * a), 2));
  const traps: { answer: string; message: string }[] = [];
  if (!noRoot.equals(L)) {
    traps.push({
      answer: ex.frac(noRoot.n, noRoot.d),
      message: r`Integraste $1 + (f')^{2}$ sin la raíz. El integrando es $\sqrt{1 + (f')^{2}}$: la raíz es parte de la fórmula.`,
    });
  }
  if (k !== 1) {
    const noFactor = fr(2 * (mB ** 3 - mA ** 3), 3);
    traps.push({
      answer: ex.frac(noFactor.n, noFactor.d),
      message: r`Al sustituir $u = 1 + ${k * k}x$ se tiene $\dd u = ${k * k}\,\dd x$, así que falta dividir entre $${k * k}$.`,
    });
  }

  return {
    variant: 'potencia-32',
    statement: r`Un sendero sigue la curva $y = ${fTex}$, con $x$ y $y$ en ${uName}. Calcula su longitud desde $x = ${a}$ hasta $x = ${b}$. Escribe tu respuesta en ${uName} como entero o fracción simplificada.`,
    figure: curveFigure(fEx, a, b, `Curva azul que parte del origen y sube cada vez más rápido, entre los puntos A, con equis igual a ${a}, y B, con equis igual a ${b}.`),
    answer: ans.frac(L, 1, { unit: uSym }),
    oracle: { kind: 'integral', f: arcIntegrand(fEx), a, b },
    traps,
    calc: true,
    seconds: level === 1 ? 110 : level === 2 ? 140 : 170,
    hints: [
      r`Usa $L = \int_{a}^{b} \sqrt{1 + [f'(x)]^{2}}\,\dd x$. Primero deriva: $\left(x^{3/2}\right)' = \frac{3}{2}x^{1/2}$.`,
      r`Al calcular $1 + (f')^{2}$ queda una expresión lineal en $x$ dentro de la raíz. Intégrala con la sustitución $u = ${innerTex}$.`,
    ],
    solution: [
      step(
        r`La longitud de la curva es $L = \int_{a}^{b} \sqrt{1 + [f'(x)]^{2}}\,\dd x$. Empieza derivando.`,
        r`f'(x) = ${fmt.num(coefF)}\cdot\frac{3}{2}\,x^{1/2} = ${dTex}`,
        { prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`, answer: ans.expr(`${k}*x^(1/2)`, { domain: { x: [0.1, 12] } }) },
      ),
      step(
        r`Eleva la derivada al cuadrado y suma $1$. Es una expresión sencilla.`,
        r`1 + [f'(x)]^{2} = 1 + \left(${dTex}\right)^{2} = ${innerTex}`,
        { prompt: r`¿Cuánto vale $1 + [f'(x)]^{2}$?`, answer: ans.expr(innerEx) },
      ),
      step(r`Plantea la integral.`, r`L = \int_{${a}}^{${b}} \sqrt{${innerTex}}\,\dd x`),
      step(
        r`Sustituye $u = ${innerTex}$, de modo que $\dd u = ${k * k}\,\dd x$ y $\sqrt{u} = u^{1/2}$. Una antiderivada es:`,
        r`\int \sqrt{${innerTex}}\,\dd x = ${antiTex}`,
      ),
      step(
        r`Evalúa en los límites. En $x = ${b}$ la base vale $1 + ${k * k}\cdot ${b} = ${mB * mB}$, y $${mB * mB}^{3/2} = ${mB ** 3}$; en $x = ${a}$ vale $1 + ${k * k}\cdot ${a} = ${mA * mA}$ y $${mA * mA}^{3/2} = ${mA ** 3}$.`,
        r`L = ${fmt.num(c)}\left(${mB ** 3} - ${mA ** 3}\right) = ${fmt.num(L)}\ \text{${uSym}}`,
        { prompt: r`¿Cuánto vale $\sqrt{1 + ${k * k}\cdot ${b}}$?`, answer: ans.num(mB) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: curvas con f′ = (xⁿ − x⁻ⁿ)/2                                   */
/* -------------------------------------------------------------------------- */

interface Recip {
  n: number;
  fTex: string;
  fEx: string;
  dTex: string;
  rootTex: string;
  rootEx: string;
}

function recipSpec(n: number): Recip {
  const dTex = n === 1 ? r`\frac{x}{2} - \frac{1}{2x}` : r`\frac{x^{${n}}}{2} - \frac{1}{2x^{${n}}}`;
  const rootTex = n === 1 ? r`\frac{x}{2} + \frac{1}{2x}` : r`\frac{x^{${n}}}{2} + \frac{1}{2x^{${n}}}`;
  const rootEx = n === 1 ? 'x/2 + 1/(2x)' : `x^${n}/2 + 1/(2x^${n})`;
  if (n === 1) return { n, fTex: r`\frac{x^{2}}{4} - \frac{1}{2}\ln x`, fEx: 'x^2/4 - ln(x)/2', dTex, rootTex, rootEx };
  if (n === 2) return { n, fTex: r`\frac{x^{3}}{6} + \frac{1}{2x}`, fEx: 'x^3/6 + 1/(2x)', dTex, rootTex, rootEx };
  return { n, fTex: r`\frac{x^{4}}{8} + \frac{1}{4x^{2}}`, fEx: 'x^4/8 + 1/(4x^2)', dTex, rootTex, rootEx };
}

/** Antiderivada exacta de √(1 + f′²) para n ≥ 2, evaluada en x. */
function recipG(n: number, x: number): Frac {
  return fr(x ** (n + 1), 2 * (n + 1)).sub(fr(1, 2 * (n - 1) * x ** (n - 1)));
}

function reciproca(rng: Rng, level: Level): Problem {
  const n = level === 2 ? (rng.bool(0.25) ? 1 : 2) : rng.pick([1, 2, 3]);
  const sp = recipSpec(n);
  const [uSym, uName] = rng.pick(UNITS);
  let a = 1;
  let b = rng.pick([2, 3]);
  let useE = false;
  if (n === 1) {
    if (level === 3 && rng.bool(0.4)) useE = true;
    else b = rng.pick([2, 3, 5]);
  } else if (level === 3 && rng.bool(0.5)) {
    a = 2;
    b = rng.pick([3, 4]);
  }
  const bTex = useE ? 'e' : String(b);
  const bNum = useE ? Math.E : b;

  let answer;
  let valueTex: string;
  let Gtex: string;
  if (n === 1) {
    const poly = fr(useE ? 1 : b * b - 1, 4);
    answer = useE
      ? ans.exact(ex.terms([[fr(1, 4), 'e^2'], [fr(1, 4), '']]), { unit: uSym })
      : ans.exact(ex.terms([[poly, ''], [fr(1, 2), `ln(${b})`]]), { unit: uSym });
    valueTex = useE ? fmt.terms([[fr(1, 4), 'e^{2}'], [fr(1, 4), '']]) : fmt.terms([[poly, ''], [fr(1, 2), r`\ln ${b}`]]);
    Gtex = r`\frac{x^{2}}{4} + \frac{1}{2}\ln x`;
  } else {
    const L = recipG(n, b).sub(recipG(n, a));
    answer = ans.frac(L, 1, { unit: uSym });
    valueTex = fmt.num(L);
    Gtex = n === 2 ? r`\frac{x^{3}}{6} - \frac{1}{2x}` : r`\frac{x^{4}}{8} - \frac{1}{4x^{2}}`;
  }

  const Gb = n === 1 ? '' : fmt.num(recipG(n, b));
  const evalStep =
    n === 1
      ? useE
        ? r`L = \left(\frac{e^{2}}{4} + \frac{1}{2}\ln e\right) - \left(\frac{1}{4} + \frac{1}{2}\ln 1\right) = \frac{e^{2}}{4} + \frac{1}{2} - \frac{1}{4} = ${valueTex}\ \text{${uSym}}`
        : r`L = \left(\frac{${b * b}}{4} + \frac{1}{2}\ln ${b}\right) - \left(\frac{1}{4} + \frac{1}{2}\ln 1\right) = ${valueTex}\ \text{${uSym}}`
      : r`L = ${Gb} - ${fmt.paren(recipG(n, a))} = ${valueTex}\ \text{${uSym}}`;

  const Fn = r`\left[${Gtex}\right]_{${a}}^{${bTex}}`;

  return {
    variant: 'reciproca',
    statement: r`Un cable sigue la curva $y = ${sp.fTex}$ (con $x$ y $y$ en ${uName}) entre $x = ${a}$ y $x = ${bTex}$. Calcula su longitud. ${n === 1 ? 'Da el valor exacto (con logaritmo natural si aparece), no una aproximación decimal.' : 'Escribe tu respuesta en ' + uName + ' como fracción simplificada.'}`,
    figure: curveFigure(sp.fEx, a, bNum, `Curva azul definida para equis positiva, entre los puntos A, con equis igual a ${a}, y B, con equis igual a ${useE ? 'e' : b}.`),
    answer,
    oracle: { kind: 'integral', f: arcIntegrand(sp.fEx), a, b: useE ? 'e' : b },
    calc: true,
    seconds: level === 2 ? 150 : 200,
    hints: [
      r`Deriva la función: $f'(x) = ${sp.dTex}$. Al elevarla al cuadrado y sumar $1$, el resultado es un cuadrado perfecto.`,
      r`Comprueba el patrón: $1 + \left(A - B\right)^{2}$ con $A\,B = \frac{1}{4}$ es $\left(A + B\right)^{2}$. Así la raíz desaparece y solo queda integrar $${sp.rootTex}$.`,
    ],
    solution: [
      step(r`Deriva $f$ (la derivada de $x^{k}$ es $kx^{k-1}$).`, r`f'(x) = ${sp.dTex}`, {
        prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
        answer: ans.expr(n === 1 ? 'x/2 - 1/(2x)' : `x^${n}/2 - 1/(2x^${n})`, { domain: { x: [0.5, 6] } }),
      }),
      step(
        r`Calcula $1 + [f'(x)]^{2}$. Al desarrollar el cuadrado, el término del medio es $-\frac{1}{2}$ y se combina con el $1$:`,
        r`1 + \left(${sp.dTex}\right)^{2} = ${n === 1 ? r`\frac{x^{2}}{4} + \frac{1}{2} + \frac{1}{4x^{2}}` : r`\frac{x^{${2 * n}}}{4} + \frac{1}{2} + \frac{1}{4x^{${2 * n}}}`} = \left(${sp.rootTex}\right)^{2}`,
      ),
      step(
        r`Como es un cuadrado perfecto (y la expresión es positiva para $x > 0$), la raíz se simplifica. Plantea la integral.`,
        r`L = \int_{${a}}^{${bTex}} \left(${sp.rootTex}\right)\dd x`,
      ),
      step(r`Integra término a término.`, r`L = ${Fn}`, {
        prompt: r`¿Cuál es la antiderivada de $${n === 1 ? r`\frac{x}{2}` : r`\frac{x^{${n}}}{2}`}$, sin la constante?`,
        answer: ans.expr(n === 1 ? 'x^2/4' : `x^${n + 1}/${2 * (n + 1)}`),
      }),
      step(r`Evalúa en los límites y simplifica.`, evalStep),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: catenaria y = (eˣ + e⁻ˣ)/2                                     */
/* -------------------------------------------------------------------------- */

function catenaria(rng: Rng, level: Level): Problem {
  const [uSym, uName] = rng.pick(UNITS.slice(0, 2));
  // Límites x = ln p … ln q  (p = 1 → x = 0).
  let p = 1;
  let q = rng.pick([2, 3]);
  let symmetric = false;
  if (level === 2) q = rng.pick([2, 3, 4, 5]);
  if (level === 3) {
    if (rng.bool(0.4)) {
      symmetric = true;
      q = rng.pick([2, 3, 4]);
    } else {
      p = rng.pick([2, 3]);
      q = p + rng.pick([1, 2, 3]);
    }
  }
  const lowTex = symmetric ? r`-\ln ${q}` : p === 1 ? '0' : r`\ln ${p}`;
  const upTex = r`\ln ${q}`;
  const lowEx = symmetric ? `-ln(${q})` : p === 1 ? '0' : `ln(${p})`;
  const sh = (t: number): Frac => fr(t * t - 1, 2 * t); // (t − 1/t)/2
  const L = symmetric ? sh(q).mul(2) : sh(q).sub(p === 1 ? fr(0) : sh(p));
  const f = '(e^x + e^(-x))/2';
  const lowNum = symmetric ? -Math.log(q) : Math.log(p);

  const evalLine = symmetric
    ? r`L = \frac{e^{\ln ${q}} - e^{-\ln ${q}}}{2} - \frac{e^{-\ln ${q}} - e^{\ln ${q}}}{2} = \left(\frac{${q}}{2} - \frac{1}{2\cdot ${q}}\right)\cdot 2 = ${fmt.num(L)}\ \text{${uSym}}`
    : p === 1
      ? r`L = \frac{e^{\ln ${q}} - e^{-\ln ${q}}}{2} - \frac{e^{0} - e^{0}}{2} = \frac{${q} - \frac{1}{${q}}}{2} - 0 = ${fmt.num(L)}\ \text{${uSym}}`
      : r`L = \frac{${q} - \frac{1}{${q}}}{2} - \frac{${p} - \frac{1}{${p}}}{2} = ${fmt.num(sh(q))} - ${fmt.num(sh(p))} = ${fmt.num(L)}\ \text{${uSym}}`;

  return {
    variant: 'catenaria',
    statement: r`Un cable colgado entre dos postes toma la forma de la curva $y = \frac{e^{x} + e^{-x}}{2}$, con $x$ y $y$ en ${uName}. Calcula la longitud del cable entre $x = ${lowTex}$ y $x = ${upTex}$. Escribe tu respuesta en ${uName} como fracción simplificada.`,
    figure: curveFigure(f, lowNum, Math.log(q), `Curva azul en forma de cadena colgante, simétrica respecto al eje vertical, entre los puntos A y B marcados en rojo.`),
    answer: ans.frac(L, 1, { unit: uSym }),
    oracle: { kind: 'integral', f: arcIntegrand(f), a: lowEx, b: `ln(${q})` },
    calc: true,
    seconds: level === 1 ? 100 : level === 2 ? 120 : 160,
    hints: [
      r`Deriva: $f'(x) = \frac{e^{x} - e^{-x}}{2}$. Al calcular $1 + (f')^{2}$ obtendrás un cuadrado perfecto.`,
      r`Recuerda que $e^{\ln a} = a$ y $e^{-\ln a} = \frac{1}{a}$ para $a > 0$.`,
    ],
    solution: [
      step(r`Deriva la función.`, r`f'(x) = \frac{e^{x} - e^{-x}}{2}`, {
        prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
        answer: ans.expr('(e^x - e^(-x))/2'),
      }),
      step(
        r`Calcula $1 + [f'(x)]^{2}$. Como $e^{x}e^{-x} = 1$, los productos cruzados dan $\mp\frac{1}{2}$ y el resultado es un cuadrado perfecto.`,
        r`1 + \frac{e^{2x} - 2 + e^{-2x}}{4} = \frac{e^{2x} + 2 + e^{-2x}}{4} = \left(\frac{e^{x} + e^{-x}}{2}\right)^{2}`,
      ),
      step(
        r`La expresión $\frac{e^{x} + e^{-x}}{2}$ siempre es positiva, así que la raíz es ella misma. Plantea e integra.`,
        r`L = \int_{${lowTex}}^{${upTex}} \frac{e^{x} + e^{-x}}{2}\,\dd x = \left[\frac{e^{x} - e^{-x}}{2}\right]_{${lowTex}}^{${upTex}}`,
        {
          prompt: r`¿Cuál es una antiderivada de $\frac{e^{x} + e^{-x}}{2}$, sin la constante?`,
          answer: ans.expr('(e^x - e^(-x))/2'),
        },
      ),
      step(r`Evalúa usando $e^{\ln a} = a$.`, evalLine),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear la integral                                           */
/* -------------------------------------------------------------------------- */

interface CurveSpec {
  fTex: string;
  dTex: string;
  dEx: string;
  correct: string;
  wrongNoDeriv: string;
  wrongNoSquare: string;
  wrongNoRoot: string;
  a: number;
  b: number;
}

function curveSpec(rng: Rng, level: Level): CurveSpec {
  if (level < 3) {
    const p = rng.pick([2, 3, 4]);
    const a = level === 1 ? 1 : rng.pick([1, 2, 3]);
    const mono = (c: number, e: number): string => fmt.terms([[c, e === 0 ? '' : e === 1 ? 'x' : `x^{${e}}`]]);
    const lim = rng.pick([[0, 1], [0, 2], [1, 2], [0, 3]]) as [number, number];
    return {
      fTex: mono(a, p),
      dTex: mono(a * p, p - 1),
      dEx: `${a * p}*x^${p - 1}`,
      correct: `1 + ${mono((a * p) ** 2, 2 * p - 2)}`,
      wrongNoDeriv: `1 + ${mono(a * a, 2 * p)}`,
      wrongNoSquare: `1 + ${mono(a * p, p - 1)}`,
      wrongNoRoot: `1 + ${mono((a * p) ** 2, 2 * p - 2)}`,
      a: lim[0],
      b: lim[1],
    };
  }
  const t = rng.int(0, 3);
  if (t === 0) {
    const k = rng.pick([2, 3]);
    return {
      fTex: `e^{${k}x}`,
      dTex: `${k}e^{${k}x}`,
      dEx: `${k}*e^(${k}x)`,
      correct: `1 + ${k * k}e^{${2 * k}x}`,
      wrongNoDeriv: `1 + e^{${2 * k}x}`,
      wrongNoSquare: `1 + ${k}e^{${k}x}`,
      wrongNoRoot: `1 + ${k * k}e^{${2 * k}x}`,
      a: 0,
      b: rng.pick([1, 2]),
    };
  }
  if (t === 1) {
    return {
      fTex: r`\sen x`,
      dTex: r`\cos x`,
      dEx: 'cos(x)',
      correct: r`1 + \cos^{2} x`,
      wrongNoDeriv: r`1 + \sen^{2} x`,
      wrongNoSquare: r`1 + \cos x`,
      wrongNoRoot: r`1 + \cos^{2} x`,
      a: 0,
      b: rng.pick([1, 2]),
    };
  }
  if (t === 2) {
    return {
      fTex: r`\ln x`,
      dTex: r`\frac{1}{x}`,
      dEx: '1/x',
      correct: r`1 + \frac{1}{x^{2}}`,
      wrongNoDeriv: r`1 + \left(\ln x\right)^{2}`,
      wrongNoSquare: r`1 + \frac{1}{x}`,
      wrongNoRoot: r`1 + \frac{1}{x^{2}}`,
      a: 1,
      b: rng.pick([2, 3, 4]),
    };
  }
  return {
    fTex: r`\sqrt{x}`,
    dTex: r`\frac{1}{2\sqrt{x}}`,
    dEx: '1/(2*sqrt(x))',
    correct: r`1 + \frac{1}{4x}`,
    wrongNoDeriv: `1 + x`,
    wrongNoSquare: r`1 + \frac{1}{2\sqrt{x}}`,
    wrongNoRoot: r`1 + \frac{1}{4x}`,
    a: 1,
    b: rng.pick([4, 9]),
  };
}

function plantear(rng: Rng, level: Level): Problem {
  const c = curveSpec(rng, level);
  const wrap = (inner: string, root: boolean): string =>
    root
      ? r`$\displaystyle\int_{${c.a}}^{${c.b}} \sqrt{${inner}}\,\dd x$`
      : r`$\displaystyle\int_{${c.a}}^{${c.b}} \left(${inner}\right)\dd x$`;
  const good = wrap(c.correct, true);
  const options = [good, wrap(c.wrongNoDeriv, true), wrap(c.wrongNoSquare, true), wrap(c.wrongNoRoot, false)];
  return {
    variant: 'plantear',
    statement: r`¿Qué integral da la longitud de la curva $y = ${c.fTex}$ entre $x = ${c.a}$ y $x = ${c.b}$? (No hace falta calcularla.)`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      r`La longitud es $\int_{a}^{b} \sqrt{1 + [f'(x)]^{2}}\,\dd x$. Necesitas $f'(x)$, no $f(x)$.`,
      r`Revisa que la derivada esté elevada al cuadrado y que todo lo que está dentro quede bajo una raíz.`,
    ],
    solution: [
      step(r`Deriva la función: la fórmula de la longitud usa $f'$.`, r`f'(x) = ${c.dTex}`, {
        prompt: r`¿Cuánto vale $f'(x)$, la derivada de la función de la curva?`,
        answer: ans.expr(c.dEx, { domain: { x: [0.5, 8] } }),
      }),
      step(r`Eleva $f'$ al cuadrado, suma $1$ y pon todo bajo la raíz.`, r`\sqrt{${c.correct}}`),
      step(
        r`Coloca los límites dados. La opción correcta es la que tiene la raíz de $1 + (f')^{2}$; las demás usan $f$ en lugar de $f'$, olvidan elevar al cuadrado u omiten la raíz.`,
        r`L = \int_{${c.a}}^{${c.b}} \sqrt{${c.correct}}\,\dd x`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'mas-aplicaciones-integral/longitud-arco',

  lesson: {
    intro: r`La **longitud de arco** es lo que mediría una cuerda si la pegaras sobre una curva y la estiraras. Para una curva $y = f(x)$ entre $x = a$ y $x = b$, se calcula sumando infinitos segmentos diminutos: $L = \int_{a}^{b} \sqrt{1 + [f'(x)]^{2}}\,\dd x$. Sirve para medir cables, carreteras, ríos en un mapa o cualquier trayectoria curva.`,

    visual: {
      text: r`Primero mira la curva \azul{azul}: no puedes medirla con una regla, pero sí puedes cubrirla con segmentos \naranja{naranja} rectos y sumar sus longitudes. Entre más segmentos uses, mejor se pega la poligonal a la curva.

Ahora amplía uno de esos trocitos (segunda figura). Es la hipotenusa \rojo{$\dd s$} de un triángulo cuyos catetos son el avance horizontal \naranja{$\dd x$} y el cambio vertical \verde{$\dd y$}. Por Pitágoras:

$$\rojo{\dd s} = \sqrt{\naranja{\dd x}^{2} + \verde{\dd y}^{2}} = \sqrt{1 + \left(\frac{\verde{\dd y}}{\naranja{\dd x}}\right)^{2}}\;\naranja{\dd x}$$

Sumar todos los $\rojo{\dd s}$ es integrar, y $\frac{\dd y}{\dd x}$ es la derivada $f'(x)$.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 3.5],
            y: [-0.5, 5],
            fns: [{ expr: 'x^2/2', color: 'azul', domain: [0, 3] }],
            segments: [
              { from: [0, 0], to: [1, 0.5], color: 'naranja' },
              { from: [1, 0.5], to: [2, 2], color: 'naranja' },
              { from: [2, 2], to: [3, 4.5], color: 'naranja' },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 1, y: 0.5, color: 'rojo' },
              { x: 2, y: 2, color: 'rojo' },
              { x: 3, y: 4.5, color: 'rojo' },
            ],
            alt: 'Una curva azul con forma de parábola que sube de izquierda a derecha, cubierta por tres segmentos rectos naranjas que unen cuatro puntos rojos sobre ella.',
          }),
          caption: r`Tres segmentos suman $\approx 5.61$; la curva $y = \frac{x^{2}}{2}$ en $[0, 3]$ mide $\approx 5.65$. Con más segmentos la suma se acerca a la longitud real.`,
        },
        {
          figure: graph({
            x: [0, 4],
            y: [0, 3],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              { from: [0.5, 0.5], to: [3.5, 0.5], color: 'naranja', label: r`\dd x` },
              { from: [3.5, 0.5], to: [3.5, 2.3], color: 'verde', label: r`\dd y` },
              { from: [0.5, 0.5], to: [3.5, 2.3], color: 'rojo', label: r`\dd s` },
            ],
            alt: 'Triángulo rectángulo con un cateto horizontal naranja llamado diferencial de equis, un cateto vertical verde llamado diferencial de ye, y la hipotenusa roja llamada diferencial de ese.',
          }),
          caption: r`Un trocito de curva ampliado: $\rojo{\dd s}^{2} = \naranja{\dd x}^{2} + \verde{\dd y}^{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres medir un camino curvo con una regla recta. No se puede, pero sí puedes partir el camino en muchísimos pedacitos, tan pequeños que cada uno es casi recto. ' +
        'Cada pedacito es la hipotenusa de un triángulo muy chiquito: un lado es lo que avanzas en horizontal y el otro es lo que subes o bajas. Por Pitágoras, el pedacito mide la raíz cuadrada de avance al cuadrado más subida al cuadrado. ' +
        'Si sacas el avance como factor común, queda la raíz cuadrada de uno más la derivada al cuadrado, multiplicada por el avance. Sumar todos esos pedacitos es una integral. ' +
        'Entonces la longitud es la integral, desde a hasta b, de la raíz cuadrada de uno más la derivada de efe al cuadrado, diferencial de equis. ' +
        'Un detalle práctico: casi nunca sale una integral fácil. Los problemas de libro se diseñan para que uno más la derivada al cuadrado sea un cuadrado perfecto, y la raíz desaparece. ' +
        'Cuando derives, eleves al cuadrado y te quede algo con pinta de binomio al cuadrado, vas por buen camino.',
      mnemonic: 'Uno más la derivada al cuadrado, todo bajo la raíz: así se mide una curva.',
      selfTalk: '¿Cómo le explicarías a alguien, sin fórmulas, por qué aparece una raíz cuadrada y una derivada cuando mides la longitud de una curva?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ una función con derivada continua en $[a, b]$. La **longitud de arco** de la curva $y = f(x)$ desde $x = a$ hasta $x = b$ es

$$L = \int_{a}^{b} \sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x .$$

Esta fórmula viene de aproximar la curva con segmentos de longitud $\sqrt{\Delta x^{2} + \Delta y^{2}} = \sqrt{1 + \left(\frac{\Delta y}{\Delta x}\right)^{2}}\,\Delta x$ y de tomar el límite.

**Procedimiento.**

1. Calcula $f'(x)$.
2. Calcula $1 + \left[f'(x)\right]^{2}$ y simplifica; busca que sea un cuadrado perfecto.
3. Escribe la integral $\int_{a}^{b} \sqrt{\,\cdot\,}\,\dd x$ (la raíz de un cuadrado es un valor absoluto: $\sqrt{g^{2}} = |g|$).
4. Integra y evalúa en los límites.

**Notas.**

- La longitud siempre es positiva y mayor o igual que la distancia en línea recta entre los extremos.
- Si $f$ es una recta, la fórmula devuelve la distancia entre los dos puntos.
- Pocas curvas dan una integral con antiderivada elemental; por eso se eligen $f$ tales que $1 + (f')^{2}$ sea un cuadrado, o se aproxima la integral numéricamente.
- Unidades: la longitud se mide en las mismas unidades que $x$ y $y$.`,
      terms: [
        { term: 'Longitud de arco', def: r`Longitud de una curva entre dos de sus puntos, dada por $\int_{a}^{b} \sqrt{1 + [f'(x)]^{2}}\,\dd x$.` },
        { term: 'Elemento de arco', def: r`El trocito diminuto $\dd s = \sqrt{1 + [f'(x)]^{2}}\,\dd x$ cuya suma da la longitud.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$: la curva $y = \frac{2}{3}x^{3/2}$ se mide desde el origen hasta el punto rojo y se compara con la **cuerda** (el segmento recto, en rojo punteado). **Predice** antes de mover: ¿la curva medirá más o menos que la cuerda? Haz esto: 1) elige $b = 3$ y anota las dos lecturas; 2) sube $b$ a $6$ y observa la diferencia; 3) busca un $b$ donde la curva mida más de $11$. Luego comprueba con la fórmula: $L = \frac{2}{3}\left[(1 + b)^{3/2} - 1\right]$. ¿Por qué la diferencia crece con $b$?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 6, step: 0.5, value: 3 }],
        graph: graph({
          x: [-0.5, 7],
          y: [-0.5, 11],
          fns: [{ expr: '2/3*x^(3/2)', color: 'azul' }],
          segments: [{ from: [0, 0], to: ['b', '2/3*b^(3/2)'], color: 'rojo', dashed: true }],
          points: [
            { x: 0, y: 0, color: 'rojo' },
            { x: 'b', y: '2/3*b^(3/2)', color: 'rojo' },
          ],
          alt: 'Curva azul que sube desde el origen y una cuerda roja punteada del origen al punto de la curva con abscisa b.',
        }),
        readouts: [
          { label: r`Longitud de la curva $L$`, expr: '2/3*((1 + b)^(3/2) - 1)', decimals: 3 },
          { label: r`Longitud de la cuerda`, expr: 'sqrt(b^2 + (2/3*b^(3/2))^2)', decimals: 3 },
          { label: r`Diferencia curva menos cuerda`, expr: '2/3*((1 + b)^(3/2) - 1) - sqrt(b^2 + (2/3*b^(3/2))^2)', decimals: 3 },
        ],
        prompt: r`La curva \azul{azul} siempre es más larga que la cuerda \rojo{roja}. Observa cómo cambia la diferencia al mover $b$.`,
      },
    },

    formulas: [
      r`L = \int_{a}^{b} \sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x`,
      r`\dd s = \sqrt{1 + \left(\frac{\dd y}{\dd x}\right)^{2}}\,\dd x`,
    ],

    mistakes: [
      {
        wrong: r`$L = \int_{a}^{b} \sqrt{1 + f(x)^{2}}\,\dd x$`,
        right: r`$L = \int_{a}^{b} \sqrt{1 + \left[f'(x)\right]^{2}}\,\dd x$`,
        why: r`Se usa la función en lugar de su derivada. Lo que aporta el trocito de curva es su **pendiente** $f'$, no su altura $f$.`,
      },
      {
        wrong: r`$\sqrt{1 + x^{2}} = 1 + x$`,
        right: r`$\sqrt{1 + x^{2}}$ no se simplifica así; solo $\sqrt{(1 + x)^{2}} = |1 + x|$`,
        why: r`La raíz de una suma no es la suma de las raíces. Comprueba con $x = 1$: $\sqrt{2} \neq 2$. Antes de quitar la raíz, verifica que lo de adentro sea un cuadrado perfecto.`,
      },
      {
        wrong: r`$\int \sqrt{1 + 4x}\,\dd x = \frac{2}{3}\left(1 + 4x\right)^{3/2}$`,
        right: r`$\int \sqrt{1 + 4x}\,\dd x = \frac{1}{4}\cdot\frac{2}{3}\left(1 + 4x\right)^{3/2}$`,
        why: r`Al sustituir $u = 1 + 4x$, $\dd u = 4\,\dd x$: falta dividir entre $4$ (la derivada de lo de adentro).`,
      },
    ],

    realWorld: r`Se usa para calcular cuánto cable, tubería o riel se necesita para seguir una curva, la longitud de una carretera con pendientes y la distancia recorrida por un objeto que sigue una trayectoria.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const opts: Variant[] = level === 1 ? ['potencia-32', 'catenaria', 'plantear'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(opts);
    switch (v) {
      case 'reciproca':
        return reciproca(rng, level);
      case 'catenaria':
        return catenaria(rng, level);
      case 'plantear':
        return plantear(rng, level);
      default:
        return potencia(rng, level);
    }
  },
});
