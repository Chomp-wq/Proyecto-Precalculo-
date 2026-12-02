/**
 * MUESTRAS PARA REVISIÓN HUMANA
 *
 *   SAMPLE=plano/pendiente [LEVEL=2] [N=3] [VARIANT=desde-grafica] [SEED=10] [COMPACT=1] \
 *     npx vitest run tests/content/sample.test.ts
 *
 * Imprime N ejercicios legibles (enunciado, figura, respuesta, solución, pistas).
 * Con COMPACT=1 imprime solo enunciado y respuesta (útil para ojear muchos de un vistazo).
 * Sin SAMPLE la prueba se omite.
 */
import { describe, it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import type { AnswerSpec, Figure, Level, SolutionStep } from '@/core/types';
import { realEngine } from './lib/engine';

const SAMPLE = process.env.SAMPLE?.trim();
const out = (s: string): void => void process.stdout.write(s);

function figureText(f: Figure): string {
  switch (f.type) {
    case 'graph': {
      const parts: string[] = [];
      if (f.fns?.length) parts.push(`funciones: ${f.fns.map((g) => g.expr).join('; ')}`);
      if (f.points?.length) parts.push(`puntos: ${f.points.map((p) => `(${p.x}, ${p.y})`).join(' ')}`);
      if (f.segments?.length) parts.push(`${f.segments.length} segmento(s)`);
      return `[gráfica x ${f.x} y ${f.y}${parts.length ? ' · ' + parts.join(' · ') : ''}]\n      alt: ${f.alt}`;
    }
    case 'numberline':
      return `[recta numérica ${f.range}]\n      alt: ${f.alt}`;
    case 'table':
      return `[tabla ${f.headers.join(' | ')} · ${f.rows.length} filas]\n      alt: ${f.alt}`;
    case 'space':
      return `[escena 3D]\n      alt: ${f.alt}`;
  }
}

function describe_(a: AnswerSpec): { shown: string; canon: string } {
  const E = realEngine();
  let shown = '(describeAnswer no disponible aún)';
  let canon = '(canonicalAnswer no disponible aún)';
  try {
    if (E.describeAnswer) shown = E.describeAnswer(a);
  } catch (e) {
    shown = `(error: ${e instanceof Error ? e.message : String(e)})`;
  }
  try {
    if (E.canonicalAnswer) canon = JSON.stringify(E.canonicalAnswer(a));
  } catch (e) {
    canon = `(error: ${e instanceof Error ? e.message : String(e)})`;
  }
  return { shown, canon };
}

const stepText = (s: SolutionStep, i: number): string => {
  let t = `    ${i + 1}. ${s.text}\n`;
  if (s.math) t += `       ⟹ ${s.math}\n`;
  if (s.figure) t += `       ${figureText(s.figure)}\n`;
  if (s.ask) t += `       ? ${s.ask.prompt}  → ${describe_(s.ask.answer).shown}\n`;
  return t;
};

(SAMPLE ? describe : describe.skip)('muestras de ejercicios', () => {
  (SAMPLE ? it : it.skip)(`${SAMPLE ?? 'tema'}`, async () => {
    const topic = await loadTopic(SAMPLE!);
    const level = (Number(process.env.LEVEL) || 2) as Level;
    const n = Number(process.env.N) || 3;
    const variant = process.env.VARIANT?.trim() || undefined;
    const seed0 = Number(process.env.SEED) || 1;
    out(`\n══ ${SAMPLE} · nivel ${level}${variant ? ` · variante ${variant}` : ''} · variantes: ${topic.variants.join(', ')}\n`);
    for (let i = 0; i < n; i++) {
      const seed = seed0 + i;
      const p = topic.generate(createRng(seed), variant ? { level, variant } : { level });
      const { shown, canon } = describe_(p.answer);
      out(`\n── Ejercicio ${i + 1} (nivel ${level}, semilla ${seed}, variante ${p.variant}, ${p.seconds ?? '?'} s${p.calc ? ', calculadora' : ''}) ──\n`);
      out(`  ENUNCIADO: ${p.statement}\n`);
      if (p.figure) out(`  FIGURA: ${figureText(p.figure)}\n`);
      out(`  RESPUESTA: ${shown}\n  canónica: ${canon}${p.answerLatex ? `\n  answerLatex: ${p.answerLatex}` : ''}\n`);
      if (p.oracle) out(`  oráculo: ${JSON.stringify(p.oracle)}\n`);
      if (process.env.COMPACT && process.env.COMPACT !== '0') continue;
      out(`  SOLUCIÓN:\n${p.solution.map(stepText).join('')}`);
      out(`  PISTAS:\n${(p.hints ?? []).map((h, k) => `    ${k + 1}. ${h}\n`).join('')}`);
    }
    out('\n');
  });
});
