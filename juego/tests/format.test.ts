import { describe, it, expect } from 'vitest';
import { FAMILIES, paramValues } from '../src/core/families';

const text = (h: string) => h.replace(/<\/i><i>/g, '/').replace(/<[^>]+>/g, '');

describe('formato de la ecuación', () => {
  it('todas las combinaciones se ven bien', () => {
    for (const f of FAMILIES) {
      const idx = new Array(f.params.length).fill(0);
      for (;;) {
        for (const hl of [undefined, ...f.params.map((p) => p.key)]) {
          const t = text(f.eq(paramValues(f, idx), hl));
          expect(t, t).not.toMatch(/\+\s*[−-]/);
          expect(t, t).not.toMatch(/(^|[^\d./])1x/);
          expect(t, t).not.toMatch(/[−-]1x/);
          expect(t, t).not.toContain('sin');
          expect(t, t).not.toMatch(/\+ 0|− 0|undefined|NaN/);
          if (f.id === 4) expect(t).toContain('sen(');
        }
        let k = idx.length - 1;
        while (k >= 0 && ++idx[k] === f.params[k].vals.length) idx[k--] = 0;
        if (k < 0) break;
      }
    }
  });
  it('ejemplos', () => {
    const t = (w: number, idx: number[]) => text(FAMILIES[w].eq(paramValues(FAMILIES[w], idx)));
    expect(t(0, [5, 4])).toBe('y = x');            // m=1, b=0
    expect(t(0, [2, 0])).toBe('y = −x − 4');
    expect(t(1, [4, 5, 5])).toBe('y = (x − 1)2 + 1'.replace('2 +', '2 +'));
  });
});
