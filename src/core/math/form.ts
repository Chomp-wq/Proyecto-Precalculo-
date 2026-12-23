/* Comprobación de "forma" de las respuestas: forma cerrada de números y formas algebraicas (ExprForm). */
import type { ExprForm } from '../types';
import { type FnName, type Node, countNodes, hasVars, walk } from './ast';
import { compile, evalReal, variables } from './evaluate';
import { samplePoints } from './equiv';
import { toExpr } from './print';

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

/* ------------------------------------------------------------------ */
/*  Utilidades de estructura                                            */
/* ------------------------------------------------------------------ */

/** Literal racional: solo números y operaciones entre ellos (sin constantes ni funciones). */
export function isRatLit(n: Node): boolean {
  switch (n.k) {
    case 'num': return true;
    case 'neg': return isRatLit(n.a);
    case 'bin': return isRatLit(n.a) && isRatLit(n.b);
    default: return false;
  }
}

const isInt = (n: Node): boolean => n.k === 'num' && Number.isInteger(n.v);
/** Entero con signo opcional. */
export const isSignedInt = (n: Node): boolean => isInt(n) || (n.k === 'neg' && isInt(n.a));
const intVal = (n: Node): number => (n.k === 'neg' ? -(n.a as { v: number }).v : (n as { v: number }).v);

export const isSum = (n: Node): boolean => n.k === 'bin' && (n.op === '+' || n.op === '-');

/** Términos de una cadena de sumas/restas (atraviesa neg). */
export function sumTerms(n: Node): Node[] {
  const out: Node[] = [];
  const go = (x: Node): void => {
    if (x.k === 'bin' && (x.op === '+' || x.op === '-')) { go(x.a); go(x.b); }
    else if (x.k === 'neg' && isSum(x.a)) go(x.a);
    else out.push(x);
  };
  go(n);
  return out;
}

/** Factores de una cadena de multiplicaciones. */
function mulFactors(n: Node): Node[] {
  const out: Node[] = [];
  const go = (x: Node): void => {
    if (x.k === 'bin' && x.op === '*') { go(x.a); go(x.b); }
    else if (x.k === 'neg') go(x.a);
    else out.push(x);
  };
  go(n);
  return out;
}

const isRadical = (n: Node): boolean => n.k === 'call' && (n.fn === 'sqrt' || n.fn === 'cbrt' || n.fn === 'root');

const containsRadical = (n: Node): boolean => {
  let r = false;
  walk(n, (x) => { if (isRadical(x)) r = true; });
  return r;
};

/* ------------------------------------------------------------------ */
/*  exp(u) es e^u                                                       */
/* ------------------------------------------------------------------ */

const isExpCall = (n: Node): boolean => n.k === 'call' && n.fn === 'exp';

const some = (n: Node, test: (x: Node) => boolean): boolean => {
  let r = false;
  walk(n, (x) => { if (test(x)) r = true; });
  return r;
};

/** ¿Factor con base e: exp(u), e, e^u o una potencia de ellos? */
const isEBased = (n: Node): boolean =>
  isExpCall(n) || (n.k === 'const' && n.name === 'e') || (n.k === 'bin' && n.op === '^' && isEBased(n.a));

/** Factores de una cadena de productos y cocientes. */
function chainFactors(n: Node): Node[] {
  if (n.k === 'neg') return chainFactors(n.a);
  if (n.k === 'bin' && (n.op === '*' || n.op === '/')) return [...chainFactors(n.a), ...chainFactors(n.b)];
  return [n];
}

/**
 * Lee exp(u) como e^u para revisar la forma. Se deja como función (sin evaluar) lo que aún pide una
 * operación: exp(ln 4), exp(2)·exp(2) o exp(2)^2.
 */
function expAsPower(n: Node): Node {
  switch (n.k) {
    case 'neg': return { k: 'neg', a: expAsPower(n.a) };
    case 'fact': return { k: 'fact', a: expAsPower(n.a) };
    case 'call': {
      if (n.fn !== 'exp') return { k: 'call', fn: n.fn, args: n.args.map(expAsPower) };
      const u = n.args[0]!;
      if (some(u, (x) => x.k === 'call' && (x.fn === 'ln' || x.fn === 'log' || x.fn === 'logb'))) return n;
      return { k: 'bin', op: '^', a: { k: 'const', name: 'e' }, b: expAsPower(u) };
    }
    case 'bin': {
      if ((n.op === '*' || n.op === '/') && chainFactors(n).filter(isEBased).length >= 2) return n;
      if (n.op === '^' && isEBased(n.a) && some(n.a, isExpCall)) return { k: 'bin', op: '^', a: n.a, b: expAsPower(n.b) };
      return { k: 'bin', op: n.op, a: expAsPower(n.a), b: expAsPower(n.b) };
    }
    default: return n;
  }
}

/** Huella de una expresión que no distingue el orden de los sumandos ni de los factores. */
function orderKey(n: Node): string {
  if (n.k === 'bin' && (n.op === '+' || n.op === '-')) {
    const terms: string[] = [];
    const go = (x: Node, sign: 1 | -1): void => {
      if (x.k === 'bin' && x.op === '+') { go(x.a, sign); go(x.b, sign); }
      else if (x.k === 'bin' && x.op === '-') {
        go(x.a, sign);
        // `a - (b + c)` conserva su paréntesis: no es lo mismo que `a - b - c`.
        if (isSum(x.b)) terms.push((sign > 0 ? '-' : '+') + orderKey(x.b));
        else go(x.b, (-sign) as 1 | -1);
      } else if (x.k === 'neg' && !isSum(x.a) && x.a.k !== 'neg') go(x.a, (-sign) as 1 | -1);
      else terms.push((sign > 0 ? '+' : '-') + orderKey(x));
    };
    go(n, 1);
    return `S(${terms.sort().join('')})`;
  }
  switch (n.k) {
    case 'num': return String(n.v);
    case 'var':
    case 'const': return n.name;
    case 'neg': return `N(${orderKey(n.a)})`;
    case 'fact': return `F(${orderKey(n.a)})`;
    case 'call': return `${n.fn}(${n.args.map(orderKey).join(',')})`;
    case 'bin': {
      if (n.op !== '*') return `(${orderKey(n.a)}${n.op}${orderKey(n.b)})`;
      // Los signos se quedan donde están: (−3)(−x) no es «lo mismo escrito» que 3x.
      const factors: string[] = [];
      const go = (x: Node): void => {
        if (x.k === 'bin' && x.op === '*') { go(x.a); go(x.b); }
        else factors.push(orderKey(x));
      };
      go(n);
      return `P(${factors.sort().join('·')})`;
    }
  }
}

/** ¿Es la misma expresión escrita, salvo el orden de sumandos y factores? */
export const sameUpToOrder = (a: Node, b: Node): boolean => orderKey(a) === orderKey(b);

/* ------------------------------------------------------------------ */
/*  Forma cerrada de un número                                          */
/* ------------------------------------------------------------------ */

export interface ClosedCtx {
  fns: Set<FnName>;
  consts: Set<string>;
  allowRatPow: boolean;
  /** `exact` trae productos sin desarrollar (p. ej. `2(1 + sqrt(3))`): entonces se admiten. */
  factored: boolean;
  /** Vale sacar un factor común: `exact` es una fracción con radicales arriba, o lo pide `withCommonFactor`. */
  radicalQuotient: boolean;
  /** `exact` contiene funciones o constantes: un decimal escrito sería solo una aproximación. */
  irrational: boolean;
}

let commonFactorAllowed = false;

/** Califica admitiendo un factor común ya sacado, aunque el valor exacto no sea una fracción. */
export function withCommonFactor<T>(grade: () => T): T {
  const before = commonFactorAllowed;
  commonFactorAllowed = true;
  try { return grade(); } finally { commonFactorAllowed = before; }
}

export function ctxFromExact(exact: Node | null): ClosedCtx {
  const ctx: ClosedCtx = { fns: new Set(), consts: new Set(), allowRatPow: false, factored: false, radicalQuotient: commonFactorAllowed, irrational: false };
  if (!exact) return ctx;
  ctx.factored = hasProductWithSum(exact);
  walk(exact, (n) => {
    if (n.k === 'bin' && n.op === '/' && containsRadical(n.a)) ctx.radicalQuotient = true;
    if (n.k === 'call') { ctx.fns.add(n.fn); ctx.irrational = true; }
    else if (n.k === 'const') { ctx.consts.add(n.name); ctx.irrational = true; }
    else if (n.k === 'bin' && n.op === '^' && isRatLit(n.a) && !isRatLit(n.b)) ctx.allowRatPow = true;
    else if (n.k === 'bin' && n.op === '^' && isRatLit(n.a) && isRatLit(n.b)) ctx.allowRatPow = true;
  });
  // La raíz cúbica tiene dos escrituras: cbrt(2) y root(3, 2).
  if (ctx.fns.has('cbrt') || ctx.fns.has('root')) ctx.fns.add('cbrt').add('root');
  // Lo que se calculó con exp(2) se muestra como e², así que se puede teclear e^2.
  if (ctx.fns.has('exp')) ctx.consts.add('e');
  return ctx;
}

/** Coeficiente entero y radicando de `c`, `√k` o `c√k` (radicando 1 si no hay raíz); null si es otra cosa. */
function radicalTerm(n: Node): { c: number; k: number } | null {
  let c = 1;
  let k = 1;
  for (const f of mulFactors(n)) {
    if (isSignedInt(f)) c *= intVal(f);
    else if (k === 1 && f.k === 'call' && f.fn === 'sqrt' && isInt(f.args[0]!)) k = intVal(f.args[0]!);
    else return null;
  }
  return { c, k };
}

/**
 * ¿Es un factor común ya sacado, como √2(√3 − 1)? Un solo radical multiplica a una sola suma, el producto no
 * deja cuadrados ni raíces por simplificar y dentro del paréntesis no queda un entero común.
 */
function isCommonFactor(factors: Node[]): boolean {
  const sums = factors.filter(isSum);
  if (sums.length !== 1) return false;
  const outer: number[] = [];
  for (const f of factors) {
    if (f === sums[0]) continue;
    if (isRatLit(f)) continue;
    const t = f.k === 'bin' && f.op === '/' && isSignedInt(f.b) ? radicalTerm(f.a) : radicalTerm(f);
    if (!t) return false;
    if (t.k !== 1) outer.push(t.k);
  }
  const inner = sumTerms(sums[0]!).map(radicalTerm);
  if (outer.length !== 1 || inner.some((t) => !t)) return false;
  const terms = inner as { c: number; k: number }[];
  return terms.every((t) => gcd(t.k, outer[0]!) === 1) && terms.reduce((g, t) => gcd(g, t.c), 0) === 1;
}

function radicandViolation(arg: Node, n: number): string | null {
  if (!isRatLit(arg)) return null;
  if (!(arg.k === 'num' && Number.isInteger(arg.v))) return 'Simplifica el radical: el número dentro de la raíz debe ser un entero';
  const v = arg.v;
  if (v <= 1) return 'Simplifica el radical: evalúa la raíz';
  for (let b = 2; Math.pow(b, n) <= v; b++) {
    if (v % Math.pow(b, n) === 0) return 'Simplifica el radical: se puede sacar un factor de la raíz';
  }
  return null;
}

/** ¿Hay en la expresión dos términos (constantes) cuyo cociente sea un racional sencillo? */
function likeConstantTerms(n: Node): boolean {
  let found = false;
  walk(n, (x) => {
    if (found || !isSum(x)) return;
    const ts = sumTerms(x).filter((t) => !isRatLit(t));
    const vals = ts.map((t) => evalReal(t, {}));
    for (let i = 0; i < vals.length && !found; i++) {
      for (let j = i + 1; j < vals.length && !found; j++) {
        const a = vals[i]!;
        const b = vals[j]!;
        if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0 || a === 0) continue;
        const r = a / b;
        for (let q = 1; q <= 12; q++) {
          const p = r * q;
          if (Math.abs(p - Math.round(p)) < 1e-9 * Math.max(1, Math.abs(p)) && Math.abs(Math.round(p)) <= 12) { found = true; break; }
        }
      }
    }
  });
  return found;
}

/**
 * Devuelve el mensaje del primer problema de "forma cerrada" o null si la expresión
 * numérica ya es una respuesta final (sin operaciones por efectuar ni radicales sin simplificar).
 */
export function closedFormViolation(written: Node, ctx: ClosedCtx): string | null {
  const root = expAsPower(written);
  let msg: string | null = null;
  const fail = (m: string): void => { if (!msg) msg = m; };
  const go = (n: Node): void => {
    if (msg) return;
    switch (n.k) {
      case 'num': return;
      case 'var': fail('Aquí solo van números, sin letras'); return;
      case 'const':
        if (!ctx.consts.has(n.name)) fail('Escribe el valor como número, sin usar constantes que no pide el problema');
        return;
      case 'neg': go(n.a); return;
      case 'fact': fail('Calcula el factorial y escribe solo el resultado'); return;
      case 'call': {
        if (!ctx.fns.has(n.fn)) { fail('Evalúa las funciones y escribe el valor como un solo número'); return; }
        if (n.fn === 'sqrt' || n.fn === 'cbrt') {
          const m = radicandViolation(n.args[0]!, n.fn === 'sqrt' ? 2 : 3);
          if (m) { fail(m); return; }
        }
        if (n.fn === 'root' && n.args[0]!.k === 'num') {
          const m = radicandViolation(n.args[1]!, n.args[0]!.v);
          if (m) { fail(m); return; }
        }
        n.args.forEach(go);
        return;
      }
      case 'bin': {
        const { op, a, b } = n;
        if (op === '+' || op === '-') {
          const terms = sumTerms(n);
          if (terms.filter(isRatLit).length >= 2) { fail('Simplifica tu respuesta: efectúa las sumas y restas de números'); return; }
          if (terms.some((t) => t.k === 'num' && t.v === 0)) { fail('Simplifica tu respuesta: quita los ceros que sobran'); return; }
        } else if (op === '*') {
          const fs = mulFactors(n);
          if (fs.filter(isRatLit).length >= 2) { fail('Simplifica tu respuesta: efectúa las multiplicaciones entre números'); return; }
          if (fs.some((f) => f.k === 'num' && (f.v === 1 || f.v === 0))) { fail('Simplifica tu respuesta: quita los factores 1 o 0 que sobran'); return; }
          if (fs.filter(isRadical).length >= 2) { fail('Simplifica tu respuesta: combina los radicales'); return; }
          // 4√5(−2 − 3√6) es el enunciado sin resolver: hay radicales por multiplicar.
          const sums = fs.filter((f) => isSum(f) && containsRadical(f));
          // En una fracción (o con `withCommonFactor`), √2(√3 − 1)/4 es la forma de libro: no hay nada pendiente.
          if (!ctx.factored && sums.length > 0 && !(ctx.radicalQuotient && isCommonFactor(fs))
            && fs.some((f) => f !== sums[0] && (containsRadical(f) || isSum(f)))) {
            fail('Desarrolla el producto y simplifica: no dejes paréntesis por multiplicar'); return;
          }
        } else if (op === '/') {
          if (isRatLit(a) && isRatLit(b)) {
            if (!(isSignedInt(a) && isSignedInt(b))) { fail('Simplifica tu respuesta a un solo número'); return; }
          }
          if (isSignedInt(a) && isSignedInt(b)) {
            const p = intVal(a);
            const q = intVal(b);
            if (q === 0 || gcd(p, q) !== 1 || Math.abs(q) === 1) { fail('Simplifica la fracción'); return; }
          }
          if (!isRatLit(a) && isSignedInt(b)) {
            const q = intVal(b);
            if (Math.abs(q) === 1) { fail('Simplifica la fracción'); return; }
            for (const f of mulFactors(a)) {
              if (isSignedInt(f) && gcd(intVal(f), q) > 1) { fail('Simplifica la fracción: se puede reducir'); return; }
            }
          }
        } else if (op === '^') {
          if (isRatLit(a) && isRatLit(b) && !ctx.allowRatPow) { fail('Efectúa la potencia y escribe solo el resultado'); return; }
          if (!ctx.factored && isSum(a) && containsRadical(a) && b.k === 'num' && Number.isInteger(b.v) && b.v >= 2) {
            fail('Desarrolla la potencia y simplifica'); return;
          }
        }
        go(a);
        go(b);
        return;
      }
    }
  };
  const bare = root.k === 'neg' ? root.a : root;
  if (ctx.irrational && bare.k === 'num' && !Number.isInteger(bare.v)) {
    return 'Tu respuesta es una aproximación; escribe el valor exacto';
  }
  go(root);
  if (!msg && likeConstantTerms(root)) fail('Simplifica tu respuesta: combina los términos semejantes');
  return msg;
}

/** ¿Es un literal de la forma a/b (enteros, sin tocar)? */
export function fractionParts(n: Node): { p: number; q: number } | null {
  if (n.k === 'bin' && n.op === '/' && isSignedInt(n.a) && isSignedInt(n.b)) return { p: intVal(n.a), q: intVal(n.b) };
  if (n.k === 'neg') {
    const f = fractionParts(n.a);
    return f ? { p: -f.p, q: f.q } : null;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Formas algebraicas                                                  */
/* ------------------------------------------------------------------ */

function stripSign(n: Node): Node {
  return n.k === 'neg' ? stripSign(n.a) : n;
}

function likeTermsInTree(root: Node): boolean {
  const vars = variables(root);
  const pts = vars.length === 0 ? [[]] : samplePoints(vars, {}, 16);
  let found = false;
  walk(root, (x) => {
    if (found || !isSum(x)) return;
    const ts = sumTerms(x);
    if (ts.length < 2) return;
    const fns = ts.map((t) => compile(t, vars));
    for (let i = 0; i < ts.length && !found; i++) {
      for (let j = i + 1; j < ts.length && !found; j++) {
        let first: number | null = null;
        let n = 0;
        let same = true;
        for (const p of pts) {
          const a = fns[i]!(...p);
          const b = fns[j]!(...p);
          if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) < 1e-12) continue;
          const r = a / b;
          n++;
          if (first === null) first = r;
          else if (Math.abs(r - first) > 1e-7 * Math.max(1, Math.abs(first))) { same = false; break; }
        }
        const need = vars.length === 0 ? 1 : 3;
        if (same && n >= need && first !== null && Math.abs(first) > 1e-12) found = true;
      }
    }
  });
  return found;
}

function hasProductWithSum(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad) return;
    if (n.k === 'bin' && n.op === '*' && (isSum(stripSign(n.a)) || isSum(stripSign(n.b)))) bad = true;
    if (n.k === 'bin' && n.op === '^' && isSum(stripSign(n.a)) && n.b.k === 'num' && Number.isInteger(n.b.v) && n.b.v >= 2) bad = true;
    if (n.k === 'neg' && isSum(n.a)) bad = true;
    if (n.k === 'bin' && n.op === '-' && isSum(n.b)) bad = true;
  });
  return bad;
}

/** Quita signo y coeficientes numéricos del nivel superior. */
function stripCoef(n: Node): Node {
  if (n.k === 'neg') return stripCoef(n.a);
  if (n.k === 'bin' && n.op === '*') {
    if (!hasVars(n.a)) return stripCoef(n.b);
    if (!hasVars(n.b)) return stripCoef(n.a);
  }
  if (n.k === 'bin' && n.op === '/' && !hasVars(n.b)) return stripCoef(n.a);
  return n;
}

function factorCount(n: Node): number {
  switch (n.k) {
    case 'neg': return factorCount(n.a);
    case 'var': return 1;
    case 'bin':
      if (n.op === '*') return factorCount(n.a) + factorCount(n.b);
      if (n.op === '/') return factorCount(n.a) + factorCount(n.b);
      if (n.op === '^') {
        if (n.b.k === 'num' && Number.isInteger(n.b.v) && n.b.v >= 1) return n.b.v * factorCount(n.a);
        return hasVars(n) ? 1 : 0;
      }
      return hasVars(n) ? 1 : 0;
    default:
      return hasVars(n) ? 1 : 0;
  }
}

function hasVarDenominator(t: Node): boolean {
  switch (t.k) {
    case 'neg': return hasVarDenominator(t.a);
    case 'bin':
      if (t.op === '/') return hasVars(t.b) || hasVarDenominator(t.a);
      if (t.op === '*') return hasVarDenominator(t.a) || hasVarDenominator(t.b);
      return false;
    default: return false;
  }
}

function singleFractionViolation(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad) return;
    if (isSum(n)) {
      const ts = sumTerms(n);
      if (ts.length >= 2 && ts.some(hasVarDenominator)) bad = true;
    }
    if (n.k === 'bin' && n.op === '/') {
      const inner = (m: Node): void => {
        walk(m, (x) => {
          if (x.k === 'bin' && x.op === '/' && hasVars(x.b)) bad = true;
        });
      };
      inner(n.a);
      inner(n.b);
    }
  });
  return bad;
}

function negativeExponent(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad || !(n.k === 'bin' && n.op === '^')) return;
    const e = n.b;
    if (e.k === 'neg') { bad = true; return; }
    if (!hasVars(e)) {
      const v = evalReal(e, {});
      if (Number.isFinite(v) && v < 0) bad = true;
    }
  });
  return bad;
}

function radicalInDenominator(root: Node): boolean {
  let bad = false;
  const hasRad = (m: Node): boolean => {
    let r = false;
    walk(m, (x) => {
      if (isRadical(x)) r = true;
      if (x.k === 'bin' && x.op === '^' && !(x.b.k === 'num' && Number.isInteger(x.b.v)) && !(x.b.k === 'neg' && x.b.a.k === 'num' && Number.isInteger(x.b.a.v))) {
        if (!hasVars(x.b) || x.b.k === 'bin') r = true;
      }
    });
    return r;
  };
  walk(root, (n) => {
    if (n.k === 'bin' && n.op === '/' && hasRad(n.b)) bad = true;
    // x^(−1/2) y (√x)^(−1) también dejan el radical abajo.
    if (n.k === 'bin' && n.op === '^' && !hasVars(n.b)) {
      const e = evalReal(n.b, {});
      if (e < 0 && (!Number.isInteger(e) || hasRad(n.a))) bad = true;
    }
  });
  return bad;
}

function literalArithmetic(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad) return;
    if (isSum(n)) {
      const ts = sumTerms(n);
      if (ts.filter(isRatLit).length >= 2) bad = true;
      if (ts.some((t) => t.k === 'num' && t.v === 0)) bad = true;
    } else if (n.k === 'bin' && n.op === '*') {
      const fs = mulFactors(n);
      if (fs.filter(isRatLit).length >= 2) bad = true;
      if (fs.some((f) => f.k === 'num' && (f.v === 1 || f.v === 0))) bad = true;
      // coeficiente entero contra un denominador entero dentro del mismo producto: (x/4)*2
      const ints = fs.filter(isSignedInt);
      for (const f of fs) {
        if (f.k === 'bin' && f.op === '/' && isSignedInt(f.b)) {
          for (const g of mulFactors(f.a).concat(ints)) if (isSignedInt(g) && gcd(intVal(g), intVal(f.b)) > 1) bad = true;
        }
      }
    } else if (n.k === 'bin' && n.op === '/') {
      if (isRatLit(n.a) && isRatLit(n.b)) {
        if (!(isSignedInt(n.a) && isSignedInt(n.b))) bad = true;
        else if (gcd(intVal(n.a), intVal(n.b)) !== 1 || Math.abs(intVal(n.b)) === 1) bad = true;
      } else if (isRatLit(n.b) && isSignedInt(n.b)) {
        // coeficiente entero del numerador contra el denominador numérico: 2x/4
        const lits = mulFactors(n.a).filter((f) => isSignedInt(f));
        for (const l of lits) if (gcd(intVal(l), intVal(n.b)) > 1) bad = true;
      }
    } else if (n.k === 'bin' && n.op === '^') {
      if (isRatLit(n.a) && isRatLit(n.b)) bad = true;
      if (n.b.k === 'num' && (n.b.v === 1 || n.b.v === 0)) bad = true;
    }
    if (n.k === 'bin' && n.op === '/' && n.b.k === 'num' && n.b.v === 1) bad = true;
  });
  return bad;
}

function nestedFractions(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad || !(n.k === 'bin' && n.op === '/')) return;
    const inner = (m: Node): void => {
      walk(m, (x) => {
        if (x.k === 'bin' && x.op === '/') bad = true;
      });
    };
    inner(n.a);
    inner(n.b);
  });
  return bad;
}

/** ¿Algún factor es una suma de la que aún se puede extraer un factor común (número o potencia de variable)? */
function hasCommonFactorInSum(root: Node): boolean {
  const parts = (t: Node): { c: number; vars: Map<string, number> } => {
    let c = 1;
    const vars = new Map<string, number>();
    for (const f of mulFactors(t)) {
      if (isInt(f)) c *= (f as { v: number }).v;
      else if (f.k === 'var') vars.set(f.name, (vars.get(f.name) ?? 0) + 1);
      else if (f.k === 'bin' && f.op === '^' && f.a.k === 'var' && isInt(f.b)) {
        vars.set(f.a.name, (vars.get(f.a.name) ?? 0) + (f.b as { v: number }).v);
      }
    }
    return { c, vars };
  };
  const bad = (sum: Node): boolean => {
    const ts = sumTerms(sum).map(parts);
    if (ts.length < 2) return false;
    let g = 0;
    for (const t of ts) g = gcd(g, t.c);
    if (g > 1) return true;
    for (const name of ts[0]!.vars.keys()) if (ts.every((t) => (t.vars.get(name) ?? 0) >= 1)) return true;
    return false;
  };
  let found = false;
  const visit = (n: Node): void => {
    for (const f of mulFactors(n)) {
      const base = f.k === 'bin' && f.op === '^' && isInt(f.b) ? f.a : f;
      if (isSum(base)) { if (bad(base)) found = true; }
      else if (f.k === 'bin' && f.op === '/') { visit(f.a); visit(f.b); }
    }
  };
  visit(root);
  return found;
}

/* ------------------------------------------------------------------ */
/*  Bases repetidas y factores comunes                                  */
/* ------------------------------------------------------------------ */

/** Hojas (con lado numerador/denominador) de una cadena de productos, cocientes y potencias numéricas. */
function baseLeaves(root: Node): { key: string; side: 1 | -1 }[] {
  const out: { key: string; side: 1 | -1 }[] = [];
  const go = (n: Node, side: 1 | -1): void => {
    if (n.k === 'neg') go(n.a, side);
    else if (n.k === 'bin' && n.op === '*') { go(n.a, side); go(n.b, side); }
    else if (n.k === 'bin' && n.op === '/') { go(n.a, side); go(n.b, (-side) as 1 | -1); }
    else if (n.k === 'bin' && n.op === '^' && !hasVars(n.b) && Number.isFinite(evalReal(n.b, {}))) {
      go(n.a, evalReal(n.b, {}) < 0 ? ((-side) as 1 | -1) : side);
    } else if (n.k === 'call' && (n.fn === 'sqrt' || n.fn === 'cbrt')) go(n.args[0]!, side);
    else if (n.k === 'call' && n.fn === 'root' && !hasVars(n.args[0]!)) go(n.args[1]!, side);
    else if (hasVars(n)) out.push({ key: toExpr(n), side });
  };
  go(root, 1);
  return out;
}

/** 'cancel' si una base se repite arriba y abajo; 'combine' si se repite en el mismo lado; null si no hay repetición. */
function repeatedBase(root: Node): 'cancel' | 'combine' | null {
  let res: 'cancel' | 'combine' | null = null;
  walk(root, (n) => {
    if (res === 'cancel' || !(n.k === 'bin' && (n.op === '*' || n.op === '/'))) return;
    const leaves = baseLeaves(n);
    const by = new Map<string, Set<number>>();
    const cnt = new Map<string, number>();
    for (const l of leaves) {
      if (!by.has(l.key)) by.set(l.key, new Set());
      by.get(l.key)!.add(l.side);
      cnt.set(l.key, (cnt.get(l.key) ?? 0) + 1);
    }
    for (const [k, c] of cnt) {
      if (c < 2) continue;
      res = by.get(k)!.size > 1 ? 'cancel' : (res ?? 'combine');
    }
  });
  return res;
}

type Q = [number, number];
const qnorm = (n: number, d: number): Q => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
};
const qsub = (a: Q, b: Q): Q => qnorm(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const qmul = (a: Q, b: Q): Q => qnorm(a[0] * b[0], a[1] * b[1]);
const qdiv = (a: Q, b: Q): Q => qnorm(a[0] * b[1], a[1] * b[0]);

/** Coeficientes racionales (de menor a mayor grado) de f(t) si es un polinomio de grado ≤ 12; si no, null. */
function polyCoefs(f: (t: number) => number): Q[] | null {
  const N = 15;
  const v: number[] = [];
  for (let k = 0; k < N; k++) {
    const y = f(k);
    if (!Number.isFinite(y)) return null;
    v.push(y);
  }
  const scale = Math.max(1, ...v.map(Math.abs));
  const diffs: number[] = [];
  let cur = v.slice();
  for (let j = 0; j < N; j++) {
    diffs.push(cur[0]!);
    cur = cur.slice(1).map((y, i) => y - cur[i]!);
  }
  let deg = -1;
  for (let j = 0; j < N; j++) if (Math.abs(diffs[j]!) > 1e-7 * scale) deg = j;
  if (deg > 12) return null;
  if (deg < 0) return [[0, 1]];
  // Newton → monomios: Σ Δ^j · x(x-1)…(x-j+1)/j!
  let coefs: number[] = new Array(deg + 1).fill(0);
  let basis: number[] = [1];
  let fact = 1;
  for (let j = 0; j <= deg; j++) {
    if (j > 0) fact *= j;
    basis.forEach((b, i) => { coefs[i] = coefs[i]! + (diffs[j]! * b) / fact; });
    const next: number[] = new Array(basis.length + 1).fill(0);
    basis.forEach((b, i) => { next[i + 1] = next[i + 1]! + b; next[i] = next[i]! - j * b; });
    basis = next;
  }
  const out: Q[] = [];
  for (const c of coefs) {
    let q: Q | null = null;
    for (let d = 1; d <= 720 && !q; d++) {
      const n = c * d;
      if (Math.abs(n - Math.round(n)) < 1e-6 * Math.max(1, Math.abs(n))) q = qnorm(Math.round(n), d);
    }
    if (!q) return null;
    out.push(q);
  }
  coefs = [];
  return out;
}

function polyTrim(p: Q[]): Q[] {
  const r = p.slice();
  while (r.length > 0 && r[r.length - 1]![0] === 0) r.pop();
  return r;
}

function polyGcdDegree(a0: Q[], b0: Q[]): number {
  let a = polyTrim(a0);
  let b = polyTrim(b0);
  if (a.length === 0 || b.length === 0) return 0;
  let guard = 0;
  while (b.length > 0 && guard++ < 40) {
    // a mod b
    const r = a.slice();
    while (r.length >= b.length && r.length > 0) {
      const f = qdiv(r[r.length - 1]!, b[b.length - 1]!);
      const sh = r.length - b.length;
      for (let i = 0; i < b.length; i++) r[sh + i] = qsub(r[sh + i]!, qmul(f, b[i]!));
      r.pop();
      while (r.length > 0 && r[r.length - 1]![0] === 0) r.pop();
    }
    a = b;
    b = r;
  }
  return a.length - 1;
}

/** ¿Algún cociente de polinomios del árbol tiene numerador y denominador con un factor común no constante? */
function commonPolyFactor(root: Node): boolean {
  let found = false;
  walk(root, (n) => {
    if (found || !(n.k === 'bin' && n.op === '/')) return;
    const vs = [...new Set([...variables(n.a), ...variables(n.b)])];
    if (vs.length === 0 || vs.length > 3) return;
    const fixes = [[3, 5, 7], [4, 6, 9]];
    for (const v of vs) {
      const others = vs.filter((o) => o !== v);
      let all = true;
      for (const fx of vs.length === 1 ? [[]] : fixes) {
        const order = [v, ...others];
        const vals = (t: number): number[] => [t, ...others.map((_, i) => fx[i] ?? 3)];
        const fa = compile(n.a, order);
        const fb = compile(n.b, order);
        const pa = polyCoefs((t) => fa(...vals(t)));
        const pb = polyCoefs((t) => fb(...vals(t)));
        if (!pa || !pb || polyGcdDegree(pa, pb) < 1) { all = false; break; }
      }
      if (all) { found = true; return; }
    }
  });
  return found;
}

/** ¿Hay alguna división entre una expresión con variables? */
function hasVariableDenominator(root: Node): boolean {
  let found = false;
  walk(root, (n) => {
    if (n.k === 'bin' && n.op === '/' && hasVars(n.b)) found = true;
  });
  return found;
}

/** Divisor con variables: `a/(x + 1)` o una potencia negativa de algo con variables, `(x + 1)^(-1)`. */
function variableDivisor(n: Node): Node | null {
  if (n.k !== 'bin') return null;
  if (n.op === '/') return hasVars(n.b) ? n.b : null;
  if (n.op !== '^' || !hasVars(n.a) || hasVars(n.b)) return null;
  return evalReal(n.b, {}) < 0 ? n.a : null;
}

const dividesByVariable = (n: Node): boolean => variableDivisor(n) !== null;

/** ¿Algún divisor con variables contiene a su vez una división entre variables? (fracción dentro de otra). */
const stackedDivisor = (n: Node): boolean => {
  const d = variableDivisor(n);
  return d !== null && some(d, dividesByVariable);
};

/** Numerador de la fracción de nivel superior (con signo o factor numérico al frente), si la hay. */
function topNumerator(n: Node): Node | null {
  if (n.k === 'neg') return topNumerator(n.a);
  if (n.k === 'bin' && n.op === '/') return n.a;
  if (n.k === 'bin' && n.op === '*') {
    if (!hasVars(n.a)) return topNumerator(n.b);
    if (!hasVars(n.b)) return topNumerator(n.a);
  }
  return null;
}

/** Sustitución sin efectuar: (2x)^2, (−x)^3, (x^2)^3, −2(−x) o −(−x). */
function unexpandedPower(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (n.k === 'neg' && n.a.k === 'neg' && hasVars(n)) bad = true;
    if (n.k !== 'bin') return;
    if (n.op === '*' && n.b.k === 'neg' && hasVars(n.b)) bad = true;
    if (n.op !== '^' || !isInt(n.b) || !hasVars(n.a)) return;
    const base = n.a;
    if (base.k === 'neg' || (base.k === 'bin' && (base.op === '*' || base.op === '/' || base.op === '^'))) bad = true;
  });
  return bad;
}

/** ¿Alguna suma tiene un término que aún es «número por paréntesis» (o un paréntesis restado)? */
function pendingParentheses(root: Node): boolean {
  let bad = false;
  walk(root, (n) => {
    if (bad || !isSum(n) || n.k !== 'bin') return;
    if (n.op === '-' && isSum(n.b)) bad = true;
    for (const side of [n.a, n.b]) {
      if (side.k === 'neg' && isSum(side.a)) bad = true;
      const fs = mulFactors(side);
      if (fs.length >= 2 && fs.some(isRatLit) && fs.some(isSum)) bad = true;
    }
  });
  return bad;
}

const TRIG_FNS = new Set<FnName>([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'asin', 'acos', 'atan', 'acot', 'asec', 'acsc',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
]);

/** Lo que una respuesta algebraica no lleva. */
const TRANSCENDENTAL: ((n: Node) => boolean)[] = [
  (n) => n.k === 'call' && (n.fn === 'ln' || n.fn === 'log' || n.fn === 'logb'),
  (n) => (isExpCall(n) && hasVars(n)) || (n.k === 'bin' && n.op === '^' && hasVars(n.b)),
  (n) => n.k === 'call' && TRIG_FNS.has(n.fn),
];

/** Mensaje si la expresión (ya equivalente) no cumple la forma pedida; null si la cumple. */
export function exprFormViolation(form: ExprForm, written: Node, model: Node): string | null {
  if (sameUpToOrder(written, model)) return null;
  const student = expAsPower(written);
  const expected = expAsPower(model);
  if (sameUpToOrder(student, expected)) return null;
  switch (form) {
    case 'algebraic': {
      // Solo cuenta lo que la respuesta escrita tiene y la modelo no.
      const extra = (t: (n: Node) => boolean): boolean => some(student, t) && !some(expected, t);
      if (TRANSCENDENTAL.some(extra)) {
        return 'Falta un paso: escribe el resultado solo con operaciones algebraicas, sin logaritmos, exponenciales ni funciones trigonométricas';
      }
      if (extra(dividesByVariable)) return 'Falta un paso: termina de simplificar, el resultado no lleva variables en el denominador';
      return extra(stackedDivisor) ? 'Falta un paso: quita la fracción que quedó dentro de otra' : null;
    }
    case 'expanded':
      if (hasProductWithSum(student)) return 'Desarrolla los productos y las potencias de paréntesis';
      if (hasVariableDenominator(student) && !hasVariableDenominator(expected)) {
        return 'Efectúa la división: el resultado no lleva variables en el denominador';
      }
      if (unexpandedPower(student) && !unexpandedPower(expected)) return 'Efectúa las potencias y los signos que quedaron entre paréntesis';
      if (literalArithmetic(student) && !literalArithmetic(expected)) return 'Efectúa las operaciones entre números y simplifica';
      {
        let zero = false;
        walk(student, (n) => { if (isSum(n) && sumTerms(n).some((t) => t.k === 'num' && t.v === 0)) zero = true; });
        if (zero) return 'Quita los términos que valen cero';
      }
      if (likeTermsInTree(student)) return 'Combina los términos semejantes';
      return null;
    case 'factored': {
      const top = stripCoef(student);
      const sc = factorCount(student);
      const ec = factorCount(expected);
      if (ec >= 2 && isSum(top)) return 'Escribe la expresión como un producto de factores';
      if (sc < ec) return 'Aún se puede factorizar más';
      if (hasCommonFactorInSum(student)) return 'Aún se puede extraer un factor común';
      // Multiplicar y dividir por lo mismo no factoriza: «(x² − 4)(x + 1)/(x + 1)».
      if (repeatedBase(student) === 'cancel' && repeatedBase(expected) !== 'cancel') return 'Aún hay factores comunes que se pueden cancelar';
      return null;
    }
    case 'single-fraction':
      if (singleFractionViolation(student)) return 'Escribe el resultado como una sola fracción';
      return commonPolyFactor(student) ? 'Aún hay factores comunes que se pueden cancelar' : null;
    case 'single-fraction-expanded': {
      if (singleFractionViolation(student)) return 'Escribe el resultado como una sola fracción';
      const num = topNumerator(student);
      if (num) {
        if (hasProductWithSum(num)) return 'Desarrolla el numerador: multiplica y quita los paréntesis';
        let zero = false;
        walk(num, (n) => { if (isSum(n) && sumTerms(n).some((t) => t.k === 'num' && t.v === 0)) zero = true; });
        if (zero) return 'Quita del numerador los términos que valen cero';
        if (likeTermsInTree(num)) return 'Combina los términos semejantes del numerador';
      } else if (hasVariableDenominator(expected) || negativeExponent(student)) {
        return 'Escribe el resultado como una sola fracción';
      }
      return commonPolyFactor(student) ? 'Aún hay factores comunes que se pueden cancelar' : null;
    }
    case 'positive-exponents':
      if (negativeExponent(student)) return 'Escribe la respuesta solo con exponentes positivos';
      return repeatedBase(student) ? 'Combina las potencias de la misma base' : null;
    case 'rationalized':
      return radicalInDenominator(student) ? 'Racionaliza el denominador: no deben quedar radicales abajo' : null;
    case 'simplified': {
      if (pendingParentheses(student) && !hasProductWithSum(expected)) return 'Quita los paréntesis y simplifica';
      if (literalArithmetic(student)) return 'Efectúa las operaciones entre números y simplifica';
      if (likeTermsInTree(student)) return 'Combina los términos semejantes';
      if (nestedFractions(student)) return 'Simplifica las fracciones anidadas';
      // Si el resultado simplificado no lleva fracciones con variables abajo, la respuesta tampoco
      // (evita aceptar la copia del enunciado, p. ej. (1 - cos 6x)/sen 6x en vez de tan 3x).
      if (hasVariableDenominator(student) && !hasVariableDenominator(expected)) {
        return 'Aún se puede simplificar: el resultado no lleva fracciones con variables en el denominador';
      }
      {
        const rb = repeatedBase(student);
        if (rb === 'cancel') return 'Aún hay factores comunes que se pueden cancelar';
        if (rb === 'combine') return 'Combina las potencias de la misma base';
        if (commonPolyFactor(student)) return 'Aún hay factores comunes que se pueden cancelar';
      }
      if (countNodes(student) > 1.6 * countNodes(expected) + 4) return 'Tu respuesta es correcta, pero aún se puede simplificar más';
      return null;
    }
  }
}

