/** ASMODEAI, the Seventh Model. createBoss3() + setLook / setGaze / setHeat / setAim / setDissolve, HURT, STRIKE. */
import * as THREE from 'three';
import { Character } from '../../kit/Character'; import type { BuiltRig } from '../../kit/rig';
import { BOSS3_CLIPS } from './clips'; import { BOSS3_RIG } from './rig'; import { eyeMaterial, fleshMaterial, glowMaterial, lensMaterial, newUniforms, pageMaterial } from './mats';
import { armGeo, handGeo, headGeo, mirrorGeo, smallArmGeo, torsoGeo } from './sculpt'; import { armWrap, cage, crown, eyes, glasses, lower, merge, mergeLayer, relics, teeth, wings } from './parts'; import { attachRuntime } from './runtime';
export { BOSS3_RIG }; export { setAim, setDissolve, setGaze, setHeat, setLook, setSpeech } from './runtime'; export { HURT, STRIKE, type HurtDef, type StrikeDef } from './shapes';
type G = THREE.BufferGeometry;
function build(rig: BuiltRig) { const log: string[] = []; let t0 = performance.now(); const T = <A>(n: string, f: () => A): A => { const r = f(), t = performance.now(); log.push(`${n} ${(t - t0) | 0}`); t0 = t; return r; }; const body: G[] = [], glow: G[] = [], both = (g: G) => [g, mirrorGeo(g, rig)];
  body.push(T('head', () => headGeo(rig))); body.push(T('torso', () => torsoGeo(rig))); body.push(...T('arm', () => both(armGeo(rig)))); body.push(...T('hand', () => both(handGeo(rig)))); body.push(...T('small', () => smallArmGeo(rig).flatMap(both)));
  const [c1, g1] = T('crown', () => crown(rig)); const [c2, g2] = T('cage', () => cage(rig)); const [c3, g3] = T('lower', () => lower(rig)); const [aw, ag] = armWrap(rig); body.push(...c1, ...c2, ...c3, ...teeth(rig)); glow.push(...g1, ...g2, ...g3);
  const awm = merge(aw), agm = merge(ag); body.push(...both(awm)); glow.push(...both(agm)); const gl = glasses(rig), ey = eyes(rig), wi = T('wings', () => wings(rig)), re = relics(rig); body.push(...gl.solid, ...both(merge(wi.solid)), ...re.solid);
  const out = { body: merge(body), glow: merge(glow), eyes: ey.eyes, lens: gl.lens, pages: mergeLayer([wi.pages, ...re.pages]) }; T('merge', () => 0); console.debug('boss3 build ms:', log.join(' · '), Object.entries(out).map(([n, g]) => n + ' ' + (g.index!.count / 3 | 0)).join(' ')); return out; }
export function createBoss3() { const u = newUniforms(); return new Character(BOSS3_RIG, rig => { const g = build(rig); return { geometry: g.body, material: fleshMaterial(u), layers: [{ geometry: g.glow, material: glowMaterial(u) }, { geometry: g.eyes, material: eyeMaterial(u) }, { geometry: g.pages, material: pageMaterial(u) }, { geometry: g.lens, material: lensMaterial(u) }],
    setup: c => { c.layers[0].castShadow = c.layers[1].castShadow = c.layers[3].castShadow = false; c.layers[3].renderOrder = 5; attachRuntime(c, u); } }; }, BOSS3_CLIPS, 30); }
