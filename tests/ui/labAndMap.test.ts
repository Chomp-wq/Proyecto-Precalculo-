import { describe, expect, it } from 'vitest';
import type { EngineSnapshot } from '@/core/engine';
import { TOPICS } from '@/curriculum/curriculum';
import { labBlock } from '@/app/lab/labGuard';
import {
  bindFn, defaultState, limitInfo, notablePoints, derivatives, paramNames, riemannRects, riemannSum, sanitizeState, serializeState, valueTable,
} from '@/app/lab/labModel';
import { routeInfo } from '@/app/map/route';
import { matchesFilter, searchTopics } from '@/app/map/search';
import { buildGlossary, initialOf, latexSearchText, matchesAll } from '@/app/screens/formulaData';

const snap = (over: Record<string, unknown> = {}) =>
  ({ placement: { state: 'done' }, knowledgeCheck: { inProgress: false }, ...over }) as unknown as EngineSnapshot;

describe('Laboratorio: bloqueo anti-trampas', () => {
  it('queda libre sin nada pendiente', () => expect(labBlock(snap())).toBeNull());
  it('se bloquea con evaluación activa o suspendida', () => {
    expect(labBlock(snap({ placement: { state: 'active' } }))?.what).toBe('placement');
    expect(labBlock(snap({ placement: { state: 'suspended' } }))?.what).toBe('placement');
  });
  it('se bloquea con una comprobación a medias', () => {
    expect(labBlock(snap({ knowledgeCheck: { inProgress: true } }))?.what).toBe('check');
  });
  it('se bloquea con un repaso en curso (si el motor lo informa)', () => {
    expect(labBlock(snap({ reviewInProgress: true }))?.what).toBe('review');
  });
});

describe('Laboratorio: modelo', () => {
  it('detecta parámetros', () => {
    const st = defaultState();
    st.fns[0]!.expr = 'a*sin(b*x)+c';
    expect(paramNames(st)).toEqual(['a', 'b', 'c']);
  });
  it('suma de Riemann: izquierda, derecha y punto medio de x² en [0,1]', () => {
    const f = (x: number) => x * x;
    const L = riemannSum(riemannRects(f, 0, 1, 100, 'left'));
    const R = riemannSum(riemannRects(f, 0, 1, 100, 'right'));
    const M = riemannSum(riemannRects(f, 0, 1, 100, 'mid'));
    expect(L).toBeLessThan(1 / 3);
    expect(R).toBeGreaterThan(1 / 3);
    expect(M).toBeCloseTo(1 / 3, 4);
  });
  it('derivada simbólica y puntos notables de x³ − 3x', () => {
    const f = bindFn('x^3-3*x', ['x'], {})!;
    const d = derivatives('x^3-3*x', {}, f);
    expect(d.f1(2)).toBeCloseTo(9, 6);
    const kinds = notablePoints(f, d, -3, 3).map((p) => p.kind);
    expect(kinds).toContain('max');
    expect(kinds).toContain('min');
    expect(kinds).toContain('inflection');
    expect(kinds.filter((k) => k === 'zero').length).toBe(3);
  });
  it('límite numérico y tabla de valores', () => {
    const f = bindFn('(x^2-1)/(x-1)', ['x'], {})!;
    const li = limitInfo(f, 1);
    expect(li.both).toBeCloseTo(2, 3);
    expect(valueTable(f, 0, 1, 3)).toHaveLength(3);
  });
  it('guardar y restaurar el estado es estable y descarta basura', () => {
    const st = defaultState();
    st.fns[0]!.expr = 'x^2';
    const back = sanitizeState(serializeState(st));
    expect(back?.fns[0]?.expr).toBe('x^2');
    expect(sanitizeState({ mode: 'raro', fns: 5 })).toBeNull();
    expect(sanitizeState(null)).toBeNull();
  });
});

describe('Mapa: búsqueda, filtros y ruta', () => {
  it('busca por título, por unidad y por meta', () => {
    expect(searchTopics('fracciones').length).toBeGreaterThan(0);
    const t = TOPICS.find((x) => x.goal && x.goal.length > 20)!;
    const word = t.goal.split(/\s+/).find((w) => w.length > 6)!;
    expect(searchTopics(word).some((x) => x.id === t.id)).toBe(true);
    expect(searchTopics('zzzzqxw')).toEqual([]);
  });
  it('filtros por estado, con repasos vencidos como «por repasar»', () => {
    expect(matchesFilter('ready', 'ready')).toBe(true);
    expect(matchesFilter('learned', 'ready')).toBe(false);
    expect(matchesFilter('learned', 'review', true)).toBe(true);
    expect(matchesFilter('locked', 'all')).toBe(true);
  });
  it('ruta: lo que falta va en orden de prerrequisitos y excluye lo aprendido', () => {
    const deep = TOPICS.find((t) => t.prereqs.length > 0 && t.unit.startsWith('reales') && t.prereqs.some((p) => TOPICS.find((q) => q.id === p)!.prereqs.length > 0))!;
    const empty = routeInfo({ status: {}, available: {} } as never, deep.id);
    expect(empty.missing.length).toBeGreaterThan(1);
    const pos = new Map(empty.missing.map((m, i) => [m, i]));
    for (const m of empty.missing) {
      for (const p of TOPICS.find((t) => t.id === m)!.prereqs) if (pos.has(p)) expect(pos.get(p)!).toBeLessThan(pos.get(m)!);
    }
    const first = empty.missing[0]!;
    const some = routeInfo({ status: { [first]: 'mastered' }, available: {} } as never, deep.id);
    expect(some.missing).not.toContain(first);
    expect(some.have).toContain(first);
  });
});

describe('Formulario: búsqueda y glosario', () => {
  it('encuentra fórmulas por su contenido', () => {
    expect(matchesAll(latexSearchText(String.raw`\sqrt{a^2+b^2}`), 'raiz')).toBe(true);
    expect(matchesAll(latexSearchText(String.raw`\frac{a}{b}`), 'fraccion')).toBe(true);
    expect(matchesAll(latexSearchText(String.raw`\sin x`), 'sen')).toBe(true);
    expect(matchesAll(latexSearchText(String.raw`\int x\,dx`), 'integral')).toBe(true);
    expect(matchesAll(latexSearchText(String.raw`x^2`), 'cuadrado')).toBe(false);
  });
  it('glosario alfabético, sin duplicados y con inicial sin acentos', () => {
    const mk = (terms: { term: string; def: string }[]) => ({ lesson: { reading: { terms } } }) as never;
    const contents = new Map([
      ['a/1', mk([{ term: 'Álgebra', def: 'x' }, { term: 'Cuadrado', def: 'y' }])],
      ['a/2', mk([{ term: 'algebra', def: 'z' }, { term: 'Binomio', def: 'w' }])],
    ]);
    const g = buildGlossary(contents, ['a/1', 'a/2']);
    expect(g.map((e) => e.term)).toEqual(['Álgebra', 'Binomio', 'Cuadrado']);
    expect(g[0]!.defs).toHaveLength(2);
    expect(initialOf('Álgebra')).toBe('A');
    expect(initialOf('3D')).toBe('3'.match(/[A-Z]/) ? '3' : '#');
  });
});
