/**
 * Cociente de diferencias (f(x + h) − f(x)) / h: calcularlo y simplificarlo para funciones
 * polinomiales, racionales y con raíz.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, comb } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['polinomial', 'sustituir', 'racional', 'raiz'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Álgebra de polinomios en x y h                                             */
/* -------------------------------------------------------------------------- */

/** Término c·xⁱ·hʲ. */
interface Term {
  c: number;
  i: number;
  j: number;
}

/**
 * Términos de Σ cₙ·[(x + h)ⁿ] desarrollados, conservando solo los k ≥ kmin (k = potencia de h en el binomio)
 * y dividiendo entre hˢʰⁱᶠᵗ. `cs` va en orden descendente (cs[0] es el coeficiente de x^grado).
 */
function expandTerms(cs: number[], kmin: number, shift: number): Term[] {
  const deg = cs.length - 1;
  const out: Term[] = [];
  cs.forEach((c, idx) => {
    if (c === 0) return;
    const n = deg - idx;
    for (let k = kmin; k <= n; k++) out.push({ c: c * comb(n, k), i: n - k, j: k - shift });
  });
  return out;
}

const monoTex = (i: number, j: number): string => {
  const xs = i === 0 ? '' : i === 1 ? 'x' : `x^{${i}}`;
  const hs = j === 0 ? '' : j === 1 ? 'h' : `h^{${j}}`;
  return `${xs}${hs}`;
};
const monoEx = (i: number, j: number): string => {
  const xs = i === 0 ? '' : i === 1 ? 'x' : `x^${i}`;
  const hs = j === 0 ? '' : j === 1 ? 'h' : `h^${j}`;
  return xs && hs ? `${xs}*${hs}` : `${xs}${hs}`;
};
const termsTex = (ts: Term[]): string => fmt.terms(ts.map((t) => [t.c, monoTex(t.i, t.j)] as [number, string]));
const termsEx = (ts: Term[]): string => ex.terms(ts.map((t) => [t.c, monoEx(t.i, t.j)] as [number, string]));

/** Polinomio en la variable `v` (texto LaTeX o del motor). */
const polyTex = (cs: number[], v: string): string => {
  const deg = cs.length - 1;
  return fmt.terms(cs.map((c, idx) => [c, deg - idx === 0 ? '' : deg - idx === 1 ? v : `${v}^{${deg - idx}}`] as [number, string]));
};
const polyEx = (cs: number[], v: string): string => {
  const deg = cs.length - 1;
  return ex.terms(cs.map((c, idx) => [c, deg - idx === 0 ? '' : deg - idx === 1 ? v : `${v}^${deg - idx}`] as [number, string]));
};

/** Desarrollo de (x + h)ⁿ. */
function binomial(n: number): { tex: string; ex: string } {
  const cs = [1, ...Array<number>(n).fill(0)];
  const ts = expandTerms(cs, 0, 0);
  return { tex: termsTex(ts), ex: termsEx(ts) };
}

/* -------------------------------------------------------------------------- */
/*  Variantes polinomiales                                                     */
/* -------------------------------------------------------------------------- */

/** Coeficientes (descendentes) según el nivel. */
function pickPoly(rng: Rng, level: Level): number[] {
  if (level === 1) return [rng.pick([1, 2, 3, -1, -2]), rng.intNZ(-4, 4), rng.bool(0.4) ? rng.intNZ(-5, 5) : 0];
  if (level === 2) {
    if (rng.bool(0.7)) return [rng.pick([1, 2, 3, -1, -2, -3]), rng.intNZ(-5, 5), rng.intNZ(-6, 6)];
    return [rng.pick([1, 2, -1]), 0, rng.intNZ(-4, 4), rng.bool() ? rng.intNZ(-5, 5) : 0];
  }
  return [rng.pick([1, 2, -1, -2]), rng.intNZ(-4, 4), rng.intNZ(-5, 5), rng.bool(0.6) ? rng.intNZ(-5, 5) : 0];
}

/** Descripción accesible de un cociente de diferencias en pasos de solución. */
function polinomial(rng: Rng, level: Level): Problem {
  const cs = pickPoly(rng, level);
  const deg = cs.length - 1;
  const f = polyTex(cs, 'x');
  const quot = expandTerms(cs, 1, 1);
  const diff = expandTerms(cs, 1, 0);
  const fxh = expandTerms(cs, 0, 0);
  const F = (v: string): string => polyEx(cs, v);
  const sub = fmt.terms(cs.map((c, idx) => [c, deg - idx === 0 ? '' : deg - idx === 1 ? '(x + h)' : `(x + h)^{${deg - idx}}`] as [number, string]));
  const bin = binomial(deg);
  return {
    variant: 'polinomial',
    statement: r`Para $f(x) = ${f}$, simplifica el cociente de diferencias $\frac{f(x + h) - f(x)}{h}$ (con $h \neq 0$). Escribe el resultado desarrollado y sin ninguna división: la $h$ del denominador debe haberse cancelado.`,
    answer: ans.expr(termsEx(quot), { form: 'expanded' }),
    oracle: { kind: 'equiv', expr: `((${F('(x + h)')}) - (${F('x')}))/h`, vars: ['x', 'h'] },
    seconds: level === 3 ? 240 : level === 2 ? 150 : 100,
    hints: [
      r`Primero escribe $f(x + h)$ sustituyendo cada $x$ por $(x + h)$ y desarrolla con ${deg === 2 ? r`$(x + h)^2 = x^2 + 2xh + h^2$` : r`$(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3$`}.`,
      r`Al restar $f(x)$, todos los términos sin $h$ se cancelan. Después saca $h$ como factor común del numerador y cancélala con el denominador.`,
    ],
    solution: [
      step(
        r`Calcula $f(x + h)$: sustituye cada $x$ de la fórmula por $(x + h)$.`,
        r`f(x + h) = ${sub}`,
      ),
      step(
        r`Desarrolla la potencia del binomio${deg === 2 ? '' : ' (es el producto notable del cubo de un binomio)'}.`,
        r`(x + h)^{${deg}} = ${bin.tex}`,
        { prompt: r`¿Cuál es el desarrollo de $(x + h)^{${deg}}$?`, answer: ans.expr(bin.ex, { form: 'expanded' }) },
      ),
      step(
        r`Sustituye, reparte los coeficientes y resta $f(x) = ${f}$. Los términos que no llevan $h$ se cancelan, y todos los que quedan tienen a $h$ como factor.`,
        r`f(x + h) - f(x) = ${termsTex(diff)}`,
        { prompt: r`¿Cuánto vale $f(x + h) - f(x)$ ya simplificado?`, answer: ans.expr(termsEx(diff), { form: 'expanded' }) },
      ),
      step(
        r`Saca $h$ como factor común en el numerador y cancélala con el denominador (esto es válido porque $h \neq 0$).`,
        r`\frac{f(x + h) - f(x)}{h} = \frac{h\left(${termsTex(quot)}\right)}{h} = ${termsTex(quot)}`,
      ),
    ],
  };
}

function sustituir(rng: Rng, level: Level): Problem {
  const cs = pickPoly(rng, level === 1 ? 1 : level);
  const deg = cs.length - 1;
  const f = polyTex(cs, 'x');
  const F = (v: string): string => polyEx(cs, v);
  const onlyFxh = level === 1;
  const target = onlyFxh ? expandTerms(cs, 0, 0) : expandTerms(cs, 1, 0);
  const bin = binomial(deg);
  const sub = fmt.terms(cs.map((c, idx) => [c, deg - idx === 0 ? '' : deg - idx === 1 ? '(x + h)' : `(x + h)^{${deg - idx}}`] as [number, string]));
  const what = onlyFxh ? r`$f(x + h)$` : r`$f(x + h) - f(x)$`;
  const oracleExpr = onlyFxh ? `(${F('(x + h)')})` : `(${F('(x + h)')}) - (${F('x')})`;
  const steps = [
    step(r`Sustituye cada $x$ de la fórmula por $(x + h)$.`, r`f(x + h) = ${sub}`),
    step(
      r`Desarrolla la potencia del binomio.`,
      r`(x + h)^{${deg}} = ${bin.tex}`,
      { prompt: r`¿Cuál es el desarrollo de $(x + h)^{${deg}}$?`, answer: ans.expr(bin.ex, { form: 'expanded' }) },
    ),
  ];
  if (onlyFxh) {
    steps.push(step(r`Reparte cada coeficiente y escribe el resultado sin paréntesis.`, r`f(x + h) = ${termsTex(target)}`));
  } else {
    steps.push(
      step(
        r`Resta $f(x) = ${f}$ término a término. Los términos que no llevan $h$ se cancelan.`,
        r`f(x + h) - f(x) = ${termsTex(target)}`,
        { prompt: r`¿Cuántos términos tiene $f(x + h) - f(x)$ ya simplificado?`, answer: ans.num(target.length) },
      ),
    );
  }
  return {
    variant: 'sustituir',
    statement: r`Para $f(x) = ${f}$, calcula ${what} y escribe el resultado desarrollado y simplificado.`,
    answer: ans.expr(termsEx(target), { form: 'expanded' }),
    oracle: { kind: 'equiv', expr: oracleExpr, vars: ['x', 'h'] },
    seconds: onlyFxh ? 80 : 120,
    hints: [
      onlyFxh
        ? r`Sustituye $x$ por $(x + h)$ en toda la fórmula y desarrolla $(x + h)^2 = x^2 + 2xh + h^2$.`
        : r`Calcula primero $f(x + h)$ desarrollando la potencia del binomio, y después réstale $f(x)$.`,
      onlyFxh
        ? r`Al repartir un coeficiente negativo, cambia el signo de **todos** los términos del paréntesis.`
        : r`Después de desarrollar, junta los términos semejantes: los que tienen las mismas potencias de $x$ y de $h$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante racional                                                          */
/* -------------------------------------------------------------------------- */

/** (x + k) como factor: sin paréntesis si k = 0. */
const facTex = (k: number): string => (k === 0 ? 'x' : `(${fmt.terms([[1, 'x'], [k, '']])})`);
const facEx = (k: number): string => (k === 0 ? 'x' : `(${ex.terms([[1, 'x'], [k, '']])})`);

function racional(rng: Rng, level: Level): Problem {
  // f(x) = (p x + q) / (x + k); resultado: N / ((x + k)(x + k + h)) con N = p k − q.
  let p = 0;
  let q = 1;
  let k = 0;
  for (let t = 0; t < 200; t++) {
    if (level === 1) {
      p = 0;
      q = 1;
      k = 0;
      if (rng.bool(0.6)) {
        q = rng.pick([2, 3, -1, -2, 4, 5]);
      }
    } else if (level === 2) {
      p = 0;
      q = rng.intNZ(-5, 5);
      k = rng.intNZ(-4, 4);
    } else {
      p = rng.intNZ(-3, 3);
      q = rng.intNZ(-5, 5);
      k = rng.intNZ(-4, 4);
    }
    if (p * k - q !== 0) break;
  }
  const N = p * k - q;
  const num0 = fmt.terms([[p, 'x'], [q, '']]);
  const num1 = fmt.terms([[p, 'x'], [p, 'h'], [q, '']]);
  const den0 = fmt.terms([[1, 'x'], [k, '']]);
  const den1 = fmt.terms([[1, 'x'], [1, 'h'], [k, '']]);
  const ftex = fmt.fracRaw(num0, den0);
  const Dtex = `${facTex(k)}(${den1})`;
  const Dex = `${facEx(k)}(${ex.terms([[1, 'x'], [1, 'h'], [k, '']])})`;
  const Fex = (v: string): string => `(${ex.terms([[p, v], [q, '']])})/(${ex.terms([[1, v], [k, '']])})`;
  const Nh = ex.terms([[N, 'h']]);
  const Nhtex = fmt.terms([[N, 'h']]);
  const bracket = (s: string): string => (/[+-]/.test(s.slice(1)) ? `(${s})` : s);
  /** num · factor, sin «1x» ni signos pegados. */
  const mulTex = (n: string, fac: string): string => {
    if (n === '1') return fac;
    if (n === '-1') return `-${fac}`;
    return /^-?\d+$/.test(n) ? (n.startsWith('-') ? `(${n})${fac}` : `${n}${fac}`) : `(${n})${fac}`;
  };
  const minus = (a: string, b: string): string => (b.startsWith('-') ? `${a} - (${b})` : `${a} - ${b}`);
  return {
    variant: 'racional',
    statement: r`Para $f(x) = ${ftex}$, simplifica el cociente de diferencias $\frac{f(x + h) - f(x)}{h}$ (con $h \neq 0$) y escribe el resultado como $\frac{N}{D}$, donde $N$ es un número entero (el signo va en $N$) y $D$ es una expresión en $x$ y $h$.`,
    answer: ans.multi([
      [r`Numerador $N$`, ans.num(N)],
      [r`Denominador $D$`, ans.expr(Dex, { form: 'algebraic' })],
    ]),
    oracle: [
      { kind: 'value', expr: `${N}`, part: 0 },
      { kind: 'equiv', expr: `(${N}*h)/((${Fex('(x + h)')}) - (${Fex('x')}))`, vars: ['x', 'h'], part: 1 },
    ],
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`Escribe $f(x + h) - f(x)$ como una resta de dos fracciones y combínalas con el denominador común: el producto de los dos denominadores.`,
      r`Al combinar, los términos con $x$ del numerador se cancelan y queda un múltiplo de $h$. Cancélala con la $h$ del denominador del cociente.`,
    ],
    solution: [
      step(
        r`Escribe $f(x + h)$ sustituyendo $x$ por $(x + h)$ y arma el cociente de diferencias.`,
        r`\frac{f(x + h) - f(x)}{h} = \frac{\dfrac{${num1}}{${den1}} - \dfrac{${num0}}{${den0}}}{h}`,
      ),
      step(
        r`Combina las dos fracciones del numerador con un denominador común, que es el producto de los dos denominadores.`,
        r`\frac{${num1}}{${den1}} - \frac{${num0}}{${den0}} = \frac{${minus(mulTex(num1, bracket(den0)), mulTex(num0, `(${den1})`))}}{${Dtex}}`,
      ),
      step(
        r`Desarrolla el numerador. Los términos con $x$ y los que no llevan $h$ se cancelan, y queda un múltiplo de $h$.`,
        r`\text{numerador} = ${Nhtex}`,
        { prompt: r`Al desarrollar el numerador de la fracción ya combinada, ¿a qué se reduce? Escríbelo en términos de $h$.`, answer: ans.expr(Nh) },
      ),
      step(
        r`Ahora divide entre $h$: es lo mismo que multiplicar por $\frac{1}{h}$, y la $h$ se cancela (porque $h \neq 0$).`,
        r`\frac{f(x + h) - f(x)}{h} = \frac{${Nhtex}}{h \cdot ${Dtex}} = \frac{${N}}{${Dtex}}`,
      ),
      step(r`Resultado: $N = ${N}$ y $D = ${Dtex}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante con raíz                                                          */
/* -------------------------------------------------------------------------- */

function raiz(rng: Rng, level: Level): Problem {
  // f(x) = sqrt(a x + b); resultado: a / (sqrt(a x + a h + b) + sqrt(a x + b)).
  let a = 1;
  let b = 0;
  if (level === 2) {
    b = rng.intNZ(-5, 6);
  } else if (level === 3) {
    a = rng.pick([2, 3, -1, -2]);
    b = rng.intNZ(-4, 7);
  } else if (rng.bool(0.4)) {
    b = rng.pick([1, 2, 3, 5]);
  }
  const A0 = fmt.terms([[a, 'x'], [b, '']]);
  const A1 = fmt.terms([[a, 'x'], [a, 'h'], [b, '']]);
  const A0ex = ex.terms([[a, 'x'], [b, '']]);
  const A1ex = ex.terms([[a, 'x'], [a, 'h'], [b, '']]);
  const Dex = `sqrt(${A1ex}) + sqrt(${A0ex})`;
  const Dtex = `\\sqrt{${A1}} + \\sqrt{${A0}}`;
  const ah = ex.terms([[a, 'h']]);
  // Intervalo de x (y de h > 0) donde ambos radicandos son no negativos: sirve para comprobar equivalencias.
  const edge = -b / a;
  const domain: Record<string, [number, number]> =
    a > 0 ? { x: [edge + 0.5, edge + 6], h: [0.5, 2] } : { x: [edge - 8, edge - 2.5], h: [0.5, 2] };
  const ahTex = fmt.terms([[a, 'h']]);
  const pw = (t: string): string => (/[+-]/.test(t) ? `(${t})` : t);
  return {
    variant: 'raiz',
    statement: r`Para $f(x) = \sqrt{${A0}}$, simplifica el cociente de diferencias $\frac{f(x + h) - f(x)}{h}$ (con $h \neq 0$) racionalizando el numerador. Escribe el resultado como $\frac{N}{D}$, donde $N$ es un número entero (el signo va en $N$) y $D$ es una expresión en $x$ y $h$.`,
    answer: ans.multi([
      [r`Numerador $N$`, ans.num(a)],
      [r`Denominador $D$`, ans.expr(Dex, { form: 'rationalized', domain })],
    ]),
    oracle: [
      { kind: 'value', expr: `${a}`, part: 0 },
      { kind: 'equiv', expr: `(${a}*h)/(sqrt(${A1ex}) - sqrt(${A0ex}))`, vars: ['x', 'h'], part: 1 },
    ],
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`El numerador es una resta de raíces. Multiplica numerador y denominador por el **conjugado** (la misma suma de raíces) para obtener una diferencia de cuadrados.`,
      r`Al hacerlo, las raíces del numerador desaparecen y queda un múltiplo de $h$, que se cancela con la $h$ del denominador.`,
    ],
    solution: [
      step(
        r`Sustituye $x$ por $(x + h)$ y arma el cociente de diferencias.`,
        r`\frac{f(x + h) - f(x)}{h} = \frac{\sqrt{${A1}} - \sqrt{${A0}}}{h}`,
      ),
      step(
        r`Multiplica numerador y denominador por el conjugado del numerador. Así el numerador se vuelve una diferencia de cuadrados $(u - v)(u + v) = u^2 - v^2$.`,
        r`\frac{\sqrt{${A1}} - \sqrt{${A0}}}{h} \cdot \frac{\sqrt{${A1}} + \sqrt{${A0}}}{\sqrt{${A1}} + \sqrt{${A0}}} = \frac{(${A1}) - ${pw(A0)}}{h\left(${Dtex}\right)}`,
      ),
      step(
        r`Simplifica el numerador: los términos que no llevan $h$ se cancelan.`,
        r`(${A1}) - ${pw(A0)} = ${ahTex}`,
        { prompt: r`¿A qué se reduce $(${A1}) - ${pw(A0)}$?`, answer: ans.expr(ah) },
      ),
      step(
        r`Cancela $h$ del numerador y del denominador (porque $h \neq 0$).`,
        r`\frac{${ahTex}}{h\left(${Dtex}\right)} = \frac{${a}}{${Dtex}}`,
      ),
      step(r`Resultado: $N = ${a}$ y $D = ${Dtex}$. Ya no hay raíces en el numerador y se puede sustituir $h$ después.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones/cociente-diferencias',

  lesson: {
    intro: r`El **cociente de diferencias** $\frac{f(x + h) - f(x)}{h}$ es la tasa de cambio promedio de $f$ entre $x$ y $x + h$: la pendiente de la secante que une esos dos puntos. Lo importante es simplificarlo de modo que la $h$ del denominador se cancele; así queda una fórmula que se puede evaluar con $h$ muy pequeña. Es el primer paso para definir la derivada.`,

    visual: {
      text: r`En la primera figura, los dos puntos \rojo{rojos} son $(x, f(x))$ y $(x + h, f(x + h))$. El segmento \naranja{naranja} es el cambio horizontal $h$ y el segmento \verde{verde} es el cambio vertical $f(x + h) - f(x)$. El cociente de diferencias es el cociente de los dos, la pendiente de la secante.

$$\frac{\verde{f(x + h) - f(x)}}{\naranja{h}}$$

La tabla de la segunda figura muestra el proceso completo con $f(x) = x^2$: sustituir, restar y cancelar la $h$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 8],
            fns: [{ expr: 'x^2/4 + 1', color: 'azul', domain: [-1, 6] }],
            segments: [
              { from: [1, 1.25], to: [4, 5], color: 'rojo' },
              { from: [1, 1.25], to: [4, 1.25], color: 'naranja', label: r`h` },
              { from: [4, 1.25], to: [4, 5], color: 'verde', label: r`f(x + h) - f(x)` },
            ],
            points: [
              { x: 1, y: 1.25, color: 'rojo', label: r`(x,\ f(x))` },
              { x: 4, y: 5, color: 'rojo', label: r`(x + h,\ f(x + h))` },
            ],
            alt: 'Curva azul que sube hacia la derecha y una recta secante roja que une dos de sus puntos. Un segmento naranja horizontal, rotulado h, y un segmento verde vertical forman un triángulo rectángulo bajo la secante.',
          }),
          caption: r`La secante entre $x$ y $x + h$ tiene pendiente $\frac{\verde{f(x + h) - f(x)}}{\naranja{h}}$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Resultado con $f(x) = x^2$`],
            rows: [
              [r`Sustituir $x$ por $x + h$`, r`$f(x + h) = x^2 + 2xh + h^2$`],
              [r`Restar $f(x)$`, r`$f(x + h) - f(x) = \verde{2xh + h^2}$`],
              [r`Sacar $\naranja{h}$ factor común`, r`$\verde{h(2x + h)}$`],
              [r`Dividir entre $\naranja{h}$ y cancelar`, r`$\dfrac{h(2x + h)}{h} = 2x + h$`],
            ],
            alt: 'Tabla de cuatro pasos para el cociente de diferencias de equis al cuadrado: sustituir, restar, sacar factor común h y dividir entre h.',
          }),
          caption: r`Siempre se acaba con un factor $h$ en el numerador que se cancela con el denominador.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres saber qué tan rápido cambia una función cerca de un punto. Eliges dos posiciones: equis, y un poco más adelante, equis más hache. Calculas cuánto cambió la función entre esas posiciones y lo divides entre hache, que es lo que avanzaste. Eso es el cociente de diferencias. ' +
        'El truco de la simplificación siempre es el mismo: al restar la función en equis, desaparece todo lo que no depende de hache. Lo que queda tiene hache como factor, y entonces puedes cancelarla con el denominador. ' +
        'Si la función es un polinomio, desarrollas los paréntesis. Si es una fracción, combinas las fracciones con denominador común. Si tiene raíz cuadrada, multiplicas arriba y abajo por el conjugado. ' +
        'Y recuerda: hache no puede valer cero, por eso es válido cancelarla. ' +
        'Al terminar, ya no debe quedar ninguna división entre hache.',
      mnemonic: 'Sustituye, resta, factoriza hache y cancela: la hache del denominador debe desaparecer.',
      selfTalk: '¿Por qué, al restar f de equis a f de equis más hache, siempre queda un factor hache? Explícalo con tus palabras para una función sencilla.',
    },

    reading: {
      text: r`**Definición.** El cociente de diferencias de $f$ en $x$, con incremento $h \neq 0$, es

$$\frac{f(x + h) - f(x)}{h}.$$

Es la tasa de cambio promedio de $f$ en el intervalo de $x$ a $x + h$.

**Procedimiento.**

1. Escribe $f(x + h)$: sustituye cada $x$ de la fórmula por $(x + h)$ (entre paréntesis).
2. Calcula $f(x + h) - f(x)$.
   - *Polinomio:* desarrolla las potencias, por ejemplo $(x + h)^2 = x^2 + 2xh + h^2$, y resta; se cancelan los términos sin $h$.
   - *Fracción:* combina las fracciones con el denominador común; por ejemplo, $\frac{1}{x + h} - \frac{1}{x} = \frac{-h}{x(x + h)}$.
   - *Raíz:* multiplica por el conjugado; $\sqrt{A} - \sqrt{B} = \frac{A - B}{\sqrt{A} + \sqrt{B}}$.
3. Saca $h$ como factor común del numerador.
4. Cancela $h$ con el denominador (válido porque $h \neq 0$).

**Notas.**

- El resultado no debe tener a $h$ en un denominador solo (en el caso de la raíz, queda en una suma de raíces).
- Escribe $f(x + h)$ siempre sustituyendo con paréntesis: en general $f(x + h) \neq f(x) + f(h)$.
- Con $h$ cada vez más pequeña, el resultado se aproxima a la derivada (se estudia en cálculo).`,
      terms: [
        { term: 'Cociente de diferencias', def: r`Expresión $\frac{f(x + h) - f(x)}{h}$, tasa de cambio promedio de $f$ entre $x$ y $x + h$.` },
        { term: 'Conjugado', def: r`Para $\sqrt{A} - \sqrt{B}$, la expresión $\sqrt{A} + \sqrt{B}$; su producto es $A - B$, sin raíces.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores fijas el punto $x = c$ y el incremento $h$ en la gráfica de $f(x) = x^2$. Antes de mover, calcula a mano el cociente de diferencias para $c = 1$ y $h = 2$ y compáralo con la lectura de la app. Luego: 1) deja $c = 1$ y reduce $h$ poco a poco: ¿a qué valor se acerca el cociente?; 2) comprueba que el cociente siempre es $2c + h$ (la fórmula que obtienes al simplificar); 3) con $h$ pequeña, cambia $c$ y observa qué le pasa a la secante.`,
      explore: {
        params: [
          { name: 'c', label: 'c', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: 0.25, max: 3, step: 0.25, value: 2 },
        ],
        graph: graph({
          x: [-4, 6],
          y: [-2, 26],
          fns: [{ expr: 'x^2', color: 'azul' }],
          segments: [
            { from: ['c', 'c^2'], to: ['c + h', '(c + h)^2'], color: 'rojo' },
            { from: ['c', 'c^2'], to: ['c + h', 'c^2'], color: 'naranja' },
            { from: ['c + h', 'c^2'], to: ['c + h', '(c + h)^2'], color: 'verde' },
          ],
          points: [
            { x: 'c', y: 'c^2', color: 'rojo' },
            { x: 'c + h', y: '(c + h)^2', color: 'rojo' },
          ],
          alt: 'Parábola azul con vértice en el origen y una secante roja entre dos puntos de la curva. Un segmento naranja horizontal de longitud h y uno verde vertical forman un triángulo rectángulo.',
        }),
        readouts: [
          { label: r`Cambio de $x$: $h$`, expr: 'h', decimals: 2 },
          { label: r`Cambio de $f$: $f(c + h) - f(c)$`, expr: '(c + h)^2 - c^2', decimals: 2 },
          { label: r`Cociente de diferencias`, expr: '2*c + h', decimals: 2 },
        ],
        prompt: r`Mueve $h$ hacia valores pequeños y observa cómo se acerca el cociente a $2c$. Esa pendiente límite es la de la recta tangente en el punto rojo de la izquierda.`,
      },
    },

    formulas: [
      r`\frac{f(x + h) - f(x)}{h}, \quad h \neq 0`,
      r`(x + h)^2 = x^2 + 2xh + h^2`,
      r`(x + h)^3 = x^3 + 3x^2h + 3xh^2 + h^3`,
      r`\frac{1}{x + h} - \frac{1}{x} = \frac{-h}{x(x + h)}`,
      r`\sqrt{A} - \sqrt{B} = \frac{A - B}{\sqrt{A} + \sqrt{B}}`,
    ],

    mistakes: [
      {
        wrong: r`$(x + h)^2 = x^2 + h^2$`,
        right: r`$(x + h)^2 = x^2 + 2xh + h^2$`,
        why: r`Falta el término cruzado $2xh$. Una potencia no se distribuye sobre una suma; multiplica el binomio por sí mismo: $(x + h)(x + h)$.`,
      },
      {
        wrong: r`$\dfrac{2xh + h^2}{h} = 2x + h^2$`,
        right: r`$\dfrac{2xh + h^2}{h} = 2x + h$`,
        why: r`La $h$ del denominador divide a **todos** los términos del numerador, no solo al primero. Saca $h$ como factor común: $\frac{h(2x + h)}{h}$.`,
      },
      {
        wrong: r`Para $f(x) = \sqrt{x}$: $f(x + h) = \sqrt{x} + \sqrt{h}$`,
        right: r`$f(x + h) = \sqrt{x + h}$`,
        why: r`Evaluar $f$ en $x + h$ significa sustituir $x$ por $x + h$ en la fórmula; la función no se distribuye sobre la suma.`,
      },
    ],

    realWorld: r`La velocidad promedio de un móvil entre dos instantes cercanos, o la rapidez con que cambia un costo al producir unas piezas más, es un cociente de diferencias; simplificado, da una fórmula que se evalúa con $h$ tan pequeña como se quiera.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'sustituir':
        return sustituir(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'raiz':
        return raiz(rng, level);
      default:
        return polinomial(rng, level);
    }
  },
});
