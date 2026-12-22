import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Tex } from '@/content-ui/richtext';
import type { TopicContent } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { Button, Card, EmptyState, Spinner } from '@/ui';
import { seededShuffle } from '../seededShuffle';
import { unitTitle } from '../home/topicState';
import { HARD_KEY, readIds } from './formulaData';
import { TopicNote } from './FormulaNote';
import f from './formula.module.css';

const ROUND = 10;

export const CARDS_NOTE = 'Las tarjetas son solo para practicar tu memoria: no dan crédito de dominio ni cambian el estado de ningún tema.';

export interface FormulaCardsProps {
  ids: readonly string[];
  contents: ReadonlyMap<string, TopicContent>;
  loading: boolean;
  favs: ReadonlySet<string>;
  getSetting: (key: string) => unknown;
  setSetting: (key: string, value: unknown) => void;
  /** Apuntes propios del tema (se ven en el reverso). */
  getNote: (topicId: string) => string;
}

/** Repaso rápido de fórmulas aprendidas: ves el nombre del tema, intentas recordarla y te calificas. */
export function FormulaCards({ ids, contents, loading, favs, getSetting, setSetting, getNote }: FormulaCardsProps) {
  const [favOnly, setFavOnly] = useState(false);
  const pool = useMemo(
    () => ids.filter((id) => (contents.get(id)?.lesson.formulas.length ?? 0) > 0 && (!favOnly || favs.has(id))),
    [ids, contents, favOnly, favs],
  );
  const [deck, setDeck] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const [knew, setKnew] = useState(0);
  const [done, setDone] = useState(false);

  const begin = (list: string[]) => {
    setDeck(list);
    setPos(0);
    setRevealed(false);
    setMissed([]);
    setKnew(0);
    setDone(false);
  };

  const startRound = () => {
    const hard = readIds(getSetting(HARD_KEY)).filter((id) => pool.includes(id));
    const rest = seededShuffle(
      pool.filter((id) => !hard.includes(id)),
      String(Date.now()),
    );
    begin([...hard, ...rest].slice(0, ROUND));
  };

  const mark = (known: boolean) => {
    if (!deck) return;
    const id = deck[pos]!;
    const nextMissed = known ? missed : [...missed, id];
    const nextKnew = known ? knew + 1 : knew;
    setMissed(nextMissed);
    setKnew(nextKnew);
    if (pos + 1 >= deck.length) {
      // Lo que no sabías queda marcado para empezar por ahí la próxima vez.
      const prev = readIds(getSetting(HARD_KEY));
      const knownNow = deck.filter((d) => !nextMissed.includes(d));
      const merged = [...prev.filter((p) => !knownNow.includes(p)), ...nextMissed.filter((m) => !prev.includes(m))];
      setSetting(HARD_KEY, merged.length ? merged : undefined);
      setDone(true);
    } else {
      setPos(pos + 1);
      setRevealed(false);
    }
  };

  if (loading && pool.length === 0) {
    return (
      <div className={f.stack}>
        <Spinner size={28} label="Preparando las tarjetas" />
        <p className={f.note}>{CARDS_NOTE}</p>
      </div>
    );
  }
  if (pool.length === 0) {
    return (
      <div className={f.stack}>
        <EmptyState
          title={favOnly ? 'No tienes favoritas con fórmula' : 'Aún no hay tarjetas'}
          text={favOnly ? 'Marca con la estrella los temas que quieres practicar.' : 'Cada tema que aprendas con fórmulas agrega una tarjeta.'}
          action={favOnly ? <Button variant="secondary" onClick={() => setFavOnly(false)}>Usar todas</Button> : undefined}
        />
        <p className={f.note}>{CARDS_NOTE}</p>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className={f.stack}>
        <Card>
          <h2 className={f.h2}>Tarjetas de memoria</h2>
          <p className={f.muted}>
            Verás el nombre de un tema, intentarás recordar su fórmula y luego la comparas. Hay {pool.length} {pool.length === 1 ? 'tarjeta' : 'tarjetas'}; cada ronda usa hasta {ROUND}.
          </p>
          {favs.size > 0 && (
            <button type="button" className={f.pill} aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>
              Solo mis favoritas
            </button>
          )}
          <Button block size="lg" onClick={startRound}>Empezar</Button>
        </Card>
        <p className={f.note}>{CARDS_NOTE}</p>
      </div>
    );
  }

  if (done) {
    return (
      <div className={f.stack}>
        <Card className={f.result}>
          <h2 className={f.h2}>Ronda terminada</h2>
          <span className={f.big} data-testid="cards-score">{knew} de {deck.length}</span>
          <p className={f.muted}>{missed.length === 0 ? 'Las recordaste todas. Se nota que las repasas.' : 'Estas empiezan la próxima ronda para que se queden:'}</p>
          {missed.length > 0 && (
            <ul className={f.again}>
              {missed.map((id) => (
                <li key={id}>{TOPIC_BY_ID.get(id)?.title}</li>
              ))}
            </ul>
          )}
          {missed.length > 0 && <Button block onClick={() => begin(missed)} icon={<RotateCcw size={18} aria-hidden={true} />}>Repasar las que fallé</Button>}
          <Button block variant="secondary" onClick={startRound}>Otra ronda</Button>
          <Button block variant="ghost" onClick={() => setDeck(null)}>Terminar</Button>
        </Card>
        <p className={f.note}>{CARDS_NOTE}</p>
      </div>
    );
  }

  const id = deck[pos]!;
  const t = TOPIC_BY_ID.get(id)!;
  const formulas = contents.get(id)?.lesson.formulas ?? [];
  return (
    <div className={f.stack}>
      <div className={f.deckInfo}>
        <span>Tarjeta {pos + 1} de {deck.length}</span>
        <button type="button" className={f.link} onClick={() => setDeck(null)}>Salir</button>
      </div>
      <div className={`${f.flash} ${revealed ? '' : f.flashFront}`} aria-live="polite" data-testid="flashcard">
        <span className={f.flashUnit}>{unitTitle(t.unit)}</span>
        <span className={f.flashTitle}>{t.title}</span>
        {revealed ? (
          <div className={f.flashBack}>
            {formulas.map((x, i) => (
              <Tex key={i} latex={x} display />
            ))}
            <TopicNote text={getNote(id)} />
          </div>
        ) : (
          <span className={f.flashAsk}>¿Recuerdas la fórmula o la regla?</span>
        )}
      </div>
      {revealed ? (
        <div className={f.answers}>
          <Button variant="secondary" size="lg" onClick={() => mark(false)}>No la sabía</Button>
          <Button size="lg" onClick={() => mark(true)}>La sabía</Button>
        </div>
      ) : (
        <Button block size="lg" onClick={() => setRevealed(true)}>Mostrar la fórmula</Button>
      )}
      <p className={f.note}>{CARDS_NOTE}</p>
    </div>
  );
}
