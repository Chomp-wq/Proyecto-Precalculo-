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
  /** Solo para leer (ejercicio guiado): sin campo de respuesta, salvo que el enunciado dependa de las opciones. */
  readOnly?: boolean;
}

/** Tipos cuyo enunciado no se entiende sin ver las opciones o los incisos. */
const WITH_OPTIONS = new Set(['choice', 'multichoice', 'order', 'multi']);

/**
 * Enunciado + figura + campo de respuesta (+ calculadora si `problem.calc`).
 * Debe estar dentro de un `MathInputProvider` (`ExerciseLayout` ya lo incluye).
 */
export function ProblemCard({ problem, value, onChange, seed, disabled, result, onSubmit, readOnly }: ProblemCardProps) {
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
      {(!readOnly || WITH_OPTIONS.has(problem.answer.kind)) && (
        <div className={s.answer}>
          <AnswerInput
            spec={problem.answer}
            value={value}
            onChange={onChange}
            seed={seed}
            disabled={disabled || readOnly}
            result={result}
            onSubmit={onSubmit}
          />
        </div>
      )}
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
