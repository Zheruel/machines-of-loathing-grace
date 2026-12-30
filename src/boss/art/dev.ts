/** dev page factories (dev/dario.html) */
import { Character } from '../../kit/Character'; import { BOSS1_RIG, BOSS2_RIG } from './rigs'; import { boss1Model } from './body1'; import { boss2Model } from './body2'; import { BOSS2_CLIPS } from '../dario2/clips'; import { BOSS1_CLIPS } from '../dario1/clips';
export const mk1 = () => new Character(BOSS1_RIG, boss1Model, BOSS1_CLIPS);
export const mk2 = () => new Character(BOSS2_RIG, boss2Model, BOSS2_CLIPS);
