import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { onlyWoff2 } from '../../../build/katexFonts';

describe('tipografías de KaTeX', () => {
  it('conserva las 20 en woff2 y quita las copias en woff y ttf', () => {
    const css = onlyWoff2(readFileSync('node_modules/katex/dist/katex.min.css', 'utf8'));
    expect(css.match(/\.woff2\)/g)).toHaveLength(20);
    expect(css).not.toMatch(/\.woff\)|\.ttf\)/);
    expect(css.match(/@font-face/g)).toHaveLength(20);
    expect(css).not.toMatch(/src:\s*[;}]/);
  });
});
