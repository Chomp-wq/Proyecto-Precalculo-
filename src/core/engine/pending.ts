/**
 * Orden de lo que está a medias: evaluación inicial, comprobación, simulacro, repaso y, al final, corregir errores.
 * Cada cosa espera a las de arriba, así que la primera de la lista siempre se puede terminar.
 */
import type { EngineCore } from './core';
import { EngineError } from './engine';
import { closeExpiredMock } from './mock';

/** Lo que se quiere empezar o retomar. */
export type Opening = 'check' | 'review' | 'fix';

/** Lanza `EngineError('unavailable')` si algo de mayor prioridad está a medias. */
export async function assertFree(core: EngineCore, opening: Opening): Promise<void> {
  // Un simulacro sin tiempo no bloquea: se cierra y se califica.
  await closeExpiredMock(core);
  const st = core.state;
  const what =
    st.placement.status === 'active' || st.placement.status === 'suspended'
      ? 'tu evaluación inicial'
      : opening !== 'check' && st.check.active
        ? 'tu comprobación'
        : st.mock.active
          ? 'tu simulacro'
          : opening === 'fix' && st.review.active
            ? 'tu repaso'
            : null;
  if (what) throw new EngineError('unavailable', `Primero termina ${what}.`);
}
