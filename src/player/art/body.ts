/** Sculpted parts: coat torso + sleeves, trousers, boots, wrapped fists, mask. */
import * as THREE from 'three'; import type { BuiltRig, V3 } from '../../kit/rig';
import { cap, ell, box, sph, mirror, type Prim } from '../../kit/sdf';
import { M, TORSO, F, EL, WR, armP, armSO, bodyW, clamp, lerp, paint, cull, panel, part, sculpt, skin, splitKinds, ss, trim, vn, type Trim } from './util';

const PI = Math.PI, rid = (t: number) => Math.abs(Math.sin(PI * t)); // round ridge, sharp valley
/** signed distance to the diagonal closing edge of the coat (positive on the overlapping side) */
export const lapel = (x: number, y: number) => (x - .085 - .010 * Math.sin((y - 1.04) * 9)) * .943 + (y - 1.04) * .333;

export function torso(rig: BuiltRig) {
  const ps: Prim[] = [...TORSO];
  for (const x of [1, -1]) { const q = (s: number, o = 0): V3 => { const p = armP(s, o, 0); return [p[0] * x, p[1], p[2]]; }, S = x > 0 ? 'L' : 'R'; const loose = x < 0;
    ps.push(cap(q(0), q(EL - .02), .064, loose ? .060 : .051, 'arm' + S, M.coat, .05), cap(q(EL - .02), q(loose ? .44 : .47), loose ? .060 : .050, loose ? .064 : .041, 'fore' + S, M.coat, .03));
    if (loose) ps.push(cap(q(.485), q(.62), .054, .05, 'fore' + S, M.void, .004, 'sub')); }
  const g = sculpt(ps, rig, { res: .0125, ao: .07, displace: (x, y, z) => {
    const ax = Math.abs(x), [s, o] = armSO(x, y); let d = 0;
    if (s > .02 && ax > .2 && s < .475) { const a = Math.atan2(z + .012, o), loose = x < 0, k = ss(.02, .12, s) * (1 - ss(.44, .475, s)), el = Math.exp(-(((s - EL) / .075) ** 2));
      const w = s * 19 + Math.sin(a + (loose ? 0 : 2)) * .75 + vn(x * 9, y * 9, z * 9) * 1.3; d -= k * ((loose ? .0075 : .004) + el * (loose ? .009 : .005)) * (rid(w) - .45); if (loose) d -= .004 * (vn(x * 26, y * 26, z * 26) - .5); return d; }
    const th = Math.atan2(x, z), low = 1 - ss(1.07, 1.24, y), wob = vn(x * 7, y * 5, z * 7 + 3);
    d -= low * .0075 * (rid(th * 3.6 + wob * 1.6 + y * 1.5) - .4);                                    // gathers above the belt
    const pit = ss(.05, .14, ax) * ss(1.16, 1.27, y) * (1 - ss(1.36, 1.44, y)); d -= pit * .0085 * (rid((y - ax * .9) * 15 + wob * 1.5) - .4); // pull from the armpit
    const top = ss(1.3, 1.38, y) * (1 - ss(1.47, 1.5, y)) * (1 - ss(.10, .16, ax)); d -= top * .003 * (rid(ax * 14 + y * 9 + wob) - .4);
    if (z > .02 && y > .98 && y < 1.5) { const e = lapel(x, y); d -= .0055 * ss(-.004, .004, e) * ss(.02, .05, z); }
    return d; } });
  skin(g, rig, bodyW);
  trim(g, p => { const [s, o] = armSO(p.x, p.y), ax = Math.abs(p.x); if (ax > .3 && p.x < 0) return [Math.atan2(p.z, o) * .06, 1, Math.max(.470 - s, 0), 1];
    return [p.y * 1.06, 1, p.z > .03 && ax < .17 && p.y > 1 ? lapel(p.x, p.y) : 1, 1]; });
  splitKinds(cull(g, (x, y, z) => y < 1.0 && Math.abs(x) < .3 || y > 1.505 || (y > 1.47 && Math.hypot(x, z) < .1)));
  return paint(g, (p, n, c) => { const [s] = armSO(p.x, p.y), k = lerp(.72, 1.08, vn(p.x * 13, p.y * 13, p.z * 13)); c.multiplyScalar(k * (n.y > .5 && s < .1 ? 1.12 : 1)); });
}

/** linen-wrapped forearms, separate so the sleeve cuff stays a clean opening */
export function forearms(rig: BuiltRig) {
  return [1, -1].map(x => { const s0 = x > 0 ? .455 : .40, f = (u: number, v: number): V3 => { const s = lerp(s0, WR + .012, v), a = u * 2 * PI, r = lerp(x > 0 ? .0395 : .041, .0300, ss(s0, WR, s)) + .0016 * rid(s * 62 + Math.sin(a) * .28); const p = armP(s, Math.cos(a) * r, Math.sin(a) * r * .96); return [p[0] * x, p[1], p[2]]; };
    return part(panel(f, 18, x > 0 ? 9 : 14, 0, p => { const [, o] = armSO(p.x, p.y); return [o * .819 * x, o * .574, p.z]; }, true), rig, M.wrap, p => { const k = ss(WR - .03, WR + .02, armSO(p.x, p.y)[0]), S = x > 0 ? 'L' : 'R'; return { ['fore' + S]: 1 - k, ['hand' + S]: k }; }, (p, u): Trim => [armSO(p.x, p.y)[0], u, 1, 6], (p, _u, v) => lerp(.35, 1, ss(0, .45, v)) * lerp(.72, 1.1, vn(p.x * 50, p.y * 50, p.z * 50))); });
}

export function legs(rig: BuiltRig) {
  const t = M.under, ps: Prim[] = [ell([0, .95, -.004], [.135, .11, .108], 'hips', t, .05), ...mirror([cap([.088, .93, -.006], [.102, .52, .014], .076, .057, 'thighL', t, .05), cap([.102, .52, .014], [.108, .22, -.006], .058, .046, 'shinL', t, .03), ell([.105, .34, -.026], [.05, .11, .05], 'shinL', t, .04)])];
  const g = sculpt(ps, rig, { res: .0185, ao: .06, displace: (x, y, z) => { const ax = Math.abs(x) - .1, a = Math.atan2(ax, z), kn = Math.exp(-(((y - .5) / .09) ** 2)), hi = ss(.72, .9, y); return -(.004 + .008 * kn + .005 * hi) * (rid(y * 17 + Math.sin(a + .6) * .8 + vn(x * 9, y * 9, z * 9) * 1.5) - .45); } });
  skin(g, rig, bodyW); return paint(g, (p, _n, c) => { c.multiplyScalar(lerp(.7, 1.2, vn(p.x * 12, p.y * 9, p.z * 12))); });
}

export function boots(rig: BuiltRig) {
  const b = M.boot, ps: Prim[] = [
    cap([.108, .37, -.008], [.110, .13, -.014], .062, .046, 'shinL', b, .02), cap([.108, .385, -.008], [.108, .345, -.008], .067, .069, 'shinL', M.leather, .004), cap([.108, .55, 0], [.108, .386, -.006], .052, .054, 'shinL', M.void, .004, 'sub'),
    ell([.110, .072, -.030], [.040, .058, .046], 'footL', b, .03), cap([.110, .100, -.005], [.114, .055, .095], .046, .037, 'footL', b, .035), ell([.116, .044, .135], [.046, .034, .066], 'toeL', b, .02),
    ell([.117, .058, .165], [.038, .022, .036], 'toeL', M.iron, .003),
    box([.113, .014, -.032], [.040, .015, .042], .010, 'footL', M.sole, .004), box([.114, .012, .052], [.042, .012, .055], .008, 'footL', M.sole, .004), ell([.116, .015, .132], [.047, .015, .068], 'toeL', M.sole, .004) ];
  const g = sculpt(ps, rig, { res: .0126, ao: .05, displace: (x, y, z) => { if (y < .03) return 0; const an = Math.exp(-(((y - .15) / .07) ** 2)), a = Math.atan2(x - .11, z); let d = -(.0022 + .0065 * an) * (rid(y * 24 + Math.sin(a) * .7 + vn(x * 20, y * 12, z * 20) * 1.2) - .45) * (1 - ss(.32, .345, y)); for (const [h, sl] of [[.105, .5], [.245, 0]] as const) d -= .0045 * (1 - ss(.010, .014, Math.abs(y - h - (z - .03) * -sl))) * (y > .06 ? 1 : 0); return d; } });
  const wL = (p: { x: number; y: number; z: number }) => { const an = ss(.10, .19, p.y), to = ss(.085, .125, p.z) * (1 - ss(.10, .14, p.y)); return { shinL: an, footL: (1 - an) * (1 - to), toeL: (1 - an) * to }; };
  skin(g, rig, wL); trim(g, p => { let b = -1; for (const [h, sl] of [[.105, .5], [.245, 0]] as const) if (p.y > .055) b = Math.max(b, .013 - Math.abs(p.y - h + (p.z - .03) * sl)); return [Math.atan2(p.x - .11, p.z) * .06, 1, b > 0 ? b : b < -.02 ? 1 : 0, b > 0 ? 3 : 1]; });
  { const T = g.attributes.aTrim; for (let i = 0; i < T.count; i++) if (T.getW(i) === 1) T.setZ(i, 1); } splitKinds(cull(g, (x, y, z) => y > .3 && Math.hypot(Math.abs(x) - .108, z + .006) < .0565));
  return paint(g, (p, _n, c, s) => { const d = ss(.22, .0, p.y) * vn(p.x * 30, p.y * 30, p.z * 30) * .7; c.lerp(new THREE.Color('#4a3d33'), d * .35); s.rough = clamp(s.rough + d * .3, 0, 1); });
}

/** left fist closed round a bar that runs along Z through weaponL (see kit solveWeapon). a = angle: 0 outward (back of hand) → 90 fingertip side → 180 palm side */
export function fist(rig: BuiltRig, open = false) {
  const W = rig.rest.handL, G = rig.rest.weaponL, N: V3 = [-.819, -.574, 0]; const at = (f: number, n: number, z: number): V3 => [G.x + F[0] * f + N[0] * n, G.y + F[1] * f + N[1] * n, G.z + z], ring = (deg: number, r: number, z: number) => { const a = deg * PI / 180; return at(Math.sin(a) * r, -Math.cos(a) * r, z); };
  const ps: Prim[] = [cap([W.x - F[0] * .05, W.y - F[1] * .05, -.002], [W.x, W.y, W.z], .029, .027, 'foreL', M.wrap, .02), cap([W.x, W.y, W.z + .002], at(-.034, -.016, .004), .027, .029, 'handL', M.wrap, .02)];
  const zs = [.0325, .0112, -.0100, -.0300], rs = [.0106, .0112, .0106, .0092], len = [0, 4, 2, -4];
  zs.forEach((z, i) => { const r = rs[i], R = .0285, bz = z * .82 + .001; // palm slab, then 3 phalanges per finger
    ps.push(cap(at(-.040, -.018, bz * .72), ring(24, R + .003, z), .0145, r + .0024, 'handL', M.wrap, .009));
    const k = ring(24, R + .003, z), sc = [.95, 1.05, 1, .8][i], bend = [12, 16, 20, 25][i], step = (p: V3, a: number, l: number): V3 => { const c = Math.cos(a * PI / 180) * l * sc, s = Math.sin(a * PI / 180) * l * sc; return [p[0] + F[0] * c + N[0] * s, p[1] + F[1] * c + N[1] * s, p[2] + z * .05]; };
    const p1 = open ? step(k, bend, .042) : ring(92 + len[i], R + .0035, z), p2 = open ? step(p1, bend + 26, .027) : ring(158 + len[i], R, z * .97), p3 = open ? step(p2, bend + 44, .021) : ring(214 + len[i], R - .002, z * .95), fb = open ? 'handL' : 'fingL';
    ps.push(sph(k, r + .0028, 'handL', M.wrap, .004), cap(k, p1, r + .0006, r, 'handL', M.wrap, .0022), cap(p1, p2, r + .0004, r - .0006, fb, M.skin, .0022), cap(p2, p3, r - .0006, r - .0020, fb, M.skin, .0022)); });
  // thumb: heel pad → over the index and middle fingers
  const t0 = at(-.044, .004, .020), t1 = open ? at(-.022, .020, .046) : at(-.026, .031, .034), t2 = open ? at(.008, .026, .058) : at(.004, .0405, .030), t3 = open ? at(.030, .031, .060) : at(.024, .037, .019), tb = open ? 'handL' : 'thumbL';
  ps.push(cap(t0, t1, .0165, .0135, 'handL', M.wrap, .012), cap(t1, t2, .0125, .0112, tb, M.wrap, .003), cap(t2, t3, .0110, .0092, tb, M.skin, .002), ell(at(-.036, .010, -.018), [.017, .020, .022], 'handL', M.wrap, .012));
  if (!open) ps.push({ ...cap(at(0, 0, -.09), at(0, 0, .09), .0145, .0145, 'handL', M.wrap, .002, 'sub'), mat: M.void });
  const g = sculpt(ps, rig, { res: .0060, ao: .022, pad: .01, weightSharp: 120, displace: (x, y, z) => { const f = (x - G.x) * F[0] + (y - G.y) * F[1]; return f < -.012 ? -.0016 * rid((f + z * .35) * 62) : 0; } });
  trim(g, p => { const f = (p.x - G.x) * F[0] + (p.y - G.y) * F[1], n = (p.x - G.x) * N[0] + (p.y - G.y) * N[1]; return [f + p.z * .35 + .3, Math.atan2(p.z, n) / PI / 2, 1, f < .006 && !(f > -.02 && n > .012) ? 6 : 1]; }); splitKinds(g);
  return paint(g, (p, _n, c) => { c.multiplyScalar(lerp(.75, 1.12, vn(p.x * 60, p.y * 60, p.z * 60))); });
}

/** pale featureless mask: one lacquered shell with a keel, hollow cheeks and a narrow flat chin. The slit, cracks and wear are drawn in the shader (trim kind 7). */
const MW: [number, number][] = [[1.556, .020], [1.572, .031], [1.600, .043], [1.640, .057], [1.690, .0675], [1.735, .0705], [1.770, .062], [1.800, .036]];
const width = (y: number) => { let i = 0; while (i < MW.length - 2 && MW[i + 1][0] < y) i++; const t = clamp((y - MW[i][0]) / (MW[i + 1][0] - MW[i][0]), 0, 1); return lerp(MW[i][1], MW[i + 1][1], t); };
export const maskZ = (x: number, y: number) => { const X = clamp(Math.abs(x) / width(y), 0, 1), prof = .124 - .030 * ss(1.70, 1.80, y) - .10 * Math.pow(ss(1.76, 1.81, y), 2) - .010 * ss(1.61, 1.555, y) + .004 * Math.exp(-(((y - 1.735) / .022) ** 2)); const keel = .0060 * Math.exp(-((x / .011) ** 2)) * ss(1.80, 1.74, y); const cheek = .0085 * Math.exp(-(((Math.abs(x) - .043) / .017) ** 2) - ((y - 1.640) / .036) ** 2), brow = .0050 * Math.exp(-(((Math.abs(x) - .036) / .022) ** 2) - ((y - 1.722) / .015) ** 2); return prof + keel - cheek + brow - .012 * X * X - .070 * Math.pow(X, 5); };
export function mask(rig: BuiltRig) {
  const f = (u: number, v: number): V3 => { const y = lerp(1.556, 1.800, v), a = (u - .5) * 2, w = width(y), x = Math.sign(a) * Math.pow(Math.abs(a), .92) * w; return [x, y, maskZ(x, y)]; };
  const g = part(panel(f, 38, 36, 0, () => [0, 0, 1]), rig, M.mask, 'head', (p): Trim => [p.x, p.y, width(p.y) - Math.abs(p.x), 7], p => lerp(.55, 1, ss(1.555, 1.62, p.y)) * lerp(.80, 1.04, vn(p.x * 24, p.y * 18, 1)) * lerp(.55, 1, ss(0, .012, width(p.y) - Math.abs(p.x))) * lerp(1, .68, Math.exp(-(((Math.abs(p.x) - .045) / .017) ** 2) - ((p.y - 1.636) / .034) ** 2)));
  const inner = sculpt([ell([0, 1.68, -.020], [.080, .108, .092], 'head', M.void, .02), cap([0, 1.50, -.01], [0, 1.62, 0], .056, .052, 'neck', M.under, .03)], rig, { res: .022, ao: 0 });
  skin(inner, rig, p => { const k = ss(1.53, 1.62, p.y); return { head: k, neck: 1 - k }; });
  return [g, inner];
}
