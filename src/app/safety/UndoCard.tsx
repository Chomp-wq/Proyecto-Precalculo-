/** Ofrece regresar a como estaba antes de restaurar un respaldo o reiniciar (`safety.undo`). */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Dialog, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import s from './safety.module.css';

const fmtDay = (ms: number) => new Date(ms).toLocaleDateString('es-MX', { dateStyle: 'long' });

export function UndoCard({ only }: { only?: 'reset' }) {
  const engine = useEngine();
  const { safety } = useSnapshot();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const undo = safety.undo;
  if (!undo || (only && undo.kind !== only)) return null;
  const run = async () => {
    setConfirm(false);
    setBusy(true);
    try {
      const r = await engine.undoReplace();
      if (r.ok) {
        toast.show('Recuperamos tu avance de antes.', 'success');
        navigate('/', { replace: true });
      } else toast.show(r.message, 'error');
    } catch {
      toast.show('No pudimos deshacer. Inténtalo otra vez.', 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className={s.undo} aria-label="Deshacer">
      <span>
        {undo.kind === 'reset' ? 'Reiniciaste tu progreso' : 'Restauraste un respaldo'} el {fmtDay(undo.at)}. Antes tenías {undo.learned}{' '}
        {undo.learned === 1 ? 'tema aprendido' : 'temas aprendidos'}. Puedes volver a como estaba durante 7 días.
      </span>
      <Button variant="secondary" loading={busy} onClick={() => setConfirm(true)}>
        Deshacer
      </Button>
      <Dialog open={confirm} title="¿Volver a como estaba?" confirmLabel="Sí, deshacer" cancelLabel="Cancelar" onCancel={() => setConfirm(false)} onConfirm={() => void run()}>
        Lo que hayas hecho desde entonces se sustituye por tu avance de antes.
      </Dialog>
    </Card>
  );
}
