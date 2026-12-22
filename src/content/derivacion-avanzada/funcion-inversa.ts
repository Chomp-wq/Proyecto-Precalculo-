/**
 * Derivada de una función inversa: (f⁻¹)'(a) = 1 / f'(f⁻¹(a)), sin despejar la inversa.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['tabla', 'polinomio', 'trascendente', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const INV_AT = (a: string): string => r`\left(f^{-1}\right)'(${a})`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: valores de f y f' dados en una tabla                           */
/* -------------------------------------------------------------------------- */

function tabla(rng: Rng, level: Level): Problem {
  const decreasing = level === 3 && rng.bool();
  const dir = decreasing ? -1 : 1;
  let rows: { x: number; fv: number; fd: Frac }[] = [];
  let b = 0;
  let a = 0;
  let fpb = Frac.of(2);
  for (let t = 0; t < 100; t++) {
    const xs = rng.pickN([-3, -2, -1, 0, 1, 2, 3, 4], 4).sort((p, q) => p - q);
    let v = rng.int(-5, 1);
    const vals: number[] = [];
    for (let i = 0; i < 4; i++) {
      vals.push(v);
      v += rng.int(2, 4);
    }
    const fvs = decreasing ? vals.map((q) => -q) : vals;
    const mags = level === 3 ? [Frac.of(1, 2), Frac.of(2, 3), Frac.of(3, 2), Frac.of(3), Frac.of(4, 3), Frac.of(2), Frac.of(1, 3), Frac.of(5, 2)] : [Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(5), Frac.of(6)];
    rows = xs.map((x, i) => ({ x, fv: fvs[i], fd: rng.pick(mags).mul(dir) }));
    const row = rng.pick(rows);
    b = row.x;
    a = row.fv;
    fpb = row.fd;
    if (b === 0 && level === 3) continue;
    if (Math.abs(fpb.toNumber()) === 1) continue;
    break;
  }
  const tbl = table({
    headers: [r`$x$`, r`$f(x)$`, r`$f'(x)$`],
    rows: rows.map((q) => [`$${q.x}$`, `$${q.fv}$`, `$${fmt.num(q.fd)}$`]),
    alt: 'Tabla con cuatro valores de equis, el valor de f en cada uno y el valor de la derivada de f.',
  });
  const recip = Frac.ONE.div(fpb);
  const twist = level === 3;
  const value = twist ? recip.mul(2 * b) : recip;
  const aInX = rows.some((q) => q.x === a);
  const traps: Problem['traps'] = [];
  const addTrap = (v: Frac, msg: string): void => {
    if (!v.equals(value) && traps.length < 4) traps.push({ answer: v.toExpr(), message: msg });
  };
  if (!twist) {
    addTrap(fpb, r`Falta el recíproco: la fórmula es $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$, no $f'(b)$.`);
    addTrap(recip.neg(), r`Cuida el signo: el recíproco de $f'(b)$ conserva su signo.`);
    const row = rows.find((q) => q.x === a);
    if (row) addTrap(Frac.ONE.div(row.fd), r`Evaluaste $f'$ en $a$, pero hay que evaluarla en $b = f^{-1}(a)$, el $x$ cuyo $f(x)$ vale $a$.`);
  } else {
    addTrap(Frac.of(2 * b).mul(fpb), r`Se multiplicó por $f'(b)$ en lugar de dividir: $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$.`);
  }
  return {
    variant: 'tabla',
    statement: twist
      ? r`La tabla da valores de una función $f$ derivable e invertible y de su derivada. Sea $g = f^{-1}$ y $h(x) = \left[g(x)\right]^{2}$. Calcula $h'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`
      : r`La tabla da valores de una función $f$ derivable e invertible y de su derivada. Calcula $${INV_AT(`${a}`)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: tbl,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: twist ? `2*(${b})/(${fpb.toExpr()})` : `1/(${fpb.toExpr()})` },
    traps,
    seconds: twist ? 90 : 60,
    hints: twist
      ? [
          r`Primero busca en la tabla el valor $b$ con $f(b) = ${a}$; entonces $g(${a}) = b$ y $g'(${a}) = \frac{1}{f'(b)}$.`,
          r`$h = g^{2}$, así que $h' = 2\,g\,g'$ (regla de la cadena). Evalúa en $x = ${a}$.`,
        ]
      : [
          r`No necesitas la inversa: busca en la tabla en qué $x$ la función vale $${a}$. Ese $x$ es $b = f^{-1}(${a})$.`,
          r`Usa $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$ con el $f'(b)$ de esa misma fila.`,
        ],
    solution: [
      step(
        r`Recuerda la fórmula: si $f(b) = a$, entonces $\left(f^{-1}\right)'(a) = \dfrac{1}{f'(b)}$. Hay que encontrar $b$, el valor de $x$ para el que $f(x) = ${a}$.`,
        r`\left(f^{-1}\right)'(a) = \frac{1}{f'\left(f^{-1}(a)\right)}`,
      ),
      step(
        r`Busca en la columna de $f(x)$ el valor $${a}$ y lee el $x$ de esa fila${aInX ? r` (ojo: $${a}$ también aparece en la columna de $x$, pero esa no es la que importa)` : ''}.`,
        r`f(${b}) = ${a} \;\Rightarrow\; f^{-1}(${a}) = ${b}`,
        { prompt: r`¿Cuánto vale $f^{-1}(${a})$?`, answer: ans.num(b) },
      ),
      step(r`En esa fila lee la derivada: $f'(${b}) = ${fmt.num(fpb)}$.`, r`f'(${b}) = ${fmt.num(fpb)}`),
      twist
        ? step(
            r`Con $g = f^{-1}$, $g'(${a}) = \frac{1}{f'(${b})} = ${fmt.num(recip)}$. Como $h = g^{2}$, la regla de la cadena da $h' = 2\,g\,g'$.`,
            r`h'(${a}) = 2\cdot ${fmt.paren(b)}\cdot ${fmt.paren(recip)} = ${fmt.num(value)}`,
          )
        : step(r`Toma el recíproco.`, r`\left(f^{-1}\right)'(${a}) = \frac{1}{${fmt.num(fpb)}} = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: función polinomial definida por fórmula                        */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  // Nivel 3 a veces usa una parábola con dominio restringido.
  if (level === 3 && rng.bool(0.4)) {
    const p = rng.pick([2, 4, 6]);
    const v = -p / 2;
    const b = rng.int(1, 3);
    const a = b * b + p * b;
    const fpb = 2 * b + p;
    const other = -p - b;
    return {
      variant: 'polinomio',
      statement: r`Sea $f(x) = x^{2} + ${p}x$ con $x \ge ${v}$ (en ese dominio $f$ es invertible). Calcula $${INV_AT(`${a}`)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(1, fpb),
      oracle: { kind: 'value', expr: `1/(2*(${b}) + ${p})` },
      traps: [
        { answer: `1/(2*(${other}) + ${p})`, message: r`Tomaste la solución que está fuera del dominio $x \ge ${v}$: allí $f$ no es la misma rama. Elige el $b$ que cumple $b \ge ${v}$.` },
        { answer: `1/(2*(${a}) + ${p})`, message: r`Evaluaste $f'$ en $a$; hay que evaluarla en $b = f^{-1}(a)$.` },
      ],
      seconds: 110,
      hints: [
        r`Resuelve $f(b) = ${a}$: es una ecuación cuadrática con dos soluciones; solo una cumple $b \ge ${v}$.`,
        r`Con $b$ en mano usa $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$ y $f'(x) = 2x + ${p}$.`,
      ],
      solution: [
        step(r`Para usar $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$ necesitas $b = f^{-1}(${a})$, es decir, resolver $f(b) = ${a}$ con $b \ge ${v}$.`, r`b^{2} + ${p}b = ${a} \;\Rightarrow\; b^{2} + ${p}b - ${a} = 0`),
        step(
          r`Factoriza: las soluciones son $b = ${b}$ y $b = ${other}$. Solo $b = ${b}$ cumple $b \ge ${v}$, así que $f^{-1}(${a}) = ${b}$.`,
          r`\left(b - ${b}\right)\left(b ${fmt.signed(-other)}\right) = 0 \;\Rightarrow\; b = ${b}`,
          { prompt: r`¿Cuánto vale $f^{-1}(${a})$?`, answer: ans.num(b) },
        ),
        step(r`Deriva $f$ y evalúa en $b$.`, r`f'(x) = 2x + ${p}, \qquad f'(${b}) = ${fpb}`, { prompt: r`¿Cuánto vale $f'(${b})$?`, answer: ans.num(fpb) }),
        step(r`Toma el recíproco.`, r`\left(f^{-1}\right)'(${a}) = \frac{1}{${fpb}}`),
      ],
    };
  }
  let poly: Poly;
  let b: number;
  if (level === 1) {
    poly = Poly.of(1, 0, rng.int(1, 3), 0);
    b = rng.pick([1, 2]);
  } else if (level === 2) {
    poly = Poly.of(1, 0, rng.int(1, 4), rng.intNZ(-5, 5));
    b = rng.pick([1, -1, 2, -2]);
  } else {
    const n5 = rng.bool();
    poly = n5 ? Poly.of(1, 0, rng.int(0, 2), 0, rng.int(1, 3), rng.int(-4, 4)) : Poly.of(rng.int(2, 3), 0, rng.int(1, 3), rng.int(-5, 5));
    b = rng.pick([1, -1, 1, -1, 2]);
  }
  const a = poly.eval(b).toNumber();
  const dp = poly.deriv();
  const fpb = dp.eval(b).toNumber();
  const fpa = dp.eval(a).toNumber();
  const tex = poly.toLatex('x');
  const dtex = dp.toLatex('x');
  const traps: Problem['traps'] = [{ answer: `${fpb}`, message: r`Falta el recíproco: $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$, no $f'(b)$.` }];
  if (fpa !== fpb && fpa !== 0) traps.push({ answer: `1/${fpa}`, message: r`Evaluaste $f'$ en $a$; hay que evaluarla en $b = f^{-1}(a)$, el $x$ para el que $f(x) = a$.` });
  return {
    variant: 'polinomio',
    statement: r`Sea $f(x) = ${tex}$, que es invertible (es creciente en todo $\R$). Sin hallar $f^{-1}$, calcula $${INV_AT(`${a}`)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(1, fpb),
    oracle: { kind: 'value', expr: `1/(${dp.toExpr('x')})`, at: { x: b } },
    traps,
    seconds: level === 1 ? 70 : level === 2 ? 90 : 110,
    hints: [
      r`Necesitas $b$ tal que $f(b) = ${a}$. No lo despejes: prueba con enteros pequeños (por ejemplo $0, \pm 1, \pm 2$) hasta que $f(b) = ${a}$.`,
      r`Después calcula $f'(x)$, evalúa en $b$ y toma el recíproco: $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$.`,
    ],
    solution: [
      step(
        r`Buscas $b$ con $f(b) = ${a}$ (no se puede despejar $x$ con facilidad, y no hace falta). Prueba con enteros pequeños.`,
        r`f(${b}) = ${poly.toLatex('x').split('x').join(`\\left(${b}\\right)`)} = ${a}`,
        { prompt: r`¿Cuánto vale $f^{-1}(${a})$?`, answer: ans.num(b) },
      ),
      step(r`Como $f$ es creciente, solo hay un $x$ con $f(x) = ${a}$: es $b = ${b}$.`),
      step(r`Deriva $f$ y evalúa en $b$.`, r`f'(x) = ${dtex}, \qquad f'(${b}) = ${fpb}`, { prompt: r`¿Cuánto vale $f'(${b})$?`, answer: ans.num(fpb) }),
      step(r`Toma el recíproco.`, r`\left(f^{-1}\right)'(${a}) = \frac{1}{f'(${b})} = \frac{1}{${fpb}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: funciones con exponencial, logaritmo o seno                    */
/* -------------------------------------------------------------------------- */

function trascendente(rng: Rng): Problem {
  const kind = rng.pick(['exp', 'ln', 'sin0', 'sinpi']);
  let fTex: string, dEx: string, dTex: string, bTex: string, aTex: string, check: string, fpb: number, dom = '';
  if (kind === 'exp') {
    const c = rng.int(1, 3);
    const d = rng.int(1, 3);
    fTex = `${fmt.coef(c, 'e^{x}')} + ${fmt.coef(d, 'x')}`;
    dEx = `${ex.coef(c, 'e^x')} + ${d}`;
    dTex = `${fmt.coef(c, 'e^{x}')} + ${d}`;
    bTex = '0'; aTex = `${c}`;
    check = r`f(0) = ${c === 1 ? '' : c}e^{0} + ${d}\cdot 0 = ${c}`;
    fpb = c + d;
  } else if (kind === 'ln') {
    const c = rng.int(1, 4);
    fTex = `x + ${fmt.coef(c, r`\ln x`)}`;
    dEx = `1 + ${c}/x`;
    dTex = `1 + \\frac{${c}}{x}`;
    bTex = '1'; aTex = '1';
    check = r`f(1) = 1 + ${c}\ln 1 = 1`;
    fpb = 1 + c;
    dom = r` con $x > 0$`;
  } else if (kind === 'sin0') {
    const c = rng.int(2, 4);
    fTex = `${c}x + \\sen x`;
    dEx = `${c} + cos(x)`;
    dTex = `${c} + \\cos x`;
    bTex = '0'; aTex = '0';
    check = r`f(0) = ${c}\cdot 0 + \sen 0 = 0`;
    fpb = c + 1;
  } else {
    const c = rng.int(3, 4);
    fTex = `${c}x + \\sen x`;
    dEx = `${c} + cos(x)`;
    dTex = `${c} + \\cos x`;
    bTex = r`\pi`; aTex = `${c}\\pi`;
    check = r`f(\pi) = ${c}\pi + \sen\pi = ${c}\pi`;
    fpb = c - 1;
  }
  const bEx = bTex === '0' ? '0' : bTex === '1' ? '1' : 'pi';
  const bAns = bTex === r`\pi` ? ans.exact('pi') : ans.num(bTex === '1' ? 1 : 0);
  return {
    variant: 'trascendente',
    statement: r`Sea $f(x) = ${fTex}$${dom}, función invertible porque $f'(x) > 0$. Calcula $${INV_AT(aTex)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(1, fpb),
    oracle: { kind: 'value', expr: `1/(${dEx})`, at: { x: bEx === 'pi' ? Math.PI : Number(bEx) } },
    traps: [{ answer: `${fpb}`, message: r`Falta el recíproco: $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$, no $f'(b)$.` }],
    seconds: 100,
    hints: [
      r`Busca $b$ con $f(b) = ${aTex}$ probando valores sencillos (${kind === 'sinpi' ? r`piensa en múltiplos de $\pi$, donde $\sen$ vale $0$` : r`$0$ y $1$ suelen funcionar`}).`,
      r`Después calcula $f'(x)$ y evalúa en $b$; el resultado pedido es el recíproco de $f'(b)$.`,
    ],
    solution: [
      step(
        r`Busca $b = f^{-1}(${aTex})$ probando valores sencillos: se cumple $f(${bTex}) = ${aTex}$.`,
        check,
        { prompt: r`¿Cuánto vale $f^{-1}(${aTex})$?`, answer: bAns },
      ),
      step(r`Como $f' > 0$, $f$ es creciente y ese es el único $b$ posible.`),
      step(r`Deriva $f$ y evalúa en $b = ${bTex}$.`, r`f'(x) = ${dTex}, \qquad f'(${bTex}) = ${fpb}`, { prompt: r`¿Cuánto vale $f'(${bTex})$?`, answer: ans.num(fpb) }),
      step(r`Toma el recíproco.`, r`\left(f^{-1}\right)'(${aTex}) = \frac{1}{f'(${bTex})} = \frac{1}{${fpb}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: desde la gráfica                                               */
/* -------------------------------------------------------------------------- */

interface GFun {
  tex: string;
  ex: string;
  d: (x: number) => Frac;
  v: (x: number) => Frac;
  points: number[];
}

const GFUNS: GFun[] = [
  { tex: r`\frac{x^{3} + 3x}{2}`, ex: '(x^3 + 3x)/2', v: (x) => Frac.of(x ** 3 + 3 * x, 2), d: (x) => Frac.of(3 * x * x + 3, 2), points: [1, -1] },
  { tex: r`\frac{x^{3} + x}{2}`, ex: '(x^3 + x)/2', v: (x) => Frac.of(x ** 3 + x, 2), d: (x) => Frac.of(3 * x * x + 1, 2), points: [1, -1] },
  { tex: r`\frac{x^{3}}{4} + x`, ex: 'x^3/4 + x', v: (x) => Frac.of(x ** 3, 4).add(x), d: (x) => Frac.of(3 * x * x, 4).add(1), points: [2, -2] },
  { tex: r`\frac{x^{3} + 2x}{3}`, ex: '(x^3 + 2x)/3', v: (x) => Frac.of(x ** 3 + 2 * x, 3), d: (x) => Frac.of(3 * x * x + 2, 3), points: [1, -1] },
];

function desdeGrafica(rng: Rng, level: Level): Problem {
  const f = rng.pick(level === 1 ? GFUNS.slice(0, 3) : GFUNS);
  const b = rng.pick(f.points);
  const aF = f.v(b);
  const m = f.d(b);
  const a = aF.toNumber();
  const dirx = b > 0 ? -1 : 1;
  const x2 = b + dirx * m.d;
  const y2 = a + dirx * m.n;
  const slopeTex = fmt.num(m);
  const tangent = `${a} + (${m.toExpr()})*(x - (${b}))`;
  const g = graph({
    x: [-5, 5],
    y: [-8, 8],
    equalAspect: true,
    fns: [
      { expr: f.ex, color: 'azul', domain: [-3.2, 3.2], label: r`f` },
      { expr: tangent, color: 'naranja', domain: [-5, 5] },
    ],
    points: [
      { x: b, y: a, color: 'rojo', label: fmt.point(b, a) },
      { x: x2, y: y2, color: 'rojo', label: fmt.point(x2, y2) },
    ],
    alt: `Curva azul de una función creciente y una recta naranja tangente a ella. Dos puntos rojos sobre la recta están marcados con sus coordenadas, ${fmt.point(b, a)} y ${fmt.point(x2, y2)}.`,
  });
  return {
    variant: 'desde-grafica',
    statement: r`La curva azul es la gráfica de una función invertible $f$. La recta naranja es la **tangente** a la curva en el punto donde $f(x) = ${a}$; los dos puntos rojos están sobre esa recta. Calcula $${INV_AT(`${a}`)}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: g,
    answer: ans.frac(Frac.ONE.div(m)),
    oracle: { kind: 'value', expr: `1/(${f.d(b).toExpr()})` },
    traps: [{ answer: m.toExpr(), message: r`Esa es la pendiente de $f$ en $b$, es decir $f'(b)$. Para la inversa hay que tomar su recíproco.` }],
    seconds: 80,
    hints: [
      r`La pendiente de la recta tangente en $x = b$ es $f'(b)$: se lee con los dos puntos rojos (cuánto sube entre cuánto avanza).`,
      r`$b$ es la coordenada $x$ del punto donde la tangente toca la curva a la altura $y = ${a}$. Luego $\left(f^{-1}\right)'(${a}) = \frac{1}{f'(b)}$.`,
    ],
    solution: [
      step(
        r`El punto de tangencia está a la altura $y = ${a}$: es $${fmt.point(b, a)}$. Por tanto $f(${b}) = ${a}$ y $f^{-1}(${a}) = ${b}$.`,
        r`b = f^{-1}(${a}) = ${b}`,
        { prompt: r`¿Cuánto vale $f^{-1}(${a})$?`, answer: ans.num(b) },
      ),
      step(
        r`La pendiente de la tangente es $f'(${b})$: con los dos puntos rojos, es el cambio vertical entre el cambio horizontal.`,
        r`f'(${b}) = \frac{${y2} - ${fmt.paren(a)}}{${x2} - ${fmt.paren(b)}} = ${slopeTex}`,
        { prompt: r`¿Cuánto vale la pendiente $f'(${b})$?`, answer: ans.frac(m) },
      ),
      step(r`Toma el recíproco: la pendiente de la inversa en $a$ es la inversa de la pendiente de $f$ en $b$.`, m.d === 1 ? r`\left(f^{-1}\right)'(${a}) = \frac{1}{${m.n}}` : r`\left(f^{-1}\right)'(${a}) = \frac{1}{${slopeTex}} = ${fmt.num(Frac.ONE.div(m))}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/funcion-inversa',

  lesson: {
    intro: r`Muchas funciones invertibles no se pueden despejar, como $f(x) = x^{3} + x$, y aun así puedes saber qué tan rápido cambia su inversa. La fórmula es $\left(f^{-1}\right)'(a) = \dfrac{1}{f'\left(f^{-1}(a)\right)}$: la pendiente de la inversa es el **recíproco** de la pendiente de $f$, pero medida en el punto correcto, $b = f^{-1}(a)$. Basta con saber qué $b$ cumple $f(b) = a$.`,

    visual: {
      text: r`La gráfica de $f^{-1}$ es el reflejo de la de $f$ sobre la recta $y = x$. En el reflejo, lo que \verde{subía} se vuelve lo que \naranja{avanzaba}, y viceversa. Aquí $f(x) = x^{2}$ (para $x \ge 0$, en \azul{azul}) y su inversa $\sqrt{x}$ (en \rojo{rojo}). En el punto \azul{$(2, 4)$} la tangente tiene pendiente \azul{$4$}; en el punto reflejado \rojo{$(4, 2)$} la tangente tiene pendiente \rojo{$\frac{1}{4}$}.

$$\left(f^{-1}\right)'(\verde{4}) = \frac{1}{f'(\naranja{2})} = \frac{1}{4}$$

Fíjate en el cambio de papel: el \verde{valor $a = 4$} es la entrada de la inversa, pero la derivada de $f$ se evalúa en \naranja{$b = 2$}.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 5.5],
            y: [-0.5, 5.5],
            equalAspect: true,
            fns: [
              { expr: 'x^2', color: 'azul', domain: [0, 2.3], label: r`f(x) = x^{2}` },
              { expr: 'sqrt(x)', color: 'rojo', domain: [0, 5.3], label: r`f^{-1}(x) = \sqrt{x}` },
              { expr: 'x', color: 'gris', dashed: true },
              { expr: '4 + 4*(x - 2)', color: 'azul', dashed: true, domain: [1.2, 2.8] },
              { expr: '2 + (1/4)*(x - 4)', color: 'rojo', dashed: true, domain: [1, 7] },
            ],
            points: [
              { x: 2, y: 4, color: 'azul', label: r`(2,\,4)` },
              { x: 4, y: 2, color: 'rojo', label: r`(4,\,2)` },
            ],
            alt: 'Gráfica de la parábola equis al cuadrado en azul y de su inversa, la raíz cuadrada, en rojo, reflejadas sobre la diagonal punteada. En el punto dos coma cuatro la tangente azul es muy empinada; en el punto reflejado cuatro coma dos la tangente roja es casi plana.',
          }),
          caption: r`Reflejar intercambia $x$ y $y$: pendiente \azul{$4$} en $(2, 4)$ y pendiente \rojo{$\frac{1}{4}$} en el punto reflejado $(4, 2)$.`,
        },
        {
          figure: table({
            headers: [r``, r`Función $f$`, r`Inversa $f^{-1}$`],
            rows: [
              [r`Punto`, r`$(b,\ a)$`, r`$(a,\ b)$`],
              [r`Ejemplo`, r`$(2,\ 4)$`, r`$(4,\ 2)$`],
              [r`Pendiente de la tangente`, r`$f'(b) = 4$`, r`$\left(f^{-1}\right)'(a) = \frac{1}{4}$`],
              [r`Lectura`, r`sube $4$ por cada $1$ que avanza`, r`sube $1$ por cada $4$ que avanza`],
            ],
            alt: 'Tabla que compara la función y su inversa: el punto dos coma cuatro pasa a cuatro coma dos, y la pendiente cuatro pasa a un cuarto.',
          }),
          caption: r`El reflejo intercambia las coordenadas y, por eso, convierte la pendiente en su recíproco.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una rampa que sube cuatro metros por cada metro que avanzas. Ahora date la vuelta y mira la rampa desde el otro lado, como si cambiaras lo vertical por lo horizontal. Ya no preguntas cuánto subes por cada paso, sino cuánto avanzas por cada metro que subes: un cuarto. ' +
        'Eso es exactamente la derivada de una función inversa: la pendiente de la inversa es uno entre la pendiente de la función original. ' +
        'Pero hay una trampa importante. Si quieres la derivada de la inversa en el valor a, no usas la pendiente de efe en a. Primero preguntas: ¿para qué valor be la función efe vale a? Y la pendiente que necesitas es la de efe en be. ' +
        'Así que el procedimiento tiene tres pasos: encuentra be, calcula la derivada de efe en be, y dale la vuelta, como una fracción. No necesitas despejar la inversa.',
      mnemonic: 'Busca la be, calcula efe prima de be, y dale la vuelta.',
      selfTalk: '¿Por qué la pendiente de la inversa es el recíproco de la pendiente de la función, y en qué punto hay que calcular esa pendiente?',
    },

    reading: {
      text: r`**Teorema.** Sea $f$ una función derivable e invertible en un intervalo, y sea $f(b) = a$ con $f'(b) \neq 0$. Entonces $f^{-1}$ es derivable en $a$ y
$$\left(f^{-1}\right)'(a) = \frac{1}{f'(b)} = \frac{1}{f'\left(f^{-1}(a)\right)}.$$

**Deducción.** De $f\left(f^{-1}(x)\right) = x$, al derivar ambos lados con la regla de la cadena se obtiene $f'\left(f^{-1}(x)\right)\cdot\left(f^{-1}\right)'(x) = 1$. Al despejar y evaluar en $x = a$ queda la fórmula.

**Procedimiento.**

1. Encuentra $b$ tal que $f(b) = a$ (con una tabla, la gráfica o probando valores sencillos; si $f$ es creciente o decreciente, hay uno solo).
2. Calcula $f'(x)$ y evalúala en $b$.
3. Toma el recíproco: $\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$.

**Notas.**

- La derivada de $f$ se evalúa en $b$, **no** en $a$.
- Si $f'(b) = 0$, la tangente a la gráfica de $f^{-1}$ en $(a, b)$ es vertical y $\left(f^{-1}\right)'(a)$ no existe: por ejemplo, $f(x) = x^{3}$ en $a = 0$.
- Si $f$ no es inyectiva, se restringe su dominio a una rama donde lo sea, y $b$ debe pertenecer a esa rama.
- $f^{-1}$ denota la función inversa; no es $\frac{1}{f}$, y $\left(f^{-1}\right)'$ no es $\frac{1}{f'(x)}$ evaluada en el mismo punto.`,
      terms: [
        { term: 'Función inversa', def: r`La función $f^{-1}$ que cumple $f^{-1}(f(x)) = x$ y $f\left(f^{-1}(y)\right) = y$.` },
        { term: 'Recíproco', def: r`El inverso multiplicativo de un número $m \neq 0$: $\frac{1}{m}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$: el punto \azul{azul} está en la curva $y = x^{2}$ y su reflejo \rojo{rojo} en la inversa $y = \sqrt{x}$. Mira las dos lecturas. **Predice** antes de mover: si $f'(b)$ se duplica, ¿qué le pasa a la pendiente de la inversa? Luego haz esto: (1) pon $b = 2$ y anota ambas pendientes; (2) busca un valor de $b$ donde la pendiente de $f$ sea $1$ (es decir, donde la tangente de la parábola es paralela a la diagonal $y = x$); (3) calcula el producto de las dos lecturas para tres valores de $b$. ¿Qué descubres?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 2.2, step: 0.1, value: 1 }],
        graph: graph({
          x: [0, 5],
          y: [0, 5],
          equalAspect: true,
          fns: [
            { expr: 'x^2', color: 'azul', domain: [0, 2.3] },
            { expr: 'sqrt(x)', color: 'rojo', domain: [0, 5] },
            { expr: 'x', color: 'gris', dashed: true },
            { expr: 'b^2 + 2*b*(x - b)', color: 'azul', dashed: true },
            { expr: 'b + (x - b^2)/(2*b)', color: 'rojo', dashed: true },
          ],
          points: [
            { x: 'b', y: 'b^2', color: 'azul' },
            { x: 'b^2', y: 'b', color: 'rojo' },
          ],
          alt: 'Parábola azul y su inversa, la raíz cuadrada, en rojo, reflejadas sobre una diagonal punteada. Un punto azul sobre la parábola y su reflejo rojo sobre la raíz muestran sus rectas tangentes, cuyas pendientes son recíprocas.',
        }),
        readouts: [
          { label: r`Pendiente de $f$ en $b$: $f'(b) = 2b$`, expr: '2*b', decimals: 2 },
          { label: r`Pendiente de $f^{-1}$ en $b^{2}$: $\frac{1}{2b}$`, expr: '1/(2*b)', decimals: 3 },
          { label: r`Producto de las dos pendientes`, expr: '(2*b)*(1/(2*b))', decimals: 2 },
        ],
        prompt: r`La tangente \azul{azul} toca a $f$ en $(b, b^{2})$ y la \rojo{roja} toca a $f^{-1}$ en el punto reflejado $(b^{2}, b)$. Mueve $b$ y compara sus pendientes.`,
      },
    },

    formulas: [
      r`\left(f^{-1}\right)'(a) = \frac{1}{f'\left(f^{-1}(a)\right)}`,
      r`f(b) = a \;\Longrightarrow\; \left(f^{-1}\right)'(a) = \frac{1}{f'(b)}`,
      r`f'\left(f^{-1}(x)\right)\cdot\left(f^{-1}\right)'(x) = 1`,
    ],

    mistakes: [
      {
        wrong: r`Si $f(x) = x^{3} + x$: $\left(f^{-1}\right)'(2) = \frac{1}{f'(2)} = \frac{1}{13}$`,
        right: r`$f(1) = 2$, así que $b = 1$ y $\left(f^{-1}\right)'(2) = \frac{1}{f'(1)} = \frac{1}{4}$`,
        why: r`Se evaluó $f'$ en $a = 2$. Hay que evaluarla en $b = f^{-1}(a)$, el $x$ que produce $f(x) = a$.`,
      },
      {
        wrong: r`$\left(f^{-1}\right)'(a) = f'(b)$`,
        right: r`$\left(f^{-1}\right)'(a) = \frac{1}{f'(b)}$`,
        why: r`Se olvidó el recíproco. Al reflejar la gráfica sobre $y = x$ se intercambian lo que sube y lo que avanza: la pendiente es $\frac{1}{m}$.`,
      },
      {
        wrong: r`Con $f(x) = x^{3}$: $\left(f^{-1}\right)'(0) = \frac{1}{f'(0)} = \frac{1}{0}$ es «infinito» y se da como respuesta numérica.`,
        right: r`$f'(0) = 0$, así que $\left(f^{-1}\right)'(0)$ **no existe** (la tangente a $\sqrt[3]{x}$ en el origen es vertical)`,
        why: r`La fórmula exige $f'(b) \neq 0$. Cuando se anula, la inversa tiene una tangente vertical y no es derivable en ese punto.`,
      },
    ],

    realWorld: r`Si la temperatura de un horno sube $4$ grados por minuto en cierto momento, entonces cada grado tarda $\frac{1}{4}$ de minuto: la razón de cambio del tiempo respecto a la temperatura es la derivada de la inversa.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['tabla', 'polinomio', 'desde-grafica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'polinomio':
        return polinomio(rng, level);
      case 'trascendente':
        return trascendente(rng);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return tabla(rng, level);
    }
  },
});
