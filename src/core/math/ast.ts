/**
 * AST del motor matemático.
 *
 * Forma (todos los nodos son inmutables por convención):
 *  - `num`   número no negativo (los negativos se escriben `neg(num)`).
 *  - `var`   variable libre: `x`, `A`, `theta`, `x_1`, `a_n`.
 *  - `const` constante: `pi`, `e`, `inf` y `i` (solo en modo complejo).
 *  - `neg`   menos unario.
 *  - `bin`   operación binaria `+ - * / ^` (la multiplicación implícita es un `*`).
 *  - `fact`  factorial `a!`.
 *  - `call`  función con nombre canónico (`sin`, `asin`, `ln`, `log` (base 10),
 *            `logb` con args [base, x], `sqrt`, `cbrt`, `root` con args [n, x], `abs`…).
 * Los paréntesis no existen como nodo: solo agrupan.
 */
export type FnName =
  | 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc'
  | 'asin' | 'acos' | 'atan' | 'acot' | 'asec' | 'acsc'
  | 'sinh' | 'cosh' | 'tanh' | 'asinh' | 'acosh' | 'atanh'
  | 'exp' | 'ln' | 'log' | 'logb' | 'sqrt' | 'cbrt' | 'root' | 'abs' | 'floor' | 'sign';

export type ConstName = 'pi' | 'e' | 'inf' | 'i';
export type BinOp = '+' | '-' | '*' | '/' | '^';

export type Node =
  | { k: 'num'; v: number }
  | { k: 'var'; name: string }
  | { k: 'const'; name: ConstName }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: BinOp; a: Node; b: Node }
  | { k: 'fact'; a: Node }
  | { k: 'call'; fn: FnName; args: Node[] };

export const mkNum = (v: number): Node => ({ k: 'num', v });
export const mkVar = (name: string): Node => ({ k: 'var', name });
export const mkConst = (name: ConstName): Node => ({ k: 'const', name });
export const mkNeg = (a: Node): Node => ({ k: 'neg', a });
export const mkBin = (op: BinOp, a: Node, b: Node): Node => ({ k: 'bin', op, a, b });
export const mkCall = (fn: FnName, ...args: Node[]): Node => ({ k: 'call', fn, args });
export const mkFact = (a: Node): Node => ({ k: 'fact', a });

/** Hijos directos de un nodo. */
export function children(n: Node): Node[] {
  switch (n.k) {
    case 'neg':
    case 'fact':
      return [n.a];
    case 'bin':
      return [n.a, n.b];
    case 'call':
      return n.args;
    default:
      return [];
  }
}

/** Recorre el árbol en preorden. */
export function walk(n: Node, f: (n: Node) => void): void {
  f(n);
  for (const c of children(n)) walk(c, f);
}

/** Número de nodos del árbol. */
export function countNodes(n: Node): number {
  let c = 0;
  walk(n, () => c++);
  return c;
}

/** ¿El subárbol contiene alguna variable libre? */
export function hasVars(n: Node): boolean {
  if (n.k === 'var') return true;
  for (const c of children(n)) if (hasVars(c)) return true;
  return false;
}
