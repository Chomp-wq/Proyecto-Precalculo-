const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const res = path.join(__dirname, '../android/app/src/main/res');
const P = [[30, 62], [42, 34], [62, 80], [78, 46]];
const bez = (t) => [0, 1].map((i) => (1-t)**3*P[0][i] + 3*(1-t)**2*t*P[1][i] + 3*(1-t)*t*t*P[2][i] + t**3*P[3][i]);
const d = `M${P[0]} C${P[1]} ${P[2]} ${P[3]}`;
const star = (cx, cy, r) => { let s = ''; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, a = -Math.PI/2 + i*Math.PI/5; s += `${i ? 'L' : 'M'}${(cx+Math.cos(a)*rr).toFixed(2)},${(cy+Math.sin(a)*rr).toFixed(2)} `; } return s + 'Z'; };
const stars = [0.2, 0.5, 0.8].map(bez).map(([x, y]) => star(x, y, 7));
const fg = `
  <path d="${d}" fill="none" stroke="#6644E1FF" stroke-width="9" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="#4DE1FF" stroke-width="4" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>
  ${stars.map((s) => `<path d="${s}" fill="#FFE27A" stroke="#FFFFFF" stroke-width="0.8"/>`).join('\n  ')}`;
// vector adaptativo
const vfg = `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
  <path android:pathData="${d}" android:strokeColor="#664DE1FF" android:strokeWidth="9" android:strokeLineCap="round"/>
  <path android:pathData="${d}" android:strokeColor="#4DE1FF" android:strokeWidth="4" android:strokeLineCap="round"/>
  <path android:pathData="${d}" android:strokeColor="#FFFFFF" android:strokeWidth="1.4" android:strokeLineCap="round"/>
${stars.map((s) => `  <path android:pathData="${s}" android:fillColor="#FFE27A" android:strokeColor="#FFFFFF" android:strokeWidth="0.8"/>`).join('\n')}
</vector>`;
fs.writeFileSync(path.join(res, 'drawable/trazo_fg.xml'), vfg);
fs.writeFileSync(path.join(res, 'values/ic_launcher_background.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0A1034</color>\n</resources>\n');
for (const n of ['ic_launcher', 'ic_launcher_round'])
  fs.writeFileSync(path.join(res, `mipmap-anydpi-v26/${n}.xml`), `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@drawable/trazo_fg"/>\n</adaptive-icon>\n`);
for (const f of fs.readdirSync(res)) if (f.startsWith('mipmap-') && !f.includes('anydpi')) fs.rmSync(path.join(res, f, 'ic_launcher_foreground.png'), { force: true });
const fgv24 = path.join(res, 'drawable-v24/ic_launcher_foreground.xml'); fs.rmSync(fgv24, { force: true });
fs.rmSync(path.join(res, 'drawable/ic_launcher_background.xml'), { force: true });
const svg = (round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 14 80 80" width="192" height="192"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101a4a"/><stop offset="1" stop-color="#050818"/></linearGradient></defs>
<${round ? 'circle cx="54" cy="54" r="40"' : 'rect x="14" y="14" width="80" height="80" rx="16"'} fill="url(#g)"/>${fg}</svg>`;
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
