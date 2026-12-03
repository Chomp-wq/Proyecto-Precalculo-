// Genera el icono: vector adaptativo + PNG heredados (dos curvas que se cruzan sobre unos ejes).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const res = path.join(__dirname, '../android/app/src/main/res');
const axes = 'M54,26 L54,82 M26,54 L82,54';
const c1 = 'M29,70 C42,30 62,78 79,38';       // senoide cian
const c2 = 'M32,36 C46,86 62,86 78,34';        // parábola magenta
const layers = [[axes, '#8FA0D8', 1.6, 1], [c1, '#38E8FF', 4.2, 1], [c2, '#FF3D9A', 4.2, 1]];
const svgLayers = layers.map(([d, c, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
  + (w > 2 ? `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".28" stroke-width="${w * 2.6}" stroke-linecap="round"/>` : '')).join('\n');
const vec = `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n`
  + layers.map(([d, c, w]) => (w > 2 ? `  <path android:pathData="${d}" android:strokeColor="#47${c.slice(1)}" android:strokeWidth="${w * 2.6}" android:strokeLineCap="round"/>\n` : '')
    + `  <path android:pathData="${d}" android:strokeColor="${c}" android:strokeWidth="${w}" android:strokeLineCap="round"/>\n`).join('') + `</vector>\n`;
fs.writeFileSync(path.join(res, 'drawable/duelo_fg.xml'), vec);
fs.writeFileSync(path.join(res, 'values/ic_launcher_background.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0A1034</color>\n</resources>\n');
for (const n of ['ic_launcher', 'ic_launcher_round'])
  fs.writeFileSync(path.join(res, `mipmap-anydpi-v26/${n}.xml`), `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@drawable/duelo_fg"/>\n</adaptive-icon>\n`);
for (const f of fs.readdirSync(res)) if (f.startsWith('mipmap-') && !f.includes('anydpi')) fs.rmSync(path.join(res, f, 'ic_launcher_foreground.png'), { force: true });
fs.rmSync(path.join(res, 'drawable-v24/ic_launcher_foreground.xml'), { force: true });
fs.rmSync(path.join(res, 'drawable/ic_launcher_background.xml'), { force: true });
const svg = (round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 14 80 80" width="192" height="192"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14205a"/><stop offset="1" stop-color="#050818"/></linearGradient></defs>
<${round ? 'circle cx="54" cy="54" r="40"' : 'rect x="14" y="14" width="80" height="80" rx="16"'} fill="url(#g)"/>${svgLayers}</svg>`;
fs.writeFileSync(path.join(__dirname, 'icono.svg'), svg(false));
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [k, px] of Object.entries(sizes)) for (const [n, round] of [['ic_launcher', false], ['ic_launcher_round', true]]) {
    await pg.setViewportSize({ width: px, height: px });
    await pg.setContent(`<body style="margin:0;background:transparent">${svg(round).replace('width="192" height="192"', `width="${px}" height="${px}"`)}</body>`);
    await pg.screenshot({ path: path.join(res, `mipmap-${k}/${n}.png`), omitBackground: true });
  }
  await b.close();
})();
