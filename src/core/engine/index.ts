/** Motor de aprendizaje de Dominio: punto de entrada. */
export { createEngine, EngineError } from './engine';
export type { EngineWithTick } from './engine';
export * from './types';
export { AREA_TITLES } from './areas';
export { PLACEMENT_PARAMS, questionBudget } from './placement';
export { hmacHex, sha256, toHex, utf8 } from './hmac';
