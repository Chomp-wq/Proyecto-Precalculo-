/** Se monta una vez: vuelve a programar los recordatorios cada vez que la app se oculta. */
import { useEffect } from 'react';
import { onAppHidden } from '@/platform/lifecycle';
import { reminderSupported, syncReminders, type ReminderSettings } from '@/platform/reminder';
import { useEngine, useTrustedNow } from '../engine';
import { reminderFacts } from './reminderFacts';

export const REMINDER_SETTING = 'reminder';

export function ReminderHost() {
  const engine = useEngine();
  const now = useTrustedNow();
  useEffect(
    () =>
      onAppHidden(() => {
        const settings = engine.getSetting<ReminderSettings>(REMINDER_SETTING);
        if (!settings || !reminderSupported()) return;
        // Los hechos salen de la hora de confianza; las alarmas, de la del teléfono.
        void syncReminders(settings, reminderFacts(engine, now()), Date.now()).catch(() => {});
      }),
    [engine, now],
  );
  return null;
}
