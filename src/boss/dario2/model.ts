import { Character } from '../../kit/Character'; import { BOSS2_CLIPS } from './clips'; import { BOSS2_RIG } from '../art/rigs'; import { boss2Model } from '../art/body2';
export { BOSS2_RIG, BLADE2 } from '../art/rigs'; export { setGlasses, setTension } from '../art/fx';
export function createBoss2() { return new Character(BOSS2_RIG, boss2Model, BOSS2_CLIPS); }
