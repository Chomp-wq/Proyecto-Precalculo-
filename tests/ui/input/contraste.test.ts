/**
 * Contraste WCAG AA de los colores de `tokens.css` en claro, oscuro y contraste alto:
 * 4.5:1 en texto y 3:1 en el anillo de foco.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/ui/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

type Vars = Record<string, string>;
/** Variables del primer bloque cuyo selector es exactamente `selector` (dentro o fuera de @media). */
function block(selector: string): Vars {
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1]!.trim() !== selector) continue;
    return Object.fromEntries([...m[2]!.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((d) => [d[1]!, d[2]!.trim()]));
  }
  throw new Error(`Falta el bloque ${selector} en tokens.css`);
}

const light = block(':root');
const darkSystem = block(":root:not([data-theme='light'])");
const darkChosen = block(":root[data-theme='dark']");
const high = block(":root[data-contrast='high']");
const highDarkSystem = block(":root[data-contrast='high']:not([data-theme='light'])");
const highDarkChosen = block(":root[data-contrast='high'][data-theme='dark']");

const THEMES: Record<string, Vars> = {
  claro: light,
  oscuro: { ...light, ...darkChosen },
  'claro con contraste alto': { ...light, ...high },
  'oscuro con contraste alto': { ...light, ...darkChosen, ...high, ...highDarkChosen },
};

type Rgba = [number, number, number, number];
function parse(c: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(c);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1]!.slice(i, i + 2), 16)).concat(1) as Rgba;
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) throw new Error(`Color no reconocido: ${c}`);
  const p = m[1]!.split(',').map(Number);
  return [p[0]!, p[1]!, p[2]!, p[3] ?? 1];
}
function luminance([r, g, b]: Rgba): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!;
}
function ratio(fg: string, bg: string): number {
  const b = parse(bg);
  const f = parse(fg);
  const over = [0, 1, 2].map((i) => f[i]! * f[3] + b[i]! * (1 - f[3])).concat(1) as Rgba;
  const [hi, lo] = [luminance(over), luminance(b)].sort((p, q) => q - p);
  return (hi! + 0.05) / (lo! + 0.05);
}

const PLAIN = ['bg', 'surface', 'surface-2'];
const SOFT = ['primary-soft', 'success-soft', 'danger-soft', 'warning-soft'];
const COLORS = ['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris'];
const MODES = ['visual', 'auditory', 'reading', 'kinesthetic'];

/** Pares [texto, fondo] que se usan juntos en los módulos CSS y en las fórmulas coloreadas. */
const PAIRS: [string, string][] = [
  ...['text', 'text-2'].flatMap((f) => [...PLAIN, ...SOFT, ...MODES.map((m) => `m-${m}-soft`)].map((b): [string, string] => [f, b])),
  ...['primary', 'success', 'danger', 'warning'].flatMap((f) => [...PLAIN, `${f}-soft`].map((b): [string, string] => [f, b])),
  ...MODES.flatMap((m) => [...PLAIN, `m-${m}-soft`].map((b): [string, string] => [`m-${m}`, b])),
  ...COLORS.flatMap((c) => [...PLAIN, ...SOFT].map((b): [string, string] => [`c-${c}`, b])),
  ['on-primary', 'primary'],
  ['surface', 'danger'],
  ['surface', 'success'],
  ...MODES.map((m): [string, string] => ['surface', `m-${m}`]),
  ['bg', 'text'],
];

describe('contraste de los colores', () => {
  it('el tema oscuro elegido a mano y el del sistema son iguales', () => {
    expect(darkChosen).toEqual(darkSystem);
    expect(highDarkChosen).toEqual(highDarkSystem);
  });

  for (const [name, v] of Object.entries(THEMES)) {
    it(`texto a 4.5:1 o más (${name})`, () => {
      const bad = PAIRS.map(([f, b]) => ({ par: `${f} sobre ${b}`, r: ratio(v[f]!, v[b]!) }))
        .filter((p) => p.r < 4.5)
        .map((p) => `${p.par}: ${p.r.toFixed(2)}`);
      expect(bad).toEqual([]);
    });
    it(`anillo de foco a 3:1 o más (${name})`, () => {
      const color = /rgba?\([^)]+\)|#[0-9a-f]{6}/i.exec(v['focus']!)![0];
      for (const b of [...PLAIN, ...SOFT]) expect(ratio(color, v[b]!), `foco sobre ${b}`).toBeGreaterThanOrEqual(3);
    });
  }

  it('el texto guía y la vista previa atenuada del campo no bajan de 4.5:1', () => {
    const field = readFileSync('src/content-ui/input/mathfield.module.css', 'utf8');
    expect(/\.placeholder\s*\{[^}]*opacity/.test(field)).toBe(false);
    const dim = Number(/\.dim\s*\{\s*opacity:\s*([\d.]+)/.exec(field)![1]);
    for (const [name, v] of Object.entries(THEMES)) {
      const [r, g, b] = parse(v['text']!);
      for (const bg of PLAIN) expect(ratio(`rgba(${r}, ${g}, ${b}, ${dim})`, v[bg]!), `${name} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
