/** Identidad estable por objeto: sirve para que un ejercicio nuevo empiece con el campo en blanco. */
const ids = new WeakMap<object, number>();
let counter = 0;

export function objectKey(o: object): number {
  let id = ids.get(o);
  if (id === undefined) {
    id = ++counter;
    ids.set(o, id);
  }
  return id;
}

/**
 * Tras un fallo la pantalla ofrece «Intentar otro», no reintentar: se quita del mensaje del motor
 * la invitación a «intentarlo de nuevo» (p. ej. «Revisa tu procedimiento e inténtalo de nuevo.»).
 */
export function afterFailure(message: string | undefined): string | undefined {
  if (!message) return message;
  const m = message.replace(/\s*(?:,|;|\sy|\se)?\s*(?:inténtalo|intenta|vuelve a intentarlo|inténtalo)\s+(?:de nuevo|otra vez)\.?/i, '.').replace(/\.\.+/g, '.').trim();
  return m === '.' ? undefined : m;
}
