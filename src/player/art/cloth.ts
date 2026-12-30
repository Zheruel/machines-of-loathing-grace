/** Cloth panels: two coat tails, hood with drooping tip, ragged mantle, red cords. Plus their spring bones. */
import * as THREE from 'three'; import type { BoneDef, BuiltRig, V3 } from '../../kit/rig';
import { chainBones, tube, type WeightFn } from '../../kit/geo';
import { M, bodyW, clamp, drape, lerp, panel, part, ss, vn, type Trim } from './util';

const PI = Math.PI, D = PI / 180, rid = (t: number) => Math.abs(Math.sin(PI * t));
// ── coat tails ── theta: 0 front, 90 = left (+X), 180 back
export const TM = 7, TL = 5, WAIST = 1.045;
interface Tail { id: string; a0: number; a1: number; len: (u: number) => number; off: number }
export const TAILS: Tail[] = [
  { id: 'tl', a0: 10, a1: 191, off: .018, len: u => lerp(.60, .90, ss(.05, .75, u)) - .05 * ss(.85, 1, u) },          // left: long, almost ankle length at the back
  { id: 'tr', a0: -21, a1: -171, off: .008, len: u => lerp(.50, .63, ss(.0, .5, u)) - .10 * ss(.55, 1, u) + .10 * ss(.86, 1, u) }, // right: cut short, thigh to knee
];
const skirt = (th: number, d: number, off: number): V3 => { const rx = .163 + .15 * d + .022 * ss(.04, .22, d) + off, rz = .129 + .19 * d + off, back = Math.max(0, -Math.cos(th)); return [Math.sin(th) * rx, WAIST - d, Math.cos(th) * rz - .012 - back * d * .05]; };
const tailBone = (t: Tail) => (m: number, k: number): V3 => { const u = m / (TM - 1); return skirt(lerp(t.a0, t.a1, u) * D, .01 + (t.len(u) - .01) * k, t.off); };

export const EXTRA: BoneDef[] = [
  ...TAILS.flatMap(t => chainBones(t.id, 'hips', TM, TL, tailBone(t))),
  ...chainBones('tip', 'head', 1, 4, (_m, t) => [0, 1.752 - .165 * t * t - .02 * t, -.135 - .115 * t + .02 * t * t]),
  ...chainBones('cord', 'chest', 2, 7, (m, t) => [m ? -.034 : .022, 1.315 - (m ? .44 : .60) * t, -.176 - .11 * t]),
  ...chainBones('tassel', 'weaponR', 1, 4, (_m, t) => [-.5401, .9473 - .262 - .16 * t, .012]),
];
/** symmetric joint blending along chain links */
const linkW = (names: (l: number) => string, L: number, v: number, k: number, w: Record<string, number>) => { const y = clamp(v, 0, 1) * (L - 1), l = Math.min(Math.floor(y), L - 2), f = y - l, r = .42; let a = 0, b = 0; if (f < r && l > 0) a = .5 * (1 - f / r); if (f > 1 - r && l < L - 2) b = .5 * (f - 1 + r) / r; const add = (n: string, q: number) => { if (q > 0) w[n] = (w[n] ?? 0) + q * k; }; add(names(l), 1 - a - b); if (l > 0) add(names(l - 1), a); add(names(l + 1), b); };
const tailW = (id: string): WeightFn => (_p, u, v) => { const x = u * (TM - 1), a = Math.min(Math.floor(x), TM - 2), f = x - a, top = 1 - ss(.015, .14, v), w: Record<string, number> = { hips: top }; linkW(l => `${id}${a}_${l}`, TL, v, (1 - top) * (1 - f), w); linkW(l => `${id}${a + 1}_${l}`, TL, v, (1 - top) * f, w); return w; };

export function tails(rig: BuiltRig) {
  return TAILS.map((t, ti) => { const nu = 66, nv = 34, arc = Math.abs(t.a1 - t.a0) * D * .24;
    const rag = (u: number) => { const n = vn(u * 10 + ti * 7, 1.5), sp = vn(u * 30, ti * 3 + .5); return -.14 * n * n - .075 * Math.pow(sp, 3) + .05; }; // tears of different depth
    const f = (u: number, v: number): V3 => { const L = t.len(u) + rag(u), d = -.012 + (L + .012) * v, th = lerp(t.a0, t.a1, u) * D, p = skirt(th, d, t.off), g = ss(.02, .55, d), wob = vn(u * 4 + ti * 5, d * 3.2), n = vn(u * 9, d * 7, ti);
      const pl = (rid(u * 7.5 + .9 * Math.sin(u * 5 + ti) + wob * .9 + d * .35) - .55) * lerp(.004, .046, g) + (rid(u * 17 + wob * 2.2 - d * .8) - .5) * .008 * ss(.0, .2, d) + (n - .5) * .018 * g; const hem = (vn(u * 11 + 3, ti * 9) - .5) * .05 * ss(.75, 1, v), nx = Math.sin(th), nz = Math.cos(th); return [p[0] + nx * (pl + hem), p[1], p[2] + nz * (pl + hem)]; };
    const flip = (g: THREE.BufferGeometry) => g; const out = (p: THREE.Vector3): V3 => [p.x, 0, p.z + .012];
    const g = panel(f, nu, nv, 0, out);
    return flip(part(g, rig, M.coat, tailW(t.id), (_p, u, v): Trim => { const L = t.len(u) + rag(u); return [u * arc * (1 + v * .6) + v * L, (1 - v) * L, Math.min(u, 1 - u) * arc * (1 + v * .6), 1]; }, (p, u, v) => { const L = t.len(u), d = v * L, pl = rid(u * 7.5 + .9 * Math.sin(u * 5 + ti) + vn(u * 4 + ti * 5, d * 3.2) * .9 + d * .35); return lerp(.42, 1.12, Math.pow(pl, .6)) * lerp(1, .50, ss(.45, 1, v) * (.55 + .45 * vn(p.x * 14, p.y * 10, p.z * 14))) * lerp(.55, 1, ss(0, .10, v)); })); });
}

// ── hood ── v: 0 face opening → 1 drooping tip. phi: 0 crown, ±PI chin
const HK: [number, V3, number, number, number][] = [ // v, centre, rx, ry, gap at the chin (deg removed each side)
  [0, [0, 1.660, .132], .090, .124, 36], [.10, [0, 1.664, .112], .106, .134, 30], [.32, [0, 1.664, .035], .122, .140, 12], [.52, [0, 1.662, -.045], .123, .137, 0], [.70, [0, 1.676, -.118], .092, .108, 0], [.82, [0, 1.694, -.168], .052, .060, 0], [.92, [0, 1.655, -.216], .026, .030, 0], [1, [0, 1.572, -.236], .006, .008, 0]];
const hoodAt = (v: number) => { let i = 0; while (i < HK.length - 2 && HK[i + 1][0] < v) i++; const a = HK[i], b = HK[i + 1], p = HK[Math.max(i - 1, 0)], q = HK[Math.min(i + 2, HK.length - 1)], t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); const cr = (w: number, x: number, y: number, z: number) => { const m0 = (y - w) / ((b[0] - p[0]) || 1) * (b[0] - a[0]), m1 = (z - x) / ((q[0] - a[0]) || 1) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y + (t3 - t2) * m1; };
  const g = (f: (k: typeof a) => number) => cr(f(p), f(a), f(b), f(q)); return { c: [0, g(k => k[1][1]), g(k => k[1][2])] as V3, rx: g(k => k[2]), ry: g(k => k[3]), gap: Math.max(0, g(k => k[4])) }; };
export function hood(rig: BuiltRig) {
  const f = (u: number, v: number): V3 => { const h = hoodAt(v), ph = (u - .5) * 2 * (PI - h.gap * D), body = ss(0, .12, v) * (1 - ss(.72, .95, v)); const wob = vn(u * 5, v * 4, 4);
    let k = (rid(u * 6.5 + Math.sin(v * 5) * .55 + wob) - .5) * .011 * body + (rid(v * 7 + Math.abs(u - .5) * 6 + wob * 1.4) - .5) * .010 * ss(.18, .42, Math.abs(u - .5)) * (1 - ss(.8, .95, v)); const roll = Math.exp(-(((v - .035) / .03) ** 2)) * .007; k += roll; if (v < .012) k -= .006;
    const peak = Math.pow(Math.max(0, Math.cos(ph)), 5); const sq = 1 - .10 * Math.pow(Math.sin(ph), 2) * Math.max(0, -Math.cos(ph)) ; // pointed crown
    const front = (1 - ss(0, .25, v)); return [Math.sin(ph) * (h.rx + k) * sq + .004 * Math.sin(v * 9), h.c[1] + Math.cos(ph) * (h.ry + k) + peak * .016 * (1 - ss(.75, 1, v)), h.c[2] + front * (peak * .026 - .050 * Math.pow(Math.abs(Math.sin(ph / 2)), 3)) + k * .3]; };
  const g = panel(f, 56, 46, 0, p => { const h = hoodAt(clamp(.4 - (p.z) * 2.6, .02, .98)); return [p.x, p.y - h.c[1], -.0]; });
  return part(g, rig, M.coatDark, (p, _u, v) => { const w: Record<string, number> = {}, t = ss(.66, .80, v), nk = (1 - ss(1.50, 1.60, p.y)) * (1 - t); w.neck = nk * .7; w.chest = nk * .3; w.head = (1 - nk) * (1 - t); if (t > 0) linkW(l => `tip0_${l}`, 4, clamp((v - .72) / .28, 0, 1), t, w); return w; },
    (_p, u, v) => [(u + v) * .55, 1, v * .42, 1], (p, u, v) => lerp(.55, 1.12, Math.pow(rid(u * 6.5 + Math.sin(v * 5) * .55 + vn(u * 5, v * 4, 4)), .55)) * lerp(.8, 1.08, vn(p.x * 18, p.y * 18, p.z * 18)) * (1 - .35 * ss(.85, 1, v)));
}

// ── mantle ── ragged shoulder cape with a rolled cowl, longer over the right (sword) shoulder and back
export function mantle(rig: BuiltRig) {
  const f = (u: number, v: number): V3 => { const th = u * 2 * PI, sx = Math.sin(th), cz = Math.cos(th), back = Math.max(0, -cz), right = Math.max(0, -sx), left = Math.max(0, sx), rag = -.085 * Math.pow(vn(u * 19, 4), 2) - .04 * Math.pow(vn(u * 60 + 9, 2), 3);
    const len = .185 + .105 * back + .125 * right * (1 - .4 * Math.max(0, cz)) + .012 * left - .03 * Math.max(0, cz) + rag; const fold = rid(u * 15 + vn(u * 7, v * 2, 1) * 1.6) - .5;
    if (v < .26) { const t = v / .26, a = lerp(-1.9, 1.75, t), R = .028; return [sx * (.108 + Math.cos(a) * R + fold * .006), 1.532 + Math.sin(a) * -R * -1 - .016 * Math.max(0, cz) + .012 * back + .006 * Math.sin(th * 3 + 1), cz * (.098 + Math.cos(a) * R + fold * .006) + .004]; }
    const t = (v - .26) / .74, d = t * len, r = .112 + d * .96, y0 = 1.512 - Math.max(0, cz) * .016 + .012 * back; let p: V3 = [sx * r * 1.12, y0 - d * .42 - d * d * 1.5, cz * r * .92]; const o = lerp(.020, .022, t) + (fold * .5 + .3) * lerp(.010, .026, t) + .016 * right * ss(.3, .8, t); p = drape(p, o, true); const lift = ss(.55, 1, t) * (.004 + .018 * vn(u * 12, 7)); p[1] -= Math.max(0, d - .11) * .35; return [p[0] + sx * lift, p[1], p[2] + cz * lift]; };
  const g = panel(f, 88, 26, 0, p => [p.x * 1.1, (p.y - 1.44), p.z], true);
  return part(g, rig, M.coatDark, p => bodyW(p), (_p, u, v) => [u * 1.1 + v * .2, (1 - v) * .24, 1, 1], (p, u, v) => lerp(.50, 1.1, Math.pow(rid(u * 15 + vn(u * 7, Math.max(v, 0) * 2, 1) * 1.6), .6)) * lerp(.75, 1.05, vn(p.x * 16, p.y * 16, p.z * 16)) * (v < .26 ? lerp(.45, 1, ss(.02, .16, v)) : lerp(.62, 1, ss(.26, .40, v))) * lerp(1, .72, ss(.7, 1, v)));
}

// ── cords ──
export function cords(rig: BuiltRig) {
  const R = .0072, out: THREE.BufferGeometry[] = [], KN: V3 = [-.004, 1.325, -.160];
  const cord = (pts: V3[], w: string | WeightFn, seg: number, r: number | ((t: number) => number) = R, len = .8) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), c = new THREE.Vector3(); out.push(part(tube(pts, typeof r === 'number' ? () => r : r, { seg, sides: 6 }), rig, M.cord, typeof w === 'string' ? w : (_p, u, v) => w(cv.getPoint(v, c), u, v), // weight by the centre line: the cord never flattens
    (_p, u, v) => [v * len, u, 1, 4])); };
  const loop = (s: number): V3[] => { const raw: V3[] = [KN, [.075 * s, 1.375, -.16], [.125 * s, 1.44, -.085], [.135 * s, 1.50, -.01], [.135 * s, 1.44, .08], [.150 * s, 1.35, .10], [.165 * s, 1.27, .055], [.165 * s, 1.23, 0], [.135 * s, 1.235, -.075], [.065 * s, 1.280, -.15], KN]; const c = new THREE.CatmullRomCurve3(raw.map(p => new THREE.Vector3(...p))); return Array.from({ length: 30 }, (_, i) => { const p = c.getPoint(i / 29); return drape([p.x, p.y, p.z], lerp(.014, .050, Math.max(ss(1.33, 1.42, p.y), ss(1.22, 1.27, p.y) * ss(.02, -.05, p.z))), true); }); };
  for (const s of [1, -1]) cord(loop(s), p => { const w = bodyW(p), S = s > 0 ? 'L' : 'R', a = (w['arm' + S] ?? 0) + (w['fore' + S] ?? 0); delete w['arm' + S]; delete w['fore' + S]; w['clav' + S] = (w['clav' + S] ?? 0) + a * .35; w.chest = (w.chest ?? 0) + a * .65; return w; }, 60, R, 1.0);
  // knot: three wraps + two bows
  for (const [a, b] of [[0, .9], [1.1, -.4], [2.2, .3]]) cord(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 2 * PI + a; return [KN[0] + Math.cos(t) * .017, KN[1] + Math.sin(t) * .013 + b * .006, KN[2] - .012 + Math.sin(t * 2 + a) * .008] as V3; }), 'chest', 16, .0066, .12);
  for (const s of [1, -1]) cord([[KN[0], KN[1], KN[2] - .012], [s * .035, 1.352, -.184], [s * .062, 1.325, -.186], [s * .045, 1.292, -.186], [KN[0], KN[1] - .004, KN[2] - .014]], 'chest', 18, .0058, .2);
  for (let m = 0; m < 2; m++) { const bone = (l: number) => rig.rest[`cord${m}_${l}`].toArray() as V3, pts: V3[] = [[KN[0], KN[1], KN[2] - .012], ...[0, 1, 2, 3, 4, 5, 6].map(bone)], w = (p: THREE.Vector3): Record<string, number> => { const v = (rig.rest[`cord${m}_0`].y - p.y) / (rig.rest[`cord${m}_0`].y - rig.rest[`cord${m}_6`].y), o: Record<string, number> = {}; if (v <= 0) return { chest: 1 }; linkW(l => `cord${m}_${l}`, 7, v, 1, o); return o; };
    cord(pts, w, 60, .0066, m ? .6 : .74); const e = bone(6); cord([[e[0], e[1] + .004, e[2]], [e[0], e[1] - .018, e[2]]], () => ({ [`cord${m}_5`]: 1 }), 5, t => .0085 + .004 * Math.sin(t * PI), .03);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, q = i % 3 ? 1 : .4; out.push(part(tube([[e[0], e[1] - .014, e[2]], [e[0] + Math.cos(a) * .008 * q, e[1] - .045, e[2] + Math.sin(a) * .008 * q], [e[0] + Math.cos(a) * .013 * q, e[1] - .078 - .012 * vn(i, m), e[2] + Math.sin(a) * .013 * q]], t => .0034 * (1 - t * .55), { seg: 4, sides: 4 }), rig, M.cord, () => ({ [`cord${m}_5`]: 1 }))); } }
  return out;
}
