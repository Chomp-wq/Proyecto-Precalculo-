import { CARDS, MAX_LEVEL, type CardDef, type CardId } from '../../core/cards';
import { RARITY_LABEL, RARITY_TINT } from '../../meta/rarity';
import { statMult } from '../../meta/levels';
import { sfx } from '../audio';
import { btn, h, icon } from './common';

const TGT = { tierra: 'Tierra', todo: 'Tierra y aire', estructuras: 'Solo estructuras' } as const;
const r0 = (n: number) => Math.round(n);
/** Número sin ceros inútiles: 12.5, 30, 0.8. */
const num = (n: number) => String(Math.round(n * 10) / 10);

/** Chips de estadísticas de una carta a cierto nivel (resumen corto). */
export function statChips(id: CardId, level: number, vs?: number): string[] {
  const d = CARDS[id], m = statMult(id, level), m2 = vs ? statMult(id, vs) : 0;
  const up = (v: number) => (vs ? `${r0(v * m)} → ${r0(v * m2)}` : `${r0(v * m)}`);
  const out: string[] = [];
  if (d.kind === 'hechizo') {
    const sp = d.spell;
    if (d.dmg > 0) out.push(`Daño ${up(d.dmg)}`);
    if (sp && sp.sdmg > 0) out.push(`Daño en el tiempo ${up(sp.sdmg)}`);
    out.push(`Radio ${d.splash}`, 'Cualquier punto');
    if (sp) out.push(`Dura ${sp.dur} s`);
    return out;
  }
  if (d.hp > 0) out.push(`Vida ${d.count > 1 ? d.count + '×' : ''}${up(d.hp)}`);
  if (d.dmg > 0) out.push(`Daño ${up(d.dmg)}`);
  if (d.kind === 'edificio' && d.life) out.push(`Dura ${d.life} s`);
  if (d.speed > 0) out.push(`Vel. ${d.speed}`);
  if (d.range > 0) out.push(`Alcance ${d.range}`);
  if (d.dmg > 0) out.push(TGT[d.hits]);
  if (d.air) out.push('Aérea');
  out.push(`Costo ${d.cost}`, RARITY_LABEL[d.rarity]);
  return out;
}

/** Tipo de carta en palabras. */
export function cardTypeLabel(d: CardDef): string {
  if (d.kind === 'hechizo') return 'Hechizo';
  if (d.kind === 'edificio') return 'Edificio';
  if (d.kind === 'muro') return 'Muro';
  return d.air ? 'Unidad aérea' : 'Unidad terrestre';
}
/** Velocidad en palabras, con su número. */
export function speedLabel(speed: number): string {
  const w = speed <= 26 ? 'Lenta' : speed <= 40 ? 'Media' : speed <= 60 ? 'Rápida' : 'Muy rápida';
  return `${w} (${speed})`;
}
const MELEE_MAX = 16;

export interface StatRow { label: string; value: string }

/**
 * Filas de estadísticas de la ficha a un nivel. Con `next` (nivel siguiente) cada valor que cambia
 * con el nivel se muestra como «actual → siguiente».
 */
export function statRows(id: CardId, level: number, next?: number): StatRow[] {
  const d = CARDS[id], m = statMult(id, level), m2 = next ? statMult(id, next) : m;
  /** Valor escalado por nivel, con flecha si hay nivel siguiente. */
  const up = (v: number, f: (n: number) => string = (n) => String(r0(n))) => (next ? `${f(v * m)} → ${f(v * m2)}` : f(v * m));
  /** Valor al nivel actual (para los textos de habilidad). */
  const cur = (v: number) => String(r0(v * m));
  const rows: StatRow[] = [];
  const add = (label: string, value: string) => rows.push({ label, value });

  if (d.kind === 'hechizo') {
    const sp = d.spell!;
    if (d.dmg > 0) add(sp.fx === 'dano' ? 'Daño a unidades' : 'Daño', up(d.dmg));
    if (sp.sdmg > 0) add('Daño a estructuras', up(sp.sdmg));
    add('Objetivos', sp.fx === 'dano' ? 'Tierra, aire y estructuras' : sp.fx === 'acelerar' ? 'Tus unidades' : sp.fx === 'empujar' ? 'Enemigos, tierra y aire' : 'Unidades enemigas');
    add('Radio de área', String(d.splash));
    if (sp.fx === 'frenar' || sp.fx === 'acelerar') add('Duración', `${num(sp.dur)} s`);
    add('Tiempo de despliegue', `${num(sp.delay)} s`);
    if (sp.fx === 'frenar') add('Habilidad', `Velocidad y ataque de los enemigos al ${r0(sp.factor * 100)} % (−${r0((1 - sp.factor) * 100)} %) durante ${num(sp.dur)} s.`);
    if (sp.fx === 'acelerar') add('Habilidad', `Tus unidades se mueven y atacan ×${num(sp.factor)} durante ${num(sp.dur)} s.`);
    if (sp.fx === 'empujar') add('Habilidad', `Empuja ${sp.push} unidades hacia atrás a cada enemigo del área y le hace ${cur(d.dmg)} de daño.`);
    if (sp.fx === 'dano') add('Habilidad', `Cae tras ${num(sp.delay)} s: ${cur(d.dmg)} de daño a unidades y ${cur(sp.sdmg)} a estructuras.`);
    return rows;
  }

  if (d.hp > 0) add('Vida', d.count > 1 ? `${d.count} × ${up(d.hp)}` : up(d.hp));
  if (d.dmg > 0) {
    add('Daño', up(d.dmg));
    // daño por segundo = daño ÷ intervalo entre ataques
    add('Daño por segundo', up(d.dmg / d.interval, num));
  }
  if (d.speed > 0) add('Velocidad', speedLabel(d.speed));
  if (d.dmg > 0 && d.range > 0) add('Alcance', d.range <= MELEE_MAX ? 'Cuerpo a cuerpo' : String(d.range));
  if (d.dmg > 0) add('Objetivos', TGT[d.hits]);
  if (d.count > 0) add('Cantidad', String(d.count));
  if (d.splash > 0) add('Radio de área', String(d.splash));
  if (d.life) add('Duración', `${num(d.life)} s`);

  if (d.dmgCap) add('Habilidad', `Ningún golpe le quita más de ${cur(d.dmgCap)} de vida.`);
  if (d.reflect) add('Habilidad', `Devuelve ${r0(d.reflect * 100)} % del daño de los golpes cuerpo a cuerpo.`);
  if (d.grow) add('Habilidad', 'Cada 4 s duplica su vida y su tamaño (hasta 3 veces) y su daño sube un 50 % por etapa.');
  if (d.charge) add('Habilidad', `Acelera mientras avanza en línea recta y su primer golpe pega doble (${cur(d.dmg * 2)}).`);
  if (d.deathSpawn) add('Habilidad', `Al caer libera ${d.deathSpawn.n} ${CARDS[d.deathSpawn.card].nombre}.`);
  if (d.spawns) add('Habilidad', `Suelta 1 ${CARDS[d.spawns.card].nombre} cada ${num(d.spawns.every)} s (unos ${Math.floor((d.life ?? 0) / d.spawns.every)} en total).`);
  if (d.kind === 'edificio') add('Habilidad', 'Se desgasta con el tiempo: su vida baja hasta que desaparece.');
  return rows;
}

// ---------- hoja de información ----------
export interface SheetAction { label: string; kind?: 'primary' | 'ghost' | 'magenta' | 'disabled'; run: (sheet: SheetHandle) => void }
export interface SheetOpts {
  /** Nivel al que se muestran las estadísticas. */
  level: number;
  /** Nivel siguiente: si existe, se muestra «actual → siguiente». */
  next?: number;
  /** Carta bloqueada: se atenúa el icono y se muestra este aviso. */
  locked?: string;
  /** Texto o nodo extra entre las estadísticas y los botones (p. ej. costo de la mejora). */
  extra?: string | HTMLElement;
  actions: SheetAction[];
  onClose?: () => void;
}
export interface SheetHandle { close(): void; refresh(): void }

let current: SheetHandle | null = null;
/** Cierra la ficha abierta (si hay); devuelve si había una. Lo usa el botón «atrás» del teléfono. */
export function closeCardSheet(): boolean { if (!current) return false; current.close(); return true; }

/** Abre la ficha de una carta. `opts` puede ser una función para recalcular al refrescar (p. ej. tras mejorar). */
export function openCardSheet(id: CardId, optsIn: SheetOpts | (() => SheetOpts), host: HTMLElement = document.body): SheetHandle {
  closeCardSheet();
  const get = typeof optsIn === 'function' ? optsIn : () => optsIn;
  const ov = h('div', 'overlay');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', `Ficha de ${CARDS[id].nombre}`);
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handle.close(); };
  const handle: SheetHandle = {
    close() {
      if (current !== handle) return;
      current = null; document.removeEventListener('keydown', onKey); ov.remove(); get().onClose?.();
    },
    refresh() { draw(); },
  };
  const draw = () => {
    const o = get(), d = CARDS[id];
    const rows = statRows(id, o.level, o.next);
    const box = h('div', 'sheet');
    box.style.setProperty('--rar', RARITY_TINT[d.rarity]);
    box.innerHTML = `
      <div class="shead"><div class="sic">${icon(id, 72, o.locked ? '#7f8fd0' : '#38e8ff')}<b>${d.cost}</b></div>
        <div class="shinfo"><h3>${d.nombre}</h3>
          <div class="smeta"><span class="rar">${RARITY_LABEL[d.rarity]}</span><span class="slv">Nivel ${o.level}${o.level >= MAX_LEVEL ? ' (máx.)' : ''}</span></div>
          <div class="smeta"><span class="stype">${cardTypeLabel(d)}</span><span class="scost">Energía ${d.cost}</span></div></div></div>
      <p class="desc">${d.desc}</p>
      <div class="rol">${d.rol}</div>
      <dl class="stats">${rows.map((r) => `<div class="${r.label === 'Habilidad' ? 'ab' : ''}"><dt>${r.label}</dt><dd>${r.value}</dd></div>`).join('')}</dl>
      <div class="mathbox"><h4>Idea matemática</h4><code>${d.formula}</code><p class="idea">${d.idea}</p></div>`;
    if (o.locked) box.append(h('p', 'lockmsg', o.locked));
    if (o.extra) box.append(typeof o.extra === 'string' ? h('div', 'sextra', o.extra) : o.extra);
    const acts = h('div', 'sacts');
    for (const a of o.actions) {
      const b = btn(a.label, a.kind ?? 'ghost', () => a.run(handle));
      if (a.kind === 'disabled') b.setAttribute('aria-disabled', 'true');
      acts.append(b);
    }
    acts.append(btn('Cerrar', 'ghost', () => handle.close()));
    box.append(acts);
    ov.innerHTML = ''; ov.append(box);
  };
  ov.addEventListener('click', (e) => { if (e.target === ov) { sfx('ui'); handle.close(); } });
  document.addEventListener('keydown', onKey);
  draw();
  host.append(ov);
  current = handle;
  return handle;
}
