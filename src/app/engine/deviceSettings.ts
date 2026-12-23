/**
 * Ajustes del aparato guardados en el motor (accesibilidad y recordatorio): se vuelven a aplicar cuando cambian por
 * cualquier vía, también al restaurar o deshacer, incluido «ya no hay ajuste».
 */
import type { Engine } from '@/core/engine';
import { DEFAULT_REMINDER, type ReminderSettings } from '@/platform/reminder';
import { A11Y_SETTING, applyA11y, parseA11y } from '@/ui';
import { REMINDER_SETTING } from '../safety/ReminderHost';

export function watchDeviceSettings(engine: Engine, syncReminder: (settings: ReminderSettings) => void): () => void {
  const read = (key: string) => JSON.stringify(engine.getSetting(key) ?? null);
  // Sin ajuste guardado al arrancar se respeta el espejo que ya se aplicó.
  let a11y = 'null';
  // Al arrancar no se reprograma: eso ocurre cada vez que la app se oculta.
  let reminder = read(REMINDER_SETTING);
  const sync = () => {
    const nextA11y = read(A11Y_SETTING);
    if (nextA11y !== a11y) {
      a11y = nextA11y;
      applyA11y(parseA11y(engine.getSetting(A11Y_SETTING)));
    }
    const nextReminder = read(REMINDER_SETTING);
    if (nextReminder !== reminder) {
      reminder = nextReminder;
      syncReminder(engine.getSetting<ReminderSettings>(REMINDER_SETTING) ?? DEFAULT_REMINDER);
    }
  };
  sync();
  return engine.subscribe(sync);
}
