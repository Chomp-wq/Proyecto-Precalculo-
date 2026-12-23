import { useEffect, useMemo, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import { variables } from '@/core/math';
import type {
  AnswerSpec, CheckResult, ChoiceOption, SimpleAnswer, StudentAnswer, Verdict,
} from '@/core/types';
import { RichTextView } from '@/content-ui/richtext';
import { cx } from '@/ui/cx';
import { MathInputGroup } from './context';
import { MathField, type FieldStatus, type MathMode } from './MathField';
import {
  choiceDisplayOrder, emptyAnswer, isPermutation, normalizeOption, partSeed, shuffledOrder,
} from './answer';
import { FigureView, PlotInput } from '@/content-ui/figures';
import s from './answer.module.css';

export interface AnswerInputProps {
  spec: AnswerSpec;
  value: StudentAnswer | undefined;
  onChange: (value: StudentAnswer) => void;
  disabled?: boolean;
  /** Semilla para barajar opciones y elementos de 'order' de forma determinista. */
  seed?: number;
  /** Veredicto de la última comprobación: colorea campos y partes. */
  result?: CheckResult;
  /** «Listo» / Enter en el último campo. */
  onSubmit?: () => void;
}

const statusOf = (v: Verdict | undefined): FieldStatus => v ?? 'idle';

function exprVars(spec: { vars?: string[]; expr?: string; plusC?: boolean }): string[] {
  let vars = spec.vars;
  if (!vars) {
    try {
      vars = spec.expr ? variables(spec.expr) : [];
    } catch {
      vars = [];
    }
    if (vars.length === 0) vars = ['x'];
  }
  // Soluciones de ecuaciones diferenciales: constantes C_1, C_2 que aparecen en la respuesta.
  const consts = (spec.expr?.match(/C_\d+/g) ?? []).filter((c, i, a) => a.indexOf(c) === i && !vars!.includes(c));
  if (consts.length) vars = [...vars, ...consts];
  return spec.plusC ? [...vars, 'C'] : vars;
}

interface PartProps<S extends SimpleAnswer = SimpleAnswer> {
  spec: S;
  value: StudentAnswer | undefined;
  onChange: (v: StudentAnswer) => void;
  disabled: boolean;
  seed: number | string;
  verdict?: Verdict;
  onSubmit?: () => void;
}

const asStr = (v: unknown): string => (typeof v === 'string' ? v : '');

/* ------------------------------------------------------------------ */
/*  Campos de texto                                                     */
/* ------------------------------------------------------------------ */

function TextAnswer({
  spec, value, onChange, disabled, verdict, onSubmit,
}: PartProps<Extract<SimpleAnswer, { kind: 'number' | 'expr' | 'equation' | 'interval' | 'complex' }>>) {
  const modeFor: Record<string, MathMode> = {
    number: 'expr', expr: 'expr', equation: 'equation', interval: 'interval', complex: 'complex',
  };
  const vars =
    spec.kind === 'expr' ? exprVars(spec)
    : spec.kind === 'equation' ? (spec.vars ?? ['x', 'y'])
    : [];
  const unit = spec.kind === 'number' ? spec.unit : undefined;
  return (
    <div className={s.textRow}>
      <div className={s.grow}>
        <MathField
          value={asStr(value)}
          onChange={onChange}
          mode={modeFor[spec.kind]}
          vars={vars}
          disabled={disabled}
          status={statusOf(verdict)}
          onEnter={onSubmit}
          ariaLabel="Tu respuesta"
          placeholder="Escribe tu respuesta"
        />
      </div>
      {unit && <span className={s.unit}>{unit}</span>}
    </div>
  );
}

function SetAnswerInput({ spec, value, onChange, disabled, verdict, onSubmit }: PartProps<Extract<SimpleAnswer, { kind: 'set' }>>) {
  const none = typeof value === 'object' && value !== null && !Array.isArray(value) && (value as { none?: boolean }).none === true;
  const toggle = () => onChange(none ? '' : { none: true });
  return (
    <div className={s.stack}>
      <MathField
        value={none ? '' : asStr(value)}
        onChange={onChange}
        mode="set"
        vars={spec.vars}
        disabled={disabled || none}
        status={statusOf(verdict)}
        onEnter={onSubmit}
        ariaLabel="Tus soluciones, separadas por comas"
        placeholder="Separa los valores con comas"
      />
      <button
        type="button"
        role="checkbox"
        aria-checked={none}
        disabled={disabled}
        className={cx(s.noneBox, none && s.noneOn)}
        onClick={toggle}
      >
        <span className={s.box} aria-hidden="true">{none && <Check size={16} strokeWidth={3} />}</span>
        No tiene solución
      </button>
    </div>
  );
}

function strArray(v: unknown, n: number): string[] {
  const a = Array.isArray(v) ? (v as unknown[]) : [];
  return Array.from({ length: n }, (_, i) => asStr(a[i]));
}

function AngleBracket({ side }: { side: 'l' | 'r' }) {
  return (
    <svg className={s.angle} viewBox="0 0 10 44" aria-hidden="true">
      <path d={side === 'l' ? 'M8 2 L2 22 L8 42' : 'M2 2 L8 22 L2 42'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TupleAnswerInput({ spec, value, onChange, disabled, verdict, onSubmit }: PartProps<Extract<SimpleAnswer, { kind: 'tuple' }>>) {
  const n = spec.values.length;
  const vals = strArray(value, n);
  const angle = spec.brackets === 'angle';
  const vars = spec.vars;
  return (
    <div className={s.tuple} role="group" aria-label="Componentes de tu respuesta">
      {angle ? <AngleBracket side="l" /> : <span className={s.paren} aria-hidden="true">(</span>}
      {vals.map((v, i) => (
        <span key={i} className={s.tupleCell}>
          <MathField
            compact
            preview={false}
            value={v}
            onChange={(t) => onChange(vals.map((x, j) => (j === i ? t : x)))}
            mode="expr"
            vars={vars}
            disabled={disabled}
            status={statusOf(verdict)}
            onEnter={onSubmit}
            ariaLabel={`Componente ${i + 1} de ${n}`}
          />
          {i < n - 1 && <span className={s.comma} aria-hidden="true">,</span>}
        </span>
      ))}
      {angle ? <AngleBracket side="r" /> : <span className={s.paren} aria-hidden="true">)</span>}
    </div>
  );
}

function MatrixAnswerInput({ spec, value, onChange, disabled, verdict, onSubmit }: PartProps<Extract<SimpleAnswer, { kind: 'matrix' }>>) {
  const rows = spec.rows.length;
  const cols = spec.rows[0]?.length ?? 0;
  const grid: string[][] = Array.from({ length: rows }, (_, r) => {
    const row = Array.isArray(value) ? (value as unknown[])[r] : undefined;
    return strArray(row, cols);
  });
  return (
    <div className={s.matrix} role="group" aria-label="Entradas de la matriz">
      <div className={s.bracketL} aria-hidden="true" />
      <div className={s.matrixGrid} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {grid.map((row, r) =>
          row.map((v, c) => (
            <MathField
              key={`${r}-${c}`}
              compact
              preview={false}
              value={v}
              onChange={(t) => onChange(grid.map((rr, i) => rr.map((x, j) => (i === r && j === c ? t : x))))}
              mode="expr"
              vars={[]}
              disabled={disabled}
              status={statusOf(verdict)}
              onEnter={onSubmit}
              ariaLabel={`Fila ${r + 1}, columna ${c + 1}`}
            />
          )),
        )}
      </div>
      <div className={s.bracketR} aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Selección y orden                                                   */
/* ------------------------------------------------------------------ */

function OptionContent({ option }: { option: ChoiceOption }) {
  return (
    <span className={s.optContent}>
      {option.text && <RichTextView text={option.text} />}
      {option.figure && (
        <span className={s.optFigure}>
          <FigureView figure={option.figure} />
        </span>
      )}
    </span>
  );
}

/** Las opciones de un ejercicio solo para leerlas (comprobación y ejemplos): sin elegir ni marcar nada. */
export function OptionList({ options }: { options: ChoiceOption[] }) {
  return (
    <ol className={s.optList} aria-label="Opciones">
      {options.map((o, i) => (
        <li key={i} className={s.optRow}>
          <span className={s.letter} aria-hidden="true">{String.fromCharCode(65 + i)}</span>
          <OptionContent option={o} />
        </li>
      ))}
    </ol>
  );
}

function ChoiceCards({
  spec, value, onChange, disabled, seed, verdict, multi,
}: PartProps<Extract<SimpleAnswer, { kind: 'choice' | 'multichoice' }>> & { multi: boolean }) {
  const n = spec.options.length;
  const fixed = spec.kind === 'choice' ? spec.fixedOrder : false;
  const order = useMemo(() => choiceDisplayOrder(n, seed, fixed), [n, seed, fixed]);
  const picked: number[] = multi ? (Array.isArray(value) ? (value as number[]) : []) : typeof value === 'number' ? [value] : [];
  const toggle = (orig: number) => {
    if (disabled) return;
    if (!multi) return onChange(orig);
    const next = picked.includes(orig) ? picked.filter((x) => x !== orig) : [...picked, orig];
    onChange(next.sort((a, b) => a - b));
  };
  return (
    <div className={s.cards} role={multi ? 'group' : 'radiogroup'} aria-label={multi ? 'Elige todas las que correspondan' : 'Elige una opción'}>
      {order.map((orig, pos) => {
        const on = picked.includes(orig);
        const tone = on && verdict ? verdict : undefined;
        return (
          <button
            key={orig}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={on}
            disabled={disabled}
            data-index={orig}
            className={cx(s.card, on && s.cardOn, tone && s[`card_${tone}`], multi && s.cardMulti)}
            onClick={() => toggle(orig)}
          >
            <span className={cx(s.mark, multi && s.markSquare)} aria-hidden="true">
              {on && (multi ? <Check size={16} strokeWidth={3} /> : <span className={s.dot} />)}
            </span>
            <span className={s.letter} aria-hidden="true">{String.fromCharCode(65 + pos)}</span>
            <OptionContent option={normalizeOption(spec.options[orig]!)} />
          </button>
        );
      })}
    </div>
  );
}

function OrderList({ spec, value, onChange, disabled, seed, verdict }: PartProps<Extract<SimpleAnswer, { kind: 'order' }>>) {
  const n = spec.items.length;
  const valid = isPermutation(value, n);
  const current = valid ? (value as number[]) : shuffledOrder(n, seed, 'order');
  // Si aún no hay valor, se informa el orden inicial (barajado, nunca el correcto).
  useEffect(() => {
    if (!valid && !disabled) onChange(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valid]);
  const move = (pos: number, dir: -1 | 1) => {
    const j = pos + dir;
    if (disabled || j < 0 || j >= n) return;
    const next = current.slice();
    [next[pos], next[j]] = [next[j]!, next[pos]!];
    onChange(next);
  };
  return (
    <ol className={cx(s.order, verdict && s[`order_${verdict}`])} aria-label="Ordena los elementos">
      {current.map((orig, pos) => (
        <li key={orig} className={s.orderItem} data-index={orig}>
          <span className={s.pos} aria-hidden="true">{pos + 1}</span>
          <span className={s.orderText}>
            <RichTextView text={spec.items[orig]!} />
          </span>
          <span className={s.moves}>
            <button type="button" className={s.move} aria-label={`Subir: elemento ${pos + 1}`} disabled={disabled || pos === 0} onClick={() => move(pos, -1)}>
              <ArrowUp size={20} aria-hidden="true" />
            </button>
            <button type="button" className={s.move} aria-label={`Bajar: elemento ${pos + 1}`} disabled={disabled || pos === n - 1} onClick={() => move(pos, 1)}>
              <ArrowDown size={20} aria-hidden="true" />
            </button>
          </span>
        </li>
      ))}
    </ol>
  );
}

function PlotAnswerInput({ spec, value, onChange, disabled, verdict }: PartProps<Extract<SimpleAnswer, { kind: 'plot' }>>) {
  const pts = Array.isArray(value) ? (value as [number, number][]) : [];
  return (
    <div className={cx(s.plot, verdict && s[`plot_${verdict}`])}>
      <PlotInput spec={spec} value={pts} onChange={(v) => onChange(v)} disabled={disabled} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Despacho por tipo                                                   */
/* ------------------------------------------------------------------ */

function SimpleInput(props: PartProps): ReactNode {
  const { spec } = props;
  switch (spec.kind) {
    case 'number': case 'expr': case 'equation': case 'interval': case 'complex':
      return <TextAnswer {...(props as PartProps<typeof spec>)} spec={spec} />;
    case 'set':
      return <SetAnswerInput {...(props as PartProps<typeof spec>)} spec={spec} />;
    case 'tuple':
      return <TupleAnswerInput {...(props as PartProps<typeof spec>)} spec={spec} />;
    case 'matrix':
      return <MatrixAnswerInput {...(props as PartProps<typeof spec>)} spec={spec} />;
    case 'choice':
      return <ChoiceCards {...(props as PartProps<typeof spec>)} spec={spec} multi={false} />;
    case 'multichoice':
      return <ChoiceCards {...(props as PartProps<typeof spec>)} spec={spec} multi />;
    case 'order':
      return <OrderList {...(props as PartProps<typeof spec>)} spec={spec} />;
    case 'plot':
      return <PlotAnswerInput {...(props as PartProps<typeof spec>)} spec={spec} />;
  }
}

/** Entrada de la respuesta del estudiante para cualquier `AnswerSpec`. Controlado. */
export function AnswerInput({ spec, value, onChange, disabled = false, seed = 0, result, onSubmit }: AnswerInputProps) {
  if (spec.kind === 'multi') {
    const vals: (StudentAnswer | undefined)[] = Array.isArray(value) ? (value as StudentAnswer[]) : [];
    const setPart = (i: number, v: StudentAnswer) => {
      const base = spec.parts.map((p, j) => vals[j] ?? emptyAnswer(p.answer, partSeed(seed, j)));
      base[i] = v;
      onChange(base);
    };
    return (
      <MathInputGroup>
        <div className={s.multi}>
          {spec.parts.map((p, i) => (
            <div key={i} className={s.part}>
              <div className={s.partLabel}>
                <RichTextView text={p.label} />
              </div>
              <SimpleInput
                spec={p.answer}
                value={vals[i]}
                onChange={(v) => setPart(i, v)}
                disabled={disabled}
                seed={partSeed(seed, i)}
                verdict={result?.parts?.[i]}
                onSubmit={onSubmit}
              />
            </div>
          ))}
        </div>
      </MathInputGroup>
    );
  }
  return (
    <MathInputGroup>
      <SimpleInput
        spec={spec}
        value={value}
        onChange={onChange}
        disabled={disabled}
        seed={seed}
        verdict={result?.verdict}
        onSubmit={onSubmit}
      />
    </MathInputGroup>
  );
}
