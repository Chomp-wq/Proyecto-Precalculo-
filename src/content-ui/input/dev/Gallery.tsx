import { useEffect, useState } from 'react';
import * as engine from '@/core/math';
import type { CheckResult, StudentAnswer } from '@/core/types';
import { RichTextView } from '@/content-ui/richtext';
import { Button } from '@/ui';
import { AnswerInput, Calculator, MathInputProvider, MathKeyboardDock, emptyAnswer } from '../index';
import { SAMPLES } from './specs';
import s from './gallery.module.css';

type Theme = 'system' | 'light' | 'dark';

type CheckFn = (spec: (typeof SAMPLES)[number]['spec'], answer: StudentAnswer) => CheckResult;
/** `checkAnswer` lo termina otro agente: se usa si ya existe. */
const checkAnswer = (engine as unknown as { checkAnswer?: CheckFn }).checkAnswer;

function Sample({ sample }: { sample: (typeof SAMPLES)[number] }) {
  const seed = sample.seed ?? 1;
  const [value, setValue] = useState<StudentAnswer>(() => emptyAnswer(sample.spec, seed));
  const [result, setResult] = useState<CheckResult | undefined>();

  const change = (v: StudentAnswer) => {
    setValue(v);
    setResult(undefined);
  };
  const check = () => {
    if (!checkAnswer) {
      setResult({ verdict: 'invalid', message: '`checkAnswer` aún no existe en `@/core/math`.' });
      return;
    }
    try {
      setResult(checkAnswer(sample.spec, value));
    } catch (e) {
      setResult({ verdict: 'invalid', message: String(e) });
    }
  };

  return (
    <section className={s.card} data-sample={sample.id}>
      <h2>{sample.title}</h2>
      <div className={s.prompt}>
        <RichTextView text={sample.prompt} />
      </div>
      <AnswerInput spec={sample.spec} value={value} onChange={change} seed={seed} result={result} onSubmit={check} />
      <div className={s.row}>
        <Button onClick={check}>Comprobar</Button>
        <Button variant="secondary" onClick={() => change(emptyAnswer(sample.spec, seed))}>Borrar</Button>
      </div>
      {result && (
        <div className={`${s.verdict} ${s[result.verdict]}`} role="status" data-verdict={result.verdict}>
          <strong>{result.verdict}</strong>
          {result.message && <RichTextView text={result.message} />}
        </div>
      )}
      <pre className={s.raw} data-raw="">{JSON.stringify(value)}</pre>
    </section>
  );
}

export function Gallery() {
  const [theme, setTheme] = useState<Theme>('system');
  const [calc, setCalc] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <MathInputProvider>
      <div className={s.root}>
        <header className={s.top}>
          <h1>Entradas</h1>
          {(['system', 'light', 'dark'] as Theme[]).map((t) => (
            <button key={t} type="button" className={s.pill} aria-pressed={theme === t} onClick={() => setTheme(t)}>
              {t === 'system' ? 'Auto' : t === 'light' ? 'Claro' : 'Oscuro'}
            </button>
          ))}
          <button type="button" className={s.pill} onClick={() => setCalc(true)}>Calculadora</button>
        </header>
        <div className={s.scroll} id="scroll">
          <div className={s.page}>
            {SAMPLES.map((sm) => (
              <Sample key={sm.id} sample={sm} />
            ))}
            <div style={{ height: 120 }} />
          </div>
        </div>
        <MathKeyboardDock />
      </div>
      <Calculator open={calc} onClose={() => setCalc(false)} />
    </MathInputProvider>
  );
}
