/**
 * Teorema de De Moivre: potencias y raíces n-ésimas de números complejos.
 */
import { defineTopic, r, ans, step, graph } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  rad,
  radTex,
  radExpr,
  radAns,
  radVal,
  powRad,
  cosSin,
  rect,
  complexTex,
  cisTex,
  angTex,
  angEx,
  norm360,
  SPECIAL_DEGS,
} from './_polares-parametricas-b';
import type { Rad } from './_polares-parametricas-b';

const VARIANTS = ['potencia', 'potencia-polar', 'raices'] as const;
type Variant = (typeof VARIANTS)[number];

const ROOT_NAMES: Record<number, string> = { 2: 'cuadradas', 3: 'cúbicas', 4: 'cuartas' };
const ROOT_ONE: Record<number, string> = { 2: 'cuadrada', 3: 'cúbica', 4: 'cuarta' };
/** `\sqrt{x}` para n = 2 y `\sqrt[n]{x}` en los demás casos. */
const rootTex = (n: number, x: string): string => (n === 2 ? r`\sqrt{${x}}` : r`\sqrt[${n}]{${x}}`);
/** Los valores de k: `0, 1, 2`. */
const ks = (n: number): string => Array.from({ length: n }, (_, k) => k).join(', ');

/* -------------------------------------------------------------------------- */
/*  Potencias                                                                  */
/* -------------------------------------------------------------------------- */

interface PowerCase {
  mod: Rad;
  deg: number;
  n: number;
}

/** Elige módulo, argumento (grados) y exponente con valores exactos limpios. */
function powerCase(rng: Rng, level: Level, needRect: boolean, noZeroArg: boolean): PowerCase {
  const all = SPECIAL_DEGS.filter((d) => d !== 0);
  const thirty = all.filter((d) => d % 30 === 0);
  const odd45 = [45, 135, 225, 315];
  let best: PowerCase = { mod: rad(2), deg: 60, n: 3 };
  for (let i = 0; i < 400; i++) {
    const mods = needRect
      ? [rad(2), rad(4), rad(1, 2), rad(2, 2)]
      : level === 1
        ? [rad(1), rad(2)]
        : [rad(1), rad(2), rad(3), rad(1, 2), rad(2, 2)];
    const mod = rng.pick(mods);
    const deg = mod.s === 2 ? rng.pick(odd45) : rng.pick(level === 1 ? thirty : all);
    const n = level === 1 ? rng.int(2, 4) : level === 2 ? rng.int(3, 6) : rng.int(4, 8);
    if (radVal(powRad(mod, n)) > (needRect ? 600 : 300)) continue;
    if (norm360(n * deg) === 0 && (noZeroArg || rng.bool(0.85))) continue;
    if (level === 1 && mod.c.equals(1) && deg === 180) continue;
    best = { mod, deg, n };
    break;
  }
  return best;
}

/** Cuadrado de un c·√s en LaTeX, con paréntesis cuando hacen falta: `\left(2\sqrt{3}\right)^{2}`. */
const sq = (v: Rad): string => (v.s === 1 && v.c.isInt() && v.c.n >= 0 ? `${radTex(v)}^{2}` : `\\left(${radTex(v)}\\right)^{2}`);

/** `ρ·(cos + i sen)` ya evaluado: evita escribir `0 + 1i`. */
function scaledCis(modN: Rad, cN: Rad, sN: Rad): string {
  const inner = complexTex(cN, sN);
  const both = !cN.c.isZero() && !sN.c.isZero();
  const isOne = modN.s === 1 && modN.c.equals(1);
  if (isOne) return inner;
  if (both) return `${radTex(modN)}\\left(${inner}\\right)`;
  return `${radTex(modN)}\\cdot ${inner.startsWith('-') ? `\\left(${inner}\\right)` : inner}`;
}

/** Pasos para pasar de forma rectangular a polar (módulo y argumento). */
function toPolarSteps(c: PowerCase) {
  const { re, im } = rect(c.mod, c.deg);
  const { cos, sin } = cosSin(c.deg);
  const N = c.mod.c.n * c.mod.c.n * c.mod.s;
  return [
    step(
      r`Primero escribe $z$ en forma polar. El módulo es la distancia al origen: $\rho = \sqrt{a^{2} + b^{2}}$.`,
      r`\rho = \sqrt{${sq(re)} + ${sq(im)}} = \sqrt{${N}} = ${radTex(c.mod)}`,
      { prompt: r`¿Cuánto vale el módulo $\rho$ de $z = ${complexTex(re, im)}$?`, answer: radAns(c.mod) },
    ),
    step(
      r`El argumento $\theta$ es el ángulo que cumple $\cos\theta = \frac{a}{\rho}$ y $\sen\theta = \frac{b}{\rho}$.`,
      r`\cos\theta = ${radTex(cos)}, \quad \sen\theta = ${radTex(sin)} \;\Longrightarrow\; \theta = ${angTex(c.deg)}`,
      { prompt: r`¿Cuál es el argumento $\theta$ de $z = ${complexTex(re, im)}$ (en radianes, entre $0$ y $2\pi$)?`, answer: ans.exact(angEx(c.deg)) },
    ),
  ];
}

function potencia(rng: Rng, level: Level, asPolar: boolean): Problem {
  // La variante «potencia» pide a + bi; «potencia-polar» pide módulo y argumento.
  const needRect = level >= 3 || (asPolar && level === 2);
  const c = powerCase(rng, level, needRect, asPolar);
  const { mod, deg, n } = c;
  const modN = powRad(mod, n);
  const degRaw = n * deg;
  const degN = norm360(degRaw);
  const { cos: cN, sin: sN } = cosSin(degN);
  const res = rect(modN, degN);
  const z0 = rect(mod, deg);
  const zTex = needRect ? complexTex(z0.re, z0.im) : cisTex(radTex(mod), angTex(deg));
  const zBase = needRect ? r`\left(${zTex}\right)` : r`\left[${zTex}\right]`;

  const prelim = needRect ? toPolarSteps(c) : [];
  const powerStep = step(
    r`El teorema de De Moivre dice que, para $z = \rho(\cos\theta + i\,\sen\theta)$, se cumple $z^{n} = \rho^{n}(\cos n\theta + i\,\sen n\theta)$: se eleva el módulo a la $n$ y se multiplica el argumento por $n$. Aquí $n = ${n}$.`,
  );
  const modStep = step(
    r`Eleva el módulo a la potencia ${n}.`,
    r`\rho^{${n}} = \left(${radTex(mod)}\right)^{${n}} = ${radTex(modN)}`,
    { prompt: r`¿Cuánto vale $\rho^{${n}}$?`, answer: radAns(modN) },
  );
  const reduced = degRaw !== degN;
  const argStep = step(
    reduced
      ? r`Multiplica el argumento por ${n} y réstale vueltas completas ($2\pi$) hasta quedar entre $0$ y $2\pi$.`
      : r`Multiplica el argumento por ${n}.`,
    reduced
      ? r`${n}\theta = ${n}\cdot ${angTex(deg)} = ${angTex(degRaw)} = ${angTex(degN)}`
      : r`${n}\theta = ${n}\cdot ${angTex(deg)} = ${angTex(degN)}`,
    { prompt: r`¿Cuánto vale $${n}\theta$ (entre $0$ y $2\pi$)?`, answer: ans.exact(angEx(degN)) },
  );

  if (asPolar) {
    const polarRes = cisTex(radTex(modN), angTex(degN));
    const zExprRe = radExpr(z0.re);
    const zExprIm = radExpr(z0.im);
    return {
      variant: 'potencia-polar',
      statement: r`Sea $z = ${zTex}$. Calcula $z^{${n}}$ y escríbelo en forma polar $r(\cos\theta + i\,\sen\theta)$, con $r > 0$ y $0 \le \theta < 2\pi$ (el argumento en radianes, valor exacto).`,
      answer: ans.multi([
        [r`Módulo $r$`, radAns(modN)],
        [r`Argumento $\theta$`, ans.exact(angEx(degN))],
      ]),
      oracle: { kind: 'value', expr: `(sqrt((${zExprRe})^2 + (${zExprIm})^2))^${n}`, part: 0 },
      seconds: needRect ? 110 : 70,
      hints: [
        r`Con la forma polar no hace falta multiplicar nada: el módulo se eleva a la ${n} y el argumento se multiplica por ${n}.`,
        r`Si el argumento resultante pasa de $2\pi$, réstale vueltas completas.`,
      ],
      solution: [
        ...prelim,
        powerStep,
        modStep,
        argStep,
        step(r`Escribe el resultado en forma polar.`, r`z^{${n}} = ${polarRes}`),
      ],
    };
  }

  return {
    variant: 'potencia',
    statement: r`Usa el teorema de De Moivre para calcular $${zBase}^{${n}}$. Escribe el resultado en la forma $a + bi$ con valores exactos.`,
    answer: ans.complex(radExpr(res.re), radExpr(res.im)),
    answerLatex: complexTex(res.re, res.im),
    seconds: needRect ? 140 : 100,
    hints: [
      needRect
        ? r`Pasa $z$ a forma polar: calcula su módulo $\rho = \sqrt{a^2 + b^2}$ y el ángulo $\theta$ que apunta hacia el punto $(a, b)$.`
        : r`Eleva el módulo a la ${n} y multiplica el argumento por ${n}; después evalúa el coseno y el seno.`,
      r`Al final, el módulo multiplica a **los dos**: tanto al coseno como al seno.`,
    ],
    solution: [
      ...prelim,
      powerStep,
      modStep,
      argStep,
      step(
        r`Evalúa el coseno y el seno del nuevo argumento (con el círculo unitario).`,
        r`\cos ${angTex(degN)} = ${radTex(cN)}, \qquad \sen ${angTex(degN)} = ${radTex(sN)}`,
      ),
      step(
        r`Multiplica el módulo por cada uno y escribe en la forma $a + bi$.`,
        r`z^{${n}} = ${scaledCis(modN, cN, sN)} = ${complexTex(res.re, res.im)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Raíces                                                                     */
/* -------------------------------------------------------------------------- */

function raices(rng: Rng, level: Level): Problem {
  const needRect = level === 3;
  let n = 3, rho0 = 2, theta = 90;
  let ok = false;
  for (let i = 0; i < 600 && !ok; i++) {
    n = level === 1 ? rng.pick([2, 3]) : rng.pick([2, 3, 3, 4, 4]);
    rho0 = level === 1 ? rng.pick([1, 2]) : level === 2 ? rng.pick([1, 2, 3]) : rng.pick([2, 3]);
    theta = rng.pick(SPECIAL_DEGS);
    if (theta === 0 && rho0 === 1 && n === 2) continue;
    if (theta === 180 && rho0 === 1 && n === 2) continue;
    let good = true;
    for (let k = 0; k < n; k++) {
      const a = (theta + 360 * k) / n;
      if (Math.abs(a - Math.round(a)) > 1e-9 || !SPECIAL_DEGS.includes(Math.round(a))) good = false;
    }
    if (!good) continue;
    if (needRect) {
      const z = rect(rad(rho0 ** n), theta);
      if (z.re.c.d !== 1 || z.im.c.d !== 1) continue;
    }
    ok = true;
  }
  const M = rho0 ** n;
  const angles = Array.from({ length: n }, (_, k) => Math.round((theta + 360 * k) / n));
  const roots = angles.map((a) => rect(rad(rho0), a));
  const z = rect(rad(M), theta);
  const zTex = needRect ? complexTex(z.re, z.im) : cisTex(String(M), angTex(theta));
  const nameRoots = ROOT_NAMES[n];

  const prelim = needRect ? toPolarSteps({ mod: rad(M), deg: theta, n }) : [];
  const aligned = roots
    .map((w, k) => {
      return r`w_{${k}} &= ${cisTex(String(rho0), angTex(angles[k]))} = ${complexTex(w.re, w.im)}`;
    })
    .join(r` \\ `);
  const argLines = angles
    .map((a, k) => {
      const quotient = r`\frac{${angTex(theta + 360 * k)}}{${n}}`;
      return quotient === angTex(a)
        ?r`\theta_{${k}} &= ${angTex(a)}`
        : r`\theta_{${k}} &= ${quotient} = ${angTex(a)}`;
    })
    .join(r` \\ `);

  return {
    variant: 'raices',
    statement: r`Halla las ${n} raíces ${nameRoots} de $z = ${zTex}$. Escribe cada una en la forma $a + bi$ con valores exactos y numéralas con $k = ${ks(n)}$, de modo que $w_k$ tenga argumento $\dfrac{\theta + 2\pi k}{${n}}$, donde $\theta \in [0, 2\pi)$ es el argumento de $z$.`,
    answer: ans.multi(
      roots.map((w, k) => [r`$w_{${k}}$`, ans.complex(radExpr(w.re), radExpr(w.im))] as [string, ReturnType<typeof ans.complex>]),
    ),
    seconds: 60 + 50 * n + (needRect ? 40 : 0),
    hints: [
      r`Las raíces tienen módulo $${rootTex(n, r`\rho`)}$ y argumentos $\frac{\theta + 2\pi k}{${n}}$ para $k = ${ks(n)}$.`,
      needRect
        ? r`Empieza escribiendo $z$ en forma polar: módulo $\rho = \sqrt{a^2 + b^2}$ y argumento $\theta$.`
        : r`Calcula primero el módulo de las raíces; después suma una vuelta completa $2\pi$ al argumento de $z$ antes de dividir entre ${n}.`,
    ],
    solution: [
      ...prelim,
      step(
        r`Aplica la fórmula de las raíces ${ROOT_NAMES[n]}: módulo $${rootTex(n, r`\rho`)}$ y argumentos $\frac{\theta + 2\pi k}{${n}}$, con $k = ${ks(n)}$. Sumar $2\pi k$ antes de dividir es lo que produce raíces distintas.`,
      ),
      step(
        r`Saca la raíz ${ROOT_ONE[n]} del módulo.`,
        r`${rootTex(n, String(M))} = ${rho0}`,
        { prompt: r`¿Cuánto vale $${rootTex(n, String(M))}$?`, answer: ans.num(rho0) },
      ),
      step(
        r`Calcula los ${n} argumentos, sumando una vuelta más en cada raíz.`,
        r`\begin{aligned} ${argLines} \end{aligned}`,
        { prompt: r`¿Cuál es el argumento de $w_0$ (en radianes)?`, answer: ans.exact(angEx(angles[0])) },
      ),
      step(
        r`Escribe cada raíz con su módulo y su argumento, y evalúa el coseno y el seno.`,
        r`\begin{aligned} ${aligned} \end{aligned}`,
      ),
      step(
        r`Comprobación visual: las ${n} raíces están sobre la circunferencia de radio $${rho0}$, separadas por ángulos iguales de $\frac{2\pi}{${n}}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polares-parametricas/de-moivre',

  lesson: {
    intro: r`El **teorema de De Moivre** convierte elevar un número complejo a una potencia en dos operaciones sencillas: se eleva el módulo y se multiplica el argumento. Si $z = r(\cos\theta + i\,\sen\theta)$, entonces $z^{n} = r^{n}(\cos n\theta + i\,\sen n\theta)$. La misma idea, al revés, permite hallar las $n$ raíces $n$-ésimas de un complejo: siempre hay exactamente $n$, repartidas con la misma separación sobre una circunferencia.`,

    visual: {
      text: r`Cada complejo es una flecha desde el origen. Su \naranja{longitud} es el módulo y su \verde{ángulo} es el argumento. En la primera figura, $z = 1 + i$ tiene módulo $\sqrt{2}$ y ángulo $45^\circ$. Al elevarlo a las potencias $2$, $3$ y $4$, la flecha **gira** otros $45^\circ$ cada vez y se **alarga** multiplicándose por $\sqrt{2}$:

$$z^{n} = \naranja{r^{n}}\,\left(\cos \verde{n\theta} + i\,\sen \verde{n\theta}\right)$$

En la segunda figura aparecen las raíces cúbicas de $8$. Todas tienen el mismo \naranja{módulo} ($\sqrt[3]{8} = 2$), así que viven en una misma circunferencia, y sus \verde{ángulos} difieren $120^\circ$: forman un triángulo equilátero.`,
      figures: [
        {
          figure: graph({
            x: [-5, 3],
            y: [-1.5, 3.5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 1], color: 'naranja', arrow: true, label: r`z` },
              { from: [0, 0], to: [0, 2], color: 'naranja', arrow: true, label: r`z^{2}` },
              { from: [0, 0], to: [-2, 2], color: 'naranja', arrow: true, label: r`z^{3}` },
              { from: [0, 0], to: [-4, 0], color: 'naranja', arrow: true, label: r`z^{4}` },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 0.7, from: 0, to: 'pi/4', color: 'verde', label: r`\theta` },
              { cx: 0, cy: 0, r: 1.1, from: 0, to: 'pi/2', color: 'verde', label: r`2\theta` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo' },
              { x: 0, y: 2, color: 'rojo' },
              { x: -2, y: 2, color: 'rojo' },
              { x: -4, y: 0, color: 'rojo' },
            ],
            alt: `Cuatro flechas naranjas desde el origen hasta los puntos uno coma uno, cero coma dos, menos dos coma dos y menos cuatro coma cero. Cada una está girada cuarenta y cinco grados más que la anterior y es más larga. Dos arcos verdes marcan los ángulos de la primera y la segunda flecha.`,
          }),
          caption: r`Potencias de $z = 1 + i$: cada una gira \verde{$45^\circ$} más y su longitud se multiplica por $\sqrt{2}$. Al final, $z^{4} = -4$.`,
        },
        {
          figure: graph({
            x: [-3.5, 3.5],
            y: [-3.5, 3.5],
            equalAspect: true,
            polar: [{ r: '2', theta: [0, 6.2832], color: 'gris' }],
            segments: [
              { from: [2, 0], to: [-1, 1.7321], color: 'verde', dashed: true },
              { from: [-1, 1.7321], to: [-1, -1.7321], color: 'verde', dashed: true },
              { from: [-1, -1.7321], to: [2, 0], color: 'verde', dashed: true },
            ],
            points: [
              { x: 2, y: 0, color: 'rojo', label: r`w_{0}` },
              { x: -1, y: 1.7321, color: 'rojo', label: r`w_{1}` },
              { x: -1, y: -1.7321, color: 'rojo', label: r`w_{2}` },
            ],
            alt: `Una circunferencia de radio dos con tres puntos rojos igualmente espaciados, en cero grados, ciento veinte grados y doscientos cuarenta grados, unidos por un triángulo equilátero punteado.`,
          }),
          caption: r`Las tres raíces cúbicas de $8$: $2$, $-1 + \sqrt{3}\,i$ y $-1 - \sqrt{3}\,i$, sobre la circunferencia de radio \naranja{2} y separadas \verde{$120^\circ$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un número complejo como una flecha que sale del origen. La flecha tiene dos datos: qué tan larga es, que se llama módulo, y hacia dónde apunta, que se llama argumento. ' +
        'Elevar esa flecha a una potencia es muy sencillo. Si la elevas al cuadrado, el módulo se eleva al cuadrado y el ángulo se duplica. Si la elevas al cubo, el módulo se eleva al cubo y el ángulo se triplica. ' +
        'En general, para la potencia ene: el módulo se eleva a la ene y el ángulo se multiplica por ene. Eso es el teorema de De Moivre. ' +
        'Para las raíces se hace lo contrario: sacas la raíz ene del módulo y divides el ángulo entre ene. Pero cuidado, no hay una sola raíz, hay ene raíces distintas. ' +
        'Para encontrarlas todas, primero sumas al ángulo cero vueltas completas, luego una vuelta, luego dos, y así sucesivamente, y cada vez divides entre ene. ' +
        'Las raíces quedan sobre una misma circunferencia, igualmente separadas, como las esquinas de un polígono regular.',
      mnemonic: 'Potencia: el módulo se eleva, el ángulo se multiplica. Raíz: el módulo se saca, el ángulo se divide, pero primero suma vueltas.',
      selfTalk: '¿Por qué una raíz cúbica de un número complejo tiene tres respuestas y no una? Explica con tus palabras qué hace cada vuelta completa que sumas al ángulo.',
    },

    reading: {
      text: r`**Definición.** Todo número complejo $z \neq 0$ se escribe en forma polar como $z = \rho(\cos\theta + i\,\sen\theta)$, donde $\rho = |z| = \sqrt{a^{2} + b^{2}}$ es el módulo y $\theta$ es un argumento, que cumple $\cos\theta = \frac{a}{\rho}$ y $\sen\theta = \frac{b}{\rho}$.

**Teorema de De Moivre.** Para todo entero $n \geq 1$,

$$z^{n} = \rho^{n}\left(\cos n\theta + i\,\sen n\theta\right).$$

**Raíces $n$-ésimas.** Si $z = \rho(\cos\theta + i\,\sen\theta)$ y $n \geq 2$ es entero, la ecuación $w^{n} = z$ tiene exactamente $n$ soluciones distintas:

$$w_k = \sqrt[n]{\rho}\left[\cos\frac{\theta + 2\pi k}{n} + i\,\sen\frac{\theta + 2\pi k}{n}\right], \qquad k = 0, 1, \dots, n - 1.$$

**Procedimiento para potencias.**

1. Si $z$ está en forma $a + bi$, calcula $\rho$ y $\theta$.
2. Calcula $\rho^{n}$ y $n\theta$ (reduce $n\theta$ restando vueltas de $2\pi$ si quieres).
3. Evalúa $\cos n\theta$ y $\sen n\theta$ y escribe $\rho^{n}(\cos n\theta + i\,\sen n\theta)$ en la forma $a + bi$.

**Notas.**

- Las $n$ raíces tienen el mismo módulo $\sqrt[n]{\rho}$: están sobre una circunferencia y son los vértices de un polígono regular de $n$ lados.
- Para $k = n$ se repite la raíz $w_0$, porque se suma una vuelta completa al argumento: por eso $k$ solo llega hasta $n - 1$.
- Si $z$ es un real positivo, $\theta = 0$; si es un real negativo, $\theta = \pi$.`,
      terms: [
        { term: 'Módulo', def: r`Distancia de $z = a + bi$ al origen: $\rho = \sqrt{a^{2} + b^{2}}$.` },
        { term: 'Argumento', def: r`Ángulo $\theta$ que forma el segmento del origen a $z$ con el eje real positivo.` },
        { term: 'Raíz n-ésima', def: r`Número complejo $w$ tal que $w^{n} = z$; todo $z \neq 0$ tiene exactamente $n$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración y mueve los deslizadores. 1) Con $n = 1$ coloca $z$ en cualquier ángulo. 2) Sube $n$ a 2, 3, 4, 5 y **antes de cada cambio predice** dónde caerá $z^{n}$ (longitud y ángulo); después comprueba. 3) Deja $r = 1$: ¿en qué circunferencia viven todas las potencias? 4) Pon $\theta = 60^\circ$ y $n = 6$: ¿qué observas? ¿Qué le pasa al ángulo $n\theta$? 5) Con $\theta = 90^\circ$ y $n = 4$, ¿qué número real es $z^{4}$ si $r = 1$?`,
      explore: {
        params: [
          { name: 'r', label: 'r', min: 1, max: 1.4, step: 0.1, value: 1.2 },
          { name: 'n', label: 'n', min: 1, max: 6, step: 1, value: 3 },
          { name: 'a', label: r`\theta\ (^\circ)`, min: 10, max: 120, step: 10, value: 40 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          parametric: [
            { x: 'r*cos(t)', y: 'r*sin(t)', t: [0, 6.2832], color: 'gris', dashed: true },
            { x: 'r^n*cos(t)', y: 'r^n*sin(t)', t: [0, 6.2832], color: 'gris', dashed: true },
          ],
          segments: [
            { from: [0, 0], to: ['r*cos(a*pi/180)', 'r*sin(a*pi/180)'], color: 'azul', arrow: true },
            { from: [0, 0], to: ['r^n*cos(n*a*pi/180)', 'r^n*sin(n*a*pi/180)'], color: 'naranja', arrow: true },
          ],
          points: [
            { x: 'r*cos(a*pi/180)', y: 'r*sin(a*pi/180)', color: 'azul', label: r`z` },
            { x: 'r^n*cos(n*a*pi/180)', y: 'r^n*sin(n*a*pi/180)', color: 'naranja', label: r`z^{n}` },
          ],
          alt: `Plano con la flecha azul de z y la flecha naranja de z elevado a n, junto con dos circunferencias punteadas que muestran sus módulos.`,
        }),
        readouts: [
          { label: r`Módulo de $z^{n}$: $r^{n}$`, expr: 'r^n', decimals: 2 },
          { label: r`Argumento de $z^{n}$ (grados, sin reducir): $n\theta$`, expr: 'n*a', decimals: 0 },
        ],
        prompt: r`La flecha \azul{azul} es $z$ y la \naranja{naranja} es $z^{n}$. Observa cómo el módulo se eleva a la $n$ y el ángulo se multiplica por $n$.`,
      },
    },

    formulas: [
      r`z = \rho(\cos\theta + i\,\sen\theta), \quad \rho = \sqrt{a^{2} + b^{2}}`,
      r`z^{n} = \rho^{n}\left(\cos n\theta + i\,\sen n\theta\right)`,
      r`w_k = \sqrt[n]{\rho}\left[\cos\frac{\theta + 2\pi k}{n} + i\,\sen\frac{\theta + 2\pi k}{n}\right], \; k = 0, 1, \dots, n - 1`,
    ],

    mistakes: [
      {
        wrong: r`$\left[2(\cos 30^\circ + i\,\sen 30^\circ)\right]^{3} = 2(\cos 90^\circ + i\,\sen 90^\circ)$`,
        right: r`$\left[2(\cos 30^\circ + i\,\sen 30^\circ)\right]^{3} = 2^{3}(\cos 90^\circ + i\,\sen 90^\circ) = 8i$`,
        why: r`Se olvida elevar el módulo. La potencia afecta a las dos partes: el módulo se **eleva** a la $n$ y el ángulo se **multiplica** por $n$.`,
      },
      {
        wrong: r`«La raíz cúbica de $8$ es $2$, y es la única.»`,
        right: r`Hay tres raíces cúbicas: $2$, $-1 + \sqrt{3}\,i$ y $-1 - \sqrt{3}\,i$.`,
        why: r`En los complejos, $w^{n} = z$ tiene $n$ soluciones. Te las pierdes si no sumas $2\pi k$ al argumento con $k = 0, 1, \dots, n - 1$.`,
      },
      {
        wrong: r`$w_k = \sqrt[n]{\rho}\left[\cos\left(\frac{\theta}{n} + 2\pi k\right) + i\,\sen\left(\frac{\theta}{n} + 2\pi k\right)\right]$`,
        right: r`$w_k = \sqrt[n]{\rho}\left[\cos\frac{\theta + 2\pi k}{n} + i\,\sen\frac{\theta + 2\pi k}{n}\right]$`,
        why: r`La vuelta $2\pi k$ se suma **antes** de dividir entre $n$. Si se suma después, todas las raíces caen en el mismo punto, porque $2\pi k$ es una vuelta completa.`,
      },
    ],

    realWorld: r`Las potencias y raíces de complejos describen rotaciones repetidas: aparecen en el análisis de señales y circuitos de corriente alterna, en gráficos por computadora (fractales) y en la transformada de Fourier.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencia-polar':
        return potencia(rng, level, true);
      case 'raices':
        return raices(rng, level);
      default:
        return potencia(rng, level, false);
    }
  },
});
