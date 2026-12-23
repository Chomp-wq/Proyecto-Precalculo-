/**
 * Hay avance guardado pero no se puede leer. Aquí no existe todavía el motor y nada se escribe hasta que la persona
 * decide: reintentar, restaurar un respaldo o empezar de nuevo (antes se aparta lo ilegible).
 */
import { useState } from 'react';
import { canUseFiles, openFile, readClipboard } from '@/platform/deviceFiles';
import { Button, Dialog } from '@/ui';
import s from './engine.module.css';

export interface DamagedScreenProps {
  onRetry: () => void;
  /** `code` null: empezar de nuevo. Devuelve el mensaje si no se pudo (y no cambia de pantalla). */
  onRecover: (code: string | null) => Promise<string | null>;
}

export function DamagedScreen({ onRetry, onRecover }: DamagedScreenProps) {
  const [restoring, setRestoring] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const files = canUseFiles();

  const recover = async (value: string | null) => {
    setBusy(true);
    setError('');
    try {
      const message = await onRecover(value);
      if (message === null) return;
      setError(message);
    } catch {
      setError('No pudimos guardar en este teléfono. Libera espacio e inténtalo otra vez.');
    }
    setBusy(false);
  };
  const paste = async () => {
    const text = await readClipboard();
    if (text === null) setError('No pudimos leer el portapapeles. Pega el código en el cuadro.');
    else setCode(text);
  };
  const open = async () => {
    const { text, failed } = await openFile();
    if (failed) setError('No pudimos leer ese archivo. Elige tu archivo de respaldo o pega el código.');
    if (text === null) return;
    setRestoring(true);
    setCode(text);
  };

  return (
    <main className={s.damaged}>
      <div className={s.damagedBody}>
        <h1 className={s.damagedTitle}>No pudimos leer tu avance</h1>
        <p className={s.damagedText}>No se ha borrado nada: lo que estaba guardado sigue en este teléfono tal como estaba.</p>
        <Button size="lg" block onClick={onRetry} disabled={busy}>
          Reintentar
        </Button>
        <Button variant="secondary" block onClick={() => setRestoring(!restoring)} disabled={busy}>
          Restaurar un respaldo
        </Button>
        {restoring && (
          <>
            <label className={s.damagedText} htmlFor="damaged-code">
              Pega aquí tu código de respaldo
            </label>
            <textarea
              id="damaged-code"
              className={s.damagedBox}
              data-allow-select=""
              value={code}
              rows={5}
              placeholder="DOMINIO1.…"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                setCode(e.target.value);
                setError('');
              }}
            />
            <div className={s.damagedRow}>
              {files && (
                <>
                  <Button variant="secondary" onClick={() => void paste()}>
                    Pegar
                  </Button>
                  <Button variant="secondary" onClick={() => void open()}>
                    Abrir archivo
                  </Button>
                </>
              )}
              <Button loading={busy} disabled={!code.trim()} onClick={() => void recover(code)}>
                Restaurar este código
              </Button>
            </div>
          </>
        )}
        {error && (
          <p className={s.damagedError} role="alert">
            {error}
          </p>
        )}
        <Button variant="ghost" block onClick={() => setConfirm(true)} disabled={busy}>
          Empezar de nuevo
        </Button>
      </div>
      <Dialog
        open={confirm}
        destructive
        title="¿Empezar de nuevo?"
        confirmLabel="Sí, empezar de nuevo"
        cancelLabel="Cancelar"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          void recover(null);
        }}
      >
        Empezarás sin avance. Antes apartamos una copia de lo que no se pudo leer, por si se puede rescatar.
      </Dialog>
    </main>
  );
}
