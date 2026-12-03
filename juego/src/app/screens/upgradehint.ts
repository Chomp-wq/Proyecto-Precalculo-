import { CARD_IDS } from '../../core/cards';
import { canUpgrade } from '../../meta/progress';
import { unlockedOf } from '../../meta/profile';
import { save } from '../storage';

/** ¿Hay alguna carta que ya se pueda mejorar? */
export const canUpgradeAny = (): boolean => { const un = unlockedOf(save); return CARD_IDS.some((id) => canUpgrade(save, id, un).ok); };
