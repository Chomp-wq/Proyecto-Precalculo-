/** Ajustes: recordatorio diario (solo donde el dispositivo puede programarlo). */
import { useState } from 'react';
import { DEFAULT_REMINDER, reminderSupported, requestReminderPermission, syncReminders, type ReminderSettings } from '@/platform/reminder';
import { Card, useToast } from '@/ui';
import { useEngine, useTrustedNow } from '../engine';
import { REMINDER_SETTING } from '../safety/ReminderHost';
import { reminderFacts } from '../safety/reminderFacts';
import s from './profile.module.css';

const two = (n: number) => String(n).padStart(2, '0');

export function ReminderCard() {
  const engine = useEngine();
  const now = useTrustedNow();
  const toast = useToast();
  const [value, setValue] = useState<ReminderSettings>(() => engine.getSetting<ReminderSettings>(REMINDER_SETTING) ?? DEFAULT_REMINDER);
  const [denied, setDenied] = useState(false);
  if (!reminderSupported()) return null;
  const save = (next: ReminderSettings) => {
    setValue(next);
    engine.setSetting(REMINDER_SETTING, next);
    void syncReminders(next, reminderFacts(engine, now()), Date.now()).catch(() => toast.show('No pudimos programar el recordatorio.', 'error'));
  };
  const toggle = async (on: boolean) => {
    if (on && (await requestReminderPermission().catch(() => 'denied')) !== 'granted') {
      setDenied(true);
      return;
    }
    setDenied(false);
    save({ ...value, on });
  };
  return (
    <Card className={s.setting} aria-labelledby="set-reminder">
      <h2 id="set-reminder" className={s.h2}>
        Recordatorio
      </h2>
      <label className={s.switchRow}>
        <input type="checkbox" role="switch" checked={value.on} onChange={(e) => void toggle(e.target.checked)} className={s.switchBox} />
        <span className={s.para}>Recordarme estudiar cada día</span>
      </label>
      {value.on && (
        <label className={s.switchRow}>
          <span className={s.para}>Hora</span>
          <input
            type="time"
            className={s.time}
            value={`${two(value.hour)}:${two(value.minute)}`}
            onChange={(e) => {
              const [hour, minute] = e.target.value.split(':').map(Number);
              if (Number.isInteger(hour) && Number.isInteger(minute)) save({ ...value, hour, minute });
            }}
          />
        </label>
      )}
      {denied && (
        <p className={s.error} role="alert">
          Activa las notificaciones de Dominio en los ajustes del teléfono e inténtalo otra vez.
        </p>
      )}
      <span className={s.muted}>Sin internet. Si pasas una semana sin abrir la app, deja de avisar.</span>
    </Card>
  );
}
