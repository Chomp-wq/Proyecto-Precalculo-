import { Calculator as CalcIcon } from 'lucide-react';
import { useState } from 'react';
import { Calculator, AnswerInput } from '@/content-ui/input';
import { FigureView } from '@/content-ui/figures';
import { RichTextView } from '@/content-ui/richtext';
import type { CheckResult, Problem, StudentAnswer } from '@/core/types';
import { Button, Card } from '@/ui';
import s from './problem.module.css';

export interface ProblemCardProps {
  problem: Problem;
  value: StudentAnswer | undefined;
  onChange: (v: StudentAnswer) => void;
  /** Semilla del ejercicio: baraja de forma estable las opciones y elementos de orden. */
  seed: number;
  disabled?: boolean;
  /** Veredicto de la última comprobación (colorea el campo o las partes). */
  result?: CheckResult;
  /** «Listo» / Enter en el último campo. */
  onSubmit?: () => void;
}

/**
 * Enunciado + figura + campo de respuesta (+ calculadora si `problem.calc`).
 * Debe estar dentro de un `MathInputProvider` (`ExerciseLayout` ya lo incluye).
 */
export function ProblemCard({ problem, value, onChange, seed, disabled, result, onSubmit }: ProblemCardProps) {
  const [calc, setCalc] = useState(false);
  return (
    <Card className={s.card} aria-label="Ejercicio">
      <div className={s.statement}>
        <RichTextView text={problem.statement} />
      </div>
      {problem.figure && (
        <div className={s.figure}>
          <FigureView figure={problem.figure} />
        </div>
      )}
      <div className={s.answer}>
        <AnswerInput
          spec={problem.answer}
          value={value}
          onChange={onChange}
          seed={seed}
          disabled={disabled}
          result={result}
          onSubmit={onSubmit}
        />
      </div>
      {problem.calc && (
        <>
          <div className={s.calcRow}>
            <Button variant="secondary" size="sm" icon={<CalcIcon size={18} aria-hidden={true} />} onClick={() => setCalc(true)} disabled={disabled}>
              Calculadora
            </Button>
          </div>
          <Calculator open={calc} onClose={() => setCalc(false)} />
        </>
      )}
    </Card>
  );
}
