import { FigureView } from '@/content-ui/figures';
import { AnswerInput, OptionList } from '@/content-ui/input';
import { RichTextView } from '@/content-ui/richtext';
import type { VerificationView } from '@/core/engine';
import type { StudentAnswer } from '@/core/types';
import { cx } from '@/ui';
import { problemSeed } from '../problem';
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
      <ol className={s.verifySteps} aria-label="Pasos">
        {view.steps.map((_, i) => (
          <li key={i} className={cx(s.verifyDot, i === view.current && s.verifyDotNow, i < view.current && s.verifyDotDone)} aria-current={i === view.current ? 'step' : undefined}>
            {i + 1}
          </li>
        ))}
      </ol>
      {step && (
        <div className={s.stack} key={view.current}>
          <div className={s.verifyPrompt}>
            <span className={s.muted}>
              Paso {view.current + 1} de {view.steps.length}
            </span>
            <RichTextView text={step.prompt} />
          </div>
          <AnswerInput spec={step.answer} value={value} onChange={onChange} seed={seed} onSubmit={onSubmit} />
        </div>
      )}
    </div>
  );
}
