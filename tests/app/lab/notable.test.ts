import { describe, expect, it } from 'vitest';
import { MAX_POINTS, bindFn, derivatives, notablePoints, type NotableKind } from '@/app/lab/labModel';

type Expected = Partial<Record<NotableKind, number[]>>;
const PI = Math.PI;

/** [expresión, ventana, puntos esperados]. Lo que no aparece en la lista no debe marcarse. */
const CASES: [string, [number, number], Expected][] = [
  ['abs(x-1)', [-6, 6], { zero: [1], min: [1] }],
  ['abs(x+2)', [-6, 6], { zero: [-2], min: [-2] }],
  ['abs(2x-3)', [-6, 6], { zero: [1.5], min: [1.5] }],
  ['-abs(x-2)+3', [-6, 6], { zero: [-1, 5], max: [2] }],
  ['abs(x)', [-6, 6], { zero: [0], min: [0] }],
  ['x^(2/3)', [-6, 6], { zero: [0], min: [0] }],
  ['1-x^(2/3)', [-6, 6], { zero: [-1, 1], max: [0] }],
  ['x^(1/3)', [-6, 6], { zero: [0], inflection: [0] }],
  ['cbrt(x-2)', [-6, 6], { zero: [2], inflection: [2] }],
  ['x^(1/5)', [-6, 6], { zero: [0], inflection: [0] }],
  ['sqrt(x)', [-6, 6], { zero: [0] }],
  ['sqrt(x-2)', [-6, 6], { zero: [2] }],
  ['sqrt(4-x^2)', [-6, 6], { zero: [-2, 2], max: [0] }],
  ['root(4, x+1)', [-6, 6], { zero: [-1] }],
  ['sqrt(abs(x))', [-6, 6], { zero: [0], min: [0] }],
  ['x^2', [-6, 6], { zero: [0], min: [0] }],
  ['(x-1.234)^2', [-6, 6], { zero: [1.234], min: [1.234] }],
  ['(x+2)^2*(x-1)', [-6, 6], { zero: [-2, 1], max: [-2], min: [0], inflection: [-1] }],
  ['x^4', [-6, 6], { zero: [0], min: [0] }],
  ['x^3', [-6, 6], { zero: [0], inflection: [0] }],
  ['x^3-3x', [-3, 3], { zero: [-Math.sqrt(3), 0, Math.sqrt(3)], max: [-1], min: [1], inflection: [0] }],
  ['x^2+1', [-6, 6], { min: [0] }],
  ['2x+1', [-6, 6], { zero: [-0.5] }],
  ['5', [-6, 6], {}],
  ['0', [-6, 6], {}],
  ['floor(x)', [-3.5, 3.5], {}],
  ['-floor(-x)', [-3.5, 3.5], {}],
  ['1/x', [-6, 6], {}],
  ['1/x^2', [-6, 6], {}],
  ['-ln(abs(x))', [-6, 6], { zero: [-1, 1] }],
  ['x/(x-1)', [-6, 6], { zero: [0] }],
  ['abs(x)/x', [-6, 6], {}],
  ['tan(x)', [-4, 4], { zero: [-PI, 0, PI], inflection: [-PI, 0, PI] }],
  ['sin(x)', [-4, 4], { zero: [-PI, 0, PI], max: [PI / 2], min: [-PI / 2], inflection: [-PI, 0, PI] }],
  ['cos(x)', [-4, 4], { zero: [-PI / 2, PI / 2], max: [0], min: [-PI, PI], inflection: [-PI / 2, PI / 2] }],
  ['sin(x)^2+cos(x)^2', [-6, 6], {}],
  ['e^x', [-6, 6], {}],
  ['ln(x)', [-6, 6], { zero: [1] }],
  ['x*ln(x)', [-1, 3], { zero: [1], min: [1 / Math.E] }],
  ['e^(-x^2)', [-4, 4], { max: [0], inflection: [-Math.SQRT1_2, Math.SQRT1_2] }],
  ['1/(1+x^2)', [-6, 6], { max: [0], inflection: [-1 / Math.sqrt(3), 1 / Math.sqrt(3)] }],
  ['abs(x^2-1)', [-3, 3], { zero: [-1, 1], min: [-1, 1], max: [0] }],
  ['(x^2-1)/(x-1)', [-6, 6], { zero: [-1] }],
  ['x^4-4x^2', [-3, 3], { zero: [-2, 0, 2], max: [0], min: [-Math.SQRT2, Math.SQRT2], inflection: [-Math.sqrt(2 / 3), Math.sqrt(2 / 3)] }],
  ['x^x', [-1, 3], { min: [1 / Math.E] }],
  ['(x-3)^5', [-6, 6], { zero: [3], inflection: [3] }],
  ['1+x^8', [-6, 6], { min: [0] }],
  ['x^3', [-0.001, 0.001], { zero: [0], inflection: [0] }],
  ['abs(sin(x))', [-4, 4], { zero: [-PI, 0, PI], max: [-PI / 2, PI / 2], min: [-PI, 0, PI] }],
  ['x+1/x', [-6, 6], { max: [-1], min: [1] }],
  ['sin(x)/x', [-4, 4], { zero: [-PI, PI], inflection: [-2.0816, 2.0816] }],
  // Raíces irracionales lejos del origen: redondearlas al «número bonito» de al lado las perdía.
  ['x^2-30', [-10, 10], { zero: [-Math.sqrt(30), Math.sqrt(30)], min: [0] }],
  ['sin(x)', [-7, 7], { zero: [-2 * PI, -PI, 0, PI, 2 * PI], max: [-3 * PI / 2, PI / 2], min: [-PI / 2, 3 * PI / 2], inflection: [-2 * PI, -PI, 0, PI, 2 * PI] }],
  ['x-sqrt(50)', [-10, 10], { zero: [Math.sqrt(50)] }],
  ['ln(x)-2', [-1, 10], { zero: [Math.E ** 2] }],
  ['x^3-200', [-10, 10], { zero: [Math.cbrt(200)], inflection: [0] }],
  ['1000x^2-1000000', [-40, 40], { zero: [-Math.sqrt(1000), Math.sqrt(1000)], min: [0] }],
  ['sqrt(x-sqrt(50))', [-1, 10], { zero: [Math.sqrt(50)] }],
  ['sqrt(sqrt(50)-x)', [-1, 10], { zero: [Math.sqrt(50)] }],
  ['(x-sqrt(50))^2', [-1, 10], { zero: [Math.sqrt(50)], min: [Math.sqrt(50)] }],
  ['abs(x-sqrt(50))', [-1, 10], { zero: [Math.sqrt(50)], min: [Math.sqrt(50)] }],
  ['(x-sqrt(50))^3', [-1, 10], { zero: [Math.sqrt(50)], inflection: [Math.sqrt(50)] }],
  ['cbrt(x-sqrt(50))', [-1, 10], { zero: [Math.sqrt(50)], inflection: [Math.sqrt(50)] }],
  ['(x-2)*ln(x-2)', [-1, 6], { zero: [3], min: [2 + 1 / Math.E] }],
  ['sqrt(x)*ln(x)', [-1, 3], { zero: [1], min: [1 / Math.E ** 2], inflection: [1] }],
  // Dos ceros a menos de una muestra de distancia: antes solo salía el primero.
  ['(x-1)*(x-1.001)', [-6, 6], { zero: [1, 1.001], min: [1.0005] }],
  ['10^6*x^2-1', [-6, 6], { zero: [-0.001, 0.001], min: [0] }],
  // Un mismo cero hallado con ruido no se repite.
  ['x^3-3x^2+3x-1', [-6, 6], { zero: [1], inflection: [1] }],
  ['x^4-4x^3+6x^2-4x+1', [-6, 6], { zero: [1], min: [1] }],
  // Agujeros: no son puntos, caigan o no en un número redondo.
  ['(x^2-4)/(x-2)', [-6, 6], { zero: [-2] }],
  ['(x-pi)^2/(x-pi)', [-6, 6], {}],
  ['(x-1)^2/(x-1)', [-6, 6], {}],
  ['(x^2-1/9)/(x-1/3)', [-6, 6], { zero: [-1 / 3] }],
  ['(e^x-1)/x', [-4, 4], {}],
  // Asíntotas.
  ['1/(x-2)', [-6, 6], {}],
  ['1/(x^2-4)', [-6, 6], { max: [0] }],
  ['(x^2-1)/(x^2-4)', [-6, 6], { zero: [-1, 1], max: [0] }],
  ['ln(abs(x-2))', [-6, 6], { zero: [1, 3] }],
  ['e^(1/x)', [-6, 6], { inflection: [-0.5] }],
  ['x^2+1/x', [-4, 4], { zero: [-1], min: [Math.cbrt(0.5)], inflection: [-1] }],
  // Definidas solo en una parte del intervalo.
  ['ln(4-x^2)', [-6, 6], { zero: [-Math.sqrt(3), Math.sqrt(3)], max: [0] }],
  ['acos(x)', [-6, 6], { zero: [1], inflection: [0] }],
  ['sqrt(x)*sqrt(4-x)', [-6, 6], { zero: [0, 4], max: [2] }],
  ['sqrt(1-x)*x', [-3, 3], { zero: [0, 1], max: [2 / 3] }],
  ['x^2*e^x', [-8, 2], { zero: [0], max: [-2], min: [0], inflection: [-2 - Math.SQRT2, -2 + Math.SQRT2] }],
];

const KINDS: NotableKind[] = ['zero', 'max', 'min', 'inflection'];

describe('Laboratorio: puntos notables en funciones con respuesta conocida', () => {
  it.each(CASES)('%s', (expr, [a, b], expected) => {
    const f = bindFn(expr, ['x'], {});
    expect(f, `no se pudo leer ${expr}`).toBeTruthy();
    const got = notablePoints(f!, a, b);
    for (const k of KINDS) {
      const xs = got.filter((p) => p.kind === k).map((p) => p.x);
      const want = expected[k] ?? [];
      expect(xs.length, `${expr} ${k}: ${xs.map((x) => x.toFixed(4))}`).toBe(want.length);
      want.forEach((w, i) => expect(Math.abs(xs[i]! - w), `${expr} ${k} en ${xs[i]} (esperado ${w})`).toBeLessThan(2e-3));
    }
    for (const p of got) expect(Number.isFinite(p.y)).toBe(true);
  });

  it('funciona igual en ventanas muy chicas y muy grandes', () => {
    const f = bindFn('x^2-4', ['x'], {})!;
    for (const [a, b] of [[-3, 3], [-1000, 1000], [1.99, 2.01]] as const) {
      expect(notablePoints(f, a, b).filter((p) => p.kind === 'zero').some((p) => Math.abs(p.x - 2) < 1e-6)).toBe(true);
    }
  });

  it('con más puntos de los que caben, hay de todos los tipos y alrededor del centro', () => {
    const got = notablePoints(bindFn('sin(x)', ['x'], {})!, -100, 100);
    expect(got).toHaveLength(MAX_POINTS);
    for (const k of KINDS) {
      const xs = got.filter((p) => p.kind === k).map((p) => p.x);
      expect(xs.length, k).toBe(MAX_POINTS / 4);
      expect(Math.max(...xs.map(Math.abs))).toBeLessThan(35);
      expect(xs.some((x) => x < 0) && xs.some((x) => x > 0)).toBe(true);
    }
  });

  it('la herramienta Derivada no muestra una fracción para una segunda derivada que es cero', () => {
    const f = bindFn('abs(x-1)', ['x'], {})!;
    expect(derivatives('abs(x-1)', {}, f).tex2).toBe('0');
  });
});
