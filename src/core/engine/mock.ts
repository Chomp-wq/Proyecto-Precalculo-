/** Simulacro de examen con reloj. Contrato en `types.ts` (`MockSession`) y reglas en docs/PLAN_2_2.md. */
import type { EngineCore } from './core';
import type { MockOptions, MockSession } from './types';

export async function openMock(_core: EngineCore, _opts: MockOptions): Promise<MockSession> {
  throw new Error('Simulacro pendiente de construir.');
}
