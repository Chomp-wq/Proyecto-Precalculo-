import type { CardId } from '../../core/cards';
import { glow, TAU } from './neon';

/**
 * Glifo de neón de cada carta: la gráfica o el símbolo matemático que la representa.
 * `r` es el radio de dibujo, `f` la dirección de avance (-1 arriba, +1 abajo) y `time` anima las ondas y giros.
 */
export function drawGlyph(c: CanvasRenderingContext2D, id: CardId, x: number, y: number, r: number, color: string, time: number, f: number) {
  const w = Math.max(1.5, r * 0.2);
  switch (id) {
    case 'puntos': {
      glow(c, color, w, () => { c.beginPath(); c.arc(x, y, r * 0.7, 0, TAU); }, color + '88');
      glow(c, color, w * 0.6, () => { c.beginPath(); c.moveTo(x - r * 1.05, y); c.lineTo(x - r * 0.8, y); c.moveTo(x + r * 0.8, y); c.lineTo(x + r * 1.05, y); c.moveTo(x, y - r * 1.05); c.lineTo(x, y - r * 0.8); c.moveTo(x, y + r * 0.8); c.lineTo(x, y + r * 1.05); });
      break;
    }
    case 'recta': {
      // y = mx + b: línea inclinada con punta de flecha en el sentido de avance
      const tx = x + r * 0.55, ty = y + f * r * 1.35, bx = x - r * 0.55, by = y - f * r * 1.35;
      glow(c, color, w * 1.1, () => { c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); });
      glow(c, color, w, () => { c.beginPath(); c.moveTo(tx - r * 0.85, ty - f * r * 0.45); c.lineTo(tx, ty); c.lineTo(tx - r * 0.1, ty - f * r * 0.95); });
      break;
    }
    case 'raiz': {
      // símbolo radical: y = √x
      glow(c, color, w, () => { c.beginPath(); c.moveTo(x - r * 1.15, y + r * 0.1); c.lineTo(x - r * 0.8, y - r * 0.1); c.lineTo(x - r * 0.4, y + r * 0.85); c.lineTo(x + r * 0.15, y - r * 0.85); c.lineTo(x + r * 1.2, y - r * 0.85); });
      glow(c, color, w * 0.7, () => { c.beginPath(); c.arc(x + r * 0.5, y + r * 0.3, r * 0.2, 0, TAU); }, color);
      break;
    }
    case 'asintota': {
      // hipérbola que se pega a sus asíntotas (líneas punteadas)
      c.save(); c.setLineDash([r * 0.3, r * 0.3]);
      glow(c, color, w * 0.55, () => { c.beginPath(); c.moveTo(x - r * 1.3, y - r * 0.9); c.lineTo(x + r * 1.3, y + r * 0.9); c.moveTo(x - r * 1.3, y + r * 0.9); c.lineTo(x + r * 1.3, y - r * 0.9); });
      c.restore();
      glow(c, color, w, () => { c.beginPath(); c.moveTo(x - r * 1.2, y - r * 1.05); c.quadraticCurveTo(x - r * 0.15, y - r * 0.25, x - r * 0.15, y); c.quadraticCurveTo(x - r * 0.15, y + r * 0.25, x - r * 1.2, y + r * 1.05); });
      glow(c, color, w, () => { c.beginPath(); c.moveTo(x + r * 1.2, y - r * 1.05); c.quadraticCurveTo(x + r * 0.15, y - r * 0.25, x + r * 0.15, y); c.quadraticCurveTo(x + r * 0.15, y + r * 0.25, x + r * 1.2, y + r * 1.05); });
      break;
    }
    case 'elipse': {
      // elipse con sus dos focos y un punto que la recorre
      const a = r * 1.25, b = r * 0.8;
      glow(c, color, w, () => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); }, color + '22');
      const fc = Math.sqrt(a * a - b * b), t = time * 2.4;
      glow(c, color, w * 0.6, () => { c.beginPath(); c.arc(x - fc, y, r * 0.16, 0, TAU); c.moveTo(x + fc + r * 0.16, y); c.arc(x + fc, y, r * 0.16, 0, TAU); }, color);
      const px = x + Math.cos(t) * a, py = y + Math.sin(t) * b;
      c.save(); c.globalAlpha = 0.45; c.strokeStyle = color; c.lineWidth = Math.max(1, w * 0.4);
      c.beginPath(); c.moveTo(x - fc, y); c.lineTo(px, py); c.lineTo(x + fc, y); c.stroke(); c.restore();
      glow(c, '#ffffff', w * 0.5, () => { c.beginPath(); c.arc(px, py, r * 0.14, 0, TAU); }, '#fff');
      break;
    }
    case 'parabola': {
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; const px = x + u * r * 1.2, py = y - f * r * 0.8 + f * 1.7 * r * u * u; i ? c.lineTo(px, py) : c.moveTo(px, py); } });
      glow(c, color, w * 0.7, () => { c.beginPath(); c.arc(x, y - f * r * 0.8, r * 0.18, 0, TAU); }, color);
      break;
    }
    case 'senoide': {
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 8 - 1; const px = x + u * r * 1.5, py = y + Math.sin(u * Math.PI * 2 + time * 6) * r * 0.55; i ? c.lineTo(px, py) : c.moveTo(px, py); } });
      glow(c, color, w * 0.6, () => { c.beginPath(); c.arc(x, y, r * 0.28, 0, TAU); }, color);
      break;
    }
    case 'valorabs': {
      // V gruesa: y = |x|
      glow(c, color, w * 1.3, () => { c.beginPath(); c.moveTo(x - r * 1.05, y - r * 0.95); c.lineTo(x, y + r * 0.85); c.lineTo(x + r * 1.05, y - r * 0.95); }, color + '33');
      glow(c, color, w * 0.6, () => { c.beginPath(); c.moveTo(x - r * 0.4, y - r * 1.05); c.lineTo(x - r * 0.4, y - r * 1.05); c.moveTo(x - r * 0.28, y - r * 0.05); c.lineTo(x + r * 0.28, y - r * 0.05); });
      break;
    }
    case 'derivada': {
      // curva con su recta tangente que se desliza
      const px = Math.sin(time * 2.2) * r * 0.6;
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; const xx = x + u * r * 1.2, yy = y + r * 0.85 - (u * u) * r * 1.5; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } });
      const u0 = px / (r * 1.2), py = y + r * 0.85 - u0 * u0 * r * 1.5, m = -2 * u0 * r * 1.5 / (r * 1.2);
      glow(c, '#ffffff', w * 0.6, () => { c.beginPath(); c.moveTo(x + px - r * 0.8, py - m * r * 0.8); c.lineTo(x + px + r * 0.8, py + m * r * 0.8); });
      glow(c, color, w * 0.6, () => { c.beginPath(); c.arc(x + px, py, r * 0.17, 0, TAU); }, color);
      break;
    }
    case 'traslacion': {
      // la curva y su copia desplazada, unidas por una flecha
      const cv = (ox: number, oy: number) => () => { c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; const xx = x + ox + u * r * 0.7, yy = y + oy + u * u * r * 0.9 - r * 0.2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } };
      c.save(); c.globalAlpha = 0.45; c.setLineDash([r * 0.25, r * 0.2]); glow(c, color, w * 0.7, cv(-r * 0.55, -r * 0.1)); c.restore();
      glow(c, color, w, cv(r * 0.55, r * 0.1));
      glow(c, '#ffffff', w * 0.6, () => { c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.95); c.lineTo(x + r * 0.7, y - r * 0.95); c.moveTo(x + r * 0.35, y - r * 1.2); c.lineTo(x + r * 0.7, y - r * 0.95); c.lineTo(x + r * 0.35, y - r * 0.7); });
      break;
    }
    case 'vector': {
      glow(c, color, w * 1.1, () => { const h = y + f * r * 1.1, t = y - f * r * 1.4; c.beginPath(); c.moveTo(x, t); c.lineTo(x, h); c.moveTo(x - r * 0.75, h - f * r * 0.9); c.lineTo(x, h); c.lineTo(x + r * 0.75, h - f * r * 0.9); c.closePath(); }, color + '55');
      break;
    }
    case 'logaritmo': {
      // y = log x: sube rápido y se aplana, con su asíntota vertical punteada
      c.save(); c.setLineDash([r * 0.25, r * 0.22]);
      glow(c, color, w * 0.5, () => { c.beginPath(); c.moveTo(x - r * 0.95, y - r * 1.15); c.lineTo(x - r * 0.95, y + r * 1.15); });
      c.restore();
      glow(c, color, w * 1.1, () => { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = 0.05 + (i / 14) * 0.95; const xx = x - r * 0.95 + u * r * 2.1, yy = y + r * 0.2 - Math.log2(u * 8) * r * 0.42 + r * 0.5; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } }, color + '22');
      break;
    }
    case 'sucesion': {
      // términos a₁, a₂, a₃… que crecen en escalera
      const n = 4;
      glow(c, color, w * 0.6, () => { c.beginPath(); for (let i = 0; i < n; i++) { const xx = x - r * 1.0 + i * r * 0.68, yy = y + r * 0.75 - i * r * 0.5; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } });
      for (let i = 0; i < n; i++) { const xx = x - r * 1.0 + i * r * 0.68, yy = y + r * 0.75 - i * r * 0.5, pulse = 0.5 + 0.5 * Math.sin(time * 4 - i * 0.9); glow(c, color, w * 0.7, () => { c.beginPath(); c.arc(xx, yy, r * (0.15 + 0.07 * pulse), 0, TAU); }, color); }
      break;
    }
    case 'integral': {
      glow(c, color, w * 0.8, () => { c.beginPath(); c.moveTo(x - r * 1.3, y + r * 0.7); c.lineTo(x + r * 1.3, y + r * 0.7); });
      glow(c, color, w, () => { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16; const px = x - r * 1.3 + u * r * 2.6, py = y + r * 0.7 - Math.sin(u * Math.PI) * r * 1.5; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.lineTo(x + r * 1.3, y + r * 0.7); c.closePath(); }, color + '44');
      break;
    }
    case 'exponencial': {
      glow(c, color, w, () => { c.beginPath(); c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 1.15, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r * 1.15, y); c.closePath(); }, color + '33');
      glow(c, color, w * 0.8, () => { c.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10; const px = x - r * 0.65 + u * r * 1.3, py = y + r * 0.6 - r * 1.2 * (Math.exp(2.4 * u) - 1) / (Math.exp(2.4) - 1); i ? c.lineTo(px, py) : c.moveTo(px, py); } });
      break;
    }
    case 'pi': {
      // circunferencia con radio giratorio y la letra π
      glow(c, color, w, () => { c.beginPath(); c.arc(x, y, r * 1.1, 0, TAU); }, color + '22');
      const a = time * 3;
      glow(c, color, w * 0.7, () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1); });
      c.fillStyle = '#fff'; c.font = `italic bold ${Math.round(r * 1.25)}px Georgia, 'Times New Roman', serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('π', x, y + r * 0.08);
      break;
    }
    case 'matriz': {
      // corchetes con las cuatro entradas de la matriz
      const k = r * 0.95;
      glow(c, color, w, () => {
        c.beginPath();
        c.moveTo(x - k * 0.55, y - k); c.lineTo(x - k, y - k); c.lineTo(x - k, y + k); c.lineTo(x - k * 0.55, y + k);
        c.moveTo(x + k * 0.55, y - k); c.lineTo(x + k, y - k); c.lineTo(x + k, y + k); c.lineTo(x + k * 0.55, y + k);
      });
      for (let i = 0; i < 4; i++) { const xx = x + (i % 2 ? 1 : -1) * k * 0.28, yy = y + (i < 2 ? -1 : 1) * k * 0.42; glow(c, color, w * 0.6, () => { c.beginPath(); c.arc(xx, yy, k * 0.17, 0, TAU); }, color); }
      break;
    }
    case 'infinito': {
      // lemniscata con un destello que la recorre
      const lem = (t: number) => { const d = 1 + Math.sin(t) * Math.sin(t); return [x + (Math.cos(t) / d) * r * 1.6, y + (Math.sin(t) * Math.cos(t) / d) * r * 1.6]; };
      glow(c, color, w * 1.2, () => { c.beginPath(); for (let i = 0; i <= 30; i++) { const p = lem((i / 30) * TAU); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); });
      const q = lem(time * 2.2);
      glow(c, '#ffffff', w * 0.6, () => { c.beginPath(); c.arc(q[0], q[1], r * 0.17, 0, TAU); }, '#fff');
      break;
    }
    default: {
      glow(c, color, w, () => { c.beginPath(); c.arc(x, y, r * 0.8, 0, TAU); }, color + '33');
    }
  }
}

const iconCache = new Map<string, string>();
/** PNG (data URL) con el icono de una carta, para las manos, la colección y el editor de mazos. */
export function cardIcon(id: CardId, size: number, color: string): string {
  const key = `${id}|${size}|${color}`;
  let u = iconCache.get(key);
  if (u) return u;
  const cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
  const c = cv.getContext('2d')!; c.scale(2, 2);
  drawGlyph(c, id, size / 2, size / 2, size * 0.3, color, 0.9, -1);
  u = cv.toDataURL(); iconCache.set(key, u); return u;
}
