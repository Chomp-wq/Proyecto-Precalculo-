/**
 * Gancho SOLO para compilaciones de pruebas E2E (`vite build --mode e2e`).
 * En producción `import.meta.env.MODE` se reemplaza por una constante y esta rama se elimina por completo:
 * no queda ni rastro de `__dominio` en `dist/`.
 */
import { canonicalAnswer } from '@/core/math';
import type { Engine } from '@/core/engine';

export function exposeForE2E(engine: Engine): void {
  if (import.meta.env.MODE === 'e2e') {
    (window as unknown as Record<string, unknown>)['__dominio'] = { engine, canonicalAnswer };
  }
}
