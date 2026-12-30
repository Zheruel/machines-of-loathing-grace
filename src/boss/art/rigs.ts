/** Both Dario rigs. Bone names/positions are documented in docs/RIG_BOSS.md. Do not move bones the animator uses. */
import { humanoid, type BoneDef, type RigDef, type V3 } from '../../kit/rig';
import { skirtBones, sleeveBones, stoleBones } from './robe'; import { LOOSE, loosePath } from './head';

/** Distances along weapon-local +Y from the grip (weaponR). Offsets are weapon-local vectors added on top. */
export interface BladeSeg { base: number; tip: number; baseOffset: V3; tipOffset: V3; butt: number }
export const BLADE1: BladeSeg = { base: .75, tip: 2.05, baseOffset: [0, 0, .03], tipOffset: [0, 0, .62], butt: -.9 };
export const BLADE2: BladeSeg = { base: .92, tip: 2.52, baseOffset: [0, 0, .04], tipOffset: [0, 0, .78], butt: -1.1 };

const H1 = { height: 2.5, legLen: 1.08, armLen: 1.12 }, H2 = { height: 3.1, legLen: 1.08, armLen: 1.12 };
const sides = [['L', 1], ['R', -1]] as const;
/** face + finger joints shared by both forms. s = height/1.8 */
function detail(def: RigDef, s: number): BoneDef[] {
  const R = (n: string) => def.bones.find(b => b.name === n)!.pos, h = R('head'), o: BoneDef[] = [];
  const f = (x: number, y: number, z: number): V3 => [h[0] + x * s, h[1] + y * s, h[2] + z * s];
  o.push({ name: 'glasses', parent: 'head', pos: f(0, .098, .105) });
  for (const [S, x] of sides) {
    o.push({ name: 'eye' + S, parent: 'head', pos: f(.034 * x, .098, .066) }, { name: 'lid' + S, parent: 'head', pos: f(.034 * x, .098, .066) }, { name: 'brow' + S, parent: 'head', pos: f(.036 * x, .128, .085) });
    const g = R('fing' + S), d: V3 = [.574 * x, -.819, 0], at = (l: number, z: number): V3 => [g[0] + d[0] * l * s, g[1] + d[1] * l * s, g[2] + z * s];
    o.push({ name: 'tip' + S, parent: 'fing' + S, pos: at(.045, -.008) }, { name: 'index' + S, parent: 'fing' + S, pos: at(0, .027) }, { name: 'indexTip' + S, parent: 'index' + S, pos: at(.043, .029) });
  }
  return o;
}
const S1 = 2.5 / 1.8, S2 = 3.1 / 1.8;
/** spring chains; safe to extend, never keyed by clips */
function soft(def: RigDef, s: number, sleeves: boolean): BoneDef[] { const R = (n: string): V3 => def.bones.find(b => b.name === n)!.pos.map(v => v / s) as V3, h = R('head'); return [...skirtBones(s), ...stoleBones(s), ...(sleeves ? sleeveBones(s, R) : []), ...LOOSE.flatMap((_, i) => [0, 1].map(l => { const p = loosePath(i, l * .5); return { name: `curl${i}_${l}`, parent: l ? `curl${i}_0` : 'head', pos: [(h[0] + p[0]) * s, (h[1] + p[1]) * s, (h[2] + p[2]) * s] as V3 }; }))]; }
const rig1 = humanoid(H1); rig1.bones.push(...detail(rig1, S1)); rig1.bones.push(...soft(rig1, S1, true));
export const BOSS1_RIG: RigDef = rig1;

const rig2 = humanoid(H2); rig2.bones.push(...detail(rig2, S2));
{ // second arms: same rest direction as the main arms, so every hand/finger rotation reads identically
  const Y = (y: number) => (y + .94 * .08) * S2, u = .285, f = .265, sn = .574, cs = .819;
  for (const [S, x] of sides) {
    const sx = .15, sy = 1.30, z = .035, P = (l: number, dz = 0): V3 => [(sx + l * sn) * x * S2, Y(sy - l * cs), (z + dz) * S2];
    const w = u + f, g = w + .0913;
    rig2.bones.push(
      { name: 'clav2' + S, parent: 'chest', pos: [.05 * x * S2, Y(1.31), .02 * S2] }, { name: 'arm2' + S, parent: 'clav2' + S, pos: P(0) }, { name: 'fore2' + S, parent: 'arm2' + S, pos: P(u, -.005) }, { name: 'hand2' + S, parent: 'fore2' + S, pos: P(w, .01) },
      { name: 'fing2' + S, parent: 'hand2' + S, pos: P(g, .015) }, { name: 'tip2' + S, parent: 'fing2' + S, pos: P(g + .045, .007) }, { name: 'index2' + S, parent: 'fing2' + S, pos: P(g, .042) }, { name: 'indexTip2' + S, parent: 'index2' + S, pos: P(g + .043, .044) },
      { name: 'thumb2' + S, parent: 'hand2' + S, pos: P(w + .031, .04) });
    rig2.ik['hand2' + S] = { root: 'arm2' + S, mid: 'fore2' + S, end: 'hand2' + S, pole: [.7 * x, -.7, -.5] };
    const W: Record<string, V3[]> = { A: [[.10, 2.62, -.20], [.62, 3.15, -.42], [1.45, 3.45, -.48]], B: [[.11, 2.42, -.21], [.85, 2.60, -.45], [1.70, 2.55, -.52]], C: [[.10, 2.20, -.20], [.65, 1.95, -.42], [1.25, 1.45, -.50]] };
    for (const k in W) W[k].forEach((p, i) => rig2.bones.push({ name: `wing${k}${S}_${i}`, parent: i ? `wing${k}${S}_${i - 1}` : 'chest', pos: [p[0] * x, p[1], p[2]] }));
  }
  const h = rig2.bones.find(b => b.name === 'head')!.pos; rig2.bones.push({ name: 'halo', parent: 'head', pos: [0, h[1] + .13 * S2, h[2] - .19 * S2] });
}
rig2.bones.push(...soft(rig2, S2, false));
export const BOSS2_RIG: RigDef = rig2;
