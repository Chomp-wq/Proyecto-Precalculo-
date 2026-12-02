import { RichTextView } from '@/content-ui/richtext';
import { describeAnswer } from '@/core/math';
import type { AnswerSpec } from '@/core/types';
import s from './problem.module.css';

/** «Respuesta correcta: …». `latex` (p. ej. `problem.answerLatex`) tiene prioridad sobre la descripción derivada. */
export function AnswerReveal({ answer, latex }: { answer: AnswerSpec; latex?: string }) {
  let text: string;
  try {
    text = latex ? `$${latex}$` : describeAnswer(answer);
  } catch {
    text = '';
  }
  if (!text) return null;
  return (
    <div className={s.reveal}>
      <span className={s.revealLabel}>Respuesta correcta:</span>
      <RichTextView text={text} />
    </div>
  );
}
