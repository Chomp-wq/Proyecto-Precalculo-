// Genera el SVG fuente del icono, el vector drawable y los PNG heredados (API 24-25).
// Uso: node resources/make-icons.cjs   (requiere playwright instalado globalmente)
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }

const P0 = [30, 38], C = [54, 86], P2 = [76, 34], T = 0.64;
const q = (t) => [0, 1].map((i) => (1 - t) ** 2 * P0[i] + 2 * t * (1 - t) * C[i] + t * t * P2[i]);
const d = (t) => [0, 1].map((i) => 2 * (1 - t) * (C[i] - P0[i]) + 2 * t * (P2[i] - C[i]));
const pt = q(T), dv = d(T), len = Math.hypot(...dv), u = dv.map((v) => v / len);
const L = 23;
const a = [pt[0] - u[0] * L, pt[1] - u[1] * L], b = [pt[0] + u[0] * L, pt[1] + u[1] * L];
const f = (n) => +n.toFixed(2);
const curve = `M${P0[0]},${P0[1]} Q${C[0]},${C[1]} ${P2[0]},${P2[1]}`;
const tang = `M${f(a[0])},${f(a[1])} L${f(b[0])},${f(b[1])}`;
const fg = (scale) => `<g transform="translate(54 54) scale(${scale}) translate(-54 -54)">
    <path d="${curve}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="${tang}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="0.9"/>
    <circle cx="${f(pt[0])}" cy="${f(pt[1])}" r="4.6" fill="#fff"/>
  </g>`;
const svg = (shape, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="108" height="108">
  ${shape}
  ${fg(scale)}
</svg>`;
const full = svg('<rect width="108" height="108" fill="#4338CA"/>', 1);
const sq = svg('<rect width="108" height="108" rx="22" fill="#4338CA"/>', 1.45);
const rd = svg('<circle cx="54" cy="54" r="54" fill="#4338CA"/>', 1.3);
fs.writeFileSync(path.join(__dirname, 'icon.svg'), full);

const res = path.join(__dirname, '../android/app/src/main/res');
const vec = `<?xml version="1.0" encoding="utf-8"?>
<!-- Primer plano del icono: curva con su tangente y punto de tangencia (generado por resources/make-icons.cjs). -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:pathData="${curve}"
        android:strokeColor="#FFFFFF"
        android:strokeWidth="5"
        android:strokeLineCap="round" />
    <path
        android:pathData="${tang}"
        android:strokeColor="#FFFFFF"
        android:strokeWidth="2.6"
        android:strokeLineCap="round" />
    <path
        android:pathData="M${f(pt[0] - 4.6)},${f(pt[1])} a4.6,4.6 0 1,0 9.2,0 a4.6,4.6 0 1,0 -9.2,0 z"
        android:fillColor="#FFFFFF" />
</vector>
`;
fs.writeFileSync(path.join(res, 'drawable/ic_launcher_foreground.xml'), vec);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (s, px, out) => {
    await page.setViewportSize({ width: px, height: px });
    await page.setContent(`<html><body style="margin:0;background:transparent">${s.replace('width="108" height="108"', `width="${px}" height="${px}"`)}</body></html>`);
    await page.screenshot({ path: out, omitBackground: true });
  };
  await render(full, 512, path.join(__dirname, 'icon-preview-512.png'));
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [dpi, px] of Object.entries(sizes)) {
    const dir = path.join(res, `mipmap-${dpi}`);
    fs.mkdirSync(dir, { recursive: true });
    await render(sq, px, path.join(dir, 'ic_launcher.png'));
    await render(rd, px, path.join(dir, 'ic_launcher_round.png'));
  }
  await browser.close();
})();
