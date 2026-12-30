/** Which bones hit and which bones can be hit, per form. */
import * as THREE from 'three'; import type { Phase } from '../../core/types'; import type { Character } from '../../kit/Character'; import { BLADE1, BLADE2, type BladeSeg } from '../art/rigs'; import * as horror from '../horror/model'; import { HIT_SEG1 } from '../dario1/clips'; import { HIT_PART2 } from '../dario2/clips'; import { STRIKE_CENTURY } from '../horror/shapes'; import { seg, type Strike } from './strike'; import type { Body, HurtDef } from './core';
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const h = (bone: string, r: number, part: string, off = v(), mult = 1, weak = false): HurtDef => ({ bone, r, part, off, mult, weak });
const glaive = (B: BladeSeg): Strike[] => { const a = [B.baseOffset[0], B.base + B.baseOffset[1], B.baseOffset[2]], b = [B.tipOffset[0], B.tip + B.tipOffset[1], B.tipOffset[2]]; return [seg('weaponR', a, b, .1, 'blade')]; };
/** trail line: the edge is z = a·e^(ky), so start 45% up, where the curve has left the shaft and the chord hugs the edge */
const blade = (B: BladeSeg) => { const t = .45, z = B.baseOffset[2] * Math.pow(B.tipOffset[2] / B.baseOffset[2], t); return { bone: 'weaponR', a: v(0, B.base + (B.tip - B.base) * t, z), b: v(...B.tipOffset).add(v(0, B.tip)) }; };
const man = (s: number): HurtDef[] => [h('head', .19 * s, 'head', v(0, .1 * s, .02 * s)), h('chest', .25 * s, 'chest', v(0, .06 * s, 0)), h('spine', .22 * s, 'belly'), h('hips', .22 * s, 'hips'), h('shinL', .13 * s, 'legL'), h('shinR', .13 * s, 'legR'), h('footL', .11 * s, 'legL', v(0, .12 * s, 0)), h('footR', .11 * s, 'legR', v(0, .12 * s, 0))];
export function makeBodies(c1: Character, c2: Character, c3: Character): Record<Phase, Body> {
  const s1 = glaive(BLADE1); for (const id in HIT_SEG1) s1.push(seg('weaponR', [0, HIT_SEG1[id][0], 0], [0, HIT_SEG1[id][1], 0], .12, 'seg:' + id));
  const s2 = glaive(BLADE2); for (const S of ['L', 'R']) { const x = S === 'L' ? 1 : -1; for (const k of ['A', 'B']) s2.push(seg(`wing${k}${S}_1`, [0, 0, 0], [.85 * x, .1, -.05], .16, 'wings'), seg(`wing${k}${S}_2`, [0, 0, 0], [.95 * x, k === 'A' ? .25 : 0, -.05], .18, 'wings')); for (const n of ['hand', 'hand2']) s2.push(seg(n + S, [0, 0, 0], [.1 * x, -.22, .01], .2, n + S)); }
  return { 1: { char: c1, strikes: s1, hurt: man(2.5 / 1.8), blade: blade(BLADE1), lock: 'chest' }, 2: { char: c2, strikes: s2, hurt: man(3.1 / 1.8), blade: blade(BLADE2), lock: 'chest' }, 3: { char: c3, strikes: strikes3(), hurt: hurt3(), lock: 'chest' } };
}
// ── horror ──
/** head and wrists/hands are the weak spots: 1.6x only while an attack leaves them exposed, except the head, which has to be earned by reach alone */
const hurt3 = (): HurtDef[] => horror.HURT.map(e => ({ bone: e.bone, off: v(...e.offset), r: e.r, mult: e.mult, part: e.part, weak: /hand|wrist|fingers/.test(e.part) }));
/** tags are attack ids, so every clip only hurts with the parts its author listed */
function strikes3(): Strike[] { const o: Strike[] = [], add = (tag: string, l: { bone: string; offset: [number, number, number]; r: number }[]) => { for (const e of l) o.push(seg(e.bone, e.offset, e.offset, e.r, tag)); }; for (const id in horror.STRIKE) if (id !== 'century') add('at:' + id, horror.STRIKE[id]); add('at:century0', STRIKE_CENTURY.even as any); add('at:century1', STRIKE_CENTURY.odd as any); return o; }
/** which strikes are live in window i */
export function strikeTag(p: Phase, id: string, i: number): RegExp { if (p === 1) return HIT_SEG1[id] ? new RegExp(`^seg:${id}$`) : /^blade$/; if (p === 2) { const l = HIT_PART2[id]; return new RegExp(`^${l ? l[Math.min(i, l.length - 1)] : 'blade'}$`); } return new RegExp(`^at:${id}${id === 'century' ? i % 2 : ''}$`); }
