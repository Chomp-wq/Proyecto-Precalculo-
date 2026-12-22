/**
 * Recordatorio diario de estudio con notificaciones locales (sin internet ni servidor).
 * Apagado hasta que la persona lo encienda. Ver docs/PLAN_2_2.md.
 */
export interface ReminderSettings {
  on: boolean;
  /** Hora local. */
  hour: number;
  minute: number;
}

/** Lo que hace falta para redactar los avisos de los próximos días. */
export interface ReminderFacts {
  /** ¿Ya se cumplió la meta de hoy? (hoy no se avisa) */
  doneToday: boolean;
  streakDays: number;
  /** Repasos que habrá vencidos en cada uno de los próximos 7 días (0 = hoy). */
  dueByDay: number[];
  exam: { name: string; daysLeft: number } | null;
}

export const DEFAULT_REMINDER: ReminderSettings = { on: false, hour: 19, minute: 0 };

export function reminderSupported(): boolean {
  return false;
}

/** Pide permiso si hace falta. */
export async function requestReminderPermission(): Promise<'granted' | 'denied'> {
  return 'denied';
}

/** Vuelve a programar los avisos (o los quita si `on` es false). Llamar al cambiar el ajuste y al salir de la app. */
export async function syncReminders(_settings: ReminderSettings, _facts: ReminderFacts, _now: number): Promise<void> {}
