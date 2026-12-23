import { ClipboardPaste, Copy, Download, FolderOpen, Save, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { BackupPreview, BackupSummaryView } from '@/core/engine';
import { COURSE_BY_ID } from '@/curriculum/curriculum';
import { canUseFiles, copyText, openFile, readClipboard, saveText, shareText } from '@/platform/deviceFiles';
import { Button, Card, Dialog, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { UndoCard } from '../safety/UndoCard';
import s from './profile.module.css';

const fmtDate = (ms: number) => new Date(ms).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
/** Cierra la frase sin doblar el punto («p.m.»). */
const sentence = (t: string) => (t.endsWith('.') ? t : `${t}.`);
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

/** Respaldo del avance: como archivo o como código de texto que se copia y se pega. */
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
  const files = canUseFiles();
  /** Sin avance que perder no se guarda copia (ver `saveUndo`), así que no se promete deshacer. */
  const keepsCopy = !!preview?.ok && (preview.current.topicsTouched > 0 || preview.current.totalExercises > 0 || preview.current.notes > 0);
  const { lastBackupAt } = useSnapshot().safety;
  const section = (useLocation().state as { section?: string } | null)?.section;
  useEffect(() => {
    if (section === 'backup') document.getElementById('set-backup')?.scrollIntoView?.();
  }, [section]);

  const doExport = async () => {
    setBusy(true);
    try {
      setCode(await engine.exportBackup());
      setMode('export');
    } catch {
      toast.show('No pudimos crear el respaldo. Inténtalo otra vez.', 'error');
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    if (await copyText(code)) toast.show('Código copiado. Guárdalo en un lugar seguro.', 'success');
    else {
      area.current?.select();
      toast.show('Selecciona el texto y cópialo a mano.', 'info');
    }
  };
  const save = async () => {
    const r = await saveText(`dominio-respaldo-${new Date().toLocaleDateString('en-CA')}.txt`, code);
    if (r === 'saved') toast.show('Archivo guardado.', 'success');
    else if (r === 'failed') toast.show('No se pudo guardar el archivo. Copia el código.', 'error');
  };
  const share = async () => {
    if (!(await shareText('Respaldo de Dominio', code))) toast.show('No se pudo compartir. Copia el código.', 'error');
  };
  const paste = async () => {
    const text = await readClipboard();
    if (text === null) {
      toast.show('No pudimos leer el portapapeles. Pega el código en el cuadro.', 'info');
      return;
    }
    setInput(text);
    setPreview(null);
  };
  const review = async (text: string) => {
    setBusy(true);
    try {
      setPreview(await engine.previewBackup(text));
    } finally {
      setBusy(false);
    }
  };
  const open = async () => {
    const { text, failed } = await openFile();
    if (failed) toast.show('No pudimos leer ese archivo. Elige tu archivo de respaldo o pega el código.', 'error');
    if (text === null) return;
    setMode('import');
    setInput(text);
    await review(text);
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
      <span className={s.muted}>{lastBackupAt ? sentence(`Último respaldo: ${fmtDate(lastBackupAt)}`) : 'Todavía no has creado un respaldo.'}</span>
      <UndoCard />
      <div className={s.btnRow}>
        <Button variant="secondary" icon={<Copy size={18} aria-hidden={true} />} loading={busy && mode !== 'import'} onClick={() => void doExport()}>
          Crear código
        </Button>
        <Button variant="secondary" icon={<Download size={18} aria-hidden={true} />} onClick={() => setMode(mode === 'import' ? 'idle' : 'import')}>
          Restaurar
        </Button>
        {files && (
          <Button variant="secondary" icon={<FolderOpen size={18} aria-hidden={true} />} onClick={() => void open()}>
            Abrir archivo
          </Button>
        )}
      </div>

      {mode === 'export' && (
        <>
          <label className={s.fieldLabel} htmlFor="backup-code">
            Tu código (cópialo completo)
          </label>
          <textarea id="backup-code" ref={area} className={s.codeBox} data-allow-select="" readOnly value={code} rows={5} onFocus={(e) => e.currentTarget.select()} />
          <Button icon={<Copy size={18} aria-hidden={true} />} onClick={() => void copy()}>
            Copiar código
          </Button>
          {files && (
            <div className={s.btnRow}>
              <Button variant="secondary" icon={<Save size={18} aria-hidden={true} />} onClick={() => void save()}>
                Guardar archivo
              </Button>
              <Button variant="secondary" icon={<Share2 size={18} aria-hidden={true} />} onClick={() => void share()}>
                Compartir
              </Button>
            </div>
          )}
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
            data-allow-select=""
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
            {files && (
              <Button variant="secondary" icon={<ClipboardPaste size={18} aria-hidden={true} />} onClick={() => void paste()}>
                Pegar
              </Button>
            )}
            <Button loading={busy} disabled={!input.trim()} onClick={() => void review(input)}>
              Revisar código
            </Button>
          </div>
          {/* Las apps anteriores a la 2.2 no pueden leer el portapapeles ni mostrar el menú «Pegar». */}
          {!files && <span className={s.muted}>Para pegar, toca el cuadro y usa el portapapeles de tu teclado. Si instalas la versión nueva de la app, aquí habrá un botón.</span>}
          {preview && !preview.ok && (
            <p className={s.error} role="alert">
              {preview.message}
            </p>
          )}
          {preview?.ok && (
            <>
              <p className={s.para}>{sentence(`Código válido, creado el ${fmtDate(preview.backup.exportedAt)}`)} Esto se reemplazaría:</p>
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
        Tu avance actual, tus apuntes y tus ajustes se sustituirán por los del código.{' '}
        {keepsCopy ? 'Antes se guarda una copia: podrás deshacerlo aquí durante 7 días.' : 'Aquí todavía no hay avance que guardar, así que esto no se puede deshacer.'}
      </Dialog>
    </Card>
  );
}
