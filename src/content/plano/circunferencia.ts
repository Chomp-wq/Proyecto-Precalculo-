/**
 * Ecuación de la circunferencia: escribirla a partir del centro y el radio (o un punto, o un diámetro,
 * o la gráfica) y hallar centro y radio completando cuadrados.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['escribir-ecuacion', 'diametro', 'desde-grafica', 'completar-cuadrados'] as const;
type Variant = (typeof VARIANTS)[number];

const frac = (v: number | Frac): Frac => (v instanceof Frac ? v : Frac.of(v));

/** `(x - h)^{2}` en LaTeX (sin paréntesis si h = 0). */
function sqTex(v: string, h: number | Frac): string {
  const hf = frac(h);
  if (hf.isZero()) return `${v}^{2}`;
  const inner = fmt.terms([[1, v], [hf.neg(), '']]);
  return hf.isInt() ? `(${inner})^{2}` : `\\left(${inner}\\right)^{2}`;
}

/** `(x - h)^2` en sintaxis del motor. */
function sqEx(v: string, h: number | Frac): string {
  const hf = frac(h);
  return hf.isZero() ? `${v}^2` : `(${ex.terms([[1, v], [hf.neg(), '']])})^2`;
}

/** Ecuación estándar en LaTeX y expresiones del motor (lado izquierdo y derecho). */
function standard(h: number | Frac, k: number | Frac, r2: number | Frac): { tex: string; lhs: string; rhs: string } {
  return {
    tex: `${sqTex('x', h)} + ${sqTex('y', k)} = ${fmt.num(r2)}`,
    lhs: `${sqEx('x', h)} + ${sqEx('y', k)}`,
    rhs: ex.num(r2),
  };
}

/** «r² = n» → radio simplificado como LaTeX (`3\sqrt{2}`, `5`, `\sqrt{7}`). */
const radiusTex = (n: number): string => fmt.sqrt(n);

/* -------------------------------------------------------------------------- */
/*  Variante 1: escribir la ecuación (centro y radio, o centro y un punto)     */
/* -------------------------------------------------------------------------- */

function escribirEcuacion(rng: Rng, level: Level): Problem {
  if (level < 3) {
    const rad = level === 1 ? rng.int(2, 7) : rng.int(2, 9);
    // Nivel 1: a veces el centro es el origen; en los demás casos, ambas coordenadas son distintas de cero.
    const atOrigin = level === 1 && rng.bool(0.35);
    const h = atOrigin ? 0 : rng.intNZ(-6, 6);
    const k = atOrigin ? 0 : rng.intNZ(-6, 6);
    const e = standard(h, k, rad * rad);
    return {
      variant: 'escribir-ecuacion',
      statement: r`Escribe la ecuación de la circunferencia con centro $${fmt.point(h, k)}$ y radio $${rad}$.`,
      answer: ans.eq(e.lhs, e.rhs),
      answerLatex: e.tex,
      seconds: 60,
      hints: [
        r`La ecuación estándar de una circunferencia con centro $(h, k)$ y radio $r$ es $(x - h)^2 + (y - k)^2 = r^2$.`,
        r`Cuidado con los signos: si el centro tiene una coordenada negativa, en la ecuación aparece una suma.`,
      ],
      solution: [
        step(r`Identifica el centro $(h, k) = ${fmt.point(h, k)}$ y el radio $r = ${rad}$.`),
        step(r`Calcula $r^2$.`, r`r^{2} = ${rad}^{2} = ${rad * rad}`, { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(rad * rad) }),
        step(
          r`Sustituye en $(x - h)^2 + (y - k)^2 = r^2$. Recuerda que restar un número negativo es sumar: si $h$ o $k$ son negativos, en la ecuación aparece un signo $+$.`,
          r`${e.tex}`,
        ),
      ],
    };
  }

  // Nivel 3: centro y un punto de la circunferencia.
  let h = 1, k = 1, a = 3, b = 4;
  for (let i = 0; i < 200; i++) {
    h = rng.intNZ(-5, 5);
    k = rng.intNZ(-5, 5);
    a = rng.intNZ(-6, 6);
    b = rng.intNZ(-6, 6);
    if (Math.abs(a) === Math.abs(b) && rng.bool(0.5)) continue;
    break;
  }
  const px = h + a;
  const py = k + b;
  const r2 = a * a + b * b;
  const e = standard(h, k, r2);
  return {
    variant: 'escribir-ecuacion',
    statement: r`Una circunferencia tiene su centro en $${fmt.point(h, k)}$ y pasa por el punto $${fmt.point(px, py)}$. Escribe su ecuación.`,
    answer: ans.eq(e.lhs, e.rhs),
    answerLatex: e.tex,
    seconds: 120,
    hints: [
      r`El radio es la distancia del centro a cualquier punto de la circunferencia. Basta calcular $r^2$, que no necesita raíz.`,
      r`$r^2 = (x_P - h)^2 + (y_P - k)^2$.`,
    ],
    solution: [
      step(
        r`El radio es la distancia entre el centro y el punto $P$. Calcula $r^2$ con la fórmula de la distancia (sin sacar la raíz).`,
        r`r^{2} = (${px} - ${fmt.paren(h)})^{2} + (${py} - ${fmt.paren(k)})^{2} = ${fmt.paren(a)}^{2} + ${fmt.paren(b)}^{2}`,
      ),
      step(r`Eleva al cuadrado y suma.`, r`r^{2} = ${a * a} + ${b * b} = ${r2}`, { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(r2) }),
      step(r`Sustituye el centro $(h, k) = ${fmt.point(h, k)}$ y $r^2 = ${r2}$ en la ecuación estándar.`, r`${e.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: extremos de un diámetro                                        */
/* -------------------------------------------------------------------------- */

function diametro(rng: Rng, level: Level): Problem {
  let h = 0, k = 0, a = 3, b = 4;
  for (let i = 0; i < 300; i++) {
    h = rng.intNZ(-5, 5);
    k = rng.intNZ(-5, 5);
    if (level === 1) {
      // Diámetro horizontal o vertical: el radio es entero.
      const len = rng.int(2, 6);
      if (rng.bool()) [a, b] = [len, 0];
      else [a, b] = [0, len];
    } else {
      a = rng.intNZ(-6, 6);
      b = rng.intNZ(-6, 6);
      if (level === 2 && isPerfectSquare(a * a + b * b)) continue;
      if (level === 3 && (Math.abs(a) < 3 || Math.abs(b) < 3)) continue;
    }
    break;
  }
  const [x1, y1] = [h - a, k - b];
  const [x2, y2] = [h + a, k + b];
  const r2 = a * a + b * b;
  const e = standard(h, k, r2);

  return {
    variant: 'diametro',
    statement: r`Los puntos $A${fmt.point(x1, y1)}$ y $B${fmt.point(x2, y2)}$ son los extremos de un diámetro de una circunferencia. Escribe su ecuación.`,
    answer: ans.eq(e.lhs, e.rhs),
    answerLatex: e.tex,
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`El centro de la circunferencia es el punto medio del diámetro.`,
      r`El radio es la distancia del centro a cualquiera de los extremos. Para la ecuación solo necesitas $r^2$.`,
    ],
    solution: [
      step(
        r`El centro es el punto medio del diámetro $AB$.`,
        r`(h, k) = \left( \frac{${x1} + ${fmt.paren(x2)}}{2}, \frac{${y1} + ${fmt.paren(y2)}}{2} \right) = ${fmt.point(h, k)}`,
        { prompt: r`¿Cuál es el centro de la circunferencia?`, answer: ans.tuple([h, k]) },
      ),
      step(
        r`El radio es la distancia del centro a $A$. Calcula $r^2$ (sin la raíz).`,
        r`r^{2} = (${x1} - ${fmt.paren(h)})^{2} + (${y1} - ${fmt.paren(k)})^{2} = ${fmt.paren(-a)}^{2} + ${fmt.paren(-b)}^{2} = ${r2}`,
        { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(r2) },
      ),
      step(r`Sustituye en $(x - h)^2 + (y - k)^2 = r^2$.`, r`${e.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuación a partir de la gráfica                                */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const rad = rng.int(2, 4);
  const h = rng.intNZ(-4, 4);
  const k = rng.intNZ(-4, 4);
  const e = standard(h, k, rad * rad);
  const circle = { expr: `(x - (${h}))^2 + (y - (${k}))^2 - ${rad * rad}`, color: 'azul' as const };
  const base = { x: [-8, 8] as [number, number], y: [-8, 8] as [number, number], equalAspect: true };
  const hint = level === 1;

  return {
    variant: 'desde-grafica',
    statement: r`Escribe la ecuación de la circunferencia de la figura. Cada cuadro de la cuadrícula mide una unidad.`,
    figure: graph({
      ...base,
      implicit: [circle],
      points: level === 3 ? [] : level === 1 ? [{ x: h, y: k, color: 'rojo' }, { x: h + rad, y: k, color: 'rojo' }] : [{ x: h, y: k, color: 'rojo' }],
      alt: `Una circunferencia azul en un plano cartesiano${level === 3 ? '' : ', con su centro marcado con un punto rojo'}${hint ? ' y otro punto rojo sobre ella a la derecha del centro' : ''}.`,
    }),
    answer: ans.eq(e.lhs, e.rhs),
    answerLatex: e.tex,
    seconds: 80,
    hints: [
      r`Lee las coordenadas del centro y cuenta cuántos cuadros hay del centro a un punto de la circunferencia: ese es el radio.`,
      r`Escribe $(x - h)^2 + (y - k)^2 = r^2$ con cuidado en los signos.`,
    ],
    solution: [
      step(r`Lee el centro en la cuadrícula: $(h, k) = ${fmt.point(h, k)}$.`, undefined, { prompt: r`¿Cuál es el centro de la circunferencia?`, answer: ans.tuple([h, k]) }),
      step(
        r`El radio es la distancia del centro a la circunferencia: ${rad} unidades, por ejemplo hacia la derecha hasta $${fmt.point(h + rad, k)}$.`,
        r`r = ${rad} \quad\Rightarrow\quad r^{2} = ${rad * rad}`,
        { prompt: r`¿Cuánto mide el radio?`, answer: ans.num(rad) },
        graph({
          ...base,
          implicit: [circle],
          segments: [{ from: [h, k], to: [h + rad, k], color: 'verde', label: r`r = ${rad}` }],
          points: [{ x: h, y: k, color: 'rojo', label: fmt.point(h, k) }],
          alt: `La circunferencia con un segmento verde que va del centro, punto rojo, hasta la circunferencia a la derecha y mide ${rad} unidades.`,
        }),
      ),
      step(r`Sustituye en $(x - h)^2 + (y - k)^2 = r^2$.`, r`${e.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: completar cuadrados                                            */
/* -------------------------------------------------------------------------- */

function completarCuadrados(rng: Rng, level: Level): Problem {
  let h: Frac = Frac.of(3), k: Frac = Frac.of(-2), r2: Frac = Frac.of(25);
  let radiusAns = ans.num(5);
  let radiusTexStr = '5';
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      const rad = rng.int(2, 8);
      h = Frac.of(rng.intNZ(-6, 6));
      k = Frac.of(rng.intNZ(-6, 6));
      r2 = Frac.of(rad * rad);
      radiusAns = ans.num(rad);
      radiusTexStr = String(rad);
    } else if (level === 2) {
      const n = rng.int(5, 60);
      if (isPerfectSquare(n)) continue;
      h = Frac.of(rng.intNZ(-7, 7));
      k = Frac.of(rng.intNZ(-7, 7));
      r2 = Frac.of(n);
      radiusAns = ans.exact(ex.sqrt(n));
      radiusTexStr = radiusTex(n);
    } else {
      // Centro con una coordenada en medios y radio s/2 (s impar): F sigue siendo entera.
      const p = rng.pick([-9, -7, -5, -3, -1, 1, 3, 5, 7, 9]);
      const s = rng.pick([1, 3, 5, 7, 9]);
      const kk = rng.intNZ(-5, 5);
      const half = rng.bool();
      h = half ? Frac.of(p, 2) : Frac.of(kk);
      k = half ? Frac.of(kk) : Frac.of(p, 2);
      r2 = Frac.of(s * s, 4);
      radiusAns = ans.frac(s, 2);
      radiusTexStr = fmt.num(Frac.of(s, 2));
    }
    break;
  }
  const D = h.mul(-2).toNumber();
  const E = k.mul(-2).toNumber();
  const F = h.mul(h).add(k.mul(k)).sub(r2).toNumber();
  const eq = `${fmt.terms([[1, 'x^{2}'], [1, 'y^{2}'], [D, 'x'], [E, 'y'], [F, '']])} = 0`;
  const dh = Frac.of(D, 2);
  const eh = Frac.of(E, 2);
  const dh2 = dh.mul(dh);
  const eh2 = eh.mul(eh);
  const rhs = Frac.of(-F).add(dh2).add(eh2); // = r²
  const std = standard(h, k, r2);

  return {
    variant: 'completar-cuadrados',
    statement:
      level === 2
        ? r`Completa cuadrados para hallar el centro y el radio de la circunferencia $${eq}$. Escribe el radio en forma exacta y simplificada.`
        : r`Completa cuadrados para hallar el centro y el radio de la circunferencia $${eq}$.`,
    answer: ans.multi([
      [r`Centro $(h, k)$`, ans.tuple([h, k])],
      [r`Radio $r$`, radiusAns],
    ]),
    oracle: { kind: 'value', expr: `sqrt((${D})^2/4 + (${E})^2/4 - (${F}))`, part: 1 },
    seconds: level === 1 ? 120 : 170,
    hints: [
      r`Agrupa los términos en $x$ y los términos en $y$, y pasa la constante al lado derecho.`,
      r`Para completar el cuadrado de $x^2 + Dx$ suma $\left(\frac{D}{2}\right)^2$ en **ambos** lados; haz lo mismo con $y$.`,
    ],
    solution: [
      step(
        r`Agrupa los términos en $x$, los términos en $y$, y pasa la constante al otro lado.`,
        r`(${fmt.terms([[1, 'x^{2}'], [D, 'x']])}) + (${fmt.terms([[1, 'y^{2}'], [E, 'y']])}) = ${fmt.num(-F)}`,
      ),
      step(
        r`Completa el cuadrado en $x$ sumando $\left(\frac{${D}}{2}\right)^2$ y en $y$ sumando $\left(\frac{${E}}{2}\right)^2$, **en ambos lados** de la ecuación.`,
        r`\left(\frac{${D}}{2}\right)^{2} = ${fmt.num(dh2)}, \qquad \left(\frac{${E}}{2}\right)^{2} = ${fmt.num(eh2)}`,
        { prompt: r`¿Cuánto vale $\left(\frac{${D}}{2}\right)^2$?`, answer: ans.frac(dh2) },
      ),
      step(
        r`Factoriza cada trinomio como un binomio al cuadrado y suma en el lado derecho: $${fmt.num(-F)} + ${fmt.num(dh2)} + ${fmt.num(eh2)}$.`,
        r`${std.tex}`,
        { prompt: r`¿Cuánto vale el lado derecho, $r^2$?`, answer: ans.frac(rhs) },
      ),
      step(
        r`Compara con $(x - h)^2 + (y - k)^2 = r^2$: el centro es $(h, k) = ${fmt.point(h, k)}$ (los signos de la ecuación están al revés) y el radio es $r = ${radiusTexStr === `\\sqrt{${fmt.num(r2)}}` ? radiusTexStr : `\\sqrt{${fmt.num(r2)}} = ${radiusTexStr}`}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/circunferencia',

  lesson: {
    intro: r`Una **circunferencia** es el conjunto de puntos del plano que están a la misma distancia $r$ (el radio) de un punto fijo $(h, k)$ (el centro). Con la fórmula de la distancia, eso se escribe $(x - h)^2 + (y - k)^2 = r^2$. Desarrollando los cuadrados se obtiene la forma general, y completando cuadrados se regresa de la forma general al centro y al radio.`,

    visual: {
      text: r`En la primera figura, el centro es \rojo{$C(2, 1)$} y el radio es \azul{5}. Un punto cualquiera $P(x, y)$ de la circunferencia está a distancia 5 del centro. Los catetos del triángulo son el recorrido \naranja{horizontal $x - 2$} y el \verde{vertical $y - 1$}; por Pitágoras

$$(\naranja{x - 2})^2 + (\verde{y - 1})^2 = \azul{5}^2.$$

Observa que el centro $(2, 1)$ aparece en la ecuación con los signos **cambiados**: $x - 2$ y $y - 1$. En la tercera figura, el centro $(-2, 3)$ da $x + 2$ y $y - 3$.`,
      figures: [
        {
          figure: graph({
            x: [-4, 8],
            y: [-5, 7],
            equalAspect: true,
            implicit: [{ expr: '(x - 2)^2 + (y - 1)^2 - 25', color: 'azul' }],
            segments: [
              { from: [2, 1], to: [5, 1], color: 'naranja', label: r`x - 2` },
              { from: [5, 1], to: [5, 5], color: 'verde', label: r`y - 1` },
              { from: [2, 1], to: [5, 5], color: 'azul', label: r`r = 5` },
            ],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`C(2, 1)` },
              { x: 5, y: 5, color: 'rojo', label: r`P(x, y)` },
            ],
            alt: `Circunferencia azul con centro en dos coma uno y radio cinco. Un punto P sobre ella en cinco coma cinco forma con el centro un triángulo rectángulo de catetos tres y cuatro e hipotenusa cinco.`,
          }),
          caption: r`$(x - 2)^2 + (y - 1)^2 = 25$: todos los puntos de la circunferencia están a distancia \azul{5} de $C$.`,
        },
        {
          figure: {
            type: 'table',
            headers: [r`Ecuación`, r`Centro`, r`Radio`],
            rows: [
              [r`$x^2 + y^2 = 16$`, r`$(0, 0)$`, r`$4$`],
              [r`$(x - 3)^2 + (y + 1)^2 = 25$`, r`$(3, -1)$`, r`$5$`],
              [r`$(x + 2)^2 + y^2 = 7$`, r`$(-2, 0)$`, r`$\sqrt{7}$`],
            ],
            alt: `Tabla con tres ecuaciones de circunferencias, su centro y su radio: x cuadrada más y cuadrada igual a dieciséis, centro en el origen y radio cuatro; x menos tres al cuadrado más y más uno al cuadrado igual a veinticinco, centro tres coma menos uno y radio cinco; y x más dos al cuadrado más y cuadrada igual a siete, centro menos dos coma cero y radio raíz de siete.`,
          },
          caption: r`El centro tiene los signos contrarios a los de la ecuación; el lado derecho es $r^2$, no $r$.`,
        },
        {
          figure: graph({
            x: [-6, 4],
            y: [-2, 6],
            equalAspect: true,
            implicit: [{ expr: '(x + 2)^2 + (y - 3)^2 - 4', color: 'azul' }],
            segments: [{ from: [-2, 3], to: [0, 3], color: 'verde', label: r`r = 2` }],
            points: [{ x: -2, y: 3, color: 'rojo', label: r`(-2, 3)` }],
            alt: `Circunferencia azul con centro en menos dos coma tres y radio dos, con el radio marcado en verde hacia la derecha del centro.`,
          }),
          caption: r`$(x + 2)^2 + (y - 3)^2 = 4$: centro $(-2, 3)$ y radio $2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una circunferencia es el conjunto de todos los puntos que están a la misma distancia de un punto fijo. Ese punto fijo es el centro y esa distancia es el radio. ' +
        'Si tomas un punto cualquiera de la circunferencia y dibujas el triángulo rectángulo que forma con el centro, Pitágoras te da la ecuación: equis menos hache, todo al cuadrado, más ye menos ka, todo al cuadrado, igual a erre al cuadrado. ' +
        'Dos cuidados. Primero, el centro aparece con el signo contrario: si en la ecuación ves equis más tres, la coordenada del centro es menos tres. Segundo, el número del lado derecho es el radio elevado al cuadrado, así que debes sacarle raíz cuadrada para obtener el radio. ' +
        'Cuando la ecuación viene desarrollada, con equis cuadrada y ye cuadrada sueltas, la ordenas por grupos y completas cuadrados: sumas, en los dos lados, la mitad del coeficiente elevada al cuadrado, una vez para equis y otra para ye. Luego factorizas y lees el centro y el radio.',
      mnemonic: 'El centro lleva el signo contrario; el lado derecho es el radio al cuadrado.',
      selfTalk: 'Si te dan la ecuación equis al cuadrado más ye al cuadrado menos seis equis más cuatro ye menos doce igual a cero, explica en voz alta cómo encuentras el centro y el radio.',
    },

    reading: {
      text: r`**Definición.** La circunferencia de centro $(h, k)$ y radio $r > 0$ es el conjunto de puntos $(x, y)$ cuya distancia a $(h, k)$ es $r$. Su ecuación estándar es
$$(x - h)^2 + (y - k)^2 = r^2.$$
Si se desarrollan los cuadrados, se obtiene la **forma general** $x^2 + y^2 + Dx + Ey + F = 0$, con $D = -2h$, $E = -2k$ y $F = h^2 + k^2 - r^2$.

**Procedimiento (de la forma general al centro y radio).**

1. Agrupa los términos en $x$, los términos en $y$, y pasa la constante al lado derecho.
2. Suma $\left(\frac{D}{2}\right)^2$ y $\left(\frac{E}{2}\right)^2$ en **ambos** lados para completar los cuadrados.
3. Factoriza: $(x - h)^2 + (y - k)^2 = r^2$.
4. Lee el centro $(h, k)$ y el radio $r = \sqrt{r^2}$.

**Notas.**

- El centro tiene los signos contrarios a los que aparecen en la ecuación estándar.
- Si el lado derecho que resulta es $0$, la «circunferencia» es un solo punto; si es negativo, no hay ningún punto.
- Con centro en el origen, la ecuación es $x^2 + y^2 = r^2$.
- Para hallar la ecuación a partir de dos extremos de un diámetro, el centro es el punto medio y el radio es la distancia del centro a un extremo.`,
      terms: [
        { term: 'Circunferencia', def: r`Conjunto de puntos del plano que equidistan de un punto fijo llamado centro.` },
        { term: 'Radio', def: r`Distancia constante del centro a cualquier punto de la circunferencia.` },
        { term: 'Completar el cuadrado', def: r`Sumar $\left(\frac{b}{2}\right)^2$ a $x^2 + bx$ para obtener el cuadrado de un binomio.` },
      ],
    },

    kinesthetic: {
      activity: r`Con un compás (o un hilo atado a un lápiz) dibuja en papel cuadriculado una circunferencia con centro en un cruce de la cuadrícula y radio 3. Elige tres puntos de la circunferencia con coordenadas enteras y comprueba que cumplen $(x - h)^2 + (y - k)^2 = 9$. Después usa los deslizadores: **predice** la ecuación antes de mover el centro, y busca valores de $h$, $k$ y $r$ para que la circunferencia pase por el origen. ¿Qué relación hay entre $h$, $k$ y $r$ en ese caso?`,
      explore: {
        params: [
          { name: 'h', label: r`h`, min: -4, max: 4, step: 1, value: 1 },
          { name: 'k', label: r`k`, min: -4, max: 4, step: 1, value: -1 },
          { name: 'a', label: r`r`, min: 1, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          implicit: [{ expr: '(x - h)^2 + (y - k)^2 - a^2', color: 'azul' }],
          segments: [{ from: ['h', 'k'], to: ['h + a', 'k'], color: 'verde' }],
          points: [{ x: 'h', y: 'k', color: 'rojo' }],
          alt: `Circunferencia azul con centro en el punto rojo de coordenadas h, k y radio a, con el radio dibujado en verde hacia la derecha.`,
        }),
        readouts: [
          { label: r`Centro: $h$`, expr: 'h', decimals: 0 },
          { label: r`Centro: $k$`, expr: 'k', decimals: 0 },
          { label: r`Lado derecho $r^2$`, expr: 'a^2', decimals: 0 },
          { label: r`Constante $F = h^2 + k^2 - r^2$ de la forma general`, expr: 'h^2 + k^2 - a^2', decimals: 0 },
        ],
        prompt: r`El punto \rojo{rojo} es el centro y el segmento \verde{verde} es el radio. Cambia $h$ y $k$ y observa el signo con que aparecen en la ecuación. Cuando la circunferencia pasa por el origen, ¿cuánto vale $F$?`,
      },
    },

    formulas: [
      r`(x - h)^2 + (y - k)^2 = r^2`,
      r`x^2 + y^2 + Dx + Ey + F = 0 \;\Rightarrow\; h = -\tfrac{D}{2},\ k = -\tfrac{E}{2},\ r^2 = \tfrac{D^2}{4} + \tfrac{E^2}{4} - F`,
    ],

    mistakes: [
      {
        wrong: r`De $(x - 3)^2 + (y + 1)^2 = 25$ el centro es $(3, 1)$.`,
        right: r`El centro es $(3, -1)$.`,
        why: r`$y + 1 = y - (-1)$: el signo de la coordenada es el contrario al que aparece en la ecuación. Reescribe $y + 1$ como $y - (-1)$ para verlo.`,
      },
      {
        wrong: r`De $x^2 + y^2 = 25$ el radio es $25$.`,
        right: r`El radio es $5$, porque $r^2 = 25$.`,
        why: r`El lado derecho es $r^2$, no $r$. Saca la raíz cuadrada para obtener el radio.`,
      },
      {
        wrong: r`$x^2 - 6x + y^2 + 4y = 12 \;\Rightarrow\; (x - 3)^2 + (y + 2)^2 = 12$`,
        right: r`$(x - 3)^2 + (y + 2)^2 = 12 + 9 + 4 = 25$`,
        why: r`Al completar los cuadrados sumas $9$ y $4$ en el lado izquierdo, así que debes sumarlos también en el derecho para no cambiar la ecuación.`,
      },
    ],

    realWorld: r`Las circunferencias describen la zona de cobertura de una antena (todos los puntos a menos de cierta distancia), el alcance de un sismo desde su epicentro y las órbitas aproximadas de satélites.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'diametro':
        return diametro(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'completar-cuadrados':
        return completarCuadrados(rng, level);
      default:
        return escribirEcuacion(rng, level);
    }
  },
});
