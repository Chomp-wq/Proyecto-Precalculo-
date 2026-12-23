/**
 * Velocidad y razones de cambio instantáneas: la derivada como velocidad instantánea y
 * como razón de cambio, calculada por definición y con sus unidades.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, roundTo, capitalize } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['por-definicion', 'razon-contexto', 'tabla-promedios', 'interpretar'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades: cociente de diferencias paso a paso                            */
/* -------------------------------------------------------------------------- */

interface Quot {
  steps: SolutionStep[];
  /** Valor de la derivada en `a`. */
  v: Frac;
}

/** `s(a + h)` con la sustitución visible: `c(a + h)^2 + b(a + h) + d`. */
function substTex(s: Poly, a: number): string {
  const items: [Frac, string][] = [];
  for (let k = s.degree; k >= 0; k--) {
    const c = s.coef(k);
    if (c.isZero()) continue;
    items.push([c, k === 0 ? '' : k === 1 ? `(${a} + h)` : `(${a} + h)^{${k}}`]);
  }
  return fmt.terms(items);
}

/** Pasos 1 a 5 del cociente de diferencias de un polinomio `s` en la variable `vr`, en `a`. */
function polyQuot(s: Poly, a: number, f: string, vr: string): Quot {
  const sA = s.eval(a);
  const p = s.compose(Poly.of(1, a)); // s(a + h) como polinomio en h
  const num = p.sub(sA); // sin término constante: todo lleva h
  const q = num.divmod(Poly.of(1, 0)).q;
  const v = q.eval(0);
  const pTex = p.toLatex('h');
  const numTex = num.toLatex('h');
  const qTex = q.toLatex('h');
  const steps: SolutionStep[] = [
    step(
      r`La derivada en ${vr === 't' ? r`$t = ${a}$` : r`$${vr} = ${a}$`} es el límite de los cocientes de diferencias, es decir, de las razones de cambio promedio en intervalos de $${a}$ a $${a} + h$ cada vez más cortos.`,
      r`${f}'(${a}) = \lim_{h\to 0}\frac{${f}(${a}+h) - ${f}(${a})}{h}`,
    ),
    step(
      r`Calcula $${f}(${a})$ y $${f}(${a}+h)$: sustituye y desarrolla.`,
      r`\begin{aligned} ${f}(${a}) &= ${fmt.num(sA)} \\ ${f}(${a}+h) &= ${substTex(s, a)} = ${pTex} \end{aligned}`,
      { prompt: r`¿Cuánto vale $${f}(${a})$?`, answer: ans.frac(sA) },
    ),
    step(
      r`Forma el numerador. Al restar $${f}(${a})$ se va el término constante y todo lo que queda lleva $h$.`,
      r`\frac{${f}(${a}+h) - ${f}(${a})}{h} = \frac{${pTex} - ${fmt.paren(sA)}}{h} = \frac{${numTex}}{h}`,
    ),
    step(
      r`Saca $h$ como factor común del numerador y cancélalo. Se puede, porque $h$ tiende a $0$ pero nunca vale $0$ en el cociente.`,
      r`\frac{h\left(${qTex}\right)}{h} = ${qTex}`,
      { prompt: r`¿Qué expresión en $h$ queda al cancelar?`, answer: ans.expr(q.toExpr('h'), { form: 'algebraic' }) },
    ),
    step(
      r`Ahora sí haz $h \to 0$: el término con $h$ desaparece y queda la derivada.`,
      r`${f}'(${a}) = \lim_{h\to 0}\left(${qTex}\right) = ${fmt.num(v)}`,
    ),
  ];
  return { steps, v };
}

/** Pasos para `s(t) = k/t` en `a`. */
function recipQuot(k: number, a: number, f: string, vr: string): Quot {
  const v = Frac.of(-k, a * a);
  const steps: SolutionStep[] = [
    step(
      r`Escribe el cociente de diferencias en $${vr} = ${a}$ con $${f}(${vr}) = \frac{${k}}{${vr}}$.`,
      r`${f}'(${a}) = \lim_{h\to 0}\frac{\dfrac{${k}}{${a}+h} - \dfrac{${k}}{${a}}}{h}`,
    ),
    step(
      r`Combina las dos fracciones del numerador con denominador común $${a}(${a}+h)$.`,
      r`\frac{${k}}{${a}+h} - \frac{${k}}{${a}} = \frac{${k}\cdot ${a} - ${fmt.paren(k)}(${a}+h)}{${a}(${a}+h)} = \frac{${fmt.coef(-k, 'h')}}{${a}(${a}+h)}`,
      { prompt: r`¿Cuánto vale $${k}\cdot ${a} - ${fmt.paren(k)}(${a}+h)$?`, answer: ans.expr(ex.coef(-k, 'h')) },
    ),
    step(
      r`Divide entre $h$ y cancela el factor $h$ (con $h \neq 0$).`,
      r`\frac{1}{h}\cdot\frac{${fmt.coef(-k, 'h')}}{${a}(${a}+h)} = \frac{${-k}}{${a}(${a}+h)}`,
    ),
    step(
      r`Haz $h \to 0$ y simplifica.`,
      r`${f}'(${a}) = \frac{${-k}}{${a}\cdot ${a}} = ${fmt.num(v)}`,
    ),
  ];
  return { steps, v };
}

/** Pasos para `s(t) = k·√t` en `a = m²`. */
function sqrtQuot(k: number, m: number, f: string, vr: string): Quot {
  const a = m * m;
  const v = Frac.of(k, 2 * m);
  const kTex = (body: string): string => fmt.coef(k, body);
  const steps: SolutionStep[] = [
    step(
      r`Escribe el cociente de diferencias en $${vr} = ${a}$. Como $\sqrt{${a}} = ${m}$, en el numerador se puede sacar $${k}$ como factor común.`,
      r`${f}'(${a}) = \lim_{h\to 0}\frac{${fmt.terms([[k, r`\sqrt{${a}+h}`], [-k * m, '']])}}{h} = \lim_{h\to 0}\frac{${kTex(r`\left(\sqrt{${a}+h} - ${m}\right)`)}}{h}`,
    ),
    step(
      r`Evaluar el límite directamente da $\frac{0}{0}$. Multiplica numerador y denominador por el conjugado $\sqrt{${a}+h} + ${m}$ para eliminar la raíz del numerador.`,
      r`\frac{${kTex(r`\left(\sqrt{${a}+h} - ${m}\right)`)}}{h}\cdot\frac{\sqrt{${a}+h} + ${m}}{\sqrt{${a}+h} + ${m}} = \frac{${kTex(r`\left[(${a}+h) - ${a}\right]`)}}{h\left(\sqrt{${a}+h} + ${m}\right)}`,
      { prompt: r`¿Cuánto vale $(${a}+h) - ${a}$?`, answer: ans.expr('h') },
    ),
    step(
      r`El numerador es $${fmt.coef(k, 'h')}$. Cancela $h$ (con $h \neq 0$).`,
      r`\frac{${fmt.coef(k, 'h')}}{h\left(\sqrt{${a}+h} + ${m}\right)} = \frac{${k}}{\sqrt{${a}+h} + ${m}}`,
    ),
    step(
      r`Haz $h \to 0$: ahora el denominador ya no se anula.`,
      r`${f}'(${a}) = \frac{${k}}{\sqrt{${a}} + ${m}} = \frac{${k}}{${2 * m}}${fmt.frac(k, 2 * m) === `\frac{${k}}{${2 * m}}` ? '' : ` = ${fmt.num(v)}`}`,
    ),
  ];
  return { steps, v };
}

/** Respuesta numérica con unidad: entero → `num`, fracción → `frac`. */
function valueAnswer(v: Frac, unit: string) {
  return v.isInt() ? ans.num(v.toNumber(), { unit }) : ans.frac(v, 1, { unit });
}

/* -------------------------------------------------------------------------- */
/*  Contextos de movimiento                                                    */
/* -------------------------------------------------------------------------- */

const OBJECTS = ['una partícula', 'un carrito de control remoto', 'un tren de prueba', 'un dron', 'un robot de limpieza'];
const MOTION_UNITS = [
  { pos: 'metros', time: 'segundos', unit: 'm/s', tex: r`\text{m/s}` },
  { pos: 'kilómetros', time: 'horas', unit: 'km/h', tex: r`\text{km/h}` },
  { pos: 'centímetros', time: 'segundos', unit: 'cm/s', tex: r`\text{cm/s}` },
];

/* -------------------------------------------------------------------------- */
/*  Variante 1: velocidad instantánea por definición                           */
/* -------------------------------------------------------------------------- */

function porDefinicion(rng: Rng, level: Level): Problem {
  let kind: 'quad' | 'proj' | 'cubic' | 'sqrt' = 'quad';
  if (level === 2 && rng.bool(0.4)) kind = 'proj';
  if (level === 3) kind = rng.bool(0.65) ? 'cubic' : 'sqrt';

  const mu = rng.pick(MOTION_UNITS);
  const obj = rng.pick(OBJECTS);

  /* Lanzamiento vertical: altura en metros, y(t) = -5t² + bt + d. */
  if (kind === 'proj') {
    for (let i = 0; i < 100; i++) {
      const b = rng.pick([10, 15, 20, 25, 30]);
      const d = rng.pick([0, 1, 2, 3, 5]);
      const a = rng.int(1, 3);
      const v = -10 * a + b;
      if (v === 0 || -5 * a * a + b * a + d <= 0) continue;
      const y = Poly.of(-5, b, d);
      const { steps, v: vv } = polyQuot(y, a, 'y', 't');
      return {
        variant: 'por-definicion',
        statement: r`Una pelota se lanza hacia arriba y su altura sobre el suelo, en metros, es $y(t) = ${y.toLatex('t')}$, donde $t$ está en segundos. Usa la definición de derivada para calcular su velocidad instantánea en $t = ${a}$ s.`,
        answer: ans.num(v, { unit: 'm/s' }),
        oracle: { kind: 'derivative', f: y.toExpr('t'), var: 't', at: a },
        seconds: 130,
        hints: [
          r`La velocidad instantánea es $y'(${a}) = \lim_{h\to 0}\frac{y(${a}+h) - y(${a})}{h}$.`,
          r`Desarrolla $(${a}+h)^{2}$ antes de restar $y(${a})$; todos los términos del numerador deben llevar $h$.`,
        ],
        solution: [
          ...steps,
          step(
            r`La velocidad es $${fmt.num(vv)}\ \text{m/s}$. ${v > 0 ? 'Es positiva: en ese instante la pelota va **subiendo**.' : 'Es negativa: en ese instante la pelota va **bajando**.'}`,
          ),
        ],
      };
    }
  }

  let s: Poly;
  let a: number;
  if (kind === 'sqrt') {
    const m = rng.int(1, 4);
    let k = rng.intNZ(-6, 6);
    if (Math.abs(k) === 2 * m) k += k > 0 ? 1 : -1;
    a = m * m;
    const { steps, v } = sqrtQuot(k, m, 's', 't');
    const sExpr = `${k}*sqrt(t)`;
    return {
      variant: 'por-definicion',
      statement: r`${capitalize(obj)} se mueve en línea recta y su posición, en ${mu.pos}, es $s(t) = ${fmt.coef(k, r`\sqrt{t}`)}$ para $t \ge 0$, con $t$ en ${mu.time}. Usa la definición de derivada para calcular su velocidad instantánea en $t = ${a}$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: valueAnswer(v, mu.unit),
      oracle: { kind: 'derivative', f: sExpr, var: 't', at: a },
      seconds: 200,
      calc: false,
      hints: [
        r`El numerador tiene una raíz: multiplica numerador y denominador por el conjugado $\sqrt{${a}+h} + \sqrt{${a}}$.`,
        r`Recuerda que $(\sqrt{u} - \sqrt{w})(\sqrt{u} + \sqrt{w}) = u - w$.`,
      ],
      solution: [...steps, step(r`La velocidad instantánea en $t = ${a}$ es $${fmt.num(v)}\ ${mu.tex}$. ${v.sign() > 0 ? 'Es positiva: el objeto avanza en el sentido positivo.' : 'Es negativa: el objeto va en el sentido contrario al positivo.'}`)],
    };
  }

  if (kind === 'cubic') {
    for (let i = 0; i < 100; i++) {
      const c = rng.pick([1, 2, -1]);
      const b = rng.int(-4, 4);
      const e = rng.int(-6, 6);
      const d = rng.int(-5, 5);
      a = rng.int(1, 3);
      const poly = Poly.of(c, b, e, d);
      if (poly.degree !== 3) continue;
      const v = 3 * c * a * a + 2 * b * a + e;
      if (v === 0 || Math.abs(v) > 40) continue;
      if (b === 0 && e === 0) continue;
      s = poly;
      const { steps, v: vv } = polyQuot(s, a, 's', 't');
      return {
        variant: 'por-definicion',
        statement: r`La posición de ${obj} sobre una recta es $s(t) = ${s.toLatex('t')}$ ${mu.pos}, con $t$ en ${mu.time}. Usa la definición de derivada para calcular su velocidad instantánea en $t = ${a}$.`,
        answer: ans.num(v, { unit: mu.unit }),
        oracle: { kind: 'derivative', f: s.toExpr('t'), var: 't', at: a },
        seconds: 220,
        hints: [
          r`Necesitas $s(${a}+h)$: desarrolla $(${a}+h)^{3}$ con cuidado, o hazlo en dos pasos: $(${a}+h)^{2}\cdot(${a}+h)$.`,
          r`Cuando restes $s(${a})$, todos los términos sin $h$ se cancelan; saca $h$ de factor común antes de hacer $h \to 0$.`,
        ],
        solution: [...steps, step(r`La velocidad instantánea en $t = ${a}$ es $${fmt.num(vv)}\ ${mu.tex}$. ${v > 0 ? 'Es positiva: el objeto avanza en el sentido positivo.' : 'Es negativa: el objeto va en el sentido contrario al positivo.'}`)],
      };
    }
  }

  /* Cuadrática (niveles 1 y 2). */
  for (let i = 0; i < 100; i++) {
    let c: number;
    let b: number;
    let d: number;
    if (level === 1) {
      c = rng.pick([1, 2, 3, -1, -2]);
      b = rng.intNZ(-6, 6);
      d = 0;
      a = rng.int(1, 4);
    } else {
      c = rng.intNZ(-4, 4);
      b = rng.int(-8, 8);
      d = rng.intNZ(-6, 6);
      a = rng.int(1, 5);
    }
    const v = 2 * c * a + b;
    if (v === 0) continue;
    s = Poly.of(c, b, d);
    const { steps, v: vv } = polyQuot(s, a, 's', 't');
    return {
      variant: 'por-definicion',
      statement: r`La posición de ${obj} que se mueve en línea recta es $s(t) = ${s.toLatex('t')}$ ${mu.pos}, con $t$ en ${mu.time}. Usa la definición de derivada para calcular su velocidad instantánea en $t = ${a}$.`,
      answer: ans.num(v, { unit: mu.unit }),
      oracle: { kind: 'derivative', f: s.toExpr('t'), var: 't', at: a },
      seconds: level === 1 ? 90 : 130,
      hints: [
        r`La velocidad instantánea es $s'(${a}) = \lim_{h\to 0}\frac{s(${a}+h) - s(${a})}{h}$.`,
        r`Calcula $s(${a}+h)$ sustituyendo $t$ por $${a}+h$ y desarrollando $(${a}+h)^{2}$. Al restar $s(${a})$, todos los términos del numerador deben llevar $h$.`,
      ],
      solution: [...steps, step(r`La velocidad instantánea en $t = ${a}$ es $${fmt.num(vv)}\ ${mu.tex}$. ${v > 0 ? 'Es positiva: el objeto avanza en el sentido positivo.' : 'Es negativa: el objeto va en el sentido contrario al positivo.'}`)],
    };
  }
  throw new Error('velocidad/por-definicion: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Contextos de razón de cambio                                               */
/* -------------------------------------------------------------------------- */

interface RateCtx {
  id: string;
  f: string;
  v: string;
  /** Predicado: «el volumen de agua … de un tanque $t$ minutos después …». */
  desc: string;
  /** Cantidad con artículo, para frases cortas. */
  qty: string;
  plural?: boolean;
  U: string;
  Us: string;
  T: string;
  Tp: string;
  unit: string;
  unitTex: string;
  when: (a: number) => string;
  forms: ('quad' | 'recip' | 'sqrt')[];
}

const RATE_CTX: RateCtx[] = [
  {
    id: 'tanque', f: 'V', v: 't',
    desc: r`el volumen de agua (en litros) de un tanque $t$ minutos después de abrir la llave`,
    qty: 'el volumen de agua', U: 'litros', Us: 'litro', T: 'minuto', Tp: 'minutos',
    unit: 'L/min', unitTex: r`\text{L/min}`,
    when: (a) => r`$t = ${a}$ ${a === 1 ? 'minuto' : 'minutos'}`, forms: ['quad'],
  },
  {
    id: 'cultivo', f: 'P', v: 't',
    desc: r`la población (en miles) de un cultivo de bacterias $t$ horas después de iniciarlo`,
    qty: 'la población', U: 'miles de bacterias', Us: 'millar de bacterias', T: 'hora', Tp: 'horas',
    unit: 'miles/h', unitTex: r`\text{miles/h}`,
    when: (a) => r`$t = ${a}$ ${a === 1 ? 'hora' : 'horas'}`, forms: ['quad'],
  },
  {
    id: 'sopa', f: 'C', v: 't',
    desc: r`la temperatura (en grados Celsius) de una sopa $t$ minutos después de servirla`,
    qty: 'la temperatura', U: 'grados Celsius', Us: 'grado Celsius', T: 'minuto', Tp: 'minutos',
    unit: '°C/min', unitTex: r`{}^{\circ}\text{C/min}`,
    when: (a) => r`$t = ${a}$ ${a === 1 ? 'minuto' : 'minutos'}`, forms: ['quad'],
  },
  {
    id: 'costo', f: 'C', v: 'q',
    desc: r`el costo (en pesos) de producir $q$ piezas`,
    qty: 'el costo', U: 'pesos', Us: 'peso', T: 'pieza', Tp: 'piezas',
    unit: 'pesos/pieza', unitTex: r`\text{pesos/pieza}`,
    when: (a) => r`$q = ${a}$ ${a === 1 ? 'pieza' : 'piezas'}`, forms: ['quad'],
  },
  {
    id: 'concentracion', f: 'C', v: 't',
    desc: r`la concentración (en miligramos por litro) de un medicamento en la sangre $t$ horas después de tomarlo`,
    qty: 'la concentración', U: 'miligramos por litro', Us: 'miligramo por litro', T: 'hora', Tp: 'horas',
    unit: 'mg/L por hora', unitTex: r`\text{mg/L por hora}`,
    when: (a) => r`$t = ${a}$ ${a === 1 ? 'hora' : 'horas'}`, forms: ['recip'],
  },
  {
    id: 'ventas', f: 'V', v: 't', plural: true,
    desc: r`las ventas acumuladas (en miles de pesos) de una tienda $t$ meses después de abrir`,
    qty: 'las ventas acumuladas', U: 'miles de pesos', Us: 'millar de pesos', T: 'mes', Tp: 'meses',
    unit: 'miles de pesos/mes', unitTex: r`\text{miles de pesos/mes}`,
    when: (a) => r`$t = ${a}$ ${a === 1 ? 'mes' : 'meses'}`, forms: ['sqrt'],
  },
];

const ctxOf = (rng: Rng, form: 'quad' | 'recip' | 'sqrt'): RateCtx => rng.pick(RATE_CTX.filter((c) => c.forms.includes(form)));

/* -------------------------------------------------------------------------- */
/*  Variante 2: razón de cambio en un contexto (valor, unidades y tendencia)   */
/* -------------------------------------------------------------------------- */

function razonContexto(rng: Rng, level: Level): Problem {
  const form: 'quad' | 'recip' | 'sqrt' = level === 3 ? rng.pick(['recip', 'sqrt'] as const) : 'quad';
  const ctx = ctxOf(rng, form);
  const { f, v: vr } = ctx;
  let steps: SolutionStep[];
  let v: Frac;
  let fx: string;
  let oracleF: string;
  let a: number;

  if (form === 'quad') {
    let poly = Poly.of(1, 0, 0);
    a = 1;
    for (let i = 0; i < 100; i++) {
      const c = level === 1 ? rng.pick([1, 2, 3, -1]) : rng.intNZ(-4, 4);
      const b = level === 1 ? rng.intNZ(-5, 8) : rng.int(-8, 10);
      const d = level === 1 ? 0 : rng.int(1, 12);
      a = rng.int(1, level === 1 ? 4 : 5);
      const vq = 2 * c * a + b;
      if (vq === 0) continue;
      // Cantidades físicas: valor positivo en a y, para el costo, razón positiva.
      if (c * a * a + b * a + d <= 0) continue;
      if (ctx.id === 'costo' && vq < 0) continue;
      poly = Poly.of(c, b, d);
      break;
    }
    const q = polyQuot(poly, a, f, vr);
    steps = q.steps;
    v = q.v;
    fx = poly.toLatex(vr);
    oracleF = poly.toExpr(vr);
  } else if (form === 'recip') {
    const k = rng.int(2, 9) * 2;
    a = rng.int(2, 5);
    const q = recipQuot(k, a, f, vr);
    steps = q.steps;
    v = q.v;
    fx = r`\frac{${k}}{${vr}}`;
    oracleF = `${k}/${vr}`;
  } else {
    const m = rng.int(1, 4);
    let k = rng.int(2, 6);
    if (k === 2 * m) k += 1;
    a = m * m;
    const q = sqrtQuot(k, m, f, vr);
    steps = q.steps;
    v = q.v;
    fx = fmt.coef(k, r`\sqrt{${vr}}`);
    oracleF = `${k}*sqrt(${vr})`;
  }

  const rising = v.sign() > 0;
  const qty = ctx.qty;
  const est = ctx.plural ? 'están' : 'está';
  const intro =
    form === 'quad'
      ? r`Se sabe que $${f}(${vr}) = ${fx}$ ${ctx.plural ? 'son' : 'es'} ${ctx.desc}.`
      : r`Se sabe que $${f}(${vr}) = ${fx}$ ${ctx.plural ? 'son' : 'es'} ${ctx.desc}${form === 'recip' ? ' (con $t > 0$)' : ''}.`;
  const rateLabel = r`Razón de cambio en ${ctx.when(a)}`;
  const trendLabel = `En ese momento, ${qty} ${est}`;
  const answer = ans.multi([
    [rateLabel, valueAnswer(v, ctx.unit)],
    [trendLabel, ans.choice(['aumentando', 'disminuyendo', 'sin cambiar'], rising ? 0 : 1, { fixedOrder: true })],
  ]);
  return {
    variant: 'razon-contexto',
    statement: r`${intro} Usa la definición de derivada para calcular la razón de cambio instantánea en ${ctx.when(a)} e indica si ${qty} ${est} aumentando o disminuyendo en ese momento.${v.isInt() ? '' : ' Escribe la razón como fracción simplificada.'}`,
    answer,
    oracle: { kind: 'derivative', f: oracleF, var: vr, at: a, part: 0 },
    seconds: level === 1 ? 110 : level === 2 ? 150 : 220,
    hints: [
      r`La razón de cambio instantánea es $${f}'(${a}) = \lim_{h\to 0}\frac{${f}(${a}+h) - ${f}(${a})}{h}$.`,
      r`El signo de $${f}'(${a})$ dice si ${qty} ${est} aumentando (positivo) o disminuyendo (negativo). Las unidades son las de $${f}$ entre las de $${vr}$.`,
    ],
    solution: [
      ...steps,
      step(
        r`La razón de cambio es $${fmt.num(v)}\ ${ctx.unitTex}$ (unidades de $${f}$ entre unidades de $${vr}$). Como es ${rising ? 'positiva' : 'negativa'}, ${qty} ${est} ${rising ? 'aumentando' : 'disminuyendo'} en ${ctx.when(a)}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: de velocidades promedio a la instantánea (tabla)               */
/* -------------------------------------------------------------------------- */

function tablaPromedios(rng: Rng, level: Level): Problem {
  const forward = level === 1 ? true : rng.bool();
  const mu = rng.pick(MOTION_UNITS);
  for (let i = 0; i < 200; i++) {
    const c = level === 3 ? rng.pick([Frac.of(1, 2), Frac.of(-1, 2), Frac.of(3, 2), Frac.of(-3, 2)]) : Frac.of(level === 1 ? rng.pick([1, 2, 3]) : rng.intNZ(-4, 4));
    const b = rng.int(-6, 8);
    const d = rng.int(0, 5);
    const a = rng.int(2, 5);
    // v = 2ca + b
    const v = c.mul(2 * a).add(b);
    if (v.isZero() || !v.isInt()) continue;
    const s = Poly.of(c, b, d);
    const hs = [1, 0.1, 0.01, 0.001];
    const sign = forward ? 1 : -1;
    const avg = (h: number): number => roundTo(v.toNumber() + sign * c.toNumber() * h, 6);
    const rows = hs.map((h) => {
      const interval = forward
        ? r`$[${a},\ ${fmt.num(roundTo(a + h, 3))}]$`
        : r`$[${fmt.num(roundTo(a - h, 3))},\ ${a}]$`;
      return [r`$${fmt.num(h)}$`, interval, r`$${fmt.num(avg(h))}$`];
    });
    rows.push([r`$h \to 0$`, forward ? r`$[${a},\ ${a}+h]$` : r`$[${a}-h,\ ${a}]$`, r`$\to\ ?$`]);
    const tbl = table({
      headers: [r`$h$ (${mu.time})`, r`Intervalo de tiempo`, r`Velocidad promedio (${mu.unit})`],
      rows,
      alt: `Tabla con cuatro intervalos de tiempo cada vez más cortos ${forward ? 'que empiezan' : 'que terminan'} en t igual a ${a}, y la velocidad promedio del objeto en cada uno.`,
    });
    const last = avg(0.001);
    const qTex = forward ? fmt.terms([[v, ''], [c, 'h']]) : fmt.terms([[v, ''], [c.neg(), 'h']]);
    return {
      variant: 'tabla-promedios',
      statement: r`Un objeto se mueve en línea recta. La tabla muestra su velocidad promedio en intervalos de tiempo (en ${mu.time}) cada vez más cortos ${forward ? 'que empiezan' : 'que terminan'} en $t = ${a}$. ¿Cuál es su velocidad instantánea en $t = ${a}$?`,
      figure: tbl,
      answer: ans.num(v.toNumber(), { unit: mu.unit }),
      oracle: { kind: 'derivative', f: s.toExpr('t'), var: 't', at: a },
      seconds: 60,
      hints: [
        r`La velocidad instantánea es el número al que se acercan las velocidades promedio cuando $h$ se hace cada vez más pequeño.`,
        r`Mira cómo cambian los valores de la última columna al bajar por la tabla: ¿se estabilizan en algún número?`,
      ],
      solution: [
        step(
          r`Cada fila es una velocidad promedio: el cambio de posición entre el cambio de tiempo en un intervalo ${forward ? `de $${a}$ a $${a}+h$` : `de $${a}-h$ a $${a}$`}. Al bajar por la tabla, el intervalo se acorta.`,
        ),
        step(
          r`Observa la columna de velocidades: los valores se acercan cada vez más a un mismo número y la última fila ya casi lo alcanza.`,
          undefined,
          { prompt: r`¿Cuál es la velocidad promedio de la última fila (el intervalo más corto)?`, answer: ans.num(last) },
        ),
        step(
          r`Ese número es el límite de las velocidades promedio, o sea, la velocidad instantánea. (En esta tabla el cociente de diferencias vale exactamente la expresión de abajo, que tiende a $${fmt.num(v)}$ cuando $h \to 0$.)`,
          r`\frac{s(${forward ? `${a}+h` : `${a}`}) - s(${forward ? `${a}` : `${a}-h`})}{h} = ${qTex} \;\longrightarrow\; ${fmt.num(v)}`,
        ),
        step(r`La velocidad instantánea en $t = ${a}$ es $${fmt.num(v)}\ \text{${mu.unit}}$.`),
      ],
    };
  }
  throw new Error('velocidad/tabla-promedios: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar la derivada (unidades y significado)               */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(RATE_CTX);
  const { f, v: vr } = ctx;
  const mode: 'unidades' | 'significado' = level === 1 ? 'unidades' : level === 2 ? (rng.bool() ? 'unidades' : 'significado') : 'significado';

  if (mode === 'unidades') {
    const correct = `${ctx.U} por ${ctx.T}`;
    const options = [correct, `${ctx.Tp} por ${ctx.Us}`, `${ctx.U}`, `${ctx.U} · ${ctx.T}`];
    return {
      variant: 'interpretar',
      statement: r`Sea $${f}(${vr})$ ${ctx.desc}. ¿En qué unidades se mide la derivada $${f}'(${vr})$?`,
      answer: ans.choice(options, 0),
      seconds: 40,
      hints: [r`La derivada es un cociente: cambio de $${f}$ entre cambio de $${vr}$. Sus unidades son las del numerador entre las del denominador.`],
      solution: [
        step(r`La derivada es el límite de un cociente de diferencias: un cambio de $${f}$ dividido entre un cambio de $${vr}$.`, r`${f}'(${vr}) = \lim_{h\to 0}\frac{${f}(${vr}+h) - ${f}(${vr})}{h}`),
        step(r`El numerador se mide en ${ctx.U} y el denominador en ${ctx.Tp}. Las unidades de la derivada son «${ctx.U} por ${ctx.T}», que es una **razón** (no la cantidad misma, ni un producto).`),
      ],
    };
  }

  const k = ctx.id === 'costo' ? rng.int(1, 9) : rng.intNZ(-9, 9);
  const a = rng.int(2, 8);
  const rising = k > 0;
  const unit = (x: number): string => (Math.abs(x) === 1 ? ctx.Us : ctx.U);
  const est = ctx.plural ? 'están' : 'está';
  const dir = (up: boolean): string => (up ? 'aumentando' : 'disminuyendo');
  const when = ctx.when(a);
  const kk = Math.abs(k);
  const vale = ctx.plural ? 'valen' : 'vale';
  const cambio = ctx.plural ? 'cambiaron' : 'cambió';
  const correct = r`En ${when}, ${ctx.qty} ${est} ${dir(rising)} a razón de $${kk}$ ${unit(kk)} por ${ctx.T}.`;
  const options = [
    correct,
    r`En ${when}, ${ctx.qty} ${vale} $${k}$ ${unit(k)}.`,
    r`Entre el inicio y ${when}, ${ctx.qty} ${cambio} en total $${kk}$ ${unit(kk)}.`,
    r`En ${when}, ${ctx.qty} ${est} ${dir(!rising)} a razón de $${kk}$ ${unit(kk)} por ${ctx.T}.`,
  ];
  return {
    variant: 'interpretar',
    statement: r`Sea $${f}(${vr})$ ${ctx.desc}. Se sabe que $${f}'(${a}) = ${k}$. ¿Qué significa este resultado?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`$${f}'(${a})$ no es el valor de $${f}$ ni su cambio total: es la **razón** a la que cambia $${f}$ justo en $${vr} = ${a}$.`,
      r`El signo de la derivada indica si la cantidad aumenta (positivo) o disminuye (negativo).`,
    ],
    solution: [
      step(r`La derivada en un punto es una razón de cambio instantánea: cuánto cambia la cantidad (medida en ${ctx.U}) por cada ${ctx.T}, justo en ${when}.`),
      step(
        r`El valor es $${k}$, ${rising ? 'positivo' : 'negativo'}: ${ctx.qty} ${est} ${dir(rising)}. Su magnitud es $${kk}$, así que cambia a razón de $${kk}$ ${unit(kk)} por ${ctx.T}.`,
        r`${f}'(${a}) = ${k}\ \text{${unit(k)} por ${ctx.T}}`,
      ),
      step(r`Las otras opciones confunden la derivada con el valor de $${f}$, con un cambio total acumulado o con el sentido contrario.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivada/velocidad',

  lesson: {
    intro: r`La **velocidad instantánea** es lo que marca el velocímetro en un momento exacto: la rapidez con que cambia la posición justo en ese instante. Se obtiene como el límite de las velocidades promedio en intervalos cada vez más cortos, y ese límite es la derivada $s'(a)$. Lo mismo vale para cualquier cantidad que cambia (volumen, temperatura, costo): $f'(a)$ es su **razón de cambio instantánea**, y se mide en unidades de $f$ por unidad de la variable.`,

    visual: {
      text: r`La curva \azul{azul} es la posición $s(t)$ de un objeto. Cada recta \naranja{naranja} une el punto $P$, en $t = 1$, con otro punto de la curva: su pendiente es una **velocidad promedio** (cambio de posición entre cambio de tiempo). Mientras el segundo punto se acerca a $P$, la recta gira y se acomoda hasta la recta \verde{verde}, la tangente, cuya pendiente es la **velocidad instantánea**:

$$\verde{v(1)} = \lim_{h\to 0}\frac{\naranja{s(1+h) - s(1)}}{h} = 2\ \text{m/s}$$

La tabla muestra esos promedios para intervalos cada vez más cortos: se acercan al número $2$ sin dejar de ser promedios.`,
      figures: [
        {
          figure: graph({
            x: [0, 4],
            y: [0, 10],
            fns: [
              { expr: 'x^2', color: 'azul', label: r`s(t)` },
              { expr: '1 + 4*(x - 1)', color: 'naranja' },
              { expr: '1 + 3*(x - 1)', color: 'naranja' },
              { expr: '1 + 2*(x - 1)', color: 'verde', label: r`\text{tangente}` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`P` },
              { x: 2, y: 4, color: 'rojo' },
              { x: 3, y: 9, color: 'rojo' },
            ],
            xLabel: r`t\ (\text{s})`,
            yLabel: r`s\ (\text{m})`,
            alt: 'Curva azul que sube, la posición. Desde el punto P, en tiempo uno, salen dos rectas naranjas que cortan la curva en tiempo dos y en tiempo tres, y una recta verde que solo toca la curva en P. La verde es la menos inclinada.',
          }),
          caption: r`Pendientes \naranja{3} y \naranja{4} (promedios) frente a \verde{2} (instantánea): al acercar el segundo punto, la naranja se parece cada vez más a la verde.`,
        },
        {
          figure: table({
            headers: [r`$h$ (s)`, r`Intervalo`, r`Velocidad promedio (m/s)`],
            rows: [
              [r`$1$`, r`$[1,\ 2]$`, r`$3$`],
              [r`$0.5$`, r`$[1,\ 1.5]$`, r`$2.5$`],
              [r`$0.1$`, r`$[1,\ 1.1]$`, r`$2.1$`],
              [r`$0.01$`, r`$[1,\ 1.01]$`, r`$2.01$`],
              [r`$h \to 0$`, r`$\to 1$`, r`$\to 2$`],
            ],
            alt: 'Tabla de velocidades promedio de la posición t al cuadrado, desde t igual a uno hasta uno más h. Con h igual a uno vale tres, con medio vale dos y medio, con una décima vale dos punto uno y con una centésima dos punto cero uno. Se acercan a dos.',
          }),
          caption: r`Para $s(t) = t^{2}$ el promedio vale $2 + h$: se acerca a $2$ cuando $h \to 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en el velocímetro de un auto. No te dice qué tan rápido fuiste en todo el viaje; te dice qué tan rápido vas justo ahora. Eso es la velocidad instantánea. ' +
        'Para calcularla empiezas con algo que sí sabes medir: la velocidad promedio, que es cuánto cambió la posición dividido entre cuánto tiempo pasó. ' +
        'Luego haces ese intervalo de tiempo cada vez más corto, un segundo, una décima, una centésima, y miras a qué número se acercan los promedios. ' +
        'Ese número es la velocidad instantánea, y es la derivada de la posición. ' +
        'Fíjate siempre en las unidades. Si la posición está en metros y el tiempo en segundos, la derivada está en metros por segundo. ' +
        'Si te sale negativa, el objeto se mueve en sentido contrario al que llamaste positivo; no quiere decir que vaya más lento. ' +
        'Y la idea sirve para cualquier cantidad que cambia: litros por minuto, pesos por pieza, grados por hora. Siempre es una razón.',
      mnemonic: 'Derivada es velocidad del cambio: unidades de arriba entre unidades de abajo.',
      selfTalk: 'Explica en voz alta la diferencia entre la velocidad promedio y la velocidad instantánea, y di qué unidades tiene la derivada si la función está en litros y la variable en minutos.',
    },

    reading: {
      text: r`**Definición.** Si $s(t)$ es la posición de un objeto sobre una recta en el instante $t$, su **velocidad instantánea** en $t = a$ es

$$v(a) = s'(a) = \lim_{h\to 0}\frac{s(a+h) - s(a)}{h},$$

siempre que el límite exista. El cociente es la **velocidad promedio** entre $a$ y $a+h$. En general, si $f$ es una cantidad que depende de $x$, su **razón de cambio instantánea** en $x = a$ es $f'(a)$.

**Procedimiento.**

1. Escribe el cociente de diferencias con la función dada y el valor $a$.
2. Calcula $f(a+h)$ sustituyendo y desarrollando, y calcula $f(a)$.
3. Resta, simplifica y cancela el factor $h$ del numerador.
4. Haz $h \to 0$.
5. Escribe el resultado con sus unidades.

**Notas.**

- **Unidades:** $f'(a)$ se mide en (unidades de $f$) por (unidades de $x$): metros por segundo, litros por minuto, pesos por pieza.
- **Signo:** $f'(a) > 0$ indica que $f$ aumenta en $a$; $f'(a) < 0$, que disminuye. En un movimiento el signo da el sentido; la **rapidez** es $|v|$.
- $f'(a)$ no es el valor $f(a)$ ni el cambio total de $f$: es una razón.`,
      terms: [
        { term: 'Velocidad promedio', def: r`Cambio de posición entre cambio de tiempo en un intervalo: $\frac{s(a+h) - s(a)}{h}$.` },
        { term: 'Velocidad instantánea', def: r`Límite de las velocidades promedio cuando el intervalo se acorta: $s'(a)$.` },
        { term: 'Razón de cambio instantánea', def: r`La derivada $f'(a)$ de cualquier cantidad $f$: qué tan rápido cambia $f$ justo en $x = a$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para elegir el instante y el deslizador $h$ para elegir cuánto tiempo después tomas el segundo punto. **Predice** antes de mover: si reduces $h$, ¿la recta \naranja{naranja} se parecerá más a la \verde{verde}? Lleva $h$ hasta $0.1$ y compara las dos lecturas. Después cambia $a$ y completa: en esta posición, la velocidad instantánea en $t = a$ es ____ veces $a$. ¿Qué pasa con la velocidad promedio cuando $h$ es grande? ¿Y con la instantánea?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 2.5, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: 0.1, max: 2, step: 0.1, value: 1.5 },
        ],
        graph: graph({
          x: [0, 5],
          y: [0, 22],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: 'a^2 + (2*a + h)*(x - a)', color: 'naranja' },
            { expr: 'a^2 + 2*a*(x - a)', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'a', y: 'a^2', color: 'rojo' },
            { x: 'a + h', y: '(a + h)^2', color: 'rojo' },
          ],
          xLabel: r`t\ (\text{s})`,
          yLabel: r`s\ (\text{m})`,
          alt: 'Curva azul de la posición, dos puntos rojos sobre ella, una recta naranja que pasa por ambos (la velocidad promedio) y una recta verde punteada que toca la curva solo en el primer punto (la velocidad instantánea).',
        }),
        readouts: [
          { label: r`Velocidad promedio entre $t = a$ y $t = a + h$ (m/s)`, expr: '2*a + h', decimals: 2 },
          { label: r`Velocidad instantánea en $t = a$ (m/s)`, expr: '2*a', decimals: 2 },
        ],
        prompt: r`La pendiente de la recta \naranja{naranja} es la velocidad promedio y la de la \verde{verde} es la instantánea. Haz $h$ cada vez más pequeño y observa qué le pasa a la primera.`,
      },
    },

    formulas: [
      r`v(a) = s'(a) = \lim_{h\to 0}\frac{s(a+h) - s(a)}{h}`,
      r`\text{unidades de } f' = \frac{\text{unidades de } f}{\text{unidades de } x}`,
      r`\text{rapidez} = |v|`,
    ],

    mistakes: [
      {
        wrong: r`Con $s(t) = t^{2} + 3t$: $v(2) = \dfrac{s(2)}{2} = \dfrac{10}{2} = 5$`,
        right: r`$v(2) = \lim_{h\to 0}\dfrac{s(2+h) - s(2)}{h} = 7$`,
        why: r`Dividir la posición entre el tiempo da la velocidad promedio desde el inicio, no la velocidad en ese instante. La instantánea requiere el límite del cociente de diferencias.`,
      },
      {
        wrong: r`«$v = -3\ \text{m/s}$ significa que el objeto va más lento».`,
        right: r`«$v = -3\ \text{m/s}$ significa que se mueve en el sentido negativo, con rapidez $3\ \text{m/s}$».`,
        why: r`El signo es el sentido del movimiento, no la rapidez. La rapidez es el valor absoluto $|v|$.`,
      },
      {
        wrong: r`«La temperatura cambia a $5\ ^{\circ}\text{C}$ cuando $t = 3$».`,
        right: r`«La temperatura cambia a razón de $5\ ^{\circ}\text{C}$ por minuto cuando $t = 3$».`,
        why: r`Una derivada es una razón: lleva unidades de $f$ entre unidades de $x$. Sin el «por minuto» parece un valor de la temperatura, no un cambio.`,
      },
    ],

    realWorld: r`El velocímetro de un auto muestra la derivada de la posición respecto al tiempo. En economía, la derivada del costo respecto a la cantidad producida es el costo marginal: cuántos pesos más cuesta fabricar una pieza adicional.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'razon-contexto':
        return razonContexto(rng, level);
      case 'tabla-promedios':
        return tablaPromedios(rng, level);
      case 'interpretar':
        return interpretar(rng, level);
      default:
        return porDefinicion(rng, level);
    }
  },
});
