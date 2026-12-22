/**
 * Razones de cambio en las ciencias: movimiento rectilíneo (velocidad, aceleración,
 * cambio de dirección, rapidez) y costo marginal.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { substTex } from './_aplicaciones-derivada';

const VARIANTS = ['velocidad-aceleracion', 'cambio-direccion', 'rapidez-direccion', 'costo-marginal'] as const;
type Variant = (typeof VARIANTS)[number];

/** Contextos de movimiento: longitud y tiempo. */
const CONTEXTS = [
  { who: 'Una partícula', l: 'm', lName: 'metros', t: 's', tName: 'segundos' },
  { who: 'Un dron', l: 'm', lName: 'metros', t: 's', tName: 'segundos' },
  { who: 'Un carrito de laboratorio', l: 'cm', lName: 'centímetros', t: 's', tName: 'segundos' },
  { who: 'Un tren de pruebas', l: 'km', lName: 'kilómetros', t: 'h', tName: 'horas' },
  { who: 'Un ciclista', l: 'm', lName: 'metros', t: 'min', tName: 'minutos' },
] as const;
type Ctx = (typeof CONTEXTS)[number];

const vuText = (c: Ctx): string => `${c.l}/${c.t}`;
const auText = (c: Ctx): string => `${c.l}/${c.t}²`;
const vuTex = (c: Ctx): string => r`\text{${c.l}/${c.t}}`;
const auTex = (c: Ctx): string => r`\text{${c.l}/${c.t}}^{2}`;

/** Polinomio de posición con coeficientes enteros, de grado según el nivel. */
function randPos(rng: Rng, level: Level): Poly {
  const deg = level === 1 ? 2 : level === 2 ? 3 : 4;
  const co: number[] = [];
  for (let k = deg; k >= 0; k--) {
    if (k === deg) co.push(level === 1 ? rng.intNZ(-3, 3) : level === 2 ? rng.intNZ(-3, 3) : rng.intNZ(-2, 2));
    else if (k === 0) co.push(rng.int(0, 9));
    else co.push(rng.int(-9, 9));
  }
  return Poly.of(...co);
}

/** Frase «hacia la derecha / izquierda». */
const dirWord = (v: number): string => (v > 0 ? 'hacia la derecha' : 'hacia la izquierda');

/* -------------------------------------------------------------------------- */
/*  Variante 1: velocidad y aceleración en un instante                         */
/* -------------------------------------------------------------------------- */

function velocidadAceleracion(rng: Rng, level: Level): Problem {
  const c = rng.pick(CONTEXTS);
  let s = Poly.of(1, 0, 0);
  let t0 = 2;
  let v0 = 1;
  let a0 = 2;
  for (let i = 0; i < 300; i++) {
    s = randPos(rng, level);
    t0 = level === 3 ? rng.int(1, 3) : rng.int(1, 5);
    v0 = s.deriv().evalNum(t0);
    a0 = s.deriv().deriv().evalNum(t0);
    if (v0 !== 0 && a0 !== 0 && v0 !== a0 && Math.abs(v0) <= 300 && Math.abs(a0) <= 150) break;
  }
  const v = s.deriv();
  const a = v.deriv();
  const sx = s.toExpr('t');
  const trapSwap: [string, string] = [String(a0), String(v0)];

  return {
    variant: 'velocidad-aceleracion',
    statement: r`${c.who} se mueve sobre una recta y su posición es $s(t) = ${s.toLatex('t')}$, con $s$ en ${c.lName} y $t$ en ${c.tName}. Halla su velocidad y su aceleración en $t = ${t0}$.`,
    answer: ans.multi([
      [r`Velocidad $v(${t0}) =$`, ans.num(v0, { unit: vuText(c) })],
      [r`Aceleración $a(${t0}) =$`, ans.num(a0, { unit: auText(c) })],
    ]),
    oracle: [
      { kind: 'derivative', f: sx, var: 't', at: t0, part: 0 },
      { kind: 'derivative', f: sx, var: 't', order: 2, at: t0, part: 1 },
    ],
    traps: [
      {
        answer: trapSwap,
        message: r`Parece que intercambiaste los dos resultados: la **velocidad** es $s'(t)$ y la **aceleración** es $s''(t)$.`,
      },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`La velocidad es la primera derivada de la posición, $v(t) = s'(t)$, y la aceleración es la derivada de la velocidad, $a(t) = v'(t)$.`,
      r`Primero deriva y después sustituye $t = ${t0}$; no sustituyas antes de derivar.`,
    ],
    solution: [
      step(
        r`La velocidad es la razón de cambio de la posición: deriva $s(t)$ con la regla de la potencia.`,
        r`v(t) = s'(t) = ${v.toLatex('t')}`,
      ),
      step(
        r`Sustituye $t = ${t0}$ en la velocidad.`,
        r`v(${t0}) = ${substTex(v, t0)} = ${v0}\ ${vuTex(c)}`,
        { prompt: r`¿Cuánto vale $v(${t0})$ (sin unidades)?`, answer: ans.num(v0) },
      ),
      step(
        r`La aceleración es la razón de cambio de la velocidad: deriva $v(t)$ (es la segunda derivada de $s$).`,
        r`a(t) = v'(t) = s''(t) = ${a.toLatex('t')}`,
      ),
      step(
        r`Sustituye $t = ${t0}$ en la aceleración.`,
        r`a(${t0}) = ${substTex(a, t0)} = ${a0}\ ${auTex(c)}`,
        { prompt: r`¿Cuánto vale $a(${t0})$ (sin unidades)?`, answer: ans.num(a0) },
      ),
      step(
        r`Interpreta: como $v(${t0}) ${v0 > 0 ? '>' : '<'} 0$, se mueve ${dirWord(v0)}; y como $v$ y $a$ ${v0 * a0 > 0 ? 'tienen el mismo signo, su rapidez va aumentando' : 'tienen signos contrarios, su rapidez va disminuyendo'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: instantes en que cambia de dirección                           */
/* -------------------------------------------------------------------------- */

function cambioDireccion(rng: Rng, level: Level): Problem {
  const c = rng.pick(CONTEXTS);
  const tail = r`con $s$ en ${c.lName} y $t$ en ${c.tName}, para $t \ge 0$`;
  const lead = (name: string): string => `${name} se mueve sobre una recta con posición $s(t) = `;

  /* Nivel 1: parábola, un solo cambio de dirección. */
  if (level === 1) {
    const a = rng.int(1, 3);
    const root = rng.int(1, 6);
    const d = rng.int(0, 9);
    const s = Poly.of(a, -2 * a * root, d);
    const v = s.deriv();
    return {
      variant: 'cambio-direccion',
      statement: r`${lead(c.who)}${s.toLatex('t')}$, ${tail}. ¿En qué instante cambia de dirección?`,
      answer: ans.num(root, { unit: c.tName }),
      oracle: { kind: 'roots', lhs: v.toExpr('t'), rhs: '0', var: 't' },
      seconds: 70,
      hints: [
        r`Una partícula cambia de dirección cuando su velocidad $v(t) = s'(t)$ se anula y cambia de signo.`,
        r`Deriva $s(t)$, iguala $v(t)$ a cero y despeja $t$.`,
      ],
      solution: [
        step(r`La dirección del movimiento la da el signo de la velocidad, así que deriva la posición.`, r`v(t) = s'(t) = ${v.toLatex('t')}`),
        step(
          r`Cambia de dirección donde $v$ se anula. Iguala a cero y despeja $t$.`,
          r`${v.toLatex('t')} = 0 \;\Longrightarrow\; t = ${root}`,
          { prompt: r`¿Para qué valor de $t$ se cumple $v(t) = 0$?`, answer: ans.num(root) },
        ),
        step(
          r`Comprueba que $v$ cambia de signo: es una recta con pendiente positiva (${fmt.num(2 * a)}), así que es negativa antes de $t = ${root}$ y positiva después. La partícula va hacia la izquierda y luego hacia la derecha.`,
        ),
        step(r`Cambia de dirección en $t = ${root}$ ${c.tName}.`),
      ],
    };
  }

  /* Niveles 2 y 3: cúbica con velocidad v(t) = k (t - r1)(t - r2). */
  const mode: 'dos' | 'negativa' | 'doble' =
    level === 2 ? 'dos' : rng.pick(['dos', 'negativa', 'negativa', 'doble'] as const);
  let r1 = 1;
  let r2 = 2;
  for (let i = 0; i < 100; i++) {
    if (mode === 'dos') {
      [r1, r2] = rng.distinctInts(2, 1, level === 2 ? 6 : 8).sort((p, q) => p - q);
    } else if (mode === 'negativa') {
      r1 = rng.int(-4, -1);
      r2 = rng.int(1, 6);
    } else {
      r1 = r2 = rng.int(1, 6);
    }
    break;
  }
  const m = (r1 + r2) % 2 === 0 ? 1 : 2;
  const k = 3 * m * (level === 3 && rng.bool() ? -1 : 1);
  const v = Poly.fromRoots([r1, r2], k);
  const s = v.integ().add(Poly.constant(rng.int(0, 9)));
  const factored = `${k}(t ${fmt.signed(-r1)})(t ${fmt.signed(-r2)})`;
  const factoredShown = mode === 'doble' ? `${k}(t ${fmt.signed(-r1)})^{2}` : factored;

  const solution = [
    step(r`Cambia de dirección donde la velocidad cambia de signo. Calcula la velocidad derivando la posición.`, r`v(t) = s'(t) = ${v.toLatex('t')}`),
    step(
      r`Factoriza $v(t)$ para encontrar dónde vale cero.`,
      r`v(t) = ${factoredShown}`,
    ),
  ];
  let answer;
  let hint2;
  if (mode === 'doble') {
    answer = ans.noSolution({ label: 't' });
    solution.push(
      step(r`Iguala a cero: el único cero es $t = ${r1}$.`, r`v(t) = 0 \;\Longrightarrow\; t = ${r1}`, {
        prompt: r`¿Para qué valor de $t$ se anula $v$?`,
        answer: ans.num(r1),
      }),
      step(
        r`Pero el factor $(t ${fmt.signed(-r1)})$ está al **cuadrado**: $v(t) = ${factoredShown}$ ${k > 0 ? 'es siempre mayor o igual que cero' : 'es siempre menor o igual que cero'}. No cambia de signo, así que la partícula solo se detiene un instante y sigue en el mismo sentido.`,
      ),
      step(r`Conclusión: en ningún instante cambia de dirección.`),
    );
    hint2 = r`Que $v(t) = 0$ no basta: la velocidad debe **cambiar de signo**. Fíjate si algún factor está elevado al cuadrado.`;
  } else if (mode === 'negativa') {
    answer = ans.set([r2], { label: 't' });
    solution.push(
      step(r`Iguala a cero cada factor.`, r`t = ${r1} \quad \text{o} \quad t = ${r2}`, {
        prompt: r`¿Cuál de las dos raíces es positiva?`,
        answer: ans.num(r2),
      }),
      step(r`El enunciado solo considera $t \ge 0$, así que $t = ${r1}$ no cuenta.`),
      step(r`En $t = ${r2}$ la raíz es simple, por lo que $v$ sí cambia de signo. La partícula cambia de dirección únicamente en $t = ${r2}$.`),
    );
    hint2 = r`Solo cuentan los instantes con $t \ge 0$: descarta las raíces negativas.`;
  } else {
    answer = ans.set([r1, r2], { label: 't' });
    solution.push(
      step(r`Iguala a cero cada factor.`, r`t = ${r1} \quad \text{o} \quad t = ${r2}`, {
        prompt: r`¿Cuál es la raíz mayor de $v(t)$?`,
        answer: ans.num(r2),
      }),
      step(r`Ambas raíces son simples, así que $v$ cambia de signo en cada una: la partícula cambia de dirección en $t = ${r1}$ y en $t = ${r2}$.`),
    );
    hint2 = r`Factoriza la velocidad: es un polinomio de segundo grado, así que tiene a lo más dos ceros.`;
  }

  const oracle =
    mode === 'doble' ? undefined : ({ kind: 'roots', lhs: v.toExpr('t'), rhs: '0', var: 't' } as const);
  const mid = (r1 + r2) / 2;

  return {
    variant: 'cambio-direccion',
    statement: r`${lead(c.who)}${s.toLatex('t')}$, ${tail}. ¿En qué instantes cambia de dirección?${mode === 'doble' ? ' Si nunca cambia de dirección, elige «no tiene solución».' : ''}`,
    answer,
    oracle,
    traps:
      mode === 'doble'
        ? [{ answer: String(r1), message: r`En $t = ${r1}$ la velocidad vale cero, pero no cambia de signo: la partícula se detiene un instante y sigue en el mismo sentido.` }]
        : [{ answer: String(mid), message: r`Ese es el instante en que la **aceleración** vale cero. Para cambiar de dirección debe anularse la **velocidad**, $v(t) = s'(t)$.` }],
    seconds: level === 2 ? 110 : 150,
    hints: [r`Cambia de dirección cuando la velocidad $v(t) = s'(t)$ vale cero y cambia de signo.`, hint2],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dirección y rapidez (¿acelera o frena?)                        */
/* -------------------------------------------------------------------------- */

function rapidezDireccion(rng: Rng, level: Level): Problem {
  const c = rng.pick(CONTEXTS);
  let s = Poly.of(1, 0, 0);
  let t0 = 1;
  let v0 = 1;
  let a0 = 1;
  for (let i = 0; i < 300; i++) {
    s = randPos(rng, level === 1 ? 1 : 2);
    t0 = rng.int(1, 5);
    v0 = s.deriv().evalNum(t0);
    a0 = s.deriv().deriv().evalNum(t0);
    if (v0 !== 0 && a0 !== 0 && Math.abs(v0) <= 200) break;
  }
  const v = s.deriv();
  const a = v.deriv();
  const right = v0 > 0;
  const up = v0 * a0 > 0;
  const opts = [
    r`Hacia la derecha y su rapidez aumenta`,
    r`Hacia la derecha y su rapidez disminuye`,
    r`Hacia la izquierda y su rapidez aumenta`,
    r`Hacia la izquierda y su rapidez disminuye`,
  ];
  const correct = (right ? 0 : 2) + (up ? 0 : 1);
  return {
    variant: 'rapidez-direccion',
    statement: r`${c.who} se mueve sobre una recta (la dirección positiva es hacia la derecha) con posición $s(t) = ${s.toLatex('t')}$, con $s$ en ${c.lName} y $t$ en ${c.tName}. En $t = ${t0}$, ¿cómo se está moviendo?`,
    answer: ans.choice(opts, correct, { fixedOrder: true }),
    seconds: 100,
    hints: [
      r`El signo de $v(t)$ dice hacia dónde va. Compara los signos de $v(t)$ y de $a(t)$ para saber si la rapidez $|v|$ crece o decrece.`,
      r`Si $v$ y $a$ tienen el mismo signo, la rapidez aumenta; si tienen signos contrarios, disminuye.`,
    ],
    solution: [
      step(r`Calcula la velocidad y la aceleración derivando la posición.`, r`v(t) = ${v.toLatex('t')}, \qquad a(t) = ${a.toLatex('t')}`),
      step(r`Evalúa la velocidad en $t = ${t0}$.`, r`v(${t0}) = ${substTex(v, t0)} = ${v0}`, {
        prompt: r`¿Cuánto vale $v(${t0})$?`,
        answer: ans.num(v0),
      }),
      step(r`Evalúa la aceleración en $t = ${t0}$.`, r`a(${t0}) = ${substTex(a, t0)} = ${a0}`, {
        prompt: r`¿Cuánto vale $a(${t0})$?`,
        answer: ans.num(a0),
      }),
      step(r`Como $v(${t0}) ${right ? '>' : '<'} 0$, la partícula se mueve ${dirWord(v0)}.`),
      step(
        r`$v$ es ${v0 > 0 ? 'positiva' : 'negativa'} y $a$ es ${a0 > 0 ? 'positiva' : 'negativa'}: ${up ? 'mismo signo, así que la rapidez aumenta' : 'signos contrarios, así que la rapidez disminuye (está frenando)'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: costo marginal                                                 */
/* -------------------------------------------------------------------------- */

const PRODUCTS = [
  { who: 'Una fábrica', one: 'mochila', art: 'la', many: 'mochilas' },
  { who: 'Un taller', one: 'bicicleta', art: 'la', many: 'bicicletas' },
  { who: 'Una carpintería', one: 'mesa', art: 'la', many: 'mesas' },
  { who: 'Una panadería', one: 'pastel', art: 'el', many: 'pasteles' },
  { who: 'Una empresa', one: 'lámpara', art: 'la', many: 'lámparas' },
  { who: 'Un taller de costura', one: 'camisa', art: 'la', many: 'camisas' },
] as const;

function costoMarginal(rng: Rng, level: Level): Problem {
  const p = rng.pick(PRODUCTS);
  // C(x) = a x² + b x + c, con a entero (nivel 1) o con centésimas (niveles 2 y 3).
  const aHund = level === 1 ? 100 * rng.int(1, 3) : rng.pick([1, 2, 4, 5, 8, 10, 25, 50]);
  const a = aHund / 100;
  const A = Frac.of(aHund, 100);
  const a2 = (2 * aHund) / 100; // 2a, para mostrar en decimales
  const b = rng.int(4, 40);
  const c0 = 50 * rng.int(4, 40);
  const costTex = fmt.terms([[a, 'x^{2}'], [b, 'x'], [c0, '']]);
  const costEx = ex.terms([[a, 'x^2'], [b, 'x'], [c0, '']]);
  const marg = (x: number): number => A.mul(2 * x).add(b).toNumber();
  const intro = r`${p.who} produce ${p.many}. El costo total, en pesos, de producir $x$ ${p.many} en un día es $C(x) = ${costTex}$.`;
  const mode: 'evaluar' | 'nivel' | 'siguiente' = level === 1 ? 'evaluar' : level === 2 ? rng.pick(['evaluar', 'nivel']) : rng.pick(['siguiente', 'nivel']);
  const unit = `pesos por ${p.one}`;

  const derivStep = step(
    r`El costo marginal es la derivada del costo total: indica cuánto aumenta el costo, aproximadamente, por cada ${p.one} adicional. Deriva con la regla de la potencia.`,
    r`C'(x) = ${fmt.terms([[a2, 'x'], [b, '']])}`,
  );

  if (mode === 'evaluar') {
    const x0 = 10 * rng.int(1, level === 1 ? 6 : 10);
    const val = marg(x0);
    return {
      variant: 'costo-marginal',
      statement: r`${intro} Calcula el costo marginal cuando se producen $${x0}$ ${p.many} (en pesos por ${p.one}).`,
      answer: ans.num(val, { unit }),
      oracle: { kind: 'derivative', f: costEx, at: x0 },
      seconds: 70,
      hints: [r`El costo marginal es $C'(x)$, la razón de cambio del costo respecto a la cantidad producida.`, r`Deriva $C(x)$ y después sustituye $x = ${x0}$.`],
      solution: [
        derivStep,
        step(r`Sustituye $x = ${x0}$.`, r`C'(${x0}) = ${fmt.terms([[a2, `(${x0})`], [b, '']])} = ${fmt.num(val)}`, {
          prompt: r`¿Cuánto vale $C'(${x0})$?`,
          answer: ans.num(val),
        }),
        step(r`Con ${x0} ${p.many} al día, producir una más cuesta aproximadamente $${fmt.num(val)}$ pesos adicionales.`),
      ],
    };
  }

  if (mode === 'nivel') {
    const xStar = 5 * rng.int(2, 16);
    const m = marg(xStar);
    return {
      variant: 'costo-marginal',
      statement: r`${intro} El costo marginal es de $${fmt.num(m)}$ pesos por ${p.one}. ¿Qué cantidad de ${p.many} se está produciendo?`,
      answer: ans.num(xStar, { unit: p.many }),
      oracle: { kind: 'roots', lhs: `${a2}*x + ${b}`, rhs: String(m), var: 'x' },
      seconds: 90,
      hints: [r`El costo marginal es $C'(x)$. Plantea la ecuación $C'(x) = ${fmt.num(m)}$.`, r`$C'(x)$ es una expresión lineal en $x$: despeja $x$.`],
      solution: [
        derivStep,
        step(r`Iguala el costo marginal al valor dado.`, r`${fmt.terms([[a2, 'x'], [b, '']])} = ${fmt.num(m)}`),
        step(r`Resta $${b}$ en ambos lados.`, r`${fmt.coef(a2, 'x')} = ${fmt.num(Math.round((m - b) * 1e6) / 1e6)}`, {
          prompt: r`¿A qué es igual $${fmt.coef(a2, 'x')}$?`,
          answer: ans.num(Math.round((m - b) * 1e6) / 1e6),
        }),
        step(r`Divide entre $${fmt.num(a2)}$.`, r`x = ${xStar}`),
      ],
    };
  }

  // mode === 'siguiente': estimar el costo de una unidad más y compararlo con el valor real.
  const x0 = 10 * rng.int(2, 9);
  const est = marg(x0);
  const real = A.mul(2 * x0 + 1).add(b).toNumber();
  const Cx = (x: number): number => A.mul(x * x).add(b * x).add(c0).toNumber();
  return {
    variant: 'costo-marginal',
    statement: r`${intro} Si ya se producen $${x0}$ ${p.many}, (a) usa el costo marginal para estimar lo que cuesta producir ${p.art} ${p.one} número $${x0 + 1}$, y (b) calcula su costo real, $C(${x0 + 1}) - C(${x0})$.`,
    answer: ans.multi([
      [r`(a) Estimación con $C'(${x0})$`, ans.num(est, { unit: 'pesos' })],
      [r`(b) Costo real`, ans.num(real, { unit: 'pesos' })],
    ]),
    oracle: [
      { kind: 'derivative', f: costEx, at: x0, part: 0 },
      { kind: 'value', expr: `(${costEx.replace(/x/g, `(${x0 + 1})`)}) - (${costEx.replace(/x/g, `(${x0})`)})`, part: 1 },
    ],
    seconds: 150,
    calc: true,
    hints: [r`La estimación es el valor de $C'(${x0})$. El costo real es la diferencia de dos valores de $C$.`, r`Para (b) calcula $C(${x0 + 1})$ y $C(${x0})$ por separado y réstalos.`],
    solution: [
      derivStep,
      step(r`(a) Evalúa el costo marginal en $x = ${x0}$: esa es la estimación.`, r`C'(${x0}) = ${fmt.terms([[a2, `(${x0})`], [b, '']])} = ${fmt.num(est)}`, {
        prompt: r`¿Cuánto vale $C'(${x0})$?`,
        answer: ans.num(est),
      }),
      step(r`(b) Calcula el costo total con ${x0 + 1} y con ${x0} ${p.many}.`, r`C(${x0 + 1}) = ${fmt.num(Cx(x0 + 1))}, \qquad C(${x0}) = ${fmt.num(Cx(x0))}`),
      step(r`Resta: es lo que realmente costó ${p.art} ${p.one} número ${x0 + 1}. Queda muy cerca de la estimación, porque el costo marginal aproxima ese costo.`, r`C(${x0 + 1}) - C(${x0}) = ${fmt.num(real)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/razones-ciencias',

  lesson: {
    intro: r`Cuando algo se mueve en línea recta, su posición $s(t)$ cambia con el tiempo. La **velocidad** es la razón de cambio de la posición, $v(t) = s'(t)$, y la **aceleración** es la razón de cambio de la velocidad, $a(t) = v'(t) = s''(t)$. Con sus signos sabes hacia dónde va y si acelera o frena. La misma idea sirve en economía: el **costo marginal** $C'(x)$ dice cuánto crece el costo al producir una unidad más.`,

    visual: {
      text: r`La curva \azul{azul} es la posición $\azul{s(t) = t^3 - 6t^2 + 9t}$. En $t = 1$ y en $t = 3$ la curva tiene tangente horizontal (puntos \rojo{rojos}): ahí la velocidad vale cero y el movimiento da la vuelta. La curva \verde{verde} es la velocidad $\verde{v(t) = 3t^2 - 12t + 9}$, que es la pendiente de la azul. Cuando la verde está arriba del eje, la posición crece (va a la derecha); cuando está abajo, decrece (va a la izquierda). Los cruces de la verde con el eje son los instantes en que cambia la dirección.`,
      figures: [
        {
          figure: graph({
            x: [0, 4.5],
            y: [-1, 11],
            xLabel: 't',
            yLabel: 's',
            fns: [{ expr: 'x^3 - 6x^2 + 9x', color: 'azul', label: r`s(t)` }],
            points: [
              { x: 1, y: 4, color: 'rojo', label: r`(1, 4)` },
              { x: 3, y: 0, color: 'rojo', label: r`(3, 0)` },
            ],
            alt: `Curva azul de la posición: sube hasta el punto uno coma cuatro, baja hasta el punto tres coma cero y luego vuelve a subir. En esos dos puntos rojos la tangente es horizontal.`,
          }),
          caption: r`Posición: en los puntos \rojo{rojos} la curva cambia de subir a bajar o al revés.`,
        },
        {
          figure: graph({
            x: [0, 4.5],
            y: [-4, 16],
            xLabel: 't',
            yLabel: 'v',
            fns: [{ expr: '3x^2 - 12x + 9', color: 'verde', label: r`v(t)` }],
            points: [
              { x: 1, y: 0, color: 'rojo', label: r`1` },
              { x: 3, y: 0, color: 'rojo', label: r`3` },
            ],
            alt: `Parábola verde de la velocidad que abre hacia arriba y corta el eje horizontal en uno y en tres. Es positiva antes de uno, negativa entre uno y tres, y positiva después de tres.`,
          }),
          caption: r`Velocidad: positiva (derecha) antes de $1$, negativa (izquierda) entre $1$ y $3$, positiva después de $3$.`,
        },
        {
          figure: table({
            headers: [r`$v$`, r`$a$`, r`Qué ocurre`],
            rows: [
              [r`$+$`, r`$+$`, 'Va a la derecha y su rapidez aumenta'],
              [r`$+$`, r`$-$`, 'Va a la derecha y su rapidez disminuye'],
              [r`$-$`, r`$+$`, 'Va a la izquierda y su rapidez disminuye'],
              [r`$-$`, r`$-$`, 'Va a la izquierda y su rapidez aumenta'],
            ],
            alt: 'Tabla de cuatro filas con los signos de la velocidad y la aceleración y lo que significan para la dirección y la rapidez.',
          }),
          caption: r`Mismo signo en $v$ y $a$: la rapidez aumenta. Signos contrarios: frena.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un carrito sobre una vía recta. Su posición cambia con el tiempo, y la derivada de la posición es la velocidad: te dice qué tan rápido va y hacia dónde. ' +
        'Si la velocidad es positiva, avanza hacia la derecha; si es negativa, retrocede. Cuando la velocidad pasa por cero y además cambia de signo, el carrito da la vuelta. ' +
        'La derivada de la velocidad es la aceleración, y dice si la velocidad crece o decrece. ' +
        'Ahora la regla de oro: si la velocidad y la aceleración tienen el mismo signo, el carrito va cada vez más rápido; si tienen signos contrarios, va frenando. ' +
        'Con el dinero pasa algo parecido. El costo marginal es la derivada del costo total, y te dice, aproximadamente, cuánto cuesta fabricar una pieza más. ' +
        'Recuerda: derivar la posición da la velocidad, derivar otra vez da la aceleración.',
      mnemonic: 'Mismo signo, acelera; signo contrario, frena. Y para dar la vuelta, la velocidad tiene que cruzar el cero.',
      selfTalk: 'Explica en voz alta cómo sabes, solo con los signos de la velocidad y de la aceleración, si un objeto va más rápido o más lento, y hacia dónde.',
    },

    reading: {
      text: r`**Definición.** Si $s(t)$ es la posición de un objeto sobre una recta en el instante $t$, entonces

$$v(t) = s'(t), \qquad a(t) = v'(t) = s''(t).$$

$v$ es la velocidad (con signo; su unidad es longitud entre tiempo) y $a$ es la aceleración (longitud entre tiempo al cuadrado). La **rapidez** es $|v(t)|$.

**Procedimiento.**

1. Deriva $s(t)$ para obtener $v(t)$ y vuelve a derivar para obtener $a(t)$.
2. Para saber hacia dónde va, estudia el signo de $v$: si $v > 0$ avanza en el sentido positivo; si $v < 0$ en el negativo.
3. Cambia de dirección en los $t$ donde $v(t) = 0$ **y** $v$ cambia de signo.
4. La rapidez aumenta si $v$ y $a$ tienen el mismo signo, y disminuye si tienen signos contrarios.

**Costo marginal.** Si $C(x)$ es el costo de producir $x$ unidades, el costo marginal es $C'(x)$. Como $C'(x) \approx C(x+1) - C(x)$, aproxima el costo de producir la unidad $x + 1$.

**Notas.**

- Que $v(t_0) = 0$ no basta para cambiar de dirección: en $s(t) = t^3$ la velocidad $3t^2$ se anula en $t = 0$ y no cambia de signo.
- Que $a < 0$ no significa que frena: depende del signo de $v$.`,
      terms: [
        { term: 'Velocidad', def: r`Razón de cambio de la posición respecto al tiempo: $v(t) = s'(t)$. Su signo indica el sentido del movimiento.` },
        { term: 'Aceleración', def: r`Razón de cambio de la velocidad: $a(t) = v'(t) = s''(t)$.` },
        { term: 'Rapidez', def: r`Valor absoluto de la velocidad, $|v(t)|$.` },
        { term: 'Costo marginal', def: r`Derivada del costo total, $C'(x)$: aproxima el costo de producir una unidad adicional.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, la posición es $s(t) = t^3 - 6t^2 + pt$ y el deslizador $p$ la modifica. **Predice** antes de moverlo: ¿con qué valores de $p$ la partícula dará la vuelta? Muévelo y fíjate en la lectura de la velocidad en $t = 2$ (es la velocidad más pequeña). Busca el valor de $p$ en que la curva deja de tener «subidas y bajadas» y se vuelve siempre creciente. ¿Qué pasa con la velocidad mínima en ese valor? Prueba también $p$ menor que ese valor y cuenta cuántas veces cambia de dirección.`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 3, max: 15, step: 1, value: 9 }],
        graph: graph({
          x: [0, 5],
          y: [-15, 55],
          xLabel: 't',
          yLabel: 's',
          fns: [{ expr: 'x^3 - 6x^2 + p*x', color: 'azul', label: r`s(t)` }],
          hlines: [{ at: 0, color: 'gris' }],
          alt: `Curva azul de la posición s de t igual a t al cubo menos seis t al cuadrado más p por t, que cambia de forma según el deslizador p.`,
        }),
        readouts: [
          { label: r`Velocidad mínima ($t = 2$): $p - 12$`, expr: 'p - 12', decimals: 0 },
          { label: r`Velocidad en $t = 0$: $p$`, expr: 'p', decimals: 0 },
        ],
        prompt: r`Si la velocidad mínima $p - 12$ es **negativa**, la partícula da la vuelta dos veces; si vale $0$, se detiene un instante sin cambiar de dirección; si es positiva, nunca da la vuelta.`,
      },
    },

    formulas: [
      r`v(t) = s'(t), \qquad a(t) = v'(t) = s''(t)`,
      r`\text{rapidez} = |v(t)|`,
      r`\text{cambia de dirección donde } v(t) = 0 \text{ y } v \text{ cambia de signo}`,
      r`C'(x) \approx C(x+1) - C(x)`,
    ],

    mistakes: [
      {
        wrong: r`«Cambia de dirección cuando $a(t) = 0$.»`,
        right: r`«Cambia de dirección cuando $v(t) = 0$ y $v$ cambia de signo.»`,
        why: r`La dirección la da el signo de la **velocidad**. La aceleración nula solo indica que la velocidad deja de crecer o decrecer en ese instante.`,
      },
      {
        wrong: r`«Como $a(t) < 0$, el objeto está frenando.»`,
        right: r`«Frena si $v$ y $a$ tienen signos contrarios.»`,
        why: r`Si $v < 0$ y $a < 0$, la velocidad es cada vez más negativa: el objeto va más rápido hacia la izquierda. Compara siempre los dos signos.`,
      },
      {
        wrong: r`$v(t) = 3t^2 = 0$ en $t = 0$, así que cambia de dirección en $t = 0$.`,
        right: r`$3t^2 \ge 0$ siempre: no cambia de signo y no hay cambio de dirección.`,
        why: r`Un cero de $v$ es solo candidato. Revisa el signo antes y después: si el factor está elevado a una potencia par, el signo no cambia.`,
      },
    ],

    realWorld: r`Los sistemas de navegación y los acelerómetros del celular usan velocidad y aceleración para saber cómo te mueves, y las empresas usan el costo marginal para decidir si conviene producir una unidad más.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'cambio-direccion':
        return cambioDireccion(rng, level);
      case 'rapidez-direccion':
        return rapidezDireccion(rng, level);
      case 'costo-marginal':
        return costoMarginal(rng, level);
      default:
        return velocidadAceleracion(rng, level);
    }
  },
});

