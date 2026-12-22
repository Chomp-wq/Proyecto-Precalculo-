import { useMemo, useState } from 'react';
import { Sheet, SegmentedControl } from '@/ui';
import { MathInputProvider } from './context';
import { MathField } from './MathField';
import { MathKeyboardDock } from './MathKeyboard';
import { calculate } from './calc';
import { glyphsOf } from './display';
import type { KeyDef } from './keys';
import s from './calculator.module.css';

export interface CalculatorProps {
  open: boolean;
  onClose: () => void;
}

interface Entry {
  expr: string;
  result: string;
}

const ANS_KEY: KeyDef = { id: 'ans', label: 'Ans', aria: 'Última respuesta', insert: 'ans', tone: 'sym' };
const prevent = (e: { preventDefault(): void }) => e.preventDefault();

/** Calculadora científica en una hoja inferior. */
export function Calculator({ open, onClose }: CalculatorProps) {
  const [text, setText] = useState('');
  const [angle, setAngle] = useState<'rad' | 'grad'>('rad');
  const [history, setHistory] = useState<Entry[]>([]);
  const [ans, setAns] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const live = useMemo(() => (text.trim() ? calculate(text, { degrees: angle === 'grad', ans }) : null), [text, angle, ans]);

  const commit = () => {
    const r = calculate(text, { degrees: angle === 'grad', ans });
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setError(null);
    setAns(r.value);
    setHistory((h) => [{ expr: text, result: r.text }, ...h].slice(0, 5));
    setText('');
  };

  const change = (v: string) => {
    setText(v);
    setError(null);
  };

  const shown = error ? error : live?.ok ? `= ${live.text}` : ans !== null && !text ? `Ans = ${history[0]?.result ?? ''}` : '';

  return (
    <Sheet open={open} onClose={onClose} title="Calculadora">
      <MathInputProvider>
        <div className={s.calc}>
          <MathField
            value={text}
            onChange={change}
            onEnter={commit}
            preview={false}
            vars={[]}
            autoFocus
            ariaLabel="Operación"
            placeholder="Escribe una operación"
          />
          <div className={s.resultRow}>
            <output className={error ? s.error : s.result} aria-live="polite">{shown}</output>
            <div onMouseDown={prevent} onPointerDown={prevent}>
              <SegmentedControl
                label="Unidad de los ángulos"
                value={angle}
                onChange={setAngle}
                options={[{ value: 'rad', label: 'RAD' }, { value: 'grad', label: 'GRAD' }]}
              />
            </div>
          </div>
          {history.length > 0 && (
            <ul className={s.history} aria-label="Historial" onMouseDown={prevent} onPointerDown={prevent}>
              {history.map((h, i) => (
                <li key={`${i}-${h.expr}`}>
                  <button type="button" className={s.entry} onClick={() => change(h.expr)} aria-label={`Reutilizar ${h.expr}`}>
                    <span className={s.expr}>{glyphsOf(h.expr).map((g) => g.label).join('')}</span>
                    <span className={s.value}>= {h.result}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className={s.keys}>
            <MathKeyboardDock doneLabel="=" extraKeys={[ANS_KEY]} help={false} />
          </div>
        </div>
      </MathInputProvider>
    </Sheet>
  );
}
