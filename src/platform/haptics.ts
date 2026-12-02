/** Vibración háptica (silenciosa en el navegador y ante cualquier fallo). */
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

async function run(fn: () => Promise<void>): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await fn();
  } catch {
    /* sin háptica */
  }
}

export const tapLight = () => run(() => Haptics.impact({ style: ImpactStyle.Light }));
export const success = () => run(() => Haptics.notification({ type: NotificationType.Success }));
export const error = () => run(() => Haptics.notification({ type: NotificationType.Error }));
