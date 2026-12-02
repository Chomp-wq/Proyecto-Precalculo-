/**
 * Modelar con ecuaciones cuadráticas: áreas, movimiento vertical, números y bordes uniformes.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, NAMES, roundTo, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { quadSteps } from './_ecuaciones-b';

const VARIANTS = ['rectangulo', 'proyectil', 'numeros', 'andador'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: dimensiones de un rectángulo a partir de su área               */
/* -------------------------------------------------------------------------- */

const LUGARES: ((n: string) => string)[] = [
  (n) => `${n} diseña un jardín rectangular.`,
  (n) => `${n} compra un terreno rectangular.`,
  (n) => `${n} tiende una lona rectangular sobre el patio.`,
  (n) => `En la escuela, ${n} traza una cancha rectangular.`,
  (n) => `${n} manda a hacer un tapete rectangular para su sala.`,
];

function rectangulo(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const intro = rng.pick(LUGARES)(name);

  if (level === 3) {
    // Raíz irracional: se resuelve con la fórmula general y se redondea.
    let k = 3;
    let A = 40;
    for (let i = 0; i < 100; i++) {
      k = rng.int(1, 6);
      A = rng.int(20, 90);
      if (!isPerfectSquare(k * k + 4 * A)) break;
    }
    const D = k * k + 4 * A;
    const w = (-k + Math.sqrt(D)) / 2;
    const wr = roundTo(w, 2);
    const lr = roundTo(w + k, 2);
    const other = (-k - Math.sqrt(D)) / 2;
    return {
      variant: 'rectangulo',
      statement: r`${intro} Su largo mide $${k}$ m más que su ancho y su área es de $${A}\ \text{m}^2$. Calcula el ancho y el largo; redondea cada uno a dos decimales.`,
      answer: ans.multi([
        [r`Ancho`, ans.rounded(w, 2, { unit: 'm' })],
        [r`Largo`, ans.rounded(w + k, 2, { unit: 'm' })],
      ]),
      oracle: [
        { kind: 'roots', lhs: `w*(w + ${k})`, rhs: String(A), var: 'w', part: 0 },
        { kind: 'roots', lhs: `(w - ${k})*w`, rhs: String(A), var: 'w', part: 1 },
      ],
      seconds: 150,
      calc: true,
      hints: [
        r`Llama $w$ al ancho: el largo es $w + ${k}$. El área es largo por ancho.`,
        r`La ecuación no se puede factorizar con números enteros: usa la fórmula general y descarta la solución negativa.`,
      ],
      solution: [
        step(r`Sea $w$ el ancho en metros. El largo mide $${k}$ m más, es decir, $w + ${k}$.`),
        step(
          r`El área de un rectángulo es largo por ancho. Escribe la ecuación y pásala a la forma estándar.`,
          r`w(w + ${k}) = ${A} \;\Rightarrow\; ${fmt.quadratic(1, k, -A, 'w')} = 0`,
        ),
        step(
          r`Calcula el discriminante con $a = 1$, $b = ${k}$, $c = -${A}$. No es un cuadrado perfecto, así que la solución no es entera.`,
          r`D = ${k}^{2} - 4(1)(-${A}) = ${D}`,
          { prompt: r`¿Cuánto vale el discriminante?`, answer: ans.num(D) },
        ),
        step(
          r`Aplica la fórmula general y calcula los valores aproximados.`,
          r`w = \frac{-${k} \pm \sqrt{${D}}}{2} \;\Rightarrow\; w \approx ${fmt.dec(w, 2)} \ \text{ o } \ w \approx ${fmt.dec(other, 2)}`,
        ),
        step(r`Una longitud no puede ser negativa: descarta $w \approx ${fmt.dec(other, 2)}$.`, r`w \approx ${fmt.dec(wr, 2)}\ \text{m}`),
        step(r`El largo es $w + ${k}$.`, r`\text{largo} \approx ${fmt.dec(lr, 2)}\ \text{m}`),
      ],
    };
  }

  // Niveles 1 y 2: dimensiones enteras que se obtienen por factorización.
  let w0 = 4;
  let k = 3;
  let mode: 'mas' | 'doble-mas' | 'doble-menos' = 'mas';
  for (let i = 0; i < 100; i++) {
    w0 = rng.int(2, level === 1 ? 8 : 9);
    mode = level === 1 ? 'mas' : rng.pick(['doble-mas', 'doble-menos'] as const);
    k = rng.int(1, 7);
    if (mode === 'doble-menos' && 2 * w0 - k < 3) continue;
    if (mode === 'doble-mas' && k > 2 * w0 - 1) continue;
    break;
  }
  const L0 = mode === 'mas' ? w0 + k : mode === 'doble-mas' ? 2 * w0 + k : 2 * w0 - k;
  const A = w0 * L0;
  const rel =
    mode === 'mas'
      ? r`$${k}$ m más que su ancho`
      : mode === 'doble-mas'
        ? r`$${k}$ m más que el doble de su ancho`
        : r`$${k}$ m menos que el doble de su ancho`;
  const largoTex = mode === 'mas' ? `w + ${k}` : mode === 'doble-mas' ? `2w + ${k}` : `2w - ${k}`;
  const largoEx = mode === 'mas' ? `w + ${k}` : mode === 'doble-mas' ? `2w + ${k}` : `2w - ${k}`;
  // a·w² + b·w + c = 0
  const a = mode === 'mas' ? 1 : 2;
  const b = mode === 'doble-menos' ? -k : k;
  const { steps, roots } = quadSteps(a, b, -A, 'w');
  const neg = roots.find((q) => q.sign() < 0)!;

  return {
    variant: 'rectangulo',
    statement: r`${intro} Su largo mide ${rel} y su área es de $${A}\ \text{m}^2$. ¿Cuánto miden su ancho y su largo?`,
    answer: ans.multi([
      [r`Ancho`, ans.num(w0, { unit: 'm' })],
      [r`Largo`, ans.num(L0, { unit: 'm' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: `w*(${largoEx})`, rhs: String(A), var: 'w', part: 0 },
      { kind: 'roots', lhs: mode === 'mas' ? `(w - ${k})*w` : mode === 'doble-mas' ? `((w - ${k})/2)*w` : `((w + ${k})/2)*w`, rhs: String(A), var: 'w', part: 1 },
    ],
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`Llama $w$ al ancho y escribe el largo en términos de $w$. Luego usa: área $=$ largo $\cdot$ ancho.`,
      r`Pasa todo a un lado para que la ecuación quede igualada a cero antes de factorizar o usar la fórmula.`,
    ],
    solution: [
      step(r`Sea $w$ el ancho en metros. El largo mide ${rel}, así que es $${largoTex}$.`),
      step(
        r`El área es largo por ancho. Escribe la ecuación y llévala a la forma estándar $aw^2 + bw + c = 0$.`,
        r`w(${largoTex}) = ${A} \;\Rightarrow\; ${fmt.quadratic(a, b, -A, 'w')} = 0`,
      ),
      ...steps,
      step(
        r`Una longitud no puede ser negativa: descarta $w = ${fmt.num(neg)}$ y conserva el ancho positivo.`,
        r`w = ${w0}\ \text{m}`,
        { prompt: r`¿Cuánto mide el ancho, en metros?`, answer: ans.num(w0) },
      ),
      step(r`Calcula el largo sustituyendo en $${largoTex}$.`, r`\text{largo} = ${mode === 'mas' ? `${w0} + ${k}` : mode === 'doble-mas' ? `2(${w0}) + ${k}` : `2(${w0}) - ${k}`} = ${L0}\ \text{m}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: movimiento vertical (h = h0 + v t − 5t²)                        */
/* -------------------------------------------------------------------------- */

const OBJETOS = ['una pelota', 'una piedra', 'un balón', 'una flecha', 'un cohete de juguete'];

function proyectil(rng: Rng, level: Level): Problem {
  const obj = rng.pick(OBJETOS);
  const name = rng.pick(NAMES);
  const fem = obj.startsWith('una');

  type Kind = 'suelo' | 'alturas' | 'abajo' | 'segunda';
  const kind: Kind = level === 1 ? 'suelo' : level === 2 ? rng.pick(['suelo', 'alturas'] as const) : rng.pick(['abajo', 'segunda'] as const);

  if (kind === 'suelo') {
    let t1 = 4;
    let t2 = 1;
    for (let i = 0; i < 100; i++) {
      t1 = rng.int(3, level === 1 ? 5 : 6);
      t2 = rng.int(1, t1 - 1);
      if (5 * t1 * t2 <= 80) break;
    }
    const v = 5 * (t1 - t2);
    const h0 = 5 * t1 * t2;
    const hTex = fmt.terms([[-5, 't^{2}'], [v, 't'], [h0, '']]);
    const hEx = ex.terms([[-5, 't^2'], [v, 't'], [h0, '']]);
    const { steps, roots } = quadSteps(-5, v, h0, 't');
    const neg = roots.find((q) => q.sign() < 0)!;
    return {
      variant: 'proyectil',
      statement: r`${name} lanza ${obj} hacia arriba desde lo alto de un edificio. Su altura sobre el suelo, en metros, a los $t$ segundos es $h(t) = ${hTex}$. ¿Cuántos segundos tarda en llegar al suelo?`,
      answer: ans.num(t1, { unit: 's' }),
      oracle: { kind: 'roots', lhs: hEx, rhs: '0', var: 't' },
      seconds: 100,
      hints: [
        r`Cuando llega al suelo, su altura es $0$: iguala $h(t) = 0$.`,
        r`El coeficiente de $t^2$ es negativo; puedes dividir toda la ecuación entre $-5$ antes de factorizar.`,
      ],
      solution: [
        step(r`Llegar al suelo significa que la altura es cero. Iguala $h(t)$ a $0$.`, r`${hTex} = 0`),
        ...steps,
        step(
          r`El tiempo no puede ser negativo (el lanzamiento ocurre en $t = 0$): descarta $t = ${fmt.num(neg)}$.`,
          r`t = ${t1}\ \text{s}`,
          { prompt: r`¿Cuántos segundos tarda en llegar al suelo?`, answer: ans.num(t1) },
        ),
      ],
    };
  }

  if (kind === 'alturas') {
    // Alcanza la altura H dos veces: al subir (a) y al bajar (b).
    const a = rng.int(1, 4);
    const b = rng.int(a + 1, 7);
    const h0 = rng.pick([0, 10, 20, 30]);
    const v = 5 * (a + b);
    const H = h0 + 5 * a * b;
    const hTex = fmt.terms([[-5, 't^{2}'], [v, 't'], [h0, '']]);
    const hEx = ex.terms([[-5, 't^2'], [v, 't'], [h0, '']]);
    const { steps } = quadSteps(-5, v, h0 - H, 't');
    const origen = h0 === 0 ? 'desde el suelo' : 'desde una plataforma';
    return {
      variant: 'proyectil',
      statement: r`${name} lanza ${obj} hacia arriba ${origen}. Su altura, en metros, a los $t$ segundos es $h(t) = ${hTex}$. ¿En qué momentos, en segundos, está a $${H}$ m de altura?`,
      answer: ans.set([a, b], { label: 't' }),
      oracle: { kind: 'roots', lhs: hEx, rhs: String(H), var: 't' },
      seconds: 130,
      hints: [
        r`Iguala $h(t)$ a $${H}$ y pasa todo a un lado: la ecuación queda igualada a cero.`,
        r`Hay dos instantes: uno cuando sube y otro cuando baja. Las dos soluciones positivas sirven.`,
      ],
      solution: [
        step(r`Iguala la altura a $${H}$ m.`, r`${hTex} = ${H}`),
        step(r`Pasa $${H}$ al lado izquierdo para igualar a cero.`, r`${fmt.terms([[-5, 't^{2}'], [v, 't'], [h0 - H, '']])} = 0`),
        ...steps,
        step(
          r`Las dos soluciones son positivas y tienen sentido: la altura $${H}$ m se alcanza al subir ($t = ${a}$ s) y otra vez al bajar ($t = ${b}$ s).`,
          r`t = ${a} \quad \text{o} \quad t = ${b}`,
        ),
      ],
    };
  }

  if (kind === 'abajo') {
    // Lanzado hacia abajo: h = h0 − v t − 5t². Llega al suelo en t1; la otra raíz es −t2 (t2 > t1).
    let t1 = 2;
    let t2 = 4;
    for (let i = 0; i < 100; i++) {
      t1 = rng.int(1, 4);
      t2 = rng.int(t1 + 1, 7);
      if (5 * t1 * t2 <= 100) break;
    }
    const v = 5 * (t2 - t1);
    const h0 = 5 * t1 * t2;
    const hTex = fmt.terms([[-5, 't^{2}'], [-v, 't'], [h0, '']]);
    const hEx = ex.terms([[-5, 't^2'], [-v, 't'], [h0, '']]);
    const { steps, roots } = quadSteps(-5, -v, h0, 't');
    const neg = roots.find((q) => q.sign() < 0)!;
    return {
      variant: 'proyectil',
      statement: r`Desde un puente, ${name} lanza ${obj} hacia abajo con rapidez inicial. La altura sobre el agua, en metros, a los $t$ segundos es $h(t) = ${hTex}$. ¿Cuántos segundos pasan hasta que llega al agua?`,
      answer: ans.num(t1, { unit: 's' }),
      oracle: { kind: 'roots', lhs: hEx, rhs: '0', var: 't' },
      seconds: 110,
      hints: [
        r`Llegar al agua significa $h(t) = 0$.`,
        r`Divide la ecuación entre $-5$ para que el coeficiente de $t^2$ sea $1$ y factoriza. Recuerda que el tiempo no puede ser negativo.`,
      ],
      solution: [
        step(r`Llegar al agua significa altura cero. Iguala $h(t)$ a $0$.`, r`${hTex} = 0`),
        ...steps,
        step(
          r`Como el tiempo no puede ser negativo, descarta $t = ${fmt.num(neg)}$.`,
          r`t = ${t1}\ \text{s}`,
          { prompt: r`¿Cuántos segundos tarda en llegar al agua?`, answer: ans.num(t1) },
        ),
      ],
    };
  }

  // 'segunda': la altura H se alcanza al subir y al bajar; se pregunta por la segunda vez.
  const a = rng.int(1, 4);
  const b = rng.int(a + 1, 7);
  const h0 = rng.pick([10, 15, 20, 25, 30, 35, 40]);
  const v = 5 * (a + b);
  const H = h0 + 5 * a * b;
  const hTex = fmt.terms([[-5, 't^{2}'], [v, 't'], [h0, '']]);
  const hEx = ex.terms([[-5, 't^2'], [v, 't'], [h0, '']]);
  const { steps } = quadSteps(-5, v, h0 - H, 't');
  return {
    variant: 'proyectil',
    statement: r`${name} lanza ${obj} hacia arriba desde una terraza. Su altura, en metros, a los $t$ segundos es $h(t) = ${hTex}$. ${fem ? 'La' : 'El'} ${obj.split(' ').slice(1).join(' ')} pasa dos veces por los $${H}$ m de altura. ¿A los cuántos segundos pasa por segunda vez, cuando va de bajada?`,
    answer: ans.num(b, { unit: 's' }),
    oracle: { kind: 'roots', lhs: hEx, rhs: String(H), var: 't' },
    seconds: 130,
    hints: [
      r`Iguala $h(t)$ a $${H}$ y lleva todo a un lado. Obtendrás dos tiempos positivos.`,
      r`Pasa por esa altura primero subiendo (tiempo menor) y después bajando (tiempo mayor).`,
    ],
    solution: [
      step(r`Iguala la altura a $${H}$ m y pasa todo al lado izquierdo.`, r`${fmt.terms([[-5, 't^{2}'], [v, 't'], [h0 - H, '']])} = 0`),
      ...steps,
      step(
        r`Las dos soluciones son positivas: $t = ${a}$ s (subiendo) y $t = ${b}$ s (bajando). La pregunta es por la segunda vez, la de bajada: la mayor.`,
        r`t = ${b}\ \text{s}`,
        { prompt: r`¿Cuál de los dos tiempos es el de bajada? (escribe el mayor)`, answer: ans.num(b) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: números                                                        */
/* -------------------------------------------------------------------------- */

function numeros(rng: Rng, level: Level): Problem {
  type Kind = 'consecutivos' | 'suma-producto' | 'cuadrado-mas' | 'suma-cuadrados';
  const kind: Kind =
    level === 1 ? 'consecutivos' : level === 2 ? rng.pick(['suma-producto', 'cuadrado-mas'] as const) : rng.pick(['suma-cuadrados', 'cuadrado-mas', 'suma-producto'] as const);

  if (kind === 'consecutivos') {
    const n = rng.int(3, 12);
    const N = n * (n + 1);
    const { steps, roots } = quadSteps(1, 1, -N, 'x');
    const neg = roots.find((q) => q.sign() < 0)!;
    return {
      variant: 'numeros',
      statement: r`El producto de dos enteros consecutivos positivos es $${N}$. ¿Cuáles son los números?`,
      answer: ans.multi([
        [r`Menor`, ans.num(n)],
        [r`Mayor`, ans.num(n + 1)],
      ]),
      oracle: [
        { kind: 'roots', lhs: 'x*(x + 1)', rhs: String(N), var: 'x', part: 0 },
        { kind: 'roots', lhs: '(x - 1)*x', rhs: String(N), var: 'x', part: 1 },
      ],
      seconds: 90,
      hints: [
        r`Si el menor es $x$, el siguiente entero es $x + 1$.`,
        r`Escribe el producto igual a $${N}$, desarrolla y pasa todo a un lado.`,
      ],
      solution: [
        step(r`Sea $x$ el entero menor. El consecutivo es $x + 1$.`),
        step(r`Su producto es $${N}$. Desarrolla y lleva todo al lado izquierdo.`, r`x(x + 1) = ${N} \;\Rightarrow\; x^{2} + x - ${N} = 0`),
        ...steps,
        step(
          r`Los números deben ser positivos: descarta $x = ${fmt.num(neg)}$. El menor es $${n}$ y el mayor es $${n} + 1 = ${n + 1}$.`,
          r`${n} \cdot ${n + 1} = ${N}`,
          { prompt: r`¿Cuál es el entero menor?`, answer: ans.num(n) },
        ),
      ],
    };
  }

  if (kind === 'suma-producto') {
    const p = rng.int(1, 8);
    const q = rng.int(p + 1, 12);
    const S = p + q;
    const P = p * q;
    const { steps } = quadSteps(1, -S, P, 'x');
    return {
      variant: 'numeros',
      statement: r`Dos números positivos suman $${S}$ y su producto es $${P}$. ¿Cuáles son? Escribe los dos valores.`,
      answer: ans.set([p, q]),
      oracle: { kind: 'roots', lhs: `x*(${S} - x)`, rhs: String(P), var: 'x' },
      seconds: 100,
      hints: [
        r`Si un número es $x$, el otro es $${S} - x$ (porque suman $${S}$).`,
        r`Iguala su producto a $${P}$. Las dos soluciones de la ecuación son los dos números.`,
      ],
      solution: [
        step(r`Sea $x$ uno de los números. Como suman $${S}$, el otro es $${S} - x$.`),
        step(
          r`Su producto es $${P}$. Desarrolla y lleva todo al lado izquierdo.`,
          r`x(${S} - x) = ${P} \;\Rightarrow\; x^{2} - ${S}x + ${P} = 0`,
        ),
        ...steps,
        step(
          r`Las dos soluciones son positivas y son justamente los dos números (si $x = ${p}$, el otro es $${S} - ${p} = ${q}$).`,
          r`${p} + ${q} = ${S}, \qquad ${p} \cdot ${q} = ${P}`,
        ),
      ],
    };
  }

  if (kind === 'cuadrado-mas') {
    // n² = a·n + s con raíces p > 0 > q y a = p + q ≥ 1.
    let p = 5;
    let q = -2;
    for (let i = 0; i < 100; i++) {
      p = rng.int(2, level === 2 ? 7 : 10);
      q = -rng.int(1, p - 1);
      if (p + q >= 1) break;
    }
    const a = p + q;
    const s = -p * q;
    const veces = a === 1 ? 'el número' : a === 2 ? 'el doble del número' : a === 3 ? 'el triple del número' : `${a} veces el número`;
    const { steps } = quadSteps(1, -a, -s, 'n');
    return {
      variant: 'numeros',
      statement: r`El cuadrado de un número es $${s}$ más que ${veces}. ¿Qué números cumplen esto?`,
      answer: ans.set([p, q], { label: 'n' }),
      oracle: { kind: 'roots', lhs: 'n^2', rhs: ex.terms([[a, 'n'], [s, '']]), var: 'n' },
      seconds: 100,
      hints: [
        r`Sea $n$ el número. «Cuadrado del número» es $n^2$, y «$${s}$ más que ${veces}» es ${a === 1 ? `$n + ${s}$` : `$${fmt.linear(a, s, 'n')}$`}.`,
        r`Lleva todo al lado izquierdo para que la ecuación quede igualada a cero.`,
      ],
      solution: [
        step(
          r`Sea $n$ el número. Traduce el enunciado: «$${s}$ más que ${veces}» es $${fmt.linear(a, s, 'n')}$, y el cuadrado del número es $n^2$.`,
          r`n^{2} = ${fmt.linear(a, s, 'n')}`,
        ),
        step(r`Pasa todo al lado izquierdo.`, r`${fmt.quadratic(1, -a, -s, 'n')} = 0`),
        ...steps,
        step(
          r`El enunciado habla de «un número», sin pedir que sea positivo, así que **las dos** soluciones sirven. Compruébalo: $${p}^2 = ${p * p}$ y ${a === 1 ? `$${p} + ${s} = ${p + s}$` : `$${a}(${p}) + ${s} = ${a * p + s}$`}.`,
          r`n = ${p} \quad \text{o} \quad n = ${q}`,
        ),
      ],
    };
  }

  // 'suma-cuadrados': x² + (x+1)² = N con x positivo.
  const n = rng.int(2, 9);
  const N = 2 * n * n + 2 * n + 1;
  const { steps, roots } = quadSteps(2, 2, 1 - N, 'x');
  const neg = roots.find((q) => q.sign() < 0)!;
  return {
    variant: 'numeros',
    statement: r`La suma de los cuadrados de dos enteros consecutivos positivos es $${N}$. ¿Cuáles son los enteros?`,
    answer: ans.multi([
      [r`Menor`, ans.num(n)],
      [r`Mayor`, ans.num(n + 1)],
    ]),
    oracle: [
      { kind: 'roots', lhs: 'x^2 + (x + 1)^2', rhs: String(N), var: 'x', part: 0 },
      { kind: 'roots', lhs: '(x - 1)^2 + x^2', rhs: String(N), var: 'x', part: 1 },
    ],
    seconds: 130,
    hints: [
      r`Si el menor es $x$, el mayor es $x + 1$. Eleva cada uno al cuadrado y suma.`,
      r`Desarrolla $(x + 1)^2 = x^2 + 2x + 1$ y reduce términos semejantes antes de igualar a cero.`,
    ],
    solution: [
      step(r`Sea $x$ el entero menor; el siguiente es $x + 1$. La suma de sus cuadrados es $${N}$.`, r`x^{2} + (x + 1)^{2} = ${N}`),
      step(
        r`Desarrolla $(x + 1)^2$, reduce términos semejantes y pasa todo a un lado.`,
        r`2x^{2} + 2x + 1 = ${N} \;\Rightarrow\; 2x^{2} + 2x - ${N - 1} = 0`,
      ),
      ...steps,
      step(
        r`Los enteros son positivos: descarta $x = ${fmt.num(neg)}$. El menor es $${n}$ y el mayor es $${n + 1}$.`,
        r`${n}^{2} + ${n + 1}^{2} = ${n * n} + ${(n + 1) * (n + 1)} = ${N}`,
        { prompt: r`¿Cuál es el entero menor?`, answer: ans.num(n) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: andador (borde uniforme) alrededor de un rectángulo            */
/* -------------------------------------------------------------------------- */

function andador(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const marco = level === 3;
  const unit = marco ? 'cm' : 'm';
  const a = marco ? rng.int(10, 24) : rng.int(3, 10);
  let b = marco ? rng.int(a + 2, 36) : rng.int(3, 12);
  const x0 = marco ? rng.int(2, 5) : rng.int(1, 3);
  if (!marco && b === a) b = a + rng.int(1, 4);
  const T = (a + 2 * x0) * (b + 2 * x0);
  const Z = T - a * b;
  const usaBorde = level === 1;

  const A2 = 4;
  const B2 = 2 * (a + b);
  const C2 = usaBorde ? -Z : a * b - T;
  const { steps, roots } = quadSteps(A2, B2, C2, 'x');
  const neg = roots.find((q) => q.sign() < 0)!;

  const fig = graph({
    x: [0, 10],
    y: [0, 7],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [1, 1], to: [9, 1], color: 'azul' },
      { from: [9, 1], to: [9, 6], color: 'azul' },
      { from: [9, 6], to: [1, 6], color: 'azul' },
      { from: [1, 6], to: [1, 1], color: 'azul' },
      { from: [2, 2], to: [8, 2], color: 'naranja' },
      { from: [8, 2], to: [8, 5], color: 'naranja' },
      { from: [8, 5], to: [2, 5], color: 'naranja' },
      { from: [2, 5], to: [2, 2], color: 'naranja' },
    ],
    labels: [
      { x: 5, y: 3.5, text: `${a} \\times ${b}\\ \\text{${unit}}`, color: 'naranja' },
      { x: 1.5, y: 3.5, text: 'x', color: 'azul' },
      { x: 5, y: 1.5, text: 'x', color: 'azul' },
    ],
    alt: `Esquema, sin escala: un rectángulo interior naranja de ${a} por ${b} ${unit === 'm' ? 'metros' : 'centímetros'} rodeado por una franja de ancho uniforme equis, limitada por un rectángulo exterior azul.`,
  });

  const objeto = marco
    ? `una fotografía de $${a}$ cm por $${b}$ cm`
    : `un jardín rectangular de $${a}$ m por $${b}$ m`;
  const borde = marco ? 'un marco' : 'un andador';
  const dato = usaBorde
    ? r`El andador ocupa $${Z}\ \text{m}^2$.`
    : marco
      ? r`El área total (fotografía y marco) es de $${T}\ \text{cm}^2$.`
      : r`El área total (jardín y andador) es de $${T}\ \text{m}^2$.`;
  const preg = marco ? '¿Cuánto mide el ancho del marco?' : '¿Cuánto mide el ancho del andador?';

  const ecuacion = usaBorde
    ? r`(${a} + 2x)(${b} + 2x) - ${a} \cdot ${b} = ${Z}`
    : r`(${a} + 2x)(${b} + 2x) = ${T}`;

  return {
    variant: 'andador',
    statement: r`${name} rodea ${objeto} con ${borde} de ancho uniforme. ${dato} ${preg}`,
    figure: fig,
    answer: ans.num(x0, { unit }),
    oracle: usaBorde
      ? { kind: 'roots', lhs: `(${a} + 2x)*(${b} + 2x) - ${a * b}`, rhs: String(Z), var: 'x' }
      : { kind: 'roots', lhs: `(${a} + 2x)*(${b} + 2x)`, rhs: String(T), var: 'x' },
    seconds: marco ? 180 : 140,
    hints: [
      r`Si el ancho es $x$, el rectángulo exterior mide $${a} + 2x$ por $${b} + 2x$: el borde aparece en los dos lados.`,
      usaBorde
        ? r`Área del borde $=$ área exterior $-$ área del rectángulo interior.`
        : r`El área total es (largo exterior) $\cdot$ (ancho exterior).`,
    ],
    solution: [
      step(r`Sea $x$ el ancho del borde en ${unit === 'm' ? 'metros' : 'centímetros'}. Como rodea todo el rectángulo, cada lado crece $2x$: el rectángulo exterior mide $${a} + 2x$ por $${b} + 2x$.`),
      step(r`Plantea la ecuación con el área.`, ecuacion),
      step(
        r`Desarrolla el producto y reduce términos semejantes; deja la ecuación igualada a cero.`,
        r`${fmt.quadratic(A2, B2, C2, 'x')} = 0`,
        { prompt: r`¿Cuál es el coeficiente de $x$ en la ecuación estándar?`, answer: ans.num(B2) },
      ),
      ...steps,
      step(
        r`Un ancho no puede ser negativo: descarta $x = ${fmt.num(neg)}$.`,
        r`x = ${x0}\ \text{${unit}}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/problemas-cuadraticos',

  lesson: {
    intro: r`Muchas situaciones llevan a una ecuación cuadrática: el área de una región, la altura de un objeto lanzado al aire o dos números de los que solo conoces su producto. El método siempre es el mismo: nombrar la incógnita, traducir la historia a una ecuación, resolverla y **revisar qué soluciones tienen sentido en el contexto**. Aquí es donde el álgebra se encuentra con la vida real.`,

    visual: {
      text: r`En la primera figura, el \azul{ancho} del rectángulo es $\azul{x}$ y su \naranja{largo} es $\naranja{x + 3}$. Como el área es largo por ancho, la historia se convierte en $\azul{x}(\naranja{x + 3}) = 28$, es decir, $x^2 + 3x - 28 = 0$. Al factorizar, $(x + 7)(x - 4) = 0$: dos soluciones, pero solo una es una medida posible.

En la segunda figura la curva \azul{azul} es la altura de una pelota en el tiempo. El punto \verde{verde} es el instante en que toca el suelo, $t = 5$. El punto \rojo{rojo} (hueco) también es solución de la ecuación $h(t) = 0$, pero cae en $t = -1$, antes del lanzamiento: el álgebra lo da, el contexto lo descarta.`,
      figures: [
        {
          figure: graph({
            x: [0, 10],
            y: [0, 7],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              { from: [1, 1], to: [8, 1], color: 'naranja', label: r`x + 3` },
              { from: [8, 1], to: [8, 5], color: 'azul', label: r`x` },
              { from: [8, 5], to: [1, 5], color: 'naranja' },
              { from: [1, 5], to: [1, 1], color: 'azul' },
            ],
            labels: [{ x: 4.5, y: 3, text: r`A = 28`, color: 'gris' }],
            alt: `Un rectángulo cuyo largo, en naranja, mide equis más tres y cuyo ancho, en azul, mide equis. En el centro dice que el área es veintiocho.`,
          }),
          caption: r`Largo $\naranja{x + 3}$, ancho $\azul{x}$ y área $28$: $\azul{x}(\naranja{x+3}) = 28$.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-10, 55],
            fns: [
              { expr: '-5x^2 + 20x + 25', color: 'azul', domain: [0, 5.4] },
              { expr: '-5x^2 + 20x + 25', color: 'gris', dashed: true, domain: [-1.4, 0] },
            ],
            points: [
              { x: 5, y: 0, color: 'verde', label: r`t = 5` },
              { x: -1, y: 0, color: 'rojo', open: true, label: r`t = -1` },
            ],
            xLabel: 't',
            yLabel: 'h',
            alt: `Parábola que abre hacia abajo: la altura de una pelota con el tiempo. Corta el eje horizontal en t igual a cinco, punto verde, y en t igual a menos uno, punto rojo hueco, antes del lanzamiento.`,
          }),
          caption: r`$h(t) = -5t^2 + 20t + 25$. Las dos soluciones de $h(t) = 0$ son $t = 5$ \verde{(sirve)} y $t = -1$ \rojo{(se descarta)}.`,
        },
      ],
    },

    auditory: {
      script:
        'Un problema verbal con una ecuación cuadrática se resuelve en cuatro tiempos. ' +
        'Primero, decide qué vas a llamar equis: el ancho de un terreno, los segundos que pasan, o un número desconocido. ' +
        'Segundo, traduce la historia a una ecuación. Si hablan de un área, multiplica largo por ancho. Si hablan de una pelota que sube y baja, usa la fórmula de su altura. ' +
        'Tercero, pasa todo a un lado, deja el otro lado en cero, y resuelve, ya sea factorizando o con la fórmula general. ' +
        'Y cuarto, el paso que más se olvida: pregúntate si cada solución tiene sentido. Un ancho no puede ser negativo, y un tiempo tampoco, así que esas respuestas se descartan. ' +
        'Pero ojo: a veces las dos soluciones sirven, como cuando una pelota pasa por la misma altura al subir y al bajar. ' +
        'Por eso, al final, siempre revisa con el contexto de la historia, no solo con el álgebra.',
      mnemonic: 'Nombrar, plantear, resolver, revisar: la última R te salva de una respuesta imposible.',
      selfTalk: 'Piensa en una pelota que sube y baja: ¿por qué una ecuación cuadrática da dos tiempos y cuándo sirven los dos?',
    },

    reading: {
      text: r`**Procedimiento.** Para resolver un problema verbal que lleva a una ecuación cuadrática:

1. **Define la incógnita** con una letra y sus unidades («$w$ es el ancho en metros»). Expresa las demás cantidades en términos de ella.
2. **Plantea la ecuación** usando una relación conocida: área $=$ largo $\cdot$ ancho; producto o suma de números; la altura de un objeto lanzado verticalmente.
3. **Escribe la ecuación en forma estándar** $ax^2 + bx + c = 0$ y resuélvela por factorización o con la fórmula general $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.
4. **Interpreta** cada solución: descarta las que no tengan sentido (longitudes, tiempos o cantidades de objetos negativas) y responde con unidades.

**Modelo de movimiento vertical.** Si un objeto se lanza con rapidez inicial $v_0$ (en m/s, positiva hacia arriba) desde una altura $h_0$ (en m), su altura a los $t$ segundos es, aproximadamente, $h(t) = h_0 + v_0 t - 5t^2$ para $t \ge 0$.

**Notas.**

- Una ecuación cuadrática puede tener dos soluciones válidas (por ejemplo, la misma altura al subir y al bajar) o solo una.
- Un borde de ancho uniforme $x$ alrededor de un rectángulo de $a \times b$ da un rectángulo exterior de $(a + 2x) \times (b + 2x)$.
- Si $b^2 - 4ac$ no es un cuadrado perfecto, la respuesta es irracional: usa la fórmula y redondea al final.`,
      terms: [
        { term: 'Forma estándar', def: r`Ecuación cuadrática escrita como $ax^2 + bx + c = 0$ con $a \neq 0$.` },
        { term: 'Solución extraña (o inválida)', def: r`Solución de la ecuación que no cumple las condiciones del problema, por ejemplo una longitud negativa.` },
        { term: 'Movimiento vertical', def: r`Modelo $h(t) = h_0 + v_0 t - 5t^2$ para la altura de un objeto lanzado verticalmente (con $g \approx 10\ \text{m/s}^2$).` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $v$ (rapidez inicial) y $h_0$ (altura de lanzamiento) y observa la trayectoria de la pelota. Antes de mover, **predice**: si aumentas $h_0$, ¿el punto donde la curva toca el suelo se mueve a la derecha o a la izquierda? Luego consigue que la pelota tarde exactamente 4 segundos en caer (usa la lectura del tiempo). Anota los valores de $v$ y $h_0$ que encontraste y comprueba con la ecuación $-5t^2 + vt + h_0 = 0$ que $t = 4$ es solución. ¿Qué pasa con la otra solución de la ecuación? Ubícala en la gráfica.`,
      explore: {
        params: [
          { name: 'v', label: r`v`, min: 0, max: 30, step: 5, value: 15 },
          { name: 'h', label: r`h_0`, min: 0, max: 40, step: 5, value: 20 },
        ],
        graph: graph({
          x: [-3, 8],
          y: [-15, 95],
          fns: [{ expr: '-5x^2 + v*x + h', color: 'azul' }],
          points: [{ x: '(v + sqrt(v^2 + 20h))/10', y: 0, color: 'verde', label: r`\text{suelo}` }],
          xLabel: 't',
          yLabel: 'h',
          alt: `Parábola que abre hacia abajo con la altura de una pelota según el tiempo; un punto verde marca el instante en que llega al suelo.`,
        }),
        readouts: [
          { label: r`Tiempo en llegar al suelo (s)`, expr: '(v + sqrt(v^2 + 20h))/10', decimals: 2 },
          { label: r`Altura máxima (m)`, expr: 'h + v^2/20', decimals: 1 },
        ],
        prompt: r`La curva \azul{azul} es $h(t) = -5t^2 + vt + h_0$. El punto \verde{verde} es la solución positiva de $h(t) = 0$. Cambia $v$ y $h_0$ y observa cómo se mueve.`,
      },
    },

    formulas: [
      r`h(t) = h_0 + v_0 t - 5t^{2}`,
      r`ax^{2} + bx + c = 0 \;\Rightarrow\; x = \frac{-b \pm \sqrt{b^{2} - 4ac}}{2a}`,
      r`\text{borde uniforme } x:\ (a + 2x)(b + 2x)`,
    ],

    mistakes: [
      {
        wrong: r`El ancho es $w = 4$ o $w = -7$ metros.`,
        right: r`El ancho es $w = 4$ m (se descarta $-7$).`,
        why: r`El álgebra da dos soluciones, pero una longitud no puede ser negativa. Antes de responder, pregúntate si cada solución tiene sentido en la historia.`,
      },
      {
        wrong: r`$x(x + 3) = 28 \;\Rightarrow\; x = 28$ o $x + 3 = 28$`,
        right: r`$x^2 + 3x - 28 = 0 \;\Rightarrow\; (x + 7)(x - 4) = 0$`,
        why: r`La propiedad del producto cero solo funciona cuando el producto es igual a **cero**. Si es $28$, primero lleva todo a un lado.`,
      },
      {
        wrong: r`«El largo mide 3 m más que el ancho» $\Rightarrow$ largo $= 3w$`,
        right: r`largo $= w + 3$`,
        why: r`«Más que» indica suma, no multiplicación. Traduce con cuidado: «el doble de» multiplica, «más que» suma.`,
      },
    ],

    realWorld: r`Los ingenieros calculan cuánto tardará un objeto en caer o alcanzar cierta altura, y los arquitectos hallan las dimensiones de una habitación o un andador a partir del área disponible: todo con ecuaciones cuadráticas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'proyectil':
        return proyectil(rng, level);
      case 'numeros':
        return numeros(rng, level);
      case 'andador':
        return andador(rng, level);
      default:
        return rectangulo(rng, level);
    }
  },
});
