/** Utilidades puras de las respuestas: valor inicial y barajado determinista. */
import { createRng } from '@/core/gen';
import type { AnswerSpec, ChoiceOption, RichText, StudentAnswer } from '@/core/types';

/** Permutación barajada de 0…n-1 que NUNCA es la identidad (si n ≥ 2). */
export function shuffledOrder(n: number, seed: number | string, salt: string): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return idx;
  const rng = createRng(`${salt}#${seed}`);
  let out = rng.shuffle(idx);
  if (out.every((v, i) => v === i)) out = [...idx.slice(1), idx[0]!];
  return out;
}

/** Orden en que se muestran las opciones (índices originales). */
export function choiceDisplayOrder(n: number, seed: number | string, fixedOrder?: boolean): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (fixedOrder || n < 2) return idx;
  return createRng(`choice#${seed}`).shuffle(idx);
}

export function normalizeOption(o: RichText | ChoiceOption): ChoiceOption {
  return typeof o === 'string' ? { text: o } : o;
}

/** ¿Es `v` una permutación de 0…n-1? */
export function isPermutation(v: unknown, n: number): v is number[] {
  if (!Array.isArray(v) || v.length !== n) return false;
  const seen = new Set<number>();
  for (const x of v) {
    if (!Number.isInteger(x) || x < 0 || x >= n || seen.has(x)) return false;
    seen.add(x);
  }
  return true;
}

/**
 * Valor inicial con la forma correcta de `StudentAnswer` para `spec`.
 *  - choice → -1 (nada elegido); multichoice → []; plot → [].
 *  - order → una permutación barajada que nunca es la correcta (depende de `seed`).
 */
export function emptyAnswer(spec: AnswerSpec, seed: number | string = 0): StudentAnswer {
  switch (spec.kind) {
    case 'number':
    case 'expr':
    case 'equation':
    case 'interval':
    case 'complex':
    case 'set':
      return '';
    case 'tuple':
      return spec.values.map(() => '');
    case 'matrix':
      return spec.rows.map((r) => r.map(() => ''));
    case 'choice':
      return -1;
    case 'multichoice':
      return [];
    case 'order':
      return shuffledOrder(spec.items.length, seed, 'order');
    case 'plot':
      return [];
    case 'multi':
      return spec.parts.map((p, i) => emptyAnswer(p.answer, partSeed(seed, i)));
  }
}

/** Semilla de la parte `i` de una respuesta 'multi'. */
export function partSeed(seed: number | string, i: number): number | string {
  return typeof seed === 'number' ? seed + i * 101 : `${seed}:${i}`;
}
