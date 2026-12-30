import { Character } from '../../kit/Character'; import { BOSS1_CLIPS } from './clips'; import { BOSS1_RIG } from '../art/rigs'; import { boss1Model } from '../art/body1';
export { BOSS1_RIG, BLADE1 } from '../art/rigs'; export { setGlasses, setTension } from '../art/fx';
export function createBoss1() { return new Character(BOSS1_RIG, boss1Model, BOSS1_CLIPS); }
