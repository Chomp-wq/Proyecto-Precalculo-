import { describe, expect, it } from 'vitest';
import { latexToSpeech as L, richTextToSpeech as R, numberToWords } from '@/platform/speech/latexToSpeech';

const r = String.raw;

describe('numberToWords', () => {
  it.each([
    [0, 'cero'], [1, 'uno'], [16, 'dieciséis'], [21, 'veintiuno'], [30, 'treinta'], [45, 'cuarenta y cinco'],
    [100, 'cien'], [101, 'ciento uno'], [500, 'quinientos'], [1000, 'mil'], [2024, 'dos mil veinticuatro'],
    [21000, 'veintiún mil'], [31000, 'treinta y un mil'],
  ])('%i → %s', (n, w) => expect(numberToWords(n)).toBe(w));
});

describe('latexToSpeech: casos de la especificación', () => {
  const cases: [string, string][] = [
    [r`\frac{a}{b}`, 'a sobre be'],
    [r`\frac{1}{2}`, 'un medio'],
    [r`\frac{3}{4}`, 'tres cuartos'],
    [r`\frac{2}{3}`, 'dos tercios'],
    [r`\frac{-1}{2}`, 'menos un medio'],
    [r`\frac{x}{2}`, 'equis sobre dos'],
    [r`x^{2}`, 'equis al cuadrado'],
    [r`x^2`, 'equis al cuadrado'],
    [r`x^{3}`, 'equis al cubo'],
    [r`x^{n}`, 'equis a la ene'],
    [r`x^{4}`, 'equis a la cuarta'],
    [r`x^{-1}`, 'equis a la menos uno'],
    [r`e^{2x}`, 'e elevado a dos equis'],
    [r`\sqrt{x}`, 'raíz cuadrada de equis'],
    [r`\sqrt[3]{x}`, 'raíz cúbica de equis'],
    [r`\sqrt[4]{x}`, 'raíz cuarta de equis'],
    [r`\sqrt{2}`, 'raíz cuadrada de dos'],
    [r`\sen x`, 'seno de equis'],
    [r`\sin x`, 'seno de equis'],
    [r`\sin(x)`, 'seno de equis'],
    [r`\cos 2x`, 'coseno de dos equis'],
    [r`\tan\theta`, 'tangente de theta'],
    [r`\sin^2 x`, 'seno al cuadrado de equis'],
    [r`\ln x`, 'logaritmo natural de equis'],
    [r`\log_{2} x`, 'logaritmo base dos de equis'],
    [r`\log_{2}(8)`, 'logaritmo base dos de ocho'],
    [r`\lim_{x \to a} f(x)`, 'límite cuando equis tiende a a de efe de equis'],
    [r`\lim_{x \to 0^+} \frac{1}{x}`, 'límite cuando equis tiende a cero por la derecha de uno sobre equis'],
    [r`\lim_{x\to\infty}`, 'límite cuando equis tiende a infinito de'],
    [r`\int_{a}^{b} f(x)\,dx`, 'integral desde a hasta be de efe de equis, diferencial de equis'],
    [r`\int x^2 dx`, 'integral de equis al cuadrado, diferencial de equis'],
    [r`\sum_{n=1}^{N} a_n`, 'suma desde ene igual a uno hasta ene mayúscula de a sub ene'],
    [r`\infty`, 'infinito'],
    [r`\pi`, 'pi'],
    [r`\theta`, 'theta'],
    [r`a \le b`, 'a menor o igual que be'],
    [r`a \ge b`, 'a mayor o igual que be'],
    [r`a \ne b`, 'a distinto de be'],
    [r`x = 5`, 'equis igual a cinco'],
    [r`x + y`, 'equis más ye'],
    [r`x - y`, 'equis menos ye'],
    [r`2 \cdot 3`, 'dos por tres'],
    [r`2 \times 3`, 'dos por tres'],
    [r`f(x)`, 'efe de equis'],
    [r`f'(x)`, 'efe prima de equis'],
    [r`f''(x)`, 'efe doble prima de equis'],
    [r`\frac{dy}{dx}`, 'derivada de ye con respecto a equis'],
    [r`\frac{d^2y}{dx^2}`, 'segunda derivada de ye con respecto a equis'],
    [r`A \Rightarrow B`, 'a mayúscula entonces be mayúscula'],
  ];
  it.each(cases)('%s', (latex, expected) => {
    expect(L(latex)).toBe(expected);
  });
});

describe('latexToSpeech: otros', () => {
  it('ignora \\left, \\right y espacios', () => {
    expect(L(r`\left( x + 1 \right)`)).toBe('equis más uno');
    expect(L(r`a\,b\;c\quad d`)).toBe('a be ce de');
  });
  it('ignora colores', () => {
    expect(L(r`\azul{x} + \rojo{y}`)).toBe('equis más ye');
    expect(L(r`\textcolor{red}{x}`)).toBe('equis');
  });
  it('compuestos con paréntesis y exponente', () => {
    expect(L(r`(x+1)^2`)).toBe('la cantidad equis más uno, al cuadrado');
  });
  it('producto de binomios', () => {
    expect(L(r`(x+1)(x-1)`)).toBe('la cantidad equis más uno, por la cantidad equis menos uno');
  });
  it('número por paréntesis', () => {
    expect(L(r`2(x+1)`)).toBe('dos por la cantidad equis más uno');
  });
  it('resta de un paréntesis se desambigua', () => {
    expect(L(r`a-(b+c)`)).toBe('a menos la cantidad be más ce');
  });
  it('fracción con numerador compuesto', () => {
    expect(L(r`\frac{x+1}{x-1}`)).toBe('la cantidad equis más uno, sobre la cantidad equis menos uno');
  });
  it('seno de suma vs. seno más uno', () => {
    expect(L(r`\sin(x+1)`)).toBe('seno de equis más uno');
    expect(L(r`\sin(x)+1`)).toBe('seno de equis, más uno');
  });
  it('raíz de una suma deja una pausa', () => {
    expect(L(r`\sqrt{x+1}+2`)).toBe('raíz cuadrada de equis más uno, más dos');
  });
  it('valor absoluto', () => {
    expect(L(r`|x|`)).toBe('valor absoluto de equis');
    expect(L(r`\left| x-2 \right|`)).toBe('valor absoluto de equis menos dos');
  });
  it('subíndices', () => {
    expect(L(r`x_1`)).toBe('equis sub uno');
    expect(L(r`x_1^2`)).toBe('equis sub uno al cuadrado');
  });
  it('funciones aplicadas a griegas', () => {
    expect(L(r`\sin\theta`)).toBe('seno de theta');
    expect(L(r`\cos(2\pi)`)).toBe('coseno de dos pi');
  });
  it('arcoseno y seno inverso', () => {
    expect(L(r`\arcsin x`)).toBe('arcoseno de equis');
    expect(L(r`\sin^{-1} x`)).toBe('seno inverso de equis');
    expect(L(r`f^{-1}(x)`)).toBe('efe inversa de equis');
  });
  it('decimales y negativos', () => {
    expect(L(r`3.14`)).toBe('tres punto uno cuatro');
    expect(L(r`-5`)).toBe('menos cinco');
    expect(L(r`x = -2`)).toBe('equis igual a menos dos');
  });
  it('conjuntos numéricos', () => {
    expect(L(r`x \in \R`)).toBe('equis pertenece a los reales');
    expect(L(r`\mathbb{R}^2`)).toBe('erre dos');
  });
  it('intervalos mixtos', () => {
    expect(L(r`[0, 1)`)).toBe('el intervalo cerrado por la izquierda y abierto por la derecha de cero a uno');
    expect(L(r`(-\infty, 2]`)).toBe('el intervalo abierto por la izquierda y cerrado por la derecha de menos infinito a dos');
  });
  it('porcentaje y grados', () => {
    expect(L(r`50\%`)).toBe('cincuenta por ciento');
    expect(L(r`30^\circ`)).toBe('treinta grados');
  });
  it('factorial', () => {
    expect(L(r`n!`)).toBe('ene factorial');
  });
  it('texto dentro de la fórmula', () => {
    expect(L(r`x > 0 \text{ si } y < 1`)).toBe('equis mayor que cero si ye menor que uno');
  });
  it('derivadas parciales', () => {
    expect(L(r`\frac{\partial f}{\partial x}`)).toBe('derivada parcial de efe con respecto a equis');
  });
  it('mayúsculas', () => {
    expect(L(r`F(x)`)).toBe('efe mayúscula de equis');
  });
  it('\\operatorname y \\mathrm', () => {
    expect(L(r`\operatorname{sen} x`)).toBe('seno de equis');
    expect(L(r`\mathrm{d}x`)).toBe('de equis');
  });
  it('vector y barra', () => {
    expect(L(r`\vec{v}`)).toBe('vector uve');
    expect(L(r`\bar{x}`)).toBe('equis barra');
  });
  it('mcd y mcm', () => {
    expect(L(r`\mcd(12, 18)`)).toBe('máximo común divisor de doce, dieciocho');
  });
  it('límites laterales', () => {
    expect(L(r`x \to 2^-`)).toBe('equis tiende a dos por la izquierda');
  });
  it('si y solo si', () => {
    expect(L(r`a \Leftrightarrow b`)).toBe('a si y solo si be');
  });
  it('cadena vacía y basura', () => {
    expect(L('')).toBe('');
    expect(L(r`\unknowncmd`)).toBe('');
  });
});

describe('latexToSpeech: nunca pronuncia barras ni llaves', () => {
  const samples = [
    r`\frac{\sqrt{x^{2}+1}}{\left(x-1\right)^{3}}`,
    r`\int_{0}^{\infty} e^{-x^{2}}\,dx = \frac{\sqrt{\pi}}{2}`,
    r`\begin{pmatrix} a & b \\ c & d \end{pmatrix}`,
    r`\lim_{h\to 0}\frac{f(x+h)-f(x)}{h}`,
    r`\{x \in \R : x > 0\}`,
    r`\binom{n}{k}`,
    r`\unknown{a}{b} \foo^{\bar} _`,
    r`\overline{AB} \perp \overline{CD}`,
  ];
  it.each(samples)('%s', (s) => {
    const out = L(s);
    expect(out).not.toMatch(/[\\{}^_$]/);
    expect(out.length).toBeGreaterThan(0);
  });
  it('integral impropia', () => {
    expect(L(samples[1])).toContain('integral desde cero hasta infinito de');
  });
  it('matriz', () => {
    expect(L(samples[2])).toContain('matriz');
  });
});

describe('richTextToSpeech', () => {
  it('mezcla texto y fórmulas', () => {
    expect(R(r`La derivada de $x^2$ es $2x$.`)).toBe('La derivada de equis al cuadrado es dos equis.');
  });
  it('fórmula destacada como oración', () => {
    expect(R(r`Entonces: $$\frac{1}{2}$$`)).toBe('Entonces: un medio.');
  });
  it('quita marcas de negrita y cursiva', () => {
    expect(R('Esto es **importante** y *útil*')).toBe('Esto es importante y útil.');
  });
  it('listas numeradas con ordinales', () => {
    expect(R('1. Deriva.\n2. Iguala a cero.')).toBe('Primero, Deriva. Segundo, Iguala a cero.');
  });
  it('listas con guion', () => {
    expect(R('- uno\n- dos')).toBe('uno. dos.');
  });
  it('símbolos Unicode en prosa', () => {
    expect(R('Si x ≤ 3 entonces 50%')).toContain('menor o igual que');
    expect(R('50%')).toContain('por ciento');
  });
  it('sin barras ni llaves', () => {
    expect(R(r`Sea $\azul{\sqrt{x}}$ y $$\int_0^1 x\,dx$$`)).not.toMatch(/[\\{}$]/);
  });
  it('texto vacío', () => {
    expect(R('')).toBe('');
  });
});

describe('latexToSpeech: cálculo', () => {
  it('derivadas de Leibniz y parciales', () => {
    expect(L(r`\frac{d}{dx}\left(x^2\right)`)).toContain('derivada con respecto a equis, de');
    expect(L(r`\frac{\partial^2 f}{\partial x\partial y}`)).toBe('segunda derivada parcial de efe con respecto a equis y ye');
    expect(L(r`\frac{d^3y}{dx^3}`)).toBe('tercera derivada de ye con respecto a equis');
    expect(L(r`\left.\frac{dy}{dx}\right|_{x=1}`)).toBe('derivada de ye con respecto a equis, evaluada en equis igual a uno');
  });
  it('una fracción que no es derivada sigue leyéndose como fracción', () => {
    expect(L(r`\frac{dx}{2}`)).not.toContain('derivada');
  });
  it('integrales con diferenciales', () => {
    expect(L(r`\iint_D f\,dA`)).toContain('diferencial de área');
    expect(L(r`\oint_C \vec F\cdot d\vec r`)).toContain('integral de línea cerrada');
    expect(L(r`\oint_C \vec F\cdot d\vec r`)).toContain('diferencial de vector erre');
  });
  it('vectores y gradiente', () => {
    expect(L(r`\vec{v}=\langle 1,2,3\rangle`)).toBe('vector uve igual al vector uno, dos, tres');
    expect(L(r`\nabla f`)).toBe('gradiente efe');
  });
});
