// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { AnswerInput, MathInputProvider, MathKeyboardDock, emptyAnswer } from '@/content-ui/input';
import { choiceDisplayOrder, isPermutation, shuffledOrder } from '@/content-ui/input/answer';
import { checkAnswer, isAnswerComplete } from '@/core/math';
import type { AnswerSpec, CheckResult, StudentAnswer } from '@/core/types';

afterEach(cleanup);

/** Monta un AnswerInput controlado y guarda cada valor emitido. */
function mount(spec: AnswerSpec, opts: { seed?: number; result?: CheckResult; initial?: StudentAnswer; onSubmit?: () => void; disabled?: boolean } = {}) {
  const emitted: StudentAnswer[] = [];
  function H() {
    const [v, setV] = useState<StudentAnswer | undefined>(opts.initial);
    return (
      <MathInputProvider>
        <AnswerInput
          spec={spec}
          value={v}
          onChange={(x) => {
            emitted.push(x);
            setV(x);
          }}
          seed={opts.seed}
          result={opts.result}
          onSubmit={opts.onSubmit}
          disabled={opts.disabled}
        />
        <MathKeyboardDock />
      </MathInputProvider>
    );
  }
  render(<H />);
  return { emitted, last: () => emitted[emitted.length - 1] };
}

const typeInto = (el: HTMLElement, text: string) => {
  act(() => el.focus());
  for (const ch of text) fireEvent.keyDown(el, { key: ch });
};
const boxes = () => screen.getAllByRole('textbox');

describe('emptyAnswer: forma correcta por tipo', () => {
  const T = (spec: AnswerSpec) => emptyAnswer(spec, 3);
  it('texto', () => {
    for (const spec of [
      { kind: 'number', value: 1 }, { kind: 'expr', expr: 'x' }, { kind: 'equation', lhs: 'y', rhs: 'x' },
      { kind: 'interval', value: 'R' }, { kind: 'complex', re: '1', im: '2' }, { kind: 'set', values: ['1'] },
    ] as AnswerSpec[]) expect(T(spec)).toBe('');
  });
  it('tuple y matrix', () => {
    expect(T({ kind: 'tuple', values: ['1', '2', '3'] })).toEqual(['', '', '']);
    expect(T({ kind: 'matrix', rows: [['1', '2'], ['3', '4']] })).toEqual([['', ''], ['', '']]);
  });
  it('selección, orden y plot', () => {
    expect(T({ kind: 'choice', options: ['a', 'b'], correct: 0 })).toBe(-1);
    expect(T({ kind: 'multichoice', options: ['a', 'b'], correct: [0] })).toEqual([]);
    expect(T({ kind: 'plot', mode: 'points', x: [-5, 5], y: [-5, 5], points: [[0, 0]] })).toEqual([]);
    const o = T({ kind: 'order', items: ['1', '2', '3', '4'] }) as number[];
    expect(isPermutation(o, 4)).toBe(true);
    expect(o).not.toEqual([0, 1, 2, 3]);
  });
  it('multi', () => {
    const a = T({
      kind: 'multi',
      parts: [
        { label: 'a', answer: { kind: 'number', value: 1 } },
        { label: 'b', answer: { kind: 'tuple', values: ['1', '2'] } },
      ],
    });
    expect(a).toEqual(['', ['', '']]);
  });
  it('el orden inicial nunca es el correcto, para muchas semillas y tamaños', () => {
    for (let n = 2; n <= 7; n++) {
      for (let seed = 0; seed < 60; seed++) {
        expect(shuffledOrder(n, seed, 'order')).not.toEqual(Array.from({ length: n }, (_, i) => i));
      }
    }
  });
});

describe('number / expr / equation / interval / complex', () => {
  it.each([
    [{ kind: 'number', value: 0.5 }, '1/2'],
    [{ kind: 'expr', expr: 'x^2', vars: ['x'] }, 'x^2'],
    [{ kind: 'equation', lhs: 'y', rhs: '2x' }, 'y=2x'],
    [{ kind: 'interval', value: '(-inf, 2]' }, '[1,4)'],
    [{ kind: 'complex', re: '1', im: '1' }, '3+2i'],
  ] as [AnswerSpec, string][])('%j emite un string', (spec, text) => {
    const { last } = mount(spec);
    typeInto(boxes()[0]!, text);
    expect(last()).toBe(text);
    expect(typeof last()).toBe('string');
  });
  it('muestra la unidad a la derecha, sin revelar la respuesta', () => {
    mount({ kind: 'number', value: 12.25, unit: 'cm²', exact: '49/4', fraction: true });
    expect(screen.getByText('cm²')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/12\.25|49\/4/);
  });
  it('expr con plusC muestra la tecla C', () => {
    mount({ kind: 'expr', expr: 'x^3/3', plusC: true });
    act(() => boxes()[0]!.focus());
    expect(screen.getByRole('button', { name: 'variable C' })).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'variable C' }));
    expect(screen.getByRole('textbox').textContent).toContain('C');
  });
  it('el teclado no revela la forma: ni el número de soluciones ni el valor', () => {
    mount({ kind: 'number', value: 7 });
    act(() => boxes()[0]!.focus());
    expect(document.body.textContent).not.toMatch(/\b7\b.*solu/);
  });
  it('Enter / «Listo» llama a onSubmit', () => {
    const onSubmit = vi.fn();
    mount({ kind: 'number', value: 1 }, { onSubmit });
    act(() => boxes()[0]!.focus());
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Listo' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(boxes()[0]!, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
  it('colorea según el veredicto', () => {
    mount({ kind: 'number', value: 1 }, { result: { verdict: 'incorrect', message: 'no' } });
    expect(document.querySelector('[data-status="incorrect"]')).not.toBeNull();
  });
  it('deshabilitado congela el campo', () => {
    const { emitted } = mount({ kind: 'number', value: 1 }, { disabled: true });
    fireEvent.keyDown(boxes()[0]!, { key: '1' });
    expect(emitted).toHaveLength(0);
  });
});

describe('set', () => {
  const spec: AnswerSpec = { kind: 'set', values: ['3', '-2'] };
  it('emite string con comas', () => {
    const { last } = mount(spec);
    typeInto(boxes()[0]!, '3,-2');
    expect(last()).toBe('3,-2');
  });
  it('«No tiene solución» emite { none: true } y vuelve a string', () => {
    const { last } = mount(spec, { initial: '1' });
    const cb = screen.getByRole('checkbox', { name: /No tiene solución/ });
    fireEvent.click(cb);
    expect(last()).toEqual({ none: true });
    expect(cb.getAttribute('aria-checked')).toBe('true');
    expect(boxes()[0]!.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(cb);
    expect(last()).toBe('');
    expect(cb.getAttribute('aria-checked')).toBe('false');
  });
  it('no revela cuántas soluciones hay', () => {
    mount({ kind: 'set', values: ['1', '2', '3', '4'] });
    expect(boxes()).toHaveLength(1);
  });
});

describe('tuple y matrix', () => {
  it('tuple emite string[] y Siguiente recorre los componentes', () => {
    const { last } = mount({ kind: 'tuple', values: ['2', '-3'], brackets: 'paren' });
    expect(boxes()).toHaveLength(2);
    typeInto(boxes()[0]!, '2');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Siguiente' }));
    expect(document.activeElement).toBe(boxes()[1]);
    fireEvent.pointerDown(screen.getByRole('button', { name: '9' }));
    expect(last()).toEqual(['2', '9']);
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
  });
  it('tuple con ⟨ ⟩', () => {
    const { last } = mount({ kind: 'tuple', values: ['3', '4'], brackets: 'angle' });
    typeInto(boxes()[1]!, '4');
    expect(last()).toEqual(['', '4']);
  });
  it('matrix emite string[][] con la forma de la matriz', () => {
    const { last } = mount({ kind: 'matrix', rows: [['1', '2', '3'], ['4', '5', '6']] });
    expect(boxes()).toHaveLength(6);
    typeInto(boxes()[4]!, '8');
    expect(last()).toEqual([['', '', ''], ['', '8', '']]);
  });
});

describe('choice', () => {
  const spec: AnswerSpec = { kind: 'choice', options: ['uno', 'dos', 'tres', 'cuatro', 'cinco'], correct: 2 };
  const shown = () => screen.getAllByRole('radio').map((r) => r.textContent!.replace(/^[A-Z]/, ''));

  it('emite el índice ORIGINAL de la opción tocada, sin importar el barajado', () => {
    const { last } = mount(spec, { seed: 11 });
    for (const [i, name] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) {
      fireEvent.click(screen.getByRole('radio', { name: new RegExp(name) }));
      expect(last()).toBe(i);
    }
  });
  it('el barajado es determinista por seed', () => {
    mount(spec, { seed: 5 });
    const a = shown();
    cleanup();
    mount(spec, { seed: 5 });
    expect(shown()).toEqual(a);
    expect([...a].sort()).toEqual(['cinco', 'cuatro', 'dos', 'tres', 'uno']);
    const orders = new Set<string>();
    for (let seed = 0; seed < 12; seed++) {
      cleanup();
      mount(spec, { seed });
      orders.add(shown().join());
    }
    expect(orders.size).toBeGreaterThan(3);
  });
  it('fixedOrder respeta el orden dado', () => {
    mount({ ...spec, fixedOrder: true } as AnswerSpec, { seed: 9 });
    expect(shown()).toEqual(['uno', 'dos', 'tres', 'cuatro', 'cinco']);
    expect(choiceDisplayOrder(5, 9, true)).toEqual([0, 1, 2, 3, 4]);
  });
  it('tras calificar marca la elegida sin revelar la correcta', () => {
    mount(spec, { seed: 2, initial: 0, result: { verdict: 'incorrect', message: 'x' } });
    const radios = screen.getAllByRole('radio');
    const marked = radios.filter((r) => /card_incorrect/.test(r.className));
    expect(marked).toHaveLength(1);
    expect(marked[0]!.textContent).toContain('uno');
    expect(radios.filter((r) => /card_correct/.test(r.className))).toHaveLength(0);
  });
  it('correcta se pinta de verde', () => {
    mount(spec, { seed: 2, initial: 2, result: { verdict: 'correct' } });
    expect(screen.getAllByRole('radio').filter((r) => /card_correct/.test(r.className))).toHaveLength(1);
  });
  it('acepta opciones con texto (objeto)', () => {
    const { last } = mount({ kind: 'choice', correct: 0, fixedOrder: true, options: [{ text: 'Sí' }, { text: 'No' }] });
    fireEvent.click(screen.getByRole('radio', { name: /No/ }));
    expect(last()).toBe(1);
  });
  it('disabled no deja elegir', () => {
    const { emitted } = mount(spec, { disabled: true });
    fireEvent.click(screen.getAllByRole('radio')[0]!);
    expect(emitted).toHaveLength(0);
  });
});

describe('multichoice', () => {
  const spec: AnswerSpec = { kind: 'multichoice', options: ['a', 'b', 'c', 'd'], correct: [0, 3] };
  it('emite índices originales ordenados y permite quitar', () => {
    const { last } = mount(spec, { seed: 4 });
    const pick = (t: string) => fireEvent.click(screen.getByRole('checkbox', { name: t }));
    pick('d');
    expect(last()).toEqual([3]);
    pick('a');
    expect(last()).toEqual([0, 3]);
    pick('d');
    expect(last()).toEqual([0]);
  });
});

describe('order', () => {
  const spec: AnswerSpec = { kind: 'order', items: ['A', 'B', 'C', 'D'] };
  const listed = () => within(screen.getByRole('list')).getAllByRole('listitem').map((li) => Number(li.getAttribute('data-index')));

  it('el orden inicial es una permutación barajada que no es la correcta, y se informa', () => {
    const { emitted } = mount(spec, { seed: 8 });
    const first = listed();
    expect(isPermutation(first, 4)).toBe(true);
    expect(first).not.toEqual([0, 1, 2, 3]);
    expect(emitted[0]).toEqual(first);
  });
  it('determinista por seed', () => {
    mount(spec, { seed: 8 });
    const a = listed();
    cleanup();
    mount(spec, { seed: 8 });
    expect(listed()).toEqual(a);
  });
  it('▲▼ intercambian y emiten permutaciones de índices originales', () => {
    const { last } = mount(spec, { seed: 8 });
    const start = listed();
    fireEvent.click(screen.getAllByRole('button', { name: /^Bajar/ })[0]!);
    const after = last() as number[];
    expect(isPermutation(after, 4)).toBe(true);
    expect(after).toEqual([start[1], start[0], start[2], start[3]]);
    fireEvent.click(screen.getAllByRole('button', { name: /^Subir/ })[1]!);
    expect(last()).toEqual(start);
  });
  it('se puede llegar al orden correcto y el valor lo refleja', () => {
    const { last } = mount(spec, { seed: 8 });
    // ordenamiento por burbuja con los botones
    for (let pass = 0; pass < 6; pass++) {
      const cur = listed();
      for (let i = 0; i < cur.length - 1; i++) {
        if (cur[i]! > cur[i + 1]!) {
          fireEvent.click(screen.getAllByRole('button', { name: /^Bajar/ })[i]!);
          break;
        }
      }
    }
    expect(last()).toEqual([0, 1, 2, 3]);
  });
  it('los extremos deshabilitan ▲ / ▼', () => {
    mount(spec, { seed: 8 });
    expect((screen.getAllByRole('button', { name: /^Subir/ })[0] as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getAllByRole('button', { name: /^Bajar/ })[3] as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('plot', () => {
  it('monta el control de la gráfica sin fallar', async () => {
    mount({ kind: 'plot', mode: 'points', x: [-5, 5], y: [-5, 5], points: [[1, 2]] });
    expect(document.body.innerHTML.length).toBeGreaterThan(0);
  });
});

describe('multi', () => {
  const spec: AnswerSpec = {
    kind: 'multi',
    parts: [
      { label: 'a) Evalúa $f(3)$', answer: { kind: 'number', value: 5 } },
      { label: 'b) ¿Es par?', answer: { kind: 'choice', options: ['Sí', 'No'], correct: 0, fixedOrder: true } },
      { label: 'c) Punto', answer: { kind: 'tuple', values: ['1', '2'] } },
    ],
  };
  it('emite un arreglo por parte con la forma de cada una', () => {
    const { last } = mount(spec, { seed: 3 });
    expect(screen.getByText(/a\) Evalúa/)).toBeTruthy();
    typeInto(boxes()[0]!, '5');
    expect(last()).toEqual(['5', -1, ['', '']]);
    fireEvent.click(screen.getByRole('radio', { name: /No/ }));
    expect(last()).toEqual(['5', 1, ['', '']]);
    typeInto(boxes()[1]!, '7');
    expect(last()).toEqual(['5', 1, ['7', '']]);
  });
  it('colorea cada parte con result.parts', () => {
    mount(spec, { initial: ['5', 0, ['1', '2']], result: { verdict: 'incorrect', parts: ['correct', 'incorrect', 'almost'] } });
    expect(document.querySelectorAll('[data-status="correct"]').length).toBe(1);
    expect(screen.getAllByRole('radio').filter((r) => /card_incorrect/.test(r.className))).toHaveLength(1);
    expect(document.querySelectorAll('[data-status="almost"]').length).toBe(2);
  });
  it('«Siguiente» recorre las partes con campo en orden', () => {
    mount(spec);
    act(() => boxes()[0]!.focus());
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Siguiente' }));
    expect(document.activeElement).toBe(boxes()[1]);
  });
});

describe('contrato con el motor', () => {
  it('los valores emitidos son aceptados por checkAnswer / isAnswerComplete', () => {
    const spec: AnswerSpec = { kind: 'set', values: ['3', '-2'] };
    const { last } = mount(spec);
    typeInto(boxes()[0]!, '3,-2');
    expect(isAnswerComplete(spec, last()!)).toBe(true);
    expect(checkAnswer(spec, last()!).verdict).toBe('correct');

    cleanup();
    const spec2: AnswerSpec = { kind: 'choice', options: ['a', 'b', 'c'], correct: 1 };
    const m2 = mount(spec2, { seed: 6 });
    fireEvent.click(screen.getByRole('radio', { name: /b$/ }));
    expect(checkAnswer(spec2, m2.last()!).verdict).toBe('correct');

    cleanup();
    const spec3: AnswerSpec = { kind: 'matrix', rows: [['1', '2'], ['3', '4']] };
    const m3 = mount(spec3);
    ['1', '2', '3', '4'].forEach((t, i) => typeInto(boxes()[i]!, t));
    expect(checkAnswer(spec3, m3.last()!).verdict).toBe('correct');

    cleanup();
    const spec4: AnswerSpec = { kind: 'order', items: ['x', 'y', 'z'] };
    const m4 = mount(spec4, { seed: 1 });
    expect(checkAnswer(spec4, m4.last()!).verdict).toBe('incorrect');
  });
});
