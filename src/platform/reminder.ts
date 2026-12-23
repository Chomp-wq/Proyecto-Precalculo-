/**
 * Recordatorio diario de estudio con notificaciones locales (sin internet ni servidor).
 * Apagado hasta que la persona lo encienda. Ver docs/PLAN_2_2.md.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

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

export interface Reminder {
  id: number;
  at: Date;
  title: string;
  body: string;
}

export const DEFAULT_REMINDER: ReminderSettings = { on: false, hour: 19, minute: 0 };

/** Un id fijo por día (0 = hoy): reprogramar reemplaza, nunca acumula. */
export const REMINDER_IDS: readonly number[] = [7001, 7002, 7003, 7004, 7005, 7006, 7007];

const CHANNEL = 'recordatorio';

const PHRASES: readonly string[] = [
  'Un ratito de práctica hoy y mañana se siente más fácil.',
  '¿Tienes diez minutos? Alcanzan para avanzar en tu mapa.',
  'Tu siguiente tema te está esperando cuando gustes.',
  'Con un par de ejercicios ya cuenta el día.',
  'Buen momento para una vuelta corta de práctica.',
  'Poco y seguido: así se queda lo que aprendes.',
  '¿Resolvemos algo? Tú eliges por dónde empezar.',
  'Hoy puede ser el día en que ese tema haga clic.',
  'Una pausa para pensar en matemáticas, a tu ritmo.',
  'Lo que ya sabes se mantiene fresco usándolo un poco.',
];

/** Días transcurridos de calendario, para rotar las frases sin azar. */
const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

function bodyFor(i: number, at: Date, facts: ReminderFacts): string {
  const phrase = PHRASES[dayNumber(at) % PHRASES.length]!;
  const parts: string[] = [];
  const left = facts.exam ? facts.exam.daysLeft - i : -1;
  if (facts.exam && left >= 0) {
    const name = `«${facts.exam.name}»`;
    if (left === 0) parts.push(`Hoy es ${name}. ¡Mucho éxito!`);
    else if (left === 1) parts.push(`Mañana es ${name}. Un repaso tranquilo ayuda.`);
    else parts.push(`Faltan ${left} días para ${name}.`);
  }
  const due = facts.dueByDay[i] ?? 0;
  if (due > 0) parts.push(due === 1 ? 'Tienes 1 repaso listo.' : `Tienes ${due} repasos listos.`);
  // La racha solo sigue viva el primer día en que todavía no se estudia.
  if (facts.streakDays >= 2 && i === (facts.doneToday ? 1 : 0)) parts.push(`Llevas ${facts.streakDays} días seguidos.`);
  if (left !== 0 && parts.length < 2) parts.push(phrase);
  return parts.join(' ');
}

/** Qué avisos programar para los próximos 7 días (función pura; `now` en ms). */
export function planReminders(settings: ReminderSettings, facts: ReminderFacts, now: number): Reminder[] {
  if (!settings.on) return [];
  const today = new Date(now);
  const out: Reminder[] = [];
  REMINDER_IDS.forEach((id, i) => {
    // Por calendario y hora local (no sumando 24 h): así no se mueve con el cambio de horario.
    const at = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, settings.hour, settings.minute);
    if (at.getTime() <= now || (i === 0 && facts.doneToday)) return;
    out.push({ id, at, title: 'Dominio', body: bodyFor(i, at, facts) });
  });
  return out;
}

/** Solo en la app instalada; los APK anteriores a la 2.2 no traen el complemento. */
export function reminderSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications');
}

/** Pide permiso si hace falta. */
export async function requestReminderPermission(): Promise<'granted' | 'denied'> {
  if (!reminderSupported()) return 'denied';
  try {
    let { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
    return display === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/** ¿Ya hay permiso? Solo consulta: sirve para avisar si el recordatorio quedó encendido sin poder sonar. */
export async function reminderPermissionGranted(): Promise<boolean> {
  if (!reminderSupported()) return false;
  try {
    return (await LocalNotifications.checkPermissions()).display === 'granted';
  } catch {
    return false;
  }
}

async function apply(settings: ReminderSettings, facts: ReminderFacts, now: number): Promise<void> {
  await LocalNotifications.cancel({ notifications: REMINDER_IDS.map((id) => ({ id })) });
  const list = planReminders(settings, facts, now);
  // Sin permiso no se programa (y no se pide: eso solo pasa al encender el recordatorio).
  if (!list.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
  await LocalNotifications.createChannel({ id: CHANNEL, name: 'Recordatorio de estudio', importance: 3 });
  await LocalNotifications.schedule({
    notifications: list.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      largeBody: n.body,
      channelId: CHANNEL,
      smallIcon: 'ic_stat_dominio',
      autoCancel: true,
      // Alarma inexacta: con `true` (lo que trae por omisión) Android 12+ abriría los ajustes de alarmas exactas.
      isExactNotification: false,
      schedule: { at: n.at, allowWhileIdle: true },
    })),
  });
}

let queue: Promise<void> = Promise.resolve();

/** Vuelve a programar los avisos (o los quita si `on` es false). Llamar al cambiar el ajuste y al salir de la app. */
export async function syncReminders(settings: ReminderSettings, facts: ReminderFacts, now: number): Promise<void> {
  if (!reminderSupported()) return;
  // En fila: dos llamadas seguidas no deben mezclar el «quitar» de una con el «poner» de otra.
  queue = queue.then(() => apply(settings, facts, now)).catch(() => {});
  await queue;
}

/** El toque en un aviso abre la app en Inicio. */
function openHomeOnTap(): void {
  try {
    void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
      if (REMINDER_IDS.includes(a.notification.id)) window.location.hash = '#/';
    }).catch(() => {});
  } catch {
    /* sin complemento */
  }
}

if (reminderSupported()) openHomeOnTap();
