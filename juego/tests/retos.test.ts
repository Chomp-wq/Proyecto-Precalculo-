import { describe, expect, it } from 'vitest';
import { generarReto, RETO_KINDS, TRIG_ANGLES, type Reto } from '../src/core/retos';

const unm = (s: string) => s.replace(/−/g, '-');
/** Valor numérico de textos como "√3/2", "−1/2", "5", "x = 3/2", "(1, −2)" (primer número). */
function val(s: string): number {
  s = unm(s).replace(/^x = /, '');
  const neg = s.startsWith('-'); if (neg) s = s.slice(1);
  const v = (t: string) => (t === '√2' ? Math.SQRT2 : t === '√3' ? Math.sqrt(3) : Number(t));
  const [a, b] = s.split('/');
  return (neg ? -1 : 1) * (v(a) / (b ? Number(b) : 1));
}
const SUPR: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
const unsup = (s: string) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (c) => SUPR[c]);

function expected(r: Reto): (opt: string) => boolean {
  const p = r.params;
  switch (r.kind) {
    case 'poly': return (o) => val(o) === p[0] * p[3] ** 2 + p[1] * p[3] + p[2];
    case 'slope': return (o) => Math.abs(val(o) - (p[3] - p[1]) / (p[2] - p[0])) < 1e-9;
    case 'vertex': { const h = -p[1] / (2 * p[0]), k = p[0] * h * h + p[1] * h + p[2];
      return (o) => { const m = unm(o).match(/\((-?\d+), (-?\d+)\)/)!; return +m[1] === h && +m[2] === k; }; }
    case 'linear': { const x = (p[2] - p[1]) / p[0]; return (o) => Math.abs(val(o) - x) < 1e-9; }
    case 'trig': { const f = [Math.sin, Math.cos, Math.tan][p[0]]; return (o) => Math.abs(val(o) - f((p[1] * Math.PI) / 180)) < 1e-9; }
    case 'log': { const v = Math.log(p[1]) / Math.log(p[0]) * (p[2] ? -1 : 1); return (o) => Math.abs(val(o) - Math.round(v)) < 1e-9 && Math.abs(v - Math.round(v)) < 1e-9; }
    case 'exp': { const e = p[0] === 0 ? p[1] + p[2] : p[0] === 1 ? p[1] - p[2] : p[1] * p[2];
      return (o) => { const t = unsup(o); const n = t === 'x' ? 1 : t === '1' ? 0 : Number(t.slice(1)); return n === e; }; }
    case 'domain': { const a = p[1] / p[0]; return (o) => unm(o) === `x ≥ ${unm(String(a))}`; }
    case 'comp': { const f = (t: number) => p[0] * t + p[1], g = (t: number) => p[2] * t * t + p[3]; return (o) => val(o) === f(g(p[4])); }
    case 'abs': return (o) => val(o) === Math.abs(p[0] * p[2] + p[1]);
    case 'vec': return (o) => val(o) === Math.hypot(p[0], p[1]);
    case 'det': return (o) => val(o) === p[0] * p[3] - p[1] * p[2];
    case 'inverse': { const a = p[0], b = p[1]; // f⁻¹(x) = (x − b)/a: se evalúa en x = 3a + b → 3
      return (o) => { const t = unm(unsup(o)).replace(/^f-1\(x\) = /, ''); const m = t.match(/^\(x ([+-]) (\d+)\)\/(\d+)$/); if (!m) return false;
        const c = (m[1] === '+' ? 1 : -1) * Number(m[2]); return Number(m[3]) === a && c === -b; }; }
  }
}

describe('retos', () => {
  for (const kind of RETO_KINDS) {
    it(`${kind}: 300 semillas correctas y bien formateadas`, () => {
      for (let seed = 1; seed <= 300; seed++) {
        const r = generarReto(kind, seed);
        const txt = [r.prompt, ...r.options].join(' | ');
        expect(r.options).toHaveLength(4);
        expect(new Set(r.options).size, txt).toBe(4);
        const ok = expected(r);
        expect(ok(r.options[r.correct]), `seed ${seed}: ${txt}`).toBe(true);
        const nOk = r.options.filter((o) => { try { return ok(o); } catch { return false; } }).length;
        expect(nOk, `una sola correcta, seed ${seed}: ${txt}`).toBe(1);
        expect(txt).not.toMatch(/sin/i);
        expect(txt).not.toContain('+ −');
        expect(txt).not.toContain('+ -');
        expect(txt).not.toMatch(/(^|[^\d.])1x/);
        expect(txt).not.toMatch(/\bundefined|NaN\b/);
      }
    });
  }
  it('es determinista', () => { expect(generarReto('trig', 5)).toEqual(generarReto('trig', 5)); });
  it('ángulos notables cubiertos', () => { expect(TRIG_ANGLES.length).toBeGreaterThan(10); });
});
