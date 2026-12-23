/**
 * Razones relacionadas con áreas y volúmenes: círculo, esfera, cubo y cono.
 * (Triángulos, Pitágoras y ángulos van en el tema siguiente.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Figure, Level, Problem, Rng } from '@/core/types';
import { overPiEx, overPiTex, pow, powTex } from './_aplicaciones-derivada';

const VARIANTS = ['circulo', 'esfera', 'cubo', 'cono'] as const;
type Variant = (typeof VARIANTS)[number];

/** c·π en las dos notaciones. */
const timesPi = (c: Frac): { ex: string; tex: string } => ({ ex: ex.pi(c.n, c.d), tex: fmt.pi(c.n, c.d) });
/** c/π en las dos notaciones (c puede ser negativo). */
const overPi = (c: Frac): { ex: string; tex: string } => {
  const s = c.sign() < 0 ? '-' : '';
  return { ex: `${s}${overPiEx(c.abs())}`, tex: `${s}${overPiTex(c.abs())}` };
};
/** Valor numérico de c·π o c/π. */
const FRAC_NOTE = ' Escribe el resultado como entero o como fracción simplificada.';

/* -------------------------------------------------------------------------- */
/*  Variante 1: círculo                                                        */
/* -------------------------------------------------------------------------- */

const CIRC = [
  { who: 'Una mancha de aceite circular se extiende sobre el agua', l: 'm', t: 'min' },
  { who: 'Una onda circular se expande sobre la superficie de un estanque', l: 'cm', t: 's' },
  { who: 'Una placa metálica circular se dilata al calentarse', l: 'cm', t: 'min' },
  { who: 'La masa circular de una pizza se estira al amasarla', l: 'cm', t: 's' },
] as const;

function circulo(rng: Rng, level: Level): Problem {
  const c = rng.pick(CIRC);
  const modes = level === 1 ? ['A-dir'] : level === 2 ? ['A-dir', 'A-inv', 'C-dir'] : ['A-inv-area', 'A-dir-area', 'C-inv'];
  const mode = rng.pick(modes);
  const r0 = level === 3 ? rng.int(3, 12) : rng.int(2, 10);
  const L = c.l;
  const T = c.t;
  const u2 = `${pow(L, 2)}/${T}`;
  const u2tex = r`${powTex(L, 2)}/\text{${T}}`;
  const u1 = `${L}/${T}`;
  const u1tex = r`\text{${L}/${T}}`;

  // Pasos comunes
  const varsStep = (what: string): ReturnType<typeof step> =>
    step(r`Nombra las variables: $r$ es el radio y ${what}; ambas dependen del tiempo $t$ (en ${T === 'min' ? 'minutos' : 'segundos'}).`);

  if (mode === 'A-dir' || mode === 'A-dir-area') {
    const a = rng.int(1, level === 1 ? 4 : 6);
    const coef = Frac.of(2 * r0 * a);
    const p = timesPi(coef);
    const byArea = mode === 'A-dir-area';
    const cond = byArea
      ? r`el área del círculo es $${r0 * r0}\pi\ ${powTex(L, 2)}$`
      : r`el radio mide $${r0}$ ${L}`;
    const rFromA: ReturnType<typeof step>[] = byArea
      ? [
          step(r`El enunciado da el área, no el radio. Despeja el radio de $A = \pi r^{2}$ en ese instante.`, r`${r0 * r0}\pi = \pi r^{2} \;\Longrightarrow\; r = ${r0}\ \text{${L}}`, {
            prompt: r`¿Cuánto mide el radio en ese instante (${L})?`,
            answer: ans.num(r0),
          }),
        ]
      : [];
    return {
      variant: 'circulo',
      statement: r`${c.who}. Su radio aumenta a razón de $${a}$ ${u1}. ¿A qué razón aumenta su área cuando ${cond}? Escribe el valor exacto.`,
      answer: ans.exact(p.ex, { unit: u2 }),
      oracle: { kind: 'value', expr: `2*pi*${r0}*${a}` },
      traps: a > 1 ? [{ answer: `${2 * r0}pi`, message: r`Falta multiplicar por $\frac{dr}{dt}$: al derivar $A = \pi r^{2}$ respecto a $t$ aparece la regla de la cadena, $\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}$.` }] : [],
      seconds: 80,
      hints: [r`Relaciona el área y el radio con $A = \pi r^{2}$ y deriva ambos lados respecto a $t$ (regla de la cadena).`, r`Sustituye los valores solo después de derivar.`],
      solution: [
        varsStep(r`$A$ es el área`),
        step(r`Datos: $\frac{dr}{dt} = ${a}\ ${u1tex}$. Se pide $\frac{dA}{dt}$ cuando ${cond}.`),
        step(r`Escribe la ecuación que relaciona el área con el radio.`, r`A = \pi r^{2}`),
        step(r`Deriva ambos lados respecto a $t$. Como $r$ depende de $t$, usa la regla de la cadena.`, r`\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}`),
        ...rFromA,
        step(r`Sustituye $r = ${r0}$ y $\frac{dr}{dt} = ${a}$.`, r`\frac{dA}{dt} = 2\pi\,(${r0})(${a}) = ${p.tex}`, {
          prompt: r`¿Cuánto vale $2\cdot ${r0}\cdot ${a}$ (el coeficiente de $\pi$)?`,
          answer: ans.num(coef.toNumber()),
        }),
        step(r`El área aumenta a razón de $${p.tex}\ ${u2tex}$.`),
      ],
    };
  }

  if (mode === 'C-dir') {
    const a = rng.int(2, 6);
    const coef = Frac.of(2 * a);
    const p = timesPi(coef);
    return {
      variant: 'circulo',
      statement: r`${c.who}. Su radio aumenta a razón de $${a}$ ${u1}. ¿A qué razón aumenta su circunferencia cuando el radio mide $${r0}$ ${L}? Escribe el valor exacto.`,
      answer: ans.exact(p.ex, { unit: u1 }),
      oracle: { kind: 'value', expr: `2*pi*${a}` },
      traps: [{ answer: `${2 * r0 * a}pi`, message: r`Esa es la razón de cambio del **área**. Aquí se pide la de la **circunferencia**, $C = 2\pi r$.` }],
      seconds: 70,
      hints: [r`La circunferencia es $C = 2\pi r$. Deriva respecto a $t$.`, r`Fíjate si el valor del radio en ese instante realmente interviene en el resultado.`],
      solution: [
        varsStep(r`$C$ es la circunferencia`),
        step(r`Datos: $\frac{dr}{dt} = ${a}\ ${u1tex}$. Se pide $\frac{dC}{dt}$.`),
        step(r`Escribe la ecuación que relaciona la circunferencia con el radio.`, r`C = 2\pi r`),
        step(r`Deriva respecto a $t$ (la constante $2\pi$ sale multiplicando).`, r`\frac{dC}{dt} = 2\pi\,\frac{dr}{dt}`),
        step(r`Sustituye $\frac{dr}{dt} = ${a}$. El valor del radio no interviene: la circunferencia crece a la misma razón sin importar qué tan grande sea el círculo.`, r`\frac{dC}{dt} = 2\pi\,(${a}) = ${p.tex}`, {
          prompt: r`¿Cuánto vale $2\cdot ${a}$?`,
          answer: ans.num(2 * a),
        }),
        step(r`La circunferencia aumenta a razón de $${p.tex}\ ${u1tex}$.`),
      ],
    };
  }

  if (mode === 'C-inv') {
    // C' = kπ  ⇒  r' = k/2  ⇒  A' = 2π r0 (k/2) = k r0 π
    const k = rng.int(2, 10);
    const coef = Frac.of(k * r0);
    const p = timesPi(coef);
    const rp = Frac.of(k, 2);
    return {
      variant: 'circulo',
      statement: r`${c.who}. Su circunferencia aumenta a razón de $${k}\pi$ ${u1}. ¿A qué razón aumenta su área cuando el radio mide $${r0}$ ${L}? Escribe el valor exacto.`,
      answer: ans.exact(p.ex, { unit: u2 }),
      oracle: { kind: 'value', expr: `2*pi*${r0}*(${k}/2)` },
      seconds: 130,
      hints: [r`Con $C = 2\pi r$ halla primero $\frac{dr}{dt}$. Después usa $A = \pi r^{2}$.`, r`Dos ecuaciones, dos derivadas: la primera te da la razón del radio, la segunda la del área.`],
      solution: [
        varsStep(r`$C$ y $A$ son la circunferencia y el área`),
        step(r`Datos: $\frac{dC}{dt} = ${k}\pi$. Se pide $\frac{dA}{dt}$ cuando $r = ${r0}$. Primero hay que averiguar la razón del radio.`),
        step(r`Con $C = 2\pi r$, derivar respecto a $t$ relaciona $\frac{dC}{dt}$ con $\frac{dr}{dt}$.`, r`\frac{dC}{dt} = 2\pi\,\frac{dr}{dt} \;\Longrightarrow\; ${k}\pi = 2\pi\,\frac{dr}{dt}`),
        step(r`Despeja $\frac{dr}{dt}$.`, r`\frac{dr}{dt} = ${fmt.frac(k, 2)}`, { prompt: r`¿Cuánto vale $\frac{dr}{dt}$?`, answer: ans.frac(rp) }),
        step(r`Ahora relaciona el área con el radio y deriva.`, r`A = \pi r^{2} \;\Longrightarrow\; \frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}`),
        step(r`Sustituye $r = ${r0}$ y $\frac{dr}{dt} = ${fmt.frac(k, 2)}$.`, r`\frac{dA}{dt} = 2\pi\,(${r0})\left(${fmt.frac(k, 2)}\right) = ${p.tex}`),
        step(r`El área aumenta a razón de $${p.tex}\ ${u2tex}$.`),
      ],
    };
  }

  // A-inv y A-inv-area: se conoce dA/dt y se pide dr/dt.
  const m = rng.int(2, 12);
  const Ap = r0 * m; // dA/dt = r0·m (sin π)
  const rate = Frac.of(Ap, 2 * r0); // dr/dt = rate / π
  const o = overPi(rate);
  const byArea = mode === 'A-inv-area';
  const cond = byArea ? r`el área es $${r0 * r0}\pi\ ${powTex(L, 2)}$` : r`el radio mide $${r0}$ ${L}`;
  const rFromA: ReturnType<typeof step>[] = byArea
    ? [
        step(r`El enunciado da el área. Despeja el radio de $A = \pi r^{2}$ en ese instante.`, r`${r0 * r0}\pi = \pi r^{2} \;\Longrightarrow\; r = ${r0}\ \text{${L}}`, {
          prompt: r`¿Cuánto mide el radio en ese instante (${L})?`,
          answer: ans.num(r0),
        }),
      ]
    : [];
  return {
    variant: 'circulo',
    statement: r`${c.who}. Su área aumenta a razón de $${Ap}$ ${u2}. ¿A qué razón aumenta su radio cuando ${cond}? Escribe el valor exacto.`,
    answer: ans.exact(o.ex, { unit: u1 }),
    oracle: { kind: 'value', expr: `${Ap}/(2*pi*${r0})` },
    seconds: 100,
    hints: [r`Deriva $A = \pi r^{2}$ respecto a $t$ y despeja $\frac{dr}{dt}$.`, r`Sustituye el valor del radio y de $\frac{dA}{dt}$ al final.`],
    solution: [
      varsStep(r`$A$ es el área`),
      step(r`Datos: $\frac{dA}{dt} = ${Ap}\ ${u2tex}$. Se pide $\frac{dr}{dt}$ cuando ${cond}.`),
      step(r`Ecuación que relaciona el área con el radio.`, r`A = \pi r^{2}`),
      step(r`Deriva respecto a $t$ con la regla de la cadena.`, r`\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}`),
      ...rFromA,
      step(r`Sustituye $\frac{dA}{dt} = ${Ap}$ y $r = ${r0}$.`, r`${Ap} = 2\pi\,(${r0})\,\frac{dr}{dt}`, {
        prompt: r`¿Cuánto vale $2\cdot ${r0}$ (lo que multiplica a $\pi\frac{dr}{dt}$)?`,
        answer: ans.num(2 * r0),
      }),
      step(r`Despeja $\frac{dr}{dt}$ y simplifica.`, r`\frac{dr}{dt} = \frac{${Ap}}{${2 * r0}\pi} = ${o.tex}`),
      step(r`El radio aumenta a razón de $${o.tex}\ ${u1tex}$ (aproximadamente $${fmt.dec(rate.toNumber() / Math.PI, 3)}$ ${u1}).`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: esfera                                                         */
/* -------------------------------------------------------------------------- */

const ESF = [
  { who: 'Se infla un globo esférico', grow: true, l: 'cm', t: 's', what: 'su radio' },
  { who: 'Una burbuja de jabón esférica se hincha', grow: true, l: 'cm', t: 's', what: 'su radio' },
  { who: 'Una bola de nieve esférica se derrite', grow: false, l: 'cm', t: 'min', what: 'su radio' },
  { who: 'Una gota esférica de agua se evapora', grow: false, l: 'mm', t: 's', what: 'su radio' },
] as const;

function esfera(rng: Rng, level: Level): Problem {
  const c = rng.pick(ESF);
  const modes = level === 1 ? ['V-dir'] : level === 2 ? ['V-dir', 'V-inv', 'S-dir'] : ['V-inv', 'S-inv', 'V-dir'];
  const mode = rng.pick(modes);
  const r0 = level === 1 ? rng.int(2, 6) : rng.int(3, 10);
  const sg = c.grow ? 1 : -1;
  const L = c.l;
  const T = c.t;
  const u1 = `${L}/${T}`;
  const u1tex = r`\text{${L}/${T}}`;
  const u2 = `${pow(L, 2)}/${T}`;
  const u3 = `${pow(L, 3)}/${T}`;
  const u3tex = r`${powTex(L, 3)}/\text{${T}}`;
  const u2tex = r`${powTex(L, 2)}/\text{${T}}`;
  const verbR = c.grow ? 'aumenta' : 'disminuye';
  const a = rng.int(1, level === 1 ? 3 : 5);
  const neg = c.grow ? '' : '-';
  const sgnNote = c.grow ? '' : r` El radio **disminuye**, así que $\frac{dr}{dt}$ es negativa.`;
  const drTex = r`\frac{dr}{dt} = ${neg}${a}\ ${u1tex}`;
  const ask = c.grow ? '' : ' Escríbelo con su signo.';

  if (mode === 'V-dir') {
    const coef = Frac.of(4 * r0 * r0 * a * sg);
    const p = timesPi(coef);
    return {
      variant: 'esfera',
      statement: r`${c.who}: su radio ${verbR} a razón de $${a}$ ${u1}. ¿A qué razón cambia su volumen cuando el radio mide $${r0}$ ${L}? Escribe el valor exacto.${ask}`,
      answer: ans.exact(p.ex, { unit: u3 }),
      oracle: { kind: 'value', expr: `4*pi*${r0}^2*(${sg * a})` },
      traps: c.grow ? [] : [{ answer: ex.pi(4 * r0 * r0 * a, 1), message: r`El radio **disminuye**, así que el volumen también: $\frac{dV}{dt}$ debe ser **negativa**.` }],
      seconds: 90,
      hints: [r`Usa el volumen de la esfera, $V = \frac{4}{3}\pi r^{3}$, y deriva respecto a $t$.`, r`Al derivar $r^{3}$ aparece $3r^{2}\frac{dr}{dt}$; el $3$ se cancela con el denominador.`],
      solution: [
        step(r`Nombra las variables: $V$ es el volumen y $r$ el radio; las dos dependen de $t$.`),
        step(r`Datos: $${drTex}$.${sgnNote} Se pide $\frac{dV}{dt}$ cuando $r = ${r0}$.`),
        step(r`Ecuación que relaciona volumen y radio.`, r`V = \frac{4}{3}\pi r^{3}`),
        step(r`Deriva respecto a $t$ (regla de la cadena): el $3$ del exponente se cancela con el denominador.`, r`\frac{dV}{dt} = 4\pi r^{2}\,\frac{dr}{dt}`),
        step(r`Sustituye $r = ${r0}$ y $\frac{dr}{dt} = ${sg * a}$.`, r`\frac{dV}{dt} = 4\pi\,(${r0})^{2}\,(${sg * a}) = ${p.tex}`, {
          prompt: r`¿Cuánto vale el coeficiente de $\pi$, $4\cdot ${r0}^{2}\cdot ${fmt.paren(sg * a)}$?`,
          answer: ans.num(coef.toNumber()),
        }),
        step(r`El volumen ${c.grow ? 'aumenta' : 'disminuye'} a razón de $${fmt.num(coef.abs().toNumber())}\pi\ ${u3tex}$${c.grow ? '' : ' (por eso el resultado es negativo)'}.`),
      ],
    };
  }

  if (mode === 'S-dir') {
    const coef = Frac.of(8 * r0 * a * sg);
    const p = timesPi(coef);
    return {
      variant: 'esfera',
      statement: r`${c.who}: su radio ${verbR} a razón de $${a}$ ${u1}. ¿A qué razón cambia su área superficial cuando el radio mide $${r0}$ ${L}? Escribe el valor exacto.${ask}`,
      answer: ans.exact(p.ex, { unit: u2 }),
      oracle: { kind: 'value', expr: `8*pi*${r0}*(${sg * a})` },
      seconds: 90,
      hints: [r`El área superficial de una esfera es $S = 4\pi r^{2}$. Deriva respecto a $t$.`, r`No confundas con el volumen: aquí el exponente de $r$ es $2$.`],
      solution: [
        step(r`Nombra las variables: $S$ es el área superficial y $r$ el radio; las dos dependen de $t$.`),
        step(r`Datos: $${drTex}$.${sgnNote} Se pide $\frac{dS}{dt}$ cuando $r = ${r0}$.`),
        step(r`Ecuación que relaciona el área superficial con el radio.`, r`S = 4\pi r^{2}`),
        step(r`Deriva respecto a $t$ (regla de la cadena).`, r`\frac{dS}{dt} = 8\pi r\,\frac{dr}{dt}`),
        step(r`Sustituye $r = ${r0}$ y $\frac{dr}{dt} = ${sg * a}$.`, r`\frac{dS}{dt} = 8\pi\,(${r0})\,(${sg * a}) = ${p.tex}`, {
          prompt: r`¿Cuánto vale el coeficiente de $\pi$, $8\cdot ${r0}\cdot ${fmt.paren(sg * a)}$?`,
          answer: ans.num(coef.toNumber()),
        }),
        step(r`El área superficial ${c.grow ? 'aumenta' : 'disminuye'} a razón de $${fmt.num(coef.abs().toNumber())}\pi\ ${u2tex}$.`),
      ],
    };
  }

  // V-inv y S-inv: se da la razón del volumen o del área y se pide la del radio.
  const useV = mode === 'V-inv';
  let m = 2;
  let rate = Frac.of(1);
  for (let i = 0; i < 100; i++) {
    m = rng.int(1, 12);
    rate = useV ? Frac.of(m, 4) : Frac.of(m, 2 * 4); // V' = r0²·m → r' = m/4π ; S' = r0·m → r' = m/(8π)
    if (rate.d <= 8) break;
  }
  const given = useV ? r0 * r0 * m : r0 * m;
  const sgnGiven = sg * given;
  const drdt = overPi(rate.mul(sg));
  const kind = useV ? 'volumen' : 'área superficial';
  const sym = useV ? 'V' : 'S';
  const uGiven = useV ? u3 : u2;
  const uGivenTex = useV ? u3tex : u2tex;
  const denom = useV ? 4 * r0 * r0 : 8 * r0;
  return {
    variant: 'esfera',
    statement: r`${c.who}: su ${kind} ${c.grow ? 'aumenta' : 'disminuye'} a razón de $${given}$ ${uGiven}. ¿A qué razón cambia su radio cuando mide $${r0}$ ${L}? Escribe el valor exacto.${ask}`,
    answer: ans.exact(drdt.ex, { unit: u1 }),
    oracle: { kind: 'value', expr: `(${sgnGiven})/(${useV ? '4' : '8'}*pi*${useV ? r0 * r0 : r0})` },
    seconds: 120,
    hints: [
      useV ? r`Deriva $V = \frac{4}{3}\pi r^{3}$ respecto a $t$ y despeja $\frac{dr}{dt}$.` : r`Deriva $S = 4\pi r^{2}$ respecto a $t$ y despeja $\frac{dr}{dt}$.`,
      c.grow ? r`Sustituye $r$ y la razón dada al final.` : r`Como el ${kind} **disminuye**, $\frac{d${sym}}{dt}$ es negativa.`,
    ],
    solution: [
      step(r`Nombra las variables: $${sym}$ es el ${kind} y $r$ el radio; las dos dependen de $t$.`),
      step(r`Datos: $\frac{d${sym}}{dt} = ${sgnGiven}\ ${uGivenTex}$${c.grow ? '' : ' (negativa porque disminuye)'}. Se pide $\frac{dr}{dt}$ cuando $r = ${r0}$.`),
      step(r`Ecuación que relaciona el ${kind} con el radio.`, useV ? r`V = \frac{4}{3}\pi r^{3}` : r`S = 4\pi r^{2}`),
      step(r`Deriva respecto a $t$ (regla de la cadena).`, useV ? r`\frac{dV}{dt} = 4\pi r^{2}\,\frac{dr}{dt}` : r`\frac{dS}{dt} = 8\pi r\,\frac{dr}{dt}`),
      step(
        r`Sustituye los valores conocidos.`,
        useV ? r`${sgnGiven} = 4\pi\,(${r0})^{2}\,\frac{dr}{dt} = ${4 * r0 * r0}\pi\,\frac{dr}{dt}` : r`${sgnGiven} = 8\pi\,(${r0})\,\frac{dr}{dt} = ${8 * r0}\pi\,\frac{dr}{dt}`,
        { prompt: r`¿Cuánto vale el número que multiplica a $\pi\,\frac{dr}{dt}$?`, answer: ans.num(denom) },
      ),
      step(r`Despeja $\frac{dr}{dt}$ y simplifica.`, r`\frac{dr}{dt} = \frac{${sgnGiven}}{${denom}\pi} = ${drdt.tex}`),
      step(r`El radio ${c.grow ? 'aumenta' : 'disminuye'} a razón de $${overPi(rate).tex}\ ${u1tex}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cubo                                                           */
/* -------------------------------------------------------------------------- */

const CUBO = [
  { who: 'Un cubo de hielo se derrite', grow: false, l: 'cm', t: 'min' },
  { who: 'Un cubo de metal se dilata al calentarse', grow: true, l: 'mm', t: 's' },
  { who: 'Un cubo de gelatina se hincha al absorber agua', grow: true, l: 'cm', t: 'h' },
  { who: 'Un cubo de azúcar se disuelve en té', grow: false, l: 'mm', t: 's' },
] as const;

function cubo(rng: Rng, level: Level): Problem {
  const c = rng.pick(CUBO);
  const modes = level === 1 ? ['V-dir'] : level === 2 ? ['S-dir', 'V-inv', 'V-dir'] : ['S-inv', 'V-de-S', 'V-inv'];
  const mode = rng.pick(modes);
  const sg = c.grow ? 1 : -1;
  const x0 = level === 1 ? rng.int(2, 8) : rng.int(2, 10);
  const L = c.l;
  const T = c.t;
  const u1 = `${L}/${T}`;
  const u1tex = r`\text{${L}/${T}}`;
  const u2 = `${pow(L, 2)}/${T}`;
  const u2tex = r`${powTex(L, 2)}/\text{${T}}`;
  const u3 = `${pow(L, 3)}/${T}`;
  const u3tex = r`${powTex(L, 3)}/\text{${T}}`;
  const ask = c.grow ? '' : ' Escríbelo con su signo.';
  const v = c.grow ? 'aumenta' : 'disminuye';
  const sgnNote = c.grow ? '' : r` Como la arista **disminuye**, $\frac{dx}{dt}$ es negativa.`;
  const vars = step(r`Nombra las variables: $x$ es la arista del cubo (en ${L}) y las demás cantidades dependen de $t$.`);

  if (mode === 'V-dir' || mode === 'S-dir') {
    const a = Frac.of(rng.int(1, level === 1 ? 3 : 4) * (level >= 2 && rng.bool(0.4) ? 1 : 2), 2); // enteros o medios
    const aa = a.mul(sg);
    const vol = mode === 'V-dir';
    const res = vol ? aa.mul(3 * x0 * x0) : aa.mul(12 * x0);
    return {
      variant: 'cubo',
      statement: r`${c.who}: su arista ${v} a razón de $${fmt.num(a)}$ ${u1}. ¿A qué razón cambia su ${vol ? 'volumen' : 'área superficial'} cuando la arista mide $${x0}$ ${L}?${ask}${FRAC_NOTE}`,
      answer: ans.frac(res, 1, { unit: vol ? u3 : u2 }),
      oracle: { kind: 'value', expr: vol ? `3*${x0}^2*(${aa.toExpr()})` : `12*${x0}*(${aa.toExpr()})` },
      seconds: 80,
      hints: [vol ? r`El volumen de un cubo es $V = x^{3}$. Deriva respecto a $t$.` : r`El área superficial de un cubo (6 caras cuadradas) es $S = 6x^{2}$. Deriva respecto a $t$.`, r`Sustituye el valor de la arista solo después de derivar.`],
      solution: [
        vars,
        step(r`Datos: $\frac{dx}{dt} = ${fmt.num(aa)}\ ${u1tex}$.${sgnNote} Se pide $\frac{d${vol ? 'V' : 'S'}}{dt}$ cuando $x = ${x0}$.`),
        step(vol ? r`Ecuación que relaciona el volumen con la arista.` : r`Ecuación que relaciona el área superficial (seis caras de área $x^{2}$) con la arista.`, vol ? r`V = x^{3}` : r`S = 6x^{2}`),
        step(r`Deriva respecto a $t$ con la regla de la cadena.`, vol ? r`\frac{dV}{dt} = 3x^{2}\,\frac{dx}{dt}` : r`\frac{dS}{dt} = 12x\,\frac{dx}{dt}`),
        step(r`Sustituye $x = ${x0}$ y $\frac{dx}{dt} = ${fmt.num(aa)}$.`, vol ? r`\frac{dV}{dt} = 3(${x0})^{2}\left(${fmt.num(aa)}\right) = ${fmt.num(res)}` : r`\frac{dS}{dt} = 12(${x0})\left(${fmt.num(aa)}\right) = ${fmt.num(res)}`, {
          prompt: r`¿Cuánto vale ${vol ? `$3\\cdot ${x0}^{2}$` : `$12\\cdot ${x0}$`} (lo que multiplica a $\frac{dx}{dt}$)?`,
          answer: ans.num(vol ? 3 * x0 * x0 : 12 * x0),
        }),
        step(r`${vol ? 'El volumen' : 'El área superficial'} ${v} a razón de $${fmt.num(res.abs())}$ ${vol ? u3 : u2}${c.grow ? '' : ' (el signo negativo indica que disminuye)'}.`),
      ],
    };
  }

  if (mode === 'V-inv') {
    // V' = 3 x0² x'  ⇒  x' = V'/(3 x0²)
    let p = 1;
    let q = 1;
    let given = 0;
    for (let i = 0; i < 200; i++) {
      p = rng.int(1, 5);
      q = rng.pick([1, 1, 2, 3, 4]);
      given = (3 * x0 * x0 * p) / q;
      if (Number.isInteger(given)) break;
      given = 3 * x0 * x0 * p; // respaldo: q = 1
      q = 1;
      break;
    }
    const rate = Frac.of(p, q).mul(sg);
    return {
      variant: 'cubo',
      statement: r`${c.who}: su volumen ${v} a razón de $${given}$ ${u3}. ¿A qué razón cambia su arista cuando mide $${x0}$ ${L}?${ask}${FRAC_NOTE}`,
      answer: ans.frac(rate, 1, { unit: u1 }),
      oracle: { kind: 'value', expr: `(${sg * given})/(3*${x0}^2)` },
      seconds: 100,
      hints: [r`Deriva $V = x^{3}$ respecto a $t$ y despeja $\frac{dx}{dt}$.`, c.grow ? r`Sustituye $\frac{dV}{dt}$ y $x$ al final.` : r`El volumen disminuye: $\frac{dV}{dt}$ es negativa.`],
      solution: [
        vars,
        step(r`Datos: $\frac{dV}{dt} = ${sg * given}\ ${u3tex}$${c.grow ? '' : ' (negativa porque disminuye)'}. Se pide $\frac{dx}{dt}$ cuando $x = ${x0}$.`),
        step(r`Ecuación que relaciona el volumen con la arista.`, r`V = x^{3}`),
        step(r`Deriva respecto a $t$.`, r`\frac{dV}{dt} = 3x^{2}\,\frac{dx}{dt}`),
        step(r`Sustituye $x = ${x0}$ y $\frac{dV}{dt} = ${sg * given}$.`, r`${sg * given} = 3(${x0})^{2}\,\frac{dx}{dt} = ${3 * x0 * x0}\,\frac{dx}{dt}`, {
          prompt: r`¿Cuánto vale $3\cdot ${x0}^{2}$?`,
          answer: ans.num(3 * x0 * x0),
        }),
        step(r`Despeja $\frac{dx}{dt}$ y simplifica.`, r`\frac{dx}{dt} = \frac{${sg * given}}{${3 * x0 * x0}} = ${fmt.num(rate)}`),
        step(r`La arista ${v} a razón de $${fmt.num(rate.abs())}$ ${u1}.`),
      ],
    };
  }

  if (mode === 'S-inv') {
    // S' = 12 x0 x'
    let p = 1;
    let q = 1;
    for (let i = 0; i < 100; i++) {
      p = rng.int(1, 5);
      q = rng.pick([1, 2, 3, 4, 6]);
      if ((12 * x0 * p) % q === 0) break;
    }
    if ((12 * x0 * p) % q !== 0) q = 1;
    const given = (12 * x0 * p) / q;
    const rate = Frac.of(p, q).mul(sg);
    return {
      variant: 'cubo',
      statement: r`${c.who}: su área superficial ${v} a razón de $${given}$ ${u2}. ¿A qué razón cambia su arista cuando mide $${x0}$ ${L}?${ask}${FRAC_NOTE}`,
      answer: ans.frac(rate, 1, { unit: u1 }),
      oracle: { kind: 'value', expr: `(${sg * given})/(12*${x0})` },
      seconds: 110,
      hints: [r`El área superficial de un cubo es $S = 6x^{2}$ (seis caras). Deriva respecto a $t$.`, r`Despeja $\frac{dx}{dt}$ después de sustituir $x$ y $\frac{dS}{dt}$.`],
      solution: [
        vars,
        step(r`Datos: $\frac{dS}{dt} = ${sg * given}\ ${u2tex}$${c.grow ? '' : ' (negativa porque disminuye)'}. Se pide $\frac{dx}{dt}$ cuando $x = ${x0}$.`),
        step(r`Ecuación que relaciona el área superficial con la arista.`, r`S = 6x^{2}`),
        step(r`Deriva respecto a $t$.`, r`\frac{dS}{dt} = 12x\,\frac{dx}{dt}`),
        step(r`Sustituye $x = ${x0}$ y $\frac{dS}{dt} = ${sg * given}$.`, r`${sg * given} = 12(${x0})\,\frac{dx}{dt} = ${12 * x0}\,\frac{dx}{dt}`, {
          prompt: r`¿Cuánto vale $12\cdot ${x0}$?`,
          answer: ans.num(12 * x0),
        }),
        step(r`Despeja $\frac{dx}{dt}$ y simplifica.`, r`\frac{dx}{dt} = \frac{${sg * given}}{${12 * x0}} = ${fmt.num(rate)}`),
        step(r`La arista ${v} a razón de $${fmt.num(rate.abs())}$ ${u1}.`),
      ],
    };
  }

  // 'V-de-S': se da dS/dt y se pide dV/dt: hay que pasar por dx/dt.
  let p = 1;
  for (let i = 0; i < 100; i++) {
    p = rng.int(1, 6);
    if ((12 * x0 * p) % 1 === 0) break;
  }
  const Sp = 12 * x0 * p * 1; // S' = 12 x0 · p → x' = p
  const Vp = 3 * x0 * x0 * p;
  return {
    variant: 'cubo',
    statement: r`${c.who}: su área superficial ${v} a razón de $${Sp}$ ${u2}. ¿A qué razón cambia su volumen cuando la arista mide $${x0}$ ${L}?${ask}${FRAC_NOTE}`,
    answer: ans.frac(sg * Vp, 1, { unit: u3 }),
    oracle: { kind: 'value', expr: `3*${x0}^2*(${sg * Sp})/(12*${x0})` },
    seconds: 150,
    hints: [r`Primero usa $S = 6x^{2}$ para hallar $\frac{dx}{dt}$; después usa $V = x^{3}$.`, r`Con dos ecuaciones y dos derivadas, la razón de la arista es el puente entre $\frac{dS}{dt}$ y $\frac{dV}{dt}$.`],
    solution: [
      vars,
      step(r`Datos: $\frac{dS}{dt} = ${sg * Sp}\ ${u2tex}$${c.grow ? '' : ' (negativa porque disminuye)'}. Se pide $\frac{dV}{dt}$ cuando $x = ${x0}$. La arista es el puente entre las dos.`),
      step(r`Con $S = 6x^{2}$ halla la razón de la arista.`, r`\frac{dS}{dt} = 12x\,\frac{dx}{dt} \;\Longrightarrow\; ${sg * Sp} = 12(${x0})\,\frac{dx}{dt}`),
      step(r`Despeja $\frac{dx}{dt}$.`, r`\frac{dx}{dt} = \frac{${sg * Sp}}{${12 * x0}} = ${sg * p}`, { prompt: r`¿Cuánto vale $\frac{dx}{dt}$?`, answer: ans.num(sg * p) }),
      step(r`Ahora usa el volumen, $V = x^{3}$, y derívalo.`, r`\frac{dV}{dt} = 3x^{2}\,\frac{dx}{dt}`),
      step(r`Sustituye $x = ${x0}$ y $\frac{dx}{dt} = ${sg * p}$.`, r`\frac{dV}{dt} = 3(${x0})^{2}\,(${sg * p}) = ${sg * Vp}`),
      step(r`El volumen ${v} a razón de $${Vp}$ ${u3}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: cono (nivel de agua en un depósito cónico)                     */
/* -------------------------------------------------------------------------- */

const CONOS_1: [number, number][] = [[4, 4], [6, 6], [3, 3], [5, 5]];
const CONOS_2: [number, number][] = [[2, 4], [3, 6], [4, 8], [5, 10], [2, 6], [3, 9], [4, 12]];
const CONOS_3: [number, number][] = [...CONOS_2, [4, 6], [6, 9], [6, 8], [3, 12], [5, 15]];

function coneFigure(R: number, H: number, h0: number): Figure {
  const rho = R / H;
  return graph({
    x: [-R - 2.5, R + 2.5],
    y: [-1, H + 1.2],
    axes: false,
    grid: false,
    equalAspect: true,
    segments: [
      { from: [-R, H], to: [0, 0], color: 'gris' },
      { from: [0, 0], to: [R, H], color: 'gris' },
      { from: [-R, H], to: [R, H], color: 'gris', dashed: true },
      { from: [-rho * h0, h0], to: [rho * h0, h0], color: 'azul' },
      { from: [0, 0], to: [0, h0], color: 'verde', dashed: true, label: r`h = ${h0}` },
      { from: [R + 0.6, 0], to: [R + 0.6, H], color: 'morado', label: r`H = ${H}` },
      { from: [0, H], to: [R, H], color: 'naranja', label: r`R = ${R}` },
    ],
    areas: [{ expr: `abs(x)*${H}/${R}`, expr2: `${h0}`, from: -rho * h0, to: rho * h0, color: 'azul' }],
    alt: `Depósito en forma de cono invertido de radio superior ${R} y altura ${H}. El agua llega hasta una altura de ${h0}, marcada con un segmento azul; el radio de la superficie del agua es el que hay que calcular.`,
  });
}

function cono(rng: Rng, level: Level): Problem {
  const list = level === 1 ? CONOS_1 : level === 2 ? CONOS_2 : CONOS_3;
  const [R, H] = rng.pick(list);
  const rho = Frac.of(R, H);
  const rho2 = rho.mul(rho);
  const mode: 'inv' | 'dir' | 'r-inv' = level === 1 ? 'inv' : level === 2 ? rng.pick(['inv', 'inv', 'dir']) : rng.pick(['r-inv', 'inv', 'dir']);
  const l = rng.pick(['m', 'm', 'cm']);
  const t = l === 'm' ? 'min' : 's';
  const h0 = rng.int(Math.max(1, Math.floor(H / 3)), H - 1);
  const u1 = `${l}/${t}`;
  const u1tex = r`\text{${l}/${t}}`;
  const u3 = `${pow(l, 3)}/${t}`;
  const u3tex = r`${powTex(l, 3)}/\text{${t}}`;
  const rhoTex = fmt.frac(rho.n, rho.d);
  const coefV = Frac.of(R * R, 3 * H * H); // V = coefV·π·h³
  const intro = r`Un depósito tiene forma de cono invertido (con el vértice hacia abajo), con radio superior $${R}$ ${l} y altura $${H}$ ${l}.`;
  const rule = rho2.mul(h0 * h0); // ρ² h0²  (V' = π ρ² h² h')

  const rTex = fmt.coef(rho, 'h');
  const ratioText = rho.equals(1) ? r`$\frac{r}{h} = \frac{${R}}{${H}} = 1$` : r`$\frac{r}{h} = \frac{${R}}{${H}}$`;
  const datos = (given: string, asked: string): string =>
    r`Nombra las variables: $V$ es el volumen del agua, $h$ su profundidad y $r$ el radio de la superficie del agua; las tres dependen de $t$. Datos: ${given}. Se pide ${asked}.`;
  const setup = (given: string, asked: string): ReturnType<typeof step>[] => [
    step(datos(given, asked), undefined, undefined, coneFigure(R, H, h0)),
    step(r`Ecuación que relaciona el volumen con las dimensiones del agua (un cono).`, r`V = \frac{1}{3}\pi r^{2} h`),
    step(
      r`Hay una variable de más ($r$ y $h$): elimina $r$ con triángulos semejantes. El agua forma un cono semejante al depósito, así que ${ratioText}.`,
      r`r = ${rTex}`,
    ),
    step(r`Sustituye $r$ en el volumen para que solo quede $h$.`, r`V = \frac{1}{3}\pi\left(${rTex}\right)^{2} h = ${fmt.pi(coefV.n, coefV.d)}\,h^{3}`),
    step(r`Deriva respecto a $t$ (regla de la cadena): el $3$ del exponente se cancela con el denominador.`, r`\frac{dV}{dt} = ${fmt.pi(rho2.n, rho2.d)}\,h^{2}\,\frac{dh}{dt}`),
  ];

  if (mode === 'dir') {
    const a = Frac.of(rng.pick([1, 2, 3, 4]), rng.pick([1, 1, 2]));
    const coef = rule.mul(a); // V' = π · coef
    const p = timesPi(coef);
    return {
      variant: 'cono',
      statement: r`${intro} Cuando el agua tiene una profundidad de $${h0}$ ${l}, su nivel sube a razón de $${fmt.num(a)}$ ${u1}. ¿A qué razón entra el agua al depósito en ese instante? Escribe el valor exacto.`,
      figure: coneFigure(R, H, h0),
      answer: ans.exact(p.ex, { unit: u3 }),
      oracle: { kind: 'value', expr: `pi*(${R}/${H})^2*${h0}^2*(${a.toExpr()})` },
      seconds: 130,
      hints: [r`Elimina $r$ con triángulos semejantes: $\frac{r}{h} = \frac{${R}}{${H}}$. Luego deriva $V$ respecto a $t$.`, r`Sustituye $h = ${h0}$ y $\frac{dh}{dt} = ${fmt.num(a)}$ al final.`],
      solution: [
        ...setup(r`$h = ${h0}$ y $\frac{dh}{dt} = ${fmt.num(a)}\ ${u1tex}$`, r`$\frac{dV}{dt}$`),
        step(r`Sustituye $h = ${h0}$ y $\frac{dh}{dt} = ${fmt.num(a)}$. El agua entra a razón de $${p.tex}\ ${u3tex}$.`, r`\frac{dV}{dt} = ${fmt.pi(rho2.n, rho2.d)}\,(${h0})^{2}\left(${fmt.num(a)}\right) = ${p.tex}`, {
          prompt: r`¿Cuánto vale el coeficiente de $\pi$, $${fmt.frac(rho2.n, rho2.d)}\cdot ${h0}^{2}\cdot ${fmt.paren(a)}$?`,
          answer: ans.frac(coef),
        }),
      ],
    };
  }

  // 'inv' y 'r-inv': se da dV/dt y se pide dh/dt (o dr/dt).
  let Vp = 1;
  let c = Frac.of(1);
  for (let i = 0; i < 300; i++) {
    Vp = rng.int(1, 40);
    c = Frac.of(Vp).div(rule); // dh/dt = c / π
    if (c.d <= 6 && c.n <= 40) break;
  }
  if (c.d > 6 || c.n > 40) {
    Vp = Math.max(1, Math.round(rule.toNumber()));
    c = Frac.of(Vp).div(rule);
  }
  const dh = overPi(c);
  const dr = overPi(c.mul(rho));
  const wantR = mode === 'r-inv';
  const finalAns = wantR ? dr : dh;
  const approx = fmt.dec((wantR ? c.mul(rho) : c).toNumber() / Math.PI, 3);
  return {
    variant: 'cono',
    statement: r`${intro} Se llena con agua a razón de $${Vp}$ ${u3}. ${wantR ? r`¿A qué razón crece el radio de la superficie del agua` : r`¿A qué razón sube el nivel del agua`} cuando la profundidad es de $${h0}$ ${l}? Escribe el valor exacto.`,
    figure: coneFigure(R, H, h0),
    answer: ans.exact(finalAns.ex, { unit: u1 }),
    oracle: { kind: 'value', expr: wantR ? `(${R}/${H})*${Vp}/(pi*(${R}/${H})^2*${h0}^2)` : `${Vp}/(pi*(${R}/${H})^2*${h0}^2)` },
    seconds: wantR ? 170 : 140,
    hints: [
      r`Elimina $r$ con triángulos semejantes ($\frac{r}{h} = \frac{${R}}{${H}}$), escribe $V$ solo en términos de $h$ y deriva respecto a $t$.`,
      wantR ? r`Primero halla $\frac{dh}{dt}$; como $r = ${rTex}$, también $\frac{dr}{dt} = ${rhoTex}\,\frac{dh}{dt}$.` : r`Despeja $\frac{dh}{dt}$ y sustituye $h = ${h0}$ y $\frac{dV}{dt} = ${Vp}$.`,
    ],
    solution: [
      ...setup(r`$\frac{dV}{dt} = ${Vp}\ ${u3tex}$ y $h = ${h0}$`, wantR ? r`$\frac{dr}{dt}$` : r`$\frac{dh}{dt}$`),
      step(r`Sustituye $h = ${h0}$ y $\frac{dV}{dt} = ${Vp}$.`, r`${Vp} = ${fmt.pi(rho2.n, rho2.d)}\,(${h0})^{2}\,\frac{dh}{dt} = ${fmt.pi(rule.n, rule.d)}\,\frac{dh}{dt}`, {
        prompt: r`¿Cuánto vale el coeficiente de $\pi\,\frac{dh}{dt}$, $${fmt.frac(rho2.n, rho2.d)}\cdot ${h0}^{2}$?`,
        answer: ans.frac(rule),
      }),
      step(
        wantR
          ? r`Despeja $\frac{dh}{dt}$ (la razón a la que sube el nivel).`
          : r`Despeja $\frac{dh}{dt}$ y simplifica. El nivel sube a razón de $${dh.tex}\ ${u1tex}$ (aprox. $${approx}$ ${u1}).`,
        (() => {
          const first = rule.d === 1 ? r`\frac{${Vp}}{${fmt.pi(rule.n, 1)}}` : r`${Vp}\cdot\frac{${rule.d}}{${rule.n === 1 ? '' : rule.n}\pi}`;
          return first === dh.tex ? r`\frac{dh}{dt} = ${first}` : r`\frac{dh}{dt} = ${first} = ${dh.tex}`;
        })(),
      ),
      ...(wantR
        ? [
            step(
              r`Como $r = ${rTex}$, al derivar respecto a $t$ queda $\frac{dr}{dt} = ${rhoTex}\,\frac{dh}{dt}$. El radio de la superficie crece a razón de $${dr.tex}\ ${u1tex}$ (aprox. $${approx}$ ${u1}).`,
              r`\frac{dr}{dt} = ${rhoTex}\cdot ${dh.tex} = ${dr.tex}`,
            ),
          ]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/razones-relacionadas-geometria',

  lesson: {
    intro: r`En un problema de **razones relacionadas** varias cantidades cambian con el tiempo, pero están ligadas por una ecuación: el área y el radio de un círculo, el volumen y el radio de una esfera. Si derivas esa ecuación respecto a $t$ con la regla de la cadena, la relación entre las cantidades se convierte en una relación entre sus **razones de cambio**: de $A = \pi r^{2}$ sale $\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}$. Así, si conoces qué tan rápido cambia una cantidad, calculas qué tan rápido cambia la otra.`,

    visual: {
      text: r`En la primera figura, la circunferencia \azul{azul} tiene radio \verde{$r$} y la \rojo{roja} tiene un radio un poco mayor (\naranja{$\Delta r$} más). El anillo entre las dos es el área que se ganó: es casi una tira de largo \azul{$2\pi r$} (la circunferencia) y ancho \naranja{$\Delta r$}. Por eso $\frac{dA}{dt} = \azul{2\pi r}\cdot\naranja{\frac{dr}{dt}}$. La segunda figura es un depósito cónico: la profundidad \verde{$h$} y el radio \naranja{$r$} de la superficie del agua van juntos por semejanza de triángulos, y eso permite escribir el volumen con una sola variable. La tabla resume las relaciones y sus derivadas.`,
      figures: [
        {
          figure: graph({
            x: [-3.2, 3.2],
            y: [-3.2, 3.2],
            axes: false,
            equalAspect: true,
            implicit: [
              { expr: 'x^2 + y^2 - 4', color: 'azul' },
              { expr: 'x^2 + y^2 - 6.76', color: 'rojo' },
            ],
            segments: [
              { from: [0, 0], to: [2, 0], color: 'verde', label: r`r` },
              { from: [2, 0], to: [2.6, 0], color: 'naranja', label: r`\Delta r` },
            ],
            points: [{ x: 0, y: 0, color: 'gris' }],
            alt: `Dos circunferencias concéntricas, una azul de radio dos y otra roja de radio dos punto seis. Un segmento verde va del centro a la azul y un segmento naranja corto cubre la distancia entre las dos.`,
          }),
          caption: r`El anillo entre las circunferencias mide aproximadamente \azul{$2\pi r$} $\times$ \naranja{$\Delta r$}.`,
        },
        { figure: coneFigure(3, 6, 4), caption: r`Triángulos semejantes: $\frac{\naranja{r}}{\verde{h}} = \frac{3}{6}$, así que $\naranja{r} = \frac{1}{2}\verde{h}$.` },
        {
          figure: table({
            headers: ['Figura', 'Relación', 'Razones relacionadas'],
            rows: [
              ['Círculo', r`$A = \pi r^{2}$`, r`$\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}$`],
              ['Esfera (volumen)', r`$V = \frac{4}{3}\pi r^{3}$`, r`$\frac{dV}{dt} = 4\pi r^{2}\,\frac{dr}{dt}$`],
              ['Esfera (superficie)', r`$S = 4\pi r^{2}$`, r`$\frac{dS}{dt} = 8\pi r\,\frac{dr}{dt}$`],
              ['Cubo (volumen)', r`$V = x^{3}$`, r`$\frac{dV}{dt} = 3x^{2}\,\frac{dx}{dt}$`],
              [r`Cono (con $r = \frac{1}{2}h$)`, r`$V = \frac{\pi}{12}h^{3}$`, r`$\frac{dV}{dt} = \frac{\pi}{4}h^{2}\,\frac{dh}{dt}$`],
            ],
            alt: 'Tabla con cinco figuras, la ecuación que relaciona sus cantidades y la ecuación que resulta al derivar respecto al tiempo.',
          }),
          caption: r`Siempre aparece la razón de la variable que derivaste: $\frac{dr}{dt}$, $\frac{dx}{dt}$ o $\frac{dh}{dt}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que dejas caer una gota en un estanque. Se forma una onda circular cuyo radio crece con el tiempo, y por eso también crece el área del círculo. Las dos cantidades cambian al mismo tiempo, pero están conectadas por una fórmula: el área es pi por el radio al cuadrado. ' +
        'La idea de las razones relacionadas es derivar esa fórmula con respecto al tiempo. Al derivar el radio al cuadrado, baja el dos, y como el radio depende del tiempo, aparece también la razón de cambio del radio. ' +
        'Resultado: la razón del área es dos pi por el radio por la razón del radio. ' +
        'Hay un orden que conviene seguir. Primero escribe la fórmula que une las cantidades. Segundo, derívala. Y solo al final sustituye los números. Si sustituyes antes de derivar, conviertes todo en constantes y la derivada se vuelve cero. ' +
        'Y si algo se encoge, su razón de cambio es negativa.',
      mnemonic: 'Fórmula, derivo, sustituyo: en ese orden, y sin olvidar la razón del tiempo.',
      selfTalk: 'Explica en voz alta por qué, al derivar el área del círculo respecto al tiempo, aparece la razón de cambio del radio, y por qué no conviene sustituir el valor del radio antes de derivar.',
    },

    reading: {
      text: r`**Definición.** Dos o más cantidades que dependen del tiempo $t$ y satisfacen una ecuación están **relacionadas**. Derivando la ecuación respecto a $t$ con la regla de la cadena se obtiene una ecuación entre sus razones de cambio.

**Procedimiento.**

1. Dibuja la situación y nombra las variables (todas funciones de $t$). Anota las unidades.
2. Escribe los datos (razones conocidas) y lo que se pide, con la notación $\frac{dV}{dt}$, $\frac{dr}{dt}$, etc.
3. Escribe una ecuación que relacione las variables, **sin sustituir aún** valores que cambian. Si hay variables de más, elimínalas (por ejemplo, con triángulos semejantes).
4. Deriva ambos lados respecto a $t$ (regla de la cadena).
5. Sustituye los valores del instante pedido y despeja la razón buscada.
6. Responde con unidades y con el signo correcto.

**Fórmulas geométricas útiles.** Círculo: $A = \pi r^{2}$, $C = 2\pi r$. Esfera: $V = \frac{4}{3}\pi r^{3}$, $S = 4\pi r^{2}$. Cubo: $V = x^{3}$, $S = 6x^{2}$. Cono: $V = \frac{1}{3}\pi r^{2}h$.

**Notas.**

- Una cantidad que aumenta tiene razón de cambio positiva; una que disminuye, negativa.
- Los valores que cambian con el tiempo (como $r$ en $A = \pi r^{2}$) se sustituyen **después** de derivar; las constantes (como $R$ y $H$ del depósito) pueden usarse desde antes.
- Las razones de dos cantidades distintas no son iguales: $\frac{dA}{dt}$ y $\frac{dr}{dt}$ cambian de valor según el instante.`,
      terms: [
        { term: 'Razones relacionadas', def: r`Problema en que se conoce la razón de cambio de una cantidad y se pide la de otra ligada a ella por una ecuación.` },
        { term: 'Regla de la cadena', def: r`Si $r$ depende de $t$, entonces $\frac{d}{dt}f(r) = f'(r)\,\frac{dr}{dt}$.` },
        { term: 'Triángulos semejantes', def: r`Triángulos con ángulos iguales y lados proporcionales; sirven para relacionar $r$ con $h$ en un cono.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $r$ y observa las dos circunferencias: la de radio $r$ y la de radio $r + 0.5$. 1) **Predice**: ¿el anillo entre ellas gana más área cuando $r$ es pequeño o cuando es grande? 2) Compara en las lecturas el área ganada exacta con $2\pi r\cdot 0.5$. ¿Cuándo se parecen más? 3) Encuentra el valor de $r$ en que la estimación $2\pi r\cdot 0.5$ es el doble de la que tiene $r = 1$. ¿Qué te dice esto sobre por qué $\frac{dA}{dt}$ depende de $r$ aunque $\frac{dr}{dt}$ sea constante?`,
      explore: {
        params: [{ name: 'r', label: 'r', min: 1, max: 5, step: 0.5, value: 2 }],
        graph: graph({
          x: [-6.5, 6.5],
          y: [-6.5, 6.5],
          axes: false,
          equalAspect: true,
          implicit: [
            { expr: 'x^2 + y^2 - r^2', color: 'azul' },
            { expr: 'x^2 + y^2 - (r + 0.5)^2', color: 'rojo' },
          ],
          points: [{ x: 0, y: 0, color: 'gris' }],
          alt: `Dos circunferencias concéntricas: una azul de radio r y una roja de radio r más cero punto cinco; el deslizador cambia el valor de r.`,
        }),
        readouts: [
          { label: r`Área ganada por el anillo $\pi(r+0.5)^2 - \pi r^2$`, expr: 'pi*(r + 0.5)^2 - pi*r^2', decimals: 3 },
          { label: r`Estimación $2\pi r \cdot 0.5$`, expr: '2*pi*r*0.5', decimals: 3 },
        ],
        prompt: r`El área ganada por el anillo crece con \azul{$r$} aunque el espesor sea siempre $0.5$: eso explica el factor $2\pi r$ en $\frac{dA}{dt}$.`,
      },
    },

    formulas: [
      r`A = \pi r^{2} \;\Rightarrow\; \frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}`,
      r`V = \frac{4}{3}\pi r^{3} \;\Rightarrow\; \frac{dV}{dt} = 4\pi r^{2}\,\frac{dr}{dt}`,
      r`V = x^{3} \;\Rightarrow\; \frac{dV}{dt} = 3x^{2}\,\frac{dx}{dt}`,
      r`\text{cono: } V = \tfrac{1}{3}\pi r^{2}h,\quad \tfrac{r}{h} = \tfrac{R}{H}`,
    ],

    mistakes: [
      {
        wrong: r`Con $r = 5$: $A = 25\pi$, así que $\frac{dA}{dt} = 0$.`,
        right: r`$\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}$ y después se sustituye $r = 5$.`,
        why: r`Sustituir antes de derivar convierte la variable $r$ en una constante, y la derivada de una constante es cero. Deriva primero y sustituye al final.`,
      },
      {
        wrong: r`$A = \pi r^{2} \;\Rightarrow\; \frac{dA}{dt} = 2\pi r$`,
        right: r`$\frac{dA}{dt} = 2\pi r\,\frac{dr}{dt}$`,
        why: r`Se olvidó la regla de la cadena. Como $r$ depende de $t$, al derivar $r^{2}$ respecto a $t$ queda $2r\,\frac{dr}{dt}$.`,
      },
      {
        wrong: r`«El globo se desinfla a $2$ cm/s», entonces $\frac{dr}{dt} = 2$.`,
        right: r`$\frac{dr}{dt} = -2$`,
        why: r`Una cantidad que disminuye tiene razón de cambio negativa. Si la ignoras, el resultado tendrá el signo equivocado.`,
      },
    ],

    realWorld: r`Los ingenieros usan razones relacionadas para saber qué tan rápido sube el nivel en un tanque que se llena, y los médicos para estimar qué tan rápido crece un tumor esférico a partir de cómo cambia su diámetro.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'esfera':
        return esfera(rng, level);
      case 'cubo':
        return cubo(rng, level);
      case 'cono':
        return cono(rng, level);
      default:
        return circulo(rng, level);
    }
  },
});
