/** Evaluador mínimo de sintaxis del motor, SOLO para las pruebas del kit. */

export function evalExpr(src: string, vars: Record<string, number> = {}): number {
  const tokens = src.match(/\d+\.?\d*|\.\d+|[a-zA-Z_]+|[-+*/^(),]/g) ?? [];
  let i = 0;
  const peek = () => tokens[i];
  const eat = () => tokens[i++];
  const isStart = (t: string | undefined) => t !== undefined && /^(\d|\.|[a-zA-Z_]|\()/.test(t);

  function expr(): number {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = eat();
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t === '*') {
        eat();
        v *= unary();
      } else if (t === '/') {
        eat();
        v /= unary();
      } else if (isStart(t)) v *= unary();
      else return v;
    }
  }
  function unary(): number {
    if (peek() === '-') {
      eat();
      return -unary();
    }
    if (peek() === '+') {
      eat();
      return unary();
    }
    return power();
  }
  function power(): number {
    const b = atom();
    if (peek() === '^') {
      eat();
      return b ** unary();
    }
    return b;
  }
  function atom(): number {
    const t = eat();
    if (t === undefined) throw new Error(`expresión incompleta: ${src}`);
    if (t === '(') {
      const v = expr();
      if (eat() !== ')') throw new Error(`falta ) en ${src}`);
      return v;
    }
    if (/^[\d.]/.test(t)) return Number(t);
    if (t === 'pi') return Math.PI;
    if (t === 'sqrt') {
      eat();
      const v = expr();
      eat();
      return Math.sqrt(v);
    }
    if (t in vars) return vars[t];
    throw new Error(`símbolo desconocido "${t}" en ${src}`);
  }
  const v = expr();
  if (i !== tokens.length) throw new Error(`sobran símbolos en "${src}"`);
  return v;
}

/** Convierte LaTeX simple (el que produce el kit) a sintaxis del motor y lo evalúa. */
export function evalLatex(src: string, vars: Record<string, number> = {}): number {
  let s = src
    .replace(/\\left|\\right/g, '')
    .replace(/\{,\}/g, '')
    .replace(/\\\$/g, '')
    .replace(/\\cdot/g, '*')
    .replace(/\\pi/g, ' pi ')
    .replace(/\^\\circ/g, '');
  for (let k = 0; k < 10; k++) {
    s = s
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')
      .replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)')
      .replace(/\^\{([^{}]*)\}/g, '^($1)');
  }
  return evalExpr(s, vars);
}

export const close = (a: number, b: number, eps = 1e-9): boolean => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
