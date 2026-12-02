/**
 * Utilidades compartidas por los temas de «ecuaciones» del paquete A (no es un tema).
 * Principalmente: lados de ecuaciones lineales como listas de términos y su resolución paso a paso.
 */
import { r, ans, step, fmt, ex, Frac, lcm } from '@/content/kit';
import type { SolutionStep } from '@/core/types';

export const F = (n: number | Frac): Frac => (n instanceof Frac ? n : Frac.of(n));

/** Término `c·(a x + b)`. Con `g` se muestra con paréntesis; sin `g`, `a x` (a = 1, b = 0) o una constante (a = 0, b = 1). */
export interface Item {
  c: number;
  a: number;
  b: number;
  g?: boolean;
  /** Texto LaTeX alternativo para el interior del paréntesis (p. ej. `5000 - x`). */
  inner?: string;
}

/** `c(ax + b)` con paréntesis visibles. */
export const grp = (c: number, a: number, b: number): Item => ({ c, a, b, g: true });
/** `c x`. */
export const xt = (c: number): Item => ({ c, a: 1, b: 0 });
/** Constante `c`. */
export const kt = (c: number): Item => ({ c, a: 0, b: 1 });

/** Lado de una ecuación tal como se escribe (con paréntesis sin distribuir). */
export function sideTex(items: Item[]): string {
  return fmt.terms(items.map((it): [number, string] => (it.g ? [it.c, `(${it.inner ?? fmt.linear(it.a, it.b)})`] : it.a ? [it.c, 'x'] : [it.c, ''])));
}

/** Lo mismo en sintaxis del motor. */
export function sideEx(items: Item[]): string {
  return ex.terms(items.map((it): [number, string] => (it.g ? [it.c, `(${ex.linear(it.a, it.b)})`] : it.a ? [it.c, 'x'] : [it.c, ''])));
}

/** Lado con los paréntesis ya distribuidos, sin reducir términos semejantes. */
export function expandedTex(items: Item[]): string {
  return fmt.terms(items.flatMap((it): [number, string][] => [[it.c * it.a, 'x'], [it.c * it.b, '']]));
}

/** Coeficientes (a, b) del lado reducido: a x + b. */
export function reduce(items: Item[]): { a: number; b: number } {
  return { a: items.reduce((s, it) => s + it.c * it.a, 0), b: items.reduce((s, it) => s + it.c * it.b, 0) };
}

/** Término fraccionario `s (a x + b) / d` con a > 0 (s = ±1 es el signo). */
export interface FT {
  s: 1 | -1;
  a: number;
  b: number;
  d: number;
}

/** Lado con fracciones: términos fraccionarios y luego una constante. */
export function fracSideTex(ts: FT[], c: number): string {
  let out = '';
  ts.forEach((t, i) => {
    const body = r`\frac{${fmt.linear(t.a, t.b)}}{${t.d}}`;
    out += i === 0 ? (t.s < 0 ? '-' : '') + body : ` ${t.s < 0 ? '-' : '+'} ${body}`;
  });
  if (c !== 0) out = out ? `${out} ${fmt.signed(c)}` : `${c}`;
  return out || '0';
}

export function fracSideEx(ts: FT[], c: number): string {
  let out = '';
  ts.forEach((t, i) => {
    const body = `(${ex.linear(t.a, t.b)})/${t.d}`;
    out += i === 0 ? (t.s < 0 ? '-' : '') + body : ` ${t.s < 0 ? '-' : '+'} ${body}`;
  });
  if (c !== 0) out = out ? `${out} ${ex.signed(c)}` : `${c}`;
  return out || '0';
}

/** «resta 3x» / «suma 5» según el signo de v (el término que hay que eliminar). */
function opText(v: number, body: string): string {
  return `${v > 0 ? 'resta' : 'suma'} $${fmt.coef(Math.abs(v), body)}$`;
}

/**
 * Pasos previos: distribuir y reducir términos semejantes (solo los que hagan falta).
 * Devuelve también los lados ya reducidos `a x + b`.
 */
export function prepSteps(
  L: Item[],
  R: Item[],
): { steps: SolutionStep[]; lp: { a: number; b: number }; rp: { a: number; b: number } } {
  const lp = reduce(L);
  const rp = reduce(R);
  const steps: SolutionStep[] = [];
  const hasGroup = [...L, ...R].some((i) => i.g);
  const combL = fmt.terms([[lp.a, 'x'], [lp.b, '']]);
  const combR = fmt.terms([[rp.a, 'x'], [rp.b, '']]);
  let current = [sideTex(L), sideTex(R)];

  if (hasGroup) {
    const eL = expandedTex(L);
    const eR = expandedTex(R);
    const g = [...L, ...R].find((i) => i.g && Math.abs(i.c) > 1) ?? [...L, ...R].find((i) => i.g && i.c < 0);
    const onlyPlus = [...L, ...R].filter((i) => i.g).every((i) => i.c === 1);
    steps.push(
      step(
        onlyPlus
          ? r`Quita los paréntesis: como solo hay un signo $+$ delante de ellos, cada término conserva su signo.`
          : r`Aplica la propiedad distributiva: multiplica el número de afuera por **cada** término del paréntesis, cuidando los signos.`,
        `${eL} = ${eR}`,
        g ? { prompt: r`¿Cuánto vale $${fmt.paren(g.c)} \cdot ${fmt.paren(g.b)}$?`, answer: ans.num(g.c * g.b) } : undefined,
      ),
    );
    current = [eL, eR];
  }
  if (current[0] !== combL || current[1] !== combR) {
    steps.push(
      step(r`Reduce los términos semejantes de cada lado.`, `${combL} = ${combR}`, {
        prompt: r`Después de reducir el lado izquierdo, ¿cuál es el coeficiente de $x$?`,
        answer: ans.num(lp.a),
      }),
    );
  }
  return { steps, lp, rp };
}

/**
 * Pasos que resuelven L = R (ecuación lineal con términos tipo `Item`) cuya solución es x0:
 * distribuir, reducir, reunir, despejar y comprobar. Lanza un error si x0 no es solución.
 */
export function solveItems(L: Item[], R: Item[], x0: Frac): SolutionStep[] {
  const { steps, lp, rp } = prepSteps(L, R);
  if (!F(lp.a).mul(x0).add(lp.b).equals(F(rp.a).mul(x0).add(rp.b))) {
    throw new Error('solveItems: x0 no satisface la ecuación');
  }
  const c = lp.a - rp.a;
  const n = rp.b - lp.b;
  const ops: string[] = [];
  if (rp.a !== 0) ops.push(opText(rp.a, 'x'));
  if (lp.b !== 0) ops.push(opText(lp.b, ''));
  const check = r`Comprobación: con $x = ${fmt.num(x0)}$ los dos lados valen $${fmt.num(F(lp.a).mul(x0).add(lp.b))}$.`;
  if (ops.length) {
    steps.push(
      step(
        r`Reúne las $x$ en el lado izquierdo y los números en el derecho: ${ops.join(' y ')} en ambos lados.${c === 1 ? r` Así la incógnita queda sola. ${check}` : ''}`,
        `${fmt.coef(c, 'x')} = ${n}`,
        { prompt: r`¿Cuánto vale el número del lado derecho?`, answer: ans.num(n) },
      ),
    );
  }

  if (c === 1 && ops.length) {
    // Ya quedó resuelta en el paso anterior.
  } else if (Math.abs(c) === 1) {
    steps.push(
      step(
        c === 1
          ? r`La incógnita ya quedó sola. ${check}`
          : r`Tienes $-x = ${n}$: multiplica ambos lados por $-1$ para dejar $x$ sola. ${check}`,
        `x = ${fmt.num(x0)}`,
      ),
    );
  } else {
    const nn = c < 0 ? -n : n;
    const cc = Math.abs(c);
    const reduced = Frac.of(nn, cc);
    const chain = reduced.d === cc ? r`x = \frac{${nn}}{${cc}}` : r`x = \frac{${nn}}{${cc}} = ${fmt.num(x0)}`;
    steps.push(step(r`Divide ambos lados entre el coeficiente de $x$, que es $${c}$. ${check}`, chain));
  }
  return steps;
}

/**
 * Ecuación con fracciones: mínimo común múltiplo, multiplicar todo por él y resolver la lineal resultante.
 * `LT/Lc` y `RT/Rc` son los lados (términos fraccionarios y constante).
 */
export function clearFractions(LT: FT[], Lc: number, RT: FT[], Rc: number, x0: Frac): SolutionStep[] {
  const dens = [...new Set([...LT, ...RT].map((t) => t.d))];
  const m = dens.reduce((acc, d) => lcm(acc, d), 1);
  const toItems = (ts: FT[], c: number): Item[] => {
    const items: Item[] = ts.flatMap((t): Item[] => {
      const k = (t.s * m) / t.d;
      if (t.b === 0) return [xt(k * t.a)];
      return k === 1 ? [xt(t.a), kt(t.b)] : [grp(k, t.a, t.b)];
    });
    if (c !== 0) items.push(kt(m * c));
    return items;
  };
  const Li = toItems(LT, Lc);
  const Ri = toItems(RT, Rc);
  return [
    step(
      dens.length === 1
        ? r`El único denominador es $${m}$, así que multiplicaremos toda la ecuación por $${m}$ para eliminar las fracciones.`
        : r`Busca el mínimo común múltiplo de los denominadores $${dens.join(r`,\ `)}$: es el número por el que multiplicarás toda la ecuación.`,
      dens.length === 1 ? undefined : r`\text{mcm}(${dens.join(', ')}) = ${m}`,
      dens.length === 1 ? undefined : { prompt: r`¿Cuál es el mínimo común múltiplo de $${dens.join(', ')}$?`, answer: ans.num(m) },
    ),
    step(
      r`Multiplica **todos** los términos de ambos lados por $${m}$ (también los que no tienen fracción). Cada denominador se cancela con su factor.`,
      `${sideTex(Li)} = ${sideTex(Ri)}`,
    ),
    ...solveItems(Li, Ri, x0),
  ];
}
