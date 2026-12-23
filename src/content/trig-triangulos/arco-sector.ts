/**
 * Longitud de arco, área de un sector circular y rapidez lineal y angular.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['longitud-arco', 'area-sector', 'despejar', 'rapidez'] as const;
type Variant = (typeof VARIANTS)[number];

const piTex = (f: Frac): string => fmt.pi(f.n, f.d);
const piEx = (f: Frac): string => ex.pi(f.n, f.d);
const LENGTH_UNITS = ['cm', 'm'] as const;

/** Sector circular dibujado a escala angular (radio fijo 4). */
function sectorFigure(theta: number, o: { radius: string; angle: string; arc?: string; area?: string; alt: string }): GraphSpec {
  const R = 4;
  const mid = theta / 2;
  return graph({
    x: [-5.4, 5.4],
    y: [-5.4, 5.4],
    axes: false,
    equalAspect: true,
    segments: [
      { from: [0, 0], to: [R, 0], color: 'naranja', label: o.radius },
      { from: [0, 0], to: [R * Math.cos(theta), R * Math.sin(theta)], color: 'naranja' },
    ],
    arcs: [
      { cx: 0, cy: 0, r: R, from: 0, to: theta, color: 'azul', label: o.arc },
      { cx: 0, cy: 0, r: 1.1, from: 0, to: theta, color: 'rojo', label: o.angle },
    ],
    labels: o.area ? [{ x: 2.2 * Math.cos(mid), y: 2.2 * Math.sin(mid), text: o.area, color: 'verde' }] : undefined,
    alt: o.alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: longitud de arco                                               */
/* -------------------------------------------------------------------------- */

function longitudArco(rng: Rng, level: Level): Problem {
  const u = rng.pick(LENGTH_UNITS);
  const mode = level === 1 ? 'rad-decimal' : level === 2 ? 'grados' : rng.pick(['rad-pi', 'grados-decimal'] as const);

  if (mode === 'rad-decimal') {
    const rad = rng.int(3, 12);
    const th = rng.pick([0.5, 1.5, 2, 2.5, 3]);
    const s = Frac.of(rad).mul(Frac.of(Math.round(th * 2), 2));
    return {
      variant: 'longitud-arco',
      statement: r`Un sector circular tiene radio $${rad}$ ${u} y ángulo central $\theta = ${fmt.num(th)}$ rad. ¿Cuál es la longitud $s$ del arco?`,
      figure: sectorFigure(th, {
        radius: r`${rad}\ \text{${u}}`,
        angle: r`${fmt.num(th)}\ \text{rad}`,
        arc: r`s`,
        alt: `Un sector circular con dos radios naranjas, un ángulo central rojo y el arco azul cuya longitud se busca.`,
      }),
      answer: ans.num(s.toNumber(), { unit: u }),
      oracle: { kind: 'value', expr: `${rad}*${th}` },
      seconds: 40,
      hints: [
        r`La longitud de arco es $s = r\theta$ cuando $\theta$ está en radianes.`,
        r`El ángulo ya viene en radianes: multiplica el radio por $\theta$.`,
      ],
      solution: [
        step(r`La fórmula $s = r\theta$ vale cuando el ángulo está en **radianes**, y aquí ya lo está.`, r`s = r\theta`),
        step(r`Sustituye $r = ${rad}$ y $\theta = ${fmt.num(th)}$ y multiplica.`, r`s = ${rad} \cdot ${fmt.num(th)} = ${fmt.num(s)}\ \text{${u}}`),
      ],
    };
  }

  if (mode === 'grados') {
    const rad = rng.int(3, 15);
    const deg = rng.pick([30, 45, 60, 90, 120, 135, 150, 210, 240, 270, 300]);
    const f = Frac.of(deg, 180);
    const c = Frac.of(rad * deg, 180);
    return {
      variant: 'longitud-arco',
      statement: r`Un sector circular tiene radio $${rad}$ ${u} y ángulo central de $${fmt.deg(deg)}$. Calcula la longitud del arco. Deja la respuesta en términos de $\pi$.`,
      figure: sectorFigure((deg * Math.PI) / 180, {
        radius: r`${rad}\ \text{${u}}`,
        angle: fmt.deg(deg),
        arc: r`s`,
        alt: `Un sector circular con dos radios naranjas, un ángulo central rojo en grados y el arco azul cuya longitud se busca.`,
      }),
      answer: ans.exact(piEx(c), { unit: u }),
      answerLatex: piTex(c),
      oracle: { kind: 'value', expr: `${rad}*${deg}*pi/180` },
      seconds: 70,
      hints: [
        r`Antes de usar $s = r\theta$, pasa el ángulo a radianes: multiplica por $\frac{\pi}{180}$.`,
        r`Multiplica el radio por el ángulo en radianes y simplifica la fracción.`,
      ],
      solution: [
        step(
          r`La fórmula $s = r\theta$ exige $\theta$ en radianes. Convierte $${fmt.deg(deg)}$ multiplicando por $\frac{\pi}{180}$.`,
          r`\theta = ${fmt.deg(deg)} \cdot \frac{\pi}{180} = ${piTex(f)}`,
          { prompt: r`¿Cuánto mide $\theta$ en radianes? (en términos de $\pi$)`, answer: ans.exact(piEx(f)) },
        ),
        step(r`Sustituye en la fórmula del arco.`, r`s = r\theta = ${rad} \cdot ${piTex(f)}`),
        step(r`Multiplica y simplifica.`, r`s = ${piTex(c)}\ \text{${u}}`),
      ],
    };
  }

  if (mode === 'rad-pi') {
    const d = rng.pick([3, 4, 6]);
    const n = rng.pick([1, 3, 5, 7].filter((k) => k < 2 * d && Frac.of(k, d).d === d));
    const th = Frac.of(n, d);
    const rad = rng.int(3, 12);
    const c = th.mul(rad);
    return {
      variant: 'longitud-arco',
      statement: r`En una circunferencia de radio $${rad}$ ${u}, un ángulo central mide $${piTex(th)}$ radianes. ¿Cuánto mide el arco que abarca? Deja la respuesta en términos de $\pi$.`,
      answer: ans.exact(piEx(c), { unit: u }),
      answerLatex: piTex(c),
      oracle: { kind: 'value', expr: `${rad}*(${th.toExpr()})*pi` },
      seconds: 60,
      hints: [
        r`El ángulo ya está en radianes, así que $s = r\theta$ se aplica directamente.`,
        r`El resultado conserva el $\pi$: multiplica el radio por la fracción y simplifica.`,
      ],
      solution: [
        step(r`El ángulo está en radianes, así que se puede usar $s = r\theta$ directamente.`, r`s = r\theta`),
        step(r`Sustituye el radio y el ángulo.`, r`s = ${rad} \cdot ${piTex(th)}`),
        step(r`Multiplica y simplifica la fracción.`, r`s = ${piTex(c)}\ \text{${u}}`, {
          prompt: r`¿Cuánto vale el coeficiente de $\pi$ en la longitud del arco?`,
          answer: ans.frac(c.n, c.d),
        }),
      ],
    };
  }

  // grados-decimal: aproximación con calculadora.
  const rad = rng.decimal(3, 12, 1);
  const deg = rng.pick([20, 25, 40, 55, 70, 80, 100, 110, 125, 140, 160, 200, 220, 250, 280]);
  const s = (rad * deg * Math.PI) / 180;
  return {
    variant: 'longitud-arco',
    statement: r`Un arco de circunferencia de radio $${fmt.num(rad)}$ ${u} subtiende un ángulo central de $${fmt.deg(deg)}$. Calcula su longitud y redondea a dos decimales.`,
    answer: ans.rounded(s, 2, { unit: u }),
    oracle: { kind: 'value', expr: `${rad}*${deg}*pi/180` },
    calc: true,
    seconds: 80,
    hints: [
      r`Convierte el ángulo a radianes antes de usar $s = r\theta$.`,
      r`No redondees hasta el final: usa la tecla $\pi$ de la calculadora.`,
    ],
    solution: [
      step(r`Convierte el ángulo a radianes.`, r`\theta = ${fmt.deg(deg)} \cdot \frac{\pi}{180} \approx ${fmt.dec((deg * Math.PI) / 180, 4)} \text{ rad}`, {
        prompt: r`¿Cuántos radianes son $${fmt.deg(deg)}$? Redondea a cuatro decimales.`,
        answer: ans.rounded((deg * Math.PI) / 180, 4),
      }),
      step(r`Aplica $s = r\theta$.`, r`s = ${fmt.num(rad)} \cdot \frac{${deg}\pi}{180}`),
      step(r`Calcula y redondea a dos decimales.`, r`s \approx ${fmt.dec(s, 2)}\ \text{${u}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: área de un sector                                              */
/* -------------------------------------------------------------------------- */

function areaSector(rng: Rng, level: Level): Problem {
  const u = rng.pick(LENGTH_UNITS);
  const u2 = `${u}²`;
  const mode = level === 1 ? 'rad-decimal' : level === 2 ? 'grados' : rng.pick(['rad-pi', 'decimal'] as const);

  if (mode === 'rad-decimal') {
    const rad = rng.int(3, 10);
    const th = rng.pick([1, 2, 3, 0.5, 1.5]);
    const A = Frac.of(rad * rad * Math.round(th * 2), 4);
    return {
      variant: 'area-sector',
      statement: r`Calcula el área de un sector circular de radio $${rad}$ ${u} y ángulo central $${fmt.num(th)}$ rad.`,
      figure: sectorFigure(th, {
        radius: r`${rad}\ \text{${u}}`,
        angle: r`${fmt.num(th)}\ \text{rad}`,
        area: r`A`,
        alt: `Un sector circular con dos radios naranjas y un ángulo central rojo; la región interior, de área A, es la que se busca.`,
      }),
      answer: ans.num(A.toNumber(), { unit: u2 }),
      oracle: { kind: 'value', expr: `0.5*${rad}^2*${th}` },
      seconds: 50,
      hints: [r`El área de un sector es $A = \frac{1}{2}r^2\theta$, con $\theta$ en radianes.`, r`Calcula primero $r^2$ y luego multiplica por $\theta$ y por $\frac{1}{2}$.`],
      solution: [
        step(r`El ángulo está en radianes, así que se usa $A = \frac{1}{2}r^2\theta$.`, r`A = \frac{1}{2}r^2\theta`),
        step(r`Calcula $r^2$.`, r`r^2 = ${rad}^2 = ${rad * rad}`, { prompt: r`¿Cuánto vale $r^2$?`, answer: ans.num(rad * rad) }),
        step(r`Sustituye y multiplica.`, r`A = \frac{1}{2} \cdot ${rad * rad} \cdot ${fmt.num(th)} = ${fmt.num(A)}\ \text{${u}}^{2}`),
      ],
    };
  }

  if (mode === 'grados') {
    const rad = rng.int(2, 12);
    const deg = rng.pick([30, 45, 60, 90, 120, 135, 150, 180, 240, 270, 300]);
    const f = Frac.of(deg, 180);
    const c = Frac.of(deg * rad * rad, 360);
    return {
      variant: 'area-sector',
      statement: r`Un sector circular tiene radio $${rad}$ ${u} y ángulo central de $${fmt.deg(deg)}$. Calcula su área. Deja la respuesta en términos de $\pi$.`,
      figure: sectorFigure((deg * Math.PI) / 180, {
        radius: r`${rad}\ \text{${u}}`,
        angle: fmt.deg(deg),
        area: r`A`,
        alt: `Un sector circular con dos radios naranjas y un ángulo central rojo en grados; la región interior es la que se busca.`,
      }),
      answer: ans.exact(piEx(c), { unit: u2 }),
      answerLatex: piTex(c),
      oracle: { kind: 'value', expr: `0.5*${rad}^2*${deg}*pi/180` },
      seconds: 80,
      hints: [
        r`Pasa el ángulo a radianes ($\times \frac{\pi}{180}$) y usa $A = \frac{1}{2}r^2\theta$.`,
        r`Otra forma: el sector es la fracción $\frac{${deg}}{360}$ del área del círculo $\pi r^2$.`,
      ],
      solution: [
        step(r`Convierte el ángulo a radianes, porque $A = \frac{1}{2}r^2\theta$ lo exige.`, r`\theta = ${fmt.deg(deg)} \cdot \frac{\pi}{180} = ${piTex(f)}`, {
          prompt: r`¿Cuánto mide $\theta$ en radianes? (en términos de $\pi$)`,
          answer: ans.exact(piEx(f)),
        }),
        step(r`Sustituye en la fórmula del área.`, r`A = \frac{1}{2} \cdot ${rad}^2 \cdot ${piTex(f)} = \frac{${rad * rad}}{2} \cdot ${piTex(f)}`),
        step(r`Multiplica y simplifica.`, r`A = ${piTex(c)}\ \text{${u}}^{2}`),
      ],
    };
  }

  if (mode === 'rad-pi') {
    const d = rng.pick([2, 3, 4, 6]);
    const n = rng.pick([1, 3, 5, 7, 11].filter((k) => k < 2 * d && Frac.of(k, d).d === d));
    const th = Frac.of(n, d);
    const rad = rng.int(3, 10);
    const c = th.mul(rad * rad).div(2);
    return {
      variant: 'area-sector',
      statement: r`Un sector circular tiene radio $${rad}$ ${u} y ángulo central $${piTex(th)}$ rad. ¿Cuál es su área? Deja la respuesta en términos de $\pi$.`,
      answer: ans.exact(piEx(c), { unit: u2 }),
      answerLatex: piTex(c),
      oracle: { kind: 'value', expr: `0.5*${rad}^2*(${th.toExpr()})*pi` },
      seconds: 70,
      hints: [r`Usa $A = \frac{1}{2}r^2\theta$: el ángulo ya está en radianes.`, r`Conserva el $\pi$ y multiplica las fracciones con cuidado.`],
      solution: [
        step(r`El ángulo está en radianes, así que se aplica directamente $A = \frac{1}{2}r^2\theta$.`, r`A = \frac{1}{2}r^2\theta`),
        step(r`Calcula $\frac{1}{2}r^2$.`, r`\frac{1}{2} \cdot ${rad}^2 = ${fmt.num(Frac.of(rad * rad, 2))}`, {
          prompt: r`¿Cuánto vale $\frac{1}{2}r^2$?`,
          answer: ans.frac(rad * rad, 2),
        }),
        step(r`Multiplica por el ángulo y simplifica.`, r`A = ${fmt.num(Frac.of(rad * rad, 2))} \cdot ${piTex(th)} = ${piTex(c)}\ \text{${u}}^{2}`),
      ],
    };
  }

  // decimal: calculadora.
  const rad = rng.decimal(3, 12, 1);
  const th = rng.decimal(0.6, 5.5, 1);
  const A = 0.5 * rad * rad * th;
  return {
    variant: 'area-sector',
    statement: r`Un sector circular tiene radio $${fmt.num(rad)}$ ${u} y ángulo central $${fmt.num(th)}$ rad. Calcula su área y redondea a un decimal.`,
    answer: ans.rounded(A, 1, { unit: u2 }),
    oracle: { kind: 'value', expr: `0.5*${rad}^2*${th}` },
    calc: true,
    seconds: 70,
    hints: [r`$A = \frac{1}{2}r^2\theta$ con $\theta$ en radianes.`, r`Eleva el radio al cuadrado antes de multiplicar y redondea solo al final.`],
    solution: [
      step(r`El ángulo está en radianes: usa $A = \frac{1}{2}r^2\theta$.`, r`A = \frac{1}{2}r^2\theta`),
      step(r`Calcula $r^2$.`, r`r^2 = ${fmt.num(rad)}^2 \approx ${fmt.dec(rad * rad, 2)}`, {
        prompt: r`¿Cuánto vale $r^2$? (redondea a dos decimales)`,
        answer: ans.rounded(rad * rad, 2),
      }),
      step(r`Sustituye y redondea a un decimal.`, r`A = \frac{1}{2} \cdot ${fmt.num(rad)}^2 \cdot ${fmt.num(th)} \approx ${fmt.dec(A, 1)}\ \text{${u}}^{2}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: despejar radio o ángulo                                        */
/* -------------------------------------------------------------------------- */

function despejar(rng: Rng, level: Level): Problem {
  const u = rng.pick(LENGTH_UNITS);
  const kind = level === 1 ? 'angulo' : level === 2 ? rng.pick(['radio', 'angulo-grados'] as const) : rng.pick(['radio-pi', 'angulo-grados', 'radio-area'] as const);

  if (kind === 'angulo') {
    let rad = 6;
    let s = 9;
    for (let i = 0; i < 100; i++) {
      rad = rng.int(3, 12);
      s = rng.int(2, 24);
      if (s !== rad && Frac.of(s, rad).d > 1) break;
    }
    const th = Frac.of(s, rad);
    return {
      variant: 'despejar',
      statement: r`Un arco de $${s}$ ${u} pertenece a una circunferencia de radio $${rad}$ ${u}. ¿Cuánto mide su ángulo central, en radianes? Escribe la respuesta como entero o fracción simplificada.`,
      answer: ans.frac(th, 1, { unit: 'rad' }),
      oracle: { kind: 'roots', lhs: `${rad}*x`, rhs: `${s}`, var: 'x' },
      seconds: 50,
      hints: [r`Parte de $s = r\theta$ y despeja $\theta$.`, r`Divide la longitud del arco entre el radio; las unidades se cancelan.`],
      solution: [
        step(r`Parte de la fórmula de la longitud de arco, $s = r\theta$.`, r`s = r\theta`),
        step(r`Despeja $\theta$ dividiendo ambos lados entre $r$.`, r`\theta = \frac{s}{r}`),
        step(r`Sustituye y simplifica la fracción. El resultado está en radianes.`, r`\theta = \frac{${s}}{${rad}} = ${fmt.num(th)}\ \text{rad}`, {
          prompt: r`Divide $${s}$ entre $${rad}$ y simplifica. ¿Qué fracción queda?`,
          answer: ans.frac(th),
        }),
      ],
    };
  }

  if (kind === 'radio') {
    const rad = rng.int(4, 15);
    const th = rng.pick([0.5, 1.5, 2, 2.5, 3, 1.25]);
    const s = rad * th;
    return {
      variant: 'despejar',
      statement: r`Un arco de longitud $${fmt.num(s)}$ ${u} subtiende un ángulo central de $${fmt.num(th)}$ rad. ¿Cuál es el radio de la circunferencia?`,
      answer: ans.num(rad, { unit: u }),
      oracle: { kind: 'roots', lhs: `x*${th}`, rhs: `${s}`, var: 'x' },
      seconds: 55,
      hints: [r`Despeja $r$ de $s = r\theta$.`, r`El ángulo ya está en radianes: divide la longitud del arco entre $\theta$.`],
      solution: [
        step(r`Parte de $s = r\theta$.`, r`s = r\theta`),
        step(r`Despeja $r$ dividiendo entre $\theta$.`, r`r = \frac{s}{\theta}`),
        step(r`Sustituye y divide.`, r`r = \frac{${fmt.num(s)}}{${fmt.num(th)}} = ${rad}\ \text{${u}}`),
      ],
    };
  }

  if (kind === 'angulo-grados') {
    const rad = rng.int(3, 12);
    const deg = rng.pick([30, 45, 60, 72, 90, 120, 135, 150, 216, 240, 270]);
    const c = Frac.of(rad * deg, 180); // s = cπ
    const th = Frac.of(deg, 180);
    return {
      variant: 'despejar',
      statement: r`Un arco de longitud $${piTex(c)}$ ${u} pertenece a una circunferencia de radio $${rad}$ ${u}. ¿Cuánto mide su ángulo central en grados?`,
      answer: ans.num(deg, { unit: '°' }),
      oracle: { kind: 'roots', lhs: `${rad}*x*pi/180`, rhs: `(${c.toExpr()})*pi`, var: 'x' },
      seconds: 80,
      hints: [r`Primero halla $\theta = \frac{s}{r}$ en radianes (el $\pi$ se conserva).`, r`Luego convierte a grados multiplicando por $\frac{180^\circ}{\pi}$.`],
      solution: [
        step(r`Despeja el ángulo de $s = r\theta$, en radianes.`, r`\theta = \frac{s}{r} = ${piTex(c)} \div ${rad} = ${piTex(th)} \text{ rad}`, {
          prompt: r`¿Cuántos radianes mide $\theta$? (en términos de $\pi$)`,
          answer: ans.exact(piEx(th)),
        }),
        step(r`Convierte a grados multiplicando por $\frac{180^\circ}{\pi}$.`, r`\theta = ${piTex(th)} \cdot \frac{180^\circ}{\pi}`),
        step(r`El $\pi$ se cancela y queda la medida en grados.`, r`\theta = ${fmt.deg(deg)}`),
      ],
    };
  }

  if (kind === 'radio-pi') {
    const d = rng.pick([3, 4, 6]);
    const n = rng.pick([1, 3, 5, 7].filter((k) => k < 2 * d && Frac.of(k, d).d === d));
    const th = Frac.of(n, d);
    const rad = rng.int(3, 12);
    const c = th.mul(rad);
    return {
      variant: 'despejar',
      statement: r`Un arco de longitud $${piTex(c)}$ ${u} subtiende un ángulo central de $${piTex(th)}$ rad. ¿Cuál es el radio de la circunferencia?`,
      answer: ans.num(rad, { unit: u }),
      oracle: { kind: 'roots', lhs: `x*(${th.toExpr()})*pi`, rhs: `(${c.toExpr()})*pi`, var: 'x' },
      seconds: 80,
      hints: [r`Despeja $r$ en $s = r\theta$: $r = \frac{s}{\theta}$.`, r`Al dividir dos fracciones con $\pi$, el $\pi$ se cancela.`],
      solution: [
        step(r`Despeja el radio de $s = r\theta$.`, r`r = \frac{s}{\theta}`),
        step(r`Sustituye. El $\pi$ aparece arriba y abajo, así que se cancela.`, r`r = \frac{s}{\theta} = ${piTex(c)} \div ${piTex(th)} = ${fmt.num(c)} \div ${fmt.num(th)}`),
        step(r`Divide fracciones: multiplica por el inverso del divisor.`, r`r = ${fmt.num(c)} \cdot ${fmt.num(th.inv())} = ${rad}\ \text{${u}}`, {
          prompt: r`¿Cuánto vale $r$?`,
          answer: ans.num(rad),
        }),
      ],
    };
  }

  // radio-area: A = ½ r² θ
  const rad = rng.int(3, 12);
  const th = rng.pick([0.5, 1.5, 2, 3, 2.5]);
  const A = Frac.of(rad * rad * Math.round(th * 2), 4);
  return {
    variant: 'despejar',
    statement: r`Un sector circular de ángulo central $${fmt.num(th)}$ rad tiene un área de $${fmt.num(A)}$ ${u}². ¿Cuál es el radio?`,
    answer: ans.num(rad, { unit: u }),
    oracle: { kind: 'roots', lhs: `0.5*x^2*${th}`, rhs: `${A.toExpr()}`, var: 'x' },
    seconds: 90,
    hints: [r`Despeja $r^2$ de $A = \frac{1}{2}r^2\theta$ y luego saca la raíz cuadrada.`, r`El radio es una longitud, así que toma la raíz positiva.`],
    solution: [
      step(r`Parte de $A = \frac{1}{2}r^2\theta$ y despeja $r^2$: multiplica por $2$ y divide entre $\theta$.`, r`r^2 = \frac{2A}{\theta}`),
      step(r`Sustituye y calcula.`, r`r^2 = \frac{2 \cdot ${fmt.num(A)}}{${fmt.num(th)}} = ${rad * rad}`, {
        prompt: r`¿Cuánto vale $r^2$?`,
        answer: ans.num(rad * rad),
      }),
      step(r`Saca la raíz cuadrada positiva.`, r`r = \sqrt{${rad * rad}} = ${rad}\ \text{${u}}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rapidez lineal y angular                                       */
/* -------------------------------------------------------------------------- */

function rapidez(rng: Rng, level: Level): Problem {
  const kind =
    level === 1
      ? rng.pick(['v-desde-omega', 'omega-desde-v'] as const)
      : level === 2
        ? rng.pick(['lineal-rpm', 'angular-rpm'] as const)
        : rng.pick(['lineal-cm-s', 'rpm-desde-v'] as const);

  if (kind === 'v-desde-omega') {
    const rad = rng.int(4, 30);
    const w = rng.int(2, 9);
    return {
      variant: 'rapidez',
      statement: r`Una rueda de radio $${rad}$ cm gira con rapidez angular de $${w}$ rad/s. ¿Qué rapidez lineal tiene un punto de su borde?`,
      answer: ans.num(rad * w, { unit: 'cm/s' }),
      oracle: { kind: 'value', expr: `${rad}*${w}` },
      seconds: 40,
      hints: [r`La rapidez lineal de un punto a distancia $r$ del centro es $v = r\omega$.`, r`Multiplica el radio por la rapidez angular (en radianes por segundo).`],
      solution: [
        step(r`La rapidez lineal $v$ de un punto del borde se relaciona con la angular $\omega$ mediante $v = r\omega$ (con $\omega$ en rad/s).`, r`v = r\omega`),
        step(r`Sustituye $r = ${rad}$ cm y $\omega = ${w}$ rad/s y multiplica.`, r`v = ${rad} \cdot ${w} = ${rad * w}\ \text{cm/s}`),
      ],
    };
  }

  if (kind === 'omega-desde-v') {
    let rad = 12;
    let v = 30;
    for (let i = 0; i < 100; i++) {
      rad = rng.int(4, 20);
      v = rng.int(5, 60);
      if (Frac.of(v, rad).d > 1 && v !== rad) break;
    }
    const w = Frac.of(v, rad);
    return {
      variant: 'rapidez',
      statement: r`Un punto del borde de un disco de radio $${rad}$ cm se mueve a $${v}$ cm/s. ¿Cuál es la rapidez angular del disco en rad/s? Escribe la respuesta como fracción simplificada.`,
      answer: ans.frac(w, 1, { unit: 'rad/s' }),
      oracle: { kind: 'roots', lhs: `${rad}*x`, rhs: `${v}`, var: 'x' },
      seconds: 50,
      hints: [r`Despeja $\omega$ de $v = r\omega$.`, r`Divide la rapidez lineal entre el radio y simplifica la fracción.`],
      solution: [
        step(r`Parte de $v = r\omega$ y despeja la rapidez angular.`, r`\omega = \frac{v}{r}`),
        step(r`Sustituye y simplifica.`, r`\omega = \frac{${v}}{${rad}} = ${fmt.num(w)}\ \text{rad/s}`, {
          prompt: r`Divide $${v}$ entre $${rad}$ y simplifica. ¿Qué fracción queda?`,
          answer: ans.frac(w),
        }),
      ],
    };
  }

  if (kind === 'lineal-rpm') {
    const rad = rng.int(5, 30);
    const n = rng.pick([10, 12, 15, 20, 25, 30, 40, 45, 50, 60]);
    return {
      variant: 'rapidez',
      statement: r`Un disco de radio $${rad}$ cm da $${n}$ revoluciones por minuto. ¿Qué rapidez lineal tiene un punto de su borde, en cm/min? Deja la respuesta en términos de $\pi$.`,
      answer: ans.exact(ex.pi(2 * rad * n), { unit: 'cm/min' }),
      answerLatex: fmt.pi(2 * rad * n),
      oracle: { kind: 'value', expr: `${rad}*${n}*2*pi` },
      seconds: 70,
      hints: [r`Cada revolución son $2\pi$ radianes: calcula primero la rapidez angular en rad/min.`, r`Después usa $v = r\omega$.`],
      solution: [
        step(r`Una revolución equivale a $2\pi$ radianes. En $${n}$ revoluciones por minuto la rapidez angular es:`, r`\omega = ${n} \cdot 2\pi = ${fmt.pi(2 * n)}\ \text{rad/min}`, {
          prompt: r`¿Cuántos radianes por minuto gira? (en términos de $\pi$)`,
          answer: ans.exact(ex.pi(2 * n)),
        }),
        step(r`Aplica $v = r\omega$ con el radio en centímetros.`, r`v = ${rad} \cdot ${fmt.pi(2 * n)}`),
        step(r`Multiplica.`, r`v = ${fmt.pi(2 * rad * n)}\ \text{cm/min}`),
      ],
    };
  }

  if (kind === 'angular-rpm') {
    const n = rng.pick([10, 15, 20, 30, 45, 50, 60, 75, 90, 120, 150]);
    const w = Frac.of(n, 30);
    return {
      variant: 'rapidez',
      statement: r`Un motor gira a $${n}$ revoluciones por minuto (rpm). Expresa su rapidez angular en radianes por segundo, en términos de $\pi$.`,
      answer: ans.exact(piEx(w), { unit: 'rad/s' }),
      answerLatex: piTex(w),
      oracle: { kind: 'value', expr: `${n}*2*pi/60` },
      seconds: 60,
      hints: [r`Una revolución son $2\pi$ rad, y un minuto son $60$ s.`, r`Multiplica $${n}$ por $2\pi$ y divide entre $60$; simplifica la fracción.`],
      solution: [
        step(r`Convierte revoluciones a radianes: cada una es $2\pi$ rad.`, r`${n}\ \text{rev/min} = ${n} \cdot 2\pi = ${fmt.pi(2 * n)}\ \text{rad/min}`, {
          prompt: r`¿A cuántos radianes por minuto equivalen $${n}$ rev/min? (en términos de $\pi$)`,
          answer: ans.exact(ex.pi(2 * n)),
        }),
        step(r`Convierte minutos a segundos: divide entre $60$.`, r`\omega = \frac{${fmt.pi(2 * n)}}{60}`),
        step(r`Simplifica.`, r`\omega = ${piTex(w)}\ \text{rad/s}`),
      ],
    };
  }

  if (kind === 'lineal-cm-s') {
    const rad = rng.int(5, 30);
    const n = rng.pick([15, 20, 30, 45, 60, 75, 90, 120]);
    const w = Frac.of(n, 30);
    const v = w.mul(rad);
    return {
      variant: 'rapidez',
      statement: r`Una rueda de radio $${rad}$ cm gira a $${n}$ rpm. ¿Cuál es la rapidez lineal de un punto de su borde, en cm/s? Deja la respuesta en términos de $\pi$.`,
      answer: ans.exact(piEx(v), { unit: 'cm/s' }),
      answerLatex: piTex(v),
      oracle: { kind: 'value', expr: `${rad}*${n}*2*pi/60` },
      seconds: 90,
      hints: [r`Pasa primero las rpm a rad/s: multiplica por $2\pi$ y divide entre $60$.`, r`Luego $v = r\omega$.`],
      solution: [
        step(r`Convierte la rapidez angular a rad/s: cada revolución son $2\pi$ rad y cada minuto $60$ s.`, r`\omega = \frac{${n} \cdot 2\pi}{60} = ${piTex(w)}\ \text{rad/s}`, {
          prompt: r`¿Cuál es $\omega$ en rad/s? (en términos de $\pi$)`,
          answer: ans.exact(piEx(w)),
        }),
        step(r`Aplica $v = r\omega$.`, r`v = ${rad} \cdot ${piTex(w)}`),
        step(r`Multiplica y simplifica.`, r`v = ${piTex(v)}\ \text{cm/s}`),
      ],
    };
  }

  // rpm-desde-v
  const rad = rng.int(5, 30);
  const n = rng.pick([15, 20, 30, 40, 45, 60, 75, 90, 120]);
  const w = Frac.of(n, 30);
  const v = w.mul(rad);
  return {
    variant: 'rapidez',
    statement: r`Un punto del borde de una polea de radio $${rad}$ cm se mueve a $${piTex(v)}$ cm/s. ¿A cuántas revoluciones por minuto (rpm) gira la polea?`,
    answer: ans.num(n, { unit: 'rpm' }),
    oracle: { kind: 'roots', lhs: `${rad}*x*2*pi/60`, rhs: `(${v.toExpr()})*pi`, var: 'x' },
    seconds: 100,
    hints: [r`Despeja $\omega = \frac{v}{r}$; el $\pi$ se queda en el resultado.`, r`Para pasar de rad/s a rpm, multiplica por $60$ y divide entre $2\pi$.`],
    solution: [
      step(r`Despeja la rapidez angular de $v = r\omega$.`, r`\omega = \frac{v}{r} = \frac{${piTex(v)}}{${rad}} = ${piTex(w)}\ \text{rad/s}`, {
        prompt: r`¿Cuál es $\omega$ en rad/s? (en términos de $\pi$)`,
        answer: ans.exact(piEx(w)),
      }),
      step(r`Pasa de rad/s a revoluciones por minuto: multiplica por $60$ s/min y divide entre $2\pi$ rad/rev.`, r`n = ${piTex(w)} \cdot \frac{60}{2\pi}`),
      step(r`El $\pi$ se cancela y queda un número de revoluciones por minuto.`, r`n = ${n}\ \text{rpm}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/arco-sector',

  lesson: {
    intro: r`En un círculo de radio $r$, un ángulo central $\theta$ medido en **radianes** abarca un arco de longitud $s = r\theta$ y un sector de área $A = \frac{1}{2}r^2\theta$. Estas fórmulas son tan simples porque el radián se define con el arco. También sirven para relacionar qué tan rápido gira un objeto (rapidez angular $\omega$) con qué tan rápido se mueve un punto de su borde (rapidez lineal $v = r\omega$).`,

    visual: {
      text: r`En la primera figura, el sector tiene radio \naranja{$r$}, ángulo central \rojo{$\theta$} y arco \azul{$s$}. El arco es una fracción de la circunferencia, y esa fracción depende solo del ángulo: por eso

$$\azul{s} = \naranja{r}\,\rojo{\theta} \qquad\text{y}\qquad \verde{A} = \tfrac{1}{2}\,\naranja{r}^2\,\rojo{\theta}.$$

La tabla muestra la idea: un ángulo de $\frac{\pi}{2}$ es un cuarto de vuelta y por eso abarca un cuarto de la circunferencia y un cuarto del área. En la tercera figura, el punto \rojo{rojo} gira alrededor del centro; su velocidad \verde{$v$} es tangente al círculo y vale $v = \naranja{r}\,\omega$: mientras más lejos del centro, más rápido se mueve.`,
      figures: [
        {
          figure: sectorFigure(1.2, {
            radius: r`r`,
            angle: r`\theta`,
            arc: r`s`,
            area: r`A`,
            alt: `Un sector circular con dos radios naranjas, el ángulo central rojo theta, el arco azul s y la región interior de área A.`,
          }),
          caption: r`Radio \naranja{$r$}, ángulo \rojo{$\theta$}, arco \azul{$s = r\theta$} y área \verde{$A = \frac{1}{2}r^2\theta$}.`,
        },
        {
          figure: table({
            headers: [r`Ángulo $\theta$`, r`Fracción del círculo`, r`Arco $s$`, r`Área $A$`],
            rows: [
              [r`$\frac{\pi}{2}$`, r`$\frac{1}{4}$`, r`$\frac{\pi r}{2}$`, r`$\frac{\pi r^2}{4}$`],
              [r`$\frac{\pi}{3}$`, r`$\frac{1}{6}$`, r`$\frac{\pi r}{3}$`, r`$\frac{\pi r^2}{6}$`],
              [r`$\pi$`, r`$\frac{1}{2}$`, r`$\pi r$`, r`$\frac{\pi r^2}{2}$`],
              [r`$2\pi$`, r`$1$`, r`$2\pi r$`, r`$\pi r^2$`],
            ],
            alt: `Tabla con ángulos centrales de pi medios, pi tercios, pi y dos pi, la fracción del círculo que representan y el arco y el área correspondientes.`,
          }),
          caption: r`El arco y el área son la misma fracción de la circunferencia $2\pi r$ y del círculo $\pi r^2$.`,
        },
        {
          figure: graph({
            x: [-4.5, 4.5],
            y: [-4, 4.5],
            axes: false,
            equalAspect: true,
            parametric: [{ x: '3cos(t)', y: '3sin(t)', t: [0, 6.2832], color: 'gris' }],
            segments: [
              { from: [0, 0], to: [3 * Math.cos(0.7), 3 * Math.sin(0.7)], color: 'naranja', label: r`r` },
              {
                from: [3 * Math.cos(0.7), 3 * Math.sin(0.7)],
                to: [3 * Math.cos(0.7) - 1.9 * Math.sin(0.7), 3 * Math.sin(0.7) + 1.9 * Math.cos(0.7)],
                color: 'verde',
                arrow: true,
                label: r`v`,
              },
            ],
            points: [{ x: 3 * Math.cos(0.7), y: 3 * Math.sin(0.7), color: 'rojo' }],
            arcs: [{ cx: 0, cy: 0, r: 1.3, from: 0, to: 0.7, color: 'rojo', label: r`\omega` }],
            alt: `Un círculo con un punto rojo en el borde, el radio naranja hasta ese punto y una flecha verde tangente al círculo que representa su velocidad.`,
          }),
          caption: r`La velocidad \verde{$v$} del punto es tangente a la trayectoria: $v = \naranja{r}\,\omega$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una pizza redonda y una rebanada que sale del centro. El ángulo de la punta de la rebanada, medido en radianes, te dice qué parte de la pizza es. ' +
        'La orilla de la rebanada, el arco, mide el radio multiplicado por ese ángulo. Fíjate qué sencillo: arco igual a erre por theta. Pero ojo: el ángulo tiene que estar en radianes. Si te lo dan en grados, primero lo conviertes. ' +
        'El área de la rebanada es un medio por el radio al cuadrado por el ángulo. ' +
        'Ahora piensa en una rueda que gira. La rapidez angular dice cuántos radianes gira cada segundo. Un punto en la orilla recorre más camino que uno cercano al centro, así que su rapidez lineal es el radio por la rapidez angular. ' +
        'Y si te dan revoluciones por minuto, cada revolución son dos pi radianes.',
      mnemonic: 'Arco: erre theta. Sector: un medio de erre cuadrada theta. Siempre en radianes.',
      selfTalk: 'Explica en voz alta por qué el ángulo debe estar en radianes para usar la fórmula del arco, y cómo pasarías de revoluciones por minuto a radianes por segundo.',
    },

    reading: {
      text: r`**Definición.** Sea una circunferencia de radio $r$ y un ángulo central $\theta$ medido en radianes. El arco que abarca mide $s = r\theta$ y el sector circular que determina tiene área $A = \frac{1}{2}r^2\theta$. Ambas son la fracción $\frac{\theta}{2\pi}$ de la circunferencia $2\pi r$ y del círculo $\pi r^2$, respectivamente.

**Procedimiento.**

1. Si el ángulo está en grados, conviértelo a radianes multiplicando por $\frac{\pi}{180}$.
2. Aplica $s = r\theta$ para el arco o $A = \frac{1}{2}r^2\theta$ para el área.
3. Si hay que hallar $r$ o $\theta$, despeja: $r = \frac{s}{\theta}$, $\theta = \frac{s}{r}$, $r^2 = \frac{2A}{\theta}$.
4. Indica unidades: longitud para $s$ y longitud al cuadrado para $A$.

**Movimiento circular.** Si un objeto gira con rapidez angular $\omega$ (radianes por unidad de tiempo), un punto a distancia $r$ del centro se mueve con rapidez lineal $v = r\omega$. Si se da en revoluciones por minuto (rpm), $\omega = \frac{2\pi n}{60}$ rad/s para $n$ rpm.

**Notas.**

- Las fórmulas son válidas **solo** con $\theta$ en radianes. En grados, $s = \frac{\theta}{360^\circ}\cdot 2\pi r$.
- El radián no tiene unidades: al multiplicar $r\theta$ queda una longitud.`,
      terms: [
        { term: 'Ángulo central', def: r`Ángulo cuyo vértice es el centro de la circunferencia.` },
        { term: 'Sector circular', def: r`Región del círculo limitada por dos radios y el arco que comprenden.` },
        { term: 'Rapidez angular', def: r`Ángulo (en radianes) que gira un objeto por unidad de tiempo: $\omega = \frac{\theta}{t}$.` },
        { term: 'Rapidez lineal', def: r`Distancia que recorre un punto de un objeto que gira por unidad de tiempo: $v = r\omega$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores y mira cómo cambian el arco $s$ y el área $A$ en las lecturas. **Predice antes de mover**: si duplicas el radio $r$ sin cambiar el ángulo, ¿qué le pasa a $s$? ¿y a $A$? Compruébalo. Después deja $r = 4$ y busca un ángulo $a$ para que el sector sea exactamente un cuarto de círculo: ¿cuánto vale la lectura «Fracción del círculo»? Anota qué ángulo en grados y en radianes lo logra.`,
      explore: {
        params: [
          { name: 'a', label: r`a \text{ (grados)}`, min: 30, max: 330, step: 15, value: 90 },
          { name: 'm', label: r`r \text{ (radio)}`, min: 1, max: 8, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-4, 4],
          axes: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [3, 0], color: 'naranja' },
            { from: [0, 0], to: ['3cos(a*pi/180)', '3sin(a*pi/180)'], color: 'naranja' },
          ],
          arcs: [
            { cx: 0, cy: 0, r: 3, from: 0, to: 'a*pi/180', color: 'azul' },
            { cx: 0, cy: 0, r: 0.9, from: 0, to: 'a*pi/180', color: 'rojo' },
          ],
          alt: `Un sector circular con un ángulo central rojo que cambia con el deslizador y un arco azul; el dibujo mantiene siempre la misma escala.`,
        }),
        readouts: [
          { label: r`Ángulo $\theta$ (rad)`, expr: 'a*pi/180', decimals: 3 },
          { label: r`Fracción del círculo`, expr: 'a/360', decimals: 3 },
          { label: r`Arco $s = r\theta$`, expr: 'm*a*pi/180', decimals: 2 },
          { label: r`Área $A = \frac{1}{2}r^2\theta$`, expr: '0.5*m^2*a*pi/180', decimals: 2 },
        ],
        prompt: r`El dibujo siempre está a la misma escala; el radio $r$ solo cambia las lecturas. Observa que $s$ crece **proporcional** a $r$, mientras que $A$ crece con $r^2$.`,
      },
    },

    formulas: [
      r`s = r\theta \quad (\theta \text{ en radianes})`,
      r`A = \tfrac{1}{2}r^2\theta`,
      r`v = r\omega`,
      r`\omega = \frac{\theta}{t}`,
      r`\omega = \frac{2\pi n}{60}\ \text{rad/s} \quad (n \text{ en rpm})`,
    ],

    mistakes: [
      {
        wrong: r`Con $\theta = 60^\circ$ y $r = 6$: $s = 6 \cdot 60 = 360$`,
        right: r`$s = 6 \cdot \frac{\pi}{3} = 2\pi$`,
        why: r`La fórmula $s = r\theta$ solo vale con $\theta$ en radianes. Convierte primero: $60^\circ = \frac{\pi}{3}$ rad.`,
      },
      {
        wrong: r`$A = \frac{1}{2}r\theta$`,
        right: r`$A = \frac{1}{2}r^2\theta$`,
        why: r`El área tiene unidades de longitud al cuadrado, así que el radio va al cuadrado. Recuerda que $s = r\theta$ lleva $r$ y el área lleva $r^2$.`,
      },
      {
        wrong: r`Con una rueda de radio $r$ a $n$ rpm: $v = r \cdot n$`,
        right: r`$v = r \cdot 2\pi n$ (por minuto)`,
        why: r`Las revoluciones no son radianes: cada una equivale a $2\pi$ rad. Convierte siempre la rapidez angular a rad antes de multiplicar por el radio.`,
      },
    ],

    realWorld: r`El velocímetro de un coche calcula $v = r\omega$ a partir de cuántas vueltas da la rueda, y la zona que limpia un limpiaparabrisas es un sector circular cuyo ángulo y radio determinan el área barrida.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'area-sector':
        return areaSector(rng, level);
      case 'despejar':
        return despejar(rng, level);
      case 'rapidez':
        return rapidez(rng, level);
      default:
        return longitudArco(rng, level);
    }
  },
});
