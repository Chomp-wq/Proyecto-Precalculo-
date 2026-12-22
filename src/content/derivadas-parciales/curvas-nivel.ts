/**
 * Curvas de nivel y mapas de contorno.
 */
import { defineTopic, r, ans, step, fmt, ex, tex, graph, space, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['ecuacion-nivel', 'medidas', 'forma', 'mapa'] as const;
type Variant = (typeof VARIANTS)[number];

/** `x - h` en LaTeX y en sintaxis del motor; con paréntesis cuando hay desplazamiento. */
const shiftTex = (v: string, h: number): string => (h === 0 ? v : `(${fmt.linear(1, -h, v)})`);
const shiftEx = (v: string, h: number): string => (h === 0 ? v : `(${ex.linear(1, -h, v)})`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: ecuación de la curva de nivel que pasa por un punto            */
/* -------------------------------------------------------------------------- */

function ecuacionNivel(rng: Rng, level: Level): Problem {
  let fTex = '';
  let fEx = '';
  let p = 1;
  let q = 1;
  let k = 0;
  for (let i = 0; i < 60; i++) {
    p = rng.intNZ(-4, 4);
    q = rng.intNZ(-4, 4);
    if (level === 1) {
      if (rng.bool()) {
        const a = rng.intNZ(-4, 4);
        const b = rng.intNZ(-4, 4);
        fTex = fmt.terms([[a, 'x'], [b, 'y']]);
        fEx = ex.terms([[a, 'x'], [b, 'y']]);
        k = a * p + b * q;
      } else {
        fTex = 'x^{2} + y^{2}';
        fEx = 'x^2 + y^2';
        k = p * p + q * q;
      }
    } else if (level === 2) {
      const kind = rng.pick(['elipse', 'parabola', 'producto', 'diferencia'] as const);
      if (kind === 'elipse') {
        const a = rng.int(1, 4);
        const b = rng.int(2, 5);
        fTex = fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']]);
        fEx = ex.terms([[a, 'x^2'], [b, 'y^2']]);
        k = a * p * p + b * q * q;
      } else if (kind === 'parabola') {
        const a = rng.intNZ(-3, 3);
        fTex = fmt.terms([[1, 'y'], [a, 'x^{2}']]);
        fEx = ex.terms([[1, 'y'], [a, 'x^2']]);
        k = q + a * p * p;
      } else if (kind === 'producto') {
        const c = rng.intNZ(-5, 5);
        fTex = fmt.terms([[1, 'xy'], [c, '']]);
        fEx = ex.terms([[1, 'x*y'], [c, '']]);
        k = p * q + c;
      } else {
        const a = rng.int(2, 4);
        fTex = fmt.terms([[1, 'x^{2}'], [-a, 'y^{2}']]);
        fEx = ex.terms([[1, 'x^2'], [-a, 'y^2']]);
        k = p * p - a * q * q;
      }
    } else {
      const h = rng.intNZ(-3, 3);
      const m = rng.intNZ(-3, 3);
      const kind = rng.pick(['circulo', 'raiz', 'cociente'] as const);
      if (kind === 'circulo') {
        fTex = r`${shiftTex('x', h)}^{2} + ${shiftTex('y', m)}^{2}`;
        fEx = `${shiftEx('x', h)}^2 + ${shiftEx('y', m)}^2`;
        k = (p - h) ** 2 + (q - m) ** 2;
      } else if (kind === 'raiz') {
        // y - x^2 + c dentro de una raíz: el nivel es un entero no negativo.
        const t = rng.int(1, 5);
        const c = t * t - q + p * p;
        const inner = fmt.terms([[1, 'y'], [-1, 'x^{2}'], [c, '']]);
        fTex = r`\sqrt{${inner}}`;
        fEx = `sqrt(${ex.terms([[1, 'y'], [-1, 'x^2'], [c, '']])})`;
        k = t;
      } else {
        const t = rng.intNZ(-4, 4);
        const b = q - t * p;
        fTex = r`\dfrac{${fmt.terms([[1, 'y'], [-b, '']])}}{x}`;
        fEx = `(${ex.terms([[1, 'y'], [-b, '']])})/x`;
        k = t;
      }
    }
    if (k !== 0) break;
  }
  return {
    variant: 'ecuacion-nivel',
    statement: r`Sea $f(x, y) = ${fTex}$. Escribe la ecuación de la curva de nivel de $f$ que pasa por el punto $${fmt.point(p, q)}$.`,
    answer: ans.eq(fEx, String(k), 'implicit', ['x', 'y']),
    oracle: { kind: 'through', points: [{ x: p, y: q }] },
    answerLatex: r`${fTex} = ${k}`,
    seconds: level === 1 ? 45 : level === 2 ? 60 : 90,
    hints: [r`Una curva de nivel es $f(x, y) = k$. ¿Cuánto tiene que valer $k$ para que el punto esté en ella?`],
    solution: [
      step(r`Todos los puntos de una curva de nivel dan el mismo valor de $f$. Ese valor $k$ es el que toma $f$ en el punto dado.`, r`k = f${fmt.point(p, q)}`),
      step(r`Sustituye $x = ${p}$, $y = ${q}$ en la fórmula.`, r`k = ${k}`, { prompt: r`¿Cuánto vale $f${fmt.point(p, q)}$?`, answer: ans.num(k) }),
      step(r`La curva de nivel es el conjunto de puntos donde $f$ vale exactamente $${k}$.`, r`${fTex} = ${k}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: medidas de una curva de nivel                                  */
/* -------------------------------------------------------------------------- */

function radio(rng: Rng): Problem {
  const radius = rng.int(2, 9);
  const a = rng.int(1, 4);
  const c = rng.intNZ(-8, 8);
  const k = a * radius * radius + c;
  const fTex = fmt.terms([[a, 'x^{2}'], [a, 'y^{2}'], [c, '']]);
  return {
    variant: 'medidas',
    statement: r`La curva de nivel $f(x, y) = ${k}$ de $f(x, y) = ${fTex}$ es una circunferencia. ¿Cuál es su radio?`,
    answer: ans.num(radius),
    oracle: { kind: 'value', expr: `sqrt((${k} - (${c}))/${a})` },
    seconds: 45,
    hints: [r`Escribe $f(x, y) = ${k}$ y déjala en la forma $x^{2} + y^{2} = R^{2}$.`],
    solution: [
      step(r`Iguala la función al nivel.`, r`${fTex} = ${k}`),
      step(a === 1 ? r`Pasa la constante al otro lado.` : r`Pasa la constante al otro lado y divide entre $${a}$.`, r`x^{2} + y^{2} = ${radius * radius}`, {
        prompt: r`¿A cuánto queda igualado $x^{2} + y^{2}$?`,
        answer: ans.num(radius * radius),
      }),
      step(r`El radio es la raíz cuadrada del lado derecho.`, r`R = \sqrt{${radius * radius}} = ${radius}`),
    ],
  };
}

function semiejes(rng: Rng): Problem {
  const [sx, sy] = rng.pickN([1, 2, 3, 4, 5, 6], 2) as [number, number];
  const c = rng.intNZ(-6, 6);
  const m = sx * sx;
  const n = sy * sy;
  const k = m * n + c;
  const fTex = fmt.terms([[n, 'x^{2}'], [m, 'y^{2}'], [c, '']]);
  return {
    variant: 'medidas',
    statement: r`La curva de nivel $f(x, y) = ${k}$ de $f(x, y) = ${fTex}$ es una elipse centrada en el origen. Halla sus semiejes.`,
    answer: ans.multi([
      [r`Semieje horizontal (sobre el eje $x$)`, ans.num(sx)],
      [r`Semieje vertical (sobre el eje $y$)`, ans.num(sy)],
    ]),
    oracle: [
      { kind: 'value', expr: `sqrt((${k} - (${c}))/${n})`, part: 0 },
      { kind: 'value', expr: `sqrt((${k} - (${c}))/${m})`, part: 1 },
    ],
    seconds: 80,
    hints: [r`Para el corte con el eje $x$ pon $y = 0$; para el corte con el eje $y$ pon $x = 0$.`],
    solution: [
      step(r`Iguala al nivel y pasa la constante al otro lado.`, r`${fmt.terms([[n, 'x^{2}'], [m, 'y^{2}']])} = ${m * n}`),
      step(r`Con $y = 0$ se obtienen los cortes con el eje $x$.`, r`${fmt.coef(n, 'x^{2}')} = ${m * n} \ \Rightarrow\ x = \pm ${sx}`, { prompt: r`¿Cuánto vale el semieje horizontal?`, answer: ans.num(sx) }),
      step(r`Con $x = 0$ se obtienen los cortes con el eje $y$.`, r`${fmt.coef(m, 'y^{2}')} = ${m * n} \ \Rightarrow\ y = \pm ${sy}`),
    ],
  };
}

function centroRadio(rng: Rng): Problem {
  const h = rng.intNZ(-5, 5);
  const m = rng.intNZ(-5, 5);
  const radius = rng.int(2, 7);
  const c = rng.intNZ(-6, 6);
  const k = radius * radius - h * h - m * m + c;
  const fTex = fmt.terms([[1, 'x^{2}'], [1, 'y^{2}'], [-2 * h, 'x'], [-2 * m, 'y'], [c, '']]);
  const sq = r`${shiftTex('x', h)}^{2} + ${shiftTex('y', m)}^{2}`;
  return {
    variant: 'medidas',
    statement: r`La curva de nivel $f(x, y) = ${k}$ de $f(x, y) = ${fTex}$ es una circunferencia. Halla su centro y su radio.`,
    answer: ans.multi([
      [r`Centro`, ans.tuple([h, m])],
      [r`Radio`, ans.num(radius)],
    ]),
    oracle: { kind: 'value', expr: `sqrt((${k}) - (${c}) + (${h})^2 + (${m})^2)`, part: 1 },
    seconds: 130,
    hints: [r`Iguala $f$ al nivel y completa el cuadrado en $x$ y en $y$ por separado.`],
    solution: [
      step(r`Iguala al nivel y deja la constante a la derecha.`, r`${fmt.terms([[1, 'x^{2}'], [-2 * h, 'x'], [1, 'y^{2}'], [-2 * m, 'y']])} = ${k - c}`),
      step(r`Completa los cuadrados: suma a ambos lados el cuadrado de la mitad de cada coeficiente lineal, $${h * h}$ y $${m * m}$.`, r`${sq} = ${radius * radius}`, {
        prompt: r`Después de completar cuadrados, ¿cuánto vale el lado derecho?`,
        answer: ans.num(radius * radius),
      }),
      step(r`Lee el centro (con los signos contrarios a los de los paréntesis) y el radio.`, r`\text{centro } ${fmt.point(h, m)}, \qquad R = ${radius}`),
    ],
  };
}

function medidas(rng: Rng, level: Level): Problem {
  if (level === 1) return radio(rng);
  if (level === 2) return semiejes(rng);
  return centroRadio(rng);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: forma de las curvas de nivel                                   */
/* -------------------------------------------------------------------------- */

type Shape = 'circulos' | 'elipses' | 'hiperbolas' | 'parabolas' | 'paralelas' | 'origen';

const SHAPE_NAMES: Record<Shape, string> = {
  circulos: 'Circunferencias',
  elipses: 'Elipses que no son circunferencias',
  hiperbolas: 'Hipérbolas',
  parabolas: 'Parábolas',
  paralelas: 'Rectas paralelas entre sí',
  origen: 'Rectas que pasan por el origen (sin ese punto)',
};

interface ShapeItem {
  fTex: string;
  shape: Shape;
  /** Cómo queda f = k una vez despejada. */
  eqTex: string;
  why: string;
  /** Aclaración del enunciado cuando hay un valor de k que no da la forma pedida. */
  note?: string;
}

function shapeItem(rng: Rng, level: Level): ShapeItem {
  const shape = rng.pick(
    level === 3
      ? (['circulos', 'elipses', 'hiperbolas', 'parabolas', 'paralelas', 'origen'] as const)
      : (['circulos', 'elipses', 'hiperbolas', 'parabolas', 'paralelas'] as const),
  ) as Shape;
  const a = rng.int(2, 6);
  const b = rng.int(2, 6);
  const c = rng.intNZ(-7, 7);
  const coefs = (x: number, y: number): string => fmt.terms([[x, 'x^{2}'], [y, 'y^{2}']]);
  switch (shape) {
    case 'circulos': {
      if (level === 1) return { fTex: fmt.terms([[a, 'x^{2}'], [a, 'y^{2}']]), shape, eqTex: r`x^{2} + y^{2} = \dfrac{k}{${a}}`, why: r`$x^{2}$ y $y^{2}$ tienen el mismo coeficiente: circunferencias de radios distintos.` };
      if (level === 2) return { fTex: r`x^{2} + y^{2} ${fmt.signed(2 * c)}x`, shape, eqTex: r`${shiftTex('x', -c)}^{2} + y^{2} = k + ${c * c}`, why: r`Al completar el cuadrado queda la ecuación de circunferencias con el mismo centro.` };
      return rng.bool()
        ? { fTex: r`\ln\left(x^{2} + y^{2} + 1\right)`, shape: 'circulos', eqTex: r`x^{2} + y^{2} = e^{k} - 1`, why: r`Al aplicar la exponencial queda $x^{2} + y^{2}$ igual a una constante, positiva si $k > 0$.` }
        : { fTex: r`\dfrac{${a}}{x^{2} + y^{2}}`, shape, eqTex: r`x^{2} + y^{2} = \dfrac{${a}}{k}`, why: r`Para $k > 0$ queda $x^{2} + y^{2}$ igual a una constante positiva.` };
    }
    case 'elipses': {
      const d = a === b ? b + 1 : b;
      if (level === 3) return { fTex: r`\sqrt{${coefs(a, d)}}`, shape, eqTex: r`${coefs(a, d)} = k^{2}`, why: r`Al elevar al cuadrado quedan términos cuadráticos positivos con coeficientes distintos: elipses.` };
      return { fTex: fmt.terms([[a, 'x^{2}'], [d, 'y^{2}'], [level === 2 ? c : 0, '']]), shape, eqTex: level === 2 ? r`${coefs(a, d)} = k ${fmt.signed(-c)}` : r`${coefs(a, d)} = k`, why: r`Los dos cuadrados son positivos y tienen coeficientes distintos: elipses (cuando el lado derecho es positivo).` };
    }
    case 'hiperbolas': {
      if (level === 3 || rng.bool()) {
        const fTex = level === 3 ? r`\left(xy ${fmt.signed(c)}\right)^{3}` : fmt.terms([[a, 'xy']]);
        return { fTex, shape, eqTex: level === 3 ? r`xy = \sqrt[3]{k} ${fmt.signed(-c)}` : r`y = \dfrac{k}{${fmt.coef(a, 'x')}}`, why: r`Un producto $xy$ constante y distinto de cero es una hipérbola con los ejes como asíntotas.` };
      }
      return { fTex: fmt.terms([[a, 'x^{2}'], [-b, 'y^{2}']]), shape, eqTex: r`${coefs(a, -b)} = k`, why: r`Los cuadrados tienen signos contrarios: hipérbolas (para $k \ne 0$).` };
    }
    case 'parabolas': {
      if (level === 3) {
        return rng.bool()
          ? { fTex: r`\ln\left(y - ${a}x^{2}\right)`, shape, eqTex: r`y = ${a}x^{2} + e^{k}`, why: r`Al despejar $y$ queda un polinomio de grado $2$ en $x$: parábolas.` }
          : { fTex: r`\dfrac{y ${fmt.signed(c)}}{x^{2}}`, shape, eqTex: r`y = kx^{2} ${fmt.signed(-c)} \quad (x \ne 0)`, why: r`Para $k \ne 0$, $y$ es un polinomio de grado $2$ en $x$ (quitando el punto con $x = 0$): parábolas.`, note: r` En esta función, toma además $k \ne 0$.` };
      }
      const s = rng.sign();
      return { fTex: fmt.terms([[1, 'y'], [s * a, 'x^{2}'], [level === 2 ? c : 0, 'x']]), shape, eqTex: r`y = k ${fmt.signed(-s * a)}x^{2}${level === 2 ? ` ${fmt.signed(-c)}x` : ''}`, why: r`$y$ aparece a la primera potencia y $x$ al cuadrado: al despejar $y$ salen parábolas.` };
    }
    case 'paralelas': {
      const s = rng.sign();
      const lin = fmt.terms([[a, 'x'], [s * b, 'y']]);
      if (level === 3) return { fTex: r`e^{${lin}}`, shape, eqTex: r`${lin} = \ln k`, why: r`Queda una ecuación lineal cuya pendiente no depende de $k$.` };
      return { fTex: level === 2 ? r`\left(${lin}\right)^{3}` : lin, shape, eqTex: level === 2 ? r`${lin} = \sqrt[3]{k}` : r`${lin} = k`, why: r`Es una ecuación lineal cuya pendiente no depende de $k$: rectas paralelas.` };
    }
    default: {
      const g = gcd(a, b);
      const [num, den] = b === a ? [a, 1] : [a / g, b / g];
      return { fTex: r`\dfrac{${fmt.coef(num, 'y')}}{${fmt.coef(den, 'x')}}`, shape: 'origen', eqTex: num === 1 ? r`y = ${fmt.coef(den, 'k')}x \quad (x \ne 0)` : r`y = \dfrac{${fmt.coef(den, 'k')}}{${num}}\,x \quad (x \ne 0)`, why: r`Cada nivel da una recta con distinta pendiente y sin término independiente.` };
    }
  }
}

function forma(rng: Rng, level: Level): Problem {
  const it = shapeItem(rng, level);
  const pool: Shape[] = ['circulos', 'elipses', 'hiperbolas', 'parabolas', 'paralelas'];
  if (level === 3) pool.push('origen');
  const distractors = rng.shuffle(pool.filter((s) => s !== it.shape)).slice(0, 3);
  return {
    variant: 'forma',
    statement: r`Sea $f(x, y) = ${it.fTex}$. Para un valor de $k$ que no dé un caso degenerado (un punto, el vacío o rectas que se cruzan), ¿qué tipo de curvas son las curvas de nivel $f(x, y) = k$?${it.note ?? ''}`,
    answer: ans.choice([SHAPE_NAMES[it.shape], ...distractors.map((s) => SHAPE_NAMES[s])], 0),
    seconds: level === 1 ? 30 : level === 2 ? 50 : 70,
    hints: [r`Escribe $f(x, y) = k$ y simplifica hasta reconocer una cónica o una recta.`],
    solution: [
      step(r`Iguala la función a $k$ y, si hace falta, despeja para reconocer la curva.`, r`${it.eqTex}`),
      step(it.why),
      step(r`Las curvas de nivel son: **${SHAPE_NAMES[it.shape].toLowerCase()}**.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la función a partir del mapa de contorno             */
/* -------------------------------------------------------------------------- */

interface MapItem {
  tex: string;
  expr: string;
  levels: number[];
  alt: string;
  clue: string;
}

/** Grupos de cuatro funciones con mapas claramente distintos; (h, m) desplaza a las cuatro. */
function mapGroup(rng: Rng, level: Level, h: number, m: number): MapItem[] {
  const X = shiftTex('x', h);
  const Y = shiftTex('y', m);
  const x = shiftEx('x', h);
  const y = shiftEx('y', m);
  const center = fmt.point(h, m);
  const item = (t: string, e: string, levels: number[], alt: string, clue: string): MapItem => ({ tex: t, expr: e, levels, alt, clue });

  const circles = item(r`${X}^{2} + ${Y}^{2}`, `${x}^2 + ${y}^2`, [1, 4, 9], `Circunferencias concéntricas con centro en ${center}; los niveles 1, 4 y 9 tienen radios 1, 2 y 3.`, r`Son circunferencias concéntricas: $x$ y $y$ aparecen al cuadrado con el mismo coeficiente.`);
  const lines = item(fmt.terms([[1, 'x'], [1, 'y'], [-h - m, '']]), ex.terms([[1, 'x'], [1, 'y'], [-h - m, '']]), [-4, -2, 0, 2, 4], 'Rectas paralelas inclinadas que bajan de izquierda a derecha; los niveles crecen hacia arriba y a la derecha.', r`Son rectas paralelas equiespaciadas: la función es lineal.`);
  const linesDown = item(fmt.terms([[1, 'x'], [-1, 'y'], [m - h, '']]), ex.terms([[1, 'x'], [-1, 'y'], [m - h, '']]), [-4, -2, 0, 2, 4], 'Rectas paralelas inclinadas que suben de izquierda a derecha; los niveles crecen hacia abajo y a la derecha.', r`Son rectas paralelas que suben: la función es lineal y decrece al aumentar $y$.`);
  const parab = item(r`${Y} - ${X}^{2}`, `${y} - ${x}^2`, [-2, 0, 2], 'Parábolas que abren hacia arriba, una encima de otra; los niveles crecen hacia arriba.', r`Son parábolas verticales que abren hacia arriba y el nivel crece al subir.`);
  const hyper = item(r`${X === 'x' ? 'x' : X}${Y === 'y' ? 'y' : Y}`, `${x}*${y}`, [-4, -1, 1, 4], `Hipérbolas con asíntotas horizontal y vertical que se cruzan en ${center}; los niveles positivos están arriba a la derecha y abajo a la izquierda.`, r`Son hipérbolas con asíntotas horizontal y vertical, propias de un producto.`);
  const wide = item(r`${X}^{2} + 4${Y}^{2}`, `${x}^2 + 4*${y}^2`, [1, 4, 9], `Elipses concéntricas con centro en ${center}, más anchas que altas.`, r`Son elipses más anchas en la dirección de $x$: el coeficiente grande está en $y$, así que en esa dirección se llega antes a cada nivel.`);
  const tall = item(r`4${X}^{2} + ${Y}^{2}`, `4*${x}^2 + ${y}^2`, [1, 4, 9], `Elipses concéntricas con centro en ${center}, más altas que anchas.`, r`Son elipses más altas que anchas: el coeficiente grande está en $x$.`);

  if (level === 1) return [circles, lines, parab, hyper];
  if (level === 2) return rng.pick([[circles, wide, tall, parab], [wide, tall, lines, hyper], [lines, linesDown, parab, wide]]);

  const radial = (t: string, e: string, radii: string, clue: string): MapItem =>
    item(t, e, [1, 2, 3], `Circunferencias concéntricas con centro en ${center}, rotuladas 1, 2 y 3, con radios ${radii}.`, clue);
  const sq = r`${X}^{2} + ${Y}^{2}`;
  const sqe = `${x}^2 + ${y}^2`;
  const cone = [
    radial(r`\sqrt{${sq}}`, `sqrt(${sqe})`, 'aproximadamente 1, 2 y 3', r`Los radios son iguales al nivel: $\sqrt{(\ldots)} = k$ da radio $k$.`),
    radial(sq, sqe, 'aproximadamente 1, 1.4 y 1.7', r`Los radios son $\sqrt{k}$: cada vez más juntos.`),
    radial(r`\dfrac{${sq}}{4}`, `(${sqe})/4`, 'aproximadamente 2, 2.8 y 3.5', r`Los radios son $2\sqrt{k}$.`),
    radial(r`2\sqrt{${sq}}`, `2*sqrt(${sqe})`, 'aproximadamente 0.5, 1 y 1.5', r`Los radios son $\dfrac{k}{2}$.`),
  ];
  const sad = [-2, -1, 1, 2];
  const saddles = [
    item(r`${X}^{2} - ${Y}^{2}`, `${x}^2 - ${y}^2`, sad, `Hipérbolas con asíntotas diagonales por ${center}; las de nivel positivo abren a izquierda y derecha, las de nivel negativo arriba y abajo.`, r`Asíntotas diagonales y niveles positivos a los lados.`),
    item(r`${Y}^{2} - ${X}^{2}`, `${y}^2 - ${x}^2`, sad, `Hipérbolas con asíntotas diagonales por ${center}; las de nivel positivo abren arriba y abajo, las de nivel negativo a izquierda y derecha.`, r`Asíntotas diagonales y niveles positivos arriba y abajo.`),
    item(hyper.tex, hyper.expr, sad, hyper.alt, r`Asíntotas horizontal y vertical; niveles positivos arriba a la derecha.`),
    item(r`-${hyper.tex}`, `-${x}*${y}`, sad, `Hipérbolas con asíntotas horizontal y vertical por ${center}; los niveles positivos están arriba a la izquierda y abajo a la derecha.`, r`Asíntotas horizontal y vertical; niveles positivos arriba a la izquierda.`),
  ];
  return rng.bool() ? cone : saddles;
}

function mapa(rng: Rng, level: Level): Problem {
  const h = rng.pick([-1, 0, 1]);
  const m = rng.pick([-1, 0, 1]);
  const group = mapGroup(rng, level, h, m);
  const target = rng.pick(group);
  const figure = graph({
    x: [-5, 5],
    y: [-4, 4],
    equalAspect: true,
    contours: { expr: target.expr, levels: target.levels, color: 'azul' },
    alt: target.alt,
  });
  return {
    variant: 'mapa',
    statement: r`El mapa de contorno muestra las curvas de nivel $f(x, y) = k$ para $k = ${target.levels.join(', ')}$. ¿Cuál es la función $f$?`,
    figure,
    answer: ans.choice([target, ...group.filter((g) => g !== target)].map((g) => `$f(x, y) = ${g.tex}$`), 0),
    seconds: level === 1 ? 45 : level === 2 ? 60 : 90,
    hints: [r`Fíjate primero en la forma de las curvas y después en los rótulos: elige un punto sobre una curva y comprueba qué fórmula da ese nivel.`],
    solution: [
      step(r`Observa la forma de las curvas y hacia dónde crece el nivel.`),
      step(target.clue),
      step(r`Puedes comprobarlo sustituyendo un punto de una curva: solo una fórmula devuelve el nivel rotulado.`, r`f(x, y) = ${target.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/curvas-nivel',

  lesson: {
    intro: r`Una **curva de nivel** de $f(x, y)$ es el conjunto de puntos del plano donde la función vale lo mismo: $f(x, y) = k$. Dibujar varias, con distintos valores de $k$, produce un **mapa de contorno**, que permite entender en el plano la forma de una superficie, como hacen los mapas de montañas.`,

    visual: {
      text: r`Corta la superficie $z = x^{2} + y^{2}$ con planos horizontales a las alturas $z = 1$, $z = 4$ y $z = 9$. Cada corte, visto desde arriba, es una circunferencia $x^{2} + y^{2} = k$: ese es el mapa \azul{azul}, con radios $\azul{1}$, $\azul{2}$ y $\azul{3}$.

Fíjate en la separación: entre los niveles $1$ y $4$ hay la misma distancia que entre $4$ y $9$, aunque el segundo salto es mayor ($5$ contra $3$). Para subir más en el mismo trayecto, la superficie tiene que ser **más empinada**. Curvas muy juntas significan pendiente fuerte; curvas separadas, terreno suave.`,
      figures: [
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 10],
            surfaces: [{ expr: 'x^2 + y^2', color: 'azul' }],
            curves: [
              { x: 'cos(t)', y: 'sin(t)', z: '1', t: [0, 6.2832], color: 'rojo' },
              { x: '2cos(t)', y: '2sin(t)', z: '4', t: [0, 6.2832], color: 'verde' },
              { x: '3cos(t)', y: '3sin(t)', z: '9', t: [0, 6.2832], color: 'naranja' },
            ],
            alt: 'Paraboloide en forma de tazón con tres cortes horizontales circulares a las alturas uno, cuatro y nueve.',
          }),
          caption: r`Cortes a alturas \rojo{1}, \verde{4} y \naranja{9}.`,
        },
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-3.5, 3.5],
            equalAspect: true,
            contours: { expr: 'x^2 + y^2', levels: [1, 4, 9], color: 'azul' },
            alt: 'Mapa de contorno con tres circunferencias concéntricas de radios uno, dos y tres, rotuladas uno, cuatro y nueve.',
          }),
          caption: r`Los mismos cortes vistos desde arriba, rotulados con su altura $k$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una montaña y que caminas sin subir ni bajar. El sendero que recorres es una curva de nivel: en todos sus puntos la altura es la misma. ' +
        'Con una función de dos variables pasa igual. Eliges un número, por ejemplo cinco, y buscas todas las parejas de equis y ye donde la función vale cinco. Esas parejas forman una curva en el plano. ' +
        'Si haces lo mismo con varios números, obtienes un mapa de contorno, como los de los excursionistas. ' +
        'Para leerlo recuerda dos ideas. La primera: cada curva lleva el número de su altura, y dos curvas de niveles distintos nunca se cruzan, porque un punto no puede tener dos alturas a la vez. ' +
        'La segunda: si las curvas están muy juntas, el terreno es empinado; si están separadas, es suave. ' +
        'Para saber qué forma tienen, iguala la función al número y reconoce la curva: una recta, un círculo, una elipse, una parábola o una hipérbola.',
      mnemonic: 'Mismo nivel, misma altura. Curvas juntas, cuesta fuerte.',
      selfTalk: '¿Por qué dos curvas de nivel distintas de una misma función nunca se pueden cruzar?',
    },

    reading: {
      text: r`**Definición.** La curva de nivel $k$ de $f$ es $\{(x, y) \in D : f(x, y) = k\}$, donde $D$ es el dominio y $k$ un número del rango. El **mapa de contorno** es un conjunto de curvas de nivel rotuladas, normalmente con valores de $k$ equiespaciados.

**Procedimiento.**

1. Escribe la ecuación $f(x, y) = k$.
2. Simplifícala hasta reconocer la curva: recta, circunferencia, elipse, parábola o hipérbola.
3. Observa cómo cambian su tamaño o posición al variar $k$, sin olvidar el dominio de $f$.
4. Para hallar la curva que pasa por $(a, b)$, toma $k = f(a, b)$.

**Notas.**

- Si $k$ no está en el rango, la curva de nivel es vacía. Por ejemplo, $x^{2} + y^{2} = -1$ no tiene puntos.
- Algunos niveles son degenerados: $x^{2} + y^{2} = 0$ es un solo punto y $x^{2} - y^{2} = 0$ son dos rectas.
- Curvas de niveles distintos no se cortan.
- En tres variables, $f(x, y, z) = k$ define **superficies** de nivel.`,
      terms: [
        { term: 'Curva de nivel', def: r`Puntos del dominio donde $f(x, y)$ vale una constante $k$.` },
        { term: 'Mapa de contorno', def: r`Colección de curvas de nivel rotuladas con sus valores.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva es el nivel $k$ de $f(x, y) = x^{2} + a y^{2}$. **Predice** primero: si aumentas $k$, ¿crece o encoge? Muévelo y comprueba. Después cambia $a$: ¿en qué dirección se aplasta la elipse? Busca el valor de $a$ que la convierte en circunferencia. Para terminar, encuentra el nivel cuya curva pasa por el punto $(2, 0)$ y comprueba que no depende de $a$.`,
      explore: {
        params: [
          { name: 'k', min: 1, max: 16, step: 1, value: 9 },
          { name: 'a', min: 1, max: 4, step: 0.5, value: 4 },
        ],
        graph: graph({
          x: [-5.5, 5.5],
          y: [-4.5, 4.5],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + a*y^2 - k', color: 'azul' }],
          points: [{ x: 2, y: 0, label: r`(2, 0)`, color: 'rojo' }],
          alt: 'Elipse centrada en el origen cuyo tamaño depende de k y cuyo achatamiento depende de a, con un punto marcado en dos coma cero.',
        }),
        readouts: [
          { label: r`Semieje horizontal $\sqrt{k}$`, expr: 'sqrt(k)', decimals: 3 },
          { label: r`Semieje vertical $\sqrt{k/a}$`, expr: 'sqrt(k/a)', decimals: 3 },
        ],
        prompt: r`Haz que la curva pase por el punto \rojo{rojo} y anota el valor de $k$.`,
      },
    },

    formulas: [r`f(x, y) = k`, r`k = f(a, b) \text{ para la curva que pasa por } (a, b)`],

    mistakes: [
      {
        wrong: r`Las curvas de nivel de $x^{2} + y^{2}$ tienen radio $k$`,
        right: r`$x^{2} + y^{2} = k$ tiene radio $\sqrt{k}$`,
        why: r`En la ecuación de la circunferencia el lado derecho es el radio al cuadrado.`,
      },
      {
        wrong: r`La curva de nivel de $f$ que pasa por $(1, 2)$ es $f(x, y) = 0$`,
        right: r`Es $f(x, y) = f(1, 2)$`,
        why: r`El nivel no tiene que ser cero: es el valor de la función en el punto.`,
      },
    ],

    realWorld: r`Las curvas de altitud de un mapa topográfico y las isobaras de un mapa del tiempo (líneas de igual presión) son curvas de nivel.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'medidas':
        return medidas(rng, level);
      case 'forma':
        return forma(rng, level);
      case 'mapa':
        return mapa(rng, level);
      default:
        return ecuacionNivel(rng, level);
    }
  },
});
