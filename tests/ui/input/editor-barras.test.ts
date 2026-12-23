import { describe, expect, it } from 'vitest';
import { tryParse } from '@/core/math/parser';
import { reduce } from '@/content-ui/input/editor';

/** Pulsa a/b con el cursor en «|» de `marked` (se marca con «§») y devuelve el resultado igual marcado. */
function frac(marked: string): string {
  const cursor = marked.indexOf('§');
  const r = reduce({ text: marked.replace('§', ''), cursor }, { type: 'frac' });
  return `${r.text.slice(0, r.cursor)}§${r.text.slice(r.cursor)}`;
}

describe('tecla a/b dentro de un valor absoluto', () => {
  it.each([
    ['|x+1§|', '|(x+1)/(§)|'],
    ['ln|x§|', 'ln|x/(§)|'],
    ['|x§|', '|x/(§)|'],
    ['2+|x-3§|', '2+|(x-3)/(§)|'],
    ['2|x§|', '2|x/(§)|'],
    ['|x§', '|x/(§)'],
    ['|§|', '|(§)/()|'],
    ['||x|+1§|', '|(|x|+1)/(§)|'],
    ['|x+1|§', '|x+1|/(§)'],
    ['1+|x+1|§', '(1+|x+1|)/(§)'],
    ['(|x§|)', '(|x/(§)|)'],
  ])('%s da %s', (before, after) => {
    expect(frac(before)).toBe(after);
  });

  it.each(['|x+1§|', 'ln|x§|', '||x|+1§|', '|x+1|§', '2|x§|'])('%s queda bien formada al escribir el denominador', (before) => {
    const typed = frac(before).replace('§', '2');
    expect(tryParse(typed).ok).toBe(true);
  });
});
