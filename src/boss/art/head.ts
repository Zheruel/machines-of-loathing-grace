/** The face: long oval, strong brow and nose, stubble, lidded eyes, thin round glasses, ringlets. */
import * as THREE from 'three'; import type { V3 } from '../../kit/rig'; import { meshSDF, cap, ell, sph, mirror, type Mat, type Prim } from '../../kit/sdf'; import { dress, tube, sheet } from '../../kit/geo';
import { type Art, type G, T, tex, uvs, remapUv, both, cull, curve, rnd, ss, mix, clamp, norm3, add3, mul3, cross3 } from './lib';

export interface HeadOpts { skin: string; lip: string; hair: string; hair2: string; frame: string; frameEmissive?: number; beard: number; curls: number; curlLen: number; res?: number }
export const EYE: V3 = [.034, .098, .066];
/** curls that hang free on springs: [azimuth° (0 = front, + = his left), elevation°, length] */
export const LOOSE: [number, number, number][] = [[-14, 47, .075], [16, 50, .066], [38, 40, .07], [-40, 42, .078], [68, 14, .085], [-70, 16, .08], [100, 2, .085], [-102, 0, .09], [140, -8, .10], [-142, -8, .10], [178, -12, .11]];
const SK: V3 = [0, .135, -.012], SKR: V3 = [.079, .094, .098];
export function scalp(az: number, el: number, out = 0): { p: V3; n: V3 } { const a = az * Math.PI / 180, e = el * Math.PI / 180, d: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], k = 1 / Math.hypot(d[0] / SKR[0], d[1] / SKR[1], d[2] / SKR[2]); const n = norm3([d[0] / SKR[0] ** 2, d[1] / SKR[1] ** 2, d[2] / SKR[2] ** 2]); return { p: add3(add3(SK, mul3(d, k)), n, out), n }; }
/** head-local units, 3 links */
export function loosePath(i: number, t: number): V3 { const [a, e, L] = LOOSE[i], { p, n } = scalp(a, e, .012); return [p[0] + n[0] * .026 * Math.sin(t * 2.2), p[1] + .012 * Math.sin(t * 3.1) - L * t * t, p[2] + n[2] * .026 * Math.sin(t * 2.2)]; }

export function headGeo(A: Art, o: HeadOpts): G[] {
  const { S, H, rig } = A, sk: Mat = { color: o.skin, rough: .55 }, lip: Mat = { color: o.lip, rough: .45 }, dark: Mat = { color: '#5a2c20', rough: .9 };
  const c = (a: V3, b: V3, r: number, r2: number, bone: Prim['bone'], m = sk, k = .012, op?: Prim['op']) => cap(H(...a), H(...b), r * S, r2 * S, bone, m, k * S, op), e = (a: V3, s: V3, bone: Prim['bone'], m = sk, k = .02, rot?: V3, op?: Prim['op']) => ell(H(...a), mul3(s, S), bone, m, k * S, rot, op), s = (a: V3, r: number, bone: Prim['bone'], m = sk, k = .012, op?: Prim['op']) => sph(H(...a), r * S, bone, m, k * S, op);
  const ps: Prim[] = [
    e(SK, [.0765, .092, .096], 'head'), e([0, .078, .026], [.0590, .088, .060], 'head', sk, .03), e([0, .148, .042], [.058, .046, .048], 'head', sk, .03),
    e([0, .022, .034], [.0355, .036, .046], 'jaw', sk, .03), e([0, -.010, .064], [.021, .017, .017], 'jaw', sk, .022),
    ...mirror([c([.0490, .054, -.004], [.0150, -.009, .054], .0115, .0115, 'jaw', sk, .022), e([.044, .073, .056], [.020, .013, .018], 'head', sk, .024, [0, 25, -12]), e([.030, .045, .066], [.017, .02, .015], 'head', sk, .025),
      c([.008, .1215, .0855], [.030, .1265, .0805], .0100, .0100, 'head', sk, .014), c([.030, .1265, .0805], [.054, .118, .056], .0100, .0075, 'head', sk, .014)]),
    // nose
    c([0, .118, .080], [0, .088, .0985], .0082, .0098, 'head', sk, .013), c([0, .088, .0985], [0, .0655, .1125],   .0095, .0108, 'head', sk, .008), s([0, .0638, .1125], .0114, 'head', sk, .007),
    ...mirror([s([.0108, .0618, .1010], .0076, 'head', sk, .0075)]),
    // muzzle, lips
    e([0, .036, .073], [.029, .026, .0195], 'head', sk, .02), e([0, .0125, .072], [.022, .014, .017], 'jaw', sk, .018),
    ...mirror([c([0, .0378, .0918], [.0095, .0386, .0896], .0032, .0032, 'head', lip, .005), c([.0095, .0386, .0896], [.0245, .0340, .0782], .0032, .0016, 'head', lip, .005), c([0, .0280, .0896], [.0105, .0286, .0874], .0041, .0037, 'jaw', lip, .005), c([.0105, .0286, .0874], [.023, .0330, .0778], .0037, .0014, 'jaw', lip, .005)]),
    c([0, .0185, .0830], [.0, .0182, .0830], .003, .003, 'jaw', sk, .010),
    // neck
    c([0, -.085, -.022], [0, .035, -.022], .042, .042, 'neck', sk, .03), ...mirror([c([.018, -.085, .010], [.046, .035, -.018], .010, .010, 'neck', sk, .025)]), s([0, -.040, .026], .010, 'neck', sk, .018),
    // carve
    ...mirror([e([.0345, .0985, .0890], [.0205, .0130, .0165], 'head', sk, .010, [0, 18, -4], 'sub'), s([.0072, .0535, .1075], .0036, 'head', dark, .003, 'sub'), c([.071, .125, .045], [.066, .095, .046], .012, .010, 'head', sk, .03, 'sub')]),
    // under-eye + ears
    ...mirror([c([.022, .0845, .0825], [.047, .0850, .0720], .0034, .0030, 'head', sk, .008),
      e([.0800, .0920, -.006], [.0075, .0310, .0190], 'head', sk, .006, [10, -18, 6]), e([.0790, .0660, .002], [.0065, .0110, .0090], 'head', sk, .007), e([.0865, .0940, .000], [.0050, .0190, .0105], 'head', sk, .004, [10, -18, 6], 'sub')]),
  ];
  const h0 = rig.rest.head, head = tex(meshSDF([...ps, { kind: 'box', a: H(0, .085, 0), size: [.2 * S, .170 * S, .2 * S], bone: 'neck', mat: sk, k: .0005, op: 'int' } as Prim], rig, { res: (o.res ?? .0041) * S, ao: .020 * S, weightSharp: 60 / S * 1.4, pad: .012 }), T.skin);
  uvs(head, p => { const x = Math.abs(p.x - h0.x) / S, y = (p.y - h0.y) / S, z = (p.z - h0.z) / S; const jaw = ss(.052, .030, y + x * -.30) * ss(-.050, -.022, y) * ss(-.02, .02, z), up = ss(.028, .022, x) * ss(.054, .049, y) * ss(.036, .041, y) * ss(.06, .08, z), sb = ss(.055, .064, x) * ss(.10, .06, y) * ss(.0, .012, z) * ss(.05, .03, z); const lips = ss(.0065, .003, Math.abs(y - .033)) * ss(.026, .02, x) * ss(.07, .078, z);
    const blush = Math.max(ss(.03, .008, Math.hypot(x - .043, y - .066, (z - .07) * .6)), ss(.018, .006, Math.hypot(x, y - .064, z - .115))); return [clamp(Math.max(jaw, up, sb * .7) * (1 - lips), 0, 1) * o.beard, blush]; });
  cull(head, p => { const y = (p.y - h0.y) / S, z = (p.z - h0.z) / S, x = Math.abs(p.x - h0.x) / S; return y < -.078 || y > .205 || (z < -.02 && y > .04 && x < .078) || (y > .125 && z < .020); });
  const g: G[] = [head];
  // mouth: a dark seam that opens with the jaw
  { const P = head.attributes.position, near: V3[] = []; for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - h0.x) / S, y = (P.getY(i) - h0.y) / S, z = (P.getZ(i) - h0.z) / S; if (Math.abs(x) < .034 && y > .020 && y < .048 && z > .05) near.push([x, y, z]); }
    const surf = (x: number, y: number) => { let w = 1e-9, z = 0; for (const p of near) { const d = ((p[0] - x) ** 2 + (p[1] - y) ** 2) / 7e-6; if (d < 9) { const k = Math.exp(-d); w += k; z += p[2] * k; } } return z / w; };
    const q = sheet((u, v) => { const t = u * 2 - 1, a = Math.abs(t), x = t * .0245, y = .0331 + .0030 * a ** 2.2 - .0007 * Math.cos(t * 8) * (1 - a), hh = .0010 * (1 - a ** 2) + .00025, yy = y + mix(hh, -hh, v); return H(x, yy, surf(x, yy) + .0009); }, 22, 6), W = (_p: any, u: number, v: number): Record<string, number> => { const a = Math.abs(u * 2 - 1) ** 3; return { head: mix(1 - v, .5, a), jaw: mix(v, .5, a) }; }; const d = dress(q, rig, { color: '#ffffff', rough: 1 }, W, (_p, u, v) => v > .12 && v < .3 && Math.abs(u - .5) < .36 ? .10 : .035); const cc = d.attributes.color; for (let i = 0; i < cc.count; i++) if (cc.getX(i) < .06) cc.setXYZ(i, .045, .010, .008); else cc.setXYZ(i, .42, .36, .27); g.push(tex(d, 9)); }
  // eyes + lids
  const er = .0163;
  { const eb = new THREE.SphereGeometry(er * S, 20, 14); uvs(eb, p => { const d = p.clone().normalize(); return d.z > 0 ? [d.x, d.y] : [d.x * 3, d.y * 3 + (d.y >= 0 ? .8 : -.8)]; }); eb.translate(...H(...EYE)); g.push(...both(tex(dress(eb, rig, { color: '#ffffff' }, 'eyeL'), T.eye), rig));
    const E = H(...EYE), shell = (r: number, y0: number, y1: number, bow: number) => sheet((u, v) => { const a = mix(1.45, -1.45, u), edge = y1 - bow * Math.pow(Math.abs(a) / 1.45, 2) * Math.sign(y1 - y0), b = mix(y0, edge, v), R = (r + (v > .85 ? .0006 * Math.sin((v - .85) / .15 * Math.PI) : 0)) * S; return [E[0] + Math.sin(a) * Math.cos(b) * R, E[1] + Math.sin(b) * R, E[2] + Math.cos(a) * Math.cos(b) * R]; }, 16, 9, .0009 * S);
    const ld = { color: new THREE.Color(o.skin).multiplyScalar(.80), rough: .5 }, lid = (gg: G, b: string) => tex(dress(gg, rig, ld, b, (_p, _u, v) => v > .86 ? .35 : 1), T.skin);
    const up = lid(shell(er * 1.105, 1.35, .24, -.36), 'lidL'), lo = lid(shell(er * 1.085, -1.3, -.40, -.35), 'headL' in rig.index ? 'headL' : 'head'); for (const q of [up, lo]) { uvs(q, () => [0, .3]); g.push(...both(q, rig)); } }
  // brows: overlapping short strands
  { const r = rnd(5), m: Mat = { color: o.hair, rough: .6 }; const bs: G[] = []; for (let i = 0; i < 26; i++) { const t = i / 25, x = mix(.0110, .0520, t), y = .1290 + .0065 * Math.sin(t * 2.3) - .0050 * t * t + (r() - .5) * .0045, z = browZ(t), L = .012; const q = dress(tube([H(x, y - .002, z), H(x + L * .5, y + .0022 * (1 - t), z - .001 - t * .004), H(x + L, y + .001 - t * .004, z - .004 - t * .009)], u => S * .0025 * Math.sin(Math.min(1, u * 1.1 + .15) * Math.PI * .93), { seg: 5, sides: 5 }), rig, m, 'browL', () => .7 + r() * .6); bs.push(tex(q, T.curl)); } for (const q of bs) g.push(...both(q, rig)); }
  g.push(...glassesGeo(A, o)); g.push(...hairGeo(A, o)); return g;
}
const browZ = curve([[0, .0990], [.45, .0950], [.75, .0885], [1, .0740]]);
const LW = .0275, LH = .0240, lens = (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 2.35 + Math.abs(s) ** 2.35, -1 / 2.35); return [c * k * LW, s * k * LH * (s < 0 ? 1.03 : .97)]; };
const lensAt = (A: Art, x: number, y: number): V3 => A.H(.0350 + x, .0960 + y, .1065 - (x + LW) * .16 - y * .06 - (x * x + y * y) * 2.2);
export function lensGeo(A: Art): G { const q = sheet((u, v) => { const [x, y] = lens(u * Math.PI * 2); return lensAt(A, x * v, y * v); }, 28, 5, 0); uvs(q, p => { const o = A.H(.035, .096, .1); return [(p.x - o[0]) / A.S / LW, (p.y - o[1]) / A.S / LH]; }); const d = dress(q, A.rig, { color: '#fff' }, 'glasses'); return packLens(both(d, A.rig)); }
function packLens(gs: G[]): G { const r = gs[1].attributes.uv; for (let i = 0; i < r.count; i++) r.setX(i, -r.getX(i)); const n = gs[0].attributes.position.count, o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const a = gs[0].attributes[k], b = gs[1].attributes[k], C = a.array.constructor as any, arr = new C(a.array.length + b.array.length); arr.set(a.array); arr.set(b.array, a.array.length); o.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize)); } o.setIndex([...gs[0].index!.array, ...[...gs[1].index!.array].map(i => i + n)]); return o; }
function glassesGeo(A: Art, o: HeadOpts): G[] { const { S, H, rig } = A, m: Mat = { color: o.frame, rough: .16, metal: .55, tex: 'glass', emissive: o.frameEmissive ?? 0 }, r = .00205 * S; const pts: V3[] = []; for (let i = 0; i <= 32; i++) { const [x, y] = lens(i / 32 * Math.PI * 2 + .3); pts.push(lensAt(A, x, y)); }
  const rim = dress(tube(pts, () => r, { seg: 64, sides: 6, cap: false }), rig, m, 'glasses'), arm = dress(tube([lensAt(A, LW * .97, .0065), H(.0690, .1030, .0900), H(.0765, .1030, .0550), H(.0835, .1010, .0050), H(.0850, .0900, -.0180)], () => r * .95, { seg: 20, sides: 6 }), rig, m, 'glasses'), pad = dress(tube([lensAt(A, -LW * .93, -.004), H(.0085, .0880, .1040), H(.0080, .0835, .1015)], t => r * (.5 + t * .5), { seg: 6, sides: 6 }), rig, { color: '#a58a72', rough: .3 }, 'glasses');
  const bridge = dress(tube([lensAt(A, -LW * .97, .0065), H(.0045, .1055, .1085), H(-.0045, .1055, .1085), (([x, y, z]) => [-x, y, z] as V3)(lensAt(A, -LW * .97, .0065))], () => r * 1.1, { seg: 12, sides: 6 }), rig, m, 'glasses');
  return [...both(rim, rig), ...both(arm, rig), ...both(pad, rig), bridge]; }

/** One ringlet around a centre path. */
function ringlet(A: Art, path: (t: number) => V3, turns: number, rh: number, rt: number, ph: number, seg: number, sides = 5): G { const pts: V3[] = [], n = Math.ceil(turns * 9) + 4; let e1: V3 = [1, 0, 0]; for (let i = 0; i <= n; i++) { const t = i / n, p = path(t), q = path(Math.min(1, t + .02)), p0 = path(Math.max(0, t - .02)), d = norm3([q[0] - p0[0], q[1] - p0[1], q[2] - p0[2]]); const k = e1[0] * d[0] + e1[1] * d[1] + e1[2] * d[2]; e1 = norm3(add3(e1, d, -k)); const e2 = cross3(d, e1), a = ph + turns * Math.PI * 2 * t, r = rh * Math.min(1, t * 3.5 + .1) * (1 - .35 * t * t); pts.push(A.H(...add3(add3(p, e1, Math.cos(a) * r), e2, Math.sin(a) * r))); }
  return tube(pts, t => A.S * rt * (Math.min(1, .5 + t * 3)) * (t > .72 ? Math.sqrt(Math.max(.02, 1 - ((t - .72) / .28) ** 2)) : 1), { seg, sides, cap: false }); }
export function hairGeo(A: Art, o: HeadOpts): G[] { const { S, H, rig } = A, r = rnd(17), g: G[] = [], hm: Mat = { color: new THREE.Color(o.hair).multiplyScalar(.45), rough: .8, tex: 'hair' };
  // dense base mass so no scalp shows between ringlets
  const e = (a: V3, s: V3, k = .02, rot?: V3) => ell(H(...a), mul3(s, S), 'head', hm, k * S, rot);
  const cap0 = meshSDF([e([0, .160, -.022], [.086, .080, .092]), e([0, .205, .022], [.062, .034, .050]), e([0, .100, -.055], [.076, .080, .062]), ...mirror([e([.066, .150, .002], [.020, .040, .040]), e([.074, .112, -.030], [.016, .040, .030])])], rig, { res: .0105 * S, ao: .05 * S, displace: (x, y, z) => .004 * S * Math.sin(x * 95 / S) * Math.sin(y * 88 / S) * Math.sin(z * 91 / S) }); g.push(uvs(tex(cap0, T.curl), p => [Math.atan2(p.x, p.z) * 2.2, p.y / S * 26]));
  const N = o.curls; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, el = Math.asin(y) * 180 / Math.PI, az = ((i * 137.508 + r() * 14) % 360) - 180, aa = Math.abs(az); const line = aa < 34 ? 36 : aa < 54 ? mix(36, 10, (aa - 34) / 20) : aa < 74 ? mix(10, -6, (aa - 54) / 20) : aa < 108 ? mix(-6, -14, (aa - 74) / 34) : mix(-12, -44, clamp((aa - 108) / 40, 0, 1)); if (el < line) continue;
    const { p, n } = scalp(az + (r() - .5) * 6, el + (r() - .5) * 5, .010), top = ss(15, 60, el), front = ss(60, 20, aa) * ss(75, 45, el), L = o.curlLen * mix(.75, 1.12, top) * (.75 + r() * .55), tilt = (r() - .5) * .9, tg = norm3(cross3(n, [0, 1, .01])), dir = norm3(add3(add3(n, tg, tilt), [0, .35 * top + .1, front * .5])), dr = L * mix(.75, .38, top) * (.7 + r() * .7);
    const path = (t: number): V3 => [p[0] + dir[0] * L * (t - .38 * t * t), p[1] + dir[1] * L * (t - .3 * t * t) - dr * t * t, p[2] + dir[2] * L * (t - .38 * t * t)]; const turns = 1.25 + r() * 1.1, q = ringlet(A, path, turns, .0088 + r() * .0055, .0058 + r() * .0022, r() * 6.3, Math.ceil(turns * (aa < 58 ? 13 : aa < 80 ? 9 : 7)) + 2, aa < 60 && el < 65 ? 6 : 5); remapUv(q, (u, v) => [u, v * L * 60]);
    const grey = (aa > 60 && aa < 120 && el < 30 && r() < .35) ? .55 : r() < .1 ? .35 : 0, col = new THREE.Color(o.hair).lerp(new THREE.Color(o.hair2), grey + r() * .22), sh = .75 + r() * .4, Lk = L * 60; g.push(tex(dress(q, rig, { color: col, rough: .5 }, 'head', (_p, _u, v) => sh * mix(.38, 1.15, ss(0, .7, v / Lk))), T.curl)); }
  LOOSE.forEach((l, i) => { const L = l[2], q = ringlet(A, t => loosePath(i, t), 2.3 + r(), .0085, .0056, r() * 6, 30); g.push(tex(dress(q, rig, { color: new THREE.Color(o.hair).lerp(new THREE.Color(o.hair2), r() * .3), rough: .5 }, (_p, _u, v) => { const x = v * 2, k = Math.min(1, Math.floor(x)), f = x - k; return k ? { [`curl${i}_1`]: 1 } : { [`curl${i}_0`]: 1 - f * .5, [`curl${i}_1`]: f * .5 }; }, (_p, _u, v) => mix(.5, 1.1, v)), T.curl)); remapUv(q, (u, v) => [u, v * L * 60]); });
  return g; }
