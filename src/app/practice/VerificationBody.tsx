import { FigureView } from '@/content-ui/figures';
import { AnswerInput, OptionList } from '@/content-ui/input';
import { RichTextView } from '@/content-ui/richtext';
import { useEffect, useRef, useState } from 'react';
import type { VerificationView } from '@/core/engine';
import type { StudentAnswer } from '@/core/types';
import { cx } from '@/ui';
import { SolutionSteps, problemSeed } from '../problem';
import s from './practice.module.css';

export interface VerificationBodyProps {
  view: VerificationView;
  value: StudentAnswer | undefined;
  onChange: (v: StudentAnswer) => void;
  onSubmit: () => void;
}

/** «Muéstranos cómo lo hiciste»: un ejercicio guiado con un campo por paso (tono neutro). */
export function VerificationBody({ view, value, onChange, onSubmit }: VerificationBodyProps) {
  const step = view.steps[view.current];
  const seed = problemSeed({ statement: step?.prompt ?? view.statement, variant: String(view.current) });
  // Lo ya resuelto: todos los pasos anteriores a la pregunta actual, nunca el preguntado ni los siguientes.
  const before = view.steps.slice(0, view.current + 1).flatMap((x) => x.before);
  const [folded, setFolded] = useState(false);
  const asked = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (before.length) asked.current?.scrollIntoView?.({ block: 'nearest' });
  }, [view.current]);
  return (
    <div className={s.verify}>
      <div className={s.verifyHead}>
        <h2>Muéstranos cómo lo hiciste</h2>
        <p>
          Para confirmar tu avance, resuelve este ejercicio paso a paso. No es un examen: solo queremos ver el proceso completo.
        </p>
      </div>
      <div className={s.stack}>
        <RichTextView text={view.statement} />
        {view.figure && <FigureView figure={view.figure} />}
        {view.options && <OptionList options={view.options} />}
      </div>
      <ol className={s.verifySteps} aria-label="Preguntas">
        {view.steps.map((_, i) => (
          <li key={i} className={cx(s.verifyDot, i === view.current && s.verifyDotNow, i < view.current && s.verifyDotDone)} aria-current={i === view.current ? 'step' : undefined}>
            {i + 1}
          </li>
        ))}
      </ol>
      {before.length > 0 && (
        <section className={s.stack} aria-label="Pasos ya resueltos">
          {before.length > 2 && (
            <button type="button" className={s.fold} aria-expanded={!folded} onClick={() => setFolded(!folded)}>
              {folded ? 'Ver' : 'Ocultar'} los pasos anteriores ({before.length})
            </button>
          )}
          {!(folded && before.length > 2) && <SolutionSteps key={view.current} steps={before} mode="read" />}
        </section>
      )}
      {step && (
        <div className={s.stack} key={view.current} ref={asked}>
          <div className={s.verifyPrompt}>
            <span className={s.muted}>
              Pregunta {view.current + 1} de {view.steps.length}
            </span>
            <RichTextView text={step.prompt} />
          </div>
          <AnswerInput spec={step.answer} value={value} onChange={onChange} seed={seed} onSubmit={onSubmit} />
        </div>
      )}
    </div>
  );
}
