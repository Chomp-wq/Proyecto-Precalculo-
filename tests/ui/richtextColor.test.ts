import { describe, expect, it } from 'vitest';
import { parseRichText, validateRichText } from '@/content-ui/richtext';
import { richTextToSpeech } from '@/platform/speech/latexToSpeech';

describe('colores en prosa', () => {
  it('\\naranja{…} fuera de $…$ se vuelve un nodo de color con contenido en línea', () => {
    const b = parseRichText(String.raw`Su lado \naranja{horizontal con $x$ y **negrita {llaves}**} es largo.`);
    const p = b[0] as { t: 'p'; inline: any[] };
    const c = p.inline.find((n) => n.t === 'color');
    expect(c.color).toBe('naranja');
    expect(c.children.map((n: any) => n.t)).toEqual(['text', 'math', 'text', 'bold']);
  });
  it('valida: una macro cerrada no es error, una sin cerrar sí', () => {
    expect(validateRichText(String.raw`\azul{a} \rojo{b} \verde{c} \morado{d} \rosa{e} \cian{f} \gris{g}`)).toEqual([]);
    expect(validateRichText(String.raw`\azul{sin cerrar`).join()).toMatch(/sin cerrar/);
  });
  it('la voz lee solo el contenido', () => {
    const v = richTextToSpeech(String.raw`El punto \morado{M} está en el centro.`);
    expect(v).toBe('El punto M está en el centro.');
  });
});
