import { describe, expect, it } from 'vitest';
import { decimalsOf } from '@/content-ui/figures/ExploreView';

describe('decimales de los deslizadores', () => {
  it('muestra el valor sin redondearlo', () => {
    expect(decimalsOf(1)).toBe(0);
    expect(decimalsOf(0.5, -3)).toBe(1);
    expect(decimalsOf(0.25)).toBe(2); // con un decimal, 0.25 se leería 0.3
    expect(decimalsOf(0.05)).toBe(2);
    expect(decimalsOf(0.1, 0.05)).toBe(2);
    expect(decimalsOf(10)).toBe(0);
  });
  it('usa dos decimales con pasos irracionales o inválidos', () => {
    expect(decimalsOf(Math.PI / 12)).toBe(2);
    expect(decimalsOf(0)).toBe(2);
  });
});
