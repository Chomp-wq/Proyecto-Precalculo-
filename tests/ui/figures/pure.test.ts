import { describe, expect, it } from 'vitest';
import { formatTick, niceStep, piLabel, piStep, piTicksIn, ticksIn } from '@/content-ui/figures/ticks';
import { clipPolyline, sampleFunction, sampleParametric } from '@/content-ui/figures/sampling';
import { contourLines, makeGrid } from '@/content-ui/figures/contours';
import { DEFAULT_CAM, makeProjector, pickCam, projectNormalized, surfaceQuads, viewScore } from '@/content-ui/figures/project3d';
import { applyTap, snapPoint, snapValue } from '@/content-ui/figures/plotSnap';
import { alongCands, densify, placeLabels, placeSimple, pointCands } from '@/content-ui/figures/labels';
import { compile } from '@/core/math';

describe('marcas bonitas', () => {
  it('el paso es 1, 2 o 5 por una potencia de 10 y da 4–12 marcas', () => {
    for (const span of [1, 3, 7, 10, 14, 20, 37, 100, 0.5, 0.03, 2500]) {
      const st = niceStep(span, 7);
      const m = st / Math.pow(10, Math.floor(Math.log10(st)));
      expect([1, 2, 5]).toContain(Math.round(m * 1e6) / 1e6);
      const n = ticksIn(0, span, st).length;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(14);
    }
  });
  it('sin ruido de punto flotante y con signo menos tipográfico', () => {
    expect(ticksIn(0, 1, 0.1)[3]).toBe(0.3);
    expect(formatTick(-0.5, 0.5)).toBe('−0.5');
    expect(formatTick(2, 1)).toBe('2');
    expect(formatTick(1e-15, 1)).toBe('0');
  });
  it('marcas en múltiplos de π rotuladas como fracciones', () => {
    expect(piLabel(0, 0.5)).toBe('0');
    expect(piLabel(1, 0.5)).toBe('π/2');
    expect(piLabel(2, 0.5)).toBe('π');
    expect(piLabel(3, 0.5)).toBe('3π/2');
    expect(piLabel(-3, 0.25)).toBe('−3π/4');
    expect(piLabel(2, 1)).toBe('2π');
    expect(piStep(4 * Math.PI, 7)).toBe(0.5);
    expect(piStep(20 * Math.PI, 7)).toBe(4);
    const t = piTicksIn(-Math.PI, Math.PI, 0.5);
    expect(t.map((x) => x.k)).toEqual([-2, -1, 0, 1, 2]);
  });
});

/** Recorre los trazos y verifica que ningún segmento una ramas separadas por una asíntota. */
function noFalseJoin(strokes: [number, number][][], yMin: number, yMax: number) {
  for (const s of strokes) {
    for (let i = 0; i + 1 < s.length; i++) {
      const [, a] = s[i];
      const [, b] = s[i + 1];
      const crossesWindow = (a > yMax && b < yMin) || (a < yMin && b > yMax);
      expect(crossesWindow).toBe(false);
      // un segmento que cruza la ventana de abajo arriba no debe tener un salto enorme
      if (Math.abs(b - a) > (yMax - yMin) * 0.5 && a * b < 0) throw new Error(`unión falsa ${a} → ${b}`);
    }
  }
}

describe('muestreo de curvas', () => {
  it('tan(x): corta en las asíntotas (4 ramas en [-2π, 2π]) y llega al borde', () => {
    const f = compile('tan(x)', ['x']);
    const st = sampleFunction((x) => f(x), -2 * Math.PI, 2 * Math.PI, -5, 5, 500);
    expect(st.length).toBe(5);
    noFalseJoin(st, -5, 5);
    // cada rama interior llega a |y| enorme (hasta fuera de la ventana)
    const maxAbs = Math.max(...st.flat().map((p) => Math.abs(p[1])));
    expect(maxAbs).toBeGreaterThan(1e6);
  });
  it('1/x y 1/(x-2)^2 no tienen picos falsos', () => {
    const inv = sampleFunction((x) => 1 / x, -4, 4, -5, 5, 500);
    expect(inv.length).toBe(2);
    noFalseJoin(inv, -5, 5);
    const g = compile('1/(x-2)^2', ['x']);
    const sq = sampleFunction((x) => g(x), -2, 6, -3, 6, 500);
    noFalseJoin(sq, -3, 6);
    // ninguna rama cruza x = 2
    for (const s of sq) {
      const xs = s.map((p) => p[0]);
      expect(Math.min(...xs) < 2 && Math.max(...xs) > 2).toBe(false);
    }
  });
  it('función por partes: el salto corta el trazo', () => {
    const f = (x: number) => (x < 1 ? x + 1 : x + 4);
    const st = sampleFunction(f, -3, 5, -2, 10, 400);
    expect(st.length).toBe(2);
    expect(st[0][st[0].length - 1][0]).toBeLessThanOrEqual(1);
    expect(st[1][0][0]).toBeGreaterThanOrEqual(1);
  });
  it('sqrt llega hasta el borde del dominio', () => {
    const st = sampleFunction((x) => (x < 0 ? NaN : Math.sqrt(x)), -4, 4, -3, 3, 400);
    expect(st.length).toBe(1);
    expect(st[0][0][0]).toBeLessThan(1e-9);
    expect(st[0][0][0]).toBeGreaterThanOrEqual(0);
  });
  it('una función continua empinada no se corta', () => {
    const st = sampleFunction((x) => Math.cbrt(x) * 4, -3, 3, -2, 2, 400);
    expect(st.length).toBe(1);
  });
  it('paramétrica: corta en valores no finitos', () => {
    const st = sampleParametric((t) => t, (t) => 1 / t, -1, 1, 200, { xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
    expect(st.length).toBeGreaterThanOrEqual(2);
  });
  it('recorte contra la ventana', () => {
    const r = { l: 0, t: 0, r: 100, b: 100 };
    const out = clipPolyline([[-50, 50], [150, 50]], r);
    expect(out).toEqual([[[0, 50], [100, 50]]]);
    expect(clipPolyline([[-50, -50], [-10, -80]], r)).toEqual([]);
    expect(clipPolyline([[50, 50], [1e12, 50]], r)[0][1][0]).toBeCloseTo(100, 3);
  });
});

describe('marching squares', () => {
  it('círculo de radio 1: una sola curva cerrada con puntos a distancia ≈ 1', () => {
    const g = makeGrid((x, y) => x * x + y * y, -2, 2, -2, 2, 90, 90);
    const lines = contourLines(g, 1);
    expect(lines.length).toBe(1);
    const l = lines[0];
    expect(l.length).toBeGreaterThan(150);
    for (const [x, y] of l) expect(Math.abs(Math.hypot(x, y) - 1)).toBeLessThan(0.006);
    expect(Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1])).toBeLessThan(0.1);
  });
  it('varios niveles y celdas con NaN', () => {
    const g = makeGrid((x, y) => (x < -1.9 ? NaN : x * x + y * y), -2, 2, -2, 2, 80, 80);
    expect(contourLines(g, 0.25).length).toBe(1);
    expect(contourLines(g, 100).length).toBe(0);
  });
});

describe('proyección 3D', () => {
  it('el centro de la caja cae en el centro del lienzo', () => {
    const p = makeProjector({ x: [-1, 1], y: [-1, 1], z: [0, 2] }, DEFAULT_CAM, 400, 300);
    const c = p(0, 0, 1);
    expect(c.sx).toBeCloseTo(200, 6);
    expect(c.sy).toBeCloseTo(156, 6);
  });
  it('z sube en pantalla y un giro de 2π no cambia nada', () => {
    const a = projectNormalized(0, 0, 0.5, { yaw: 0.3, pitch: 0.5 }, 100, 0, 0);
    const b = projectNormalized(0, 0, -0.5, { yaw: 0.3, pitch: 0.5 }, 100, 0, 0);
    expect(a.sy).toBeLessThan(b.sy);
    const c = projectNormalized(0.4, -0.2, 0.1, { yaw: 0.3 + 2 * Math.PI, pitch: 0.5 }, 100, 0, 0);
    const d = projectNormalized(0.4, -0.2, 0.1, { yaw: 0.3, pitch: 0.5 }, 100, 0, 0);
    expect(c.sx).toBeCloseTo(d.sx, 6);
    expect(c.sy).toBeCloseTo(d.sy, 6);
  });
  it('la malla se ordena de atrás hacia adelante', () => {
    const box = { x: [-1, 1], y: [-1, 1], z: [0, 2] } as const;
    const proj = makeProjector({ x: [...box.x], y: [...box.y], z: [...box.z] }, DEFAULT_CAM, 400, 300);
    const q = surfaceQuads((x, y) => x * x + y * y, { x: [-1, 1], y: [-1, 1], z: [0, 2] }, 24, proj);
    expect(q.length).toBe(576);
    for (let i = 1; i < q.length; i++) expect(q[i - 1].depth).toBeGreaterThanOrEqual(q[i].depth);
  });
  it('recorta la malla en el techo de la caja y en la orilla del dominio', () => {
    // El proyector devuelve la altura y el radio para poder medir los bordes.
    const raw = (x: number, y: number, z: number) => ({ sx: Math.hypot(x, y), sy: z, depth: 0 });
    const bowl = surfaceQuads((x, y) => x * x + y * y, { x: [-2, 2], y: [-2, 2], z: [0, 4] }, 24, raw).flatMap((c) => c.pts);
    expect(Math.max(...bowl.map((p) => p.sy))).toBe(4);
    expect(Math.max(...bowl.map((p) => p.sx))).toBeLessThan(2.03);
    const dome = surfaceQuads((x, y) => Math.sqrt(4 - x * x - y * y), { x: [-3, 3], y: [-3, 3], z: [0, 2] }, 24, raw).flatMap((c) => c.pts);
    expect(dome.every((p) => Number.isFinite(p.sy))).toBe(true);
    expect(Math.max(...dome.map((p) => p.sx))).toBeCloseTo(2, 3);
    expect(Math.min(...dome.map((p) => p.sy))).toBeLessThan(0.1);
  });
  it('la vista inicial evita que algo quede de canto o apunte a la cámara', () => {
    const box = { x: [0, 3] as [number, number], y: [0, 2] as [number, number], z: [0, 6] as [number, number] };
    const ramp = { surfaces: [(x: number, y: number) => x + y], lines: [] };
    expect(viewScore(box, ramp, DEFAULT_CAM)).toBeLessThan(0.15);
    expect(viewScore(box, ramp, pickCam(box, ramp))).toBeGreaterThan(0.4);
    // ⟨t, t², t⟩ está en el plano x = z: de canto parecería una recta.
    const curve = { surfaces: [], lines: [Array.from({ length: 21 }, (_, i): [number, number, number] => [i / 10, (i / 10) ** 2, i / 10])] };
    const cube = { x: [0, 2] as [number, number], y: [0, 4] as [number, number], z: [0, 2] as [number, number] };
    expect(viewScore(cube, curve, pickCam(cube, curve))).toBeGreaterThan(0.4);
    const bowl = { surfaces: [(x: number, y: number) => x * x + y * y], lines: [] };
    expect(pickCam({ x: [-1, 1], y: [-1, 1], z: [0, 2] }, bowl)).toEqual(DEFAULT_CAM);
  });
});

describe('ajuste a la cuadrícula (PlotInput)', () => {
  it('redondea al nodo más cercano y respeta los límites', () => {
    expect(snapValue(1.4, 1, -5, 5)).toBe(1);
    expect(snapValue(1.6, 1, -5, 5)).toBe(2);
    expect(snapValue(0.26, 0.5, -5, 5)).toBe(0.5);
    expect(snapValue(9, 1, -5, 5)).toBe(5);
    expect(snapValue(-0.3, 0.1, -5, 5)).toBe(-0.3);
    expect(snapPoint(2.2, -3.7, 1, [-5, 5], [-5, 5])).toEqual([2, -4]);
  });
  it('tocar coloca, tocar de nuevo quita, y respeta el tope', () => {
    const k = 20;
    const base = { tx: (x: number) => 100 + x * k, ty: (y: number) => 100 - y * k, ix: (p: number) => (p - 100) / k, iy: (p: number) => (100 - p) / k, snap: 1, xr: [-5, 5] as [number, number], yr: [-5, 5] as [number, number], max: 2, hitRadius: 12, inside: () => true };
    let r = applyTap({ ...base, points: [], px: 143, py: 61 });
    expect(r).toEqual({ points: [[2, 2]], action: 'added' });
    r = applyTap({ ...base, points: r.points, px: 140, py: 60 });
    expect(r.action).toBe('removed');
    expect(r.points).toEqual([]);
    r = applyTap({ ...base, points: [[1, 1], [2, 2]], px: 60, py: 140 });
    expect(r.action).toBe('full');
  });
});

describe('rótulos', () => {
  it('no se encima ni se sale del lienzo', () => {
    const out = placeSimple(
      [
        { id: 'a', latex: 'P(1,2)', ax: 60, ay: 60 },
        { id: 'b', latex: 'Q(1,2)', ax: 64, ay: 62 },
      ],
      200,
      120,
    );
    for (const l of out) {
      expect(l.cx).toBeGreaterThan(0);
      expect(l.cy).toBeGreaterThan(0);
    }
    expect(Math.abs(out[0].cx - out[1].cx) > 40 || Math.abs(out[0].cy - out[1].cy) > 20).toBe(true);
    const edge = placeSimple([{ id: 'e', latex: 'LongLabel', ax: 2, ay: 2 }], 200, 120)[0];
    expect(edge.cx).toBeGreaterThanOrEqual(30);
    expect(edge.cy).toBeGreaterThanOrEqual(11);
  });
});

describe('selector de candidatos de rótulos', () => {
  const inRect = (pts: [number, number][], b: { l: number; r: number; t: number; b: number }) =>
    pts.filter((p) => p[0] >= b.l && p[0] <= b.r && p[1] >= b.t && p[1] <= b.b).length;
  it('el rótulo de una curva elegido no cruza la polilínea si hay alternativa libre', () => {
    // diagonal larga a través del centro de un lienzo de 360×270
    const poly: [number, number][] = [];
    for (let x = 20; x <= 340; x += 2) poly.push([x, 250 - (x - 20) * 0.7]);
    const dense = densify(poly, 4);
    const [l] = placeLabels([{ id: 'f', latex: 'f(x)=x^2-2x-3', cands: alongCands(poly), order: 5 }], 360, 270, { pts: dense });
    expect(inRect(dense, l.box)).toBe(0);
    expect(l.box.l).toBeGreaterThanOrEqual(2);
    expect(l.box.r).toBeLessThanOrEqual(358);
  });
  it('los rótulos de puntos cercanos no se encilman ni pisan puntos ni la curva', () => {
    const pts = [[100, 100], [112, 104], [124, 96], [118, 118]];
    const poly: [number, number][] = [[20, 100], [340, 100]];
    const dense = densify(poly, 4);
    const boxes = pts.map(([x, y]) => ({ l: x - 7, r: x + 7, t: y - 7, b: y + 7, wt: 3 }));
    const out = placeLabels(
      pts.map(([x, y], i) => ({ id: `p${i}`, latex: `P_${i}`, cands: pointCands(x, y), order: 2 })),
      360,
      270,
      { pts: dense, boxes },
    );
    expect(out.length).toBe(4);
    for (let i = 0; i < out.length; i++) {
      expect(inRect(dense, out[i].box)).toBe(0);
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i].box;
        const b = out[j].box;
        expect(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t).toBe(true);
      }
    }
  });
  it('un rótulo explícito se recorta hacia dentro del lienzo', () => {
    const [l] = placeLabels([{ id: 'e', latex: 'largo largo', clamp: true, cands: [{ ax: 355, ay: 3, ux: 0, uy: 0, gap: 0 }] }], 360, 270);
    expect(l.box.r).toBeLessThanOrEqual(358);
    expect(l.box.t).toBeGreaterThanOrEqual(2);
  });
});
