import { describe, expect, it } from 'vitest';
import { createRng, ex, fmt, Frac, Poly } from '../../../src/core/gen';
import { close, evalExpr, evalLatex } from './helpers';

const F = Frac.of;

describe('fmt (LaTeX)', () => {
  it('num', () => {
    expect(fmt.num(5)).toBe('5');
    expect(fmt.num(-5)).toBe('-5');
    expect(fmt.num(0)).toBe('0');
    expect(fmt.num(-0)).toBe('0');
    expect(fmt.num(3.5)).toBe('3.5');
    expect(fmt.num(3.14159265)).toBe('3.141593');
    expect(fmt.num(2.10)).toBe('2.1');
    expect(fmt.num(0.1 + 0.2)).toBe('0.3');
    expect(fmt.num(-0.0000001)).toBe('0');
    expect(fmt.num(F(3, 4))).toBe('\\frac{3}{4}');
    expect(fmt.num(F(-3, 4))).toBe('-\\frac{3}{4}');
    expect(fmt.num(F(6, 3))).toBe('2');
    expect(() => fmt.num(NaN)).toThrow();
  });

  it('paren / signed', () => {
    expect(fmt.paren(-3)).toBe('(-3)');
    expect(fmt.paren(3)).toBe('3');
    expect(fmt.paren(0)).toBe('0');
    expect(fmt.paren(-2.5)).toBe('(-2.5)');
    expect(fmt.paren(F(-1, 2))).toBe('\\left(-\\frac{1}{2}\\right)');
    expect(fmt.paren(F(1, 2))).toBe('\\frac{1}{2}');
    expect(fmt.paren(F(-4, 2))).toBe('(-2)');
    expect(fmt.signed(3)).toBe('+ 3');
    expect(fmt.signed(-3)).toBe('- 3');
    expect(fmt.signed(0)).toBe('+ 0');
    expect(fmt.signed(F(-1, 2))).toBe('- \\frac{1}{2}');
    expect(fmt.signed(F(1, 2))).toBe('+ \\frac{1}{2}');
  });

  it('coef', () => {
    expect(fmt.coef(1, 'x')).toBe('x');
    expect(fmt.coef(-1, 'x')).toBe('-x');
    expect(fmt.coef(3, 'x')).toBe('3x');
    expect(fmt.coef(-3, 'x')).toBe('-3x');
    expect(fmt.coef(0, 'x')).toBe('0');
    expect(fmt.coef(0, '')).toBe('0');
    expect(fmt.coef(F(1, 2), 'x')).toBe('\\frac{1}{2}x');
    expect(fmt.coef(F(-1, 2), 'x')).toBe('-\\frac{1}{2}x');
    expect(fmt.coef(5, '')).toBe('5');
    expect(fmt.coef(-5, '')).toBe('-5');
    expect(fmt.coef(F(1), 'x')).toBe('x');
    expect(fmt.coef(2.5, 'x')).toBe('2.5x');
    expect(fmt.coef(2, '3')).toBe('2 \\cdot 3');
    expect(fmt.coef(1, 'x^{2}')).toBe('x^{2}');
  });

  it('terms', () => {
    expect(fmt.terms([[3, 'x^{2}'], [-1, 'x'], [5, '']])).toBe('3x^{2} - x + 5');
    expect(fmt.terms([[0, 'x^{2}'], [0, 'x'], [0, '']])).toBe('0');
    expect(fmt.terms([])).toBe('0');
    expect(fmt.terms([[0, 'x^{2}'], [-1, 'x'], [0, '']])).toBe('-x');
    expect(fmt.terms([[-1, 'x'], [-1, '']])).toBe('-x - 1');
    expect(fmt.terms([[1, 'x'], [1, '']])).toBe('x + 1');
    expect(fmt.terms([[0, 'x'], [7, '']])).toBe('7');
    expect(fmt.terms([[F(1, 2), 'x'], [F(-3, 4), '']])).toBe('\\frac{1}{2}x - \\frac{3}{4}');
    expect(fmt.terms([[-2, 'x'], [3, 'y']])).toBe('-2x + 3y');
    expect(fmt.terms([[2.5, 'x'], [-0.5, '']])).toBe('2.5x - 0.5');
    expect(fmt.terms([[1, '']])).toBe('1');
    expect(fmt.terms([[-1, '']])).toBe('-1');
  });

  it('linear / quadratic', () => {
    expect(fmt.linear(1, 0)).toBe('x');
    expect(fmt.linear(-1, 0)).toBe('-x');
    expect(fmt.linear(0, 5)).toBe('5');
    expect(fmt.linear(0, 0)).toBe('0');
    expect(fmt.linear(2, -3)).toBe('2x - 3');
    expect(fmt.linear(2, -3, 't')).toBe('2t - 3');
    expect(fmt.linear(F(1, 2), F(-1, 3))).toBe('\\frac{1}{2}x - \\frac{1}{3}');
    expect(fmt.quadratic(1, 0, -4)).toBe('x^{2} - 4');
    expect(fmt.quadratic(-1, 1, 1)).toBe('-x^{2} + x + 1');
    expect(fmt.quadratic(0, 0, 0)).toBe('0');
    expect(fmt.quadratic(2, -3, 0)).toBe('2x^{2} - 3x');
    expect(fmt.quadratic(1, 2, 1, 'u')).toBe('u^{2} + 2u + 1');
  });

  it('frac / fracRaw', () => {
    expect(fmt.frac(6, -8)).toBe('-\\frac{3}{4}');
    expect(fmt.frac(-6, -8)).toBe('\\frac{3}{4}');
    expect(fmt.frac(6, 3)).toBe('2');
    expect(fmt.frac(0, 5)).toBe('0');
    expect(fmt.frac(1, 2)).toBe('\\frac{1}{2}');
    expect(fmt.frac(F(1, 2), 3)).toBe('\\frac{1}{6}');
    expect(() => fmt.frac(1, 0)).toThrow();
    expect(fmt.fracRaw('x+1', '2')).toBe('\\frac{x+1}{2}');
    expect(fmt.fracRaw('4', '8')).toBe('\\frac{4}{8}');
  });

  it('sqrt / sqrtFrac', () => {
    expect(fmt.sqrt(72)).toBe('6\\sqrt{2}');
    expect(fmt.sqrt(16)).toBe('4');
    expect(fmt.sqrt(7)).toBe('\\sqrt{7}');
    expect(fmt.sqrt(0)).toBe('0');
    expect(fmt.sqrt(1)).toBe('1');
    expect(fmt.sqrt(8)).toBe('2\\sqrt{2}');
    expect(() => fmt.sqrt(-1)).toThrow();
    expect(fmt.sqrtFrac(1, 2)).toBe('\\frac{\\sqrt{2}}{2}');
    expect(fmt.sqrtFrac(8, 9)).toBe('\\frac{2\\sqrt{2}}{3}');
    expect(fmt.sqrtFrac(3, 4)).toBe('\\frac{\\sqrt{3}}{2}');
    expect(fmt.sqrtFrac(4, 9)).toBe('\\frac{2}{3}');
    expect(fmt.sqrtFrac(2, 1)).toBe('\\sqrt{2}');
    expect(fmt.sqrtFrac(12, 1)).toBe('2\\sqrt{3}');
    expect(fmt.sqrtFrac(1, 3)).toBe('\\frac{\\sqrt{3}}{3}');
    expect(fmt.sqrtFrac(2, 8)).toBe('\\frac{1}{2}');
    expect(fmt.sqrtFrac(0, 5)).toBe('0');
    expect(() => fmt.sqrtFrac(-1, 2)).toThrow();
    expect(() => fmt.sqrtFrac(1, 0)).toThrow();
  });

  it('pi', () => {
    expect(fmt.pi(1)).toBe('\\pi');
    expect(fmt.pi(2)).toBe('2\\pi');
    expect(fmt.pi(-1)).toBe('-\\pi');
    expect(fmt.pi(5, 6)).toBe('\\frac{5\\pi}{6}');
    expect(fmt.pi(-1, 2)).toBe('-\\frac{\\pi}{2}');
    expect(fmt.pi(0)).toBe('0');
    expect(fmt.pi(0, 7)).toBe('0');
    expect(fmt.pi(2, 4)).toBe('\\frac{\\pi}{2}');
    expect(fmt.pi(4, 2)).toBe('2\\pi');
    expect(fmt.pi(3, -6)).toBe('-\\frac{\\pi}{2}');
    expect(fmt.pi(F(1, 2), 3)).toBe('\\frac{\\pi}{6}');
  });

  it('deg / point / vec / set', () => {
    expect(fmt.deg(30)).toBe('30^\\circ');
    expect(fmt.deg(-45)).toBe('-45^\\circ');
    expect(fmt.deg(22.5)).toBe('22.5^\\circ');
    expect(fmt.point(2, -3)).toBe('(2, -3)');
    expect(fmt.point(F(1, 2), 0)).toBe('(\\frac{1}{2}, 0)');
    expect(fmt.point(1, 2, 3)).toBe('(1, 2, 3)');
    expect(fmt.point('a', 'b')).toBe('(a, b)');
    expect(fmt.vec(1, -2, 3)).toBe('\\langle 1, -2, 3 \\rangle');
    expect(fmt.vec(0, 0)).toBe('\\langle 0, 0 \\rangle');
    expect(fmt.set([1, 2])).toBe('\\{1, 2\\}');
    expect(fmt.set([])).toBe('\\emptyset');
    expect(fmt.set([F(1, 2), -3])).toBe('\\{\\frac{1}{2}, -3\\}');
  });

  it('interval / union', () => {
    expect(fmt.interval('-inf', 2, false, true)).toBe('(-\\infty, 2]');
    expect(fmt.interval(1, 'inf', true, false)).toBe('[1, \\infty)');
    expect(fmt.interval('-inf', 'inf')).toBe('(-\\infty, \\infty)');
    expect(fmt.interval('-inf', 'inf', true, true)).toBe('(-\\infty, \\infty)');
    expect(fmt.interval(-1, 3, true, true)).toBe('[-1, 3]');
    expect(fmt.interval(-1, 3)).toBe('(-1, 3)');
    expect(fmt.interval(-1, 3, true)).toBe('[-1, 3)');
    expect(fmt.interval(F(1, 2), 1, false, true)).toBe('(\\frac{1}{2}, 1]');
    expect(fmt.interval('\\frac{\\pi}{2}', '\\pi', true, false)).toBe('[\\frac{\\pi}{2}, \\pi)');
    expect(fmt.union('(-\\infty, 1)', '(2, \\infty)')).toBe('(-\\infty, 1) \\cup (2, \\infty)');
  });

  it('dec / money / thousands', () => {
    expect(fmt.dec(3.1, 3)).toBe('3.100');
    expect(fmt.dec(3, 0)).toBe('3');
    expect(fmt.dec(1.005, 2)).toBe('1.01');
    expect(fmt.dec(-0.001, 2)).toBe('0.00');
    expect(fmt.dec(-2.5, 1)).toBe('-2.5');
    expect(fmt.dec(F(1, 3), 4)).toBe('0.3333');
    expect(fmt.dec(1e-9, 2)).toBe('0.00');
    expect(() => fmt.dec(1, -1)).toThrow();
    expect(fmt.money(1250)).toBe('\\$1{,}250.00');
    expect(fmt.money(5)).toBe('\\$5.00');
    expect(fmt.money(999.5)).toBe('\\$999.50');
    expect(fmt.money(1234567.891)).toBe('\\$1{,}234{,}567.89');
    expect(fmt.money(-1250)).toBe('-\\$1{,}250.00');
    expect(fmt.money(0)).toBe('\\$0.00');
    expect(fmt.thousands(12500)).toBe('12{,}500');
    expect(fmt.thousands(999)).toBe('999');
    expect(fmt.thousands(1000)).toBe('1{,}000');
    expect(fmt.thousands(-1234567)).toBe('-1{,}234{,}567');
    expect(fmt.thousands(1234.5)).toBe('1{,}234.5');
  });

  it('list', () => {
    expect(fmt.list([])).toBe('');
    expect(fmt.list(['a'])).toBe('a');
    expect(fmt.list(['a', 'b'])).toBe('a y b');
    expect(fmt.list(['a', 'b', 'c'])).toBe('a, b y c');
    expect(fmt.list(['a', 'b', 'c'], 'o')).toBe('a, b o c');
    expect(fmt.list(['a', 'b', 'c', 'd'])).toBe('a, b, c y d');
  });
});

describe('ex (sintaxis del motor)', () => {
  it('num / paren / signed', () => {
    expect(ex.num(5)).toBe('5');
    expect(ex.num(-5)).toBe('-5');
    expect(ex.num(2.5)).toBe('2.5');
    expect(ex.num(F(-3, 4))).toBe('-3/4');
    expect(ex.num(F(6, 3))).toBe('2');
    expect(ex.paren(-3)).toBe('(-3)');
    expect(ex.paren(3)).toBe('3');
    expect(ex.paren(F(1, 2))).toBe('(1/2)');
    expect(ex.paren(F(-1, 2))).toBe('(-1/2)');
    expect(ex.signed(3)).toBe('+ 3');
    expect(ex.signed(-3)).toBe('- 3');
    expect(ex.signed(F(-3, 4))).toBe('- 3/4');
  });

  it('coef / terms', () => {
    expect(ex.coef(1, 'x')).toBe('x');
    expect(ex.coef(-1, 'x')).toBe('-x');
    expect(ex.coef(3, 'x')).toBe('3x');
    expect(ex.coef(0, 'x')).toBe('0');
    expect(ex.coef(F(1, 2), 'x')).toBe('(1/2)x');
    expect(ex.coef(F(-1, 2), 'x')).toBe('-(1/2)x');
    expect(ex.coef(F(3, 4), '')).toBe('3/4');
    expect(ex.coef(2, '3')).toBe('2*3');
    expect(ex.coef(2, 'sqrt(3)')).toBe('2sqrt(3)');
    expect(ex.terms([[3, 'x^2'], [-1, 'x'], [5, '']])).toBe('3x^2 - x + 5');
    expect(ex.terms([[0, 'x'], [0, '']])).toBe('0');
    expect(ex.terms([[-1, 'x^3'], [F(1, 2), 'x']])).toBe('-x^3 + (1/2)x');
    expect(ex.terms([[F(-1, 2), 'x'], [F(-3, 4), '']])).toBe('-(1/2)x - 3/4');
    expect(ex.terms([[1, 'x'], [-1, '']])).toBe('x - 1');
  });

  it('linear / quadratic', () => {
    expect(ex.linear(1, 0)).toBe('x');
    expect(ex.linear(-2, 7)).toBe('-2x + 7');
    expect(ex.linear(0, 0)).toBe('0');
    expect(ex.linear(2, -3, 't')).toBe('2t - 3');
    expect(ex.quadratic(1, 0, -4)).toBe('x^2 - 4');
    expect(ex.quadratic(-1, 1, 1)).toBe('-x^2 + x + 1');
    expect(ex.quadratic(0, 0, 0)).toBe('0');
  });

  it('frac / fracRaw / sqrt / sqrtFrac', () => {
    expect(ex.frac(6, -8)).toBe('-3/4');
    expect(ex.frac(6, 3)).toBe('2');
    expect(ex.fracRaw('x+1', '2')).toBe('(x+1)/2');
    expect(ex.fracRaw('x', 'y')).toBe('x/y');
    expect(ex.fracRaw('x^2', '3')).toBe('(x^2)/3');
    expect(ex.sqrt(72)).toBe('6sqrt(2)');
    expect(ex.sqrt(16)).toBe('4');
    expect(ex.sqrt(7)).toBe('sqrt(7)');
    expect(ex.sqrt(0)).toBe('0');
    expect(ex.sqrtFrac(1, 2)).toBe('sqrt(2)/2');
    expect(ex.sqrtFrac(8, 9)).toBe('2sqrt(2)/3');
    expect(ex.sqrtFrac(4, 9)).toBe('2/3');
  });

  it('pi', () => {
    expect(ex.pi(1)).toBe('pi');
    expect(ex.pi(2)).toBe('2pi');
    expect(ex.pi(-1)).toBe('-pi');
    expect(ex.pi(5, 6)).toBe('5pi/6');
    expect(ex.pi(-1, 2)).toBe('-pi/2');
    expect(ex.pi(0)).toBe('0');
    expect(ex.pi(2, 4)).toBe('pi/2');
  });

  it('point / set / interval / union / dec', () => {
    expect(ex.point(2, -3)).toBe('(2, -3)');
    expect(ex.point(F(1, 2), 0)).toBe('(1/2, 0)');
    expect(ex.set([1, 2])).toBe('{1, 2}');
    expect(ex.interval('-inf', 2, false, true)).toBe('(-inf, 2]');
    expect(ex.interval(1, 'inf', true, false)).toBe('[1, inf)');
    expect(ex.interval('-inf', 'inf', true, true)).toBe('(-inf, inf)');
    expect(ex.interval('pi/2', 'pi', true, false)).toBe('[pi/2, pi)');
    expect(ex.union('(-inf, 1)', '(2, inf)')).toBe('(-inf, 1) U (2, inf)');
    expect(ex.dec(3.1, 3)).toBe('3.100');
  });
});

describe('fmt y ex representan el mismo valor', () => {
  it('casos fijos', () => {
    const cases: [string, string, number][] = [
      [fmt.sqrt(72), ex.sqrt(72), 6 * Math.SQRT2],
      [fmt.sqrtFrac(8, 9), ex.sqrtFrac(8, 9), (2 * Math.SQRT2) / 3],
      [fmt.pi(5, 6), ex.pi(5, 6), (5 * Math.PI) / 6],
      [fmt.pi(-1, 2), ex.pi(-1, 2), -Math.PI / 2],
      [fmt.frac(6, -8), ex.frac(6, -8), -0.75],
      [fmt.num(F(-3, 4)), ex.num(F(-3, 4)), -0.75],
      [fmt.coef(F(1, 2), '2'), ex.coef(F(1, 2), '2'), 1],
    ];
    for (const [l, e, v] of cases) {
      expect(close(evalLatex(l), v)).toBe(true);
      expect(close(evalExpr(e), v)).toBe(true);
    }
  });

  it('propiedad: terms/linear/quadratic/pi/frac coinciden numéricamente (300 casos)', () => {
    const rng = createRng('fmt-ex');
    const rc = () => (rng.bool(0.3) ? 0 : rng.bool(0.4) ? F(rng.int(-7, 7), rng.int(1, 5)) : rng.int(-9, 9));
    const val = (c: number | Frac) => (typeof c === 'number' ? c : c.toNumber());
    for (let i = 0; i < 300; i++) {
      const [a, b, c] = [rc(), rc(), rc()];
      const x = rng.int(-4, 4) + (rng.bool() ? 0.5 : 0);
      const truth = val(a) * x * x + val(b) * x + val(c);
      expect(close(evalLatex(fmt.quadratic(a, b, c), { x }), truth)).toBe(true);
      expect(close(evalExpr(ex.quadratic(a, b, c), { x }), truth)).toBe(true);
      expect(close(evalLatex(fmt.linear(a, b), { x }), val(a) * x + val(b))).toBe(true);
      expect(close(evalExpr(ex.linear(a, b), { x }), val(a) * x + val(b))).toBe(true);
      const n = rng.int(-15, 15);
      const d = rng.intNZ(-12, 12);
      expect(close(evalLatex(fmt.pi(n, d)), (n / d) * Math.PI)).toBe(true);
      expect(close(evalExpr(ex.pi(n, d)), (n / d) * Math.PI)).toBe(true);
      expect(close(evalLatex(fmt.frac(n, d)), n / d)).toBe(true);
      expect(close(evalExpr(ex.frac(n, d)), n / d)).toBe(true);
      const sn = rng.int(0, 80);
      const sd = rng.int(1, 30);
      expect(close(evalLatex(fmt.sqrtFrac(sn, sd)), Math.sqrt(sn / sd))).toBe(true);
      expect(close(evalExpr(ex.sqrtFrac(sn, sd)), Math.sqrt(sn / sd))).toBe(true);
      expect(close(evalLatex(fmt.sqrt(sn)), Math.sqrt(sn))).toBe(true);
      expect(close(evalExpr(ex.sqrt(sn)), Math.sqrt(sn))).toBe(true);
      // Una suma de términos con cuerpos simbólicos distintos
      const t2 = [[a, 'x^{2}'], [b, 'x'], [c, '']] as [number | Frac, string][];
      expect(fmt.terms(t2)).toBe(fmt.quadratic(a, b, c));
      // Poly produce lo mismo que el formateo directo
      expect(Poly.of(a, b, c).toLatex()).toBe(fmt.quadratic(a, b, c));
      expect(Poly.of(a, b, c).toExpr()).toBe(ex.quadratic(a, b, c));
    }
  });

  it('nunca aparecen artefactos típicos (1x, + -, 0x, ++)', () => {
    const rng = createRng('artefactos');
    const bad = [/(^|[^\d.])1x/, /\+ -/, /- -/, /(^|[^\d.])0x/, /\+ \+/, /\^\{?1\}?(?!\d)/, /^\+/, /x\^0/];
    for (let i = 0; i < 400; i++) {
      const cs = Array.from({ length: rng.int(1, 6) }, () => Frac.of(rng.int(-3, 3), rng.int(1, 3)));
      const p = Poly.of(...cs);
      for (const s of [p.toLatex(), p.toExpr(), p.toLatex('x', { ascending: true })]) {
        for (const re of bad) expect(s, `"${s}" vs ${re}`).not.toMatch(re);
      }
    }
  });
});
