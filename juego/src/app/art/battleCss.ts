/** Estilos de la interfaz de batalla. Viven aquí (no en style.css) para que la batalla sea autónoma. */
const CSS = `
.mrb{--cy:#38e8ff;--mg:#ff3d9a;--or:#ffa534;--ok:#3dffa0;--bad:#ff5470;--line:#24347f;--tx:#e8eeff;--dim:#8fa0d8;
  height:100%;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);color:var(--tx);background:#070b1e;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
.mrb button{font:inherit;color:inherit;cursor:pointer}
.mrb-arena{position:relative;flex:1 1 0;min-height:0;overflow:hidden}
.mrb-cv{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;display:block}
.mrb-hud{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none}
.mrb-score{position:absolute;left:6px;top:4px;display:flex;align-items:center;gap:8px;padding:3px 10px;border-radius:14px;background:rgba(5,8,26,.72);border:1px solid rgba(120,150,255,.35);white-space:nowrap}
.mrb-score .cr{display:flex;gap:2px}
.mrb-score svg{width:16px;height:14px;display:block}
.mrb-score svg path{fill:rgba(255,255,255,.08);stroke:rgba(255,255,255,.3);stroke-width:1.2}
.mrb-score .on path{fill:currentColor;stroke:#fff;filter:drop-shadow(0 0 3px currentColor)}
.mrb-score .c0{color:var(--cy)}.mrb-score .c1{color:var(--mg)}
.mrb-time{font-weight:800;font-size:16px;font-variant-numeric:tabular-nums;min-width:40px;text-align:center;text-shadow:0 0 8px #000}
.mrb-time.warn{color:var(--or)}
.mrb-tag{position:absolute;left:6px;top:34px;padding:2px 10px;border-radius:10px;font-size:11px;font-weight:800;letter-spacing:.3px;background:rgba(255,165,52,.2);border:1px solid var(--or);color:#ffd9a0;white-space:nowrap}
.mrb-tag.hidden{display:none}
.mrb-pausebtn{position:absolute;right:6px;top:4px;width:44px;height:44px;border-radius:12px;border:1.5px solid var(--line);background:rgba(7,11,30,.7);pointer-events:auto;display:flex;gap:5px;align-items:center;justify-content:center;padding:0}
.mrb-pausebtn span{width:5px;height:16px;background:var(--tx);border-radius:2px}
.mrb.duo .mrb-score{top:50%;margin-top:18px;left:8px;transform:none}
.mrb.duo .mrb-score.rot{left:auto;right:8px;margin-top:-52px;transform:rotate(180deg)}
.mrb.duo .mrb-tag{top:50%;margin-top:-8px;left:8px;transform:none}
.mrb.duo .mrb-tag.rot{left:auto;right:8px;margin-top:-6px;transform:rotate(180deg)}
.mrb.duo .mrb-pausebtn{right:auto;left:50%;top:50%;margin:-22px 0 0 -22px}
.mrb-cd{position:absolute;left:0;right:0;top:50%;margin-top:-40px;text-align:center;font-size:76px;font-weight:900;line-height:80px;color:#fff;pointer-events:none;text-shadow:0 0 20px var(--cy),0 0 40px var(--cy)}
.mrb.duo .mrb-cd{margin-top:12px;color:var(--cy)}
.mrb-cd.rot{margin-top:-92px!important;transform:rotate(180deg);color:var(--mg)!important;text-shadow:0 0 20px var(--mg),0 0 40px var(--mg)}
.mrb-cd.hidden,.mrb-pause.hidden{display:none}
.mrb-pause{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(4,7,20,.84);display:flex;align-items:center;justify-content:center;z-index:5}
.mrb-pause .box{width:250px;display:flex;flex-direction:column;gap:10px}
.mrb-pause h2{margin:0 0 6px;text-align:center;font-size:26px}
.mrb-btn{display:block;width:100%;min-height:50px;border-radius:14px;border:1.5px solid var(--cy);background:linear-gradient(180deg,rgba(56,232,255,.22),rgba(56,232,255,.08));font-size:18px;font-weight:700}
.mrb-btn.ghost{border-color:var(--line);background:rgba(20,32,90,.7)}
.mrb-panel{flex:none;background:linear-gradient(180deg,#0c1438,#080d26);padding:6px 8px;border-top:2px solid var(--cy);box-shadow:0 -4px 18px rgba(56,232,255,.16);--ac:var(--cy)}
.mrb-panel.t1{border-top-color:var(--mg);box-shadow:0 -4px 18px rgba(255,61,154,.2);--ac:var(--mg)}
.mrb-panel.rot{transform:rotate(180deg)}
.mrb-erow{position:relative;display:flex;align-items:center;gap:7px}
.mrb-enum{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:15px;background:rgba(0,0,0,.5);border:2px solid var(--ac);box-shadow:0 0 8px var(--ac)}
.mrb-segs{flex:1;display:grid;grid-template-columns:repeat(10,1fr);gap:2px;height:16px}
.mrb-segs b{position:relative;display:block;border-radius:3px;background:rgba(0,0,0,.5);border:1px solid rgba(120,150,255,.35);overflow:hidden}
.mrb-segs b i{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:left;transform:scaleX(0);background:linear-gradient(180deg,#fff9,var(--ac) 45%,var(--ac))}
.mrb-panel.x2 .mrb-segs b{border-color:var(--or)}
.mrb-panel.x2 .mrb-segs{filter:drop-shadow(0 0 4px var(--or))}
.mrb-next{flex:none;display:flex;align-items:center;gap:4px;padding:1px 5px 1px 3px;border-radius:9px;background:rgba(20,32,90,.6);border:1px dashed rgba(143,160,216,.6);position:relative}
.mrb-next small{font-size:9px;color:var(--dim);line-height:1}
.mrb-next img{width:28px;height:28px;display:block;opacity:.9}
.mrb-next em{position:absolute;right:-4px;top:-6px;width:15px;height:15px;border-radius:50%;background:var(--or);color:#1a1000;font:700 10px/15px system-ui;text-align:center;font-style:normal}
.mrb-epop{position:absolute;right:70px;top:-6px;font-weight:900;color:var(--ok);text-shadow:0 0 8px #000;animation:mrbpop .9s ease-out forwards;pointer-events:none}
@keyframes mrbpop{to{transform:translateY(-22px);opacity:0}}
.mrb-hand{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:5px}
.mrb-card{position:relative;border:1.5px solid var(--ac);border-radius:12px;background:rgba(20,32,90,.7);padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:manipulation;transition:transform .12s,opacity .12s}
.mrb-card::after{content:'';position:absolute;left:8px;right:8px;bottom:0;height:3px;border-radius:2px;background:var(--rar,#8fb4ff)}
.mrb-card img{display:block}
.mrb-card .cost{position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:var(--or);color:#1a1000;font-size:12px;font-weight:800;display:grid;place-items:center}
.mrb-card .lv{position:absolute;right:3px;top:3px;font-size:9px;font-weight:800;color:var(--dim)}
.mrb-card .nm{font-size:11px;font-weight:700;white-space:nowrap;margin-bottom:2px}
.mrb-card.sel{transform:translateY(-6px);background:rgba(40,70,160,.9);box-shadow:0 0 14px var(--ac)}
.mrb-card.poor{opacity:.45;filter:saturate(.5)}
.mrb-card.poor .cost{background:#6a5a40}
.mrb-card.poor.sel{opacity:.85}
.mrb-card.shake{animation:mrbshake .25s}
@keyframes mrbshake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.mrb-panel.big .mrb-card{height:82px}.mrb-panel.big .mrb-card img{width:44px;height:44px}
.mrb-panel.compact .mrb-card{height:54px;padding-top:2px}.mrb-panel.compact .mrb-card img{width:30px;height:30px}
.mrb-panel.compact .mrb-card .cost{width:17px;height:17px;font-size:11px}.mrb-panel.compact .mrb-card .nm{font-size:10px;margin-bottom:1px}
.mrb-panel.compact .mrb-segs{height:13px}.mrb-panel.compact .mrb-enum{width:22px;height:22px;font-size:13px}
.mrb-panel.compact .mrb-next img{width:20px;height:20px}.mrb-panel.compact .mrb-next small{display:none}
.mrb-panel.compact .mrb-hand{margin-top:3px}
.mrb-reto{position:relative;margin-top:6px;padding-bottom:2px}
.mrb-panel.compact .mrb-reto{margin-top:4px}
.mrb-q{font-size:15px;font-weight:700;text-align:center;margin-bottom:5px;white-space:nowrap;overflow:hidden}
.mrb-panel.big .mrb-q{white-space:normal;min-height:20px}
.mrb-opts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.mrb-panel.compact .mrb-opts{grid-template-columns:repeat(4,1fr);gap:5px}
.mrb-opt{min-height:46px;border-radius:10px;border:1.5px solid var(--ac);background:rgba(24,38,100,.8);font-size:15px;font-weight:700;padding:2px 4px;touch-action:manipulation;word-break:break-word}
.mrb-panel.compact .mrb-opt{font-size:13px;padding:1px 2px;line-height:1.15;min-height:40px}
.mrb-opt.good{background:rgba(61,255,160,.28);border-color:var(--ok);box-shadow:0 0 12px rgba(61,255,160,.5)}
.mrb-opt.bad{background:rgba(255,84,112,.3);border-color:var(--bad)}
.mrb-opt:disabled{opacity:.4}
.mrb-lock{position:absolute;left:0;right:0;bottom:-3px;height:3px;background:var(--or);transform-origin:left;transform:scaleX(0)}
.mrb-streak{position:absolute;right:0;top:-2px;font-size:10px;color:var(--ok);font-weight:800;pointer-events:none}
`;
let done = false;
export function injectBattleCss() {
  if (done && document.getElementById('mrb-css')) return;
  const s = document.createElement('style'); s.id = 'mrb-css'; s.textContent = CSS; document.head.appendChild(s); done = true;
}
