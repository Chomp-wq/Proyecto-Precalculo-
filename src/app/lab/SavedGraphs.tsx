/** «Mis gráficas»: guardar con nombre, abrir, renombrar y borrar. */
import { Pencil, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Dialog } from '@/ui';
import { useEngine } from '../engine';
import { MAX_NAME, MAX_SAVED, SAVED_KEY, readSaved, serializeState, type LabState, type SavedGraph } from './labModel';
import s from './lab.module.css';

type Ask = { kind: 'save' } | { kind: 'rename' | 'delete'; graph: SavedGraph } | null;

export function SavedGraphs({ current, onLoad }: { current: LabState; onLoad: (state: LabState, name: string) => void }) {
  const engine = useEngine();
  const [list, setList] = useState(() => readSaved(engine.getSetting(SAVED_KEY)));
  const [ask, setAsk] = useState<Ask>(null);
  const [name, setName] = useState('');
  const full = list.length >= MAX_SAVED;

  const store = (next: SavedGraph[]) => {
    const clean = next.map((g, id) => ({ ...g, id }));
    setList(clean);
    engine.setSetting(SAVED_KEY, clean.length ? clean.map((g) => ({ name: g.name, state: serializeState(g.state) })) : undefined);
  };
  const open = (a: NonNullable<Ask>) => {
    setName(a.kind === 'save' ? `Gráfica ${list.length + 1}` : a.graph.name);
    setAsk(a);
  };
  const confirm = () => {
    if (!ask) return;
    if (ask.kind === 'delete') store(list.filter((g) => g.id !== ask.graph.id));
    else {
      const clean = name.trim().slice(0, MAX_NAME);
      if (!clean) return;
      if (ask.kind === 'save') store([{ id: 0, name: clean, state: copyState(current) }, ...list]);
      else store(list.map((g) => (g.id === ask.graph.id ? { ...g, name: clean } : g)));
    }
    setAsk(null);
  };

  return (
    <section className={s.card} aria-label="Mis gráficas">
      <h2 className={s.h2}>Mis gráficas</h2>
      {list.length > 0 && (
        <ul className={s.saved}>
          {list.map((g) => (
            <li key={g.id}>
              <button type="button" className={s.savedOpen} onClick={() => onLoad(copyState(g.state), g.name)}>
                {g.name}
              </button>
              <button type="button" className={s.iconBtn} aria-label={`Cambiar el nombre de ${g.name}`} onClick={() => open({ kind: 'rename', graph: g })}>
                <Pencil size={18} aria-hidden="true" />
              </button>
              <button type="button" className={s.iconBtn} aria-label={`Borrar ${g.name}`} onClick={() => open({ kind: 'delete', graph: g })}>
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" icon={<Save size={18} aria-hidden="true" />} disabled={full} onClick={() => open({ kind: 'save' })}>
        Guardar esta gráfica
      </Button>
      {full && <p className={s.muted}>Ya tienes {MAX_SAVED} guardadas. Borra una para guardar otra.</p>}

      <Dialog
        open={!!ask}
        title={ask?.kind === 'delete' ? '¿Borrar esta gráfica?' : ask?.kind === 'rename' ? 'Cambiar el nombre' : 'Guardar gráfica'}
        confirmLabel={ask?.kind === 'delete' ? 'Borrar' : 'Guardar'}
        destructive={ask?.kind === 'delete'}
        onConfirm={confirm}
        onCancel={() => setAsk(null)}
      >
        {ask?.kind === 'delete' ? (
          <p>Se borrará «{ask.graph.name}».</p>
        ) : (
          <label className={s.nameLabel} data-allow-select="">
            Nombre
            <input
              className={s.nameInput}
              data-allow-select=""
              value={name}
              maxLength={MAX_NAME}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirm()}
            />
          </label>
        )}
      </Dialog>
    </section>
  );
}

/** El estado es JSON simple: así la copia no comparte nada con la gráfica en pantalla. */
const copyState = (st: LabState): LabState => serializeState(st) as LabState;
