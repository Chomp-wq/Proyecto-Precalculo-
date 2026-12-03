import { CARDS, type CardId } from '../../core/cards';
import { RARITY_LABEL } from '../../meta/rarity';
import { statMult } from '../../meta/levels';

const TGT = { tierra: 'Golpea tierra', todo: 'Tierra y aire', estructuras: 'Solo estructuras' } as const;
const r0 = (n: number) => Math.round(n);

/** Chips de estadísticas de una carta a cierto nivel. */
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
