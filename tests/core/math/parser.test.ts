import { describe, expect, it } from 'vitest';
import { MathSyntaxError, parse, toExpr, tryParse, variables, type Node } from '@/core/math';

/** S-expresión totalmente parentizada para comprobar la estructura. */
function sx(n: Node): string {
  switch (n.k) {
    case 'num': return String(n.v);
    case 'var': return n.name;
    case 'const': return n.name;
    case 'neg': return `(neg ${sx(n.a)})`;
    case 'fact': return `(! ${sx(n.a)})`;
    case 'bin': return `(${n.op} ${sx(n.a)} ${sx(n.b)})`;
    case 'call': return `(${n.fn} ${n.args.map(sx).join(' ')})`;
  }
}
const S = (s: string, complex = false) => sx(parse(s, { complex }));

describe('parser: números y variables', () => {
  it('enteros, decimales y .5', () => {
    expect(S('12')).toBe('12');
    expect(S('3.75')).toBe('3.75');
    expect(S('.5')).toBe('0.5');
    expect(S('3.')).toBe('3');
  });
  it('variables de una letra y subíndices', () => {
    expect(S('x')).toBe('x');
    expect(S('A')).toBe('A');
    expect(S('x_1')).toBe('x_1');
    expect(S('a_n')).toBe('a_n');
    expect(S('x_12')).toBe('x_12');
    expect(S('x_{12}')).toBe('x_12');
    expect(S('2x_1')).toBe('(* 2 x_1)');
  });
  it('mayúsculas y minúsculas son distintas', () => {
    expect(variables('X + x')).toEqual(['X', 'x']);
  });
  it('griegas por nombre o símbolo', () => {
    expect(S('theta')).toBe('theta');
    expect(S('θ')).toBe('theta');
    expect(S('phi')).toBe('phi');
    expect(S('φ')).toBe('phi');
    expect(S('alpha+beta+gamma+lambda+mu+rho+omega')).toBe(
      '(+ (+ (+ (+ (+ (+ alpha beta) gamma) lambda) mu) rho) omega)',
    );
    expect(S('λ')).toBe('lambda');
    expect(S('2θ')).toBe('(* 2 theta)');
    expect(S('sin(theta)')).toBe('(sin theta)');
  });
  it('constantes pi, e, inf', () => {
    expect(S('pi')).toBe('pi');
    expect(S('π')).toBe('pi');
    expect(S('e')).toBe('e');
    expect(S('inf')).toBe('inf');
    expect(S('∞')).toBe('inf');
    expect(S('infinito')).toBe('inf');
    expect(S('-inf')).toBe('(neg inf)');
  });
  it('i es variable salvo en modo complejo', () => {
    expect(S('i')).toBe('i');
    expect(S('i', true)).toBe('i');
    expect(parse('i').k).toBe('var');
    expect(parse('i', { complex: true }).k).toBe('const');
    expect(S('3+4i', true)).toBe('(+ 3 (* 4 i))');
    expect(variables('3+4i')).toEqual(['i']);
  });
});

describe('parser: precedencia y asociatividad', () => {
  it('+ - < * / < unario < ^ < !', () => {
    expect(S('1+2*3')).toBe('(+ 1 (* 2 3))');
    expect(S('1-2-3')).toBe('(- (- 1 2) 3)');
    expect(S('8/4/2')).toBe('(/ (/ 8 4) 2)');
    expect(S('-x^2')).toBe('(neg (^ x 2))');
    expect(S('(-x)^2')).toBe('(^ (neg x) 2)');
    expect(S('2^3^2')).toBe('(^ 2 (^ 3 2))');
    expect(S('2^-x')).toBe('(^ 2 (neg x))');
    expect(S('2^-x^2')).toBe('(^ 2 (neg (^ x 2)))');
    expect(S('-a*b')).toBe('(* (neg a) b)');
    expect(S('3!^2')).toBe('(^ (! 3) 2)');
    expect(S('2^3!')).toBe('(^ 2 (! 3))');
    expect(S('n!')).toBe('(! n)');
    expect(S('(n+1)!')).toBe('(! (+ n 1))');
    expect(S('a - -b')).toBe('(- a (neg b))');
    expect(S('a*-b')).toBe('(* a (neg b))');
  });
  it('corchetes agrupan igual que paréntesis', () => {
    expect(S('[x+1]*2')).toBe('(* (+ x 1) 2)');
    expect(S('2[x+1]')).toBe('(* 2 (+ x 1))');
    expect(S('[(x+1)(x-1)]^2')).toBe('(^ (* (+ x 1) (- x 1)) 2)');
  });
});

describe('parser: multiplicación implícita', () => {
  it.each([
    ['2x', '(* 2 x)'],
    ['2(x+1)', '(* 2 (+ x 1))'],
    ['(x+1)(x-2)', '(* (+ x 1) (- x 2))'],
    ['x(x+1)', '(* x (+ x 1))'],
    ['xy', '(* x y)'],
    ['2sin(x)', '(* 2 (sin x))'],
    ['x sin(x)', '(* x (sin x))'],
    ['2pi', '(* 2 pi)'],
    ['3e^x', '(* 3 (^ e x))'],
    ['1/2x', '(* (/ 1 2) x)'],
    ['2x^2', '(* 2 (^ x 2))'],
    ['x^2y', '(* (^ x 2) y)'],
    ['2^3x', '(* (^ 2 3) x)'],
    ['(x)(y)', '(* x y)'],
    ['3x/2y', '(* (/ (* 3 x) 2) y)'],
    ['sin(x)cos(x)', '(* (sin x) (cos x))'],
    ['x!y', '(* (! x) y)'],
    ['-2x', '(* (neg 2) x)'],
    ['2 3', '(* 2 3)'],
  ])('%s', (src, out) => {
    expect(S(src)).toBe(out);
  });
});

describe('parser: corridas de letras', () => {
  it.each([
    ['xsin(x)', '(* x (sin x))'],
    ['pix', '(* pi x)'],
    ['xe^x', '(* x (^ e x))'],
    ['abc', '(* (* a b) c)'],
    ['xyz', '(* (* x y) z)'],
    ['2xy', '(* (* 2 x) y)'],
    ['epi', '(* e pi)'],
    ['pie', '(* pi e)'],
    ['xln(x)', '(* x (ln x))'],
    ['xexp(x)', '(* x (exp x))'],
    ['θx', '(* theta x)'],
    ['xθ', '(* x theta)'],
    ['2πx', '(* (* 2 pi) x)'],
  ])('%s', (src, out) => {
    expect(S(src)).toBe(out);
  });
});

describe('parser: funciones y alias', () => {
  it.each([
    ['sin(x)', '(sin x)'], ['sen(x)', '(sin x)'], ['cos(x)', '(cos x)'], ['tan(x)', '(tan x)'], ['tg(x)', '(tan x)'],
    ['cot(x)', '(cot x)'], ['ctg(x)', '(cot x)'], ['sec(x)', '(sec x)'], ['csc(x)', '(csc x)'], ['cosec(x)', '(csc x)'],
    ['asin(x)', '(asin x)'], ['arcsin(x)', '(asin x)'], ['arcsen(x)', '(asin x)'],
    ['acos(x)', '(acos x)'], ['arccos(x)', '(acos x)'],
    ['atan(x)', '(atan x)'], ['arctan(x)', '(atan x)'], ['arctg(x)', '(atan x)'],
    ['asec(x)', '(asec x)'], ['acsc(x)', '(acsc x)'], ['acot(x)', '(acot x)'],
    ['sinh(x)', '(sinh x)'], ['senh(x)', '(sinh x)'], ['cosh(x)', '(cosh x)'], ['tanh(x)', '(tanh x)'],
    ['asinh(x)', '(asinh x)'], ['acosh(x)', '(acosh x)'], ['atanh(x)', '(atanh x)'],
    ['exp(x)', '(exp x)'], ['ln(x)', '(ln x)'], ['log(x)', '(log x)'],
    ['sqrt(x)', '(sqrt x)'], ['raiz(x)', '(sqrt x)'], ['cbrt(x)', '(cbrt x)'],
    ['root(3, x)', '(root 3 x)'], ['abs(x)', '(abs x)'], ['|x|', '(abs x)'],
    ['SIN(x)', '(sin x)'], ['Sen(x)', '(sin x)'],
  ])('%s', (src, out) => {
    expect(S(src)).toBe(out);
  });

  it('log_b(x) con base número, letra o (expr)', () => {
    expect(S('log_2(x)')).toBe('(logb 2 x)');
    expect(S('log_10(x)')).toBe('(logb 10 x)');
    expect(S('log_b(x)')).toBe('(logb b x)');
    expect(S('log_(x+1)(y)')).toBe('(logb (+ x 1) y)');
    expect(S('log_2(x)+1')).toBe('(+ (logb 2 x) 1)');
  });

  it('sin^2(x) equivale a (sin(x))^2', () => {
    expect(S('sin^2(x)')).toBe('(^ (sin x) 2)');
    expect(S('sen^3(x)')).toBe('(^ (sin x) 3)');
    expect(S('cos²(x)')).toBe('(^ (cos x) 2)');
    expect(S('sin(x)^2')).toBe('(^ (sin x) 2)');
    expect(S('2sin^2(x)')).toBe('(* 2 (^ (sin x) 2))');
  });

  it('sin^-1(x) sugiere arcsin', () => {
    const r = tryParse('sin^-1(x)');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/arcsin/);
    const r2 = tryParse('cos^-1(x)');
    if (!r2.ok) expect(r2.error.message).toMatch(/arccos/);
  });

  it('barras de valor absoluto', () => {
    expect(S('|x|')).toBe('(abs x)');
    expect(S('|x-1|+2')).toBe('(+ (abs (- x 1)) 2)');
    expect(S('2|x|')).toBe('(* 2 (abs x))');
    expect(S('||x|-1|')).toBe('(abs (- (abs x) 1))');
    expect(S('|x||y|')).toBe('(* (abs x) (abs y))');
    expect(S('-|x|')).toBe('(neg (abs x))');
    expect(S('(|x|)')).toBe('(abs x)');
    expect(S('3*|x|')).toBe('(* 3 (abs x))');
    expect(S('|x|^2')).toBe('(^ (abs x) 2)');
  });
});

describe('parser: normalización Unicode', () => {
  it.each([
    ['2×3', '(* 2 3)'], ['2·3', '(* 2 3)'], ['2⋅3', '(* 2 3)'], ['6÷3', '(/ 6 3)'],
    ['5−2', '(- 5 2)'], ['5–2', '(- 5 2)'], ['x²', '(^ x 2)'], ['x³+1', '(+ (^ x 3) 1)'], ['x⁴', '(^ x 4)'],
    ['x⁻¹', '(^ x (neg 1))'], ['x¹⁰', '(^ x 10)'],
    ['√2', '(sqrt 2)'], ['√(x+1)', '(sqrt (+ x 1))'], ['√x', '(sqrt x)'], ['2√3', '(* 2 (sqrt 3))'],
  ])('%s', (src, out) => {
    expect(S(src)).toBe(out);
  });
});

describe('parser: errores con mensaje', () => {
  const msg = (s: string, complex = false): string => {
    const r = tryParse(s, { complex });
    if (r.ok) throw new Error(`no falló: ${s}`);
    expect(r.error).toBeInstanceOf(MathSyntaxError);
    expect(typeof r.error.position).toBe('number');
    return r.error.message;
  };
  it('paréntesis', () => {
    expect(msg('(x+1')).toBe('Falta cerrar un paréntesis');
    expect(msg('sin(x')).toBe('Falta cerrar un paréntesis');
    expect(msg('x+1)')).toMatch(/Sobra un paréntesis/);
    expect(msg('()')).toMatch(/vacíos/);
    expect(msg('(x+1]')).toMatch(/no coinciden/);
    expect(msg('(')).toBe('Falta cerrar un paréntesis');
  });
  it('operadores', () => {
    expect(msg('2+*3')).toBe('Hay dos operadores seguidos');
    expect(msg('2**3')).toBe('Hay dos operadores seguidos');
    expect(msg('2*/3')).toBe('Hay dos operadores seguidos');
    expect(msg('2+')).toMatch(/Falta un valor después de "\+"/);
    expect(msg('*3')).toMatch(/Falta un valor antes de "\*"/);
    expect(msg('2^')).toMatch(/Falta un valor después de "\^"/);
    expect(msg('!')).toMatch(/Falta un valor antes de "!"/);
  });
  it('función sin argumento, o raíz sin paréntesis', () => {
    // sen x, ln x… ya se admiten sin paréntesis (ver sin-parentesis.test.ts).
    expect(msg('ln')).toBe('Escribe el argumento entre paréntesis: ln(x)');
    expect(msg('sin +1')).toBe('Escribe el argumento entre paréntesis: sin(x)');
    expect(msg('sqrt x')).toBe('Escribe el argumento entre paréntesis: sqrt(x)');
    expect(msg('sqrt')).toMatch(/Escribe el argumento entre paréntesis/);
    expect(msg('sin')).toMatch(/Escribe el argumento entre paréntesis/);
  });
  it('símbolos desconocidos y coma', () => {
    expect(msg('2 # 3')).toBe('No reconozco "#"');
    expect(msg('x=2')).toMatch(/signo =/);
    expect(msg('3,5')).toMatch(/punto/);
    expect(msg('1.2.3')).toMatch(/Número mal escrito/);
    expect(msg('')).toBe('Escribe una expresión');
    expect(msg('   ')).toBe('Escribe una expresión');
    expect(msg('x_')).toMatch(/Subíndice/);
  });
  it('argumentos de funciones', () => {
    expect(msg('root(3)')).toMatch(/root necesita dos valores/);
    expect(msg('sin(1,2)')).toMatch(/solo lleva un argumento/);
    expect(msg('sin()')).toMatch(/Falta el argumento/);
    expect(msg('log_(2')).toMatch(/Falta cerrar/);
  });
  it('barras', () => {
    expect(msg('|x')).toMatch(/Falta cerrar la barra/);
    expect(msg('||')).toBeTruthy();
  });
});

describe('toExpr: ida y vuelta', () => {
  const cases = [
    '1+2*3', '(a+b)*c', 'a-(b+c)', 'a-(b-c)', 'a/(b/c)', 'a/b/c', 'a*(b/c)', '2^3^2', '(2^3)^2', '-x^2', '(-x)^2',
    '2^-x', 'a*-b', 'a+-b', '-(a+b)', '-(-x)', 'n!', '(n+1)!', '(n!)!', '3!^2', '2^3!', 'sin(x)^2', 'sin(x^2)',
    'root(3, x)', 'log_2(x)', 'log_b(x)', 'log_(x+1)(y)', 'abs(x-1)', 'x_1+x_2', 'theta*pi', 'e^(2x)', '1/2*x',
    '3.75*x', 'sqrt(x)/(x+1)', '(x+1)(x-2)', '-3/4', '2*(-3)', 'x^(1/2)', 'a*(b*c)', 'a-b-c', '(a-b)-c',
  ];
  it.each(cases)('%s', (src) => {
    const n = parse(src);
    const again = parse(toExpr(n));
    expect(sx(again)).toBe(sx(n));
  });
  it('números pequeños y grandes sobreviven', () => {
    const n = parse('0.0000001*x');
    expect(sx(parse(toExpr(n)))).toBe(sx(n));
    expect(toExpr(parse('1000000'))).toBe('1000000');
  });
});

describe('variables', () => {
  it('libres y ordenadas', () => {
    expect(variables('y + x*z - pi + e')).toEqual(['x', 'y', 'z']);
    expect(variables('3')).toEqual([]);
    expect(variables('theta + x_1 + a')).toEqual(['a', 'theta', 'x_1']);
    expect(variables('log_b(x)')).toEqual(['b', 'x']);
  });
});
