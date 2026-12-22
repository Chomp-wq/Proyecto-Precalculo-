/** Estado del guardado, el respaldo y el reloj (`EngineSnapshot.safety`). Reglas en docs/PLAN_2_2.md. */
import type { EngineCore } from './core';
import type { SafetyView } from './types';

export function safetyView(core: EngineCore): SafetyView {
  return { storageFailing: false, clockAheadDays: 0, lastBackupAt: core.state.lastBackupAt, backupDue: false, undo: null };
}
