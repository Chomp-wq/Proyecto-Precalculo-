import { describe, expect, it } from 'vitest';
import { CARD_IDS } from '../src/core/cards';
import { drawGlyph } from '../src/app/art/glyphs';
import { THEMES, THEME_IDS } from '../src/app/art/themes';

/** Contexto 2D falso que registra cuántas operaciones se pidieron. */
function fakeCtx() {
  let calls = 0;
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (t, k: string) => (k === '__calls' ? calls : k in t ? t[k] : (() => { calls++; return { addColorStop() {} }; })),
    set: (t, k: string, v) => { t[k] = v; return true; },
  });
  return ctx as unknown as CanvasRenderingContext2D & { __calls: number };
}

describe('arte de la arena', () => {
  it('todas las cartas tienen glifo propio', () => {
    for (const id of CARD_IDS) {
      const c = fakeCtx();
      expect(() => drawGlyph(c, id, 20, 20, 10, '#38e8ff', 0.4, -1)).not.toThrow();
      expect(c.__calls, id).toBeGreaterThan(6);
    }
  });
  it('hay cinco temas con paleta completa', () => {
    expect(THEME_IDS.sort()).toEqual(['conicas', 'infinito', 'logaritmos', 'ondas', 'plano']);
    for (const id of THEME_IDS) {
      const t = THEMES[id];
      expect(t.nombre.length).toBeGreaterThan(2);
      expect(t.river).toHaveLength(2);
      expect(t.accent).toMatch(/^#/);
    }
  });
});
