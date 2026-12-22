/** «Copiar respaldo» desde un aviso: crea el código y lo copia; si no se puede copiar, lo muestra para copiarlo a mano. */
import { useState } from 'react';
import { copyText } from '@/platform/deviceFiles';
import { Dialog, useToast } from '@/ui';
import { useEngine } from '../engine';
import s from './safety.module.css';

export function useCopyBackup() {
  const engine = useEngine();
  const toast = useToast();
  const [manual, setManual] = useState<string | null>(null);
  const copy = async () => {
    try {
      const code = await engine.exportBackup();
      if (await copyText(code)) toast.show('Respaldo copiado. Pégalo en una nota o un mensaje para guardarlo.', 'success');
      else setManual(code);
    } catch {
      toast.show('No pudimos crear el respaldo. Inténtalo otra vez.', 'error');
    }
  };
  const dialog = (
    <Dialog open={manual !== null} title="Tu respaldo" confirmLabel="Listo" onConfirm={() => setManual(null)}>
      Selecciona todo el texto, cópialo y guárdalo.
      <textarea className={s.code} data-allow-select="" readOnly rows={5} aria-label="Código de respaldo" value={manual ?? ''} onFocus={(e) => e.currentTarget.select()} />
    </Dialog>
  );
  return { copy, dialog };
}
