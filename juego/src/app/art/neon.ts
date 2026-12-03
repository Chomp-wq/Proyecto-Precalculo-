/** Utilidades de dibujo neón compartidas por el arte de la arena. */

export const TAU = Math.PI * 2;

/** Trazo de neón en tres pasadas (halo, núcleo, brillo blanco). `path` debe construir el trazo. */
export function glow(c: CanvasRenderingContext2D, color: string, w: number, path: () => void, fill?: string) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (fill) { c.fillStyle = fill; path(); c.fill(); }
  c.strokeStyle = color; c.globalAlpha = 0.22; c.lineWidth = w * 3.2; path(); c.stroke();
  c.globalAlpha = 1; c.lineWidth = w; path(); c.stroke();
  c.strokeStyle = '#fff'; c.globalAlpha = 0.5; c.lineWidth = w * 0.35; path(); c.stroke();
  c.restore();
}

/** Versión barata del neón: dos pasadas, para elementos que se repiten mucho. */
export function glowLite(c: CanvasRenderingContext2D, color: string, w: number, path: () => void) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = color; c.globalAlpha = 0.25; c.lineWidth = w * 2.6; path(); c.stroke();
  c.globalAlpha = 1; c.lineWidth = w; path(); c.stroke();
  c.restore();
}

/** Corona de tres picos centrada en (x, y) con ancho `w`. */
export function crownPath(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const h = w * 0.7, x0 = x - w / 2, y0 = y + h / 2;
  c.beginPath();
  c.moveTo(x0, y0); c.lineTo(x0 - w * 0.04, y0 - h * 0.85); c.lineTo(x0 + w * 0.25, y0 - h * 0.45);
  c.lineTo(x, y0 - h); c.lineTo(x0 + w * 0.75, y0 - h * 0.45); c.lineTo(x0 + w * 1.04, y0 - h * 0.85);
  c.lineTo(x0 + w, y0); c.closePath();
}

/** Número pseudoaleatorio determinista en [0, 1) a partir de una semilla entera (para escombros y estrellas). */
export function hash01(n: number): number {
  let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}
