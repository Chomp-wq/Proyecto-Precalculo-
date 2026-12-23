/**
 * Teorema del cambio neto: desplazamiento, distancia total y otros cambios netos a partir de una razón de cambio.
 * (Integrandos polinomiales; el cálculo de la integral definida ya se vio en «TFC parte 2».)
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { P, antiTex, barTex, cTex, cParen, definite, evalAnti, fr, intTex, termsEx, termsTex, T, type Term } from './_integral-definida-b';

const VARIANTS = ['desplazamiento', 'distancia-total', 'razon-cambio', 'interpretar'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Términos x^k (k ≥ 0) de un polinomio, de mayor a menor grado. */
function polyTerms(p: Poly): Term[] {
  const out: Term[] = [];
  for (let k = p.degree; k >= 0; k--) if (!p.coef(k).isZero()) out.push(T.pow(p.coef(k), k));
  return out;
}

interface Motion {
  obj: string;
  vUnit: string;
  tName: string;
  tUnit: string;
  sUnit: string;
  sName: string;
  aUnit: string;
}

const MOTIONS: Motion[] = [
  { obj: 'Un dron', vUnit: 'metros por segundo', tName: 'segundos', tUnit: 's', sUnit: 'm', sName: 'metros', aUnit: 'metros por segundo al cuadrado' },
  { obj: 'Una partícula', vUnit: 'centímetros por segundo', tName: 'segundos', tUnit: 's', sUnit: 'cm', sName: 'centímetros', aUnit: 'centímetros por segundo al cuadrado' },
  { obj: 'Un tren', vUnit: 'kilómetros por hora', tName: 'horas', tUnit: 'h', sUnit: 'km', sName: 'kilómetros', aUnit: 'kilómetros por hora al cuadrado' },
  { obj: 'Un robot', vUnit: 'metros por minuto', tName: 'minutos', tUnit: 'min', sUnit: 'm', sName: 'metros', aUnit: 'metros por minuto al cuadrado' },
];

/** Verifica que un polinomio no cambie de signo en [a, b] (muestreo exacto en enteros y medios). */
function nonNegative(p: Poly, a: number, b: number): boolean {
  for (let t = a; t <= b + 1e-9; t += 0.5) if (p.eval(Frac.from(t)).sign() < 0) return false;
  return true;
}

const randCoef = (rng: Rng, level: Level): Frac =>
  level === 3 ? rng.pick([fr(1, 2), fr(-1, 2), fr(3, 2), fr(-3, 2), fr(2), fr(-2), fr(3), fr(1), fr(-1), fr(5, 2)]) : fr(rng.intNZ(-5, 5));

/* -------------------------------------------------------------------------- */
/*  Variante 1: desplazamiento (de v) o cambio de velocidad (de a)             */
/* -------------------------------------------------------------------------- */

function desplazamiento(rng: Rng, level: Level): Problem {
  const m = rng.pick(MOTIONS);
  const accel = level >= 2 && rng.bool(0.35);
  for (let i = 0; i < 300; i++) {
    let p: Poly;
    let a: number;
    let b: number;
    if (level === 1) {
      p = Poly.of(rng.int(1, 4), rng.int(1, 8)); // positiva
      a = 0;
      b = rng.int(2, 5);
    } else if (level === 2) {
      p = Poly.of(rng.intNZ(-3, 3), rng.intNZ(-6, 6), rng.intNZ(-8, 8));
      a = rng.int(0, 2);
      b = a + rng.int(2, 4);
    } else {
      p = Poly.of(randCoef(rng, 3), randCoef(rng, 3), randCoef(rng, 3), randCoef(rng, 3));
      a = rng.int(0, 2);
      b = a + rng.int(2, 3);
    }
    if (p.degree < 1) continue;
    const terms = polyTerms(p);
    const val = definite(terms, P(a), P(b));
    if (val.rat.isZero() || Math.abs(val.rat.toNumber()) > 400) continue;
    if (level === 3 && val.rat.isInt()) continue;
    return buildMotion(rng, { m, terms, a, b, accel, level, val: val.rat });
  }
  throw new Error('desplazamiento: sin ejercicio válido');
}

function buildMotion(rng: Rng, o: { m: Motion; terms: Term[]; a: number; b: number; accel: boolean; level: Level; val: Frac }): Problem {
  const { m, terms, a, b, accel, val } = o;
  const f = accel ? 'a' : 'v';
  const unitF = accel ? m.aUnit : m.vUnit;
  const unitAns = accel ? `${m.sUnit}/${m.tUnit}` : m.sUnit;
  const I = intTex(String(a), String(b), termsTex(terms, 't'), terms.length > 1, 't');
  const F = antiTex(terms, 't');
  const Fa = evalAnti(terms, P(a));
  const Fb = evalAnti(terms, P(b));
  const interval = `$t = ${a}$ y $t = ${b}$ ${m.tName}`;
  const statement = accel
    ? r`${m.obj} acelera sobre una recta con aceleración $a(t) = ${termsTex(terms, 't')}$ ${unitF} (con $t$ en ${m.tName}). ¿Cuánto cambia su velocidad entre ${interval}? Si disminuye, escribe un número negativo.`
    : r`${m.obj} se mueve sobre una recta con velocidad $v(t) = ${termsTex(terms, 't')}$ ${unitF} (con $t$ en ${m.tName}; positiva significa hacia la derecha). ¿Cuál es su desplazamiento entre ${interval}? Si termina a la izquierda de donde empezó, escribe un número negativo.`;
  const lhs = accel ? r`v(${b}) - v(${a})` : r`s(${b}) - s(${a})`;
  const meaning = accel
    ? r`La velocidad ${val.sign() > 0 ? 'aumentó' : 'disminuyó'} en $${fmt.num(val.abs())}$ ${m.sUnit}/${m.tUnit}.`
    : val.sign() > 0
      ? r`Terminó a $${fmt.num(val)}$ ${m.sUnit} a la derecha del punto de partida (el desplazamiento es neto, no es lo mismo que la distancia recorrida).`
      : r`Terminó a $${fmt.num(val.abs())}$ ${m.sUnit} a la izquierda del punto de partida (el desplazamiento es neto, no es lo mismo que la distancia recorrida).`;
  return {
    variant: 'desplazamiento',
    statement,
    answer: ans.frac(val, 1, { unit: unitAns }),
    oracle: { kind: 'integral', f: termsEx(terms, 't'), var: 't', a, b },
    seconds: o.level === 1 ? 70 : o.level === 2 ? 110 : 150,
    hints: [
      accel
        ? r`El cambio neto de una cantidad es la integral de su razón de cambio: como $a(t) = v'(t)$, el cambio de velocidad es $\int_{${a}}^{${b}} a(t)\,\dd t$.`
        : r`El cambio neto de la posición es la integral de su razón de cambio: como $v(t) = s'(t)$, el desplazamiento es $\int_{${a}}^{${b}} v(t)\,\dd t$.`,
      r`Encuentra una antiderivada de $${f}(t)$ y calcula $F(${b}) - F(${a})$. Puedes dejar fuera la constante.`,
    ],
    solution: [
      step(
        accel
          ? r`Como $a(t) = v'(t)$, el teorema del cambio neto dice que el cambio de velocidad es la integral de la aceleración.`
          : r`Como $v(t) = s'(t)$, el teorema del cambio neto dice que el desplazamiento es la integral de la velocidad (con signo).`,
        r`${lhs} = ${I}`,
      ),
      step(r`Encuentra una antiderivada de $${f}(t)$ término a término.`, r`F(t) = ${F}`, {
        prompt: r`Si $F$ es la antiderivada (sin constante) de $${termsTex(terms, 't')}$, ¿cuánto vale $F(${b})$?`,
        answer: ans.frac(Fb.rat, 1),
      }),
      step(r`Evalúa en los límites y resta: superior menos inferior.`, r`${I} = ${barTex(F, String(a), String(b))} = ${cTex(Fb)} - ${cParen(Fa)} = ${fmt.num(val)}`),
      step(r`Interpreta el resultado con sus unidades. ${meaning}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: desplazamiento y distancia total                               */
/* -------------------------------------------------------------------------- */

function distanciaTotal(rng: Rng, level: Level): Problem {
  const m = rng.pick(MOTIONS);
  for (let i = 0; i < 300; i++) {
    let v: Poly;
    let roots: number[];
    let a: number;
    let b: number;
    if (level === 1) {
      const r1 = rng.int(1, 4);
      roots = [r1];
      v = Poly.fromRoots(roots, rng.pick([1, 2, 3, -1, -2]));
      a = 0;
      b = r1 + rng.int(1, 3);
    } else if (level === 2) {
      const r1 = rng.int(1, 3);
      const r2 = r1 + rng.int(1, 3);
      roots = [r1, r2];
      v = Poly.fromRoots(roots, rng.pick([1, 2, -1, -2, 3]));
      a = 0;
      b = r2 + rng.int(0, 2);
      if (b === r2 && rng.bool()) b = r2 + 1;
    } else {
      const r1 = rng.int(1, 3);
      const r2 = r1 + rng.int(1, 3);
      roots = [r1, r2];
      v = Poly.fromRoots(roots, rng.pick([fr(1, 2), fr(-1, 2), fr(3, 2), fr(-3, 2), fr(1, 3), fr(-1, 3), fr(2), fr(-2)]));
      a = rng.pick([0, 0, 1]);
      b = r2 + rng.int(1, 2);
    }
    if (a >= roots[0]!) continue;
    const inside = roots.filter((rt) => rt > a && rt < b);
    if (inside.length === 0 || b > 8) continue;
    const terms = polyTerms(v);
    const F = v.integ();
    const pts = [a, ...inside, b];
    const pieces: Frac[] = [];
    for (let k = 0; k < pts.length - 1; k++) pieces.push(F.eval(pts[k + 1]!).sub(F.eval(pts[k]!)));
    const disp = pieces.reduce((s, x) => s.add(x), Frac.ZERO);
    const dist = pieces.reduce((s, x) => s.add(x.abs()), Frac.ZERO);
    if (disp.isZero() || dist.equals(disp.abs()) || dist.toNumber() > 200) continue;
    if (level === 3 && pieces.every((x) => x.isInt())) continue;
    // Signos de cada tramo (en el punto medio).
    const signs = pieces.map((_, k) => v.eval(Frac.of(pts[k]! + pts[k + 1]!, 2)).sign());
    const rangeTex = (k: number): string => `(${pts[k]}, ${pts[k + 1]})`;
    const signText = signs.map((sg, k) => r`$v ${sg > 0 ? '>' : '<'} 0$ en $${rangeTex(k)}$`).join('; ');
    const I = (x: number, y: number): string => intTex(String(x), String(y), termsTex(terms, 't'), terms.length > 1, 't');
    const factored = fmt.coef(v.lead, roots.map((rt) => r`\left(${fmt.linear(1, -rt, 't')}\right)`).join(''));
    const interval = `$t = ${a}$ y $t = ${b}$ ${m.tName}`;
    return {
      variant: 'distancia-total',
      statement: r`${m.obj} se mueve sobre una recta con velocidad $v(t) = ${termsTex(terms, 't')}$ ${m.vUnit} (con $t$ en ${m.tName}). Entre ${interval}, calcula su desplazamiento neto y la distancia total que recorre (en ${m.sName}).`,
      answer: ans.multi([
        [r`Desplazamiento`, ans.frac(disp, 1, { unit: m.sUnit })],
        [r`Distancia total`, ans.frac(dist, 1, { unit: m.sUnit })],
      ]),
      oracle: [
        { kind: 'integral', f: termsEx(terms, 't'), var: 't', a, b, part: 0 },
        { kind: 'integral', f: `abs(${termsEx(terms, 't')})`, var: 't', a, b, part: 1 },
      ],
      seconds: level === 1 ? 120 : level === 2 ? 170 : 220,
      hints: [
        r`El desplazamiento es $\int_{${a}}^{${b}} v(t)\,\dd t$; la distancia total es $\int_{${a}}^{${b}} |v(t)|\,\dd t$. Para quitar el valor absoluto, primero averigua dónde $v$ cambia de signo.`,
        r`Resuelve $v(t) = 0$, separa el intervalo en tramos donde el signo de $v$ no cambie, integra cada tramo y suma los valores absolutos de los resultados.`,
      ],
      solution: [
        step(
          r`La velocidad puede cambiar de sentido, así que primero se buscan los instantes en que $v(t) = 0$. Solo importan los que caen dentro del intervalo $(${a}, ${b})$.`,
          r`v(t) = ${factored} = 0 \quad\Longrightarrow\quad t = ${roots.join(r`\ \text{o}\ t = `)}`,
          { prompt: r`¿En qué valores de $t$ entre $${a}$ y $${b}$ se anula $v(t)$?`, answer: ans.set(inside, { label: 't' }) },
        ),
        step(r`Estudia el signo de $v$ en cada tramo: ${signText}. Donde $v > 0$ avanza hacia la derecha y donde $v < 0$ retrocede.`),
        step(
          r`Integra $v$ en cada tramo (cada resultado es un desplazamiento con signo). Una antiderivada es $F(t) = ${antiTex(terms, 't')}$.`,
          pieces.map((pc, k) => r`${I(pts[k]!, pts[k + 1]!)} = ${fmt.num(pc)}`).join(r`; \quad `),
          { prompt: r`¿Cuánto vale la integral de $v$ entre $${pts[0]}$ y $${pts[1]}$?`, answer: ans.frac(pieces[0]!, 1) },
        ),
        step(
          r`El desplazamiento neto suma los resultados con su signo; la distancia total suma sus valores absolutos (aunque retroceda, cada tramo suma distancia).`,
          r`\text{desplazamiento} = ${pieces.map((x) => fmt.paren(x)).join(' + ')} = ${fmt.num(disp)}, \qquad \text{distancia} = ${pieces.map((x) => r`\left|${fmt.num(x)}\right|`).join(' + ')} = ${fmt.num(dist)}`,
        ),
      ],
    };
  }
  throw new Error('distancia-total: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: otras razones de cambio                                        */
/* -------------------------------------------------------------------------- */

interface Ctx {
  v: 't' | 'x';
  rate: string;
  rateUnit: string;
  qty: string;
  nom: string;
  de: string;
  qtyUnit: string;
  varName: string;
  varUnit: string;
  /** Plantilla de enunciado para el cambio neto. */
  net: (rt: string, a: number, b: number) => string;
  /** Plantilla para la cantidad final (con inicial). */
  final: (rt: string, init: number, b: number) => string;
  inits: number[];
}

const CTXS: Ctx[] = [
  {
    v: 't', rate: 'r', rateUnit: 'litros por minuto', qty: 'agua en un tanque', nom: 'la cantidad de agua', de: 'de la cantidad de agua', qtyUnit: 'litros', varName: 'minutos', varUnit: 'min',
    net: (rt, a, b) => r`Entra agua a un tanque a razón de $r(t) = ${rt}$ litros por minuto (con $t$ en minutos). ¿Cuántos litros entran entre $t = ${a}$ y $t = ${b}$?`,
    final: (rt, i, b) => r`Un tanque contiene ${i} litros de agua y se le bombea más a razón de $r(t) = ${rt}$ litros por minuto (con $t$ en minutos, empezando en $t = 0$). ¿Cuántos litros habrá a los ${b} minutos?`,
    inits: [50, 80, 100, 200],
  },
  {
    v: 't', rate: 'p', rateUnit: 'bacterias por hora', qty: 'población', nom: 'la población de bacterias', de: 'de la población de bacterias', qtyUnit: 'bacterias', varName: 'horas', varUnit: 'h',
    net: (rt, a, b) => r`Una colonia de bacterias crece a razón de $p'(t) = ${rt}$ bacterias por hora (con $t$ en horas). ¿Cuánto aumenta la población entre $t = ${a}$ y $t = ${b}$?`,
    final: (rt, i, b) => r`Una colonia tiene ${i} bacterias y crece a razón de $p'(t) = ${rt}$ bacterias por hora (con $t$ en horas, empezando en $t = 0$). ¿Cuántas bacterias habrá a las ${b} horas?`,
    inits: [100, 200, 500, 1000],
  },
  {
    v: 'x', rate: 'C', rateUnit: 'pesos por unidad', qty: 'costo de producción', nom: 'el costo total de producción', de: 'del costo total de producción', qtyUnit: 'pesos', varName: 'unidades', varUnit: 'unidades',
    net: (rt, a, b) => r`El costo marginal de producir $x$ unidades es $C'(x) = ${rt}$ pesos por unidad. ¿Cuánto aumenta el costo total al pasar de ${a} a ${b} unidades producidas?`,
    final: (rt, i, b) => r`El costo marginal de producir $x$ unidades es $C'(x) = ${rt}$ pesos por unidad y los costos fijos son de ${i} pesos. ¿Cuánto cuesta producir ${b} unidades?`,
    inits: [100, 200, 500, 1000],
  },
  {
    v: 't', rate: 'h', rateUnit: 'centímetros por año', qty: 'altura de un árbol', nom: 'la altura del árbol', de: 'de la altura del árbol', qtyUnit: 'centímetros', varName: 'años', varUnit: 'años',
    net: (rt, a, b) => r`Un árbol crece a razón de $h'(t) = ${rt}$ centímetros por año (con $t$ en años). ¿Cuánto crece entre $t = ${a}$ y $t = ${b}$?`,
    final: (rt, i, b) => r`Un árbol mide ${i} centímetros hoy ($t = 0$) y crece a razón de $h'(t) = ${rt}$ centímetros por año (con $t$ en años). ¿Cuánto medirá dentro de ${b} años?`,
    inits: [50, 80, 120, 150],
  },
  {
    v: 't', rate: 'P', rateUnit: 'kilowatts', qty: 'energía consumida', nom: 'la energía consumida', de: 'de la energía consumida', qtyUnit: 'kWh', varName: 'horas', varUnit: 'h',
    net: (rt, a, b) => r`La potencia que consume una fábrica es $P(t) = ${rt}$ kilowatts (con $t$ en horas). La energía consumida es la integral de la potencia. ¿Cuántos kilowatts-hora (kWh) consume entre $t = ${a}$ y $t = ${b}$?`,
    final: (rt, i, b) => r`El medidor de una fábrica marca ${i} kWh en $t = 0$. La potencia es $P(t) = ${rt}$ kilowatts (con $t$ en horas) y la energía consumida es la integral de la potencia. ¿Cuántos kWh marcará el medidor a las ${b} horas?`,
    inits: [100, 200, 500, 1000],
  },
];

function razonCambio(rng: Rng, level: Level): Problem {
  const c = rng.pick(CTXS);
  const useFinal = level >= 2 ? rng.bool() : rng.bool(0.35);
  for (let i = 0; i < 300; i++) {
    let p: Poly;
    let a: number;
    let b: number;
    if (level === 1) {
      p = Poly.of(rng.int(1, 5), rng.int(2, 12));
      a = 0;
      b = rng.int(2, 5);
    } else if (level === 2) {
      p = rng.bool() ? Poly.of(rng.int(1, 4), 0, rng.int(2, 15)) : Poly.of(rng.int(1, 3), rng.int(1, 6), rng.int(2, 15));
      a = useFinal ? 0 : rng.int(0, 3);
      b = a + rng.int(2, 4);
    } else {
      p = Poly.of(rng.pick([fr(1, 2), fr(3, 2), fr(1), fr(3)]), rng.pick([fr(-3), fr(-6), fr(5), fr(1, 2)]), rng.int(8, 30));
      a = useFinal ? 0 : rng.int(0, 3);
      b = a + rng.int(3, 5);
    }
    if (useFinal && a !== 0) continue;
    if (!nonNegative(p, a, b) || p.degree < 1) continue;
    const terms = polyTerms(p);
    const val = definite(terms, P(a), P(b));
    if (Math.abs(val.rat.toNumber()) > 3000 || val.rat.isZero()) continue;
    if (level === 3 && val.rat.isInt()) continue;
    const init = useFinal ? rng.pick(c.inits) : 0;
    const total = val.rat.add(init);
    const rt = termsTex(terms, c.v);
    const Fx = antiTex(terms, c.v);
    const Fa = evalAnti(terms, P(a));
    const Fb = evalAnti(terms, P(b));
    const I = intTex(String(a), String(b), termsTex(terms, c.v), terms.length > 1, c.v);
    const unit = c.qtyUnit;
    const steps = [
      step(
        useFinal
          ? r`La razón de cambio es la derivada de la cantidad, así que el teorema del cambio neto da el cambio: $Q(${b}) - Q(0) = \int_{0}^{${b}} Q'(${c.v})\,\dd ${c.v}$. La cantidad final es la inicial más ese cambio.`
          : r`La razón de cambio es la derivada de la cantidad, así que el cambio neto entre $${a}$ y $${b}$ es la integral de la razón de cambio.`,
        useFinal ? r`Q(${b}) = ${init} + ${I}` : r`\text{cambio} = ${I}`,
      ),
      step(r`Encuentra una antiderivada de la razón de cambio.`, r`F(${c.v}) = ${Fx}`, {
        prompt: r`Si $F$ es la antiderivada (sin constante) de $${rt}$, ¿cuánto vale $F(${b})$?`,
        answer: ans.frac(Fb.rat, 1),
      }),
      step(r`Evalúa en los límites y resta: superior menos inferior.`, r`${I} = ${barTex(Fx, String(a), String(b))} = ${cTex(Fb)} - ${cParen(Fa)} = ${fmt.num(val.rat)}`),
    ];
    if (useFinal) steps.push(step(r`Suma la cantidad inicial: la integral solo da cuánto cambió, no cuánto había al empezar.`, r`Q(${b}) = ${init} + ${fmt.num(val.rat)} = ${fmt.num(total)}`));
    else steps.push(step(r`Con unidades: (${c.rateUnit}) por (${c.varName}) da ${c.qtyUnit}, así que el cambio es de $${fmt.num(val.rat)}$ ${c.qtyUnit}.`));
    return {
      variant: 'razon-cambio',
      statement: useFinal ? c.final(rt, init, b) : c.net(rt, a, b),
      answer: ans.frac(total, 1, { unit }),
      oracle: useFinal
        ? { kind: 'integral', f: `${termsEx(terms, c.v)} + ${init}/${b}`, var: c.v, a, b }
        : { kind: 'integral', f: termsEx(terms, c.v), var: c.v, a, b },
      seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
      hints: [
        r`La integral de una razón de cambio entre dos valores es el cambio neto de la cantidad entre esos valores.`,
        useFinal ? r`Calcula primero el cambio con una integral definida y luego suma la cantidad inicial.` : r`Calcula $\int_{${a}}^{${b}}$ de la razón de cambio con una antiderivada: $F(${b}) - F(${a})$.`,
      ],
      solution: steps,
    };
  }
  throw new Error('razon-cambio: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar                                                    */
/* -------------------------------------------------------------------------- */

function interpretar(rng: Rng, level: Level): Problem {
  const kind = level === 1 ? 'cantidad' : rng.pick(['cantidad', 'distancia']);
  if (kind === 'cantidad') {
    const c = rng.pick(CTXS);
    const a = rng.int(0, 3);
    const b = a + rng.int(2, 5);
    const sym = c.rate;
    const dv = c.v;
    const primes = sym === 'r' || sym === 'P' ? `${sym}(${dv})` : `${sym}'(${dv})`;
    const verb = c.v === 't' ? `t = ${b}` : `x = ${b}`;
    const correct = r`El cambio neto ${c.de} entre $${dv} = ${a}$ y $${dv} = ${b}$, en ${c.qtyUnit}.`;
    const options = [
      correct,
      r`El valor ${c.de} en $${verb}$, sin importar cómo empezó.`,
      r`La rapidez con que cambia ${c.nom} en $${verb}$, en ${c.rateUnit}.`,
      r`El promedio ${c.de} entre $${dv} = ${a}$ y $${dv} = ${b}$.`,
    ];
    return {
      variant: 'interpretar',
      statement: r`En cierto contexto, la razón de cambio ${c.de} es $${primes}$, medida en ${c.rateUnit}, y la cantidad ya tenía un valor distinto de cero cuando empezó a medirse. ¿Qué representa $\int_{${a}}^{${b}} ${primes}\,\dd ${dv}$?`,
      answer: ans.choice(options, 0),
      seconds: 40,
      hints: [r`Piensa en las unidades de la integral: (${c.rateUnit}) por (${c.varName}) da ${c.qtyUnit}. ¿Es un valor puntual de la cantidad, o un cambio?`],
      solution: [
        step(r`El teorema del cambio neto dice que integrar una razón de cambio entre dos valores da el **cambio neto** de la cantidad entre esos valores.`, r`\int_{${a}}^{${b}} Q'(${dv})\,\dd ${dv} = Q(${b}) - Q(${a})`),
        step(r`Por eso no es el valor de la cantidad en $${verb}$ (eso exigiría conocer también $Q(${a})$), ni la rapidez en un instante (eso es $${primes}$ evaluada en un punto), ni un promedio. Es cuánto cambió ${c.nom}, medido en ${c.qtyUnit}.`),
      ],
    };
  }
  // ¿qué integral da la distancia total?
  const r1 = rng.int(1, 3);
  const r2 = r1 + rng.int(1, 3);
  const v = Poly.fromRoots([r1, r2], rng.pick([1, -1, 2]));
  const terms = polyTerms(v);
  const a = 0;
  const b = r2 + rng.int(1, 2);
  const vt = termsTex(terms, 't');
  const options = [
    r`$\displaystyle\int_{${a}}^{${b}} \left|v(t)\right|\,\dd t$`,
    r`$\displaystyle\int_{${a}}^{${b}} v(t)\,\dd t$`,
    r`$\displaystyle\left|\int_{${a}}^{${b}} v(t)\,\dd t\right|$`,
    r`$v(${b}) - v(${a})$`,
  ];
  return {
    variant: 'interpretar',
    statement: r`Una partícula se mueve sobre una recta con velocidad $v(t) = ${vt}$ (con $t$ en segundos). Como $v$ cambia de signo entre $t = ${a}$ y $t = ${b}$, la partícula cambia de sentido en ese intervalo. ¿Qué expresión da la **distancia total recorrida** en ese intervalo?`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [r`La distancia nunca se resta: cuando la partícula retrocede, también recorre distancia. ¿Qué operación convierte las velocidades negativas en positivas antes de integrar?`],
    solution: [
      step(r`La integral de $v$ cuenta con signo (el retroceso resta): da el **desplazamiento**, $s(${b}) - s(${a})$. Tampoco sirve $\left|\int v\right|$: el valor absoluto llega tarde, cuando el retroceso ya restó. Y $v(${b}) - v(${a})$ es el cambio de la velocidad, no de la posición.`),
      step(r`Para la distancia hay que sumar la longitud de cada tramo, así que se integra la **rapidez** $|v(t)|$, que siempre es no negativa.`, r`\text{distancia total} = \int_{${a}}^{${b}} \left|v(t)\right|\,\dd t`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/cambio-neto',

  lesson: {
    intro: r`El **teorema del cambio neto** dice que si conoces la razón a la que cambia una cantidad, integrarla entre dos valores te da cuánto cambió en total: $\int_{a}^{b} Q'(t)\,\dd t = Q(b) - Q(a)$. Con una velocidad obtienes el desplazamiento; con litros por minuto, los litros que entraron. Para la **distancia total** hay que integrar la rapidez $|v|$, porque el retroceso también cuenta como camino recorrido.`,

    visual: {
      text: r`La primera figura es la velocidad $v(t) = t^{2} - 4t + 3$. Las regiones \verde{verdes} están sobre el eje (la partícula avanza hacia la derecha) y la región \rojo{roja} bajo el eje (retrocede). La segunda figura es la posición $s(t)$: sube hasta $t = 1$, baja hasta $t = 3$ y vuelve a subir.

Cada región tiene área $\frac{4}{3}$, pero la \rojo{roja} cuenta **negativa** en la integral:

$$\text{desplazamiento} = \verde{\tfrac{4}{3}} - \rojo{\tfrac{4}{3}} + \verde{\tfrac{4}{3}} = \tfrac{4}{3}, \qquad \text{distancia} = \verde{\tfrac{4}{3}} + \rojo{\tfrac{4}{3}} + \verde{\tfrac{4}{3}} = 4.$$

Observa que $s(4) - s(0) = \frac{4}{3}$ coincide con el desplazamiento, pero el camino recorrido fue mayor.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-2, 4],
            xLabel: 't',
            yLabel: 'v',
            fns: [{ expr: 'x^2 - 4x + 3', color: 'azul', label: r`v(t)` }],
            areas: [
              { expr: 'x^2 - 4x + 3', from: 0, to: 1, color: 'verde' },
              { expr: 'x^2 - 4x + 3', from: 1, to: 3, color: 'rojo' },
              { expr: 'x^2 - 4x + 3', from: 3, to: 4, color: 'verde' },
            ],
            points: [
              { x: 1, y: 0, color: 'azul' },
              { x: 3, y: 0, color: 'azul' },
            ],
            alt: `Parábola de velocidad que cruza el eje en t igual a uno y t igual a tres. Las regiones entre cero y uno y entre tres y cuatro, sobre el eje, están en verde; la región entre uno y tres, bajo el eje, está en rojo.`,
          }),
          caption: r`Velocidad $v(t)$: tres regiones de área $\frac{4}{3}$, dos \verde{positivas} y una \rojo{negativa}.`,
        },
        {
          figure: graph({
            x: [-0.5, 4.5],
            y: [-1, 3],
            xLabel: 't',
            yLabel: 's',
            fns: [{ expr: 'x^3/3 - 2x^2 + 3x', color: 'naranja', label: r`s(t)` }],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`s(0)=0` },
              { x: 1, y: 4 / 3, color: 'verde' },
              { x: 3, y: 0, color: 'rojo' },
              { x: 4, y: 4 / 3, color: 'rojo', label: r`s(4)=\frac{4}{3}` },
            ],
            alt: `Curva naranja de posición que sube de cero a cuatro tercios en t igual a uno, baja a cero en t igual a tres y vuelve a subir a cuatro tercios en t igual a cuatro.`,
          }),
          caption: r`Posición $s(t)$: avanza $\frac{4}{3}$, retrocede $\frac{4}{3}$ y avanza $\frac{4}{3}$. Neto: $\frac{4}{3}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un viaje en carretera. Sales de casa, avanzas cuarenta kilómetros hacia el norte y luego regresas diez. ¿Dónde terminaste? Treinta kilómetros al norte de casa: ese es tu desplazamiento, un cambio neto, donde regresar resta. ' +
        'Pero el cuentakilómetros marca cincuenta, porque contó todo el camino: ese es la distancia total. ' +
        'El teorema del cambio neto dice que, si integras la velocidad entre dos instantes, obtienes el desplazamiento. Y en general, si integras la razón de cambio de cualquier cantidad, obtienes cuánto cambió esa cantidad, ya sean litros que entraron a un tanque, bacterias que nacieron o pesos que subió un costo. ' +
        'Para la distancia total hay que integrar la rapidez, que es el valor absoluto de la velocidad. En la práctica: encuentra dónde la velocidad vale cero, parte el intervalo, integra cada pedazo y suma los resultados sin signo. ' +
        'Y si quieres la cantidad final, recuerda sumar la cantidad inicial.',
      mnemonic: 'Integrar la velocidad: desplazamiento. Integrar la rapidez: distancia.',
      selfTalk: 'Explica con tus palabras la diferencia entre desplazamiento y distancia total, y cómo se calcula cada uno con una integral.',
    },

    reading: {
      text: r`**Teorema del cambio neto.** Si $Q'$ es continua en $[a, b]$, entonces

$$\int_{a}^{b} Q'(t)\,\dd t = Q(b) - Q(a),$$

es decir, la integral de una razón de cambio es el cambio neto de la cantidad.

**Aplicaciones.**

- **Desplazamiento:** si $s'(t) = v(t)$, entonces $s(b) - s(a) = \int_{a}^{b} v(t)\,\dd t$. Puede ser negativo o cero.
- **Distancia total recorrida:** $\int_{a}^{b} |v(t)|\,\dd t \geq \left|\int_{a}^{b} v(t)\,\dd t\right|$.
- **Cambio de velocidad:** si $v'(t) = a(t)$, entonces $v(b) - v(a) = \int_{a}^{b} a(t)\,\dd t$.
- **Cantidad final:** $Q(b) = Q(a) + \int_{a}^{b} Q'(t)\,\dd t$.

**Procedimiento para la distancia total.**

1. Resuelve $v(t) = 0$ y quédate con las soluciones dentro de $(a, b)$.
2. Estudia el signo de $v$ en cada tramo.
3. Integra $v$ en cada tramo y toma el valor absoluto de cada resultado.
4. Suma.

**Notas.** Las unidades de la integral son (unidades de la razón) × (unidades de la variable): litros por minuto por minutos dan litros.`,
      terms: [
        { term: 'Cambio neto', def: r`Diferencia $Q(b) - Q(a)$ entre el valor final y el inicial de una cantidad.` },
        { term: 'Desplazamiento', def: r`Cambio neto de la posición; integral de la velocidad, con signo.` },
        { term: 'Distancia total', def: r`Longitud del camino recorrido; integral de la rapidez $|v|$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $b$ para cambiar el tiempo final y mira el área con signo bajo $v(t) = t^{2} - 4t + 3$ entre $0$ y $b$. **Predice antes de mover:** ¿cuándo empieza a disminuir el desplazamiento acumulado? Luego comprueba: 1) encuentra el valor de $b$ en que el área verde (positiva) y la roja (negativa) se compensan y el desplazamiento vuelve a ser $0$; 2) con $b = 4$, suma por separado las tres regiones sin signo y compara con la lectura del desplazamiento; 3) explica por qué el desplazamiento nunca es negativo aquí aunque la partícula retroceda.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.5, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-2, 4],
          xLabel: 't',
          fns: [{ expr: 'x^2 - 4x + 3', color: 'azul', label: r`v(t)` }],
          areas: [{ expr: 'x^2 - 4x + 3', from: 0, to: 'b', color: 'naranja' }],
          points: [{ x: 'b', y: 0, color: 'rojo' }],
          alt: `Parábola de velocidad con la región entre la curva y el eje, desde t igual a cero hasta el valor b que elige el estudiante, sombreada.`,
        }),
        readouts: [
          { label: r`Velocidad $v(b)$`, expr: 'b^2 - 4b + 3', decimals: 2 },
          { label: r`Desplazamiento de $0$ a $b$`, expr: 'b^3/3 - 2*b^2 + 3*b', decimals: 2 },
        ],
        prompt: r`El área \naranja{con signo} bajo $v$ de $0$ a $b$ es el desplazamiento. ¿Qué pasa con la lectura cuando $v(b)$ es negativa?`,
      },
    },

    formulas: [
      r`\int_{a}^{b} Q'(t)\,\dd t = Q(b) - Q(a)`,
      r`\text{desplazamiento} = \int_{a}^{b} v(t)\,\dd t`,
      r`\text{distancia total} = \int_{a}^{b} |v(t)|\,\dd t`,
      r`Q(b) = Q(a) + \int_{a}^{b} Q'(t)\,\dd t`,
    ],

    mistakes: [
      {
        wrong: r`Con $v(t) = t^{2} - 4t + 3$ en $[0, 4]$: distancia $= \int_{0}^{4} v\,\dd t = \frac{4}{3}$`,
        right: r`distancia $= \int_{0}^{1} v - \int_{1}^{3} v + \int_{3}^{4} v = \frac{4}{3} + \frac{4}{3} + \frac{4}{3} = 4$`,
        why: r`$\int v$ es el desplazamiento: el tramo en que retrocede resta. Para la distancia hay que partir en los ceros de $v$ y sumar cada tramo con valor absoluto.`,
      },
      {
        wrong: r`«Hay 100 litros y entran $r(t)$ litros por minuto; a los 3 minutos hay $\int_{0}^{3} r(t)\,\dd t = 30$ litros.»`,
        right: r`$100 + \int_{0}^{3} r(t)\,\dd t = 130$ litros`,
        why: r`La integral da cuánto **cambió** la cantidad, no cuánto hay. Para la cantidad final suma la cantidad inicial.`,
      },
      {
        wrong: r`$\int_{0}^{5} v(t)\,\dd t = 20$ metros por segundo`,
        right: r`$\int_{0}^{5} v(t)\,\dd t = 20$ metros`,
        why: r`Las unidades de una integral son (unidades de la razón) × (unidades de la variable): $\frac{\text{m}}{\text{s}} \cdot \text{s} = \text{m}$. Revisar unidades te avisa de errores como este.`,
      },
    ],

    realWorld: r`Un medidor de agua suma el flujo en el tiempo para dar los litros consumidos, y una app de ciclismo integra tu velocidad para estimar la distancia: son aplicaciones directas del cambio neto.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'distancia-total':
        return distanciaTotal(rng, level);
      case 'razon-cambio':
        return razonCambio(rng, level);
      case 'interpretar':
        return interpretar(rng, level);
      default:
        return desplazamiento(rng, level);
    }
  },
});
