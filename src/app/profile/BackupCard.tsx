import { ClipboardPaste, Copy, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { BackupPreview, BackupSummaryView } from '@/core/engine';
import { COURSE_BY_ID } from '@/curriculum/curriculum';
import { Button, Card, Dialog, useToast } from '@/ui';
import { useEngine } from '../engine';
import s from './profile.module.css';

const fmtDate = (ms: number) => new Date(ms).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const courses = (g: string[]) => (g.length ? g.map((c) => COURSE_BY_ID.get(c as never)?.title ?? c).join(', ') : 'sin meta');

function Compare({ backup, current }: { backup: BackupSummaryView; current: BackupSummaryView }) {
  const rows: [string, string, string][] = [
    ['Temas aprendidos', String(current.learned), String(backup.learned)],
    ['Días de estudio', String(current.daysStudied), String(backup.daysStudied)],
    ['Ejercicios resueltos', String(current.totalExercises), String(backup.totalExercises)],
    ['Apuntes', String(current.notes), String(backup.notes)],
    ['Meta', courses(current.goal), courses(backup.goal)],
  ];
  return (
    <table className={s.compare}>
      <thead>
        <tr>
          <th scope="col">&nbsp;</th>
          <th scope="col">Ahora</th>
          <th scope="col">Del código</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([k, a, b]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td>{a}</td>
            <td>{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Respaldo del avance como código de texto: copiar para guardarlo, pegar para restaurarlo. */
export function BackupCard() {
  const engine = useEngine();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'idle' | 'export' | 'import'>('idle');
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  const doExport = async () => {
    setBusy(true);
    try {
      setCode(await engine.exportBackup());
      setMode('export');
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.show('Código copiado. Guárdalo en un lugar seguro.', 'success');
    } catch {
      area.current?.select();
      toast.show('Selecciona el texto y cópialo a mano.', 'info');
    }
  };
  const paste = async () => {
    try {
      setInput(await navigator.clipboard.readText());
      setPreview(null);
    } catch {
      toast.show('No pudimos leer el portapapeles. Pega el código en el cuadro.', 'info');
    }
  };
  const review = async () => {
    setBusy(true);
    try {
      setPreview(await engine.previewBackup(input));
    } finally {
      setBusy(false);
    }
  };
  const doImport = async () => {
    setConfirm(false);
    setBusy(true);
    try {
      const r = await engine.importBackup(input);
      if (r.ok) {
        toast.show('Tu avance se restauró.', 'success');
        navigate('/inicio', { replace: true });
      } else setPreview({ ok: false, message: r.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={s.setting} aria-labelledby="set-backup">
      <h2 id="set-backup" className={s.h2}>
        Respaldo de tu avance
      </h2>
      <p className={s.para}>Guarda tu avance como un código de texto para pasarlo a otro teléfono o recuperarlo si reinstalas la app. No usa internet.</p>
      <div className={s.btnRow}>
        <Button variant="secondary" icon={<Copy size={18} aria-hidden={true} />} loading={busy && mode !== 'import'} onClick={() => void doExport()}>
          Crear código
        </Button>
        <Button variant="secondary" icon={<Download size={18} aria-hidden={true} />} onClick={() => setMode(mode === 'import' ? 'idle' : 'import')}>
          Restaurar
        </Button>
      </div>

      {mode === 'export' && (
        <>
          <label className={s.fieldLabel} htmlFor="backup-code">
            Tu código (cópialo completo)
          </label>
          <textarea id="backup-code" ref={area} className={s.codeBox} readOnly value={code} rows={5} onFocus={(e) => e.currentTarget.select()} />
          <Button icon={<Copy size={18} aria-hidden={true} />} onClick={() => void copy()}>
            Copiar código
          </Button>
          <span className={s.muted}>Está firmado: si alguien lo edita a mano, la app lo rechaza.</span>
        </>
      )}

      {mode === 'import' && (
        <>
          <label className={s.fieldLabel} htmlFor="backup-input">
            Pega aquí tu código
          </label>
          <textarea
            id="backup-input"
            className={s.codeBox}
            value={input}
            rows={5}
            placeholder="DOMINIO1.…"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => {
              setInput(e.target.value);
              setPreview(null);
            }}
          />
          <div className={s.btnRow}>
            <Button variant="secondary" icon={<ClipboardPaste size={18} aria-hidden={true} />} onClick={() => void paste()}>
              Pegar
            </Button>
            <Button loading={busy} disabled={!input.trim()} onClick={() => void review()}>
              Revisar código
            </Button>
          </div>
          {preview && !preview.ok && (
            <p className={s.error} role="alert">
              {preview.message}
            </p>
          )}
          {preview?.ok && (
            <>
              <p className={s.para}>Código válido, creado el {fmtDate(preview.backup.exportedAt)}. Esto se reemplazaría:</p>
              <Compare backup={preview.backup} current={preview.current} />
              <Button variant="danger" onClick={() => setConfirm(true)}>
                Reemplazar mi avance
              </Button>
            </>
          )}
        </>
      )}

      <Dialog
        open={confirm}
        destructive
        title="¿Reemplazar tu avance?"
        confirmLabel="Sí, reemplazar"
        cancelLabel="Cancelar"
        onCancel={() => setConfirm(false)}
        onConfirm={() => void doImport()}
      >
        Tu avance actual, tus apuntes y tus ajustes se sustituirán por los del código. Esto no se puede deshacer.
      </Dialog>
    </Card>
  );
}
