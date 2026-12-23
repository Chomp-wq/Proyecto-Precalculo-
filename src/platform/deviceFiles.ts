/**
 * Archivos y texto del dispositivo: guardar y abrir el respaldo como archivo, compartir texto y leer el portapapeles.
 * En Android lo hace el plugin propio `DeviceFiles` (selector del sistema, sin permisos); en el navegador, lo equivalente.
 * Las apps instaladas antes de la 2.2 no traen el plugin: `canUseFiles()` da false y la interfaz ofrece copiar y pegar.
 * Ninguna función lanza.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';

export type SaveResult = 'saved' | 'cancelled' | 'failed';

interface DeviceFilesPlugin {
  saveText(o: { name: string; text: string }): Promise<{ result: SaveResult }>;
  openText(): Promise<{ text?: string | null; failed?: boolean }>;
  shareText(o: { title: string; text: string }): Promise<{ ok: boolean }>;
  copyText(o: { text: string }): Promise<{ ok: boolean }>;
  readClipboard(): Promise<{ text?: string | null }>;
  openVoiceInstall(): Promise<{ ok: boolean }>;
}

const MAX_BYTES = 2 * 1024 * 1024;

export const DeviceFilesNative = registerPlugin<DeviceFilesPlugin>('DeviceFiles');

const native = () => Capacitor.isNativePlatform();
/** ¿Hay plugin? (app de Android 2.2 o posterior). */
export const hasDeviceFiles = () => native() && Capacitor.isPluginAvailable('DeviceFiles');

export function canUseFiles(): boolean {
  return native() ? hasDeviceFiles() : typeof document !== 'undefined';
}

/** Pide dónde guardar un archivo de texto y lo escribe. */
export async function saveText(name: string, text: string): Promise<SaveResult> {
  if (!canUseFiles()) return 'failed';
  try {
    if (native()) return (await DeviceFilesNative.saveText({ name, text })).result;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return 'saved';
  } catch {
    return 'failed';
  }
}

function pickFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    let done = false;
    const end = (f: File | null) => {
      if (done) return;
      done = true;
      window.removeEventListener('focus', onFocus);
      input.remove();
      resolve(f);
    };
    // Los navegadores sin el evento «cancel» solo devuelven el foco: se espera un momento por el archivo.
    const onFocus = () => setTimeout(() => end(input.files?.[0] ?? null), 1000);
    input.style.display = 'none';
    input.addEventListener('change', () => end(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => end(null));
    document.body.appendChild(input);
    input.click();
    if (!done) window.addEventListener('focus', onFocus);
  });
}

export interface OpenedFile {
  /** Texto del archivo; null si se canceló o no se pudo leer. */
  text: string | null;
  /** true si sí se intentó y falló (pasa de 2 MB, no es texto o no se pudo leer): conviene avisarlo. */
  failed: boolean;
}

/** Pide un archivo de texto (máx. 2 MB). */
export async function openFile(): Promise<OpenedFile> {
  if (!canUseFiles()) return { text: null, failed: true };
  try {
    if (native()) {
      const r = await DeviceFilesNative.openText();
      return { text: r.text ?? null, failed: r.failed === true };
    }
    const file = await pickFile();
    if (!file) return { text: null, failed: false };
    if (file.size > MAX_BYTES) return { text: null, failed: true };
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()), failed: false };
  } catch {
    return { text: null, failed: true };
  }
}

/** Como `openFile`, pero solo el texto. */
export async function openText(): Promise<string | null> {
  return (await openFile()).text;
}

/** Abre el menú «Compartir» del sistema. Devuelve false si no se puede. */
export async function shareText(title: string, text: string): Promise<boolean> {
  try {
    if (hasDeviceFiles()) return (await DeviceFilesNative.shareText({ title, text })).ok;
    if (typeof navigator === 'undefined' || !navigator.share) return false;
    await navigator.share({ title, text });
    return true;
  } catch (e) {
    // Cerrar el menú sin elegir no es un fallo.
    return (e as { name?: string })?.name === 'AbortError';
  }
}

/** Copia al portapapeles; false si no se pudo. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (hasDeviceFiles()) return (await DeviceFilesNative.copyText({ text })).ok;
  } catch {
    /* se intenta por la web */
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyWithSelection(text);
  }
}

/** Respaldo para navegadores sin `navigator.clipboard`. */
function copyWithSelection(text: string): boolean {
  if (typeof document === 'undefined' || !document.execCommand) return false;
  const area = document.createElement('textarea');
  area.value = text;
  // Sin esto, los bloqueos contra copia cancelan el evento.
  area.setAttribute('data-allow-select', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  try {
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/** Lee el portapapeles; null si no se pudo (entonces se pega a mano). */
export async function readClipboard(): Promise<string | null> {
  try {
    if (hasDeviceFiles()) return (await DeviceFilesNative.readClipboard()).text ?? null;
    return (await navigator.clipboard.readText()) || null;
  } catch {
    return null;
  }
}
