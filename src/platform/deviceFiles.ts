/**
 * Archivos y texto del dispositivo: guardar y abrir el respaldo como archivo, compartir texto y leer el portapapeles.
 * En Android lo hace el plugin propio `DeviceFiles` (selector del sistema, sin permisos); en el navegador, lo equivalente.
 * Las apps instaladas antes de la 2.2 no traen el plugin: `canUseFiles()` da false y la interfaz ofrece copiar y pegar.
 */
export type SaveResult = 'saved' | 'cancelled' | 'failed';

export function canUseFiles(): boolean {
  return false;
}

/** Pide dónde guardar un archivo de texto y lo escribe. */
export async function saveText(_name: string, _text: string): Promise<SaveResult> {
  return 'failed';
}

/** Pide un archivo y devuelve su texto (máx. 2 MB); null si se canceló o no se pudo leer. */
export async function openText(): Promise<string | null> {
  return null;
}

/** Abre el menú «Compartir» del sistema. Devuelve false si no se puede. */
export async function shareText(_title: string, _text: string): Promise<boolean> {
  return false;
}

/** Copia al portapapeles; false si no se pudo. */
export async function copyText(_text: string): Promise<boolean> {
  return false;
}

/** Lee el portapapeles; null si no se pudo (entonces se pega a mano). */
export async function readClipboard(): Promise<string | null> {
  return null;
}
