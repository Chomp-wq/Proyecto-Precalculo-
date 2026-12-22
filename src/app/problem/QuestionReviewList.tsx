import { Check, ChevronDown, ChevronUp, Minus, X } from 'lucide-react';
import { useState } from 'react';
import { MathInputProvider } from '@/content-ui/input';
import type { ReviewedQuestion } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { cx } from '@/ui';
import { AnswerReveal } from './AnswerReveal';
import { ProblemCard } from './ProblemCard';
import { problemSeed } from './seed';
import { SolutionSteps } from './SolutionSteps';
import s from './problem.module.css';

export interface QuestionReviewListProps {
  questions: ReviewedQuestion[];
}

const RESULT = {
  correct: { label: 'Correcta', icon: <Check size={16} aria-hidden={true} /> },
  wrong: { label: 'Incorrecta', icon: <X size={16} aria-hidden={true} /> },
  skip: { label: 'Sin contestar', icon: <Minus size={16} aria-hidden={true} /> },
};

/** Lista de preguntas ya contestadas (evaluación, comprobación o simulacro) con su resultado, respuesta y solución. */
export function QuestionReviewList({ questions }: QuestionReviewListProps) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  if (questions.length === 0) return null;
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  return (
    <section className={s.review} aria-label="Revisa tus preguntas">
      <h3>Revisa tus preguntas</h3>
      <ol className={s.reviewList}>
        {questions.map((q, i) => {
          const r = RESULT[q.result];
          const shown = open.has(i);
          return (
            <li key={i}>
              <button type="button" className={s.reviewHead} aria-expanded={shown} onClick={() => toggle(i)}>
                <span className={s.reviewTitle}>
                  {i + 1}. {TOPIC_BY_ID.get(q.topicId)?.title ?? q.topicId}
                </span>
                <span className={cx(s.reviewResult, s[`res_${q.result}`])}>
                  {r.icon}
                  {r.label}
                </span>
                {shown ? <ChevronUp size={18} aria-hidden={true} /> : <ChevronDown size={18} aria-hidden={true} />}
              </button>
              {/* Solo se dibuja al abrirla: treinta soluciones de golpe traban el teléfono. */}
              {shown && <Detail q={q} />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Detail({ q }: { q: ReviewedQuestion }) {
  return (
    <div className={s.reviewBody}>
      <MathInputProvider>
        {q.answer !== null && <strong>Así contestaste</strong>}
        <ProblemCard problem={q.problem} value={q.answer ?? undefined} onChange={() => {}} seed={problemSeed(q.problem)} readOnly noScratch />
      </MathInputProvider>
      <AnswerReveal answer={q.problem.answer} latex={q.problem.answerLatex} />
      <SolutionSteps steps={q.problem.solution} mode="read" />
    </div>
  );
}
