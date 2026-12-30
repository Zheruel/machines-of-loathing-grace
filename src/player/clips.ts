/** Every player clip. Poses live in ./anim, one file per family; this is the public surface gameplay reads. */
import type { ClipSet } from '../kit/rig';
import { LOCOMOTION } from './anim/locomotion'; import { ATTACKS } from './anim/attacks'; import { REACTIONS } from './anim/reactions'; import { STORY } from './anim/story';
export { LOCO } from './anim/locomotion';
export const PLAYER_CLIPS: ClipSet = { ...LOCOMOTION, ...ATTACKS, ...REACTIONS, ...STORY };
