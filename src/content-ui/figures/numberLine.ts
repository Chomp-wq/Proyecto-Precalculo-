/* Escena de la recta numérica. Pura. */
import type { NumberLineSpec } from '@/core/types';
import { arrowHead, colorVar, type Scene, type Shape } from './graphScene';
import { formatTick, niceStep, ticksIn } from './ticks';
import { placeSimple, type SimpleReq } from './labels';

type NLScene = Pick<Scene, 'W' | 'H' | 'plot' | 'shapes' | 'labels'>;
const r1 = (v: number) => Math.round(v * 10) / 10;

export function buildNumberLine(spec: NumberLineSpec, width: number): NLScene {
  const [a, b] = spec.range ?? [NaN, NaN];
  if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) throw new Error('Rango de la recta numérica inválido');
  width = Math.max(160, Math.round(width));
  const padX = 20;
  const H = 104;
  const yAxis = 62;
  const plot = { l: padX, r: width - padX, t: 0, b: H };
  const clipBox = { l: 0, r: width, t: 0, b: H };
  const tx = (x: number) => plot.l + ((x - a) / (b - a)) * (plot.r - plot.l);
  const shapes: Shape[] = [];
  const reqs: SimpleReq[] = [];
  const AXIS = 'var(--text-2)';

  shapes.push({ t: 'path', d: `M${padX - 8} ${yAxis}H${width - padX - 4}`, stroke: AXIS, sw: 2, cap: 'butt' });
  const step = niceStep(b - a, Math.max(3, Math.min(10, Math.floor((plot.r - plot.l) / 52))));
  const ticks = ticksIn(a, b, step);
  let td = '';
  for (const v of ticks) td += `M${r1(tx(v))} ${yAxis - 5}v10`;
  shapes.push({ t: 'path', d: td, stroke: AXIS, sw: 1.5, cap: 'butt' });
  shapes.push({
    t: 'path',
    d: arrowHead(width - padX + 6, yAxis, 1, 0, 10, 4) + arrowHead(padX - 14, yAxis, -1, 0, 10, 4),
    fill: AXIS,
    stroke: AXIS,
    sw: 0.5,
  });
  for (const v of ticks) {
    shapes.push({ t: 'text', x: r1(tx(v)), y: yAxis + 22, text: formatTick(v, step), anchor: 'middle', fill: 'var(--text-2)', tick: true });
  }

  const BAR = 8;
  for (const iv of spec.intervals ?? []) {
    const col = colorVar(iv.color);
    const lo = iv.from === '-inf' ? -Infinity : iv.from;
    const hi = iv.to === 'inf' ? Infinity : iv.to;
    if (!(lo <= hi) || Number.isNaN(lo) || Number.isNaN(hi)) continue;
    const xl = lo <= a ? plot.l : tx(lo);
    const xr = hi >= b ? plot.r : tx(hi);
    const openL = lo > -Infinity && lo >= a;
    const openR = hi < Infinity && hi <= b;
    const arrowL = lo === -Infinity || lo < a;
    const arrowR = hi === Infinity || hi > b;
    const x0 = arrowL ? plot.l - 4 : xl;
    const x1 = arrowR ? plot.r + 4 : xr;
    shapes.push({ t: 'path', d: `M${r1(x0)} ${yAxis}H${r1(x1)}`, stroke: col, sw: BAR, cap: 'butt', so: 0.9 });
    if (arrowL) shapes.push({ t: 'path', d: arrowHead(plot.l - 20, yAxis, -1, 0, 12, 8), fill: col, stroke: col, sw: 0.5 });
    if (arrowR) shapes.push({ t: 'path', d: arrowHead(plot.r + 20, yAxis, 1, 0, 12, 8), fill: col, stroke: col, sw: 0.5 });
    if (openL) {
      const closed = iv.fromClosed ?? false;
      shapes.push({ t: 'circle', cx: r1(xl), cy: yAxis, r: 6.5, fill: closed ? col : 'var(--surface)', stroke: col, sw: 2.5 });
    }
    if (openR) {
      const closed = iv.toClosed ?? false;
      shapes.push({ t: 'circle', cx: r1(xr), cy: yAxis, r: 6.5, fill: closed ? col : 'var(--surface)', stroke: col, sw: 2.5 });
    }
  }
  (spec.points ?? []).forEach((p, i) => {
    if (!Number.isFinite(p.x) || p.x < a || p.x > b) return;
    const col = colorVar(p.color);
    const px = tx(p.x);
    shapes.push({ t: 'circle', cx: r1(px), cy: yAxis, r: 6, fill: p.open ? 'var(--surface)' : col, stroke: col, sw: 2.5 });
    if (p.label) reqs.push({ id: `p${i}`, latex: p.label, ax: px, ay: yAxis - 6, prefs: [[0, -1]], gap: 6, color: col });
  });
  const labels = placeSimple(reqs, width, H);
  return { W: width, H, plot: clipBox, shapes, labels };
}
