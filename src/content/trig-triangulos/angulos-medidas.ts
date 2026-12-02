/**
 * Medida de ángulos: conversión entre grados y radianes, y ángulos coterminales.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['grados-a-radianes', 'radianes-a-grados', 'coterminales', 'vueltas'] as const;
type Variant = (typeof VARIANTS)[number];

const radTex = (f: Frac): string => fmt.pi(f.n, f.d);
const radEx = (f: Frac): string => ex.pi(f.n, f.d);

/** Grados que se convierten con denominador pequeño (todos los denominadores dividen a 180). */
const DEG_L1 = [30, 45, 60, 90, 120, 135, 150, 180, 270];
const DEG_L2 = [15, 36, 72, 75, 105, 108, 144, 165, 210, 225, 240, 300, 315, 330];
const DEG_L3 = [-30, -45, -60, -90, -120, -135, -150, -210, -225, -240, -300, -315, 390, 405, 420, 450, 480, 495, 540, 570, 600, 675, 720];

function pickDeg(rng: Rng, level: Level): number {
  return rng.pick(level === 1 ? DEG_L1 : level === 2 ? DEG_L2 : DEG_L3);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: grados → radianes                                              */
/* -------------------------------------------------------------------------- */

function gradosARadianes(rng: Rng, level: Level): Problem {
  const deg = pickDeg(rng, level);
  const f = Frac.of(deg, 180);
  const g = gcd(Math.abs(deg), 180);
  return {
    variant: 'grados-a-radianes',
    statement: r`Expresa $${fmt.deg(deg)}$ en radianes. Deja la respuesta en términos de $\pi$ y simplificada.`,
    answer: ans.exact(radEx(f)),
    oracle: { kind: 'value', expr: `${deg}*pi/180` },
    seconds: level === 1 ? 35 : 55,
    hints: [
      r`Como $180^\circ = \pi$ rad, multiplica los grados por $\frac{\pi}{180}$.`,
      r`Simplifica la fracción $\frac{${deg}}{180}$ dividiendo numerador y denominador entre su máximo común divisor.`,
    ],
    solution: [
      step(
        r`Media vuelta mide $180^\circ$ y también $\pi$ radianes, así que $1^\circ = \frac{\pi}{180}$ rad. Para pasar de grados a radianes se multiplica por $\frac{\pi}{180}$.`,
        r`180^\circ = \pi \text{ rad}`,
      ),
      step(r`Multiplica los grados por el factor de conversión.`, r`${fmt.deg(deg)} \cdot \frac{\pi}{180} = \frac{${deg}\pi}{180}`),
      step(
        g === 1
          ? r`La fracción $\frac{${deg}}{180}$ ya no se puede simplificar.`
          : r`Simplifica dividiendo numerador y denominador entre $${g}$.`,
        r`\frac{${deg}}{180} = ${fmt.frac(f.n, f.d)} \;\Rightarrow\; ${fmt.deg(deg)} = ${radTex(f)} \text{ rad}`,
        { prompt: r`¿A qué fracción irreducible se reduce $\frac{${deg}}{180}$?`, answer: ans.frac(f.n, f.d) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: radianes → grados                                              */
/* -------------------------------------------------------------------------- */

function radianesAGrados(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) {
    // Radianes decimales (sin π): se necesita la calculadora.
    let x = 1.5;
    let deg = 0;
    for (let i = 0; i < 100; i++) {
      x = rng.decimal(0.6, 5.9, 1);
      deg = (x * 180) / Math.PI;
      const t = deg * 10;
      if (Math.abs(t - Math.floor(t) - 0.5) > 0.08) break;
    }
    return {
      variant: 'radianes-a-grados',
      statement: r`Convierte $${fmt.num(x)}$ radianes a grados. Redondea a un decimal.`,
      answer: ans.rounded(deg, 1, { unit: '°' }),
      oracle: { kind: 'value', expr: `${x}*180/pi` },
      calc: true,
      seconds: 60,
      hints: [
        r`Para pasar de radianes a grados se multiplica por $\frac{180^\circ}{\pi}$.`,
        r`Usa la tecla de $\pi$ de la calculadora y no redondees hasta el final.`,
      ],
      solution: [
        step(r`Como $\pi$ rad $= 180^\circ$, para pasar de radianes a grados se multiplica por $\frac{180^\circ}{\pi}$.`, r`1 \text{ rad} = \frac{180^\circ}{\pi}`),
        step(
          r`Calcula el factor $\frac{180}{\pi}$ (cuántos grados vale un radián).`,
          r`\frac{180}{\pi} \approx 57.30`,
          { prompt: r`¿Cuánto vale $\frac{180}{\pi}$, redondeado a dos decimales?`, answer: ans.rounded(180 / Math.PI, 2) },
        ),
        step(r`Multiplica por el número de radianes y redondea a un decimal.`, r`${fmt.num(x)} \cdot \frac{180^\circ}{\pi} \approx ${fmt.dec(deg, 1)}^\circ`),
      ],
    };
  }

  const deg = pickDeg(rng, level);
  const f = Frac.of(deg, 180);
  const d = f.d;
  const n = f.n;
  const base = 180 / d;
  const steps = [
    step(
      r`Como $\pi$ rad $= 180^\circ$, para pasar de radianes a grados se multiplica por $\frac{180^\circ}{\pi}$.`,
      r`1 \text{ rad} = \frac{180^\circ}{\pi}`,
    ),
  ];
  if (d === 1) {
    steps.push(step(r`El $\pi$ se cancela y solo queda multiplicar el coeficiente por $180^\circ$.`, r`${radTex(f)} \cdot \frac{180^\circ}{\pi} = ${fmt.paren(n)} \cdot 180^\circ = ${fmt.deg(deg)}`));
  } else {
    steps.push(
      step(
        r`El $\pi$ se cancela. Divide primero $180^\circ$ entre el denominador $${d}$.`,
        r`\frac{180^\circ}{${d}} = ${fmt.deg(base)}`,
        { prompt: r`¿Cuánto es $180$ dividido entre $${d}$?`, answer: ans.num(base) },
      ),
      step(r`Multiplica por el numerador $${n}$.`, r`${radTex(f)} = ${fmt.paren(n)} \cdot ${fmt.deg(base)} = ${fmt.deg(deg)}`),
    );
  }
  return {
    variant: 'radianes-a-grados',
    statement: r`Convierte $${radTex(f)}$ radianes a grados.`,
    answer: ans.num(deg, { unit: '°' }),
    oracle: { kind: 'value', expr: `(${f.toExpr()})*180` },
    seconds: level === 1 ? 30 : 50,
    hints: [
      r`Multiplica por $\frac{180^\circ}{\pi}$: el $\pi$ del numerador se cancela con el del denominador.`,
      r`Recuerda que $\pi$ rad $= 180^\circ$: por ejemplo, $\frac{\pi}{2}$ rad es la mitad de $180^\circ$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ángulos coterminales                                           */
/* -------------------------------------------------------------------------- */

const ALPHA_DEG = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

function coterminales(rng: Rng, level: Level): Problem {
  // Decide si va en grados o radianes.
  const useRad = level === 1 ? false : level === 2 ? rng.bool(0.5) : rng.bool(0.65);

  if (!useRad) {
    const alpha = rng.pick(ALPHA_DEG);
    let k: number;
    if (level === 1) k = -1; // θ = α + 360
    else if (level === 2) k = rng.pick([1, -2]); // θ = α − 360 o α + 720
    else k = rng.pick([-3, -4, 2, 3]);
    const theta = alpha - 360 * k; // se sumará k vueltas para llegar a alpha
    const kk = k;
    return {
      variant: 'coterminales',
      statement: r`Halla el ángulo coterminal con $${fmt.deg(theta)}$ que esté en el intervalo $[0^\circ, 360^\circ)$.`,
      answer: ans.num(alpha, { unit: '°' }),
      oracle: { kind: 'value', expr: `${theta} + 360*(${kk})` },
      seconds: level === 1 ? 35 : 60,
      hints: [
        r`Dos ángulos son coterminales si difieren en vueltas completas: súmale o réstale $360^\circ$ las veces que haga falta.`,
        theta > 0 ? r`Tu ángulo es mayor que $360^\circ$: resta vueltas completas hasta que quede entre $0^\circ$ y $360^\circ$.` : r`Tu ángulo es negativo: suma vueltas completas hasta que quede entre $0^\circ$ y $360^\circ$.`,
      ],
      solution: [
        step(r`Los ángulos coterminales terminan en el mismo lado, así que se diferencian en un número entero de vueltas completas de $360^\circ$.`),
        step(
          theta > 0
            ? r`Resta vueltas completas hasta entrar en $[0^\circ, 360^\circ)$. Aquí hay que restar $${-kk}$ ${-kk === 1 ? 'vuelta' : 'vueltas'}.`
            : r`Suma vueltas completas hasta entrar en $[0^\circ, 360^\circ)$. Aquí hay que sumar $${kk}$ ${kk === 1 ? 'vuelta' : 'vueltas'}.`,
          r`${fmt.deg(theta)} ${kk > 0 ? '+' : '-'} ${Math.abs(kk)} \cdot 360^\circ = ${fmt.deg(alpha)}`,
          {
            prompt: r`¿Cuántas vueltas completas de $360^\circ$ hay que sumar? (usa un número negativo si hay que restar)`,
            answer: ans.num(kk),
          },
        ),
        step(r`Comprueba que el resultado está en el intervalo pedido.`, r`0^\circ \le ${fmt.deg(alpha)} < 360^\circ`),
      ],
    };
  }

  // Radianes: α = (n/d)π con 0 < α < 2π; θ = α + 2kπ.
  const d = rng.pick([2, 3, 4, 6]);
  let n = rng.int(1, 2 * d - 1);
  if (n === d && rng.bool(0.5)) n = d - 1 > 0 ? d - 1 : d + 1;
  const alpha = Frac.of(n, d);
  const k = level === 2 ? rng.pick([1, -1]) : rng.pick([-3, -2, 2, 3]);
  const theta = alpha.sub(Frac.of(2 * k));
  return {
    variant: 'coterminales',
    statement: r`Halla el ángulo coterminal con $${radTex(theta)}$ que esté en el intervalo $[0, 2\pi)$.`,
    answer: ans.exact(radEx(alpha)),
    oracle: { kind: 'value', expr: `(${theta.toExpr()})*pi + 2*pi*(${k})` },
    seconds: 70,
    hints: [
      r`En radianes una vuelta completa mide $2\pi$: súmale o réstale $2\pi$ las veces que haga falta.`,
      r`Trabaja con la fracción de $\pi$: sumar $2\pi$ es sumar $2$ al coeficiente de $\pi$.`,
    ],
    solution: [
      step(r`Los ángulos coterminales difieren en un número entero de vueltas completas, y en radianes una vuelta mide $2\pi$.`),
      step(
        k > 0
          ? r`Hay que sumar $${k}$ ${k === 1 ? 'vuelta' : 'vueltas'}, es decir, $${2 * k}\pi$. Con coeficientes de $\pi$: $${fmt.num(theta)} + ${2 * k}$.`
          : r`Hay que restar $${-k}$ ${k === -1 ? 'vuelta' : 'vueltas'}, es decir, $${-2 * k}\pi$. Con coeficientes de $\pi$: $${fmt.num(theta)} - ${-2 * k}$.`,
        r`${radTex(theta)} ${k > 0 ? '+' : '-'} ${Math.abs(k)} \cdot 2\pi = ${radTex(alpha)}`,
        {
          prompt: r`¿Cuántas vueltas completas de $2\pi$ hay que sumar? (usa un número negativo si hay que restar)`,
          answer: ans.num(k),
        },
      ),
      step(r`Comprueba que el resultado está en el intervalo pedido.`, r`0 \le ${radTex(alpha)} < 2\pi`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: vueltas de una rueda                                           */
/* -------------------------------------------------------------------------- */

function turnsTex(t: Frac): string {
  if ([1, 2, 4, 5, 8].includes(t.d)) return fmt.num(t.toNumber());
  return fmt.frac(t.n, t.d);
}

function vueltas(rng: Rng, level: Level): Problem {
  let t: Frac;
  if (level === 1) t = Frac.of(rng.int(2, 7), 2); // 1, 1.5, 2, ... 3.5
  else if (level === 2) t = rng.pick([Frac.of(1, 3), Frac.of(2, 3), Frac.of(1, 6), Frac.of(5, 6), Frac.of(1, 8), Frac.of(3, 8), Frac.of(5, 4), Frac.of(7, 4), Frac.of(3, 5), Frac.of(7, 3)]);
  else t = rng.pick([Frac.of(5, 4), Frac.of(7, 4), Frac.of(7, 3), Frac.of(11, 6), Frac.of(9, 8), Frac.of(5, 2), Frac.of(7, 6)]);
  if (t.equals(1)) t = Frac.of(3, 2);

  const clockwise = level === 3;
  const wantDeg = level === 2 ? rng.bool(0.5) : false;
  const sign = clockwise ? -1 : 1;
  const T = turnsTex(t);
  const turnWord = t.toNumber() < 1 ? r`$${T}$ de vuelta` : r`$${T}$ vueltas`;
  const dir = clockwise ? 'en sentido horario' : 'en sentido antihorario';
  const signNote = clockwise ? r` Considera positivo el giro antihorario y negativo el horario, y da el ángulo con su signo.` : '';

  const radF = t.mul(2).mul(sign); // coeficiente de π
  const degV = t.toNumber() * 360 * sign;

  const target = wantDeg ? 'grados' : 'radianes';
  const formatNote = wantDeg ? '' : r` Escribe la respuesta en términos de $\pi$.`;
  const steps = [
    step(r`Una vuelta completa mide $360^\circ$, que equivalen a $2\pi$ radianes. Multiplica por el número de vueltas.`),
  ];
  if (wantDeg) {
    steps.push(
      step(r`Multiplica las vueltas por $360^\circ$.`, r`${T} \cdot 360^\circ = ${fmt.deg(degV)}`, {
        prompt: r`¿Cuántos grados son $${T}$ vueltas?`,
        answer: ans.num(degV),
      }),
    );
  } else {
    const c2 = t.mul(2);
    steps.push(
      step(r`Multiplica las vueltas por $2\pi$: basta multiplicar $${T}$ por $2$ para obtener el coeficiente de $\pi$.`, r`${T} \cdot 2\pi = ${fmt.pi(c2.n, c2.d)}`, {
        prompt: r`¿Cuánto vale $2 \cdot ${T}$ (el coeficiente de $\pi$)?`,
        answer: ans.frac(c2.n, c2.d),
      }),
    );
    if (clockwise) {
      steps.push(step(r`El giro es en sentido horario, así que el ángulo es negativo.`, r`${radTex(radF)} \text{ rad}`));
    }
  }

  return {
    variant: 'vueltas',
    statement: r`Una rueda gira ${turnWord} ${dir}. ¿Cuántos ${target} gira?${formatNote}${signNote}`,
    answer: wantDeg ? ans.num(degV, { unit: '°' }) : ans.exact(radEx(radF)),
    answerLatex: wantDeg ? undefined : radTex(radF),
    oracle: wantDeg ? { kind: 'value', expr: `(${t.toExpr()})*360` } : { kind: 'value', expr: `(${radF.toExpr()})*pi` },
    seconds: 50,
    hints: [
      r`Una vuelta completa son $${wantDeg ? '360^\\circ' : '2\\pi'}$: multiplica por el número de vueltas.`,
      clockwise ? r`Al girar en sentido horario el ángulo se considera negativo.` : r`Si el número de vueltas es una fracción, multiplica la fracción por la medida de una vuelta y simplifica.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/angulos-medidas',

  lesson: {
    intro: r`Un ángulo mide cuánto se abre un giro. Se puede medir en **grados**, donde una vuelta completa son $360^\circ$, o en **radianes**, donde una vuelta completa son $2\pi$. Los radianes son la medida natural en cálculo porque ligan el ángulo con la longitud del arco. Para pasar de una a otra basta recordar que media vuelta es $180^\circ = \pi$ rad. Dos ángulos que terminan en el mismo lado, los **coterminales**, solo se diferencian en vueltas completas.`,

    visual: {
      text: r`En la primera figura, el círculo tiene radio \naranja{$r$}. El arco \verde{verde} mide exactamente un radio de largo, y el ángulo \rojo{rojo} que abarca vale $1$ **radián**: es un poco menos que $60^\circ$ (unos $57.3^\circ$). Como la circunferencia mide $2\pi r$, caben $2\pi$ radios alrededor del círculo: una vuelta son \rojo{$2\pi$ rad} $= 360^\circ$.

En la tabla, cada fila es el mismo giro con dos medidas. En la tercera figura, el ángulo \azul{azul} de $30^\circ$ y el ángulo \rojo{rojo} de $390^\circ$ terminan en el mismo rayo: el rojo solo da una vuelta completa de \naranja{$360^\circ$} de más.`,
      figures: [
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-4, 4],
            axes: false,
            equalAspect: true,
            parametric: [
              { x: '3cos(t)', y: '3sin(t)', t: [0, 6.2832], color: 'gris' },
              { x: '3cos(t)', y: '3sin(t)', t: [0, 1], color: 'verde', label: r`s = r` },
            ],
            segments: [
              { from: [0, 0], to: [3, 0], color: 'naranja', label: r`r` },
              { from: [0, 0], to: [3 * Math.cos(1), 3 * Math.sin(1)], color: 'naranja', label: r`r` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.9, from: 0, to: 1, color: 'rojo', label: r`1\ \text{rad}` }],
            alt: `Un círculo con dos radios naranjas. El arco verde entre ellos mide lo mismo que un radio, y el ángulo rojo que abarcan vale un radián.`,
          }),
          caption: r`Un radián es el ángulo cuyo \verde{arco} mide lo mismo que el \naranja{radio}.`,
        },
        {
          figure: table({
            headers: [r`Grados`, r`Radianes`],
            rows: [
              [r`$0^\circ$`, r`$0$`],
              [r`$30^\circ$`, r`$\frac{\pi}{6}$`],
              [r`$45^\circ$`, r`$\frac{\pi}{4}$`],
              [r`$60^\circ$`, r`$\frac{\pi}{3}$`],
              [r`$90^\circ$`, r`$\frac{\pi}{2}$`],
              [r`$180^\circ$`, r`$\pi$`],
              [r`$270^\circ$`, r`$\frac{3\pi}{2}$`],
              [r`$360^\circ$`, r`$2\pi$`],
            ],
            alt: `Tabla de equivalencias entre grados y radianes para los ángulos de cero, treinta, cuarenta y cinco, sesenta, noventa, ciento ochenta, doscientos setenta y trescientos sesenta grados.`,
          }),
          caption: r`Todo sale de $180^\circ = \pi$: la mitad es $90^\circ = \frac{\pi}{2}$, la tercera parte es $60^\circ = \frac{\pi}{3}$.`,
        },
        {
          figure: graph({
            x: [-3.5, 3.5],
            y: [-3.5, 3.5],
            axes: false,
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [3, 0], color: 'gris' },
              { from: [0, 0], to: [3 * Math.cos(Math.PI / 6), 3 * Math.sin(Math.PI / 6)], color: 'naranja' },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 1.2, from: 0, to: Math.PI / 6, color: 'azul', label: r`30^\circ` },
              { cx: 0, cy: 0, r: 2.1, from: 0, to: (13 * Math.PI) / 6, color: 'rojo', label: r`390^\circ` },
            ],
            alt: `Dos arcos de ángulo con el mismo lado terminal. El arco azul, corto, mide treinta grados; el rojo, más grande, da una vuelta completa y llega al mismo rayo: trescientos noventa grados.`,
          }),
          caption: r`\azul{$30^\circ$} y \rojo{$390^\circ = 30^\circ + 360^\circ$} son coterminales: comparten el \naranja{lado terminal}.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un reloj de pared. Una vuelta completa de la manecilla son trescientos sesenta grados. Esa es la medida que ya conoces. ' +
        'Ahora hay otra forma de medir giros, la que usan las matemáticas avanzadas: los radianes. En radianes, una vuelta completa mide dos pi. ' +
        'Entonces media vuelta mide pi, un cuarto de vuelta mide pi medios, y así con todo. ' +
        'La clave para convertir es una sola frase: pi radianes son lo mismo que ciento ochenta grados. ' +
        'Si vas de grados a radianes, multiplicas por pi sobre ciento ochenta y simplificas la fracción. ' +
        'Si vas de radianes a grados, multiplicas por ciento ochenta sobre pi, y el pi se cancela. ' +
        'Por último, dos ángulos son coterminales cuando terminan en el mismo lugar, porque uno da vueltas completas de más. ' +
        'Para encontrar uno, suma o resta trescientos sesenta grados, o dos pi radianes, las veces que haga falta.',
      mnemonic: 'Lo que quieres obtener va arriba en la fracción: si quieres radianes, pi arriba; si quieres grados, ciento ochenta arriba.',
      selfTalk: '¿Por qué pi radianes equivalen a ciento ochenta grados? Explícalo en voz alta y luego cuenta cómo convertirías cuarenta y cinco grados a radianes.',
    },

    reading: {
      text: r`**Definición.** Un ángulo se forma al girar un rayo (lado inicial) alrededor de su vértice hasta un lado terminal. El giro es positivo en sentido antihorario y negativo en sentido horario. Un **grado** es $\frac{1}{360}$ de vuelta. Un **radián** es la medida del ángulo central que abarca un arco de longitud igual al radio. Como la circunferencia mide $2\pi r$, una vuelta completa son $2\pi$ rad y, por tanto,

$$180^\circ = \pi \text{ rad}.$$

**Procedimiento de conversión.**

1. De grados a radianes: multiplica por $\frac{\pi}{180^\circ}$ y simplifica la fracción.
2. De radianes a grados: multiplica por $\frac{180^\circ}{\pi}$ y simplifica.

**Ángulos coterminales.** Dos ángulos son coterminales si tienen el mismo lado terminal. Esto ocurre exactamente cuando difieren en un número entero de vueltas: $\theta$ y $\theta + k \cdot 360^\circ$ (en radianes, $\theta + 2k\pi$), con $k \in \Z$. Para hallar el coterminal en $[0^\circ, 360^\circ)$ se suman o restan vueltas completas hasta caer en ese intervalo.

**Notas.**

- Un ángulo dado como número sin unidad, como $\frac{\pi}{3}$, está en radianes.
- $1 \text{ rad} = \frac{180^\circ}{\pi} \approx 57.3^\circ$.
- Cada ángulo tiene infinitos coterminales, uno por cada valor entero de $k$.`,
      terms: [
        { term: 'Radián', def: r`Medida del ángulo central que abarca un arco de longitud igual al radio. Una vuelta completa mide $2\pi$ rad.` },
        { term: 'Ángulos coterminales', def: r`Ángulos con el mismo lado terminal; difieren en un número entero de vueltas completas.` },
        { term: 'Lado terminal', def: r`Posición final del rayo después de girar desde el lado inicial.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para girar el lado terminal y observa cómo cambian las lecturas en grados y en radianes. Antes de mover nada, **predice**: ¿cuántos radianes marcará $90^\circ$? ¿y $180^\circ$? Después compruébalo. Luego haz esto: 1) busca el giro en el que «Radianes $\div\ \pi$» vale exactamente $\frac{1}{3}$ y anota cuántos grados son; 2) deja $a = 60$ y sube las vueltas $k$ de 0 a 2: ¿cambia el lado terminal? ¿cuántos grados suma cada vuelta?`,
      explore: {
        params: [
          { name: 'a', label: r`a \text{ (grados)}`, min: 15, max: 345, step: 15, value: 60 },
          { name: 'k', label: r`k \text{ (vueltas)}`, min: 0, max: 2, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-3.5, 3.5],
          y: [-3.5, 3.5],
          axes: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [3, 0], color: 'gris' },
            { from: [0, 0], to: ['3cos(a*pi/180)', '3sin(a*pi/180)'], color: 'naranja' },
          ],
          arcs: [
            { cx: 0, cy: 0, r: 1.2, from: 0, to: 'a*pi/180', color: 'rojo' },
            { cx: 0, cy: 0, r: 2.1, from: 0, to: '(a+360*k)*pi/180', color: 'azul' },
          ],
          alt: `Un lado inicial horizontal y un lado terminal naranja que gira según el deslizador. Un arco rojo corto muestra el ángulo a y un arco azul más grande muestra el ángulo con k vueltas completas añadidas.`,
        }),
        readouts: [
          { label: r`Grados $a$`, expr: 'a', decimals: 0 },
          { label: r`Radianes`, expr: 'a*pi/180', decimals: 3 },
          { label: r`Radianes $\div\ \pi$`, expr: 'a/180', decimals: 3 },
          { label: r`Ángulo coterminal (grados)`, expr: 'a+360*k', decimals: 0 },
        ],
        prompt: r`El arco \rojo{rojo} mide $a$ grados; el arco \azul{azul} suma además $k$ vueltas completas. Observa que el lado \naranja{terminal} no se mueve al cambiar $k$.`,
      },
    },

    formulas: [
      r`180^\circ = \pi \text{ rad}`,
      r`\text{radianes} = \text{grados} \cdot \frac{\pi}{180}`,
      r`\text{grados} = \text{radianes} \cdot \frac{180}{\pi}`,
      r`\theta_{\text{coterminal}} = \theta + k \cdot 360^\circ \quad (\text{o } \theta + 2k\pi), \; k \in \Z`,
    ],

    mistakes: [
      {
        wrong: r`$60^\circ = 60 \cdot \frac{180}{\pi}$`,
        right: r`$60^\circ = 60 \cdot \frac{\pi}{180} = \frac{\pi}{3}$ rad`,
        why: r`Se usó el factor al revés. Para obtener radianes, el $\pi$ debe quedar **arriba**; el factor $\frac{180}{\pi}$ sirve para pasar a grados.`,
      },
      {
        wrong: r`$450^\circ$ es coterminal con $270^\circ$`,
        right: r`$450^\circ - 360^\circ = 90^\circ$`,
        why: r`Se restó media vuelta ($180^\circ$) en lugar de una vuelta completa. Los coterminales se diferencian en múltiplos de $360^\circ$ (o $2\pi$), no de $180^\circ$.`,
      },
      {
        wrong: r`$\pi = 180$`,
        right: r`$\pi \text{ rad} = 180^\circ$`,
        why: r`El número $\pi \approx 3.14$ no es $180$. Lo que son iguales son las dos medidas del mismo giro; escribe siempre la unidad.`,
      },
    ],

    realWorld: r`Los motores y las ruedas se miden en revoluciones por minuto, pero para calcular su rapidez se pasan a radianes. Todo el cálculo con funciones trigonométricas, desde la física hasta la programación de gráficos, usa radianes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'radianes-a-grados':
        return radianesAGrados(rng, level);
      case 'coterminales':
        return coterminales(rng, level);
      case 'vueltas':
        return vueltas(rng, level);
      default:
        return gradosARadianes(rng, level);
    }
  },
});
