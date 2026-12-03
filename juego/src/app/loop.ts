export const reduced = (): boolean => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
type Hook = (t: number, dt: number) => void;
const hooks = new Set<Hook>();
let last = 0;
export function addFrame(h: Hook): () => void { hooks.add(h); return () => hooks.delete(h); }
function tick(t: number) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  hooks.forEach((h) => h(t / 1000, dt));
  requestAnimationFrame(tick);
}
export const startLoop = () => requestAnimationFrame(tick);

export function fitCanvas(c: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}
export function starPath(g: CanvasRenderingContext2D, x: number, y: number, r: number, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r, a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}

/** Fondo: estrellas con paralaje leve. */
export function initBackground(): void {
  const c = document.getElementById('bg') as HTMLCanvasElement;
  let W = 0, H = 0, g = fitCanvas(c, 1, 1);
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), z: 0.2 + rnd() * 0.8, p: rnd() * 6 }));
  const resize = () => { W = innerWidth; H = innerHeight; g = fitCanvas(c, W, H); };
  resize(); addEventListener('resize', resize);
  const still = reduced();
  const draw = (t: number) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0a1034'); grad.addColorStop(1, '#04060f');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (const s of stars) {
      const x = ((s.x * W + (still ? 0 : t * 4 * s.z)) % W + W) % W;
      const y = ((s.y * H + (still ? 0 : t * 2 * s.z)) % H + H) % H;
      const a = 0.35 + 0.35 * (still ? 1 : Math.sin(t * 1.5 * s.z + s.p));
      g.globalAlpha = a * s.z; g.fillStyle = '#cfe3ff';
      g.beginPath(); g.arc(x, y, s.z * 1.4, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };
  draw(0);
  if (!still) addFrame((t) => draw(t));
}
