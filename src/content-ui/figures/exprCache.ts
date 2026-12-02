import { compile, variables } from '@/core/math';

/** Cierre compilado: (x, y, …parámetros) → número. */
export type Compiled = (...v: number[]) => number;

const cache = new Map<string, Compiled>();

/**
 * Compila una vez por (expresión, variables). Lanza MathSyntaxError si es inválida.
 * Las variables `vars` van primero; luego los nombres de parámetros.
 */
export function compiled(expr: string, vars: string[]): Compiled {
  const key = `${vars.join(',')}\u0000${expr}`;
  let f = cache.get(key);
  if (!f) {
    const unknown = variables(expr).filter((v) => !vars.includes(v));
    if (unknown.length) throw new Error(`Variable desconocida: ${unknown.join(', ')}`);
    f = compile(expr, vars) as Compiled;
    if (cache.size > 800) cache.clear();
    cache.set(key, f);
  }
  return f;
}

/** Valor de un campo `number | string` del spec, con los parámetros como ámbito. */
export function scalar(v: number | string, params: Record<string, number> | undefined): number {
  if (typeof v === 'number') return v;
  const names = params ? Object.keys(params) : [];
  const f = compiled(v, names);
  return f(...names.map((n) => params![n]));
}

export interface ParamScope {
  names: string[];
  values: number[];
}

export function scopeOf(params: Record<string, number> | undefined): ParamScope {
  const names = params ? Object.keys(params) : [];
  return { names, values: names.map((n) => params![n]) };
}

/** Compila `expr` en las variables `vars` y fija los parámetros: devuelve g(...vars). */
export function bind(expr: string, vars: string[], scope: ParamScope): (...v: number[]) => number {
  const f = compiled(expr, [...vars, ...scope.names]);
  const pv = scope.values;
  if (vars.length === 1) return (a: number) => f(a, ...pv);
  if (vars.length === 2) return (a: number, b: number) => f(a, b, ...pv);
  return (...v: number[]) => f(...v, ...pv);
}
