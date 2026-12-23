/** Zona PRÁCTICA (cierre 2.2): figura, opciones y variante de la verificación de proceso. */
import { describe, expect, it } from 'vitest';
import type { NumberAnswer, TopicContent } from '@/core/types';
import { fakeTopic, onboarded, solveOk, topoOrder } from './helpers';

const ROOT = topoOrder()[0];
const VARIANTS = ['a', 'b', 'c', 'd'];

/** Cada variante tiene su número de pasos (a = 4 … d = 1), así que cambiar de variante se nota. */
function contentWith(answer: 'number' | 'choice'): TopicContent {
  const base = fakeTopic(ROOT);
  return {
    ...base,
    variants: VARIANTS,
    generate: (rng, opts) => {
      const variant = opts.variant ?? rng.pick(VARIANTS);
      const p = base.generate(rng, { level: opts.level, variant: 'a' });
      const n = 4 - VARIANTS.indexOf(variant);
      return {
        ...p,
        variant,
        figure: { type: 'numberline' as const, range: [0, 5] as [number, number], alt: 'recta' },
        ...(answer === 'choice' ? { answer: { kind: 'choice' as const, options: ['buena', 'mala 1', 'mala 2', 'mala 3'], correct: 0 } } : {}),
        solution: Array.from({ length: n }, (_, k) => ({
          text: `Paso ${k + 1}`,
          ask: { prompt: `¿Paso ${k + 1}?`, answer: { kind: 'number' as const, value: rng.int(1, 9999) } },
        })),
      };
    },
  };
}

async function inVerification(answer: 'number' | 'choice' = 'number', seed?: number) {
  const rig = await onboarded(seed === undefined ? {} : { seed });
  rig.deps.content.loadTopic = async () => contentWith(answer);
  const check = rig.deps.check;
  rig.deps.check = (spec, a) => (spec.kind === 'choice' ? { verdict: a === spec.correct ? 'correct' : 'incorrect' } : check(spec, a));
  const s = await rig.engine.startTopic(ROOT);
  if (answer === 'number') solveOk(s, 1000);
  else s.submit(0, { elapsedMs: 1000 });
  expect(s.getView().phase).toBe('verifying');
  return { rig, s };
}

/** La variante de la comprobación se reconoce por cuántos pasos tiene. */
const variantOf = (s: { getView(): { verification: { steps: unknown[] } | null } }) => VARIANTS[4 - s.getView().verification!.steps.length];
const values = (s: import('@/core/engine').TopicSession) => JSON.stringify(s.getView().verification!.steps.map((x) => (x.answer as NumberAnswer).value));

describe('verificación de proceso: lo que se ve', () => {
  it('C1: lleva la figura del ejercicio', async () => {
    const { s } = await inVerification();
    expect(s.getView().verification!.figure).toEqual({ type: 'numberline', range: [0, 5], alt: 'recta' });
  });

  it('C2: en ejercicios de opciones las lleva, revueltas y sin marcar la correcta', async () => {
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const { s } = await inVerification('choice', seed);
      const v = s.getView().verification!;
      expect(v.options!.map((o) => o.text).sort()).toEqual(['buena', 'mala 1', 'mala 2', 'mala 3']);
      expect(JSON.stringify(v.options)).not.toContain('correct');
      firsts.add(v.options![0]!.text!);
    }
    expect(firsts.size).toBeGreaterThan(1); // el orden no delata la buena
  });

  it('C2: con respuesta escrita no hay opciones', async () => {
    const { s } = await inVerification();
    expect(s.getView().verification!.options).toBeUndefined();
  });
});

describe('C3: la comprobación pendiente conserva la variante', () => {
  it('salir y volver: otros números, misma variante', async () => {
    const { rig, s } = await inVerification();
    const variant = variantOf(s);
    let prev = values(s);
    let session = s;
    for (let i = 0; i < 12; i++) {
      session.finish();
      session = await rig.engine.startTopic(ROOT);
      expect(session.getView().phase).toBe('verifying');
      expect(variantOf(session)).toBe(variant);
      expect(values(session)).not.toBe(prev);
      prev = values(session);
    }
  });

  it('perder el foco: otros números, misma variante', async () => {
    const { s } = await inVerification();
    const variant = variantOf(s);
    for (let i = 0; i < 12; i++) {
      const prev = values(s);
      s.reportFocusLost();
      expect(variantOf(s)).toBe(variant);
      expect(values(s)).not.toBe(prev);
    }
  });

  it('una práctica guardada sin la variante de la comprobación sigue abriendo', async () => {
    const { rig } = await inVerification();
    const engine = await rig.reopen();
    const core = (engine as unknown as { core?: { state: { practice: { data: { ex: { verify: { variant?: string } } } } | null } } }).core;
    if (core?.state.practice) delete core.state.practice.data.ex.verify.variant;
    const s = await engine.startTopic(ROOT);
    expect(s.getView().phase).toBe('verifying');
    expect(s.getView().verification!.steps.length).toBeGreaterThan(0);
  });
});

describe('verificación de proceso: ni el orden ni el número de pasos se regalan', () => {
  const OPTIONS = ['buena', 'mala 1', 'mala 2', 'mala 3'];

  it('las opciones no se revuelven con la misma semilla con que el generador ya las revolvió', async () => {
    const base = contentWith('number');
    const shuffled: TopicContent = {
      ...base,
      // Como el contenido real: el generador revuelve las opciones antes que nada.
      generate: (rng, opts) => {
        const options = rng.shuffle(OPTIONS);
        const p = base.generate(rng, opts);
        return { ...p, answer: { kind: 'choice', options, correct: options.indexOf('buena') } };
      },
    };
    const at = [0, 0, 0, 0];
    for (let seed = 1; seed <= 40; seed++) {
      const rig = await onboarded({ seed });
      rig.deps.content.loadTopic = async () => shuffled;
      rig.deps.check = (spec, a) => ({ verdict: spec.kind === 'choice' && a === spec.correct ? 'correct' : 'incorrect' });
      const s = await rig.engine.startTopic(ROOT);
      const answer = s.getView().problem.answer as { correct: number };
      s.submit(answer.correct, { elapsedMs: 1000 });
      at[s.getView().verification!.options!.findIndex((o) => o.text === 'buena')] += 1;
    }
    expect(Math.max(...at)).toBeLessThan(25);
  });

  it('una variante con distintos recorridos repite el mismo número de pasos al volver y al perder el foco', async () => {
    const base = contentWith('number');
    const uneven: TopicContent = {
      ...base,
      variants: ['a'],
      generate: (rng, opts) => {
        const p = base.generate(rng, { ...opts, variant: 'a' });
        return { ...p, solution: p.solution.slice(0, rng.int(1, 4)) };
      },
    };
    const rig = await onboarded();
    rig.deps.content.loadTopic = async () => uneven;
    let s = await rig.engine.startTopic(ROOT);
    solveOk(s, 1000);
    const n = s.getView().verification!.steps.length;
    for (let i = 0; i < 12; i++) {
      s.reportFocusLost();
      expect(s.getView().verification!.steps).toHaveLength(n);
      s.finish();
      s = await rig.engine.startTopic(ROOT);
      expect(s.getView().verification!.steps).toHaveLength(n);
    }
  });
});
