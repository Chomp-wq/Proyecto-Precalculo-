import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { EngineProvider } from '@/app/engine';
import { createEngine, type Engine } from '@/core/engine';
import { createRng } from '@/core/gen';
import { checkAnswer } from '@/core/math';
import { hasTopicContent, loadTopic } from '@/content/registry';
import { scoreStyleTest } from '@/curriculum/styleTest';
import { MemoryStorage } from '../core/engine/helpers';

/** Motor real sobre almacenamiento en memoria y el contenido que exista en `src/content`. */
export async function realEngine(storage = new MemoryStorage()): Promise<Engine> {
  return createEngine({
    storage,
    content: { loadTopic, hasTopic: hasTopicContent },
    check: checkAnswer,
    createRng,
    entropy: Math.random,
    now: () => Date.now(),
    uptime: () => performance.now(),
  });
}

/** Deja el motor listo para la evaluación inicial. */
export function onboard(engine: Engine, goal: Array<'precalculo' | 'diferencial' | 'integral' | 'multivariable'> = ['precalculo', 'diferencial']) {
  engine.acceptPledge();
  engine.setStyleResult(scoreStyleTest({}));
  engine.setGoal(goal);
}

export function Providers({ engine, children, at = '/' }: { engine: Engine; children: ReactNode; at?: string }) {
  return (
    <EngineProvider engine={engine}>
      <MemoryRouter initialEntries={[at]}>{children}</MemoryRouter>
    </EngineProvider>
  );
}
