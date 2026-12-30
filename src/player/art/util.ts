/** Shared helpers for the Red Teamer: palette, noise, analytic skin weights, draping, painting. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuiltRig, V3 } from '../../kit/rig';
import { cap, ell, meshSDF, type Mat, type Prim } from '../../kit/sdf';
import { sheet, dress, type WeightFn } from '../../kit/geo';

export const M = {
  coat: { color: '#4c0f14', rough: .86, tex: 'cloth' }, coatDark: { color: '#2d0d11', rough: .9, tex: 'cloth' }, under: { color: '#19171c', rough: .9, tex: 'cloth' }, void: { color: '#050406', rough: 1, tex: 'cloth' },
  leather: { color: '#3a2418', rough: .58, tex: 'leather' }, boot: { color: '#17100e', rough: .55, tex: 'leather' }, sole: { color: '#110e0d', rough: .8, tex: 'leather' },
  lacquer: { color: '#1b1620', rough: .26, metal: .3, tex: 'metal' }, steel: { color: '#b9bcc6', rough: .24, metal: 1, tex: 'metal' }, iron: { color: '#5c5a62', rough: .42, metal: .9, tex: 'metal' }, brass: { color: '#a27a3e', rough: .36, metal: .95, tex: 'metal' },
  mask: { color: '#cfc5b0', rough: .42, tex: 'skin' }, wrap: { color: '#9c8f7a', rough: .92, tex: 'cloth' }, skin: { color: '#8d6552', rough: .62, tex: 'skin' }, cord: { color: '#8a0b12', rough: .7, tex: 'cloth' },
  glass: { color: '#3a0504', rough: .12, emissive: 1, tex: 'glass' }, paper: { color: '#c9b993', rough: .9, tex: 'paper' },
} satisfies Record<string, Mat>;

export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h3 = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** value noise 0..1 */
export function vn(x: number, y: number, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const l = (p: number, q: number, t: number) => p + (q - p) * t; return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), a), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), a), b), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), a), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), a), b), c); }

// ── arm frame (left side; mirror x for right). F down the arm, O outward (back of hand), Z forward ──
export const SH: V3 = [.185, 1.455, -.01], F: V3 = [.574, -.819, 0], O: V3 = [.819, .574, 0];
export const EL = .285, WR = .55; // distance along arm of elbow / wrist
/** point in arm frame: s down the arm, o outward, z forward */
export const armP = (s: number, o: number, z: number): V3 => [SH[0] + F[0] * s + O[0] * o, SH[1] + F[1] * s + O[1] * o, z - .012 + (s > EL ? (s - EL) * .05 : 0)];
export const armSO = (x: number, y: number): [number, number] => { const X = Math.abs(x) - SH[0], Y = y - SH[1]; return [X * F[0] + Y * F[1], X * O[0] + Y * O[1]]; };

// ── body volume, used by the sculpt and to drape loose things over it ──
export const TORSO: Prim[] = [
  ell([0, 1.345, .004], [.158, .175, .112], 'chest', M.coat, .06), ell([0, 1.38, -.045], [.135, .12, .085], 'chest', M.coat, .06), ell([0, 1.13, 0], [.136, .17, .102], 'spine', M.coat, .08), ell([0, .975, -.004], [.156, .13, .122], 'hips', M.coat, .06),
  cap([.04, 1.462, -.008], [.17, 1.448, -.012], .058, .06, 'chest', M.coat, .05), cap([-.04, 1.462, -.008], [-.17, 1.448, -.012], .058, .06, 'chest', M.coat, .05), cap([0, 1.46, -.01], [0, 1.56, 0], .068, .058, 'neck', M.under, .04),
];
const one = (p: Prim, x: number, y: number, z: number) => { if (p.kind === 'ellipsoid') { const s = p.size!, a = (x - p.a![0]) / s[0], b = (y - p.a![1]) / s[1], c = (z - p.a![2]) / s[2], k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / s[0], b / s[1], c / s[2]); return k1 < 1e-9 ? -.1 : k0 * (k0 - 1) / k1; }
  const a = p.a!, b = p.b!, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (p.r! + ((p.r2 ?? p.r!) - p.r!) * h); };
export function volume(ps: Prim[], x: number, y: number, z: number) { let d = 1e3; for (const p of ps) { const e = one(p, x, y, z), k = p.k ?? .02, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; }
const ARMS: Prim[] = [1, -1].map(s => cap([SH[0] * s, SH[1], SH[2]], [(SH[0] + F[0] * .24) * s, SH[1] + F[1] * .24, -.014], .064, .056, 'x', M.coat, .05));
const BODY = [...TORSO, ...ARMS];
/** push p so that it sits at least `off` above the body */
export function drape(p: V3, off: number, exact = false): V3 { let [x, y, z] = p; for (let i = 0; i < 6; i++) { const d = volume(BODY, x, y, z) - off; if (!exact && d >= 0) break; if (Math.abs(d) < 5e-4) break; const e = .004; let gx = volume(BODY, x + e, y, z) - volume(BODY, x - e, y, z), gy = volume(BODY, x, y + e, z) - volume(BODY, x, y - e, z), gz = volume(BODY, x, y, z + e) - volume(BODY, x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; x -= gx / l * d; y -= gy / l * d; z -= gz / l * d; } return [x, y, z]; }

/** Analytic, wide, smooth weights for torso + arms + legs. */
export const bodyW = (p: { x: number; y: number; z: number }): Record<string, number> => {
  const { x, y, z } = p, S = x >= 0 ? 'L' : 'R', ax = Math.abs(x), w: Record<string, number> = {}; const [s, o] = armSO(x, y);
  const armSide = s > .2 && o > -.095; if (y < 1.0 && !armSide) { // legs
    const hip = ss(.84, .99, y + (ax < .05 ? .03 : 0) - (z < -.05 ? .03 : 0)), sd = ss(-.035, .035, x), kn = ss(.445, .555, y), an = ss(.085, .16, y); w.hips = hip; const t = 1 - hip;
    for (const [n, k] of [['L', sd], ['R', 1 - sd]] as [string, number][]) { const q = t * k; if (q < .004) continue; w['thigh' + n] = q * kn; w['shin' + n] = q * (1 - kn) * an; w['foot' + n] = q * (1 - kn) * (1 - an); } return w; }
  const dArm = Math.hypot(o, z + .012, Math.min(s, 0)) - .06, dT = volume(TORSO, x, y, z), arm = armSide ? 1 : s > .26 ? 0 : ss(-.055, .06, dT * 1.15 - dArm + s * .25);
  if (arm > 0) { const el = ss(EL - .055, EL + .055, s), wr = ss(WR - .03, WR + .02, s); w['arm' + S] = arm * (1 - el); w['fore' + S] = arm * el * (1 - wr); w['hand' + S] = arm * el * wr; }
  const r = 1 - arm; if (r > .002) { const c = ss(1.20, 1.34, y), hp = 1 - ss(1.03, 1.16, y), nk = ss(1.49, 1.55, y) * (1 - ss(.07, .11, ax)), cl = ss(.05, .16, ax) * ss(1.34, 1.45, y) * .6; w.hips = r * hp; w.spine = r * (1 - hp) * (1 - c); const top = r * (1 - hp) * c; w.neck = top * nk; w['clav' + S] = top * (1 - nk) * cl; w.chest = top * (1 - nk) * (1 - cl); }
  return w; };

export type Trim = [number, number, number, number]; // s along edge (m), distance to ragged hem, distance to bound edge, kind: 1 cloth 2 plate 3 belt 4 braid 5 blade 6 wrap
export type TrimFn = (p: THREE.Vector3, u: number, v: number) => Trim;
export const NOTRIM: Trim = [0, 1, 1, 1];
const _p = new THREE.Vector3();
export function trim(g: THREE.BufferGeometry, f: TrimFn | Trim) { const P = g.attributes.position, uv = g.attributes.uv, a = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) a.set(Array.isArray(f) ? f : f(_p.fromBufferAttribute(P, i), uv?.getX(i) ?? 0, uv?.getY(i) ?? 0), i * 4); g.setAttribute('aTrim', new THREE.BufferAttribute(a, 4)); return g; }
export function skin(g: THREE.BufferGeometry, rig: BuiltRig, f: (p: THREE.Vector3) => Record<string, number>) { const P = g.attributes.position, I = g.attributes.skinIndex as THREE.BufferAttribute, W = g.attributes.skinWeight as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const e = Object.entries(f(_p.fromBufferAttribute(P, i))).filter(e => e[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), T = e.reduce((a, c) => a + c[1], 0) || 1; for (let j = 0; j < 4; j++) { I.array[i * 4 + j] = e[j] ? rig.index[e[j][0]] : 0; W.array[i * 4 + j] = e[j] ? e[j][1] / T : 0; } } return g; }
/** per-vertex colour multiplier or replacement */
export function paint(g: THREE.BufferGeometry, f: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, s: { rough: number; metal: number }) => void) { const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, S = g.attributes.aSurf, n = new THREE.Vector3(), c = new THREE.Color(), s = { rough: 0, metal: 0 }; for (let i = 0; i < P.count; i++) { n.fromBufferAttribute(N, i); c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); s.rough = S.getX(i); s.metal = S.getY(i); f(_p.fromBufferAttribute(P, i), n, c, s); C.setXYZ(i, c.r, c.g, c.b); S.setX(i, s.rough); S.setY(i, s.metal); } return g; }
/** sheet() whose front always faces `out` */
export function panel(f: (u: number, v: number) => V3, nu: number, nv: number, th: number, out: (p: THREE.Vector3) => V3, closed = false) { const score = (g: THREE.BufferGeometry) => { const P = g.attributes.position, N = g.attributes.normal; let s = 0; for (let i = 0; i < (nu + 1) * (nv + 1); i++) { const o = out(_p.fromBufferAttribute(P, i)); s += N.getX(i) * o[0] + N.getY(i) * o[1] + N.getZ(i) * o[2]; } return s; };
  let g = sheet(f, nu, nv, th, closed); if (score(g) < 0) { g = sheet((u, v) => f(1 - u, v), nu, nv, th, closed); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } return g; }
export function part(g: THREE.BufferGeometry, rig: BuiltRig, mat: Mat, bone: string | WeightFn, t: TrimFn | Trim = NOTRIM, tint?: (p: THREE.Vector3, u: number, v: number) => number) { dress(g, rig, mat, bone, tint); return trim(g, t); }
const KEEP = new Set(['position', 'normal', 'color', 'aSurf', 'skinIndex', 'skinWeight', 'aTrim']);
export function join(gs: THREE.BufferGeometry[]) { for (const g of gs) { if (!g.attributes.aTrim) trim(g, NOTRIM); for (const a of Object.keys(g.attributes)) if (!KEEP.has(a)) g.deleteAttribute(a); } const m = mergeGeometries(gs, false); if (!m) throw new Error('player merge'); return m; }
/** mirror finished geometry across X and swap L/R bones */
export function flipX(g: THREE.BufferGeometry, rig: BuiltRig) { const o = g.clone(), P = o.attributes.position, N = o.attributes.normal, I = o.attributes.skinIndex as THREE.BufferAttribute; const map = rig.bones.map((b, i) => { const n = b.name, m = n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n; return rig.index[m] ?? i; }); for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < I.array.length; i++) I.array[i] = map[I.array[i]]; const x = o.index!.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } return o; }
/** makes triangle winding agree with the normals (safe whichever way the kit winds) */
export function wind(g: THREE.BufferGeometry) { const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index!.array; let s = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; s += Math.sign((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2]); } if (s < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return g; }
/** drops triangles hidden under other layers */
export function cull(g: THREE.BufferGeometry, hidden: (x: number, y: number, z: number) => boolean) { const P = g.attributes.position.array, I = g.index!.array, J: number[] = []; const h = new Uint8Array(P.length / 3); for (let i = 0; i < h.length; i++) h[i] = hidden(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) ? 1 : 0; for (let i = 0; i < I.length; i += 3) if (!(h[I[i]] && h[I[i + 1]] && h[I[i + 2]])) J.push(I[i], I[i + 1], I[i + 2]); g.setIndex(J); return g; }
/** SDF sculpt with correct winding */
export const sculpt: typeof meshSDF = (p, r, o) => wind(meshSDF(p, r, o));
/** Trim kinds must be constant per triangle: duplicates vertices along borders between kinds. */
export function splitKinds(g: THREE.BufferGeometry) { const T = g.attributes.aTrim, I = Array.from(g.index!.array), add: number[] = [], kind: number[] = []; const n = T.count; const map = new Map<string, number>(); for (let i = 0; i < I.length; i += 3) { const k = [T.getW(I[i]), T.getW(I[i + 1]), T.getW(I[i + 2])]; if (k[0] === k[1] && k[1] === k[2]) continue; const m = Math.max(k[0], k[1], k[2]); for (let j = 0; j < 3; j++) if (k[j] !== m) { const key = I[i + j] + ':' + m; let q = map.get(key); if (q === undefined) { q = n + add.length; add.push(I[i + j]); kind.push(m); map.set(key, q); } I[i + j] = q; } }
  if (!add.length) return g; for (const name of Object.keys(g.attributes)) { const a = g.attributes[name] as THREE.BufferAttribute, s = a.itemSize, C = a.array.constructor as any, b = new C((n + add.length) * s); b.set(a.array); add.forEach((v, i) => { for (let c = 0; c < s; c++) b[(n + i) * s + c] = a.array[v * s + c]; if (name === 'aTrim') b[(n + i) * s + 3] = kind[i]; }); g.setAttribute(name, new THREE.BufferAttribute(b, s)); } g.setIndex(I); return g; }
