/**
 * División larga de polinomios: cociente y residuo.
 */
import { defineTopic, r, table, gcd, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { longDivisionSteps, answerFor, oraclesFor } from './_polinomiales-b';

const VARIANTS = ['divisor-lineal', 'divisor-cuadratico', 'terminos-faltantes'] as const;
type Variant = (typeof VARIANTS)[number];

function statement(P: Poly, D: Poly): string {
  return r`Divide $${P.toLatex()}$ entre $${D.toLatex()}$ con división larga. Escribe el cociente $q(x)$ y el residuo $R(x)$ (si la división es exacta, el residuo es $0$).`;
}

function maxAbs(P: Poly): number {
  return Math.max(...P.coefNums().map((c) => Math.abs(c)));
}

function finish(rng: Rng, P: Poly, D: Poly, level: Level, variant: Variant, hints: string[], missing = false): Problem {
  const { q, r: rem } = P.divmod(D);
  const { steps } = longDivisionSteps(P, D, { missing });
  return {
    variant,
    statement: statement(P, D),
    answer: answerFor(q, rem),
    oracle: oraclesFor(P, D, q, rem),
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: divisor lineal                                                 */
/* -------------------------------------------------------------------------- */

function lineal(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    let D: Poly;
    if (level < 3) {
      const c = rng.intNZ(level === 1 ? 1 : -5, 5);
      D = Poly.of(1, -c);
    } else {
      const p = rng.pick([2, 3]);
      const s = rng.intNZ(-5, 5);
      if (gcd(p, Math.abs(s)) !== 1) continue;
      D = Poly.of(p, s);
    }
    const dq = level === 2 ? rng.pick([2, 3]) : 2;
    const qc: number[] = [];
    for (let k = dq; k >= 0; k--) qc.push(k === dq ? (level === 1 ? rng.int(1, 3) : rng.intNZ(-3, 3)) : rng.intNZ(-5, 5));
    const rem = level === 1 ? (rng.bool(0.5) ? 0 : rng.intNZ(-6, 6)) : rng.intNZ(-9, 9);
    const q = Poly.of(...qc);
    const P = D.mul(q).add(rem);
    if (maxAbs(P) > 45) continue;
    return finish(rng, P, D, level, 'divisor-lineal', [
      r`Divide solo los primeros términos: ¿por cuánto hay que multiplicar el primer término de $${D.toLatex()}$ para obtener el primer término del dividendo?`,
      r`Al restar, cambia el signo de **todos** los términos del producto. Sigue hasta que lo que quede tenga grado menor que $1$.`,
    ]);
  }
  throw new Error('division-larga: no se pudo generar (lineal)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: divisor cuadrático                                             */
/* -------------------------------------------------------------------------- */

function cuadratico(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = level === 3 ? rng.pick([2, 3]) : 1;
    const b = rng.int(-3, 3);
    const c0 = rng.intNZ(-5, 5);
    const D = Poly.of(a, b, c0);
    if (a > 1 && gcd(gcd(a, Math.abs(b)), Math.abs(c0)) !== 1) continue;
    const dq = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : 2;
    const qc: number[] = [];
    for (let k = dq; k >= 0; k--) qc.push(k === dq ? (level === 1 ? rng.int(1, 3) : rng.intNZ(-3, 3)) : rng.intNZ(-4, 4));
    const q = Poly.of(...qc);
    let rem = Poly.constant(0);
    if (!(level === 1 && rng.bool(0.5))) {
      const ra = rng.int(-5, 5);
      const rb = rng.int(-6, 6);
      rem = Poly.of(ra, rb);
      if (rem.isZero()) continue;
    }
    const P = D.mul(q).add(rem);
    if (maxAbs(P) > 45) continue;
    return finish(rng, P, D, level, 'divisor-cuadratico', [
      r`Empieza dividiendo $${Poly.monomial(P.lead, P.degree).toLatex()}$ entre $${Poly.monomial(D.lead, 2).toLatex()}$. Multiplica el resultado por **todo** el divisor, no solo por su primer término.`,
      r`Detente cuando lo que queda tenga grado menor que $2$: ese será el residuo, y puede tener un término en $x$.`,
    ]);
  }
  throw new Error('division-larga: no se pudo generar (cuadrático)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dividendos con términos faltantes                              */
/* -------------------------------------------------------------------------- */

function faltantes(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const n = level === 1 ? 3 : level === 2 ? rng.pick([3, 4]) : 4;
    const lead = level === 1 ? 1 : rng.pick([1, 1, 2, 3, -1]);
    const interior: number[] = [];
    for (let e = 1; e <= n - 1; e++) interior.push(e);
    const nGaps = n === 3 ? 1 : rng.pick([1, 2]);
    const gaps = new Set(rng.pickN(interior, nGaps));
    const coefs: number[] = [lead];
    for (let e = n - 1; e >= 1; e--) coefs.push(gaps.has(e) ? 0 : rng.intNZ(-6, 6));
    coefs.push(level === 1 && rng.bool(0.6) ? rng.intNZ(-8, 8) : rng.intNZ(-9, 9));
    const P = Poly.of(...coefs);
    let D: Poly;
    if (level === 3 && rng.bool(0.6)) D = Poly.of(1, rng.int(-2, 2), rng.intNZ(-4, 4));
    else D = Poly.of(1, -rng.intNZ(level === 1 ? 1 : -3, 3));
    if (P.degree !== n) continue;
    const { q } = P.divmod(D);
    if (q.degree < 1 || maxAbs(P.divmod(D).r) > 60) continue;
    return finish(
      rng,
      P,
      D,
      level,
      'terminos-faltantes',
      [
        r`En el dividendo faltan potencias de $x$: al escribirlo, reserva su lugar con coeficiente cero para que cada término quede en su columna.`,
        r`Dividir los primeros términos, multiplicar por todo el divisor y restar: repite hasta que lo que quede tenga grado menor que el del divisor.`,
      ],
      true,
    );
  }
  throw new Error('division-larga: no se pudo generar (faltantes)');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/division-larga',

  lesson: {
    intro: r`Dividir polinomios funciona igual que la división larga de números: vas repitiendo «divide, multiplica, resta» hasta que lo que sobra es demasiado pequeño para seguir. El resultado es un **cociente** y un **residuo** que cumplen $P(x) = D(x)\,q(x) + R(x)$. Sirve para descomponer expresiones, comprobar factores y, más adelante, hallar asíntotas.`,

    visual: {
      text: r`La primera tabla resuelve $(2x^{3} - 3x^{2} - 8x + 7) \div (x - 2)$ y cada fila es una vuelta del ciclo. Los términos del \azul{cociente} van saliendo en la tercera columna: \azul{$2x^{2}$}, \azul{$x$} y \azul{$-6$}. En cada fila divides el primer término de lo que queda entre $x$, multiplicas por **todo** el divisor y restas; el resultado de la resta es lo que queda para la siguiente fila.

Cuando lo que queda tiene grado menor que el divisor (aquí, un número), te detienes: ese es el \rojo{residuo}, $-5$. La segunda tabla compara con una división de números para que veas que es la misma idea: dividendo $=$ divisor $\times$ cociente $+$ residuo.`,
      figures: [
        {
          figure: table({
            headers: [r`Paso`, r`Divide`, r`Término del cociente`, r`Multiplica por el divisor`, r`Resta: lo que queda`],
            rows: [
              [r`1`, r`$\frac{2x^{3}}{x}$`, r`\azul{$2x^{2}$}`, r`$2x^{2}(x-2) = 2x^{3} - 4x^{2}$`, r`$x^{2} - 8x + 7$`],
              [r`2`, r`$\frac{x^{2}}{x}$`, r`\azul{$x$}`, r`$x(x-2) = x^{2} - 2x$`, r`$-6x + 7$`],
              [r`3`, r`$\frac{-6x}{x}$`, r`\azul{$-6$}`, r`$-6(x-2) = -6x + 12$`, r`\rojo{$-5$}`],
            ],
            alt: `Tabla de tres pasos de la división de dos x al cubo menos tres x al cuadrado menos ocho x más siete entre x menos dos. Los términos del cociente son dos x al cuadrado, x y menos seis, y el residuo es menos cinco.`,
          }),
          caption: r`Cociente \azul{$2x^{2} + x - 6$}, residuo \rojo{$-5$}. Cada fila: divide, multiplica, resta.`,
        },
        {
          figure: table({
            headers: [r`Con números`, r`Con polinomios`],
            rows: [
              [r`$17 \div 5$`, r`$P(x) \div D(x)$`],
              [r`cociente \azul{$3$}, residuo \rojo{$2$}`, r`cociente \azul{$q(x)$}, residuo \rojo{$R(x)$}`],
              [r`$17 = 5 \cdot \azul{3} + \rojo{2}$`, r`$P(x) = D(x)\cdot\azul{q(x)} + \rojo{R(x)}$`],
              [r`el residuo $2$ es menor que $5$`, r`el grado de $R$ es menor que el grado de $D$`],
            ],
            alt: `Tabla que compara la división de números, diecisiete entre cinco con cociente tres y residuo dos, con la división de polinomios, donde el dividendo es el divisor por el cociente más el residuo.`,
          }),
          caption: r`Misma estructura: dividendo $=$ divisor $\cdot$ cociente $+$ residuo, con residuo «más pequeño» que el divisor.`,
        },
      ],
    },

    auditory: {
      script:
        'Recuerda cómo dividías números en la primaria: dividir, multiplicar, restar y bajar la siguiente cifra. Con polinomios haces exactamente lo mismo, pero en lugar de cifras trabajas con términos. ' +
        'Primero ordena todo de mayor a menor potencia. Si falta alguna potencia, deja su lugar vacío con un coeficiente cero. ' +
        'Luego mira solo el primer término del dividendo y el primer término del divisor, y pregúntate: ¿por cuánto tengo que multiplicar el divisor para igualar ese primer término? Esa respuesta es el primer término del cociente. ' +
        'Multiplícala por todo el divisor y réstala. Ojo: restar significa cambiar el signo de cada término. ' +
        'Con lo que sobra, repite. Te detienes cuando lo que sobra tiene menor grado que el divisor. Eso que sobra es el residuo. ' +
        'Para comprobar, multiplica el divisor por el cociente y suma el residuo: debe darte el dividendo original.',
      mnemonic: 'Divide, multiplica, resta: y vuelta a empezar.',
      selfTalk: 'Explica en voz alta por qué la división larga de polinomios se detiene cuando el residuo tiene grado menor que el divisor.',
    },

    reading: {
      text: r`**Definición (algoritmo de la división).** Si $P(x)$ y $D(x)$ son polinomios con $D(x) \neq 0$, existen polinomios únicos $q(x)$ (cociente) y $R(x)$ (residuo) tales que
$$P(x) = D(x)\,q(x) + R(x),$$
donde $R(x) = 0$ o el grado de $R$ es menor que el grado de $D$. Equivalentemente, $\dfrac{P(x)}{D(x)} = q(x) + \dfrac{R(x)}{D(x)}$ para los $x$ con $D(x) \neq 0$.

**Procedimiento.**

1. Ordena dividendo y divisor de mayor a menor grado; si falta una potencia en el dividendo, reserva su lugar con coeficiente $0$.
2. Divide el primer término del dividendo entre el primer término del divisor: es el siguiente término del cociente.
3. Multiplica ese término por **todo** el divisor y resta el producto del dividendo (cambia el signo de cada término).
4. Con lo que queda como nuevo dividendo, repite desde el paso 2.
5. Detente cuando lo que queda sea $0$ o tenga grado menor que el de $D$: es el residuo.

**Notas.**

- Si $R(x) = 0$, la división es exacta y $D(x)$ es un factor de $P(x)$.
- El grado del cociente es el grado de $P$ menos el grado de $D$.
- Comprueba siempre: $D(x)\,q(x) + R(x)$ debe dar $P(x)$.`,
      terms: [
        { term: 'Dividendo', def: r`El polinomio $P(x)$ que se divide.` },
        { term: 'Divisor', def: r`El polinomio $D(x)$ entre el que se divide (distinto de cero).` },
        { term: 'Cociente y residuo', def: r`Polinomios $q(x)$ y $R(x)$ con $P = D\,q + R$ y grado de $R$ menor que el de $D$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con lápiz y papel: 1) Divide $x^{3} - 8$ entre $x - 2$, reservando lugar para las potencias que faltan, y anota cada fila (divide, multiplica, resta). 2) Comprueba: multiplica $(x-2)$ por tu cociente. ¿Recuperas $x^{3} - 8$? 3) Ahora **construye tu propio ejercicio al revés**: elige un divisor y un cociente, multiplícalos y suma un residuo pequeño. Dale ese resultado a alguien (o a ti mismo mañana) para que lo divida entre tu divisor. ¿Qué pasa con el residuo si no sumas nada?`,
    },

    formulas: [
      r`P(x) = D(x)\,q(x) + R(x), \qquad \operatorname{grado} R < \operatorname{grado} D`,
      r`\dfrac{P(x)}{D(x)} = q(x) + \dfrac{R(x)}{D(x)}`,
    ],

    mistakes: [
      {
        wrong: r`$(-3x^{2}) - (-4x^{2}) = -7x^{2}$`,
        right: r`$-3x^{2} + 4x^{2} = x^{2}$`,
        why: r`Restar un término negativo equivale a sumarlo. Al restar el producto, cambia el signo de **cada** término y luego suma: escribe el producto entre paréntesis para no olvidarlo.`,
      },
      {
        wrong: r`En $x^{3} - 8$ dividir sin dejar lugar para $x^{2}$ y $x$, y restar los términos en la columna equivocada.`,
        right: r`Alinear por potencias: tratar $x^{3} - 8$ como si tuviera $x^{2}$ y $x$ con coeficiente cero.`,
        why: r`Si no reservas el lugar, términos de distinta potencia terminan restándose entre sí. Los coeficientes cero mantienen cada potencia en su columna.`,
      },
      {
        wrong: r`Seguir dividiendo $-5$ entre $x - 2$ para «bajar» más términos.`,
        right: r`Detenerse: el residuo es $-5$ porque su grado ($0$) es menor que el de $x - 2$ ($1$).`,
        why: r`Solo se divide mientras el grado de lo que queda sea **al menos** el del divisor. Si no, ya es el residuo.`,
      },
    ],

    realWorld: r`Dividir polinomios es la base para simplificar expresiones racionales y para hallar asíntotas oblicuas de funciones racionales. En ingeniería se usa para descomponer funciones de transferencia en sumandos más simples.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['divisor-lineal', 'divisor-cuadratico', 'terminos-faltantes'] : [...VARIANTS]);
    switch (v) {
      case 'divisor-cuadratico':
        return cuadratico(rng, level);
      case 'terminos-faltantes':
        return faltantes(rng, level);
      default:
        return lineal(rng, level);
    }
  },
});
