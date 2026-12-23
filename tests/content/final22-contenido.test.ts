/** Cierre de la 2.2, zona de contenido (C2 y D4–D7). */
import { describe, expect, it } from 'vitest';
import { contentTopicIds, loadTopic } from '@/content/registry';
import { buildGraph, type Scene } from '@/content-ui/figures/graphScene';
import { createRng } from '@/core/gen';
import type { GraphSpec, Problem } from '@/core/types';

const LEVELS = [1, 2, 3] as const;

async function problems(id: string, variant: string, seeds = 60): Promise<Problem[]> {
  const t = await loadTopic(id);
  return LEVELS.flatMap((level) => Array.from({ length: seeds }, (_, i) => t.generate(createRng(i + 1), { level, variant })));
}
const asksOf = (p: Problem) => p.solution.flatMap((s) => (s.ask ? [s.ask] : []));

describe('C2: las preguntas por paso se contestan con lo que se ve', () => {
  it('«comprobar par»: cada pregunta escribe su par y la respuesta no se adivina', async () => {
    for (const p of await problems('sistemas/sustitucion-eliminacion', 'comprobar-par')) {
      const asks = asksOf(p);
      expect(asks.length).toBeGreaterThanOrEqual(2);
      for (const a of asks) {
        expect(a.prompt).toMatch(/par .*\(-?\d+,\s*-?\d+\)/);
        expect(a.prompt).not.toMatch(/cuatro pares/);
        expect(a.answer.kind).toBe('number');
        if (a.answer.kind === 'number') expect(Math.abs(Number(a.answer.value))).toBeGreaterThanOrEqual(3);
      }
    }
  });

  const cases: [string, string, RegExp][] = [
    ['analisis-funciones/formas-indeterminadas', 'reconocer-forma', /\$y\$ (es|la)|\$y = /],
    ['analisis-funciones/formas-indeterminadas', 'potencia', /\$y\$ (es|la)|\$y = /],
    ['matrices/gauss-jordan', 'clasificar', /F_\{?\d/],
    ['matrices/gauss-jordan', 'unica', /F_\{?\d/],
    ['matrices/gauss-jordan', 'infinitas', /F_\{?\d/],
    ['tecnicas-integracion/por-partes', 'elegir-u', /\\dd v = /],
    ['complejos/ceros-complejos', 'factorizacion', /entre \$\(x|discriminante de \$/],
    ['conicas/conicas-desplazadas', 'forma-estandar', /antes de dividir|centro|vértice|sumas/],
    ['gradiente-extremos/lagrange', 'sistema', /g\(x, y\) = /],
  ];
  it.each(cases)('%s (%s): la primera pregunta se basta sola', async (id, variant, needed) => {
    for (const p of await problems(id, variant, 20)) {
      const asks = asksOf(p);
      if (!asks.length) continue;
      const target = asks.find((a) => !a.prompt.includes('forma indeterminada'));
      if (!target) continue;
      expect(target.prompt).toMatch(needed);
    }
  });

  it('uno a uno con gráficas: nada se pregunta sobre una recta que no se ve', async () => {
    for (const p of await problems('transformaciones/uno-a-uno', 'grafica', 20)) {
      for (const a of asksOf(p)) expect(a.prompt).not.toMatch(/recta punteada/);
    }
  });
});

describe('C2 (revisión): ninguna pregunta remite a algo que la comprobación no muestra', () => {
  // [tema, variante, lo que la pregunta debe traer escrito]
  const cases: [string, string, RegExp][] = [
    ['vectores/producto-punto', 'clasificar', /cdot/],
    ['transformaciones/pares-impares', 'desde-grafica', /pasa por \$\(-?\d/],
    ['ecuaciones/lineales', 'clasificar', /./],
    ['conicas/conicas-desplazadas', 'forma-estandar', /antes de dividir|centro|vértice|completar el cuadrado/],
    ['desigualdades/lineales', 'una-desigualdad', /Si en \$/],
    ['desigualdades/lineales', 'doble', /en las tres partes de \$/],
    ['desigualdades/valor-absoluto', 'basica', /\$/],
    ['desigualdades/valor-absoluto', 'aislar', /\$/],
    ['exponenciales/crecimiento-decaimiento', 'vida-media', /./],
    ['matrices/cramer', 'colineales', /begin\{vmatrix\}/],
    ['matrices/determinantes', 'incognita', /\$/],
    ['matrices/matriz-aumentada', 'matriz-a-ecuacion', /fila \d/],
    ['plano/ecuacion-recta', 'forma-general', /=|independiente/],
    ['sistemas/no-lineales', 'recta-parabola', /Iguala \$|discriminante de \$/],
    ['transformaciones/inversa', 'hallar', /\$/],
    ['tecnicas-integracion/sustitucion-trigonometrica', 'con-seno', /Con \$x = /],
    ['complejos/suma-producto', 'producto', /\$/],
    ['conicas/conicas-polares', 'excentricidad', /\$r = |excentricidad|\$e/],
    ['derivadas-parciales/limites-continuidad', 'continuidad', /\$/],
    ['limites/al-infinito', 'racional', /\$/],
    ['mas-aplicaciones-integral/economia-biologia', 'flujo-sanguineo', /\$/],
    ['series/series-concepto', 'telescopica-fracciones', /sumen|coeficiente|\$/],
    ['tecnicas-integracion/estrategia', 'integra-indefinida', /./],
    ['funciones/dominio', 'combinado', /\$|denominador/],
    ['transformaciones/desplazamientos', 'desde-grafica', /curva roja/],
    ['trig-analitica/verificar-identidades', 'ordenar-pasos', /pasar de \$/],
  ];
  const VAGUE = /después de este paso|esa potencia|es[ta] ecuación|ecuación anterior|[Ee]n ese triángulo|este producto|nuevo denominador|ese resto|esta aproximación|esa integral|esos dos números|esa desigualdad|justifica este paso|ese punto|lado opuesto|^¿Qué número sumas|^¿Qué número queda en el lado derecho|^¿Cuál es el nuevo exponente de|extremo de la (primera|segunda) solución/;
  it.each(cases)('%s (%s)', async (id, variant, needed) => {
    for (const p of await problems(id, variant, 20)) {
      const asks = asksOf(p);
      for (const a of asks) expect(a.prompt).not.toMatch(VAGUE);
      if (asks.length) expect(asks.some((a) => needed.test(a.prompt))).toBe(true);
    }
  });

  it('separables: la pregunta no escribe la ecuación correcta', async () => {
    for (const p of await problems('ecuaciones-diferenciales/separables', 'reconocer', 30)) {
      if (p.answer.kind !== 'choice') continue;
      if (!p.statement.includes('es separable')) continue;
      const opts = p.answer.options.map((o) => (typeof o === 'string' ? o : (o.text ?? '')));
      const right = opts[p.answer.correct].replace(/^\$y' = |\$$/g, '');
      expect(asksOf(p)).toHaveLength(1);
      expect(asksOf(p)[0].prompt).toMatch(/f\(x, y\) = [^$]+\$, el lado derecho/);
      expect(asksOf(p)[0].prompt).not.toContain(`= ${right}$`);
    }
  });
});

describe('ceros complejos: el coeficiente que se pide es el del cociente real', () => {
  it.each(['factorizacion', 'cubica'])('%s: dividir P entre el factor escrito da ese coeficiente', async (variant) => {
    for (const p of await problems('complejos/ceros-complejos', variant, 40)) {
      const ask = asksOf(p).find((a) => a.prompt.includes('en el cociente'))!;
      const lead = (s: string) => (s === '' ? 1 : s === '-' ? -1 : Number(s));
      const cubic = /P\(x\) = (-?\d*)x\^\{3\}/.exec(p.statement)!;
      const lin = /entre \$\((-?\d*)x ([+-]) (\d+)\)\$/.exec(ask.prompt)!;
      const quad = p.solution.map((s) => s.math ?? '').find((m) => /^P\(x\) = \(/.test(m))!;
      const shown = /\)\((-?\d*)x\^\{2\}/.exec(quad)!;
      expect(lead(shown[1]!) * lead(lin[1]!), p.statement).toBe(lead(cubic[1]!));
      // Coeficiente de x del cociente, por división sintética sobre los coeficientes del enunciado.
      const x2 = new RegExp(String.raw`x\^\{3\} ([+-]) (\d*)x\^\{2\}`).exec(p.statement);
      const a2 = x2 ? (x2[1] === '-' ? -1 : 1) * lead(x2[2]!) : 0;
      const q = lead(lin[1]!);
      const root = ((lin[2] === '-' ? 1 : -1) * Number(lin[3])) / q;
      const a3 = lead(cubic[1]!);
      const want = (a2 + root * a3) / q;
      expect(ask.answer.kind === 'number' && Number(ask.answer.value), p.statement).toBeCloseTo(want, 9);
    }
  });
});

/* --- figuras --- */

const FIGURES = new Set(['graph', 'numberline', 'space']);
function figureLabels(o: unknown, out: string[], inside = false): void {
  if (Array.isArray(o)) return o.forEach((x) => figureLabels(x, out, inside));
  if (!o || typeof o !== 'object') return;
  const rec = o as Record<string, unknown>;
  const fig = inside || FIGURES.has(rec.type as string);
  for (const [k, v] of Object.entries(rec)) {
    if (fig && typeof v === 'string' && /^(label|xLabel|yLabel|zLabel)$/.test(k)) out.push(v);
    if (fig && k === 'labels' && Array.isArray(v)) for (const l of v) if (typeof l?.text === 'string') out.push(l.text);
    figureLabels(v, out, fig);
  }
}
/** Lo que queda en modo matemático, sin órdenes ni texto marcado. */
const mathOnly = (s: string) => s.replace(/\\(?:text\w*|mathrm|mathbf|operatorname\*?|begin|end)\s*\{[^{}]*\}/g, ' ').replace(/\\[a-zA-Z]+/g, ' ');

describe('D5: ninguna etiqueta de figura pega palabras en modo matemático', () => {
  it('en todo el contenido', async () => {
    const bad = new Set<string>();
    for (const id of contentTopicIds()) {
      const t = await loadTopic(id);
      const labels: string[] = [];
      figureLabels(t.lesson, labels);
      for (const variant of t.variants ?? [undefined])
        for (const level of LEVELS)
          for (let seed = 1; seed <= 6; seed++) {
            const p = t.generate(createRng(seed), { level, variant });
            figureLabels([p.figure, p.solution, p.answer], labels);
          }
      for (const l of labels) if (/\p{L}{4,}/u.test(mathOnly(l))) bad.add(`${id}: ${l}`);
    }
    expect([...bad]).toEqual([]);
  }, 120_000);
});

const WIDTHS = [296, 328];

async function visualFigure(id: string, index: number): Promise<GraphSpec> {
  return (await loadTopic(id)).lesson.visual.figures[index].figure as GraphSpec;
}
/** Muestras (px) de un segmento o recta, para ver si atraviesa un rótulo. */
function crosses(box: { l: number; t: number; r: number; b: number }, a: [number, number], b: [number, number]): boolean {
  for (let k = 0; k <= 400; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / 400;
    const y = a[1] + ((b[1] - a[1]) * k) / 400;
    if (x > box.l + 1 && x < box.r - 1 && y > box.t + 1 && y < box.b - 1) return true;
  }
  return false;
}
function overlaps(s: Scene): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.labels.length; i++)
    for (let j = i + 1; j < s.labels.length; j++) {
      const a = s.labels[i].box;
      const b = s.labels[j].box;
      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) out.push(`${s.labels[i].latex} / ${s.labels[j].latex}`);
    }
  return out;
}

describe('D4, D6 y D7: figuras legibles en una pantalla de 360 px', () => {
  it('escalas logarítmicas: los números del eje y caben completos', async () => {
    const spec = (await loadTopic('exponenciales/escalas-logaritmicas')).lesson.kinesthetic.explore!.graph!;
    for (const w of WIDTHS) {
      const s = buildGraph(spec, { a: 2, b: 3 }, w);
      const ticks = s.shapes.flatMap((h) => (h.t === 'text' && h.tick ? [h] : []));
      expect(ticks.some((h) => h.text.replace(/\D/g, '') === '10000')).toBe(true);
      for (const h of ticks) {
        const wpx = h.text.length * 6.4;
        const left = h.anchor === 'end' ? h.x - wpx : h.anchor === 'middle' ? h.x - wpx / 2 : h.x;
        expect(left, h.text).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('escalas logarítmicas: el rótulo del eje x no tapa ni quita sus números', async () => {
    const spec = (await loadTopic('exponenciales/escalas-logaritmicas')).lesson.kinesthetic.explore!.graph!;
    for (const w of WIDTHS) {
      const s = buildGraph(spec, { a: 2, b: 3 }, w);
      const ticks = s.shapes.flatMap((h) => (h.t === 'text' && h.tick ? [h] : []));
      for (const n of ['2', '4']) expect(ticks.some((h) => h.text === n), `${n} en ${w}`).toBe(true);
      for (const h of ticks) for (const l of s.labels) expect(h.x > l.box.l && h.x < l.box.r && h.y > l.box.t && h.y < l.box.b, `${h.text} bajo ${l.latex} en ${w}`).toBe(false);
    }
  });

  it('asíntotas verticales: los ±∞ no tocan las rectas punteadas ni entre sí', async () => {
    const spec = await visualFigure('funciones-racionales/asintotas-verticales', 0);
    for (const w of WIDTHS) {
      const s = buildGraph(spec, undefined, w);
      const inf = s.labels.filter((l) => l.latex.includes('infty'));
      expect(inf).toHaveLength(4);
      for (const l of inf) for (const v of spec.vlines!) expect(crosses(l.box, [s.tx(v.at as number), s.plot.t], [s.tx(v.at as number), s.plot.b]), `${l.latex} en ${w}`).toBe(false);
      expect(overlaps(s)).toEqual([]);
    }
  });

  it('racionalizar: ningún lado de las figuras cruza un rótulo', async () => {
    const spec = await visualFigure('exponentes/racionalizar', 1);
    const num = (v: number | string) => (typeof v === 'number' ? v : Function('sqrt', `return ${v}`)(Math.sqrt) as number);
    for (const w of WIDTHS) {
      const s = buildGraph(spec, undefined, w);
      expect(s.labels.length).toBeGreaterThanOrEqual(5);
      for (const l of s.labels)
        for (const g of spec.segments!)
          expect(crosses(l.box, [s.tx(num(g.from[0])), s.ty(num(g.from[1]))], [s.tx(num(g.to[0])), s.ty(num(g.to[1]))]), `${l.latex} en ${w}`).toBe(false);
      expect(overlaps(s)).toEqual([]);
    }
  });
});
