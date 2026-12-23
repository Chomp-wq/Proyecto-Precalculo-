/**
 * Derivadas de orden superior: segunda y tercera derivada (polinomios y sumas de potencias)
 * e interpretación de la segunda derivada de la posición como aceleración.
 * (Sin producto, cociente ni cadena: solo las reglas de la potencia y de la suma.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { POS_DOMAIN, dList, evalList, needsPositive, needsRad, randTerms, sumEx, sumRadTex, sumTex, type PT } from './_reglas-a';

const VARIANTS = ['segunda', 'tercera', 'en-un-punto', 'aceleracion'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);
const primes = (k: number): string => "'".repeat(k);

/** Aplica la derivada `k` veces. */
function derivN(ts: PT[], k: number): PT[] {
  let cur = ts;
  for (let i = 0; i < k; i++) cur = dList(cur);
  return cur;
}

/** ¿Los coeficientes de una lista son razonables (sin números enormes)? */
const tidy = (ts: PT[]): boolean => ts.every((t) => t.c.d <= 24 && Math.abs(t.c.n) <= 500);

/* -------------------------------------------------------------------------- */
/*  Funciones del ejercicio                                                    */
/* -------------------------------------------------------------------------- */

const SETS_POLY_2 = [[4, 3, 2, 0], [4, 2, 1], [3, 2, 1, 0], [5, 3, 1], [4, 3, 1, 0], [3, 2, 0], [4, 1, 0]];
const SETS_POLY_3 = [[4, 3, 2, 0], [5, 3, 1], [4, 2, 1, 0], [5, 2, 0], [4, 3, 1], [5, 4, 2]];
const SETS_MIX = [[3, 2], [3, 1, 0], [2, 0], [4, 1], [3, 0], [4, 2]];
const EXTRAS = [f(-1), f(-2), f(1, 2), f(-1, 2), f(3, 2)];

/** Suma de potencias para derivar `order` veces, según el nivel. */
function pickFunction(rng: Rng, level: Level, order: 2 | 3): PT[] {
  for (let i = 0; i < 200; i++) {
    let ts: PT[];
    if (level === 1) {
      ts = randTerms(rng, rng.pick(order === 2 ? SETS_POLY_2 : SETS_POLY_3), 5);
    } else if (level === 2) {
      ts = randTerms(rng, [...rng.pick(SETS_MIX), rng.pick(EXTRAS)], 5);
    } else {
      const pool = [f(5, 2), f(3, 2), f(1, 2), f(-1, 2), f(-1), f(-2), f(-3), f(3), f(2)];
      ts = randTerms(rng, rng.pickN(pool, rng.int(3, 4)), 4, 0.3);
    }
    const res = derivN(ts, order);
    const multi = res.length >= 2;
    const nonPoly = ts.some((t) => !t.p.isInt() || t.p.sign() < 0);
    if (!multi || !tidy(res) || !tidy(derivN(ts, 1))) continue;
    if (level >= 2 && !nonPoly) continue;
    if (level === 1 && nonPoly) continue;
    return ts;
  }
  return randTerms(rng, [4, 2, 1], 4);
}

/** Cómo se llama la función en el enunciado y en la solución. */
interface Naming {
  fn: string;
  d: (k: number) => string;
  /** Notación de Leibniz para la derivada k-ésima (solo k = 2, 3). */
  leibniz: (k: number) => string;
}

const NAMING_F: Naming = {
  fn: 'f(x)',
  d: (k) => `f${primes(k)}(x)`,
  leibniz: (k) => r`\frac{d^{${k}}f}{dx^{${k}}}`,
};
const NAMING_Y: Naming = {
  fn: 'y',
  d: (k) => `y${primes(k)}`,
  leibniz: (k) => r`\frac{d^{${k}}y}{dx^{${k}}}`,
};

function ordinal(k: number): string {
  return k === 2 ? 'segunda' : 'tercera';
}

/** Pasos de la solución: reescribir (si hace falta) y derivar `order` veces. */
function derivSteps(ts: PT[], order: 2 | 3, nm: Naming, showRad: boolean): ReturnType<typeof step>[] {
  const out: ReturnType<typeof step>[] = [];
  const dom = (list: PT[]): Record<string, [number, number]> | undefined => (needsPositive(list) ? POS_DOMAIN : undefined);
  if (showRad) {
    out.push(
      step(r`Reescribe los radicales y las fracciones como potencias de $x$ para poder usar la regla de la potencia en cada término.`, r`${nm.fn} = ${sumTex(ts)}`),
    );
  }
  let cur = ts;
  for (let k = 1; k <= order; k++) {
    const next = dList(cur);
    const text =
      k === 1
        ? r`Deriva término a término con la regla de la potencia: el exponente baja como factor y disminuye en uno.`
        : k === 2
          ? order === 2
            ? r`La segunda derivada es la derivada de la primera: deriva $${nm.d(1)}$ con las mismas reglas.`
            : r`Deriva otra vez el resultado anterior (la derivada de $${nm.d(1)}$).`
          : r`Deriva una vez más: la tercera derivada es la derivada de $${nm.d(2)}$.`;
    const ask =
      k === order - 1 || (order === 2 && k === 1)
        ? { prompt: r`¿Cuánto vale $${nm.d(k)}$?`, answer: ans.expr(sumEx(next), { domain: dom([...ts, ...next]) }) }
        : undefined;
    out.push(step(text, r`${nm.d(k)} = ${sumTex(next)}`, ask));
    cur = next;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1 y 2: f'' o f''' como expresión                                  */
/* -------------------------------------------------------------------------- */

function derivadaOrden(rng: Rng, level: Level, order: 2 | 3): Problem {
  const ts = pickFunction(rng, level, order);
  const res = derivN(ts, order);
  const rad = ts.some((t) => needsRad(t));
  const showRad = rad && rng.bool(0.6);
  const fx = showRad ? sumRadTex(ts) : sumTex(ts);
  const useY = rng.bool(0.3);
  const nm = useY ? NAMING_Y : NAMING_F;
  const posDomain = needsPositive([...ts, ...res]);
  const statement = useY
    ? rng.bool()
      ? r`Si $y = ${fx}$, halla $${nm.leibniz(order)}$.`
      : r`Calcula $y${primes(order)}$ para $y = ${fx}$.`
    : rng.bool()
      ? r`Halla $f${primes(order)}(x)$ si $f(x) = ${fx}$.`
      : r`Calcula la ${ordinal(order)} derivada de $f(x) = ${fx}$.`;
  const solution = derivSteps(ts, order, nm, showRad);
  const last = solution[solution.length - 1];
  if (rad) last.text += ' Si lo prefieres, puedes dejarla con exponentes o volver a escribirla con radicales y fracciones.';
  return {
    variant: order === 2 ? 'segunda' : 'tercera',
    statement,
    answer: ans.expr(sumEx(res), { domain: posDomain ? POS_DOMAIN : undefined }),
    oracle: { kind: 'derivative', f: sumEx(ts), order },
    seconds: level === 1 ? 75 : level === 2 ? 110 : 150,
    hints: [
      order === 2
        ? r`La segunda derivada es la derivada de la primera: calcula $f'$ y después deriva ese resultado.`
        : r`Deriva tres veces, una tras otra: cada resultado es la función que derivas en el paso siguiente.`,
      rad
        ? r`Antes de derivar, escribe los radicales y las fracciones como potencias ($\sqrt{x} = x^{1/2}$, $\frac{1}{x^{2}} = x^{-2}$). Cada derivada multiplica por el exponente y lo reduce en uno.`
        : r`Cada derivada multiplica el coeficiente por el exponente y baja el exponente en uno; los términos constantes desaparecen.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de f'' (o f''') en un punto                              */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const order: 2 | 3 = level === 3 && rng.bool(0.4) ? 3 : 2;
  for (let i = 0; i < 100; i++) {
    const ts = pickFunction(rng, level, order);
    const hasFrac = ts.some((t) => !t.p.isInt());
    const a = hasFrac ? rng.pick([4, 9]) : level === 1 ? rng.pick([1, 2, 3, -1, -2]) : rng.pick([-3, -2, -1, 1, 2, 3]);
    const A = f(a);
    const res = derivN(ts, order);
    const value = evalList(res, A);
    if (value.isZero() || value.d > 64 || Math.abs(value.n) > 5000) continue;
    const d1 = dList(ts);
    const posDomain = needsPositive(ts);
    const showRad = ts.some((t) => needsRad(t)) && rng.bool(0.6);
    const fx = showRad ? sumRadTex(ts) : sumTex(ts);
    const dName = `f${primes(order)}`;
    const mid = derivN(ts, order - 1);
    const steps = [];
    if (showRad) steps.push(step(r`Reescribe los radicales y las fracciones como potencias de $x$.`, r`f(x) = ${sumTex(ts)}`));
    steps.push(
      step(r`Primero deriva con la regla de la potencia: no sustituyas todavía, porque la derivada de un número es $0$.`, r`f'(x) = ${sumTex(d1)}`, {
        prompt: r`¿Cuánto vale $f'(x)$?`,
        answer: ans.expr(sumEx(d1), { domain: posDomain ? POS_DOMAIN : undefined }),
      }),
    );
    if (order === 3) steps.push(step(r`Deriva otra vez.`, r`f''(x) = ${sumTex(mid)}`));
    steps.push(step(order === 3 ? r`Deriva por tercera vez.` : r`Deriva el resultado: esta es la segunda derivada.`, r`${dName}(x) = ${sumTex(res)}`));
    steps.push(step(r`Ahora sí, sustituye $x = ${a}$ y calcula.`, r`${dName}(${a}) = ${sumTex(res).replace(/x/g, `\\left(${a}\\right)`)} = ${fmt.num(value)}`));
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${fx}$, calcula $${dName}(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(value),
      oracle: { kind: 'derivative', f: sumEx(ts), order, at: a },
      seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
      hints: [
        r`Primero encuentra la función $${dName}(x)$ derivando ${order === 2 ? 'dos' : 'tres'} veces y solo al final sustituye $x = ${a}$.`,
        hasFrac
          ? r`Con exponentes fraccionarios, $x = ${a}$ se elige para que la raíz sea exacta: recuerda que $${a}^{1/2} = ${Math.sqrt(a)}$.`
          : r`Al sustituir un número negativo, ponlo entre paréntesis y respeta el signo de las potencias.`,
      ],
      solution: steps,
    };
  }
  throw new Error('orden-superior: no se pudo generar en-un-punto');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: aceleración                                                    */
/* -------------------------------------------------------------------------- */

interface Ctx {
  what: string;
  sU: string;
  tU: string;
  vU: string;
  aU: string;
  vTex: string;
  aTex: string;
}

const CONTEXTS: Ctx[] = [
  { what: 'una partícula que se mueve sobre una recta', sU: 'metros', tU: 'segundos', vU: 'm/s', aU: 'm/s²', vTex: String.raw`\text{m/s}`, aTex: String.raw`\text{m/s}^{2}` },
  { what: 'un carrito sobre un riel recto', sU: 'centímetros', tU: 'segundos', vU: 'cm/s', aU: 'cm/s²', vTex: String.raw`\text{cm/s}`, aTex: String.raw`\text{cm/s}^{2}` },
  { what: 'un tren en un tramo recto de vía', sU: 'kilómetros', tU: 'horas', vU: 'km/h', aU: 'km/h²', vTex: String.raw`\text{km/h}`, aTex: String.raw`\text{km/h}^{2}` },
  { what: 'una cápsula en un tubo vertical', sU: 'metros', tU: 'segundos', vU: 'm/s', aU: 'm/s²', vTex: String.raw`\text{m/s}`, aTex: String.raw`\text{m/s}^{2}` },
];

const polyT = (p: Poly): string => p.toLatex('t');
const polyTEx = (p: Poly): string => p.toExpr('t');
const tOpts = { vars: ['t'] };

function aceleracion(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(CONTEXTS);
  const head = (sx: string): string =>
    r`La posición de ${ctx.what} está dada por $s(t) = ${sx}$, donde $s$ se mide en ${ctx.sU} y $t$ en ${ctx.tU}.`;

  if (level === 1) {
    for (let i = 0; i < 100; i++) {
      const s = Poly.of(rng.int(1, 3), rng.intNZ(-6, 6), rng.intNZ(-9, 9), rng.int(0, 10));
      const t0 = rng.int(1, 4);
      const v = s.deriv();
      const a = v.deriv();
      const value = a.evalNum(t0);
      if (value === 0) continue;
      return {
        variant: 'aceleracion',
        statement: r`${head(polyT(s))} Calcula la aceleración cuando $t = ${t0}$.`,
        answer: ans.num(value, { unit: ctx.aU }),
        oracle: { kind: 'derivative', f: polyTEx(s), var: 't', order: 2, at: t0 },
        seconds: 80,
        hints: [
          r`La aceleración es la segunda derivada de la posición: $a(t) = s''(t)$. Deriva dos veces respecto a $t$.`,
          r`Cuando tengas $a(t)$, sustituye $t = ${t0}$. La unidad es ${ctx.aU}.`,
        ],
        solution: [
          step(r`La velocidad es la derivada de la posición: deriva $s(t)$ con la regla de la potencia.`, r`v(t) = s'(t) = ${polyT(v)}`, {
            prompt: r`¿Cuánto vale la velocidad $v(t)$?`,
            answer: ans.expr(polyTEx(v), tOpts),
          }),
          step(r`La aceleración es la derivada de la velocidad, es decir, la segunda derivada de la posición.`, r`a(t) = v'(t) = s''(t) = ${polyT(a)}`),
          step(r`Sustituye $t = ${t0}$.`, r`a(${t0}) = ${polyT(a).replace(/t/g, `\\left(${t0}\\right)`)} = ${value}\ ${ctx.aTex}`),
        ],
      };
    }
  }

  if (level === 2) {
    for (let i = 0; i < 100; i++) {
      const quartic = rng.bool(0.5);
      const s = quartic ? Poly.of(rng.int(1, 2), rng.intNZ(-4, 4), rng.intNZ(-8, 8), rng.intNZ(-9, 9), 0) : Poly.of(rng.int(1, 3), rng.intNZ(-8, 8), rng.intNZ(-12, 12), rng.intNZ(-10, 10));
      const t0 = rng.int(2, 4);
      const v = s.deriv();
      const a = v.deriv();
      const vv = v.evalNum(t0);
      const aa = a.evalNum(t0);
      if (vv === 0 || aa === 0 || Math.abs(vv) > 400 || Math.abs(aa) > 200) continue;
      return {
        variant: 'aceleracion',
        statement: r`${head(polyT(s))} Calcula su velocidad y su aceleración cuando $t = ${t0}$.`,
        answer: ans.multi([
          [r`Velocidad en $t = ${t0}$ (${ctx.vU})`, ans.num(vv)],
          [r`Aceleración en $t = ${t0}$ (${ctx.aU})`, ans.num(aa)],
        ]),
        oracle: [
          { kind: 'derivative', f: polyTEx(s), var: 't', order: 1, at: t0, part: 0 },
          { kind: 'derivative', f: polyTEx(s), var: 't', order: 2, at: t0, part: 1 },
        ],
        seconds: 120,
        hints: [
          r`La velocidad es la primera derivada, $v(t) = s'(t)$, y la aceleración es la derivada de la velocidad, $a(t) = v'(t) = s''(t)$.`,
          r`Obtén las dos funciones primero y sustituye $t = ${t0}$ al final, en cada una por separado.`,
        ],
        solution: [
          step(r`Deriva la posición para obtener la velocidad.`, r`v(t) = s'(t) = ${polyT(v)}`, {
            prompt: r`¿Cuánto vale la velocidad $v(t)$?`,
            answer: ans.expr(polyTEx(v), tOpts),
          }),
          step(r`Deriva la velocidad para obtener la aceleración.`, r`a(t) = v'(t) = ${polyT(a)}`),
          step(
            r`Sustituye $t = ${t0}$ en cada función.`,
            r`v(${t0}) = ${polyT(v).replace(/t/g, `\\left(${t0}\\right)`)} = ${vv}\ ${ctx.vTex}, \qquad a(${t0}) = ${polyT(a).replace(/t/g, `\\left(${t0}\\right)`)} = ${aa}\ ${ctx.aTex}`,
          ),
        ],
      };
    }
  }

  // Nivel 3 (y respaldo): aceleración en el instante en que la velocidad se anula.
  const [r1, r2] = rng.distinctInts(2, 1, 6).sort((p, q) => p - q);
  const c0 = rng.int(0, 8);
  const s = Poly.of(2, -3 * (r1 + r2), 6 * r1 * r2, c0);
  const v = s.deriv(); // 6(t - r1)(t - r2)
  const a = v.deriv();
  const second = rng.bool();
  const tStar = second ? r2 : r1;
  const value = a.evalNum(tStar);
  const when = second ? 'por segunda vez' : 'por primera vez';
  return {
    variant: 'aceleracion',
    statement: r`${head(polyT(s))} Calcula la aceleración en el instante en que el objeto está en reposo ${when} (con $t \geq 0$).`,
    answer: ans.num(value, { unit: ctx.aU }),
    oracle: { kind: 'derivative', f: polyTEx(s), var: 't', order: 2, at: tStar },
    seconds: 180,
    hints: [
      r`Está en reposo cuando la velocidad es cero: resuelve $s'(t) = 0$. La ecuación que sale se puede factorizar.`,
      r`Con el instante de reposo ya elegido, usa $a(t) = s''(t)$ y sustituye ese valor de $t$.`,
    ],
    solution: [
      step(r`La velocidad es la primera derivada de la posición.`, r`v(t) = s'(t) = ${polyT(v)}`),
      step(
        r`Reposo significa velocidad cero. Factoriza $v(t)$ (primero saca el factor $6$) e iguala a cero.`,
        r`6\left(t^{2} - ${r1 + r2}t + ${r1 * r2}\right) = 6(t - ${r1})(t - ${r2}) = 0 \;\Rightarrow\; t = ${r1} \ \text{o}\ t = ${r2}`,
        { prompt: r`¿En qué instante está en reposo ${when}?`, answer: ans.num(tStar) },
      ),
      step(r`Deriva la velocidad para obtener la aceleración.`, r`a(t) = v'(t) = s''(t) = ${polyT(a)}`),
      step(r`Evalúa la aceleración en $t = ${tStar}$.`, r`a(${tStar}) = ${polyT(a).replace(/t/g, `\\left(${tStar}\\right)`)} = ${value}\ ${ctx.aTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/orden-superior',

  lesson: {
    intro: r`La **segunda derivada** de $f$ es la derivada de su derivada: se escribe $f''$ y mide qué tan rápido cambia la razón de cambio. Si vuelves a derivar obtienes la tercera derivada $f'''$, y así sucesivamente. Cuando $s(t)$ es la posición de un objeto, $s'$ es su velocidad y $s''$ es su **aceleración**: qué tan rápido cambia la velocidad.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \frac{x^{3}}{3} - x$. La curva \naranja{naranja} es su derivada, $f'(x) = x^{2} - 1$: en cada $x$ da la pendiente de la azul. Y la curva \verde{verde} es la segunda derivada, $f''(x) = 2x$: en cada $x$ da la pendiente de la naranja.

Mira a la derecha de $x = 0$: la \verde{verde} es positiva y justo ahí la \naranja{naranja} sube; a la izquierda la verde es negativa y la naranja baja. En $x = 0$ la verde vale cero y la naranja toca su punto más bajo. Cada curva se lee con la pendiente de la anterior.

La tabla muestra el patrón al derivar $x^{4}$ varias veces: el exponente baja de uno en uno y los coeficientes se multiplican.`,
      figures: [
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-3, 6],
            fns: [
              { expr: 'x^3/3 - x', color: 'azul' },
              { expr: 'x^2 - 1', color: 'naranja' },
              { expr: '2x', color: 'verde' },
            ],
            labels: [
              { x: 1.5, y: -0.9, text: r`f`, color: 'azul' },
              { x: 2.1, y: 3.7, text: r`f'`, color: 'naranja' },
              { x: 1.2, y: 3.1, text: r`f''`, color: 'verde' },
            ],
            alt: 'Tres curvas: una cúbica azul, su derivada naranja que es una parábola con mínimo en cero, y la segunda derivada verde, una recta que pasa por el origen y sube.',
          }),
          caption: r`La verde ($f''$) es la pendiente de la naranja ($f'$), y la naranja es la pendiente de la azul ($f$).`,
        },
        {
          figure: table({
            headers: [r`Derivada`, r`Resultado`, r`Si $f$ fuera posición`],
            rows: [
              [r`$f(x)$`, r`$x^{4}$`, r`posición`],
              [r`$f'(x)$`, r`$4x^{3}$`, r`velocidad`],
              [r`$f''(x)$`, r`$12x^{2}$`, r`aceleración`],
              [r`$f'''(x)$`, r`$24x$`, r`—`],
            ],
            alt: 'Tabla con las derivadas sucesivas de equis a la cuarta: cuatro equis al cubo, doce equis al cuadrado y veinticuatro equis, y el significado de las dos primeras como velocidad y aceleración.',
          }),
          caption: r`Cada fila es la derivada de la anterior: $4$, luego $4\cdot 3 = 12$, luego $12\cdot 2 = 24$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que vas en un coche. La posición te dice dónde estás. La primera derivada de la posición es la velocidad: qué tan rápido cambia tu posición. ' +
        'Ahora la pregunta clave: ¿qué tan rápido cambia la velocidad? Eso es la aceleración, y es la derivada de la derivada. Por eso se llama segunda derivada. ' +
        'Para calcularla no hay nada nuevo. Derivas la función y, al resultado, lo vuelves a derivar con las mismas reglas. ' +
        'Por ejemplo, tomemos equis a la cuarta. La primera derivada es cuatro equis al cubo. La segunda es doce equis al cuadrado. La tercera es veinticuatro equis. ' +
        'Fíjate: el exponente baja de uno en uno, y los números se van multiplicando. Si la función es un polinomio, tarde o temprano la derivada se vuelve cero. ' +
        'Y un aviso importante: la segunda derivada no es la primera elevada al cuadrado. Es derivar dos veces, no elevar al cuadrado.',
      mnemonic: 'Segunda derivada: derivo, y a lo que me queda lo vuelvo a derivar.',
      selfTalk: '¿Qué mide la primera derivada de la posición, qué mide la segunda y por qué la segunda derivada no es la primera elevada al cuadrado? Explícalo en voz alta con el ejemplo de un coche.',
    },

    reading: {
      text: r`**Definición.** Si $f$ es derivable y su derivada $f'$ también lo es, la **segunda derivada** es $f'' = \left(f'\right)'$. La **tercera derivada** es $f''' = \left(f''\right)'$. En notación de Leibniz,

$$\frac{d^{2}y}{dx^{2}} = \frac{d}{dx}\left(\frac{dy}{dx}\right), \qquad \frac{d^{3}y}{dx^{3}} = \frac{d}{dx}\left(\frac{d^{2}y}{dx^{2}}\right).$$

**Procedimiento.**

1. Escribe la función como suma de potencias de $x$ (radicales y fracciones se reescriben con exponentes).
2. Deriva término a término con la regla de la potencia: $\left(c\,x^{n}\right)' = c\,n\,x^{n-1}$.
3. Deriva el resultado tantas veces como pida el orden. Para evaluar en $x = a$, deriva primero y sustituye al final.

**Aceleración.** Si $s(t)$ es la posición sobre una recta, la velocidad es $v(t) = s'(t)$ y la aceleración es $a(t) = v'(t) = s''(t)$. Sus unidades son las de la velocidad entre las del tiempo, por ejemplo $\text{m/s}^{2}$.

**Notas.**

- En general $f'' \neq \left(f'\right)^{2}$: derivar dos veces no es elevar al cuadrado.
- $\left(x^{n}\right)'' = n(n-1)\,x^{n-2}$.
- Un polinomio de grado $n$ se anula al derivarlo $n+1$ veces.`,
      terms: [
        { term: 'Segunda derivada', def: r`Derivada de la derivada, $f'' = \left(f'\right)'$. Indica cómo cambia la razón de cambio.` },
        { term: 'Aceleración', def: r`Razón de cambio de la velocidad respecto al tiempo: $a(t) = v'(t) = s''(t)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Con los deslizadores $a$ y $b$ cambias la función $f(x) = \frac{a}{3}x^{3} - bx$; el deslizador $h$ mueve los puntos marcados sobre $f'$ (\naranja{naranja}) y $f''$ (\verde{verde}). **Predice** antes de mover: si subes $a$, ¿la recta verde se vuelve más o menos inclinada? Después coloca $h$ donde la naranja suba y anota el signo de $f''(h)$; repite donde la naranja baje. ¿Qué relación hay entre el signo de $f''$ y si $f'$ sube o baja? Comprueba que la lectura de $f''(h)$ coincide con $2ah$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 1.5, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: 0, max: 3, step: 1, value: 1 },
          { name: 'h', label: 'h', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2.5, 2.5],
          y: [-10, 10],
          fns: [
            { expr: '(a/3)*x^3 - b*x', color: 'azul' },
            { expr: 'a*x^2 - b', color: 'naranja' },
            { expr: '2*a*x', color: 'verde' },
          ],
          points: [
            { x: 'h', y: 'a*h^2 - b', color: 'naranja' },
            { x: 'h', y: '2*a*h', color: 'verde' },
          ],
          alt: 'Una cúbica azul, su derivada naranja y su segunda derivada verde, que cambian al mover los deslizadores, con un punto sobre la naranja y otro sobre la verde en la misma posición horizontal.',
        }),
        readouts: [
          { label: r`$f'(h)$ (pendiente de la azul)`, expr: 'a*h^2 - b', decimals: 2 },
          { label: r`$f''(h)$ (pendiente de la naranja)`, expr: '2*a*h', decimals: 2 },
        ],
        prompt: r`Mueve $h$ y observa: cuando $f''(h) > 0$ la \naranja{naranja} sube en ese punto, y cuando $f''(h) < 0$ baja. Cambia $a$ y mira cómo cambia la inclinación de la \verde{verde}.`,
      },
    },

    formulas: [
      r`f'' = \left(f'\right)', \qquad f''' = \left(f''\right)'`,
      r`\frac{d^{2}y}{dx^{2}} = \frac{d}{dx}\left(\frac{dy}{dx}\right)`,
      r`\left(x^{n}\right)'' = n(n-1)\,x^{n-2}`,
      r`v(t) = s'(t), \qquad a(t) = v'(t) = s''(t)`,
    ],

    mistakes: [
      {
        wrong: r`Si $f(x) = x^{3}$, entonces $f''(x) = \left(3x^{2}\right)^{2} = 9x^{4}$.`,
        right: r`$f'(x) = 3x^{2}$ y $f''(x) = \left(3x^{2}\right)' = 6x$`,
        why: r`$f''$ es la derivada de $f'$, no su cuadrado. La notación $f''$ y $\left(f'\right)^{2}$ significan cosas distintas.`,
      },
      {
        wrong: r`Para $f(x) = x^{3}$, $f''(2)$: $f'(2) = 12$, y la derivada de $12$ es $0$.`,
        right: r`$f''(x) = 6x$, así que $f''(2) = 12$`,
        why: r`Si sustituyes antes de derivar, conviertes la función en una constante. Deriva todas las veces que haga falta y sustituye al final.`,
      },
      {
        wrong: r`$\left(x^{-1}\right)'' = -2x^{-3}$`,
        right: r`$\left(x^{-1}\right)' = -x^{-2}$ y $\left(-x^{-2}\right)' = 2x^{-3}$`,
        why: r`En la segunda derivada se vuelve a multiplicar por el exponente actual, que ya es $-2$: $(-1)\cdot(-2) = 2$. Revisa el signo en cada derivada.`,
      },
    ],

    realWorld: r`En un coche, el pedal del acelerador controla $s''$: la fuerza que sientes en el asiento es proporcional a la aceleración, $F = m\,a$. En economía, la segunda derivada de un costo indica si el costo crece cada vez más rápido o más despacio.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tercera':
        return derivadaOrden(rng, level, 3);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'aceleracion':
        return aceleracion(rng, level);
      default:
        return derivadaOrden(rng, level, 2);
    }
  },
});
