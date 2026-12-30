/** SDF regions of ASMODEAI, each at its own resolution. Left limbs are sculpted once and mirrored. */
import * as THREE from 'three';
import { box, cap, ell, mirror, meshSDF, sph, tor, type Mat, type Prim } from '../../kit/sdf';
import type { BuiltRig, V3 } from '../../kit/rig';
import { FING, FINGERS, HC, WR } from './rig';
export const M = {
  skin: { color: '#baa49d', rough: .44, tex: 'skin' }, pale: { color: '#d2c2ae', rough: .40, tex: 'skin' }, skinD: { color: '#7c5a66', rough: .42, tex: 'skin' }, beard: { color: '#57404a', rough: .55, tex: 'skin' }, lip: { color: '#5e3340', rough: .25, tex: 'skin' }, gum: { color: '#6a1420', rough: .16, tex: 'flesh', emissive: .05 }, pit: { color: '#1c0d16', rough: .3, tex: 'flesh' },
  flesh: { color: '#301728', rough: .30, tex: 'flesh' }, fleshD: { color: '#1d0f1c', rough: .28, tex: 'flesh' }, sinew: { color: '#6d2b38', rough: .28, tex: 'flesh' }, hair: { color: '#1d1319', rough: .34, tex: 'flesh' }, bone: { color: '#cdbd9c', rough: .55, tex: 'bone' }, boneD: { color: '#7d6b57', rough: .6, tex: 'bone' }, nail: { color: '#2b1f26', rough: .22, tex: 'bone' },
  metal: { color: '#8b8a90', rough: .34, metal: 1, tex: 'metal' }, dark: { color: '#2c2c33', rough: .42, metal: .9, tex: 'metal' }, gold: { color: '#e0a63c', rough: .26, metal: 1, tex: 'metal' }, clay: { color: '#9c5238', rough: .9, tex: 'cloth' }, knit: { color: '#4b4a55', rough: .95, tex: 'cloth' }, rubber: { color: '#17151b', rough: .5, tex: 'leather' },
} satisfies Record<string, Mat>;
const h = (x: number, y: number, z: number): V3 => [HC[0] + x, HC[1] + y, HC[2] + z];
const B2 = (a: string, b: string, k = .5) => ({ [a]: 1 - k, [b]: k });

export function headGeo(rig: BuiltRig) { const J = 'jaw', H = 'head', S = M.skin; const side: Prim[] = [
    cap(h(.09, .40, .74), h(.58, .33, .44), .105, .085, H, S, .10), ell(h(.44, -.19, .47), [.19, .105, .20], H, M.pale, .13, [0, 24, -16]), ell(h(.60, .20, .30), [.12, .22, .22], H, S, .16, undefined, 'sub'),
    ell(h(.55, -.50, .36), [.15, .25, .28], H, S, .16, undefined, 'sub'), cap(h(.15, -.24, .80), h(.54, -.20, .60), .042, .03, H, M.skinD, .08), cap(h(.16, -.31, .78), h(.50, -.31, .60), .028, .02, H, M.skinD, .07),
    ell(h(.092, -.30, .90), [.062, .058, .10], H, S, .05), cap(h(.15, -.32, .84), h(.31, -.54, .66), .045, .012, H, S, .08),
    cap(h(0, -.575, .875), h(.25, -.615, .70), .034, .030, H, S, .09), cap(h(.285, -.60, .66), h(.285, -.89, .64), .040, .040, B2(H, J, .5), M.skinD, .07),
    // jaw
    cap(h(.47, -.40, .00), h(.44, -.90, .22), .12, .12, J, M.beard, .08), cap(h(.44, -.90, .22), h(.15, -1.20, .66), .125, .14, J, M.beard, .10), cap(h(0, -.895, .85), h(.25, -.865, .67), .036, .030, J, M.beard, .09),
    // cheek tendons, stretched between skull and jaw
    cap(h(.47, -.30, .30), h(.43, -.86, .38), .055, .06, B2(H, J), M.skinD, .10), cap(h(.43, -.42, .46), h(.39, -.86, .47), .036, .040, B2(H, J), M.beard, .09), cap(h(.51, -.28, .12), h(.47, -.84, .20), .06, .06, B2(H, J), M.sinew, .09),
    cap(h(.10, .60, .70), h(.44, .54, .52), .022, .014, H, M.skinD, .06), cap(h(.10, .70, .64), h(.40, .66, .46), .02, .012, H, M.skinD, .06)];
  const ps: Prim[] = [ell(h(0, .36, -.16), [.67, .68, .80], H, M.hair, .02), ell(h(0, .44, .30), [.52, .40, .42], H, S, .12), ell(h(0, -.12, .26), [.54, .64, .46], H, S, .16), ell(h(0, -.46, .52), [.31, .20, .33], H, S, .12),
    cap(h(0, .26, .72), h(0, -.20, 1.02), .058, .070, H, S, .10), ell(h(0, -.255, 1.02), [.078, .072, .10], H, S, .06), ell(h(0, -1.05, .56), [.31, .16, .26], J, M.beard, .08), ell(h(0, -1.22, .70), [.22, .17, .19], J, M.beard, .09), sph(h(0, -1.17, .87), .07, J, M.beard, .08),
    ...mirror(side), ...mirror([ell(h(.37, .07, .78), [.33, .29, .30], H, M.pit, .07, undefined, 'sub'), sph(h(.055, -.365, .97), .042, H, M.pit, .03, 'sub')]), ell(h(0, -.738, .50), [.255, .078, .52], B2(H, J), M.gum, .035, undefined, 'sub'), ell(h(0, -.86, .42), [.19, .07, .34], J, M.gum, .03),
    // a line of worry down the brow, and a data port where the temple gave way
    box(h(-.60, .10, .02), [.05, .16, .13], .02, H, M.dark, .02, [0, -8, 0])];
  return meshSDF(ps, rig, { res: .0300, ao: .22, weightSharp: 16, displace: (x, y, z) => .006 * Math.sin(y * 34 + Math.sin(x * 9) * 1.5 + z * 6) * Math.sin(x * 13 + z * 11) }); }

export function torsoGeo(rig: BuiltRig) { const C = 'chest', F = M.flesh, FD = M.fleshD, si: Prim[] = [
    // shoulders and hanging muscle
    ell([2.12, 5.93, -.78], [.52, .46, .50], { armL: .55, clavL: .45 }, F, .22), cap([.45, 6.05, -.85], [1.75, 6.05, -.82], .30, .32, { clavL: .6, chest: .4 }, F, .2), cap([.22, 6.45, -.42], [1.35, 6.12, -.80], .17, .24, { chest: .6, clavL: .4 }, FD, .18), cap([.30, 5.72, .16], [1.75, 5.72, -.50], .15, .25, { chest: .5, clavL: .5 }, M.sinew, .16), cap([.55, 5.35, .30], [1.70, 5.55, -.55], .09, .18, { chest: .6, clavL: .4 }, F, .14),
    cap([1.62, 5.6, -.9], [1.25, 3.7, -1.15], .30, .20, C, FD, .2), cap([1.9, 5.7, -1.0], [.85, 3.1, -1.35], .20, .22, { chest: .6, spine: .4 }, F, .2), ell([.75, 5.0, -1.55], [.72, 1.05, .32], C, FD, .22),
    // side straps of sinew over the ribs
    cap([1.50, 5.35, -.35], [1.22, 3.55, .02], .07, .05, C, M.sinew, .06), cap([1.42, 5.5, -.1], [.95, 3.15, -.1], .05, .06, C, M.sinew, .06), cap([.95, 3.4, -.3], [.62, 2.5, -.35], .15, .20, { chest: .3, spine: .4, hips: .3 }, F, .14), cap([.45, 3.25, .02], [.40, 2.3, -.1], .09, .14, { chest: .2, spine: .4, hips: .4 }, M.sinew, .10),
    cap([.24, 6.0, -.30], [.30, 7.0, .72], .10, .09, { neck: .5, neck2: .5 }, M.sinew, .07), cap([.36, 6.05, -.62], [.38, 7.05, .42], .13, .12, { neck: .5, neck2: .5 }, FD, .1),
    ell([.72, 2.15, -.85], [.62, .55, .66], 'hips', FD, .25)];
  const ps: Prim[] = [cap([0, 2.0, -.95], [0, 3.35, -1.15], .78, .50, { hips: .55, spine: .45 }, FD, .1), cap([0, 3.2, -1.25], [0, 5.9, -1.35], .42, .40, C, FD, .2), cap([0, 5.9, -.95], [0, 6.55, -.10], .42, .33, { chest: .4, neck: .6 }, F, .2), cap([0, 6.5, -.15], [0, 7.05, .55], .33, .36, { neck: .3, neck2: .7 }, F, .15), cap([0, 6.35, .22], [0, 6.85, .92], .13, .12, 'neck2', M.boneD, .05), cap([0, 5.85, .12], [0, 6.35, .22], .16, .13, { chest: .4, neck: .6 }, M.boneD, .06),
    ...mirror(si), box([0, 5.72, .36], [.24, .20, .09], .06, C, M.bone, .06, [-18, 0, 0]), ell([0, 1.55, -.95], [1.15, .75, 1.1], { hips: .6, root: .4 }, FD, .3), ell([-.15, 2.75, -.42], [.42, .5, .3], 'hips', M.sinew, .16),
    // the left shoulder grew over with something else
    ell([1.35, 6.32, -.35], [.42, .26, .34], { clavL: .7, chest: .3 }, M.sinew, .16)];
  for (let i = 0; i < 6; i++) { const y = 6.0 + i * .16, z = .30 + i * .13; ps.push(tor([0, y + .02, z - .10], .15, .03, i < 3 ? 'neck' : 'neck2', M.bone, .02, [-42, 0, 0])); }
  return meshSDF(ps, rig, { res: .085, ao: .55, weightSharp: 6, displace: (x, y, z) => .022 * Math.sin(y * 5 + Math.sin(x * 4 + z * 3) * 2) * Math.sin(x * 6 + z * 7 + y * 2) }); }

const S0: V3 = [2.1, 5.9, -.75], E0: V3 = [5.4, 4.0, -1.9], mix = (a: V3, b: V3, t: number, o: V3 = [0, 0, 0]): V3 => [a[0] + (b[0] - a[0]) * t + o[0], a[1] + (b[1] - a[1]) * t + o[1], a[2] + (b[2] - a[2]) * t + o[2]];
export function armGeo(rig: BuiltRig) { const A = 'armL', G = 'foreL', T = 'twistL', W = 'handL', ps: Prim[] = [
    cap(S0, mix(S0, E0, .5), .36, .30, A, M.flesh, .1), cap(mix(S0, E0, .45), E0, .27, .20, A, M.flesh, .12), ell(mix(S0, E0, .38, [0, -.10, .10]), [.62, .30, .32], A, M.fleshD, .2, [0, 19, -30]), cap(mix(S0, E0, .05, [0, .25, .1]), mix(S0, E0, .8, [0, .16, .06]), .13, .08, A, M.sinew, .09), cap(mix(S0, E0, .1, [0, -.2, -.22]), mix(S0, E0, .9, [0, -.08, -.14]), .14, .08, A, M.sinew, .09),
    // elbow: bare joint with a spur
    sph(E0, .27, { armL: .5, foreL: .5 }, M.bone, .07), cap(E0, mix(E0, [6.0, 4.75, -2.65], 1), .17, .025, G, M.bone, .10), cap(mix(E0, WR, .03), mix(E0, [5.9, 4.0, -2.7], 1), .11, .02, G, M.bone, .08), cap(mix(S0, E0, .86, [0, .14, 0]), mix(E0, WR, .06, [.08, .16, 0]), .10, .10, { armL: .5, foreL: .5 }, M.sinew, .08),
    // forearm: two bones, a strap of muscle, gaps you can see through
    cap(mix(E0, WR, .02, [.16, 0, 0]), mix(E0, WR, .5, [.17, .06, .02]), .15, .10, G, M.bone, .06), cap(mix(E0, WR, .5, [.17, .06, .02]), mix(E0, WR, .97, [.14, .05, 0]), .10, .13, T, M.bone, .06), cap(mix(E0, WR, .02, [-.15, -.08, 0]), mix(E0, WR, .5, [-.17, -.06, 0]), .13, .09, G, M.bone, .06), cap(mix(E0, WR, .5, [-.17, -.06, 0]), mix(E0, WR, .97, [-.14, -.02, 0]), .09, .12, T, M.bone, .06),
    cap(mix(E0, WR, .03, [.02, .05, .12]), mix(E0, WR, .42, [.05, .10, .12]), .22, .13, G, M.flesh, .12), cap(mix(E0, WR, .42, [.05, .10, .12]), mix(E0, WR, .95, [.02, .10, .02]), .12, .06, T, M.sinew, .1), cap(mix(E0, WR, .05, [-.05, -.18, -.05]), mix(E0, WR, .6, [-.02, -.14, -.02]), .17, .06, G, M.flesh, .1),
    cap(mix(E0, WR, .86), mix(E0, WR, 1.0), .17, .22, { twistL: .5, handL: .5 }, M.skinD, .1)]; void W;
  return meshSDF(ps, rig, { res: .070, ao: .3, weightSharp: 7, displace: (x, y, z) => .012 * Math.sin((x + y) * 9 + z * 5) * Math.sin(z * 11 - y * 4) }); }

export function handGeo(rig: BuiltRig) { const w = (x: number, y: number, z: number): V3 => [WR[0] + x, WR[1] + y, WR[2] + z], H = 'handL', S = M.skin, P = M.pale, ps: Prim[] = [
    box(w(0, 0, .56), [.44, .14, .44], .13, H, S, .1), cap(w(0, .02, -.08), w(0, 0, .30), .21, .25, H, M.skinD, .16), ell(w(-.34, -.08, .38), [.18, .15, .30], H, S, .12, [0, -24, 0]), ell(w(.36, -.05, .45), [.15, .13, .32], H, S, .12), ell(w(0, -.17, .56), [.19, .08, .17], H, M.pit, .05, undefined, 'sub'), tor(w(0, -.135, .56), .185, .032, H, M.lip, .05)];
  const R = (n: string) => rig.rest[n].toArray() as V3;
  FING.forEach((f, i) => { const th = i === FINGERS, n = f.seg.length, a = f.yaw * Math.PI / 180, dir = new THREE.Vector3(Math.sin(a), th ? -.32 : -.02, Math.cos(a)).normalize(); if (!th) ps.push(cap(w(f.b[0] * .35, .07, .08), [WR[0] + f.b[0], WR[1] + f.b[1] + .035, WR[2] + f.b[2]], .05, .07, H, P, .06));
    for (let j = 0; j < n; j++) { const bn = `fg${i}_${j}L`, p = R(bn), e: V3 = j < n - 1 ? R(`fg${i}_${j + 1}L`) : [p[0] + dir.x * f.seg[j], p[1] + dir.y * f.seg[j], p[2] + dir.z * f.seg[j]], r = f.r * (1 - j * .15), last = j === n - 1; ps.push(cap(p, e, r * .80, r * (last ? .42 : .66), bn, j < 2 ? S : P, .035));
      ps.push(ell([p[0], p[1] + r * .16, p[2]], [r * 1.08, r * 1.0, r * 1.05], j ? { [`fg${i}_${j - 1}L`]: .5, [bn]: .5 } : { handL: .5, [bn]: .5 }, j % 2 ? M.skinD : S, .05)); if (last) ps.push(cap([e[0] - dir.x * .16, e[1] + r * .22, e[2] - dir.z * .16], [e[0] + dir.x * .16, e[1] - .02, e[2] + dir.z * .16], r * .36, .012, bn, M.nail, .012)); } });
  return meshSDF(ps, rig, { res: .0395, ao: .16, weightSharp: 13, displace: (x, y, z) => .004 * Math.sin(z * 40 + Math.sin(x * 20)) * Math.sin(x * 22) }); }

/** the arms he used to have, still in their sleeves. Two regions: cloth coarse, hands fine */
export function smallArmGeo(rig: BuiltRig) { const R = (n: string) => rig.rest[n].toArray() as V3, s = R('sarmL'), f = R('sforeL'), w = R('shandL'), z = new THREE.Vector3(...w).sub(new THREE.Vector3(...f)).normalize(), x = new THREE.Vector3(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = new THREE.Vector3().crossVectors(z, x), at = (a: number, X: number, Y: number): V3 => [w[0] + z.x * a + x.x * X + y.x * Y, w[1] + z.y * a + x.y * X + y.y * Y, w[2] + z.z * a + x.z * X + y.z * Y];
  const cloth: Prim[] = [cap(mix(s, f, -.25), f, .20, .16, 'sarmL', M.clay, .05), cap(f, mix(f, w, .70), .165, .25, 'sforeL', M.clay, .06), cap(mix(f, w, .52), mix(f, w, .86), .12, .22, 'sforeL', { ...M.clay, color: '#3a1a14' }, .015, 'sub'), cap(mix(f, w, .40), mix(f, w, .84), .10, .115, 'sforeL', M.knit, .015), cap(mix(f, w, .80), mix(f, w, .84), .122, .122, 'sforeL', M.knit, .01)];
  const ps: Prim[] = [cap(mix(f, w, .72), at(.02, 0, 0), .068, .062, { sforeL: .5, shandL: .5 }, M.pale, .03), box(at(.13, 0, 0), [.105, .040, .105], .038, 'shandL', M.pale, .04), ell(at(.09, -.07, -.03), [.055, .05, .09], 'shandL', M.pale, .04), cap(at(.09, -.09, -.02), at(.20, -.175, -.06), .036, .030, 'shandL', M.pale, .03), cap(at(.20, -.175, -.06), at(.295, -.185, -.10), .029, .022, 'shandL', M.pale, .015)];
  const C = [[.13, .115, .09, -.10], [.15, .125, .10, -.04], [.14, .115, .095, -.02], [.11, .095, .08, .02]]; for (let i = 0; i < 4; i++) { const X = -.080 + i * .053, [l1, l2, l3, c] = C[i], fan = (i - 1.2) * .10; let p = at(.225, X, 0), a = -.12 + c * 2.2; const dirAt = (q: number): V3 => [Math.cos(q), fan, Math.sin(q)]; [l1, l2, l3].forEach((l, j) => { const d = dirAt(a), q: V3 = add3(p, [z.x * d[0] * l + x.x * d[1] * l + y.x * d[2] * l, z.y * d[0] * l + x.y * d[1] * l + y.y * d[2] * l, z.z * d[0] * l + x.z * d[1] * l + y.z * d[2] * l]); ps.push(cap(p, q, .031 - j * .003, .028 - j * .004, 'shandL', j === 1 ? M.skin : M.pale, .012), sph(p, .034 - j * .003, 'shandL', M.skinD, .02)); p = q; a -= .28 + i * .05; }); }
  return [meshSDF(cloth, rig, { res: .038, ao: .12, weightSharp: 18, displace: (a, b, c) => .012 * Math.sin(b * 22 + a * 14 + c * 6) }), meshSDF(ps, rig, { res: .0185, ao: .05, weightSharp: 26 })]; }
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** left → right copy: flips x, winding and L/R bones */
export function mirrorGeo(g: THREE.BufferGeometry, rig: BuiltRig) { const o = g.clone(), n = rig.def.bones.map(b => b.name), map = n.map(b => rig.index[b.endsWith('L') ? b.slice(0, -1) + 'R' : b.endsWith('R') ? b.slice(0, -1) + 'L' : b]); for (const a of ['position', 'normal']) { const t = o.attributes[a] as THREE.BufferAttribute; for (let i = 0; i < t.count; i++) t.setX(i, -t.getX(i)); } const s = o.attributes.skinIndex as THREE.BufferAttribute; for (let i = 0; i < s.array.length; i++) (s.array as any)[i] = map[s.array[i]]; const ix = o.index!; for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } return o; }
