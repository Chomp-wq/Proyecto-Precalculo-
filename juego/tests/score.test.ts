import { describe, it, expect } from 'vitest';
import { scoreStars } from '../src/core/levels';
describe('puntuación', () => {
  it('3 estrellas con el par o menos', () => { expect(scoreStars(3, 3)).toBe(3); expect(scoreStars(2, 3)).toBe(3); });
  it('2 estrellas con margen', () => { expect(scoreStars(5, 3)).toBe(2); expect(scoreStars(6, 4)).toBe(2); });
  it('1 estrella si te pasas', () => { expect(scoreStars(20, 3)).toBe(1); });
  it('las pistas restan hasta un mínimo de 1', () => { expect(scoreStars(3, 3, 1)).toBe(2); expect(scoreStars(3, 3, 5)).toBe(1); });
});
