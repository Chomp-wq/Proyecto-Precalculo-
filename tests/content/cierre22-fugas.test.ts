/**
 * Cierre de la 2.2: en «Muéstranos cómo lo hiciste» se ven los pasos anteriores ya resueltos, así que ninguno puede
 * traer escrita la respuesta de la pregunta que sigue. Cada caso fallaba antes de mover la pregunta a su paso.
 */
import { describe, expect, it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import { checkAnswer } from '@/core/math';
import type { Problem } from '@/core/types';

/** `about`: la pregunta que se movió (en otras del mismo ejercicio, el valor puede coincidir con un dato). */
const CASES: [topic: string, variant: string, about: RegExp][] = [
  ['ecuaciones/problemas-lineales', 'numeros', /menor es/],
  ['ecuaciones/problemas-lineales', 'mezclas', /^Si se/],
  ['ecuaciones/problemas-lineales', 'movimiento', /ha viajado/],
  ['ecuaciones/problemas-lineales', 'interes', /^Si se invierten/],
  ['derivacion-avanzada/tangente-implicita', 'tangente', /la pendiente/],
  ['derivacion-avanzada/tangente-implicita', 'normal', /la pendiente/],
  ['trig-triangulos/razones-trigonometricas', 'tres-razones', /tan/],
  ['trig-funciones/desfase', 'analizar', /desfase/],
  ['limites/leyes-limites', 'dadas-f-g', /límite/],
];

/** Pedazos de fórmula escritos en un texto: cada lado de un «=» y cada elemento separado por comas. */
function pieces(text: string): string[] {
  return [...text.matchAll(/\$([^$]+)\$/g)]
    .flatMap((m) => m[1].split(/=|,|\\quad|\\qquad|;/))
    .map((x) => x.replace(/\\[ ;,]/g, ' ').trim())
    .filter(Boolean);
}

/** LaTeX sencillo a la notación que se escribe en la app. */
function typed(tex: string): string {
  return tex
    .replace(/\\left|\\right/g, '')
    .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))')
    .replace(/\\pi/g, 'pi')
    .replace(/\\cdot/g, '*')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')');
}

function leaks(p: Problem, about: RegExp): string[] {
  const out: string[] = [];
  const given = new Set(pieces(p.statement));
  p.solution.forEach((s, i) => {
    if (!s.ask || i === 0 || !about.test(s.ask.prompt)) return;
    const answer = s.ask.answer;
    // Un entero coincide por casualidad con otros datos: solo cuentan fracciones, múltiplos de π y expresiones.
    if (answer.kind !== 'expr' && answer.kind !== 'number') return;
    if (answer.kind === 'number' && Number.isInteger(answer.value)) return;
    const asked = new Set(pieces(s.ask.prompt));
    const shown = p.solution.slice(0, i).flatMap((x) => pieces(`${x.text} ${x.math ? `$${x.math}$` : ''}`));
    for (const x of shown) {
      if (given.has(x) || asked.has(x) || typed(x).includes('\\')) continue;
      if (checkAnswer(answer, typed(x)).verdict === 'correct') out.push(`paso ${i}: ${s.ask.prompt} → ${x}`);
    }
  });
  return out;
}

describe('la respuesta de cada pregunta no está escrita en un paso anterior', () => {
  for (const [topic, variant, about] of CASES) {
    it(`${topic} · ${variant}`, async () => {
      const t = await loadTopic(topic);
      const found = new Set<string>();
      let asked = 0;
      for (const level of [1, 2, 3] as const) {
        for (let seed = 1; seed <= 40; seed++) {
          const p = t!.generate(createRng(seed * 7919 + level), { level, variant });
          if (p.solution.some((s) => s.ask && about.test(s.ask.prompt))) asked++;
          for (const x of leaks(p, about)) found.add(x);
        }
      }
      expect(asked).toBeGreaterThan(0);
      expect([...found].slice(0, 5)).toEqual([]);
    });
  }

  it('la suma al completar cuadrados se pregunta antes de escribirla', async () => {
    const t = await loadTopic('polares-parametricas/ecuaciones-polares');
    for (let seed = 1; seed <= 40; seed++) {
      const p = t!.generate(createRng(seed), { level: 2, variant: 'circulo-centro-radio' });
      const i = p.solution.findIndex((s) => s.ask?.prompt.includes('lado derecho'));
      const j = p.solution.findIndex((s) => s.text.includes('completa cuadrados'));
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThanOrEqual(j);
    }
  });

  it('en velocidad no vale copiar el cociente sin cancelar', async () => {
    const t = await loadTopic('derivada/velocidad');
    for (let seed = 1; seed <= 40; seed++) {
      const p = t!.generate(createRng(seed), { level: 2, variant: 'por-definicion' });
      const ask = p.solution.find((s) => s.ask?.prompt.includes('al cancelar'))!.ask!;
      const model = (ask.answer as { expr: string }).expr;
      expect(checkAnswer(ask.answer, model).verdict).toBe('correct');
      expect(checkAnswer(ask.answer, `(h*(${model}))/h`).verdict).not.toBe('correct');
    }
  });
});
