import { describe, it, expect } from 'vitest';
import { FAMILIES, paramValues } from '../src/core/families';
import { generateLevel, minimalPath, isSolved, passes, countSolutions, distance, STAR_MAX } from '../src/core/levels';
import { val } from '../src/core/frac';

describe('generador de niveles', () => {
  for (let w = 0; w < FAMILIES.length; w++) {
    it(`mundo ${w + 1} (${FAMILIES[w].name}): 200 semillas por nivel`, () => {
      const f = FAMILIES[w];
      for (let l = 0; l < 8; l++) {
        for (let s = 0; s < 200; s++) {
          const lv = generateLevel(w, l, s * 31 + l);
          expect(lv.stars.length).toBeGreaterThanOrEqual(2);
          expect(lv.stars.length).toBeLessThanOrEqual(4);
          expect(isSolved(lv, lv.target)).toBe(true);
          expect(new Set(lv.stars.map((t) => val(t.x))).size).toBe(lv.stars.length);
          for (const st of lv.stars) {
            expect(passes(f, lv.target, st)).toBe(true);
            expect(st.y.d).toBe(1);
            expect(Math.abs(st.y.n)).toBeLessThanOrEqual(STAR_MAX);
            expect(Math.abs(val(st.x))).toBeLessThanOrEqual(STAR_MAX);
          }
          expect(countSolutions(f, lv.stars)).toBe(1);
          expect(lv.start).not.toEqual(lv.target);
          expect(isSolved(lv, lv.start)).toBe(false);
          expect(lv.par).toBeGreaterThanOrEqual(1);
          expect(lv.par).toBe(distance(lv.start, lv.target));
          const cur = lv.start.slice();
          for (const m of minimalPath(lv)) cur[m.k] += m.d;
          expect(cur).toEqual(lv.target);
          expect(isSolved(lv, cur)).toBe(true);
        }
      }
    });
  }
  it('es determinista', () => {
    expect(generateLevel(4, 5, 123)).toEqual(generateLevel(4, 5, 123));
  });
});
