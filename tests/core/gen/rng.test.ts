import { describe, expect, it } from 'vitest';
import { createRng, hashSeed } from '../../../src/core/gen';

const seq = (seed: number | string, n = 20) => {
  const r = createRng(seed);
  return Array.from({ length: n }, () => r.next());
};

describe('hashSeed / createRng', () => {
  it('hashSeed es estable y distingue textos', () => {
    expect(hashSeed('abc')).toBe(hashSeed('abc'));
    expect(hashSeed('abc')).not.toBe(hashSeed('abd'));
    expect(Number.isInteger(hashSeed('x'))).toBe(true);
    expect(hashSeed('')).toBeGreaterThanOrEqual(0);
  });

  it('misma semilla ⇒ misma secuencia; semillas distintas ⇒ distinta', () => {
    expect(seq(42)).toEqual(seq(42));
    expect(seq('hola')).toEqual(seq('hola'));
    expect(seq(1)).not.toEqual(seq(2));
    expect(seq('a')).not.toEqual(seq('b'));
    expect(seq(0.5)).not.toEqual(seq(0.7));
    expect(seq(2 ** 40)).not.toEqual(seq(0));
  });

  it('rechaza semillas no finitas', () => {
    expect(() => createRng(NaN)).toThrow();
    expect(() => createRng(Infinity)).toThrow();
  });

  it('next está en [0, 1) y es razonablemente uniforme', () => {
    const r = createRng('uniforme');
    const bins = new Array(10).fill(0);
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const x = r.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      bins[Math.floor(x * 10)]++;
    }
    for (const b of bins) expect(Math.abs(b - N / 10)).toBeLessThan(N / 10 * 0.12);
  });

  it('int cubre todo el rango incluyendo extremos y reparte parejo', () => {
    const r = createRng(7);
    const cnt = new Map<number, number>();
    for (let i = 0; i < 6000; i++) {
      const v = r.int(-2, 3);
      cnt.set(v, (cnt.get(v) ?? 0) + 1);
    }
    expect([...cnt.keys()].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2, 3]);
    for (const c of cnt.values()) expect(Math.abs(c - 1000)).toBeLessThan(150);
    expect(r.int(5, 5)).toBe(5);
  });

  it('int valida argumentos', () => {
    const r = createRng(1);
    expect(() => r.int(3, 2)).toThrow();
    expect(() => r.int(1.5, 3)).toThrow();
  });

  it('intNZ nunca da 0 ni excluidos, y alcanza todos los demás', () => {
    const r = createRng('nz');
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(r.intNZ(-3, 3, [2]));
    expect([...seen].sort((a, b) => a - b)).toEqual([-3, -2, -1, 1, 3]);
    expect(r.intNZ(0, 1)).toBe(1);
    expect(r.intNZ(-5, -5)).toBe(-5);
  });

  it('intNZ lanza si es imposible', () => {
    const r = createRng(1);
    expect(() => r.intNZ(0, 0)).toThrow(/no hay valores/);
    expect(() => r.intNZ(-1, 1, [-1, 1])).toThrow();
    expect(() => r.intNZ(3, 1)).toThrow();
  });

  it('pick / pickN / shuffle', () => {
    const r = createRng(3);
    expect(() => r.pick([])).toThrow();
    expect(r.pick(['solo'])).toBe('solo');
    const items = [1, 2, 3, 4, 5];
    for (let i = 0; i < 100; i++) {
      const s = r.pickN(items, 3);
      expect(new Set(s).size).toBe(3);
      s.forEach((x) => expect(items).toContain(x));
    }
    expect(r.pickN(items, 5).sort()).toEqual(items);
    expect(r.pickN(items, 0)).toEqual([]);
    expect(() => r.pickN(items, 6)).toThrow(/solo hay/);
    expect(() => r.pickN(items, -1)).toThrow();
    const sh = r.shuffle(items);
    expect([...sh].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]); // no muta
  });

  it('distinctInts: distintos, en rango, sin excluidos', () => {
    const r = createRng(9);
    for (let i = 0; i < 200; i++) {
      const v = r.distinctInts(4, -5, 5, [0, 1]);
      expect(new Set(v).size).toBe(4);
      v.forEach((x) => {
        expect(x).toBeGreaterThanOrEqual(-5);
        expect(x).toBeLessThanOrEqual(5);
        expect([0, 1]).not.toContain(x);
      });
    }
    expect(r.distinctInts(3, 1, 3).sort()).toEqual([1, 2, 3]);
    expect(r.distinctInts(0, 1, 3)).toEqual([]);
    expect(new Set(r.distinctInts(5, 1, 1e9)).size).toBe(5);
  });

  it('distinctInts lanza si es imposible (sin bucle infinito)', () => {
    const r = createRng(9);
    expect(() => r.distinctInts(4, 1, 3)).toThrow(/disponibles/);
    expect(() => r.distinctInts(3, 1, 3, [2])).toThrow();
    expect(() => r.distinctInts(1, 5, 4)).toThrow();
    expect(() => r.distinctInts(-1, 1, 3)).toThrow();
  });

  it('bool, sign, decimal', () => {
    const r = createRng(11);
    let t = 0;
    for (let i = 0; i < 4000; i++) if (r.bool()) t++;
    expect(Math.abs(t - 2000)).toBeLessThan(200);
    expect(createRng(1).bool(0)).toBe(false);
    expect(createRng(1).bool(1)).toBe(true);
    const signs = new Set(Array.from({ length: 50 }, () => r.sign()));
    expect([...signs].sort()).toEqual([-1, 1]);
    for (let i = 0; i < 300; i++) {
      const d = r.decimal(-1, 2, 2);
      expect(d).toBeGreaterThanOrEqual(-1);
      expect(d).toBeLessThanOrEqual(2);
      expect(Math.abs(d * 100 - Math.round(d * 100))).toBeLessThan(1e-9);
    }
    expect(() => r.decimal(0.001, 0.002, 1)).toThrow();
  });

  it('todos los métodos son deterministas con la misma semilla', () => {
    const run = (s: string) => {
      const r = createRng(s);
      return [r.int(1, 100), r.intNZ(-9, 9), r.pick('abc'.split('')), r.pickN([1, 2, 3, 4], 2), r.shuffle([1, 2, 3, 4]),
        r.bool(), r.sign(), r.distinctInts(3, 1, 20), r.decimal(0, 1, 3)];
    };
    expect(run('z')).toEqual(run('z'));
  });
});
