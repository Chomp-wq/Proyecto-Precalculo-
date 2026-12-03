import type { Rarity } from '../core/cards';

/** Nombre y color de borde de cada rareza (la interfaz las usa en colección y fichas). */
export const RARITIES: Rarity[] = ['comun', 'especial', 'epica', 'legendaria'];
export const RARITY_LABEL: Record<Rarity, string> = { comun: 'Común', especial: 'Especial', epica: 'Épica', legendaria: 'Legendaria' };
export const RARITY_TINT: Record<Rarity, string> = { comun: '#8fb4ff', especial: '#3dffa0', epica: '#d46bff', legendaria: '#ffc23d' };
