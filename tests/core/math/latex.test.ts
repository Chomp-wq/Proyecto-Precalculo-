import { describe, expect, it } from 'vitest';
import { MathSyntaxError, tex, toLatex } from '@/core/math';

const r = String.raw;

describe('toLatex: casos exactos', () => {
  const cases: [string, string][] = [
    ['3x^2/(x+1)', r`\frac{3x^{2}}{x+1}`],
    ['2*x', r`2x`],
    ['x*y', r`xy`],
    ['2*3', r`2\cdot 3`],
    ['x*2', r`x\cdot 2`],
    ['2x', r`2x`],
    ['x^2', r`x^{2}`],
    ['x^(n+1)', r`x^{n+1}`],
    ['x_1', r`x_{1}`],
    ['a_n', r`a_{n}`],
    ['x_1^2', r`x_{1}^{2}`],
    ['sqrt(x)', r`\sqrt{x}`],
    ['sqrt(x+1)', r`\sqrt{x+1}`],
    ['cbrt(x)', r`\sqrt[3]{x}`],
    ['root(3,x)', r`\sqrt[3]{x}`],
    ['root(n,x+1)', r`\sqrt[n]{x+1}`],
    ['abs(x)', r`\left|x\right|`],
    ['|x-1|', r`\left|x-1\right|`],
    ['pi', r`\pi`],
    ['2pi', r`2\pi`],
    ['inf', r`\infty`],
    ['-inf', r`-\infty`],
    ['theta', r`\theta`],
    ['2theta', r`2\theta`],
    ['theta*x', r`\theta x`],
    ['x*theta', r`x\theta`],
    ['phi_1', r`\phi_{1}`],
    ['log_2(x)', r`\log_{2}\left(x\right)`],
    ['log_b(x)', r`\log_{b}\left(x\right)`],
    ['log(x)', r`\log\left(x\right)`],
    ['ln(x)', r`\ln\left(x\right)`],
    ['e^(2x)', r`e^{2x}`],
    ['e^x', r`e^{x}`],
    ['exp(x)', r`\exp\left(x\right)`],
    ['sin(x)', r`\operatorname{sen}\left(x\right)`],
    ['sen(x)', r`\operatorname{sen}\left(x\right)`],
    ['cos(x)', r`\cos\left(x\right)`],
    ['tan(x)', r`\tan\left(x\right)`],
    ['asin(x)', r`\operatorname{arcsen}\left(x\right)`],
    ['arccos(x)', r`\arccos\left(x\right)`],
    ['arctan(x)', r`\arctan\left(x\right)`],
    ['sinh(x)', r`\operatorname{senh}\left(x\right)`],
    ['cosh(x)', r`\cosh\left(x\right)`],
    ['sin(x)^2', r`\operatorname{sen}^{2}\left(x\right)`],
    ['sin^2(x)', r`\operatorname{sen}^{2}\left(x\right)`],
    ['cos(x)^3', r`\cos^{3}\left(x\right)`],
    ['sin(x^2)', r`\operatorname{sen}\left(x^{2}\right)`],
    ['2sin(x)', r`2\operatorname{sen}\left(x\right)`],
    ['x*sin(x)', r`x\operatorname{sen}\left(x\right)`],
    ['-3/4', r`-\frac{3}{4}`],
    ['3/4', r`\frac{3}{4}`],
    ['-x/2', r`-\frac{x}{2}`],
    ['1/2+1/3', r`\frac{1}{2}+\frac{1}{3}`],
    ['(x+1)(x-2)', r`\left(x+1\right)\left(x-2\right)`],
    ['2(x+1)', r`2\left(x+1\right)`],
    ['x(x+1)', r`x\left(x+1\right)`],
    ['(x+1)^2', r`\left(x+1\right)^{2}`],
    ['(2^3)^2', r`\left(2^{3}\right)^{2}`],
    ['2^3^2', r`2^{3^{2}}`],
    ['-x^2', r`-x^{2}`],
    ['(-x)^2', r`\left(-x\right)^{2}`],
    ['-(x+1)', r`-\left(x+1\right)`],
    ['a-(b+c)', r`a-\left(b+c\right)`],
    ['a-b-c', r`a-b-c`],
    ['a-(-b)', r`a-\left(-b\right)`],
    ['x*(-y)', r`x\left(-y\right)`],
    ['n!', r`n!`],
    ['(n+1)!', r`\left(n+1\right)!`],
    ['x^2+3x-5', r`x^{2}+3x-5`],
    ['1/(x+1)', r`\frac{1}{x+1}`],
    ['(x+1)/(x-1)', r`\frac{x+1}{x-1}`],
    ['1/2x', r`\frac{1}{2}x`],
    ['2*(1/2)', r`2\cdot \frac{1}{2}`],
    ['(1/2)*(3/4)', r`\frac{1}{2}\cdot \frac{3}{4}`],
    ['3.75', r`3.75`],
    ['0.5x', r`0.5x`],
    ['x^2*3', r`x^{2}\cdot 3`],
    ['2^3*x', r`2^{3}x`],
    ['2*x^2*y', r`2x^{2}y`],
    ['sqrt(2)/2', r`\frac{\sqrt{2}}{2}`],
    ['2sqrt(3)', r`2\sqrt{3}`],
    ['x^(1/2)', r`x^{\frac{1}{2}}`],
    ['e^(-x^2)', r`e^{-x^{2}}`],
    ['2^-x', r`2^{-x}`],
    ['ln(x)^2', r`\ln\left(x\right)^{2}`],
    ['sin(x)/cos(x)', r`\frac{\operatorname{sen}\left(x\right)}{\cos\left(x\right)}`],
    ['sqrt(x)^2', r`\sqrt{x}^{2}`],
    ['abs(x)^2', r`\left|x\right|^{2}`],
    ['pi*x', r`\pi x`],
    ['3e^x', r`3e^{x}`],
    ['xy^2', r`xy^{2}`],
    ['5!', r`5!`],
    ['2*(3+4)', r`2\left(3+4\right)`],
    ['(3+4)*2', r`\left(3+4\right)\cdot 2`],
    ['a + (-3x^3)*b', r`a+\left(-3x^{3}\right)b`],
    ['a - (-3)*b', r`a-\left(-3\right)b`],
    ['2 + (-x)', r`2+\left(-x\right)`],
    ['x*(-2)', r`x\left(-2\right)`],
    ['3*(-2)', r`3\left(-2\right)`],
    ['a + (-x)^2', r`a+\left(-x\right)^{2}`],
    ['a - (-b)/c', r`a-\left(-\frac{b}{c}\right)`],
    ['a*(-b)*c', r`a\left(-b\right)c`],
    ['-3x+b', r`-3x+b`],
    ['(-3x)*b', r`-3xb`],
    ['x/(-2)', r`\frac{x}{-2}`],
    ['sin(-x)+(-y)*z', r`\operatorname{sen}\left(-x\right)+\left(-y\right)z`],
  ];
  it.each(cases)('%s', (src, out) => {
    expect(toLatex(src)).toBe(out);
  });
  it('hay al menos 40 casos', () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
  });
});

describe('toLatex: otras propiedades', () => {
  it('tex es alias de toLatex', () => {
    expect(tex).toBe(toLatex);
    expect(tex('x^2')).toBe(r`x^{2}`);
  });
  it('acepta nodos ya analizados', () => {
    expect(toLatex({ k: 'bin', op: '^', a: { k: 'var', name: 'x' }, b: { k: 'num', v: 2 } })).toBe(r`x^{2}`);
  });
  it('lanza MathSyntaxError con entrada inválida', () => {
    expect(() => toLatex('2+')).toThrow(MathSyntaxError);
  });
  it('en modo complejo i es la unidad imaginaria', () => {
    expect(toLatex('3+4i', { complex: true })).toBe(r`3+4i`);
  });
  it('conserva el orden y no simplifica', () => {
    expect(toLatex('1*x+0')).toBe(r`1x+0`);
    expect(toLatex('x+x')).toBe(r`x+x`);
  });
});

describe('toLatex: fuzz de negativos', () => {
  it('nunca produce signos pegados', async () => {
    const { parse, toExpr } = await import('@/core/math');
    let a = 99;
    const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const gen = (d: number): string => {
      if (d <= 0 || rnd() < 0.2) return rnd() < 0.5 ? 'x' : String(1 + Math.floor(rnd() * 4));
      const x = gen(d - 1), y = gen(d - 1), c = rnd();
      if (c < 0.2) return `(${x})+(-(${y}))`;
      if (c < 0.35) return `(${x})-(-(${y}))`;
      if (c < 0.5) return `(${x})*(-(${y}))`;
      if (c < 0.6) return `(-(${x}))*(${y})`;
      if (c < 0.7) return `(${x})+(-(${y}))*(${x})`;
      if (c < 0.78) return `-(${x})/(${y})`;
      if (c < 0.85) return `(${x})-(-(${y}))^2`;
      if (c < 0.92) return `(${x})/(-(${y}))`;
      return `-(${x})`;
    };
    for (let i = 0; i < 500; i++) {
      const src = gen(4);
      const t = toLatex(src);
      expect(t, src).not.toMatch(/\+-|--|\+ -|- -|\\cdot -/);
      const n = parse(src);
      expect(JSON.stringify(parse(toExpr(n))), src).toBe(JSON.stringify(n));
    }
  });
});
