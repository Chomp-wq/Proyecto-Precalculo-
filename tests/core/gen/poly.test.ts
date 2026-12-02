import { describe, expect, it } from 'vitest';
import { createRng, Frac, Poly, quadraticRoots } from '../../../src/core/gen';
import { close, evalExpr, evalLatex } from './helpers';

const P = Poly.of;

describe('Poly: construcción y acceso', () => {
  it('of / coefs / degree / lead', () => {
    const p = P(1, -3, 2);
    expect(p.degree).toBe(2);
    expect(p.lead.toNumber()).toBe(1);
    expect(p.coefNums()).toEqual([1, -3, 2]);
    expect(p.coef(0).toNumber()).toBe(2);
    expect(p.coef(1).toNumber()).toBe(-3);
    expect(p.coef(9).toNumber()).toBe(0);
    expect(p.coefs().map(String)).toEqual(['1', '-3', '2']);
  });

  it('descarta ceros líderes y el polinomio cero es especial', () => {
    expect(P(0, 0, 3, 1).degree).toBe(1);
    const z = P(0, 0);
    expect(z.isZero()).toBe(true);
    expect(z.degree).toBe(-1);
    expect(z.lead.isZero()).toBe(true);
    expect(z.coefNums()).toEqual([0]);
    expect(z.toLatex()).toBe('0');
    expect(z.toExpr()).toBe('0');
    expect(z.deriv().isZero()).toBe(true);
    expect(z.eval(5).toNumber()).toBe(0);
    expect(P().isZero()).toBe(true);
  });

  it('x, constant, monomial, fromRoots', () => {
    expect(Poly.x().toExpr()).toBe('x');
    expect(Poly.constant(5).toExpr()).toBe('5');
    expect(Poly.constant(0).isZero()).toBe(true);
    expect(Poly.monomial(3, 4).toExpr()).toBe('3x^4');
    expect(Poly.monomial(0, 4).isZero()).toBe(true);
    expect(() => Poly.monomial(1, -1)).toThrow();
    expect(Poly.fromRoots([1, 2]).toExpr()).toBe('x^2 - 3x + 2');
    expect(Poly.fromRoots([]).toExpr()).toBe('1');
    expect(Poly.fromRoots([1, 2], 3).toExpr()).toBe('3x^2 - 9x + 6');
    expect(Poly.fromRoots([Frac.of(1, 2)], 2).toExpr()).toBe('2x - 1');
  });

  it('acepta fracciones y decimales', () => {
    expect(P(0.5, Frac.of(1, 3)).toExpr()).toBe('(1/2)x + 1/3');
  });
});

describe('Poly: aritmética', () => {
  it('add / sub / neg / scale', () => {
    expect(P(1, 1).add(P(1, -1)).toExpr()).toBe('2x');
    expect(P(1, 1).sub(P(1, 1)).isZero()).toBe(true);
    expect(P(1, 2, 3).add(5).toExpr()).toBe('x^2 + 2x + 8');
    expect(P(1, 2).neg().toExpr()).toBe('-x - 2');
    expect(P(1, 2).scale(Frac.of(1, 2)).toExpr()).toBe('(1/2)x + 1');
    expect(P(1, 2).scale(0).isZero()).toBe(true);
    expect(P(1, 0, 0).add(P(-1, 0, 0)).degree).toBe(-1);
  });

  it('mul y pow', () => {
    expect(P(1, 1).mul(P(1, -1)).toExpr()).toBe('x^2 - 1');
    expect(P(1, 1).mul(0).isZero()).toBe(true);
    expect(P(1, 1).pow(3).toExpr()).toBe('x^3 + 3x^2 + 3x + 1');
    expect(P(1, 1).pow(0).toExpr()).toBe('1');
    expect(P(1, 1).pow(10).degree).toBe(10);
    expect(P(2, 1).pow(10).coef(0).toNumber()).toBe(1);
    expect(() => P(1, 1).pow(-1)).toThrow();
  });

  it('eval / evalNum / deriv / integ / compose', () => {
    const p = P(1, -3, 2);
    expect(p.eval(3).toNumber()).toBe(2);
    expect(p.eval(Frac.of(1, 2)).toExpr()).toBe('3/4');
    expect(p.evalNum(1.5)).toBeCloseTo(-0.25, 12);
    expect(p.deriv().toExpr()).toBe('2x - 3');
    expect(P(5).deriv().isZero()).toBe(true);
    expect(P(3, 2).integ().toExpr()).toBe('(3/2)x^2 + 2x');
    expect(P(3, 2, 1).integ().deriv().equals(P(3, 2, 1))).toBe(true);
    expect(P(1, 0, 1).compose(P(1, 1)).toExpr()).toBe('x^2 + 2x + 2');
    expect(P(1, 1).compose(P(1, 0, 0)).toExpr()).toBe('x^2 + 1');
    expect(p.compose(Poly.x()).equals(p)).toBe(true);
    expect(p.compose(3).toExpr()).toBe('2');
  });

  it('equals / content', () => {
    expect(P(1, 2).equals(P(0, 1, 2))).toBe(true);
    expect(P(1, 2).equals(P(1, 3))).toBe(false);
    expect(P(6, -9, 3).content().toNumber()).toBe(3);
    expect(P(Frac.of(1, 2), Frac.of(1, 3)).content().toExpr()).toBe('1/6');
    expect(P(0).content().toNumber()).toBe(0);
    expect(P(-4, 6).content().toNumber()).toBe(2);
  });

  it('divmod: ejemplos concretos', () => {
    const { q, r } = P(1, 0, -1).divmod(P(1, 1));
    expect(q.toExpr()).toBe('x - 1');
    expect(r.isZero()).toBe(true);
    const d2 = P(1, 0, 0, 1).divmod(P(1, 1)); // x³+1 = (x+1)(x²−x+1)
    expect(d2.q.toExpr()).toBe('x^2 - x + 1');
    expect(d2.r.isZero()).toBe(true);
    const d3 = P(2, 3, 5).divmod(P(1, 1)); // residuo = p(-1) = 4
    expect(d3.q.toExpr()).toBe('2x + 1');
    expect(d3.r.toExpr()).toBe('4');
    const d4 = P(1, 2).divmod(P(1, 0, 1)); // divisor de mayor grado
    expect(d4.q.isZero()).toBe(true);
    expect(d4.r.equals(P(1, 2))).toBe(true);
    expect(() => P(1).divmod(P(0))).toThrow();
  });

  it('propiedad: p = d·q + r y grado(r) < grado(d) (200 casos)', () => {
    const rng = createRng('divmod');
    const rp = (maxDeg: number) => {
      const deg = rng.int(0, maxDeg);
      const cs: Frac[] = [];
      for (let i = 0; i <= deg; i++) cs.push(Frac.of(rng.int(-9, 9), rng.int(1, 4)));
      cs[0] = Frac.of(rng.intNZ(-9, 9), rng.int(1, 4));
      return Poly.of(...cs);
    };
    for (let i = 0; i < 200; i++) {
      const p = rp(7);
      const d = rp(4);
      const { q, r } = p.divmod(d);
      expect(d.mul(q).add(r).equals(p)).toBe(true);
      expect(r.degree).toBeLessThan(d.degree);
    }
  });

  it('propiedad: regla del producto y de composición con evaluación (200 casos)', () => {
    const rng = createRng('algebra');
    const rp = () => Poly.of(...Array.from({ length: rng.int(1, 5) }, () => rng.int(-5, 5)));
    for (let i = 0; i < 200; i++) {
      const a = rp();
      const b = rp();
      const x = rng.int(-4, 4);
      expect(a.mul(b).eval(x).equals(a.eval(x).mul(b.eval(x)))).toBe(true);
      expect(a.add(b).eval(x).equals(a.eval(x).add(b.eval(x)))).toBe(true);
      expect(a.compose(b).eval(x).equals(a.eval(b.eval(x)))).toBe(true);
      expect(a.mul(b).deriv().equals(a.deriv().mul(b).add(a.mul(b.deriv())))).toBe(true);
    }
  });
});

describe('Poly: raíces', () => {
  it('fromRoots se anula en sus raíces (200 casos)', () => {
    const rng = createRng('roots');
    for (let i = 0; i < 200; i++) {
      const n = rng.int(1, 5);
      const roots = Array.from({ length: n }, () => Frac.of(rng.int(-9, 9), rng.int(1, 4)));
      const lead = Frac.of(rng.intNZ(-5, 5), rng.int(1, 3));
      const p = Poly.fromRoots(roots, lead);
      expect(p.degree).toBe(n);
      expect(p.lead.equals(lead)).toBe(true);
      for (const r of roots) expect(p.eval(r).isZero()).toBe(true);
    }
  });

  it('rationalRoots: simples, repetidas, cero, sin raíces', () => {
    expect(P(1, -3, 2).rationalRoots().map(String)).toEqual(['1', '2']);
    expect(Poly.fromRoots([1, 1, -2]).rationalRoots().map(String)).toEqual(['-2', '1']);
    expect(Poly.fromRoots([3, 3, 3]).rootMultiplicities().map((m) => [String(m.root), m.mult])).toEqual([['3', 3]]);
    expect(Poly.fromRoots([0, 0, 2]).rootMultiplicities().map((m) => [String(m.root), m.mult])).toEqual([['0', 2], ['2', 1]]);
    expect(P(2, -3, -2).rationalRoots().map(String)).toEqual(['-1/2', '2']);
    expect(P(1, 0, 1).rationalRoots()).toEqual([]);
    expect(P(1, 0, -2).rationalRoots()).toEqual([]);
    expect(P(5).rationalRoots()).toEqual([]);
    expect(P(1, 0).rationalRoots().map(String)).toEqual(['0']);
    expect(Poly.fromRoots([Frac.of(1, 2), Frac.of(-3, 4)], 4).rationalRoots().map(String)).toEqual(['-3/4', '1/2']);
    expect(() => P(0).rationalRoots()).toThrow();
    // coeficientes racionales
    expect(P(Frac.of(1, 2), Frac.of(-1, 2)).rationalRoots().map(String)).toEqual(['1']);
  });

  it('propiedad: rationalRoots ⊇ raíces racionales construidas, y todas se anulan', () => {
    const rng = createRng('rr');
    for (let i = 0; i < 100; i++) {
      const roots = Array.from({ length: rng.int(1, 4) }, () => Frac.of(rng.int(-6, 6), rng.int(1, 3)));
      const p = Poly.fromRoots(roots, rng.intNZ(-3, 3)).mul(P(1, 0, 1)); // factor irreducible extra
      const found = p.rationalRoots();
      for (const r of roots) expect(found.some((f) => f.equals(r))).toBe(true);
      for (const f of found) expect(p.eval(f).isZero()).toBe(true);
      expect(found.length).toBe(new Set(roots.map(String)).size);
    }
  });

  it('discriminant', () => {
    expect(P(1, -3, 2).discriminant().toNumber()).toBe(1);
    expect(P(1, 2, 1).discriminant().toNumber()).toBe(0);
    expect(P(1, 0, 1).discriminant().toNumber()).toBe(-4);
    expect(P(Frac.of(1, 2), 1, 1).discriminant().toExpr()).toBe('-1');
    expect(() => P(1, 2).discriminant()).toThrow();
    expect(() => P(1, 0, 0, 1).discriminant()).toThrow();
  });
});

describe('Poly: formato', () => {
  it('toLatex', () => {
    expect(P(1, -3, 2).toLatex()).toBe('x^{2} - 3x + 2');
    expect(P(-1, 0, Frac.of(1, 2), 0).toLatex()).toBe('-x^{3} + \\frac{1}{2}x');
    expect(P(0).toLatex()).toBe('0');
    expect(P(1, -3, 2).toLatex('t')).toBe('t^{2} - 3t + 2');
    expect(P(1, -3, 2).toLatex('x', { ascending: true })).toBe('2 - 3x + x^{2}');
    expect(P(-1, 0, 1).toLatex()).toBe('-x^{2} + 1');
    expect(P(1, 0, 0, 0, -1).toLatex()).toBe('x^{4} - 1');
    expect(P(-1).toLatex()).toBe('-1');
    expect(P(1, 1, 1).toLatex()).toBe('x^{2} + x + 1');
    expect(P(Frac.of(-1, 2), Frac.of(-3, 4)).toLatex()).toBe('-\\frac{1}{2}x - \\frac{3}{4}');
    expect(P(10, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1).toLatex()).toBe('10x^{10} - 1');
  });

  it('toExpr', () => {
    expect(P(1, -3, 2).toExpr()).toBe('x^2 - 3x + 2');
    expect(P(-1, 0, Frac.of(1, 2), 0).toExpr()).toBe('-x^3 + (1/2)x');
    expect(P(0).toExpr()).toBe('0');
    expect(P(1, -3, 2).toExpr('t')).toBe('t^2 - 3t + 2');
    expect(P(Frac.of(-1, 2), Frac.of(-3, 4)).toExpr()).toBe('-(1/2)x - 3/4');
    expect(P(-2, 0).toExpr()).toBe('-2x');
    expect(`${P(1, 1)}`).toBe('x + 1');
  });

  it('toLatex y toExpr representan el mismo valor (200 casos)', () => {
    const rng = createRng('poly-fmt');
    for (let i = 0; i < 200; i++) {
      const p = Poly.of(...Array.from({ length: rng.int(1, 6) }, () => Frac.of(rng.int(-6, 6), rng.int(1, 4))));
      const x = rng.int(-3, 3) + (rng.bool() ? 0.5 : 0);
      const truth = p.evalNum(x);
      expect(close(evalExpr(p.toExpr(), { x }), truth, 1e-9)).toBe(true);
      expect(close(evalLatex(p.toLatex(), { x }), truth, 1e-9)).toBe(true);
      expect(close(evalLatex(p.toLatex('x', { ascending: true }), { x }), truth, 1e-9)).toBe(true);
    }
  });
});

describe('quadraticRoots', () => {
  it('racionales ordenadas', () => {
    const q = quadraticRoots(1, -3, 2);
    expect(q.kind).toBe('rational');
    expect(q.roots.map((r) => r.expr)).toEqual(['1', '2']);
    expect(q.roots.map((r) => r.value)).toEqual([1, 2]);
    const q2 = quadraticRoots(2, -3, -2);
    expect(q2.roots.map((r) => r.latex)).toEqual(['-\\frac{1}{2}', '2']);
    expect(quadraticRoots(-1, 0, 4).roots.map((r) => r.expr)).toEqual(['-2', '2']);
    expect(quadraticRoots(6, -5, 1).roots.map((r) => r.expr)).toEqual(['1/3', '1/2']);
    expect(quadraticRoots(1, 0, 0).kind).toBe('double');
  });

  it('doble', () => {
    const q = quadraticRoots(1, -4, 4);
    expect(q.kind).toBe('double');
    expect(q.roots).toHaveLength(1);
    expect(q.roots[0].expr).toBe('2');
    const q2 = quadraticRoots(4, 4, 1);
    expect(q2.roots[0].latex).toBe('-\\frac{1}{2}');
  });

  it('irracionales simplificadas', () => {
    const q = quadraticRoots(1, 1, -1);
    expect(q.kind).toBe('irrational');
    expect(q.roots[0].latex).toBe('\\frac{-1 - \\sqrt{5}}{2}');
    expect(q.roots[1].latex).toBe('\\frac{-1 + \\sqrt{5}}{2}');
    expect(q.roots[1].expr).toBe('(-1 + sqrt(5))/2');
    expect(q.roots[1].value).toBeCloseTo(0.6180339887, 9);
    // x²-2x-1 → 1 ± √2 (se simplifica el 2 de x=(2±√8)/2)
    const q2 = quadraticRoots(1, -2, -1);
    expect(q2.roots.map((r) => r.latex)).toEqual(['1 - \\sqrt{2}', '1 + \\sqrt{2}']);
    expect(q2.roots.map((r) => r.expr)).toEqual(['1 - sqrt(2)', '1 + sqrt(2)']);
    // x²-3 → ±√3
    expect(quadraticRoots(1, 0, -3).roots.map((r) => r.expr)).toEqual(['-sqrt(3)', 'sqrt(3)']);
    expect(quadraticRoots(1, 0, -3).roots.map((r) => r.latex)).toEqual(['-\\sqrt{3}', '\\sqrt{3}']);
    // 2x²-3 → ±√6/2
    expect(quadraticRoots(2, 0, -3).roots.map((r) => r.expr)).toEqual(['-sqrt(6)/2', 'sqrt(6)/2']);
    // 2x²+2x-1 → (-1±√3)/2
    expect(quadraticRoots(2, 2, -1).roots[1].expr).toBe('(-1 + sqrt(3))/2');
    // x²+4x+1 → -2 ± √3
    expect(quadraticRoots(1, 4, 1).roots[0].latex).toBe('-2 - \\sqrt{3}');
    // x²-8: ±2√2
    expect(quadraticRoots(1, 0, -8).roots.map((r) => r.expr)).toEqual(['-2sqrt(2)', '2sqrt(2)']);
    // a negativo: -x²+x+1 → (1±√5)/2
    expect(quadraticRoots(-1, 1, 1).roots.map((r) => r.expr)).toEqual(['(1 - sqrt(5))/2', '(1 + sqrt(5))/2']);
    // fracciones: x²/2 + x - 1/2 = 0 → x²+2x-1 → -1±√2
    expect(quadraticRoots(Frac.of(1, 2), 1, Frac.of(-1, 2)).roots.map((r) => r.expr)).toEqual(['-1 - sqrt(2)', '-1 + sqrt(2)']);
  });

  it('complejas', () => {
    const q = quadraticRoots(1, -2, 5);
    expect(q.kind).toBe('complex');
    expect(q.roots.map((r) => r.latex)).toEqual(['1 - 2i', '1 + 2i']);
    expect(q.roots.map((r) => r.expr)).toEqual(['1 - 2i', '1 + 2i']);
    expect(q.roots[1].re).toBe('1');
    expect(q.roots[1].im).toBe('2');
    expect(q.roots[0].im).toBe('-2');
    expect(q.roots[0].value).toBeUndefined();
    expect(quadraticRoots(1, 0, 4).roots.map((r) => r.expr)).toEqual(['-2i', '2i']);
    expect(quadraticRoots(2, 2, 1).roots.map((r) => r.latex)).toEqual(['-\\frac{1}{2} - \\frac{1}{2}i', '-\\frac{1}{2} + \\frac{1}{2}i']);
    const irr = quadraticRoots(1, 1, 1);
    expect(irr.roots[1].latex).toBe('\\frac{-1 + \\sqrt{3}i}{2}');
    expect(irr.roots[1].expr).toBe('(-1 + sqrt(3)i)/2');
    expect(irr.roots[1].re).toBe('-1/2');
    expect(irr.roots[1].im).toBe('sqrt(3)/2');
    expect(irr.roots[0].im).toBe('-sqrt(3)/2');
    expect(quadraticRoots(1, 0, 3).roots.map((r) => r.latex)).toEqual(['-\\sqrt{3}i', '\\sqrt{3}i']);
  });

  it('a = 0 lanza Error', () => {
    expect(() => quadraticRoots(0, 1, 1)).toThrow();
  });

  it('propiedad: las raíces reales anulan el polinomio y coinciden con lo evaluado en `expr`/`latex` (300 casos)', () => {
    const rng = createRng('qr');
    for (let i = 0; i < 300; i++) {
      const a = Frac.of(rng.intNZ(-6, 6), rng.int(1, 3));
      const b = Frac.of(rng.int(-9, 9), rng.int(1, 3));
      const c = Frac.of(rng.int(-9, 9), rng.int(1, 3));
      const q = quadraticRoots(a, b, c);
      const p = Poly.of(a, b, c);
      const disc = b.mul(b).sub(a.mul(c).mul(4));
      expect(q.discriminant.equals(disc)).toBe(true);
      if (disc.sign() < 0) {
        expect(q.kind).toBe('complex');
        const re = evalExpr(q.roots[1].re!);
        const im = evalExpr(q.roots[1].im!);
        // a(z)² + b z + c = 0 con z = re + im·i
        expect(close(a.toNumber() * (re * re - im * im) + b.toNumber() * re + c.toNumber(), 0, 1e-8)).toBe(true);
        expect(close(2 * a.toNumber() * re * im + b.toNumber() * im, 0, 1e-8)).toBe(true);
        continue;
      }
      expect(q.roots.length).toBe(disc.isZero() ? 1 : 2);
      for (const r of q.roots) {
        expect(Math.abs(p.evalNum(r.value!))).toBeLessThan(1e-8);
        expect(close(evalExpr(r.expr), r.value!, 1e-9)).toBe(true);
        expect(close(evalLatex(r.latex), r.value!, 1e-9)).toBe(true);
      }
      if (q.roots.length === 2) expect(q.roots[0].value!).toBeLessThan(q.roots[1].value!);
    }
  });
});
