// @vitest-environment happy-dom
/** Cierre 2.2: pasos anteriores en la comprobación, Inicio con algo a medias, voz de listas y celdas con «1.». */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { mainAction } from '@/app/home/mainAction';
import { VerificationBody } from '@/app/practice/VerificationBody';
import { TableView } from '@/content-ui/figures/TableView';
import { MathInputProvider } from '@/content-ui/input';
import type { EngineSnapshot, VerificationView } from '@/core/engine';
import { richTextToSpeech } from '@/platform/speech/latexToSpeech';

afterEach(cleanup);

const num = { kind: 'number' as const, value: 1 };
const view = (current: number): VerificationView => ({
  statement: 'Enunciado',
  reason: 'fast',
  current,
  steps: [
    { prompt: 'primera pregunta', answer: num, before: [{ text: 'Sea u la base.' }] },
    { prompt: 'segunda pregunta', answer: num, before: [{ text: 'resultado del primero', ask: { prompt: 'primera pregunta', answer: num } }, { text: 'paso intermedio' }] },
    { prompt: 'tercera pregunta', answer: num, before: [{ text: 'resultado del segundo' }] },
  ],
});
const body = (current: number) => (
  <MathInputProvider>
    <VerificationBody view={view(current)} value={undefined} onChange={() => {}} onSubmit={() => {}} />
  </MathInputProvider>
);

describe('comprobación: pasos anteriores resueltos', () => {
  it('se ven los anteriores y no el preguntado; con más de dos se pueden plegar', () => {
    const r = render(body(0));
    expect(screen.getByText('Sea u la base.')).toBeTruthy();
    expect(screen.queryByText('resultado del primero')).toBeNull();
    expect(screen.queryByRole('button', { name: /pasos anteriores/ })).toBeNull();
    r.rerender(body(1));
    for (const t of ['Sea u la base.', 'resultado del primero', 'paso intermedio', 'segunda pregunta']) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.queryByText('resultado del segundo')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar los pasos anteriores (3)' }));
    expect(screen.queryByText('paso intermedio')).toBeNull();
    expect(screen.getByText('segunda pregunta')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver los pasos anteriores (3)' })).toBeTruthy();
  });
});

describe('Inicio: primero lo que está a medias', () => {
  const snap = (over: object) =>
    ({
      needsPlacement: false,
      placement: { state: 'done' },
      knowledgeCheck: { mandatory: false, inProgress: false, learnedSince: 0, daysSince: 0 },
      mockInProgress: false,
      reviewInProgress: false,
      continueLearning: [],
      next: null,
      nextReason: null,
      plan: [],
      status: {},
      available: {},
      goalProgress: { total: 0, pct: 0 },
      ...over,
    }) as unknown as EngineSnapshot;
  const check = { mandatory: false, inProgress: true, learnedSince: 3, daysSince: 1 };

  it('evaluación, comprobación, simulacro y repaso, en ese orden', () => {
    const all = { mockInProgress: true, reviewInProgress: true, knowledgeCheck: check };
    expect(mainAction(snap({ ...all, needsPlacement: true, placement: { state: 'active' } })).kind).toBe('placement');
    expect(mainAction(snap(all)).kind).toBe('check');
    expect(mainAction(snap({ mockInProgress: true, reviewInProgress: true })).kind).toBe('mock');
    expect(mainAction(snap({ reviewInProgress: true }))).toMatchObject({ kind: 'review', href: '/repaso' });
  });
});

describe('listas numeradas y celdas de pasos', () => {
  it('la voz empieza en el número del autor', () => {
    expect(richTextToSpeech('2. Intersecciones\n3. Asíntotas')).toBe('Segundo, Intersecciones. Tercero, Asíntotas.');
    expect(richTextToSpeech('12. Fin')).toBe('Número 12, Fin.');
  });

  it('«2. Texto» en una celda es texto corrido; una lista de varios renglones sigue siendo lista', () => {
    const { container } = render(<TableView spec={{ type: 'table', headers: ['Paso'], rows: [['2. Intersecciones'], ['1. uno\n2. dos']], alt: 't' }} />);
    const cells = container.querySelectorAll('td');
    expect(cells[0]!.querySelector('ol')).toBeNull();
    expect(cells[0]!.textContent!.replace(/\u2060/g, '').replace(/\u00a0/g, ' ')).toBe('2. Intersecciones');
    expect(cells[1]!.querySelectorAll('li')).toHaveLength(2);
  });
});
