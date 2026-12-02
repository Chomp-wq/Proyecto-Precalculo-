/** Utilidades generales del arnés. */

export interface Bad {
  path: string;
  what: string;
}

/** Busca NaN, ±Infinity y `undefined` dentro de arreglos, a cualquier profundidad. */
export function findNonFinite(value: unknown, path = '$', out: Bad[] = [], depth = 0): Bad[] {
  if (out.length >= 5 || depth > 12) return out;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) out.push({ path, what: String(value) });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => {
      if (v === undefined) out.push({ path: `${path}[${i}]`, what: 'undefined en un arreglo' });
      else findNonFinite(v, `${path}[${i}]`, out, depth + 1);
    });
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) findNonFinite(v, `${path}.${k}`, out, depth + 1);
  }
  return out;
}

/** JSON estable para comparar (las claves con `undefined` desaparecen). */
export function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));
}

export function short(value: unknown, n = 70): string {
  const s = typeof value === 'string' ? value : JSON.stringify(value);
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

/** Número a texto sin notación exponencial (apto para el parser del motor). */
export function numStr(v: number): string {
  if (Number.isInteger(v)) return String(v);
  const s = String(v);
  if (!s.includes('e')) return s;
  return v.toFixed(15).replace(/0+$/, '').replace(/\.$/, '');
}
