/**
 * Ecuaciones lineales con paréntesis y coeficientes fraccionarios.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  F,
  grp,
  xt,
  kt,
  sideTex,
  sideEx,
  fracSideTex,
  fracSideEx,
  prepSteps,
  solveItems,
  type Item,
  type FT,
} from './_ecuaciones-a';

const VARIANTS = ['ambos-lados', 'parentesis', 'fracciones', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

const roots = (L: string, R: string) => ({ kind: 'roots' as const, lhs: L, rhs: R, var: 'x' });

/* -------------------------------------------------------------------------- */
/*  Variante 1: incógnita en ambos lados                                       */
/* -------------------------------------------------------------------------- */

function ambosLados(rng: Rng, level: Level): Problem {
  let a = 3, b = 1, c = 1, d = 5;
  let x0 = Frac.of(2);
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      x0 = Frac.of(rng.int(1, 9));
      a = rng.int(3, 8);
      c = rng.int(1, a - 2);
      b = rng.int(1, 9);
      d = (a - c) * x0.n + b;
    } else if (level === 2) {
      x0 = Frac.of(rng.intNZ(-9, 9));
      a = rng.intNZ(-8, 8);
      c = rng.intNZ(-8, 8);
      if (Math.abs(a - c) < 2) continue;
      b = rng.intNZ(-12, 12);
      d = (a - c) * x0.n + b;
    } else {
      const q = rng.pick([2, 3, 4]);
      const p = rng.intNZ(-9, 9);
      if (gcd(Math.abs(p), q) !== 1) continue;
      x0 = Frac.of(p, q);
      const k = rng.intNZ(-3, 3);
      c = rng.intNZ(-8, 8);
      a = c + q * k;
      if (a === 0) continue;
      b = rng.intNZ(-12, 12);
      d = k * p + b;
    }
    if (d === 0 || Math.abs(d) > 45 || x0.isZero()) continue;
    break;
  }
  const L: Item[] = [xt(a), kt(b)];
  const R: Item[] = [xt(c), kt(d)];
  return {
    variant: 'ambos-lados',
    statement: r`Resuelve la ecuación $${sideTex(L)} = ${sideTex(R)}$.${level === 3 ? r` Si la solución es una fracción, escríbela simplificada.` : ''}`,
    answer: ans.set([x0], { label: 'x' }),
    oracle: roots(sideEx(L), sideEx(R)),
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Junta los términos con $x$ en un solo lado y los números en el otro, haciendo la misma operación en ambos lados.`,
      r`Cuando tengas algo como $${fmt.coef(a - c, 'x')} = n$, divide entre el coeficiente de $x$.`,
    ],
    solution: solveItems(L, R, x0),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: paréntesis                                                     */
/* -------------------------------------------------------------------------- */

function parentesis(rng: Rng, level: Level): Problem {
  let L: Item[] = [grp(2, 1, 3)];
  let R: Item[] = [kt(14)];
  let x0 = Frac.of(4);
  let noSol = false;

  for (let i = 0; i < 300; i++) {
    noSol = false;
    if (level === 1) {
      const A = rng.int(2, 6);
      const B = rng.int(1, 8);
      const x = rng.int(1, 8);
      x0 = Frac.of(x);
      L = [grp(A, 1, B)];
      R = [kt(A * (x + B))];
    } else if (level === 2) {
      const A = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const D = rng.pick([-4, -3, -2, -1, 2, 3, 4]);
      if (A === D) continue;
      const B = rng.intNZ(-8, 8);
      const E = rng.intNZ(-8, 8);
      const C = rng.intNZ(-9, 9);
      const x = rng.intNZ(-8, 8);
      const Fv = A * (x + B) + C - D * (x + E);
      if (Fv === 0 || Math.abs(Fv) > 30) continue;
      x0 = Frac.of(x);
      L = [grp(A, 1, B), kt(C)];
      R = [grp(D, 1, E), kt(Fv)];
    } else if (rng.bool(0.2)) {
      // Sin solución: las x se cancelan y queda algo falso.
      noSol = true;
      const A = rng.pick([-4, -3, -2, 2, 3, 4, 5]);
      const B = rng.intNZ(-7, 7);
      const E = rng.intNZ(-7, 7);
      const C = rng.intNZ(-9, 9);
      const t = rng.intNZ(-6, 6);
      const Fv = A * B + C - A * E + t;
      if (B === E || Fv === 0) continue;
      L = [grp(A, 1, B), kt(C)];
      R = rng.bool() ? [grp(A, 1, E), kt(Fv)] : [xt(A), kt(A * B + C + t)];
      if (R.length === 2 && !R[0].g && A * B + C + t === 0) continue;
    } else {
      const A = rng.intNZ(-5, 5);
      const c2 = rng.intNZ(-5, 5);
      const P = rng.pick([1, 2, 3]);
      if (Math.abs(A) < 2 || Math.abs(c2) < 2) continue;
      const B = rng.intNZ(-7, 7);
      const E = rng.intNZ(-7, 7);
      const alpha = A + c2 * P;
      const G = rng.intNZ(-6, 6);
      if (alpha === G) continue;
      const x = rng.intNZ(-9, 9);
      const H = alpha * x + A * B + c2 * E - G * x;
      if (H === 0 || Math.abs(H) > 40) continue;
      x0 = Frac.of(x);
      L = [grp(A, 1, B), grp(c2, P, E)];
      R = [xt(G), kt(H)];
    }
    break;
  }

  const base: Omit<Problem, 'answer' | 'solution'> = {
    variant: 'parentesis',
    statement: r`Resuelve la ecuación $${sideTex(L)} = ${sideTex(R)}$.${level === 3 ? r` Si no tiene solución, indícalo.` : ''}`,
    oracle: roots(sideEx(L), sideEx(R)),
    seconds: level === 1 ? 50 : level === 2 ? 90 : 120,
    hints: [
      r`Empieza por quitar los paréntesis con la propiedad distributiva. Si hay un signo menos delante de un paréntesis, cambia el signo de **todos** sus términos.`,
      r`Ya sin paréntesis, reduce términos semejantes y reúne las $x$ de un lado.`,
    ],
  };

  if (noSol) {
    const { steps, lp, rp } = prepSteps(L, R);
    const n = rp.b - lp.b;
    steps.push(
      step(
        r`Reúne los términos: las $x$ de los dos lados son iguales ($${fmt.coef(lp.a, 'x')}$), así que al restarlas **desaparecen**. Luego pasa los números a la derecha.`,
        `0 = ${n}`,
        { prompt: r`¿Qué número queda en el lado derecho?`, answer: ans.num(n) },
      ),
      step(r`La igualdad $0 = ${n}$ es falsa sin importar el valor de $x$, así que ningún número la cumple: la ecuación **no tiene solución**.`),
    );
    return { ...base, answer: ans.noSolution({ label: 'x' }), solution: steps };
  }
  return { ...base, answer: ans.set([x0], { label: 'x' }), solution: solveItems(L, R, x0) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: coeficientes fraccionarios                                     */
/* -------------------------------------------------------------------------- */

function fracciones(rng: Rng, level: Level): Problem {
  let LT: FT[] = [];
  let Lc = 0;
  let RT: FT[] = [];
  let Rc = 0;
  let x0 = Frac.of(1);

  const val = (ts: FT[], c: number, x: Frac): Frac =>
    ts.reduce((s, t) => s.add(F(t.s).mul(x.mul(t.a).add(t.b)).div(t.d)), F(c));

  for (let i = 0; i < 600; i++) {
    const dens = [2, 3, 4, 5, 6];
    if (level === 1) {
      if (rng.bool(0.5)) {
        // x/p + A = B
        const p = rng.int(2, 8);
        const k = rng.intNZ(-6, 6);
        const A = rng.intNZ(-9, 9);
        const B = k + A;
        if (B === 0) continue;
        x0 = Frac.of(p * k);
        LT = [{ s: 1, a: 1, b: 0, d: p }];
        Lc = A;
        RT = [];
        Rc = B;
      } else {
        // x/p ± x/q = N
        const [p, q] = rng.pickN(dens, 2);
        const s: 1 | -1 = rng.bool(0.7) ? 1 : -1;
        const x = rng.intNZ(-24, 24);
        const N = F(x).div(p).add(F(s).mul(x).div(q));
        if (!N.isInt() || N.isZero()) continue;
        x0 = Frac.of(x);
        LT = [{ s: 1, a: 1, b: 0, d: p }, { s, a: 1, b: 0, d: q }];
        Lc = 0;
        RT = [];
        Rc = N.n;
      }
    } else if (level === 2) {
      // a x / p + A = c x / q + B
      const p = rng.pick(dens);
      const q = rng.pick(dens);
      const a = rng.int(1, 5);
      const c = rng.int(1, 5);
      if (gcd(a, p) !== 1 || gcd(c, q) !== 1 || a * q === c * p) continue;
      const A = rng.intNZ(-9, 9);
      const x = rng.intNZ(-12, 12);
      x0 = Frac.of(x);
      LT = [{ s: 1, a, b: 0, d: p }];
      Lc = A;
      RT = [{ s: 1, a: c, b: 0, d: q }];
      const Bf = val(LT, A, x0).sub(val(RT, 0, x0));
      if (!Bf.isInt() || Bf.isZero() || Math.abs(Bf.n) > 25) continue;
      Rc = Bf.n;
    } else {
      // s1 (x + B)/p + A = s2 (x + E)/q + C
      const p = rng.pick([2, 3, 4, 6]);
      const q = rng.pick([2, 3, 4, 5, 6]);
      if (p === q && rng.bool(0.5)) continue;
      const s1: 1 | -1 = rng.bool(0.7) ? 1 : -1;
      const s2: 1 | -1 = rng.bool(0.5) ? 1 : -1;
      const B = rng.intNZ(-7, 7);
      const E = rng.intNZ(-7, 7);
      const A = rng.int(-6, 6);
      const x = rng.intNZ(-12, 12);
      x0 = Frac.of(x);
      LT = [{ s: s1, a: 1, b: B, d: p }];
      Lc = A;
      RT = [{ s: s2, a: 1, b: E, d: q }];
      const Cf = val(LT, A, x0).sub(val(RT, 0, x0));
      if (!Cf.isInt() || Cf.isZero() || Math.abs(Cf.n) > 15) continue;
      // El coeficiente de x no debe cancelarse: s1/p ≠ s2/q.
      if (s1 * q === s2 * p) continue;
      Rc = Cf.n;
    }
    if (!val(LT, Lc, x0).equals(val(RT, Rc, x0))) throw new Error('fracciones: x0 no satisface la ecuación');
    break;
  }

  const dens = [...new Set([...LT, ...RT].map((t) => t.d))];
  const m = dens.reduce((acc, d) => lcm(acc, d), 1);
  const toItems = (ts: FT[], c: number): Item[] => {
    const items: Item[] = ts.flatMap((t): Item[] => {
      const k = (t.s * m) / t.d;
      if (t.b === 0) return [xt(k * t.a)];
      return k === 1 ? [xt(t.a), kt(t.b)] : [grp(k, t.a, t.b)];
    });
    if (c !== 0) items.push(kt(m * c));
    return items;
  };
  const Li = toItems(LT, Lc);
  const Ri = toItems(RT, Rc);
  const lhsTex = fracSideTex(LT, Lc);
  const rhsTex = fracSideTex(RT, Rc);

  const steps: SolutionStep[] = [
    step(
      dens.length === 1
        ? r`El único denominador es $${m}$, así que multiplicaremos toda la ecuación por $${m}$ para eliminar las fracciones.`
        : r`Busca el mínimo común múltiplo de los denominadores $${dens.join(r`,\ `)}$: es el número por el que multiplicarás toda la ecuación.`,
      dens.length === 1 ? undefined : r`\text{mcm}(${dens.join(', ')}) = ${m}`,
      dens.length === 1 ? undefined : { prompt: r`¿Cuál es el mínimo común múltiplo de $${dens.join(', ')}$?`, answer: ans.num(m) },
    ),
    step(
      r`Multiplica **todos** los términos de ambos lados por $${m}$ (también los que no tienen fracción). Cada denominador se cancela con su factor.`,
      `${sideTex(Li)} = ${sideTex(Ri)}`,
    ),
    ...solveItems(Li, Ri, x0),
  ];

  return {
    variant: 'fracciones',
    statement: r`Resuelve la ecuación $${lhsTex} = ${rhsTex}$.`,
    answer: ans.set([x0], { label: 'x' }),
    oracle: roots(fracSideEx(LT, Lc), fracSideEx(RT, Rc)),
    seconds: level === 1 ? 70 : 120,
    hints: [
      r`Multiplica ambos lados por el mínimo común múltiplo de los denominadores para que desaparezcan las fracciones.`,
      r`Al multiplicar, cada término del lado izquierdo y del derecho se multiplica por el mismo número; no olvides los términos sin fracción.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuántas soluciones tiene?                                     */
/* -------------------------------------------------------------------------- */

function clasificar(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['una', 'ninguna', 'todos'] as const);
  let L: Item[] = [grp(2, 1, 3)];
  let R: Item[] = [xt(2), kt(6)];
  let x0 = Frac.of(1);
  for (let i = 0; i < 300; i++) {
    const A = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5]);
    const B = rng.intNZ(-7, 7);
    const C = level === 1 ? 0 : rng.intNZ(-9, 9);
    const E = rng.intNZ(-7, 7);
    const alpha = A;
    const beta = A * B + C;
    L = C === 0 ? [grp(A, 1, B)] : [grp(A, 1, B), kt(C)];
    if (kind === 'una') {
      const D = rng.pick([-4, -3, -2, -1, 2, 3, 4]);
      if (D === A) continue;
      const x = rng.intNZ(-8, 8);
      x0 = Frac.of(x);
      const delta = beta + (alpha - D) * x;
      if (delta === 0 || Math.abs(delta) > 40) continue;
      R = rng.bool() ? [xt(D), kt(delta)] : [grp(D, 1, E), kt(delta - D * E)].filter((it) => it.c !== 0);
      if (R.length === 1 && !R[0].g && R[0].a === 0) continue;
      if (R.every((it) => !it.g) && R.length === 2 && R[1].c === 0) continue;
    } else {
      const t = kind === 'ninguna' ? rng.intNZ(-6, 6) : 0;
      const delta = beta + t;
      if (delta === 0) continue;
      if (rng.bool()) {
        R = [xt(A), kt(delta)];
      } else {
        if (E === B && C === 0) continue;
        const F0 = delta - A * E;
        if (F0 === 0) continue;
        R = [grp(A, 1, E), kt(F0)];
        if (E === B && F0 === C) continue;
      }
    }
    break;
  }
  const lp = prepSteps(L, R);
  const alpha = lp.lp.a - lp.rp.a;
  const n = lp.rp.b - lp.lp.b;
  const steps = lp.steps.slice();
  let correct = 0;
  if (kind === 'una') {
    steps.push(
      ...solveItems(L, R, x0).slice(lp.steps.length),
      step(r`Al reducir, las $x$ **no** se cancelan: queda una ecuación $${fmt.coef(alpha, 'x')} = ${n}$ con una única solución, $x = ${fmt.num(x0)}$.`),
    );
    correct = 0;
  } else if (kind === 'ninguna') {
    steps.push(
      step(
        r`Reúne los términos: las $x$ tienen el mismo coeficiente, así que al restarlas **desaparecen**. Pasa los números a la derecha.`,
        `0 = ${n}`,
        { prompt: r`Al reducir y pasar las $x$ a la izquierda y los números a la derecha, ¿qué número queda del lado derecho?`, answer: ans.num(n) },
      ),
      step(r`Queda $0 = ${n}$, que es **falso** para cualquier $x$: la ecuación no tiene solución.`),
    );
    correct = 1;
  } else {
    steps.push(
      step(
        r`Reúne los términos: las $x$ se cancelan y los números también.`,
        `0 = 0`,
        { prompt: r`Al reducir y pasar las $x$ a la izquierda y los números a la derecha, ¿qué número queda del lado derecho?`, answer: ans.num(0) },
      ),
      step(r`Queda $0 = 0$, que es **verdadero** para cualquier $x$: los dos lados son la misma expresión escrita de otra forma, y todo número real es solución.`),
    );
    correct = 2;
  }

  return {
    variant: 'clasificar',
    statement: r`Reduce los dos lados de la ecuación $${sideTex(L)} = ${sideTex(R)}$ y decide cuántas soluciones tiene.`,
    answer: ans.choice(
      [
        r`Tiene una única solución`,
        r`No tiene solución`,
        r`Tiene infinitas soluciones: todo número real la cumple`,
        r`Tiene exactamente dos soluciones`,
      ],
      correct,
      { fixedOrder: true },
    ),
    seconds: 80,
    hints: [
      r`Distribuye y reduce cada lado hasta que se vea de la forma $ax + b$. Compara los coeficientes de $x$ de los dos lados.`,
      r`Si las $x$ desaparecen, mira qué queda: una igualdad verdadera (todos los reales) o falsa (ninguna solución).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/lineales',

  lesson: {
    intro: r`Resolver una ecuación lineal es encontrar el número que, al ponerlo en lugar de $x$, hace verdadera la igualdad. La idea central es mantener el equilibrio: todo lo que haces en un lado lo haces también en el otro, hasta dejar la $x$ sola. Si hay paréntesis se distribuyen primero, y si hay fracciones se multiplica todo por el mínimo común múltiplo de los denominadores.`,

    visual: {
      text: r`Cada lado de la ecuación puede verse como una recta. En la primera figura, el lado izquierdo de $\azul{2x + 1} = \naranja{x + 4}$ es la recta \azul{azul} y el lado derecho es la recta \naranja{naranja}. La ecuación pregunta: ¿para qué $x$ valen lo mismo? Eso ocurre donde las rectas se cruzan (punto rojo), y la línea \verde{verde} punteada baja hasta el valor de $x$: la solución es $\verde{x = 3}$.

La segunda figura muestra el mismo trabajo en papel: cada renglón es una ecuación **equivalente** (tiene la misma solución) y a la derecha dice qué operación, hecha en ambos lados, llevó de un renglón al siguiente.`,
      figures: [
        {
          figure: graph({
            x: [-3, 6],
            y: [-4, 12],
            fns: [
              { expr: '2x + 1', color: 'azul', label: r`y = 2x + 1` },
              { expr: 'x + 4', color: 'naranja', label: r`y = x + 4` },
            ],
            vlines: [{ at: 3, color: 'verde', dashed: true, label: r`x = 3` }],
            points: [{ x: 3, y: 7, color: 'rojo', label: r`(3, 7)` }],
            alt: `Dos rectas, una azul de pendiente dos y otra naranja de pendiente uno, que se cruzan en el punto tres coma siete. Una línea vertical verde punteada marca x igual a tres.`,
          }),
          caption: r`Las rectas \azul{$2x + 1$} y \naranja{$x + 4$} valen lo mismo cuando $x = 3$: ambas dan $7$.`,
        },
        {
          figure: table({
            headers: [r`Ecuación`, r`Qué se hizo en ambos lados`],
            rows: [
              [r`$\azul{2x + 1} = \naranja{x + 4}$`, r`Ecuación original`],
              [r`$x + 1 = 4$`, r`Restar \rojo{$x$}`],
              [r`$x = 3$`, r`Restar \rojo{$1$}`],
              [r`$2(3) + 1 = 7 \quad \text{y} \quad 3 + 4 = 7$`, r`Comprobar en la ecuación original`],
            ],
            alt: `Tabla de cuatro renglones: la ecuación original dos x más uno igual a x más cuatro, luego x más uno igual a cuatro tras restar x, luego x igual a tres tras restar uno, y la comprobación en la que ambos lados valen siete.`,
          }),
          caption: r`Cada renglón es equivalente al anterior; el último despeja la $x$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una balanza en equilibrio. Si pones algo en un plato, tienes que poner lo mismo en el otro, y la balanza sigue equilibrada. Una ecuación funciona igual, y resolverla es dejar a la incógnita sola en uno de los platos. ' +
        'Primero limpia: si hay paréntesis, reparte el número de afuera entre cada término de adentro, con mucho cuidado con los signos. Si hay fracciones, multiplica toda la ecuación por el mínimo común múltiplo de los denominadores, y las fracciones desaparecen. ' +
        'Después junta las equis en un lado y los números en el otro, usando siempre la operación contraria: lo que suma, se resta; lo que multiplica, se divide. ' +
        'Por último, divide entre el número que acompaña a la equis. Y no te quedes ahí: sustituye tu resultado en la ecuación original y comprueba que los dos lados valen lo mismo. ' +
        'A veces las equis se cancelan solas. Si lo que queda es falso, no hay solución. Si lo que queda es verdadero, cualquier número sirve.',
      mnemonic: 'Lo que haces de un lado, lo haces del otro: la balanza siempre en equilibrio.',
      selfTalk: '¿Cómo le explicarías a alguien por qué, al restar el mismo número en los dos lados de una ecuación, la solución no cambia?',
    },

    reading: {
      text: r`**Definición.** Una ecuación lineal en una variable es una ecuación que se puede escribir como $ax + b = 0$ con $a \neq 0$. Su **solución** es el número que la satisface; cuando $a \neq 0$ es único: $x = -\frac{b}{a}$. Dos ecuaciones son **equivalentes** si tienen las mismas soluciones.

**Operaciones que producen ecuaciones equivalentes.** Sumar o restar la misma expresión en ambos lados; multiplicar o dividir ambos lados por el mismo número distinto de cero; aplicar la propiedad distributiva $a(b + c) = ab + ac$ y reducir términos semejantes.

**Procedimiento.**

1. Elimina las fracciones multiplicando **todos** los términos por el mínimo común múltiplo de los denominadores.
2. Quita los paréntesis con la propiedad distributiva y reduce los términos semejantes de cada lado.
3. Reúne los términos con $x$ en un lado y los constantes en el otro.
4. Divide ambos lados entre el coeficiente de $x$.
5. Comprueba sustituyendo en la ecuación original.

**Notas.**

- Si al reducir desaparecen las $x$ y queda una igualdad **falsa** (por ejemplo $0 = 5$), la ecuación no tiene solución: $\emptyset$.
- Si queda una igualdad **verdadera** ($0 = 0$), todo número real es solución.
- Una ecuación lineal nunca tiene exactamente dos soluciones: tiene una, ninguna o infinitas.`,
      terms: [
        { term: 'Ecuación equivalente', def: r`Ecuación con exactamente las mismas soluciones que otra; se obtiene haciendo la misma operación válida en ambos lados.` },
        { term: 'Mínimo común múltiplo', def: r`Menor número positivo que es múltiplo de todos los denominadores; se usa para eliminar fracciones.` },
        { term: 'Propiedad distributiva', def: r`$a(b + c) = ab + ac$: el número de afuera multiplica a cada término del paréntesis.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve a mano $mx + b = c$ con los valores que muestran los deslizadores, y **predice** el resultado antes de mirar la lectura: ¿cuánto vale $x$? Después comprueba con la figura: la recta \azul{azul} es $mx + b$, la \naranja{naranja} es $c$, y su cruce marca la solución. Haz tres experimentos: 1) sube $c$ y observa hacia dónde se mueve la solución; 2) cambia $m$ a 1 y a 4 con $b$ y $c$ fijos: ¿por qué la solución se acerca a $0$? 3) busca valores de $b$ y $c$ para que la solución sea exactamente $x = -2$ y escribe la ecuación que lograste.`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 1, max: 4, step: 1, value: 2 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 1 },
          { name: 'c', label: 'c', min: -4, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-10, 10],
          fns: [
            { expr: 'm*x + b', color: 'azul' },
            { expr: 'c', color: 'naranja' },
          ],
          vlines: [{ at: '(c - b)/m', color: 'verde', dashed: true }],
          points: [{ x: '(c - b)/m', y: 'c', color: 'rojo' }],
          alt: `Una recta azul de pendiente m y una recta horizontal naranja a la altura c, que se cruzan en un punto rojo; una línea vertical verde punteada baja hasta la solución en el eje x.`,
        }),
        readouts: [
          { label: r`Solución $x = \frac{c - b}{m}$`, expr: '(c - b)/m', decimals: 2 },
          { label: r`Valor de ambos lados en la solución`, expr: 'c', decimals: 0 },
        ],
        prompt: r`La recta \azul{$y = mx + b$} es el lado izquierdo y la recta \naranja{$y = c$} es el derecho de $mx + b = c$. La solución es la coordenada $x$ del cruce.`,
      },
    },

    formulas: [
      r`ax + b = c \;\Longrightarrow\; x = \frac{c - b}{a} \quad (a \neq 0)`,
      r`a(b + c) = ab + ac`,
      r`\text{Con fracciones: multiplica todos los términos por el mcm de los denominadores.}`,
    ],

    mistakes: [
      {
        wrong: r`$2(x + 3) = 2x + 3$`,
        right: r`$2(x + 3) = 2x + 6$`,
        why: r`El número de afuera debe multiplicar a **todos** los términos del paréntesis, no solo al primero. Dibuja una flecha desde el número hacia cada término.`,
      },
      {
        wrong: r`$x + 5 = 8 \;\Rightarrow\; x = 8 + 5$`,
        right: r`$x + 5 = 8 \;\Rightarrow\; x = 8 - 5 = 3$`,
        why: r`Al pasar un término al otro lado se usa la operación contraria: si suma, se resta. Piensa en restar $5$ **en ambos lados**.`,
      },
      {
        wrong: r`$\frac{x}{2} + 3 = 5 \;\Rightarrow\; x + 3 = 10$`,
        right: r`$\frac{x}{2} + 3 = 5 \;\Rightarrow\; x + 6 = 10$`,
        why: r`Al multiplicar por $2$ hay que multiplicar **todos** los términos, también el $3$ y el $5$. Si se te olvida uno, cambias la ecuación.`,
      },
    ],

    realWorld: r`Comparar dos planes de telefonía, saber cuándo dos oportunidades cuestan lo mismo o hallar el punto de equilibrio de un negocio son ecuaciones lineales: se iguala el costo de un plan con el del otro y se despeja.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['ambos-lados', 'parentesis', 'fracciones'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'parentesis':
        return parentesis(rng, level);
      case 'fracciones':
        return fracciones(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      default:
        return ambosLados(rng, level);
    }
  },
});
