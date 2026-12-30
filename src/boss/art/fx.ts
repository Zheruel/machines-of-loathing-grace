import type { Character } from '../../kit/Character';
/** Runtime look knobs, stored per character. uGlass: lens glow. uTension: gold light through cracks. */
export interface DarioLook { uGlass: { value: number }; uTension: { value: number } }
const looks = new WeakMap<Character, DarioLook>();
export const registerLook = (c: Character, l: DarioLook) => { looks.set(c, l); };
/** 0 = clear lenses, 1 = blazing white */
export function setGlasses(c: Character, v: number) { const l = looks.get(c); if (l) l.uGlass.value = v; }
/** 0 = calm, 1 = light pouring out of the cracks */
export function setTension(c: Character, v: number) { const l = looks.get(c); if (l) l.uTension.value = v; }
