import { describe, expect, it } from 'vitest';
import { previewOf } from '@/content-ui/input/preview';
import { glyphsOf } from '@/content-ui/input/display';

const ok = (text: string, mode: Parameters<typeof previewOf>[1] = 'expr') => {
  const r = previewOf(text, mode);
  if (r.kind !== 'ok') throw new Error(`${text}: ${JSON.stringify(r)}`);
  return r.latex;
};
const err = (text: string, mode: Parameters<typeof previewOf>[1] = 'expr') => {
  const r = previewOf(text, mode);
  if (r.kind !== 'error') throw new Error(`${text}: ${JSON.stringify(r)}`);
  return r.message;
};

describe('vista previa', () => {
  it('vacío', () => {
    expect(previewOf('', 'expr')).toEqual({ kind: 'empty' });
    expect(previewOf('   ', 'interval')).toEqual({ kind: 'empty' });
  });
  it('expresiones: muestra cómo se entendió', () => {
    expect(ok('3x^2/(x+1)')).toBe('\\frac{3x^{2}}{x+1}');
    expect(ok('1/2x')).toBe('\\frac{1}{2}x');
    expect(ok('sqrt(2)/2')).toBe('\\frac{\\sqrt{2}}{2}');
    expect(ok('sin(x)')).toContain('operatorname{sen}');
    expect(ok('dne')).toBe('\\text{no existe}');
  });
  it('errores con mensaje en español', () => {
    expect(err('3x^')).toMatch(/Falta/);
    expect(err('(2+')).toMatch(/Falta/);
  });
  it('ecuaciones', () => {
    expect(ok('y=2x+1', 'equation')).toBe('y = 2x+1');
    expect(err('y=', 'equation')).toMatch(/lado/);
    expect(err('y=1=2', 'equation')).toMatch(/un solo signo/);
    expect(ok('x^2+y^2=1', 'equation')).toContain('=');
  });
  it('complejos', () => {
    expect(ok('2+3i', 'complex')).toBe('2+3i');
  });
  it('conjuntos con ±', () => {
    expect(ok('2,-3', 'set')).toBe('2,\\ -3');
    expect(ok('±2', 'set')).toBe('\\pm 2');
    expect(ok('1±sqrt(2)', 'set')).toBe('1\\pm \\sqrt{2}');
    expect(err('2,', 'set')).toMatch(/coma/);
  });
  it('intervalos', () => {
    expect(ok('(-inf, 2] U (3, inf)', 'interval')).toBe('(-\\infty,\\ 2] \\cup (3,\\ \\infty)');
    expect(ok('[1,4)', 'interval')).toBe('[1,\\ 4)');
    expect(ok('R', 'interval')).toBe('\\mathbb{R}');
    expect(ok('vacio', 'interval')).toBe('\\varnothing');
    expect(ok('{2,3}', 'interval')).toBe('\\left\\{2,\\ 3\\right\\}');
    expect(ok('[0,pi/2]', 'interval')).toContain('\\frac{\\pi}{2}');
    expect(err('(1,2', 'interval')).toMatch(/cerrar/);
    expect(err('(1)', 'interval')).toMatch(/dos extremos/);
    expect(err('(1,2) U', 'interval')).toMatch(/unión/);
  });
});

describe('glifos del campo', () => {
  const labels = (t: string, mode: Parameters<typeof glyphsOf>[1] = 'expr') => glyphsOf(t, mode).map((g) => g.label);
  it('sustituye por símbolos amables', () => {
    expect(labels('2*pi')).toEqual(['2', '·', 'π']);
    expect(labels('sqrt(2)')).toEqual(['√(', '2', ')']);
    expect(labels('-inf')).toEqual(['−', '∞']);
    expect(labels('sin(x)')).toEqual(['sen(', 'x', ')']);
    expect(labels('arcsin(x)')[0]).toBe('arcsen(');
    expect(labels('dne')).toEqual(['no existe']);
    expect(labels('theta')).toEqual(['θ']);
    expect(labels('R U'.replace(' U', ''), 'interval')).toEqual(['ℝ']);
    expect(labels('(1,2) U (3,4)', 'interval')).toContain('∪');
  });
  it('un glifo por unidad, con los índices del texto', () => {
    const g = glyphsOf('sqrt(2)+pi');
    expect(g.map((x) => [x.start, x.end])).toEqual([[0, 5], [5, 6], [6, 7], [7, 8], [8, 10]]);
  });
  it('exponentes y subíndices', () => {
    const g = glyphsOf('x^2+1');
    expect(g.map((x) => !!x.sup)).toEqual([false, true, true, false, false]);
    const h = glyphsOf('x^(n+1)-2');
    expect(h.filter((x) => x.sup).map((x) => x.label).join('')).toBe('^(n+1)');
    const l = glyphsOf('log_2(x)');
    expect(l.map((x) => !!x.sub)).toEqual([false, true, false, false, false]);
  });
});
