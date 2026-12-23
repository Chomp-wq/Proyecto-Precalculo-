/**
 * Límites de funciones compuestas: se pasa el límite dentro de una función
 * externa continua (raíz, exponencial, logaritmo, seno o coseno).
 */
import { defineTopic, r, ans, step, fmt, graph, Poly } from '@/content/kit';
import { trigExact } from '@/core/gen';
import type { Level, Problem, Rng } from '@/core/types';
import { evalChain, limTex, randPoly, substTex } from './_continuidad';

const VARIANTS = ['raiz', 'exponencial', 'logaritmo', 'trigonometrica'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Función interior: da un límite entero L elegido de antemano                */
/* -------------------------------------------------------------------------- */

interface Inner {
  tex: string; // LaTeX de g(x)
  lim: string; // \lim_{x→a} (g(x)) con paréntesis
  ex: string; // sintaxis del motor de g(x)
  a: number;
  L: number;
  /** LaTeX del cálculo del límite interior (paso resuelto). */
  calc: string;
  /** Texto que explica cómo se calcula. */
  how: string;
}

function makeInner(rng: Rng, level: Level, L: number): Inner {
  if (level === 3) {
    // Cociente 0/0:  (x² − a²)/(x − a) + q  →  2a + q
    const a = rng.intNZ(-4, 4);
    const q = L - 2 * a;
    const num = Poly.of(1, 0, -a * a);
    const den = Poly.of(1, -a);
    const fac = Poly.of(1, a);
    const frac = r`\frac{${num.toLatex('x')}}{${den.toLatex('x')}}`;
    const tex = q === 0 ? frac : r`${frac} ${fmt.signed(q)}`;
    const ex = `(${num.toExpr('x')})/(${den.toExpr('x')})${q === 0 ? '' : ` + (${q})`}`;
    const lim = limTex(a, r`\left(${tex}\right)`);
    const qPart = q === 0 ? '' : ` ${fmt.signed(q)}`;
    const calc = r`${lim} = \lim_{x \to ${a}} \left( \frac{(${fac.toLatex('x')})(x ${fmt.signed(-a)})}{x ${fmt.signed(-a)}}${qPart} \right) = \lim_{x \to ${a}} \left( ${fac.toLatex('x')}${qPart} \right) = ${substTex(fac, a)}${qPart} = ${L}`;
    return {
      tex,
      lim,
      ex,
      a,
      L,
      calc,
      how: r`Al sustituir $x = ${a}$ queda $\frac{0}{0}$: factoriza el numerador y cancela $(x ${fmt.signed(-a)})$ (en el límite $x \neq ${a}$).`,
    };
  }
  const a = level === 1 ? rng.int(-3, 4) : rng.int(-3, 3);
  if (level === 1) {
    const p = rng.pick([1, 2, 3, -1, -2]);
    const poly = Poly.of(p, L - p * a);
    return {
      tex: poly.toLatex('x'),
      lim: limTex(a, r`\left(${poly.toLatex('x')}\right)`),
      ex: poly.toExpr('x'),
      a,
      L,
      calc: r`${limTex(a, r`\left(${poly.toLatex('x')}\right)`)} = ${evalChain(poly, a)}`,
      how: r`El interior es un polinomio: su límite es su valor en $x = ${a}$.`,
    };
  }
  const base = randPoly(rng, 2, { lead: [1, -1, 2], mid: 3, cst: 4 });
  const poly = base.add(Poly.constant(L - base.eval(a).toNumber()));
  return {
    tex: poly.toLatex('x'),
    lim: limTex(a, r`\left(${poly.toLatex('x')}\right)`),
    ex: poly.toExpr('x'),
    a,
    L,
    calc: r`${limTex(a, r`\left(${poly.toLatex('x')}\right)`)} = ${evalChain(poly, a)}`,
    how: r`El interior es un polinomio: su límite es su valor en $x = ${a}$.`,
  };
}

const sec = (_rng: Rng, level: Level): number => (level === 1 ? 80 : level === 2 ? 110 : 160);

/* -------------------------------------------------------------------------- */
/*  Raíz cuadrada                                                              */
/* -------------------------------------------------------------------------- */

function raiz(rng: Rng, level: Level): Problem {
  const n = level === 1 ? rng.int(1, 5) : rng.int(2, 9);
  const L = n * n;
  const g = makeInner(rng, level, L);
  return {
    variant: 'raiz',
    statement: r`Calcula $\displaystyle ${limTex(g.a, r`\sqrt{${g.tex}}`)}$.`,
    answer: ans.num(n),
    oracle: { kind: 'limit', f: `sqrt(${g.ex})`, at: g.a },
    seconds: sec(rng, level),
    hints: [
      r`La raíz cuadrada es continua donde su radicando no es negativo, así que puedes calcular primero el límite del radicando y luego sacarle la raíz.`,
      r`Calcula $${g.lim}$ por separado; después aplica la raíz a ese número.`,
    ],
    solution: [
      step(
        r`La función $\sqrt{u}$ es continua para $u \geq 0$. Por eso se puede «meter» el límite dentro de la raíz, siempre que el límite interior no sea negativo:`,
        r`${limTex(g.a, r`\sqrt{${g.tex}}`)} = \sqrt{${g.lim}}`,
      ),
      step(g.how, g.calc, { prompt: r`¿Cuánto vale el límite del radicando?`, answer: ans.num(L) }),
      step(
        r`El límite del interior es $${L} \geq 0$, así que el paso anterior es válido. Saca la raíz.`,
        r`\sqrt{${L}} = ${n}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Exponencial                                                                */
/* -------------------------------------------------------------------------- */

function exponencial(rng: Rng, level: Level): Problem {
  const baseKind = level === 1 ? 'e' : rng.pick(['e', 'e', '2', '3']);
  let v = 0;
  for (let i = 0; i < 100; i++) {
    v = baseKind === 'e' ? rng.int(-3, 5) : baseKind === '2' ? rng.int(-3, 5) : rng.int(-2, 3);
    if (v !== 0 && v !== 1) break;
  }
  const g = makeInner(rng, level, v);
  const bTex = baseKind;
  const answerExpr = baseKind === 'e' ? `e^(${v})` : `${baseKind}^(${v})`;
  const outer = (inner: string): string => r`${bTex}^{${inner}}`;
  return {
    variant: 'exponencial',
    statement: r`Calcula $\displaystyle ${limTex(g.a, outer(g.tex))}$.${baseKind === 'e' ? ' Da el valor exacto.' : ' Da el resultado como número (fracción si es el caso).'}`,
    answer: baseKind === 'e' ? ans.exact(answerExpr) : v >= 0 ? ans.num(Number(baseKind) ** v) : ans.frac(1, Number(baseKind) ** -v),
    oracle: { kind: 'limit', f: baseKind === 'e' ? `e^(${g.ex})` : `${baseKind}^(${g.ex})`, at: g.a },
    seconds: sec(rng, level),
    hints: [
      r`La función exponencial $${bTex}^{u}$ es continua en todo $\R$, así que el límite pasa al exponente sin ninguna condición.`,
      r`Calcula el límite del exponente, $${g.lim}$, y luego úsalo como exponente.`,
    ],
    solution: [
      step(
        r`La exponencial $${bTex}^{u}$ es continua en todo $\R$: se puede pasar el límite al exponente.`,
        r`${limTex(g.a, outer(g.tex))} = ${bTex}^{${g.lim}}`,
      ),
      step(g.how, g.calc, { prompt: r`¿Cuánto vale el límite del exponente?`, answer: ans.num(v) }),
      step(
        r`Sustituye el valor del límite en el exponente.`,
        baseKind === 'e' || v > 0 ? r`${bTex}^{${v}}${baseKind !== 'e' ? r` = ${Number(baseKind) ** v}` : ''}` : r`${bTex}^{${v}} = \frac{1}{${Number(baseKind) ** -v}}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Logaritmo                                                                  */
/* -------------------------------------------------------------------------- */

function logaritmo(rng: Rng, level: Level): Problem {
  const useNat = level === 1 ? true : rng.bool(0.5);
  if (useNat) {
    const c = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const g = makeInner(rng, level, c);
    return {
      variant: 'logaritmo',
      statement: r`Calcula $\displaystyle ${limTex(g.a, r`\ln\left(${g.tex}\right)`)}$. Da el valor exacto.`,
      answer: ans.exact(`ln(${c})`),
      oracle: { kind: 'limit', f: `ln(${g.ex})`, at: g.a },
      seconds: sec(rng, level),
      hints: [
        r`El logaritmo natural es continuo en $(0, \infty)$: si el límite del interior es positivo, puedes pasar el límite dentro.`,
        r`Calcula $${g.lim}$ y aplícale $\ln$.`,
      ],
      solution: [
        step(
          r`$\ln u$ es continua para $u > 0$. Si el límite del interior es positivo, se puede pasar el límite dentro:`,
          r`${limTex(g.a, r`\ln\left(${g.tex}\right)`)} = \ln\left(${g.lim}\right)`,
        ),
        step(g.how, g.calc, { prompt: r`¿Cuánto vale el límite del interior?`, answer: ans.num(c) }),
        step(r`El límite interior es $${c} > 0$, así que el paso anterior es válido.`, r`\ln ${c}`),
      ],
    };
  }
  const b = rng.pick([2, 3, 5]);
  const m = rng.int(2, 3);
  const L = b ** m;
  const g = makeInner(rng, level, L);
  return {
    variant: 'logaritmo',
    statement: r`Calcula $\displaystyle ${limTex(g.a, r`\log_{${b}}\left(${g.tex}\right)`)}$.`,
    answer: ans.num(m),
    oracle: { kind: 'limit', f: `ln(${g.ex})/ln(${b})`, at: g.a },
    seconds: sec(rng, level),
    hints: [
      r`$\log_{${b}} u$ es continua para $u > 0$: puedes calcular primero el límite del interior.`,
      r`Con el valor del límite, pregúntate: ¿a qué exponente hay que elevar $${b}$ para obtenerlo?`,
    ],
    solution: [
      step(
        r`$\log_{${b}} u$ es continua para $u > 0$. Si el límite del interior es positivo, se pasa el límite dentro:`,
        r`${limTex(g.a, r`\log_{${b}}\left(${g.tex}\right)`)} = \log_{${b}}\left(${g.lim}\right)`,
      ),
      step(g.how, g.calc, { prompt: r`¿Cuánto vale el límite del interior?`, answer: ans.num(L) }),
      step(r`El límite interior es $${L} > 0$. Como $${b}^{${m}} = ${L}$, el logaritmo vale el exponente.`, r`\log_{${b}} ${L} = ${m}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Seno y coseno                                                              */
/* -------------------------------------------------------------------------- */

function piTex(t: number, d: number): string {
  const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
  const g = gcd(t, d);
  const n = t / g;
  const den = d / g;
  const sign = n < 0 ? '-' : '';
  const nn = Math.abs(n);
  const top = nn === 1 ? r`\pi` : r`${nn}\pi`;
  return den === 1 ? `${sign}${top}` : r`${sign}\frac{${top}}{${den}}`;
}

function trigonometrica(rng: Rng, level: Level): Problem {
  let fn: 'sin' | 'cos' = 'sin';
  let d = 2;
  let t = 1;
  let ok = false;
  for (let i = 0; i < 200 && !ok; i++) {
    fn = rng.pick(['sin', 'cos']);
    d = level === 1 ? rng.pick([2, 3, 4]) : rng.pick([2, 3, 4, 6]);
    t = rng.intNZ(-6, 6);
    const v = trigExact(fn, t, d);
    if (!v.defined || v.value === 0) continue;
    ok = true;
  }
  const g = makeInner(rng, level, t);
  const res = trigExact(fn, t, d);
  const name = fn === 'sin' ? r`\sen` : r`\cos`;
  const outer = (inner: string): string => r`${name}\left(\frac{\pi}{${d}}\left(${inner}\right)\right)`;
  const exprF = `${fn}(pi/${d}*(${g.ex}))`;
  const angle = piTex(t, d);
  const raw = r`\frac{${t === 1 ? '' : t === -1 ? '-' : t}\pi}{${d}}`;
  return {
    variant: 'trigonometrica',
    statement: r`Calcula $\displaystyle ${limTex(g.a, outer(g.tex))}$. Da el valor exacto.`,
    answer: ans.exact(res.expr),
    oracle: { kind: 'limit', f: exprF, at: g.a },
    seconds: sec(rng, level) + 20,
    hints: [
      r`$${name}$ es continua en todo $\R$: puedes pasar el límite al interior sin condiciones.`,
      r`Calcula primero el límite de lo que está dentro de los paréntesis; con él obtienes un ángulo conocido.`,
    ],
    solution: [
      step(
        r`$${name}\, u$ es continua en todo $\R$: se puede pasar el límite al argumento.`,
        r`${limTex(g.a, outer(g.tex))} = ${name}\left(\frac{\pi}{${d}} \cdot ${g.lim}\right)`,
      ),
      step(g.how, g.calc, { prompt: r`¿Cuánto vale el límite de lo que multiplica a $\frac{\pi}{${d}}$?`, answer: ans.num(t) }),
      step(
        r`Con ese valor, el argumento de $${name}$ es $${raw}$${raw === angle ? '' : r`, que equivale a $${angle}$`}. Usa el valor exacto del círculo unitario.`,
        r`${name}\left(${raw}\right) ${raw === angle ? '' : r`= ${name}\left(${angle}\right)`} = ${res.latex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/limites-composicion',

  lesson: {
    intro: r`Cuando una función está «envuelta» en otra, como $\sqrt{x + 5}$, $e^{2x}$ o $\ln(x^2 + 1)$, a veces puedes calcular el límite sin trabajo extra: si la función de afuera es continua en el valor al que se acerca la de adentro, **el límite pasa al interior**. Es decir, primero calculas el límite de lo de adentro y luego aplicas la función de afuera a ese número.`,

    visual: {
      text: r`La gráfica muestra la función exterior $\sqrt{u}$. Cuando el interior $g(x)$ se acerca a \azul{$L = 4$} (eje horizontal), la raíz se acerca a \rojo{$\sqrt{4} = 2$} (eje vertical): al ser la curva continua, no hay saltos y el valor del límite coincide con el valor de la función en $L$.

$$\lim_{x \to a} \sqrt{g(x)} = \sqrt{\azul{\lim_{x \to a} g(x)}} = \rojo{\sqrt{L}}$$

La segunda gráfica muestra $\ln u$, que también es continua, pero solo para $u > 0$: si el interior se acercara a $0$, el logaritmo se iría a $-\infty$ y el método **no** aplica.`,
      figures: [
        {
          figure: graph({
            x: [-1, 10],
            y: [-1, 4],
            fns: [{ expr: 'sqrt(x)', color: 'gris', domain: [0, 10] }],
            segments: [
              { from: [4, 0], to: [4, 2], color: 'azul', dashed: true },
              { from: [0, 2], to: [4, 2], color: 'rojo', dashed: true },
            ],
            points: [
              { x: 4, y: 0, color: 'azul', label: r`L = 4` },
              { x: 4, y: 2, color: 'rojo', label: r`(4, 2)` },
              { x: 0, y: 2, color: 'rojo' },
            ],
            alt: `Curva de la raíz cuadrada. Una línea azul punteada sube desde el valor cuatro en el eje horizontal hasta el punto cuatro coma dos, y una línea roja punteada va desde ese punto hasta el valor dos en el eje vertical.`,
          }),
          caption: r`Si el interior se acerca a \azul{$4$}, $\sqrt{\ }$ se acerca a \rojo{$2$}.`,
        },
        {
          figure: graph({
            x: [-1, 8],
            y: [-4, 4],
            fns: [{ expr: 'ln(x)', color: 'verde', domain: [0.05, 8] }],
            vlines: [{ at: 0, color: 'rojo', dashed: true }],
            points: [{ x: 'e', y: 1, color: 'verde', label: r`(e, 1)` }],
            alt: `Curva del logaritmo natural que existe solo a la derecha del eje vertical. Cae hacia menos infinito cerca de cero y pasa por el punto e coma uno. Una línea roja punteada marca el eje donde no está definido.`,
          }),
          caption: r`$\ln u$ es continua en $(0, \infty)$: solo vale el método si el interior se acerca a un número positivo.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una máquina de dos etapas. En la primera etapa entra un número y sale otro; en la segunda etapa, ese resultado entra en otra máquina que lo transforma otra vez. Eso es una función compuesta: una función dentro de otra. ' +
        'Ahora piensa en el límite. Si el número que sale de la primera etapa se acerca cada vez más a un valor, y la segunda máquina no tiene saltos ni huecos justo en ese valor, entonces lo que sale de la segunda máquina también se acerca al resultado que la segunda máquina daría con ese valor. ' +
        'En la práctica, haces tres cosas. Primero, revisas que la función de afuera sea continua donde la necesitas: la raíz pide que el interior no sea negativo, y el logaritmo pide que sea positivo. Segundo, calculas el límite de la función de adentro, factorizando si sale cero entre cero. Tercero, evalúas la función de afuera con ese número. ' +
        'La exponencial, el seno y el coseno son continuas en todos los números, así que con ellas no necesitas revisar nada.',
      mnemonic: 'Primero el interior, después el exterior: el límite entra si afuera no hay saltos.',
      selfTalk: 'Explica con tus palabras por qué, para una raíz o un logaritmo, hay que mirar el valor del límite interior antes de aplicar la función de afuera.',
    },

    reading: {
      text: r`**Teorema (límite de una composición).** Si $\lim_{x \to a} g(x) = L$ y $f$ es continua en $L$, entonces
$$\lim_{x \to a} f\bigl(g(x)\bigr) = f\Bigl(\lim_{x \to a} g(x)\Bigr) = f(L).$$

**Funciones exteriores continuas frecuentes.**

- $\sqrt{u}$ es continua en $[0, \infty)$ (en $0$ solo por la derecha).
- $e^{u}$ y $b^{u}$ ($b > 0$) son continuas en todo $\R$.
- $\ln u$ y $\log_b u$ son continuas en $(0, \infty)$.
- $\sen u$ y $\cos u$ son continuas en todo $\R$.

**Procedimiento.**

1. Identifica la función exterior $f$ y la interior $g$.
2. Calcula $L = \lim_{x \to a} g(x)$ (si da $\frac{0}{0}$, simplifica primero).
3. Verifica que $f$ es continua en $L$ (por ejemplo, $L > 0$ para el logaritmo y para la raíz; si $L = 0$ en una raíz, comprueba que $g(x) \geq 0$ cerca de $a$).
4. Concluye que el límite es $f(L)$.

**Notas.**

- Si $L$ está fuera del dominio de $f$ (por ejemplo, $L < 0$ en una raíz), el límite no se obtiene así: hay que analizar el caso aparte.
- El límite del interior no se calcula sustituyendo si da una indeterminación: hay que simplificar primero.`,
      terms: [
        { term: 'Función compuesta', def: r`$f(g(x))$: primero actúa $g$ y luego $f$.` },
        { term: 'Función exterior', def: r`La que actúa al final, $f$.` },
      ],
    },

    kinesthetic: {
      activity: r`La gráfica muestra $y = \sqrt{u}$ y el punto \rojo{$(L, \sqrt{L})$}. Mueve $L$ (el valor al que se acerca el interior). **Antes de mover**, predice el valor de la raíz cuando $L = 9$. Luego comprueba. Después responde: 1) ¿qué pasa con la altura del punto cuando $L$ cambia un poco? ¿hay saltos? 2) Inventa una función interior $g(x)$ cuyo límite en $x = 2$ sea $L = 9$ y calcula el límite de $\sqrt{g(x)}$.`,
      explore: {
        params: [{ name: 'L', label: 'L', min: 0, max: 16, step: 1, value: 4 }],
        graph: graph({
          x: [-1, 17],
          y: [-1, 5],
          fns: [{ expr: 'sqrt(x)', color: 'gris', domain: [0, 17] }],
          points: [
            { x: 'L', y: 0, color: 'azul' },
            { x: 'L', y: 'sqrt(L)', color: 'rojo' },
          ],
          alt: `Curva de la raíz cuadrada con un punto azul sobre el eje horizontal en el valor elegido con el deslizador y un punto rojo sobre la curva, justo encima.`,
        }),
        readouts: [
          { label: r`Límite del interior $L$`, expr: 'L', decimals: 0 },
          { label: r`Límite de la raíz $\sqrt{L}$`, expr: 'sqrt(L)', decimals: 3 },
        ],
        prompt: r`El punto \azul{azul} es el límite del interior; el \rojo{rojo}, el límite de la función compuesta. Sube y baja con suavidad: la raíz es continua.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} f\bigl(g(x)\bigr) = f\Bigl(\lim_{x \to a} g(x)\Bigr)\quad(f \text{ continua en } L = \lim g)`,
    ],

    mistakes: [
      {
        wrong: r`Aplicar la función exterior antes de calcular el límite interior, o sustituir $x = a$ cuando el interior da $\frac{0}{0}$.`,
        right: r`Calcula primero $L = \lim g(x)$ (simplificando si hace falta) y solo entonces aplica $f$.`,
        why: r`El teorema pide el límite de $g$ en $a$. Si sustituyes y obtienes $\frac{0}{0}$, ese número no significa nada: simplifica antes.`,
      },
      {
        wrong: r`«$\lim_{x \to 2} \ln(x - 2) = \ln 0 = 0$»`,
        right: r`El interior tiende a $0$, donde $\ln$ no es continua (ni siquiera está definida): por la derecha $\ln(x - 2) \to -\infty$ y por la izquierda ni existe, así que el límite no existe como número.`,
        why: r`El método solo funciona si $f$ es continua en $L$. Para $\ln$ hace falta $L > 0$, y para la raíz también (si $L = 0$, comprueba que $g(x) \geq 0$ cerca de $a$).`,
      },
      {
        wrong: r`«$\lim \sen\!\left(\frac{\pi}{3}\cdot 2\right) = \sen\frac{\pi}{3}\cdot 2$»`,
        right: r`$\sen\!\left(\frac{2\pi}{3}\right) = \frac{\sqrt{3}}{2}$: el límite entra en el argumento completo, no se saca como factor.`,
        why: r`La función exterior actúa sobre todo el interior, no sobre cada pieza por separado.`,
      },
    ],

    realWorld: r`Las calculadoras y los programas evalúan límites y valores de funciones compuestas con este principio: calculan el interior primero, y como las funciones elementales (raíz, exponencial, logaritmo, seno, coseno) son continuas en su dominio, el resultado cambia con suavidad cuando el dato cambia un poco.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'exponencial':
        return exponencial(rng, level);
      case 'logaritmo':
        return logaritmo(rng, level);
      case 'trigonometrica':
        return trigonometrica(rng, level);
      default:
        return raiz(rng, level);
    }
  },
});
