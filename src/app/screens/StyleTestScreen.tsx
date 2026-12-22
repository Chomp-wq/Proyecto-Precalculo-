import { useEffect, useMemo, useRef, useState } from 'react';
import { STYLE_QUESTIONS, scoreStyleTest, type StyleAnswers, type StyleResult } from '@/curriculum/styleTest';
import { Screen, TopBar, ProgressBar } from '@/ui';
import { useBackHandler } from '../backHandler';
import { seededShuffle } from '../seededShuffle';
import s from './flow.module.css';

export interface StyleTestScreenProps {
  /** Se llama al contestar la última pregunta. */
  onComplete: (result: StyleResult, answers: StyleAnswers) => void;
  /** Se llama al pulsar atrás en la primera pregunta. */
  onExit?: () => void;
  /** Respuestas previas (al repetir o reanudar). */
  initialAnswers?: StyleAnswers;
  /** Pregunta en la que se quedó. */
  initialIndex?: number;
  /** Cada cambio de respuestas o de pregunta, para poder retomarlo. */
  onProgress?: (answers: StyleAnswers, index: number) => void;
}

/** Pausa breve para ver la selección antes de avanzar. */
const ADVANCE_MS = 220;

export function StyleTestScreen({ onComplete, onExit, initialAnswers, initialIndex = 0, onProgress }: StyleTestScreenProps) {
  const [index, setIndex] = useState(() => Math.max(0, Math.min(STYLE_QUESTIONS.length - 1, Math.trunc(initialIndex) || 0)));
  const [answers, setAnswers] = useState<StyleAnswers>(initialAnswers ?? {});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const total = STYLE_QUESTIONS.length;
  const q = STYLE_QUESTIONS[index];

  // Orden barajado estable por pregunta: no revela la modalidad de cada opción.
  const options = useMemo(() => {
    const keys = Object.keys(q.options);
    return seededShuffle(keys, `dominio-style-${q.id}`).map((key) => ({
      key,
      text: (q.options as Record<string, string>)[key],
    }));
  }, [q]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const back = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (index > 0) {
      setIndex(index - 1);
      onProgress?.(answers, index - 1);
    } else onExit?.();
  };

  useBackHandler(() => {
    if (index > 0) {
      back();
      return true;
    }
    return false;
  });

  const choose = (key: string) => {
    if (timer.current) return;
    const next = { ...answers, [q.id]: key };
    setAnswers(next);
    timer.current = setTimeout(() => {
      timer.current = null;
      if (index + 1 >= total) onComplete(scoreStyleTest(next), next);
      else {
        setIndex(index + 1);
        onProgress?.(next, index + 1);
      }
    }, ADVANCE_MS);
  };

  return (
    <Screen top={<TopBar title="Tu forma de aprender" onBack={index > 0 || onExit ? back : undefined} />}>
      <div className={s.qHead}>
        <span className={s.qCount} aria-live="polite">
          Pregunta {index + 1} de {total}
        </span>
        <ProgressBar value={(index + 1) / total} label="Progreso del cuestionario" />
      </div>
      <fieldset className={s.options} role="radiogroup" aria-labelledby="q-prompt">
        <legend id="q-prompt" className={s.qPrompt} style={{ padding: 0, marginBottom: 16 }}>
          {q.prompt}
        </legend>
        {options.map((o) => (
          <button
            key={`${q.id}-${o.key}`}
            type="button"
            role="radio"
            aria-checked={answers[q.id] === o.key}
            className={s.option}
            onClick={() => choose(o.key)}
          >
            <span className={s.radio} aria-hidden="true" />
            <span>{o.text}</span>
          </button>
        ))}
      </fieldset>
    </Screen>
  );
}
