import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { katexOptions } from '@/content-ui/richtext/katexConfig';
import { parseRichText, validateRichText, validateLatex } from '@/content-ui/richtext/parse';

const r = String.raw;
const render = (latex: string, display = false) => katex.renderToString(latex, katexOptions({ display, throwOnError: true }));
// KaTeX descompone las vocales acentuadas (ı + ˊ); se recompone para comparar.
const textOf = (html: string) =>
  html
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/ı\u02CA/g, 'í')
    .replace(/(.)\u02CA/g, '$1\u0301')
    .normalize('NFC');

describe('macros KaTeX', () => {
  it('\\sen y \\sin se muestran «sen»', () => {
    expect(textOf(render(r`\sen x`))).toContain('sen');
    expect(textOf(render(r`\sin x`))).toContain('sen');
    expect(textOf(render(r`\sin x`))).not.toContain('sin');
  });
  it('arcsen y senh', () => {
    expect(textOf(render(r`\arcsin x + \arcsen x`))).toContain('arcsen');
    expect(textOf(render(r`\sinh x`))).toContain('senh');
    expect(textOf(render(r`\senh x`))).toContain('senh');
  });
  it('\\sen^2 funciona', () => {
    expect(textOf(render(r`\sen^2 x + \cos^2 x`))).toContain('sen');
  });
  it('lím, máx, mín', () => {
    expect(textOf(render(r`\lim_{x\to 0} x`))).toContain('lím');
    expect(textOf(render(r`\max(1,2)`))).toContain('máx');
    expect(textOf(render(r`\min(1,2)`))).toContain('mín');
    expect(textOf(render(r`\mcd(4,6)\mcm(4,6)`))).toContain('mcd');
  });
  it('lím pone el límite debajo en modo destacado', () => {
    const html = render(r`\lim_{x\to 0} x`, true);
    expect(html).toContain('munder');
    expect(html).toContain('vlist');
  });
  it('colores generan clases mc-*', () => {
    for (const c of ['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris']) {
      expect(render('\\' + c + '{x}')).toContain(`mc-${c}`);
    }
  });
  it('conjuntos y diferencial', () => {
    expect(render(r`x\in\R`)).toContain('mathbb');
    for (const m of [r`\N`, r`\Z`, r`\Q`, r`\C`]) expect(() => render(m)).not.toThrow();
    expect(render(r`\int f\dd x`)).toContain('mathrm');
  });
  it('no permite otros comandos con trust', () => {
    expect(render(r`\href{http://x.com}{a}`)).not.toContain('<a href');
  });
  it('las opciones no comparten el objeto de macros', () => {
    expect(katexOptions().macros).not.toBe(katexOptions().macros);
  });
});

describe('parseRichText', () => {
  it('párrafos separados por línea en blanco', () => {
    const b = parseRichText('Uno\n\nDos');
    expect(b).toHaveLength(2);
    expect(b[0].t).toBe('p');
  });
  it('une líneas de un mismo párrafo', () => {
    const b = parseRichText('a\nb');
    expect(b).toEqual([{ t: 'p', inline: [{ t: 'text', text: 'a b' }] }]);
  });
  it('listas con guion y numeradas', () => {
    const b = parseRichText('- uno\n- dos\n\n1. a\n2. b\n3. c');
    expect(b[0]).toMatchObject({ t: 'ul' });
    expect((b[0] as { items: unknown[] }).items).toHaveLength(2);
    expect(b[1]).toMatchObject({ t: 'ol' });
    expect((b[1] as { items: unknown[] }).items).toHaveLength(3);
  });
  it('lista pegada a un párrafo', () => {
    const b = parseRichText('Pasos:\n1. a\n2. b');
    expect(b.map((x) => x.t)).toEqual(['p', 'ol']);
  });
  it('matemática destacada', () => {
    const b = parseRichText(r`Antes $$\frac{a}{b}$$ después`);
    expect(b.map((x) => x.t)).toEqual(['p', 'math', 'p']);
    expect(b[1]).toEqual({ t: 'math', latex: r`\frac{a}{b}` });
  });
  it('matemática destacada multilínea', () => {
    const b = parseRichText('$$\na = b\n$$');
    expect(b).toEqual([{ t: 'math', latex: 'a = b' }]);
  });
  it('en línea: math, negrita, cursiva', () => {
    const [p] = parseRichText(r`Sea $x^2$ y **fuerte** y *suave*`);
    expect(p).toMatchObject({ t: 'p' });
    const kinds = (p as { inline: { t: string }[] }).inline.map((n) => n.t);
    expect(kinds).toEqual(['text', 'math', 'text', 'bold', 'text', 'italic']);
  });
  it('negrita con matemática dentro', () => {
    const [p] = parseRichText(r`**el valor $x*y$ es**`);
    const bold = (p as { inline: { t: string; children?: { t: string }[] }[] }).inline[0];
    expect(bold.t).toBe('bold');
    expect(bold.children!.map((n) => n.t)).toEqual(['text', 'math', 'text']);
  });
  it('asterisco suelto con espacios es texto', () => {
    const [p] = parseRichText('2 * 3 * 4');
    expect((p as { inline: unknown[] }).inline).toEqual([{ t: 'text', text: '2 * 3 * 4' }]);
  });
  it('\\$ es un dólar literal', () => {
    const [p] = parseRichText(r`Cuesta \$5`);
    expect((p as { inline: unknown[] }).inline).toEqual([{ t: 'text', text: 'Cuesta $5' }]);
  });
  it('\\$ dentro de matemática no cierra', () => {
    const [p] = parseRichText(r`$a\$b$`);
    expect((p as { inline: unknown[] }).inline).toEqual([{ t: 'math', latex: r`a\$b` }]);
  });
  it('texto vacío', () => {
    expect(parseRichText('')).toEqual([]);
  });
});

describe('validateRichText', () => {
  it('texto correcto → sin problemas', () => {
    expect(validateRichText(r`Sea $f(x)=\sen x$. Entonces $$\lim_{x\to 0}\frac{\sen x}{x}=1$$ **listo**`)).toEqual([]);
  });
  it('$ sin cerrar', () => {
    expect(validateRichText('Sea $x + 1 sin cerrar').some((p) => p.includes('sin cerrar'))).toBe(true);
  });
  it('$$ sin cerrar', () => {
    expect(validateRichText('$$x = 1').some((p) => p.includes('$$'))).toBe(true);
  });
  it('error de KaTeX', () => {
    const p = validateRichText(r`$\frac{1}$`);
    expect(p.length).toBeGreaterThan(0);
    expect(p[0]).toContain('KaTeX');
  });
  it('comando desconocido', () => {
    expect(validateRichText(r`$\noexiste{x}$`).length).toBeGreaterThan(0);
  });
  it('llaves sin cerrar', () => {
    expect(validateRichText(r`$$\frac{1}{2$$`).length).toBeGreaterThan(0);
  });
  it('tabulador de un \\theta/\\times sin String.raw', () => {
    const bad = '$a \times b$'; // \t → tabulador
    expect(validateRichText(bad).some((p) => p.includes('control'))).toBe(true);
  });
  it('avance de página de \\frac sin String.raw', () => {
    const bad = '$\frac{1}{2}$';
    expect(validateRichText(bad).some((p) => p.includes('avance de página'))).toBe(true);
  });
  it('retroceso de \\beta', () => {
    expect(validateRichText('$\beta$').some((p) => p.includes('retroceso'))).toBe(true);
  });
  it('undefined, NaN, [object Object]', () => {
    expect(validateRichText('valor undefined').length).toBe(1);
    expect(validateRichText('valor NaN').length).toBe(1);
    expect(validateRichText(`${{}}`).length).toBe(1);
  });
  it('fórmula vacía', () => {
    expect(validateRichText('$$ $$').length).toBeGreaterThan(0);
  });
  it('los saltos de línea normales son válidos', () => {
    expect(validateRichText('uno\n\ndos\n- a\n- b')).toEqual([]);
  });
  it('macros de color y sen validan', () => {
    expect(validateRichText(r`$\azul{\sin x}+\rojo{y}$`)).toEqual([]);
  });
});

describe('validateLatex', () => {
  it('válido / inválido', () => {
    expect(validateLatex(r`\frac{a}{b}`)).toEqual([]);
    expect(validateLatex(r`\frac{a}`).length).toBe(1);
    expect(validateLatex('\frac{a}{b}').length).toBeGreaterThan(0);
  });
});

describe('puntuación pegada a la fórmula', () => {
  it('une el signo posterior y el paréntesis previo con la fórmula', async () => {
    const { glueMath } = await import('@/content-ui/richtext/RichTextView');
    const [blk] = parseRichText('Vale (\\$2x\\$)'.replace(/\\\$/g, '$') + ' y es $2x$.');
    expect(blk!.t).toBe('p');
    const out = glueMath((blk as unknown as { inline: never[] }).inline);
    const texts = out.filter((n) => n.t === 'text').map((n) => (n as { text: string }).text);
    expect(texts.some((t) => t.endsWith('\u2060'))).toBe(true); // «(» + WJ
    expect(texts.some((t) => t.startsWith('\u2060.'))).toBe(true); // WJ + «.»
  });
});
