/**
 * Teorema de Stokes: ∮_C F · dr = ∬_S rot F · n dS, con C = ∂S orientada según n (regla de la mano derecha).
 */
import { defineTopic, r, ans, step, fmt, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { exact, vtex, sumT, sumE } from './_calculo-vectorial-b';

const VARIANTS = ['plano-cilindro', 'superficie-a-borde', 'triangulo', 'orientacion'] as const;
type Variant = (typeof VARIANTS)[number];

const STOKES = r`\oint_C \mathbf{F}\cdot d\mathbf{r} = \iint_S (\nabla\times\mathbf{F})\cdot\mathbf{n}\,dS`;

/* ----------------------------- plano ∩ cilindro --------------------------- */

function planoCilindro(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 3);
  const c = rng.int(1, 6);
  let F: [string, string, string];
  let rot: [string, string, string];
  let rot3E: string;
  let m = 0;
  let n = 0;
  let coef: Frac;
  let integrand: string;
  let integral: string;
  let lineInt: string;
  if (level === 1) {
    const k = rng.intNZ(-4, 4);
    F = [fmt.coef(-k, 'y'), fmt.coef(k, 'x'), 'z^{2}'];
    rot = ['0', '0', String(2 * k)];
    rot3E = String(2 * k);
    coef = Frac.of(2 * k * R * R);
    integrand = String(2 * k);
    integral = r`\iint_D ${fmt.paren(2 * k)}\,dA = ${fmt.paren(2 * k)}\cdot\pi\cdot ${R * R}`;
    lineInt = `(${-k * R})*sin(t)*(${-R}*sin(t)) + (${k * R})*cos(t)*(${R}*cos(t))`;
  } else if (level === 2) {
    let p = 1;
    let q = 1;
    let s = 1;
    let val = 0;
    for (let i = 0; i < 60 && val === 0; i++) {
      p = rng.intNZ(-4, 4);
      q = rng.intNZ(-4, 4);
      s = rng.intNZ(-4, 4);
      m = rng.intNZ(-2, 2);
      n = rng.intNZ(-2, 2);
      val = q - s * m - p * n;
    }
    F = [fmt.coef(p, 'z'), fmt.coef(q, 'x'), fmt.coef(s, 'y')];
    rot = [String(s), String(p), String(q)];
    rot3E = String(q);
    coef = Frac.of(val * R * R);
    integrand = fmt.paren(val);
    integral = r`\iint_D ${fmt.paren(val)}\,dA = ${fmt.paren(val)}\cdot\pi\cdot ${R * R}`;
    const z = `((${m * R})*cos(t) + (${n * R})*sin(t) + ${c})`;
    lineInt = `(${p})*${z}*(${-R}*sin(t)) + (${q * R})*cos(t)*(${R}*cos(t)) + (${s * R})*sin(t)*((${-m * R})*sin(t) + (${n * R})*cos(t))`;
  } else {
    const k = rng.intNZ(-3, 3);
    m = rng.intNZ(-2, 2);
    n = rng.intNZ(-2, 2);
    F = [fmt.coef(-k, 'y^{3}'), fmt.coef(k, 'x^{3}'), 'z^{3}'];
    rot = ['0', '0', sumT([[3 * k, 'x^{2}'], [3 * k, 'y^{2}']])];
    rot3E = sumE([[3 * k, 'x^2'], [3 * k, 'y^2']]);
    coef = Frac.of(3 * k * R ** 4, 2);
    integrand = fmt.coef(3 * k, 'r^{2}');
    integral = r`\int_{0}^{2\pi}\int_{0}^{${R}} ${fmt.coef(3 * k, 'r^{3}')}\,dr\,d\theta = 2\pi\cdot ${fmt.paren(3 * k)}\cdot\frac{${R}^{4}}{4}`;
    const z = `((${m * R})*cos(t) + (${n * R})*sin(t) + ${c})`;
    lineInt = `(${-k})*(${R}*sin(t))^3*(${-R}*sin(t)) + (${k})*(${R}*cos(t))^3*(${R}*cos(t)) + ${z}^3*((${-m * R})*sin(t) + (${n * R})*cos(t))`;
  }
  const zLine = sumT([[m, 'x'], [n, 'y'], [c, '']]);
  const e = exact(coef, { pi: true });
  const normal = vtex(String(-m), String(-n), '1');
  return {
    variant: 'plano-cilindro',
    statement: r`Sea $C$ la curva donde el plano $z = ${zLine}$ corta al cilindro $x^{2}+y^{2} = ${R * R}$, recorrida en sentido antihorario vista desde arriba. Usa el teorema de Stokes para calcular $\displaystyle\oint_C \mathbf{F}\cdot d\mathbf{r}$ con $\mathbf{F} = ${vtex(...F)}$. ${e.format}`,
    answer: e.answer,
    oracle: { kind: 'multi-integral', f: lineInt, vars: ['s', 't'], limits: [[0, 1], [0, '2pi']] },
    seconds: level === 1 ? 180 : 240,
    hints: [
      r`Toma como $S$ la porción del plano limitada por $C$: el teorema cambia la integral de línea por $\iint_S (\nabla\times\mathbf{F})\cdot\mathbf{n}\,dS$.`,
      r`La proyección de $S$ en el plano $xy$ es el disco $x^{2}+y^{2}\le ${R * R}$ y $\mathbf{n}\,dS = \langle -z_x, -z_y, 1\rangle\,dA$.`,
    ],
    solution: [
      step(r`Calcula el rotacional.`, r`\nabla\times\mathbf{F} = ${vtex(...rot)}`, {
        prompt: r`¿Cuál es la tercera componente del rotacional?`,
        answer: ans.expr(rot3E, { vars: ['x', 'y'] }),
      }),
      step(r`Como $C$ va en sentido antihorario visto desde arriba, el normal de $S$ apunta hacia arriba.`, r`\mathbf{n}\,dS = ${normal}\,dA`),
      step(r`Haz el producto punto.`, r`(\nabla\times\mathbf{F})\cdot\mathbf{n}\,dS = ${integrand}\,dA`),
      step(r`Integra sobre el disco $D$ de radio $${R}$.`, `${integral} = ${e.tex}`),
    ],
  };
}

/* --------------------------- superficie → borde --------------------------- */

function superficieABorde(rng: Rng, level: Level): Problem {
  const R = rng.int(1, 4);
  const k = rng.intNZ(-4, 4);
  const j = level === 3 ? rng.intNZ(-4, 4, [-k]) : k;
  const down = level === 3 && rng.bool();
  const dome = rng.bool();
  const surf = dome
    ? r`el hemisferio $x^{2}+y^{2}+z^{2} = ${R * R}$, $z\ge 0$`
    : r`la parte del paraboloide $z = ${R * R} - x^{2} - y^{2}$ con $z\ge 0$`;
  let F: [string, string, string];
  let onZ0: [string, string, string];
  let firstE: string;
  if (level === 1) {
    F = [fmt.coef(-k, 'y'), fmt.coef(k, 'x'), '0'];
    onZ0 = F;
    firstE = sumE([[-k, 'y']]);
  } else if (level === 2) {
    const s = rng.intNZ(-4, 4);
    F = [sumT([[s, 'z'], [-k, 'y']]), sumT([[k, 'x'], [1, 'z^{2}']]), 'xy'];
    onZ0 = [fmt.coef(-k, 'y'), fmt.coef(k, 'x'), 'xy'];
    firstE = sumE([[-k, 'y']]);
  } else {
    const a = rng.intNZ(-3, 3);
    const b = rng.intNZ(-3, 3);
    F = [sumT([[a, 'x'], [-k, 'y'], [1, 'z^{2}']]), sumT([[j, 'x'], [b, 'y']]), r`x e^{yz}`];
    onZ0 = [sumT([[a, 'x'], [-k, 'y']]), sumT([[j, 'x'], [b, 'y']]), 'x'];
    firstE = sumE([[a, 'x'], [-k, 'y']]);
  }
  // ∮(P dx + Q dy) = ±∬ (Q_x − P_y) dA = ±π R² (j + k)
  const sign = down ? -1 : 1;
  const e = exact(sign * (j + k) * R * R, { pi: true });
  const sense = down ? 'horario' : 'antihorario';
  // Oráculo: circulación parametrizada directa sobre el borde.
  const xt = `(${R}*cos(t))`;
  const yt = `(${sign * R}*sin(t))`;
  const dx = `(${-R}*sin(t))`;
  const dy = `(${sign * R}*cos(t))`;
  const pE = firstE.replace(/x/g, xt).replace(/y/g, yt);
  const qE = level === 3 ? `((${j})*${xt})` : `((${k})*${xt})`;
  // El término b·y de Q integra cero sobre el círculo (es exacto), así que no altera la circulación.
  return {
    variant: 'superficie-a-borde',
    statement: r`Usa el teorema de Stokes para calcular $\displaystyle\iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S}$, donde $S$ es ${surf}, con normal que apunta hacia ${down ? 'abajo' : 'arriba'} y $\mathbf{F} = ${vtex(...F)}$. ${e.format}`,
    answer: e.answer,
    oracle: { kind: 'multi-integral', f: `(${pE})*${dx} + ${qE}*${dy}`, vars: ['s', 't'], limits: [[0, 1], [0, '2pi']] },
    seconds: level === 1 ? 180 : 240,
    hints: [
      r`No necesitas integrar sobre $S$: el flujo del rotacional es la circulación de $\mathbf{F}$ sobre el borde de $S$.`,
      r`El borde es el círculo $x^{2}+y^{2} = ${R * R}$ en $z = 0$. Sobre él, $z = 0$ y $dz = 0$.`,
    ],
    traps: [{ answer: e.expr.startsWith('-') ? e.expr.slice(1) : `-${e.expr}`, message: 'Revisa el sentido del borde con la regla de la mano derecha: con el normal opuesto el signo cambia.' }],
    solution: [
      step(r`El borde de $S$ es el círculo de radio $${R}$ en el plano $z = 0$. Con el normal hacia ${down ? 'abajo' : 'arriba'}, se recorre en sentido ${sense} visto desde arriba.`, r`\mathbf{r}(t) = \langle ${fmt.coef(R, r`\cos t`)},\; ${down ? '-' : ''}${fmt.coef(R, r`\sen t`)},\; 0\rangle`),
      step(r`Sobre el borde, $z = 0$ y $dz = 0$: solo quedan las dos primeras componentes.`, r`\mathbf{F} = ${vtex(...onZ0)}`, {
        prompt: r`Con $z = 0$, ¿cuál es la primera componente de $\mathbf{F}$?`,
        answer: ans.expr(firstE, { vars: ['x', 'y'] }),
      }),
      step(r`Esa circulación en el plano se calcula con Green: $\oint (P\,dx + Q\,dy) = \pm\iint_D (Q_x - P_y)\,dA$, con $+$ en sentido antihorario.`, r`Q_x - P_y = ${j} - ${fmt.paren(-k)} = ${j + k}`),
      step(r`Multiplica por el área del disco, con el signo del sentido de recorrido.`, r`${down ? '-' : ''}${fmt.paren(j + k)}\cdot\pi\cdot ${R * R} = ${e.tex}`),
    ],
  };
}

/* -------------------------------- triángulo ------------------------------- */

function triangulo(rng: Rng, level: Level): Problem {
  const [p, q] = level === 3 ? rng.pick([[1, 2], [2, 1], [2, 2], [1, 3], [3, 1]]) : [1, 1];
  const c = level === 3 ? p * q * rng.int(1, 3) : rng.int(1, 6);
  let al = 0;
  let be = 0;
  let ga = 0;
  for (let i = 0; i < 60; i++) {
    al = 0; be = 0; ga = 0;
    if (level === 1) {
      const which = rng.int(0, 2);
      const v = rng.intNZ(-5, 5);
      if (which === 0) al = v; else if (which === 1) be = v; else ga = v;
    } else {
      al = rng.intNZ(-4, 4);
      be = rng.intNZ(-4, 4);
      ga = rng.intNZ(-4, 4);
    }
    if (al * p + be * q + ga !== 0) break;
  }
  // rot <β z, γ x, α y> = <α, β, γ>
  const comp = (k: number, v: string): string => (k === 0 ? '0' : fmt.coef(k, v));
  const F: [string, string, string] = [comp(be, 'z'), comp(ga, 'x'), comp(al, 'y')];
  const X = c / p;
  const Y = c / q;
  const area = Frac.of(X * Y, 2);
  const dot = al * p + be * q + ga;
  const e = exact(area.mul(dot));
  const plane = sumT([[p, 'x'], [q, 'y'], [1, 'z']]);
  // Oráculo: circulación directa sobre las tres aristas (X,0,0) → (0,Y,0) → (0,0,c).
  const edge1 = `(${ga * Y})*(${X}*(1 - t))`; // F_y dy sobre la arista 1 (z = 0)
  const edge2 = `(${al})*(${Y}*(1 - t))*(${c})`; // F_z dz sobre la arista 2 (x = 0)
  const edge3 = `(${be})*(${c}*(1 - t))*(${X})`; // F_x dx sobre la arista 3 (y = 0)
  return {
    variant: 'triangulo',
    statement: r`Sea $C$ el borde del triángulo del plano $${plane} = ${c}$ en el primer octante, recorrido en sentido antihorario visto desde arriba. Con $\mathbf{F} = ${vtex(...F)}$, calcula $\displaystyle\oint_C \mathbf{F}\cdot d\mathbf{r}$ usando Stokes. ${e.format}`,
    answer: e.answer,
    oracle: { kind: 'multi-integral', f: `${edge1} + ${edge2} + ${edge3}`, vars: ['s', 't'], limits: [[0, 1], [0, 1]] },
    seconds: 200,
    hints: [
      r`Calcula $\nabla\times\mathbf{F}$: resulta constante.`,
      r`La proyección del triángulo en $xy$ es el triángulo con vértices $(0,0)$, $(${X},0)$ y $(0,${Y})$; $\mathbf{n}\,dS = \langle ${p}, ${q}, 1\rangle\,dA$.`,
    ],
    solution: [
      step(r`Calcula el rotacional.`, r`\nabla\times\mathbf{F} = ${vtex(String(al), String(be), String(ga))}`),
      step(r`El plano es $z = ${sumT([[c, ''], [-p, 'x'], [-q, 'y']])}$. El normal hacia arriba cumple la regla de la mano derecha con el recorrido antihorario.`, r`\mathbf{n}\,dS = \langle ${p},\; ${q},\; 1\rangle\,dA`),
      step(r`El producto punto es constante.`, r`(\nabla\times\mathbf{F})\cdot\mathbf{n}\,dS = ${fmt.paren(dot)}\,dA`, {
        prompt: r`¿Cuánto vale $(\nabla\times\mathbf{F})\cdot\langle ${p}, ${q}, 1\rangle$?`,
        answer: ans.num(dot),
      }),
      step(r`Multiplica por el área del triángulo proyectado.`, r`${fmt.paren(dot)}\cdot\frac{${X}\cdot ${Y}}{2} = ${e.tex}`),
    ],
  };
}

/* ------------------------------- orientación ------------------------------ */

function orientacion(rng: Rng, level: Level): Problem {
  const R = rng.int(2, 9);
  const h = rng.int(2, 9);
  if (level === 1) {
    const up = rng.bool();
    const where = rng.pick([r`el disco $x^{2}+y^{2}\le ${R * R}$ en $z = ${h}$`, r`el hemisferio $x^{2}+y^{2}+z^{2} = ${R * R}$, $z\ge 0$`, r`el paraboloide $z = ${R * R} - x^{2}-y^{2}$, $z\ge 0$`, r`la superficie $z = ${h} - x^{2} - y^{2}$, $z \ge 0$`]);
    const right = up ? 'Antihorario visto desde arriba' : 'Horario visto desde arriba';
    const other = up ? 'Horario visto desde arriba' : 'Antihorario visto desde arriba';
    return {
      variant: 'orientacion',
      statement: r`La superficie $S$ es ${where}, orientada con normal hacia ${up ? 'arriba' : 'abajo'}. Para aplicar Stokes, ¿en qué sentido se recorre su borde?`,
      answer: ans.choiceFrom(right, [other, 'Da lo mismo: el signo de la integral no cambia', 'El borde no tiene un sentido definido']),
      seconds: 40,
      hints: [r`Usa la regla de la mano derecha: el pulgar va con $\mathbf{n}$ y los dedos marcan el sentido del borde.`],
      solution: [step(r`Apunta el pulgar de la mano derecha en la dirección de $\mathbf{n}$ (hacia ${up ? 'arriba' : 'abajo'}); al cerrar los dedos marcan el recorrido del borde.`), step(r`Visto desde arriba, el recorrido es ${up ? 'antihorario' : 'horario'}.`)],
    };
  }
  if (level === 2) {
    const caso = rng.pick(['disco', 'misma-superficie'] as const);
    const shape = rng.pick([r`$z = ${R * R} - x^{2} - y^{2}$ con $z \ge 0$`, r`$x^{2}+y^{2}+z^{2} = ${R * R}$ con $z\ge 0$`]);
    if (caso === 'disco') {
      return {
        variant: 'orientacion',
        statement: r`Sea $S$ la superficie ${shape}, orientada hacia arriba. ¿Con cuál integral coincide siempre $\displaystyle\iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S}$, para todo campo $\mathbf{F}$ con derivadas continuas?`,
        answer: ans.choiceFrom(r`$\iint_D (\nabla\times\mathbf{F})\cdot\mathbf{k}\,dA$ sobre el disco $x^{2}+y^{2}\le ${R * R}$ en $z=0$`, [
          r`$-\iint_D (\nabla\times\mathbf{F})\cdot\mathbf{k}\,dA$ sobre el disco $x^{2}+y^{2}\le ${R * R}$ en $z=0$`,
          r`$\iint_D (\nabla\cdot\mathbf{F})\,dA$ sobre el disco $x^{2}+y^{2}\le ${R * R}$ en $z=0$`,
          r`$\iint_D (\nabla\times\mathbf{F})\cdot\mathbf{k}\,dA$ sobre el disco $x^{2}+y^{2}\le ${R}$ en $z=0$`,
        ]),
        seconds: 60,
        hints: [r`Dos superficies con el mismo borde y orientaciones compatibles dan el mismo flujo del rotacional.`],
        solution: [
          step(r`Ambas superficies tienen como borde el círculo de radio $${R}$ en $z = 0$.`),
          step(r`Por Stokes, las dos integrales valen la misma circulación, siempre que el normal del disco sea $\mathbf{k}$ (compatible con el de $S$).`, r`\iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S} = \oint_C \mathbf{F}\cdot d\mathbf{r} = \iint_D (\nabla\times\mathbf{F})\cdot\mathbf{k}\,dA`),
        ],
      };
    }
    return {
      variant: 'orientacion',
      statement: r`El círculo $C$: $x^{2}+y^{2} = ${R * R}$, $z = 0$, se recorre en sentido antihorario visto desde arriba. ¿Cuál de estas superficies, con la orientación indicada, sirve para calcular $\oint_C \mathbf{F}\cdot d\mathbf{r}$ con Stokes?`,
      answer: ans.choiceFrom(r`El paraboloide $z = ${h}\left(1 - \frac{x^{2}+y^{2}}{${R * R}}\right)$, $z\ge0$, hacia arriba`, [
        r`El paraboloide $z = ${h}\left(1 - \frac{x^{2}+y^{2}}{${R * R}}\right)$, $z\ge0$, hacia abajo`,
        r`El cilindro $x^{2}+y^{2} = ${R * R}$, $0\le z\le ${h}$, hacia afuera`,
        r`La esfera completa $x^{2}+y^{2}+z^{2} = ${R * R}$ hacia afuera`,
      ]),
      seconds: 60,
      hints: [r`La superficie debe tener como borde exactamente $C$ (una sola curva) y el normal debe seguir la regla de la mano derecha.`],
      solution: [
        step(r`El cilindro tiene dos curvas de borde y la esfera completa no tiene borde: ninguno sirve.`),
        step(r`El paraboloide tiene como único borde a $C$; para el recorrido antihorario su normal debe apuntar hacia arriba.`),
      ],
    };
  }
  const k = rng.int(2, 9);
  return {
    variant: 'orientacion',
    statement: r`$S$ es la esfera completa $x^{2}+y^{2}+z^{2} = ${R * R}$ orientada hacia afuera y $\mathbf{F} = ${vtex(fmt.coef(k, 'yz'), fmt.coef(h, 'x^{2}'), r`e^{xy}`)}$. ¿Cuánto vale $\displaystyle\iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S}$?`,
    answer: ans.num(0),
    seconds: 60,
    hints: [r`¿Cuál es el borde de una superficie cerrada? Piensa en partir la esfera por el ecuador.`],
    solution: [
      step(r`La esfera no tiene borde. Si la partes en dos hemisferios, ambos comparten el ecuador, pero cada uno lo recorre en sentido contrario.`),
      step(r`Por Stokes, las dos circulaciones se cancelan.`, r`\iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S} = \oint_C \mathbf{F}\cdot d\mathbf{r} - \oint_C \mathbf{F}\cdot d\mathbf{r} = 0`),
    ],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'calculo-vectorial/stokes',

  lesson: {
    intro: r`El **teorema de Stokes** une una integral de línea con una de superficie: la circulación de $\mathbf{F}$ alrededor del borde $C$ es igual al flujo del rotacional a través de cualquier superficie $S$ que tenga ese borde. Es la versión en el espacio del teorema de Green, y permite elegir el lado más fácil de calcular.`,

    visual: {
      text: r`Imagina la superficie cubierta de rueditas que giran. En cada parche, \naranja{$(\nabla\times\mathbf{F})\cdot\mathbf{n}$} mide cuánto gira. Los giros vecinos se cancelan en las costuras interiores y solo sobrevive el recorrido del borde \rojo{$C$}. Por eso el resultado depende únicamente del borde, no de la forma de $S$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3], y: [-3, 3], equalAspect: true,
            vectorField: { p: '-y', q: 'x', color: 'azul' },
            implicit: [{ expr: 'x^2 + y^2 - 4', color: 'rojo' }],
            alt: 'Campo de flechas que giran en sentido antihorario y un círculo rojo de radio dos que marca el borde.',
          }),
          caption: r`El campo $\langle -y, x\rangle$ gira: su rotacional es $2\mathbf{k}$ y la circulación sobre \rojo{$C$} es $2\cdot 4\pi = 8\pi$.`,
        },
        {
          figure: space({
            x: [-2.5, 2.5], y: [-2.5, 2.5], z: [0, 5],
            surfaces: [{ expr: '4 - x^2 - y^2', color: 'gris' }],
            curves: [{ x: '2*cos(t)', y: '2*sin(t)', z: '0', t: [0, 6.283], color: 'rojo' }],
            vectors: [{ from: [0, 0, 4], to: [0, 0, 5], color: 'naranja', label: 'n' }],
            alt: 'Domo en forma de paraboloide con un círculo rojo como borde y un vector normal naranja hacia arriba en la cima.',
          }),
          caption: r`El domo y el disco comparten el borde \rojo{rojo}: el flujo del rotacional es el mismo en los dos.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una superficie cubierta de molinillos diminutos. Cada molinillo gira según el rotacional del campo. ' +
        'Si sumas lo que giran todos, los molinillos vecinos empujan en sentidos opuestos sobre su frontera común y se cancelan. Solo queda lo que ocurre en la orilla. ' +
        'Eso dice Stokes: la suma del giro dentro de la superficie es igual a la circulación alrededor del borde. ' +
        'Como solo importa el borde, puedes cambiar la superficie por otra más sencilla con la misma orilla, por ejemplo un disco plano en lugar de una cúpula. ' +
        'Hay que respetar el sentido: apunta el pulgar derecho en la dirección de la normal, y tus dedos indican por dónde recorrer el borde. ' +
        'Pregúntate siempre qué es más fácil: la línea o la superficie, y elige el camino corto.',
      mnemonic: 'El giro de adentro es la vuelta de la orilla.',
      selfTalk: '¿Por qué dos superficies con el mismo borde dan el mismo flujo del rotacional?',
    },

    reading: {
      text: r`**Teorema de Stokes.** Sea $S$ una superficie suave a trozos, orientada por $\mathbf{n}$, cuyo borde $C$ es una curva cerrada simple orientada positivamente, y sea $\mathbf{F}$ un campo con derivadas parciales continuas en una región que contiene a $S$. Entonces

$$\oint_C \mathbf{F}\cdot d\mathbf{r} = \iint_S (\nabla\times\mathbf{F})\cdot\mathbf{n}\,dS.$$

**Orientación positiva.** Al recorrer $C$ con la cabeza del lado de $\mathbf{n}$, la superficie queda a tu izquierda (regla de la mano derecha).

**Procedimiento.**

1. Decide qué lado es más sencillo: la línea o la superficie.
2. Si usas la superficie, calcula $\nabla\times\mathbf{F}$ y $\mathbf{n}\,dS$.
3. Si usas la línea, parametriza $C$ con el sentido correcto.

**Notas.** Si $S$ es cerrada, no tiene borde y el flujo del rotacional es $0$. Green es el caso en que $S$ es una región del plano $xy$ con $\mathbf{n} = \mathbf{k}$.`,
      terms: [
        { term: 'Circulación', def: r`Integral de línea $\oint_C \mathbf{F}\cdot d\mathbf{r}$ a lo largo de una curva cerrada.` },
        { term: 'Orientación compatible', def: r`Sentido del borde que sigue la regla de la mano derecha respecto al normal.` },
      ],
    },

    kinesthetic: {
      activity: r`En el campo giratorio $\langle -y, x\rangle$, agranda el círculo \rojo{rojo} con el deslizador $a$. **Predice** qué pasa con la circulación si duplicas el radio: ¿se duplica o se cuadruplica? Compara con el área del disco por el rotacional y comprueba que las dos lecturas coinciden.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 2.5, step: 0.25, value: 1 }],
        graph: graph({
          x: [-3, 3], y: [-3, 3], equalAspect: true,
          vectorField: { p: '-y', q: 'x', color: 'azul' },
          implicit: [{ expr: 'x^2 + y^2 - a^2', color: 'rojo' }],
          alt: 'Campo giratorio antihorario con un círculo rojo de radio variable.',
        }),
        readouts: [
          { label: r`Circulación $2\pi a^{2}$`, expr: '2*pi*a^2', decimals: 3 },
          { label: r`Área del disco por rotacional`, expr: 'pi*a^2*2', decimals: 3 },
        ],
        prompt: r`Busca el radio con el que la circulación es el cuádruple que con $a = 1$.`,
      },
    },

    formulas: [STOKES, r`\mathbf{n}\,dS = \langle -g_x, -g_y, 1\rangle\,dA \;\; (z = g(x,y),\ \text{hacia arriba})`],

    mistakes: [
      {
        wrong: r`$\oint_C \mathbf{F}\cdot d\mathbf{r} = \iint_S \mathbf{F}\cdot d\mathbf{S}$`,
        right: r`$\oint_C \mathbf{F}\cdot d\mathbf{r} = \iint_S (\nabla\times\mathbf{F})\cdot d\mathbf{S}$`,
        why: r`En la superficie se integra el rotacional, no el campo.`,
      },
      {
        wrong: r`Recorrer $C$ en sentido horario con el normal hacia arriba.`,
        right: r`Con el normal hacia arriba, $C$ se recorre en sentido antihorario visto desde arriba.`,
        why: r`La regla de la mano derecha liga las dos orientaciones; si no, cambia el signo.`,
      },
    ],

    realWorld: r`En electromagnetismo, Stokes traduce la ley de Faraday entre su forma integral y su forma diferencial.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'superficie-a-borde': return superficieABorde(rng, level);
      case 'triangulo': return triangulo(rng, level);
      case 'orientacion': return orientacion(rng, level);
      default: return planoCilindro(rng, level);
    }
  },
});
