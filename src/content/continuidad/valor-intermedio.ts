/**
 * Teorema del valor intermedio: garantizar valores y raíces en un intervalo cerrado.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, lcm } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { evalChain } from './_continuidad';

const VARIANTS = ['signos', 'entero-n', 'valores-garantizados', 'hipotesis'] as const;
type Variant = (typeof VARIANTS)[number];

const sgn = (x: number): number => (x > 0 ? 1 : x < 0 ? -1 : 0);

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar los extremos y decidir                                 */
/* -------------------------------------------------------------------------- */

function signos(rng: Rng, level: Level): Problem {
  const wantChange = rng.bool(0.6);
  let f = Poly.of(1, 0, -2);
  let a = 0;
  let b = 1;
  let fa = 0;
  let fb = 0;
  for (let i = 0; i < 400; i++) {
    if (level === 1) {
      f = Poly.of(1, 0, -rng.int(2, 15));
      a = rng.int(-3, 2);
      b = Math.min(4, a + rng.int(1, 5));
    } else if (level === 2) {
      f = Poly.of(1, rng.int(-3, 3), rng.int(-6, 6), rng.int(-9, 9));
      a = rng.int(-3, 1);
      b = a + rng.int(1, 3);
    } else {
      f = Poly.of(rng.pick([1, -1, 2, -2]), rng.int(-4, 4), rng.int(-8, 8), rng.int(-12, 12));
      a = rng.int(-3, 1);
      b = a + rng.int(2, 4);
    }
    fa = f.eval(a).toNumber();
    fb = f.eval(b).toNumber();
    if (fa === 0 || fb === 0 || Math.abs(fa) > 60 || Math.abs(fb) > 60) continue;
    if ((sgn(fa) !== sgn(fb)) !== wantChange) continue;
    break;
  }
  const change = sgn(fa) !== sgn(fb);
  const opts = [
    r`Se garantiza al menos una raíz de $f$ en $(${a}, ${b})$: $f$ es continua y $f(${a})$, $f(${b})$ tienen signos opuestos.`,
    r`El teorema no garantiza una raíz en $(${a}, ${b})$: $f(${a})$ y $f(${b})$ tienen el mismo signo.`,
    r`Se garantiza que $f$ no tiene raíces en $(${a}, ${b})$.`,
  ];
  const fx = f.toLatex('x');

  return {
    variant: 'signos',
    statement: r`Sea $f(x) = ${fx}$, que es continua en todo $\R$ por ser un polinomio. Calcula $f(${a})$ y $f(${b})$ y decide qué concluye el teorema del valor intermedio sobre las raíces de $f$ en $(${a}, ${b})$.`,
    answer: ans.multi([
      [r`$f(${a}) =$`, ans.num(fa)],
      [r`$f(${b}) =$`, ans.num(fb)],
      [r`Conclusión`, ans.choice(opts, change ? 0 : 1)],
    ]),
    oracle: [
      { kind: 'value', expr: f.toExpr('x'), at: { x: a }, part: 0 },
      { kind: 'value', expr: f.toExpr('x'), at: { x: b }, part: 1 },
    ],
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`Sustituye $x = ${a}$ y $x = ${b}$ en la fórmula y fíjate en el signo de cada resultado.`,
      r`Si los signos son opuestos, el $0$ queda entre $f(${a})$ y $f(${b})$ y el teorema garantiza una raíz. Si son iguales, el teorema no dice nada (puede haber raíces o no).`,
    ],
    solution: [
      step(r`$f$ es un polinomio, así que es continua en $[${a}, ${b}]$: se cumple la hipótesis del teorema.`),
      step(r`Evalúa en el extremo izquierdo.`, r`f(${a}) = ${evalChain(f, a)}`, { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.num(fa) }),
      step(r`Evalúa en el extremo derecho.`, r`f(${b}) = ${evalChain(f, b)}`, { prompt: r`¿Cuánto vale $f(${b})$?`, answer: ans.num(fb) }),
      step(
        change
          ? r`$f(${a}) = ${fa}$ y $f(${b}) = ${fb}$ tienen signos opuestos, así que $0$ está entre ellos. Como $f$ es continua en $[${a}, ${b}]$, por el teorema del valor intermedio existe al menos un $c$ en $(${a}, ${b})$ con $f(c) = 0$.`
          : r`$f(${a}) = ${fa}$ y $f(${b}) = ${fb}$ tienen el mismo signo, así que $0$ **no** está entre ellos y el teorema no garantiza ninguna raíz. (Eso no significa que no haya: simplemente el teorema no permite asegurarlo.)`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: hallar el entero n tal que hay raíz en (n, n + 1)              */
/* -------------------------------------------------------------------------- */

function enteroN(rng: Rng, level: Level): Problem {
  const deg = level === 3 ? rng.pick([3, 5]) : 3;
  let c = 1;
  let n = 0;
  let k = 1;
  let flip = false;
  for (let i = 0; i < 300; i++) {
    c = level === 1 ? 1 : rng.int(1, 4);
    n = level === 1 ? rng.int(0, 2) : deg === 5 ? rng.int(-2, 1) : rng.int(-3, 3);
    flip = level >= 2 && rng.bool(0.4);
    const g = (x: number): number => x ** deg + c * x;
    const lo = g(n);
    const hi = g(n + 1);
    if (hi - lo < 2) continue;
    k = rng.int(lo + 1, hi - 1);
    break;
  }
  const g = Poly.monomial(1, deg).add(Poly.of(c, 0)); // x^deg + c x
  const f = flip ? Poly.constant(k).sub(g) : g.sub(Poly.constant(k));
  const fn = f.eval(n).toNumber();
  const fn1 = f.eval(n + 1).toNumber();
  const xs = [n - 1, n, n + 1, n + 2];

  return {
    variant: 'entero-n',
    statement: r`La ecuación $${f.toLatex('x')} = 0$ tiene una solución entre dos enteros consecutivos, es decir, en un intervalo $(n, n + 1)$ con $n$ entero. Usa el teorema del valor intermedio para hallar $n$.`,
    answer: ans.num(n),
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`Evalúa $f(x) = ${f.toLatex('x')}$ en enteros consecutivos ($0$, $1$, $-1$, …) hasta que el signo de $f$ cambie.`,
      r`Como $f$ es un polinomio, es continua: si $f(n)$ y $f(n + 1)$ tienen signos opuestos, hay una raíz en $(n, n + 1)$.`,
    ],
    solution: [
      step(
        r`$f(x) = ${f.toLatex('x')}$ es continua en todo $\R$. Si en dos enteros consecutivos $f$ cambia de signo, el teorema garantiza una raíz entre ellos. Evalúa $f$ en varios enteros.`,
        undefined,
        undefined,
        table({
          headers: [r`$x$`, r`$f(x)$`],
          rows: xs.map((x) => [r`$${x}$`, r`$${f.eval(x).toNumber()}$`]),
          alt: `Tabla con los valores de f en cuatro enteros consecutivos: ${xs.map((x) => `en ${x} vale ${f.eval(x).toNumber()}`).join(', ')}.`,
        }),
      ),
      step(
        r`El signo cambia entre $x = ${n}$ y $x = ${n + 1}$.`,
        r`f(${n}) = ${fn}, \qquad f(${n + 1}) = ${fn1}`,
        { prompt: r`¿Cuánto vale $f(${n})$?`, answer: ans.num(fn) },
      ),
      step(
        r`Los signos son opuestos y $f$ es continua en $[${n}, ${n + 1}]$, así que hay una raíz en $(${n}, ${n + 1})$. Por tanto $n = ${n}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valores que el teorema garantiza                               */
/* -------------------------------------------------------------------------- */

function valoresGarantizados(rng: Rng, level: Level): Problem {
  let a = 0;
  let b = 1;
  let p = 0;
  let q = 0;
  for (let i = 0; i < 200; i++) {
    a = rng.int(-4, 2);
    b = a + rng.int(2, 5);
    p = rng.int(-8, 8);
    q = rng.int(-8, 8);
    if (level === 1 && !(p < 0 && q > 0)) continue;
    if (Math.abs(p - q) < 5) continue;
    break;
  }
  const lo = Math.min(p, q);
  const hi = Math.max(p, q);
  const nIn = rng.pick([1, 2, 2, 3]);
  const inside = rng.pickN(
    Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i),
    nIn,
  );
  const outsideCandidates = [lo - 1, lo - 2, lo - 3, hi + 1, hi + 2, hi + 3];
  const outside = rng.pickN(outsideCandidates, 5 - nIn);
  const values = rng.shuffle([...inside.map((v) => ({ v, ok: true })), ...outside.map((v) => ({ v, ok: false }))]);
  const options = values.map(({ v }) => r`$f(c) = ${v}$`);
  const correct = values.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0);
  const wrongTxt = values.filter((x) => !x.ok).map((x) => x.v);

  return {
    variant: 'valores-garantizados',
    statement: r`Una función $f$ es continua en $[${a}, ${b}]$, con $f(${a}) = ${p}$ y $f(${b}) = ${q}$. ¿Para cuáles de estos valores $N$ garantiza el teorema del valor intermedio que existe un $c$ en $(${a}, ${b})$ con $f(c) = N$? Selecciona todas las que apliquen.`,
    figure: graph({
      x: [a - 2, b + 2],
      y: [Math.min(lo, -1) - 3, Math.max(hi, 1) + 3],
      points: [
        { x: a, y: p, color: 'azul', label: r`(${a}, ${p})` },
        { x: b, y: q, color: 'rojo', label: r`(${b}, ${q})` },
      ],
      alt: `Plano con dos puntos marcados: uno azul en la posición ${a} coma ${p} y uno rojo en ${b} coma ${q}. La función continua pasa por ambos pero no se conoce su forma.`,
    }),
    answer: ans.multichoice(options, correct),
    seconds: 90,
    hints: [
      r`El teorema garantiza todos los valores que están **estrictamente entre** $f(${a})$ y $f(${b})$.`,
      r`Ordena $${p}$ y $${q}$ de menor a mayor y revisa cuáles opciones caen entre los dos.`,
    ],
    solution: [
      step(
        r`El teorema del valor intermedio dice que, si $f$ es continua en $[a, b]$, toma todos los valores entre $f(a)$ y $f(b)$. Aquí $f(${a}) = ${p}$ y $f(${b}) = ${q}$, así que los valores garantizados son los que cumplen:`,
        r`${lo} < N < ${hi}`,
        { prompt: r`¿Cuál es el menor de los dos valores $f(${a})$ y $f(${b})$?`, answer: ans.num(lo) },
      ),
      step(
        r`${inside.length > 1 ? 'Los valores' : 'El valor'} ${inside.slice().sort((x, y) => x - y).map((v) => `$${v}$`).join(', ')} ${inside.length > 1 ? 'están' : 'está'} dentro de ese intervalo: ${inside.length > 1 ? 'están garantizados' : 'está garantizado'}.`,
      ),
      step(
        r`${wrongTxt.length > 1 ? 'Los valores' : 'El valor'} ${wrongTxt.slice().sort((x, y) => x - y).map((v) => `$${v}$`).join(', ')} ${wrongTxt.length > 1 ? 'quedan' : 'queda'} fuera de $(${lo}, ${hi})$: el teorema no garantiza que $f$ ${wrongTxt.length > 1 ? 'los tome' : 'lo tome'} (podría tomar${wrongTxt.length > 1 ? 'los' : 'lo'} o no, pero eso no se puede asegurar).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿se cumplen las hipótesis?                                     */
/* -------------------------------------------------------------------------- */

function hipotesis(rng: Rng, level: Level): Problem {
  type Case = 'opuestos' | 'iguales' | 'discontinua';
  const kind = rng.pick(
    level === 1
      ? (['opuestos', 'iguales', 'discontinua'] as const)
      : level === 2
        ? (['opuestos', 'iguales', 'discontinua', 'discontinua', 'iguales-racional'] as const)
        : (['opuestos', 'iguales', 'discontinua', 'discontinua', 'opuestos-racional', 'iguales-racional'] as const),
  );
  let expr = '';
  let fxTex = '';
  let a = 0;
  let b = 1;
  let fa = 0;
  let fb = 0;
  let cPole = 0;
  let case_: Case = 'opuestos';
  let ok = false;

  for (let i = 0; i < 600 && !ok; i++) {
    if (kind === 'opuestos' || kind === 'iguales') {
      const f = level === 1 ? Poly.of(1, 0, -rng.int(2, 15)) : Poly.of(1, rng.int(-3, 3), rng.int(-6, 6), rng.int(-9, 9));
      a = rng.int(-3, 1);
      b = a + rng.int(2, 4);
      fa = f.eval(a).toNumber();
      fb = f.eval(b).toNumber();
      if (fa === 0 || fb === 0 || Math.abs(fa) > 60 || Math.abs(fb) > 60) continue;
      if ((sgn(fa) !== sgn(fb)) !== (kind === 'opuestos')) continue;
      expr = f.toExpr('x');
      fxTex = f.toLatex('x');
      case_ = kind === 'opuestos' ? 'opuestos' : 'iguales';
      ok = true;
    } else {
      // f(x) = m / (x − c) + e, con polo dentro (discontinua) o fuera del intervalo.
      const inside = kind === 'discontinua';
      a = rng.int(-4, 1);
      b = a + rng.int(3, 6);
      cPole = inside ? rng.int(a + 1, b - 1) : rng.pick([a - rng.int(1, 3), b + rng.int(1, 3)]);
      const gaps = [a - cPole, b - cPole].map((v) => Math.abs(v));
      const m = lcm(gaps[0], gaps[1]) * rng.intNZ(-2, 2);
      const e = level >= 3 && (kind === 'opuestos-racional' || rng.bool(0.5)) ? rng.intNZ(-3, 3) : 0;
      const F = (x: number): number => m / (x - cPole) + e;
      fa = F(a);
      fb = F(b);
      if (!Number.isInteger(fa) || !Number.isInteger(fb) || fa === 0 || fb === 0) continue;
      if (Math.abs(fa) > 40 || Math.abs(fb) > 40) continue;
      const wantOpp = kind === 'discontinua' ? true : kind === 'opuestos-racional';
      if ((sgn(fa) !== sgn(fb)) !== wantOpp) continue;
      expr = `${m}/(x - ${cPole < 0 ? `(${cPole})` : cPole})${e === 0 ? '' : ` + (${e})`}`;
      fxTex = r`\frac{${m}}{${cPole === 0 ? 'x' : `x ${fmt.signed(-cPole)}`}}${e === 0 ? '' : ` ${fmt.signed(e)}`}`;
      case_ = kind === 'discontinua' ? 'discontinua' : kind === 'opuestos-racional' ? 'opuestos' : 'iguales';
      ok = true;
    }
  }
  void expr;
  const options = [
    r`Se garantiza una raíz en $(${a}, ${b})$: $f$ es continua en $[${a}, ${b}]$ y $f(${a})$, $f(${b})$ tienen signos opuestos.`,
    r`El teorema no se puede aplicar: $f$ no es continua en $[${a}, ${b}]$.`,
    r`El teorema no garantiza una raíz: $f(${a})$ y $f(${b})$ tienen el mismo signo.`,
  ];
  const correct = case_ === 'opuestos' ? 0 : case_ === 'discontinua' ? 1 : 2;
  const rational = kind !== 'opuestos' && kind !== 'iguales';
  const poleIn = kind === 'discontinua';

  return {
    variant: 'hipotesis',
    statement: r`Sea $f(x) = ${fxTex}$, con $f(${a}) = ${fa}$ y $f(${b}) = ${fb}$. ¿Qué se puede concluir con el teorema del valor intermedio sobre las raíces de $f$ en $(${a}, ${b})$?`,
    answer: ans.choice(options, correct),
    seconds: 80,
    hints: [
      r`Antes de mirar los signos, revisa la hipótesis más importante: ¿es $f$ continua en **todo** el intervalo cerrado $[${a}, ${b}]$?`,
      rational
        ? r`Un cociente no es continuo donde el denominador se anula. ¿Cae ese valor dentro de $[${a}, ${b}]$?`
        : r`Los polinomios son continuos en todo $\R$; entonces solo falta comparar los signos de $f(${a})$ y $f(${b})$.`,
    ],
    solution: [
      step(
        rational
          ? poleIn
            ? r`**Hipótesis 1: continuidad.** $f$ no está definida en $x = ${cPole}$ (el denominador se anula), y $${cPole}$ está dentro de $[${a}, ${b}]$: $f$ **no** es continua en el intervalo.`
            : r`**Hipótesis 1: continuidad.** $f$ no está definida solo en $x = ${cPole}$, que queda fuera de $[${a}, ${b}]$: $f$ es continua en todo el intervalo.`
          : r`**Hipótesis 1: continuidad.** $f$ es un polinomio, así que es continua en $[${a}, ${b}]$.`,
        undefined,
        { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.num(fa) },
      ),
      step(
        r`**Hipótesis 2: el $0$ entre $f(${a})$ y $f(${b})$.** Se tiene $f(${a}) = ${fa}$ y $f(${b}) = ${fb}$: ${sgn(fa) !== sgn(fb) ? 'signos opuestos, así que $0$ está entre ambos' : 'el mismo signo, así que $0$ no está entre ellos'}.`,
      ),
      step(
        case_ === 'opuestos'
          ? r`Se cumplen las dos hipótesis: hay al menos una raíz en $(${a}, ${b})$.`
          : case_ === 'discontinua'
            ? r`Aunque los signos sean opuestos, falla la continuidad, así que el teorema **no se puede aplicar** (la conclusión no está garantizada).`
            : r`Como $f(${a})$ y $f(${b})$ tienen el mismo signo, el teorema no garantiza ninguna raíz.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/valor-intermedio',

  lesson: {
    intro: r`Si una función continua pasa de un valor a otro sin saltos, tiene que tomar todos los valores intermedios. Eso es el **teorema del valor intermedio**. Su consecuencia más usada: si $f$ es continua en $[a, b]$ y $f(a)$ y $f(b)$ tienen signos opuestos, entonces $f$ tiene al menos una raíz en $(a, b)$. Sirve para garantizar que una ecuación tiene solución sin resolverla.`,

    visual: {
      text: r`En la primera gráfica, la curva continua \azul{azul} va del punto \rojo{$(0, -2)$} al punto \rojo{$(3, 7)$}. Cualquier altura entre $-2$ y $7$, como \verde{$N = 3$}, se cruza al menos una vez: la recta \verde{verde} corta a la curva. En la segunda, como $f(0) < 0 < f(1)$, la curva tiene que cruzar el eje $x$ entre $0$ y $1$: ahí hay una raíz. La tercera muestra por qué hace falta la continuidad: la función \azul{salta} de $-1$ a $1$ y «se salta» el valor \verde{$0$}, aunque los extremos tengan signos opuestos.

$$\text{si } f \text{ es continua en } [a, b] \text{ y } \verde{N} \text{ está entre } \rojo{f(a)} \text{ y } \rojo{f(b)}, \text{ existe } c \in (a, b) \text{ con } f(c) = \verde{N}$$`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-3, 8],
            fns: [{ expr: 'x^2 - 2', color: 'azul', domain: [0, 3] }],
            hlines: [{ at: 3, color: 'verde', dashed: true, label: r`N = 3` }],
            points: [
              { x: 0, y: -2, color: 'rojo', label: r`(0, -2)` },
              { x: 3, y: 7, color: 'rojo', label: r`(3, 7)` },
              { x: 'sqrt(5)', y: 3, color: 'verde', label: r`c` },
            ],
            alt: `Curva azul continua que sube desde el punto cero coma menos dos hasta el tres coma siete. Una recta horizontal verde punteada a altura tres corta a la curva en un punto verde, llamado c.`,
          }),
          caption: r`La altura \verde{$N = 3$} está entre $-2$ y $7$: la curva la cruza en algún \verde{$c$} de $(0, 3)$.`,
        },
        {
          figure: graph({
            x: [-0.5, 1.5],
            y: [-2, 2],
            fns: [{ expr: 'x^3 + x - 1', color: 'azul', domain: [0, 1] }],
            points: [
              { x: 0, y: -1, color: 'rojo', label: r`f(0) < 0` },
              { x: 1, y: 1, color: 'rojo', label: r`f(1) > 0` },
              { x: 0.6823278, y: 0, color: 'verde', label: r`c` },
            ],
            alt: `Curva azul continua que sube desde menos uno en equis igual a cero hasta uno en equis igual a uno, y cruza el eje horizontal en un punto verde, entre cero y uno.`,
          }),
          caption: r`$f(0) < 0 < f(1)$: la curva corta el eje $x$ en \verde{una raíz $c$} entre $0$ y $1$.`,
        },
        {
          figure: graph({
            x: [-1, 3],
            y: [-2, 2],
            fns: [
              { expr: '-1', color: 'azul', domain: [-1, 1] },
              { expr: '1', color: 'azul', domain: [1, 3] },
            ],
            hlines: [{ at: 0, color: 'verde', dashed: true, label: r`N = 0` }],
            points: [
              { x: 1, y: -1, color: 'azul', open: true },
              { x: 1, y: 1, color: 'azul' },
            ],
            alt: `Dos tramos horizontales azules, uno a altura menos uno hasta equis igual a uno y otro a altura uno desde ahí. La recta punteada verde a altura cero no toca la gráfica: la función salta sin pasar por cero.`,
          }),
          caption: r`Sin continuidad no hay garantía: $f(-1) = -1 < 0 < 1 = f(3)$, pero la gráfica nunca vale \verde{$0$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una caminata. Sales de un valle que está a cien metros sobre el nivel del mar y llegas a una cima a cuatrocientos metros, sin saltar ni teletransportarte. En algún momento tuviste que pasar por los doscientos metros, y por los trescientos, y por cualquier altura intermedia. ' +
        'Eso es el teorema del valor intermedio. Dice que una función continua en un intervalo cerrado toma todos los valores que hay entre su valor inicial y su valor final. ' +
        'Un caso especial es muy útil. Si la función empieza por debajo de cero y termina por encima de cero, o al revés, tiene que cruzar el cero en algún punto. Entonces hay una raíz. Lo mejor es que lo sabes sin resolver la ecuación: solo evalúas la función en los dos extremos y miras los signos. ' +
        'Pero ojo con dos cosas. Primera: la función debe ser continua en todo el intervalo; si hay un salto o un hueco, el teorema no funciona. Segunda: el teorema solo asegura que existe al menos un punto; no dice dónde está ni cuántos hay.',
      mnemonic: 'Sin saltos, no se salta ninguna altura: signos opuestos en los extremos, raíz adentro.',
      selfTalk: 'Explica con tus palabras por qué una función continua con valores de signo opuesto en los extremos tiene que tener una raíz, y qué pasa si la función tiene un salto.',
    },

    reading: {
      text: r`**Teorema del valor intermedio.** Si $f$ es continua en $[a, b]$ y $N$ es un número estrictamente comprendido entre $f(a)$ y $f(b)$, entonces existe al menos un $c \in (a, b)$ tal que $f(c) = N$.

**Corolario (existencia de raíces).** Si $f$ es continua en $[a, b]$ y $f(a)$ y $f(b)$ tienen signos opuestos (es decir, $f(a) \cdot f(b) < 0$), entonces existe al menos un $c \in (a, b)$ con $f(c) = 0$.

**Procedimiento para garantizar una raíz.**

1. Verifica que $f$ es continua en $[a, b]$ (por ejemplo, un polinomio, o un cociente cuyo denominador no se anula en el intervalo).
2. Calcula $f(a)$ y $f(b)$.
3. Comprueba que tienen signos opuestos (o, en general, que $N$ está entre ellos).
4. Concluye que existe al menos un $c$ en $(a, b)$.

**Notas.**

- Es un teorema de **existencia**: no da el valor de $c$ ni dice cuántos hay.
- Si $f(a)$ y $f(b)$ tienen el mismo signo, el teorema no dice nada (puede haber raíces, por ejemplo $f(x) = x^2 - 4$ en $[-3, 3]$, o no haberlas).
- Si $f$ no es continua en el intervalo, el resultado puede fallar (por ejemplo, $f(x) = \frac{1}{x}$ en $[-1, 1]$).`,
      terms: [
        { term: 'Teorema del valor intermedio', def: r`Una función continua en $[a, b]$ toma todos los valores entre $f(a)$ y $f(b)$.` },
        { term: 'Raíz', def: r`Valor $c$ con $f(c) = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, $f(x) = x^2 - 2$ en $[0, 3]$ va de $f(0) = -2$ a $f(3) = 7$. Mueve el deslizador $n$ (la altura de la recta horizontal). **Antes de mover**, predice: ¿para qué valores de $n$ la recta cortará la curva? Luego comprueba, anota en qué $x$ cruza para tres valores de $n$ y verifica que $f(x) = n$. Después responde: 1) ¿qué valores de $n$ garantiza el teorema? 2) Dibuja en una hoja una función con un salto que se «salte» una altura entre $f(a)$ y $f(b)$: ¿qué hipótesis falla?`,
      explore: {
        params: [{ name: 'n', label: 'N', min: -2, max: 7, step: 0.5, value: 3 }],
        graph: graph({
          x: [-1, 4],
          y: [-3, 8],
          fns: [{ expr: 'x^2 - 2', color: 'azul', domain: [0, 3] }],
          hlines: [{ at: 'n', color: 'verde', dashed: true }],
          points: [
            { x: 0, y: -2, color: 'rojo' },
            { x: 3, y: 7, color: 'rojo' },
            { x: 'sqrt(n + 2)', y: 'n', color: 'verde' },
          ],
          alt: `Curva azul que sube de menos dos a siete entre equis igual a cero y tres. Una recta horizontal verde se mueve con el deslizador y corta la curva en un punto verde.`,
        }),
        readouts: [
          { label: r`Altura $N$`, expr: 'n', decimals: 1 },
          { label: r`Valor de $x$ donde $f(x) = N$`, expr: 'sqrt(n + 2)', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es $y = N$. Mientras $N$ esté entre $f(0) = -2$ y $f(3) = 7$, corta a la curva en algún punto de $(0, 3)$.`,
      },
    },

    formulas: [
      r`f \text{ continua en } [a, b],\ N \text{ entre } f(a) \text{ y } f(b) \Rightarrow \exists\, c \in (a, b):\ f(c) = N`,
      r`f \text{ continua en } [a, b],\ f(a)\,f(b) < 0 \Rightarrow \exists\, c \in (a, b):\ f(c) = 0`,
    ],

    mistakes: [
      {
        wrong: r`«$f(-3) = 5$ y $f(3) = 5$ tienen el mismo signo, así que $f(x) = x^2 - 4$ no tiene raíces en $(-3, 3)$»`,
        right: r`El teorema no garantiza una raíz, pero tampoco la descarta: $x = \pm 2$ son raíces.`,
        why: r`El teorema solo funciona en un sentido: signos opuestos garantizan una raíz. Con el mismo signo no se puede concluir nada.`,
      },
      {
        wrong: r`«$f(x) = \frac{1}{x}$ cumple $f(-1) = -1 < 0 < 1 = f(1)$, así que tiene una raíz en $(-1, 1)$»`,
        right: r`No se puede aplicar el teorema: $f$ no es continua en $[-1, 1]$ (no está definida en $0$).`,
        why: r`Antes de mirar los signos hay que comprobar la continuidad en todo el intervalo cerrado. Si falla, la conclusión no está garantizada (y aquí es falsa).`,
      },
      {
        wrong: r`«El teorema dice que la raíz es única y está en el punto medio»`,
        right: r`Garantiza que existe **al menos** una raíz en $(a, b)$; no dice dónde está ni cuántas hay.`,
        why: r`Es un teorema de existencia. Para ubicar la raíz hay que usar otros métodos (bisección, métodos numéricos, o resolver la ecuación).`,
      },
    ],

    realWorld: r`Los programas de cálculo numérico usan este teorema (método de bisección) para localizar soluciones de ecuaciones que no se pueden despejar: si el signo cambia entre dos puntos, hay una solución en medio, y se va acotando cada vez más.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'entero-n':
        return enteroN(rng, level);
      case 'valores-garantizados':
        return valoresGarantizados(rng, level);
      case 'hipotesis':
        return hipotesis(rng, level);
      default:
        return signos(rng, level);
    }
  },
});
