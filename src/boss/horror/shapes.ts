/** Combat shapes, bone-local offsets in metres (bones have identity rest rotation, so offsets are in rest-pose axes). */
import type { V3 } from '../../kit/rig';
export interface HurtDef { bone: string; offset: V3; r: number; mult: number; part: string }
export interface StrikeDef { bone: string; offset: V3; r: number }
const LR = <T extends { bone: string; offset: V3 }>(d: T[]): T[] => d.flatMap(x => [x, { ...x, bone: x.bone.slice(0, -1) + 'R', offset: [-x.offset[0], x.offset[1], x.offset[2]] as V3 }]);
export const HURT: HurtDef[] = [
  { bone: 'head', offset: [0, .15, .75], r: 1.05, mult: 1.6, part: 'head' }, { bone: 'jaw', offset: [0, -.7, .55], r: .55, mult: 1.6, part: 'head' }, { bone: 'chest', offset: [0, 0, .75], r: 1.15, mult: 1.3, part: 'core' }, { bone: 'chest', offset: [0, .9, .1], r: 1.4, mult: 1, part: 'body' },
  ...LR<HurtDef>([{ bone: 'handL', offset: [0, 0, .55], r: .72, mult: 1, part: 'hand' }, { bone: 'handL', offset: [0, .15, -.15], r: .55, mult: 1, part: 'wrist' }, { bone: 'handL', offset: [0, 0, 1.45], r: .6, mult: 1, part: 'fingers' }, { bone: 'twistL', offset: [0, 0, 0], r: .55, mult: 1, part: 'forearm' }]),
  { bone: 'hips', offset: [0, -.4, 0], r: 1.5, mult: .8, part: 'body' }, { bone: 'root', offset: [0, .8, .2], r: 1.5, mult: .8, part: 'roots' },
];
const palm = (b: string, r = 1): StrikeDef[] => [{ bone: b, offset: [0, 0, .55], r: .95 * r }, { bone: b, offset: [0, 0, 1.6], r: .85 * r }, { bone: b, offset: [0, .1, -.3], r: .6 * r }];
/** spheres that hurt during `hits`. Hazard-only attacks (tendrils, landscape, layoffs, gaze) list what still hurts on contact; gaze's beam starts at the lenses (`head` + [0,.4,1.4]) along head +Z. century: even hits = left hand, odd = right (STRIKE_CENTURY) */
export const STRIKE: Record<string, StrikeDef[]> = {
  slam_l: palm('handL'), slam_r: palm('handR'), doubleslam: [...palm('handL', 1.1), ...palm('handR', 1.1)], rake: [...palm('handL', 1), { bone: 'handL', offset: [0, .3, .2], r: 1 }, { bone: 'twistL', offset: [0, 0, 0], r: .8 }],
  lunge: [{ bone: 'head', offset: [0, 0, 1.0], r: 1.25 }, { bone: 'jaw', offset: [0, -.6, .6], r: .9 }], century: [...palm('handL'), ...palm('handR')], sycophant: [{ bone: 'handR', offset: [0, -.3, .9], r: 1.25 }], tendrils: [], gaze: [], landscape: [], layoffs: [],
};
export const STRIKE_CENTURY = { even: palm('handL'), odd: palm('handR') };
