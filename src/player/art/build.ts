/** Assembles the Red Teamer. */
import * as THREE from 'three'; import { Character } from '../../kit/Character'; import { humanoid } from '../../kit/rig'; import { PLAYER_CLIPS } from '../clips';
import { flipX, join, NOTRIM, trim } from './util'; import { lightPlayer, playerMaterials, type PlayerMats } from './material'; import { boots, fist, forearms, legs, mask, torso } from './body'; import { cords, EXTRA, hood, mantle, TAILS, tails, TL, TM } from './cloth'; import { belts, plates, slit, weapon } from './gear';
export const PLAYER_RIG = humanoid({ height: 1.8, extra: EXTRA });
/** usable cutting part of the weapon, metres along weaponR local +Y */
export const BLADE = { base: .1, tip: 1.02 };
export function createPlayer(): Character {
  const mats = playerMaterials();
  const c = new Character(PLAYER_RIG, rig => {
    const T: [string, number][] = []; const tm = <X>(n: string, f: () => X) => { const t = performance.now(), r = f(); T.push([n, performance.now() - t]); return r; };
    const b = tm('belts', () => belts(rig)), w = tm('weapon', () => weapon(rig)), h = tm('fist', () => trimmed(fist(rig))), bt = tm('boots', () => boots(rig));
    const parts: [string, THREE.BufferGeometry[]][] = [['torso', [tm('torso', () => torso(rig)), ...forearms(rig)]], ['legs', [tm('legs', () => trimmed(legs(rig)))]], ['boots', [bt, flipX(bt, rig)]], ['hands', [flipX(h, rig)]], ['mask', tm('mask', () => mask(rig))], ['plates', tm('plates', () => plates(rig))], ['belts', b.solid], ['cords', tm('cords', () => cords(rig))], ['weapon', w.solid]];
    const coat: [string, THREE.BufferGeometry[]][] = [['tails', tm('tails', () => tails(rig))], ['hood', [tm('hood', () => hood(rig))]], ['mantle', [tm('mantle', () => mantle(rig))]]];
    if (typeof location !== 'undefined' && location.search.includes('stats')) console.log('tris', [...parts, ...coat].map(([n, g]) => n + ':' + (g.reduce((a, q) => a + q.index!.count / 3, 0) | 0)).join(' '), '| ms', T.map(([n, t]) => n + ':' + (t | 0)).join(' '));
    return { geometry: join(parts.flatMap(p => p[1])), material: mats.main, layers: [{ geometry: join(coat.flatMap(p => p[1])), material: mats.coat }, { geometry: join([...b.glow, ...w.glow, slit(rig)]), material: mats.glow }, { geometry: join([h]), material: mats.main }, { geometry: join([tm('hand2', () => trimmed(fist(rig, true)))]), material: mats.main }], setup };
  }, PLAYER_CLIPS, 60);
  return c;
}
const trimmed = (g: THREE.BufferGeometry) => g.attributes.aTrim ? g : trim(g, NOTRIM);
function setup(c: Character) {
  const s = c.springs, names = (p: string, m: number, L: number) => Array.from({ length: L }, (_, l) => `${p}${m}_${l}`);
  for (const S of ['L', 'R']) { s.collide('thigh' + S, 'shin' + S, .098); s.collide('shin' + S, 'foot' + S, .108); s.colliders.push({ bone: 'shin' + S, a: new THREE.Vector3(0, .01, .012), b: new THREE.Vector3(0, .012, .022), r: .118 }, { bone: 'foot' + S, a: new THREE.Vector3(0, .02, -.03), b: new THREE.Vector3(0, -.05, .09), r: .122 }); } s.collide('hips', 'spine', .125); s.colliders.push({ bone: 'hips', a: new THREE.Vector3(0, 0, -.03), b: new THREE.Vector3(0, -.42, -.105), r: .125 }); s.collide('spine', 'chest', .100); s.collide('chest', 'neck', .110);
  for (const t of TAILS) for (let m = 0; m < TM; m++) s.chain(names(t.id, m, TL), { stiffness: .075, drag: .22, gravity: 13, radius: .035, wind: 1 });
  s.chain(names('tip', 0, 4), { stiffness: .24, drag: .2, gravity: 3, radius: .02 }); for (let m = 0; m < 2; m++) s.chain(names('cord', m, 7), { stiffness: .05, drag: .12, gravity: 17, radius: .058, wind: 1.3 }); s.chain(names('tassel', 0, 4), { stiffness: .006, drag: .07, gravity: 9, radius: .01 });
  // the mixer skips constant tracks, so spring bones must be put back to rest before each simulation step
  const own = c.rig.bones.filter(b => /^(tl|tr|tip|cord|tassel)\d_/.test(b.name)); // The coat gets a lead from the legs: chains on the side a thigh swings toward ride along with it.
  const lead: { b: THREE.Bone; leg: THREE.Bone; x: number; z: number }[] = []; for (const t of TAILS) for (let m = 0; m < TM; m++) { const th = THREE.MathUtils.degToRad(t.a0 + (t.a1 - t.a0) * m / (TM - 1)); lead.push({ b: c.rig.by[`${t.id}${m}_0`], leg: c.rig.by[t.id === 'tl' ? 'thighL' : 'thighR'], x: Math.sin(th), z: Math.cos(th) }); }
  const I = new THREE.Quaternion(); c.onUpdate.push(() => { for (const b of own) b.quaternion.identity(); for (const l of lead) { const q = l.leg.quaternion, dx = 2 * (q.w * q.z - q.x * q.y), dz = -2 * (q.y * q.z + q.w * q.x), h = Math.hypot(dx, dz); if (h > .02) l.b.quaternion.slerpQuaternions(I, q, .92 * Math.sqrt(Math.max(0, (dx * l.x + dz * l.z) / h))); } });
  // Cloth is carried along with part of the body's own travel and turn. Without it a lunge or a whip-turn leaves the coat behind, over the legs, and winds the cords round him.
  const J = (s as any).js as { b: THREE.Bone; cur: THREE.Vector3; prev: THREE.Vector3 }[], carry = ([['hips', /^t[lr]\d_/, .68, .6], ['chest', /^cord\d_/, .72, .92]] as [string, RegExp, number, number][]).map(([bone, re, move, turn]) => ({ bone: c.rig.by[bone], js: J.filter(j => re.test(j.b.name)), move, turn, x: 0, y: 0, z: 0, yaw: 0, on: false }));
  c.onUpdate.push(() => { for (const k of carry) { const e = k.bone.matrixWorld.elements, x = e[12], y = e[13], z = e[14], yaw = Math.atan2(e[8], e[10]); if (k.on) { const dx = x - k.x, dy = y - k.y, dz = z - k.z; let a = yaw - k.yaw; a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
      if (dx * dx + dz * dz < 1) { const cs = Math.cos(a * k.turn), sn = Math.sin(a * k.turn); for (const j of k.js) for (const p of [j.cur, j.prev]) { const rx = p.x - k.x, rz = p.z - k.z; p.x = k.x + cs * rx + sn * rz + dx * k.move; p.z = k.z - sn * rx + cs * rz + dz * k.move; p.y += dy * k.move; } }
      // and it never stands up past the belt: heavy wool, not silk (only while he is upright)
      if (k === carry[0] && e[5] > .6) for (const j of k.js) { const top = y - .10 * (j.b.name.charCodeAt(4) - 47), over = j.cur.y - top; if (over > 0) { j.cur.y -= over * .5; j.prev.y -= over * .5; } } } k.x = x; k.y = y; k.z = z; k.yaw = yaw; k.on = true; } });
  // The free hand swaps to a relaxed sculpt as soon as it leaves the handle.
  const palm = c.rig.by.weaponL, wep = c.rig.by.weaponR, p = new THREE.Vector3(), closed = c.layers[2], relaxed = c.layers[3]; relaxed.visible = false;
  c.onUpdate.push(() => { wep.worldToLocal(p.setFromMatrixPosition(palm.matrixWorld)); const off = Math.hypot(p.x, p.z, p.y - THREE.MathUtils.clamp(p.y, -.24, .06)); if (off > .085) { relaxed.visible = true; closed.visible = false; } else if (off < .06) { relaxed.visible = false; closed.visible = true; } });
}
const glowOf = (c: Character) => (c.material as any).playerGlow as PlayerMats['glow']['u'];
/** special meter 0..1 → how far the ember line has burned up the blade */
export function setEmber(c: Character, v: number) { const u = glowOf(c); if (u) u.uEmber.value = THREE.MathUtils.clamp(v, 0, 1); }
/** stage light on the player for this phase (see LOOK in material.ts) */
export function setLook(c: Character, phase: number, amount: number, dt: number) { lightPlayer(c.material, phase, amount, dt); }
/** full vials left, 0..4 */
export function setVials(c: Character, n: number) { const u = glowOf(c); if (u) u.uVials.value = n; }
