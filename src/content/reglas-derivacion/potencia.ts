/**
 * Regla de la potencia: derivar x^n con exponentes enteros, negativos y fraccionarios.
 * (Sin múltiplos ni sumas: eso es el tema siguiente, «suma-multiplo».)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { POS_DOMAIN, dList, powEx, powTex, pt, sumEx, sumRadTex, sumTex, termRadEx, termRadTex, type PT } from './_reglas-a';

const VARIANTS = ['derivar', 'reescribir', 'en-un-punto', 'encontrar-error'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Exponentes por nivel                                                       */
/* -------------------------------------------------------------------------- */

/** Exponente para «derivar»: nivel 1 enteros; 2 negativos y fracciones sencillas; 3 fracciones negativas o impropias. */
function pickExponent(rng: Rng, level: Level): Frac {
  if (level === 1) return f(rng.int(2, 9));
  if (level === 2) {
    const k = rng.int(1, 10);
    if (k <= 4) return f(-rng.int(1, 8));
    if (k <= 8) return rng.pick([f(1, 2), f(3, 2), f(5, 2), f(1, 3), f(2, 3), f(4, 3), f(5, 3), f(1, 4), f(3, 4)]);
    return f(rng.int(10, 14));
  }
  return rng.pick([
    f(-1, 2), f(-3, 2), f(-5, 2), f(-1, 3), f(-2, 3), f(-4, 3), f(-5, 3), f(-1, 4), f(-3, 4), f(-5, 4),
    f(7, 2), f(7, 3), f(8, 3), f(5, 4), f(7, 4), f(9, 4), f(11, 3),
  ]);
}

/** Exponente para «reescribir» (se escribirá con radicales o fracciones, de modo que no sea entero positivo). */
function pickRadExponent(rng: Rng, level: Level): Frac {
  if (level === 1) return rng.pick([f(1, 2), f(-1), f(-2), f(-3), f(-4), f(-5)]);
  if (level === 2) return rng.pick([f(1, 3), f(1, 4), f(2, 3), f(3, 4), f(-1, 2), f(-6), f(-7), f(3, 2), f(2, 5), f(-8)]);
  return rng.pick([f(-2, 3), f(-3, 4), f(-3, 2), f(5, 2), f(4, 3), f(-5, 3), f(7, 3), f(-4, 5), f(5, 3), f(-5, 2), f(3, 5)]);
}

const dom = (p: Frac) => (p.isInt() ? undefined : POS_DOMAIN);

/* -------------------------------------------------------------------------- */
/*  Pasos comunes                                                              */
/* -------------------------------------------------------------------------- */

/** Pasos «aplica la regla de la potencia» para f(x) = x^p; devuelve la derivada también. */
function ruleSteps(p: Frac): { steps: ReturnType<typeof step>[]; d: PT[] } {
  const d = dList([pt(1, p)]);
  const pT = p.toLatex();
  const q = p.sub(1);
  const negNote = p.sign() < 0 && p.isInt() ? r` Cuidado: restar 1 a un exponente negativo lo hace «más negativo»: $${pT} - 1 = ${q.toLatex()}$.` : '';
  return {
    d,
    steps: [
      step(r`Es una potencia de $x$ con exponente $n = ${pT}$. La regla de la potencia dice que se baja el exponente multiplicando y se le resta 1.`, r`\frac{d}{dx}\,x^{n} = n\,x^{n-1}`),
      step(
        r`Sustituye $n = ${pT}$ y calcula el nuevo exponente.${negNote}`,
        r`f'(x) = ${fmt.paren(p)}\,x^{${pT}-1} = ${fmt.paren(p)}\,${powTex(q)}`,
        { prompt: r`¿Cuánto vale el nuevo exponente, $${pT} - 1$?`, answer: ans.frac(q) },
      ),
      step(r`Escribe el resultado final, sin coeficientes 1 ni exponentes 1 de sobra.`, r`f'(x) = ${sumTex(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: derivar x^p                                                    */
/* -------------------------------------------------------------------------- */

function derivar(rng: Rng, level: Level): Problem {
  const p = pickExponent(rng, level);
  const { steps, d } = ruleSteps(p);
  const lead = rng.pick(['Deriva', 'Calcula la derivada de', 'Encuentra $f\'(x)$ si']);
  const statement =
    lead === 'Deriva'
      ? r`Deriva $f(x) = ${powTex(p)}$.`
      : lead === 'Encuentra $f\'(x)$ si'
        ? r`Encuentra $f'(x)$ si $f(x) = ${powTex(p)}$.`
        : r`Calcula la derivada de $f(x) = ${powTex(p)}$.`;
  return {
    variant: 'derivar',
    statement,
    answer: ans.expr(sumEx(d), { domain: dom(p) }),
    oracle: { kind: 'derivative', f: powEx(p) },
    seconds: level === 1 ? 30 : level === 2 ? 50 : 75,
    hints: [
      r`Usa $\frac{d}{dx}x^{n} = n\,x^{n-1}$: el exponente baja a multiplicar y el nuevo exponente es una unidad menor.`,
      p.isInt() ? r`Cuida el signo del nuevo exponente: $n - 1$ se calcula con el signo de $n$.` : r`Para restar 1 a una fracción, escribe $1$ con el mismo denominador. En la respuesta escribe los exponentes fraccionarios entre paréntesis, por ejemplo x^(1/2).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reescribir radicales y fracciones como potencias               */
/* -------------------------------------------------------------------------- */

function reescribir(rng: Rng, level: Level): Problem {
  const p = pickRadExponent(rng, level);
  const shown = termRadTex(f(1), p);
  const d = dList([pt(1, p)]);
  const q = p.sub(1);
  const pT = p.toLatex();
  return {
    variant: 'reescribir',
    statement: r`Deriva $f(x) = ${shown}$.`,
    answer: ans.expr(sumEx(d), { domain: dom(p) }),
    oracle: { kind: 'derivative', f: termRadEx(f(1), p) },
    seconds: level === 1 ? 45 : level === 2 ? 70 : 95,
    hints: [
      r`La regla de la potencia solo sabe derivar $x^{n}$. Primero reescribe $f$ con exponentes: $\frac{1}{x^{k}} = x^{-k}$ y $\sqrt[n]{x^{m}} = x^{m/n}$.`,
      r`Con el exponente ya a la vista, baja el exponente multiplicando y réstale 1 al exponente.`,
    ],
    solution: [
      step(
        r`Reescribe la función como una potencia de $x$: una fracción $\frac{1}{x^{k}}$ equivale a $x^{-k}$ y una raíz $\sqrt[n]{x^{m}}$ equivale a $x^{m/n}$.`,
        r`f(x) = ${shown} = ${powTex(p)}`,
        { prompt: r`¿Cuál es el exponente de $x$ al escribir $f$ como potencia?`, answer: ans.frac(p) },
      ),
      step(
        r`Aplica la regla de la potencia con $n = ${pT}$: multiplica por el exponente y réstale 1.`,
        r`f'(x) = ${fmt.paren(p)}\,x^{${pT}-1} = ${fmt.paren(p)}\,${powTex(q)}`,
        { prompt: r`¿Cuánto vale el nuevo exponente, $${pT} - 1$?`, answer: ans.frac(q) },
      ),
      step(r`Simplifica el coeficiente y el exponente.`, r`f'(x) = ${sumTex(d)}`),
      step(r`Si quieres, vuelve a la forma de radical o de fracción (es la misma respuesta).`, r`f'(x) = ${sumRadTex(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  let p: Frac;
  let a: number;
  if (level === 1) {
    p = f(rng.int(2, 6));
    a = rng.int(2, 5);
  } else if (level === 2) {
    p = rng.pick([f(3), f(4), f(5), f(6), f(7), f(-1), f(-2), f(-3), f(-4)]);
    a = rng.intNZ(-3, 3, [1, -1]);
  } else {
    // a = b^n para que a^(p-1) = b^(m-n) sea exacto
    const n = rng.pick([2, 2, 3, 4]);
    const b = n === 2 ? rng.pick([2, 3, 4, 5]) : n === 3 ? rng.pick([2, 3]) : rng.pick([2, 3]);
    let m = rng.pick([1, 3, 5, -1, -3, 7]);
    if (m % n === 0) m = 1;
    p = f(m, n);
    a = b ** n;
  }
  const A = f(a);
  // f'(a) = p · a^(p-1); si p es fraccionario, a = b^n y a^(p-1) = b^(m-n)
  const q = p.sub(1);
  let power: Frac;
  let rootNote = '';
  if (p.isInt()) {
    power = A.pow(q.n);
  } else {
    const b = Math.round(Math.pow(a, 1 / p.d));
    power = f(b).pow(p.n - p.d);
    rootNote = r` (un exponente fraccionario es una raíz: $a^{m/n} = \sqrt[n]{a^{m}}$)`;
  }
  const value = p.mul(power);
  const dExpr = toExpr(diff(powEx(p), 'x'));
  const pT = p.toLatex();
  const qT = q.toLatex();
  const lead = rng.pick(['Si', 'Sea']);
  const statement =
    lead === 'Si'
      ? r`Si $f(x) = ${powTex(p)}$, calcula $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`
      : r`Sea $f(x) = ${powTex(p)}$. Halla el valor de $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`;
  return {
    variant: 'en-un-punto',
    statement,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: dExpr, at: { x: a } },
    seconds: level === 1 ? 45 : level === 2 ? 75 : 110,
    hints: [
      r`Primero encuentra la derivada $f'(x)$ con la regla de la potencia; después sustituye $x = ${a}$.`,
      r`Un exponente negativo invierte la base ($a^{-k} = \frac{1}{a^{k}}$) y uno fraccionario es una raíz.`,
    ],
    solution: q.equals(1)
      ? [
          step(
            r`Deriva con la regla de la potencia: baja el exponente $${pT}$ y réstale 1.`,
            r`f'(x) = ${fmt.paren(p)}\,x^{${pT}-1} = ${fmt.paren(p)}\,x`,
          ),
          step(r`Sustituye $x = ${a}$ en la derivada y multiplica.`, r`f'(${a}) = ${fmt.paren(p)}\cdot ${fmt.paren(a)} = ${fmt.num(value)}`),
        ]
      : [
          step(
            r`Deriva con la regla de la potencia: baja el exponente $${pT}$ y réstale 1.`,
            r`f'(x) = ${fmt.paren(p)}\,x^{${pT}-1} = ${fmt.paren(p)}\,${powTex(q)}`,
            { prompt: r`¿Cuál es el exponente de $x$ en $f'(x)$?`, answer: ans.frac(q) },
          ),
          step(r`Sustituye $x = ${a}$ en la derivada.`, r`f'(${a}) = ${fmt.paren(p)}\cdot ${fmt.paren(a)}^{${qT}}`),
          step(
            r`Calcula la potencia${rootNote}.`,
            r`${fmt.paren(a)}^{${qT}} = ${fmt.num(power)}`,
            { prompt: r`¿Cuánto vale $${fmt.paren(a)}^{${qT}}$?`, answer: ans.frac(power) },
          ),
          step(r`Multiplica por el coeficiente.`, r`f'(${a}) = ${fmt.paren(p)}\cdot ${fmt.paren(power)} = ${fmt.num(value)}`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: encontrar el error                                             */
/* -------------------------------------------------------------------------- */

function encontrarError(rng: Rng, level: Level): Problem {
  let p = pickExponent(rng, level);
  if (p.equals(-1)) p = f(-2);
  const kinds = ['sin-coef', 'suma-uno', 'no-resta', 'correcto'] as const;
  const kind = rng.pick(kinds);
  const good = pt(p, p.sub(1));
  const goodT = sumTex(dList([pt(1, p)]));
  const wrongTerm: PT =
    kind === 'sin-coef' ? pt(1, p.sub(1)) : kind === 'suma-uno' ? pt(p, p.add(1)) : kind === 'no-resta' ? pt(p, p) : good;
  const wrongT = sumTex([wrongTerm]);
  const options = [
    r`No multiplicó por el exponente: olvidó que el exponente baja como coeficiente.`,
    r`Sumó 1 al exponente en lugar de restarle 1.`,
    r`Multiplicó por el exponente, pero no le restó 1 al exponente.`,
    r`No cometió ningún error: la derivada es correcta.`,
  ];
  const pT = p.toLatex();
  const explain: Record<(typeof kinds)[number], string> = {
    'sin-coef': r`Falta multiplicar por el exponente $${pT}$: al bajarlo, queda como coeficiente.`,
    'suma-uno': r`El nuevo exponente debe ser $n - 1 = ${p.sub(1).toLatex()}$, pero ella calculó $n + 1 = ${p.add(1).toLatex()}$.`,
    'no-resta': r`El exponente debe bajar una unidad (de $${pT}$ a $${p.sub(1).toLatex()}$) y ella lo dejó igual.`,
    correcto: r`Coincide con el resultado correcto: no hay error.`,
  };
  return {
    variant: 'encontrar-error',
    statement: r`Una estudiante derivó $f(x) = ${powTex(p)}$ y escribió $f'(x) = ${wrongT}$. ¿Qué error cometió?`,
    answer: ans.choice(options, kinds.indexOf(kind)),
    seconds: 45,
    hints: [r`Deriva tú $f(x)$ con la regla $\frac{d}{dx}x^{n} = n\,x^{n-1}$ y compara el coeficiente y el exponente con los de ella.`],
    solution: [
      step(r`Calcula la derivada correcta con la regla de la potencia, con $n = ${pT}$.`, r`f'(x) = ${fmt.paren(p)}\,x^{${pT}-1} = ${goodT}`),
      step(r`Compara con lo que escribió la estudiante, $${wrongT}$. ${explain[kind]}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/potencia',

  lesson: {
    intro: r`La **regla de la potencia** da la derivada de $x^{n}$ al instante, sin calcular ningún límite: el exponente baja a multiplicar y el exponente nuevo es una unidad menor, $\frac{d}{dx}x^{n} = n\,x^{n-1}$. Sirve para exponentes enteros, negativos y fraccionarios; por eso también deriva fracciones como $\frac{1}{x^{3}}$ y raíces como $\sqrt{x}$ en cuanto las reescribes como potencias.`,

    visual: {
      text: r`Fíjate en el patrón de la tabla: el \azul{exponente} de $f$ se convierte en el \azul{coeficiente} de $f'$, y el exponente nuevo (en \naranja{naranja}) es una unidad menor. Vale igual para exponentes negativos y fraccionarios.

En la gráfica, la curva \azul{azul} es $f(x) = x^{3}$ y la \rojo{roja} es su derivada $f'(x) = 3x^{2}$. En $x = 1$ la tangente \verde{verde} de $f$ sube con pendiente $3$, y justo ahí la curva roja vale $3$: la altura de $f'$ es la pendiente de $f$.`,
      figures: [
        {
          figure: table({
            headers: [r`$f(x)$`, r`$f'(x)$`],
            rows: [
              [r`$x^{\azul{3}}$`, r`$\azul{3}\,x^{\naranja{2}}$`],
              [r`$x^{\azul{5}}$`, r`$\azul{5}\,x^{\naranja{4}}$`],
              [r`$x^{\azul{-2}}$`, r`$\azul{-2}\,x^{\naranja{-3}}$`],
              [r`$x^{\azul{\frac{1}{2}}}$`, r`$\azul{\frac{1}{2}}\,x^{\naranja{-\frac{1}{2}}}$`],
              [r`$x^{\azul{\frac{3}{2}}}$`, r`$\azul{\frac{3}{2}}\,x^{\naranja{\frac{1}{2}}}$`],
            ],
            alt: 'Tabla de patrones: cada potencia de x aparece junto a su derivada. El exponente de la función pasa a ser el coeficiente de la derivada y el nuevo exponente es una unidad menor.',
          }),
          caption: r`El exponente baja como \azul{coeficiente} y el nuevo exponente es \naranja{uno menos}.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-4, 10],
            fns: [
              { expr: 'x^3', color: 'azul', label: r`f(x) = x^{3}` },
              { expr: '3x^2', color: 'rojo', label: r`f'(x) = 3x^{2}` },
              { expr: '3(x - 1) + 1', color: 'verde', dashed: true },
            ],
            points: [
              { x: 1, y: 1, color: 'azul' },
              { x: 1, y: 3, color: 'rojo' },
            ],
            alt: 'Curva azul de x al cubo, curva roja de tres x al cuadrado y una recta verde punteada tangente a la azul en el punto uno coma uno. En equis igual a uno la curva roja pasa por el valor tres, que es la pendiente de la tangente.',
          }),
          caption: r`En $x = 1$ la tangente de $f$ tiene pendiente $3$, que es la altura de $f'$ en ese punto.`,
        },
      ],
    },

    auditory: {
      script:
        'La regla de la potencia es el atajo más usado de todo el cálculo. Sirve cuando tienes equis elevada a un número, el que sea. ' +
        'Funciona en dos movimientos. Primero, el exponente baja y se pone delante, multiplicando. Segundo, al exponente le restas uno. ' +
        'Por ejemplo, equis a la cinco: el cinco baja, y el exponente queda en cuatro. La derivada es cinco equis a la cuatro. ' +
        'Si el exponente es negativo, restas uno de todos modos: equis a la menos dos se convierte en menos dos por equis a la menos tres. Menos dos menos uno da menos tres, no menos uno. ' +
        'Y si tienes una raíz o una fracción, primero la reescribes como potencia: la raíz cuadrada de equis es equis a la un medio, y uno entre equis al cubo es equis a la menos tres. ' +
        'Después aplicas lo mismo. Baja el exponente, resta uno. Siempre igual.',
      mnemonic: 'Baja y resta: el exponente baja a multiplicar y luego le quitas uno.',
      selfTalk: '¿Cómo le explicarías en voz alta a un amigo qué hacer con una raíz cuadrada de equis antes de derivarla, y por qué el exponente nuevo es menos un medio?',
    },

    reading: {
      text: r`**Regla de la potencia.** Si $n$ es un número real (entero, negativo o fraccionario) y $x$ está en el dominio donde $x^{n}$ y $x^{n-1}$ están definidas, entonces

$$\frac{d}{dx}\,x^{n} = n\,x^{n-1}.$$

**Procedimiento.**

1. Escribe la función como una potencia de $x$. Usa $\frac{1}{x^{k}} = x^{-k}$ y $\sqrt[n]{x^{m}} = x^{m/n}$ cuando haga falta.
2. Multiplica por el exponente: ese número pasa a ser el coeficiente.
3. Réstale 1 al exponente (con su signo).
4. Simplifica: el exponente $1$ no se escribe y $x^{0} = 1$. Si quieres, vuelve a escribir con radicales o fracciones.

**Notas.**

- Con exponentes fraccionarios o negativos la derivada solo vale donde la expresión está definida: por ejemplo, $\frac{d}{dx}\sqrt{x} = \frac{1}{2\sqrt{x}}$ solo para $x > 0$.
- El exponente nuevo se calcula con su signo: $-3 - 1 = -4$.
- La regla es para $x$ elevada a un número constante. Una constante elevada a $x$, como $2^{x}$, se deriva de otra manera.
- Casos útiles: $\frac{d}{dx}x = 1$ y $\frac{d}{dx}\frac{1}{x} = -\frac{1}{x^{2}}$.`,
      terms: [
        { term: 'Regla de la potencia', def: r`Fórmula $\frac{d}{dx}x^{n} = n\,x^{n-1}$ para derivar potencias de $x$.` },
        { term: 'Exponente racional', def: r`Exponente fraccionario que equivale a una raíz: $x^{m/n} = \sqrt[n]{x^{m}}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $n$ y observa dos curvas: la azul es $x^{n}$ y la roja es su derivada, $n\,x^{n-1}$. Antes de cada cambio, **predice** cómo será la curva roja. Luego mueve $a$ y compara la pendiente de la tangente verde con la altura de la curva roja en $x = a$. Contesta: ¿qué pasa con la altura de la roja cuando $a = 0$? ¿Por qué tiene sentido que sea ahí donde la azul se aplana?`,
      explore: {
        params: [
          { name: 'n', label: 'n', min: 2, max: 4, step: 1, value: 3 },
          { name: 'a', label: 'a', min: -1.5, max: 1.5, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 2],
          y: [-14, 16],
          fns: [
            { expr: 'x^n', color: 'azul', label: r`x^{n}` },
            { expr: 'n*x^(n-1)', color: 'rojo', label: r`n\,x^{n-1}` },
            { expr: 'n*a^(n-1)*(x-a) + a^n', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'a', y: 'a^n', color: 'azul' },
            { x: 'a', y: 'n*a^(n-1)', color: 'rojo' },
          ],
          alt: 'Curva azul de x elevada a n, su derivada en rojo y la recta tangente verde en el punto de abscisa a. Un punto rojo marca la altura de la derivada en ese valor de a.',
        }),
        readouts: [
          { label: r`Pendiente de la tangente en $x = a$`, expr: 'n*a^(n-1)', decimals: 2 },
          { label: r`Valor de $f(a)$`, expr: 'a^n', decimals: 2 },
        ],
        prompt: r`Cambia $a$: la pendiente de la tangente \verde{verde} es siempre la altura del punto \rojo{rojo}. Cambia $n$ y vuelve a comprobarlo.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\,x^{n} = n\,x^{n-1}`,
      r`\frac{1}{x^{k}} = x^{-k}`,
      r`\sqrt[n]{x^{m}} = x^{m/n}`,
      r`\frac{d}{dx}\sqrt{x} = \frac{1}{2\sqrt{x}}`,
    ],

    mistakes: [
      {
        wrong: r`$\left(x^{-3}\right)' = -3x^{-2}$`,
        right: r`$\left(x^{-3}\right)' = -3x^{-4}$`,
        why: r`Al nuevo exponente se le **resta** 1 con su signo: $-3 - 1 = -4$. Restar 1 a un número negativo lo aleja del cero.`,
      },
      {
        wrong: r`$\left(\dfrac{1}{x^{3}}\right)' = \dfrac{1}{3x^{2}}$`,
        right: r`$\left(x^{-3}\right)' = -3x^{-4} = -\dfrac{3}{x^{4}}$`,
        why: r`No se puede derivar «arriba» y «abajo» por separado. Reescribe primero la fracción como potencia, $\frac{1}{x^{3}} = x^{-3}$, y luego aplica la regla.`,
      },
      {
        wrong: r`$\left(x^{3/2}\right)' = \frac{3}{2}x^{\frac{3-1}{2}} = \frac{3}{2}x$`,
        right: r`$\left(x^{3/2}\right)' = \frac{3}{2}x^{\frac{3}{2}-1} = \frac{3}{2}x^{\frac{1}{2}}$`,
        why: r`Restar 1 al exponente es restar $\frac{2}{2}$, no restar 1 al numerador: $\frac{3}{2} - 1 = \frac{1}{2}$.`,
      },
    ],

    realWorld: r`El volumen de un cubo de arista $x$ es $x^{3}$ y su derivada, $3x^{2}$, dice cuánto crece el volumen por cada unidad que crece la arista: es el área de las tres caras que «engordan».`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'reescribir':
        return reescribir(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'encontrar-error':
        return encontrarError(rng, level);
      default:
        return derivar(rng, level);
    }
  },
});
