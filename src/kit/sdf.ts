/** SDF sculpting → skinned, coloured, AO-baked geometry (surface nets). Every primitive carries bone + material, so skin weights and colour blends come for free. */
import * as THREE from 'three';
import type { BuiltRig, V3 } from './rig';

/** tex: which procedural detail the character shader applies. See materials.ts */
export const TEX = { skin: 0, cloth: 1, leather: 2, metal: 3, bone: 4, flesh: 5, hair: 6, stone: 7, paper: 8, glass: 9 } as const;
export interface Mat { color: THREE.ColorRepresentation; rough?: number; metal?: number; emissive?: number /* 0..1, glows in own colour */; tex?: keyof typeof TEX }
export interface Prim {
  kind: 'sphere' | 'ellipsoid' | 'capsule' | 'box' | 'torus' | 'custom';
  a?: V3; b?: V3;            // capsule: endpoints; others: a = centre
  r?: number; r2?: number;   // capsule: radius at a / b (round cone); torus: major r, minor r2; box: r = corner rounding
  size?: V3;                 // ellipsoid radii / box half extents
  rot?: V3;                  // Euler degrees (box / ellipsoid / torus)
  fn?: (x: number, y: number, z: number) => number; bound?: { c: V3; r: number }; // custom
  bone: string | Record<string, number>;
  mat: Mat; k?: number;      // smooth-blend radius with what came before (default 0.02)
  op?: 'add' | 'sub' | 'int';
}
interface CP extends Prim { q?: number[]; c: V3; br: number; col: THREE.Color; bi: [number, number][] }
export interface MeshOpts { res?: number /* voxel size m */; pad?: number; displace?: (x: number, y: number, z: number) => number; ao?: number /* metres reach, 0 = off */; weightSharp?: number }

function ev(p: CP, x: number, y: number, z: number): number {
  let X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2];
  if (p.kind === 'capsule') { const a = p.a!, b = p.b!, r1 = p.r!, r2 = p.r2 ?? r1; const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const l2 = bx * bx + by * by + bz * bz; let h = l2 > 0 ? (px * bx + py * by + pz * bz) / l2 : 0; h = h < 0 ? 0 : h > 1 ? 1 : h; const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h); }
  if (p.kind === 'custom') return p.fn!(x, y, z);
  if (p.q) { const q = p.q, a = q[0] * X + q[1] * Y + q[2] * Z, b = q[3] * X + q[4] * Y + q[5] * Z, c = q[6] * X + q[7] * Y + q[8] * Z; X = a; Y = b; Z = c; }
  switch (p.kind) {
    case 'sphere': return Math.sqrt(X * X + Y * Y + Z * Z) - p.r!;
    case 'ellipsoid': { const s = p.size!, a = X / s[0], b = Y / s[1], c = Z / s[2], k0 = Math.sqrt(a * a + b * b + c * c), d = X / (s[0] * s[0]), e = Y / (s[1] * s[1]), f = Z / (s[2] * s[2]), k1 = Math.sqrt(d * d + e * e + f * f); return k1 < 1e-9 ? -Math.min(...s) : k0 * (k0 - 1) / k1; }
    case 'box': { const s = p.size!, r = p.r ?? 0, qx = Math.abs(X) - s[0] + r, qy = Math.abs(Y) - s[1] + r, qz = Math.abs(Z) - s[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; }
    case 'torus': { const h = Math.hypot(X, Z) - p.r!; return Math.hypot(h, Y) - p.r2!; }
  }
  return 1e9;
}
function prep(p: Prim, rig: BuiltRig | null): CP {
  const c: V3 = p.kind === 'capsule' ? [(p.a![0] + p.b![0]) / 2, (p.a![1] + p.b![1]) / 2, (p.a![2] + p.b![2]) / 2] : p.kind === 'custom' ? p.bound!.c : p.a ?? [0, 0, 0];
  const br = p.kind === 'capsule' ? Math.hypot(p.b![0] - p.a![0], p.b![1] - p.a![1], p.b![2] - p.a![2]) / 2 + Math.max(p.r!, p.r2 ?? 0) : p.kind === 'custom' ? p.bound!.r : p.kind === 'sphere' ? p.r! : p.kind === 'torus' ? p.r! + p.r2! : p.kind === 'box' ? Math.hypot(...p.size!) : Math.max(...p.size!);
  let q: number[] | undefined; if (p.rot) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot.map(v => v * Math.PI / 180) as V3)).invert().elements; q = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; }
  const bones = typeof p.bone === 'string' ? { [p.bone]: 1 } : p.bone;
  return { ...p, c, br, q, col: new THREE.Color(p.mat.color), bi: rig ? Object.entries(bones).map(([n, w]) => { if (!(n in rig.index)) throw new Error('sdf: unknown bone ' + n); return [rig.index[n], w]; }) : [] };
}
const fold = (ps: CP[], x: number, y: number, z: number) => { let d = 1e3; for (let i = 0; i < ps.length; i++) { const p = ps[i], e = ev(p, x, y, z), k = p.k ?? 0.02;
  if (p.op === 'sub') { const n = -e; const h = Math.max(k - Math.abs(d - n), 0) / (k || 1); d = Math.max(d, n) + h * h * k * .25; } else if (p.op === 'int') { const h = Math.max(k - Math.abs(d - e), 0) / (k || 1); d = Math.max(d, e) + h * h * k * .25; }
  else { const h = Math.max(k - Math.abs(d - e), 0) / (k || 1); d = Math.min(d, e) - h * h * k * .25; } } return d; };

/** Attributes: position, normal, color(rgb, AO multiplied in), aSurf(rough, metal, emissive, tex), skinIndex, skinWeight. */
export function meshSDF(prims: Prim[], rig: BuiltRig | null, o: MeshOpts = {}): THREE.BufferGeometry {
  const res = o.res ?? 0.012, ps = prims.map(p => prep(p, rig)), disp = o.displace, pad = (o.pad ?? 0.03) + res * 2;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of ps) if (p.op !== 'sub' && p.op !== 'int') for (let i = 0; i < 3; i++) {
    let l = p.c[i] - p.br, h = p.c[i] + p.br; if (p.kind === 'capsule') { const m = Math.max(p.r!, p.r2 ?? 0); l = Math.min(p.a![i], p.b![i]) - m; h = Math.max(p.a![i], p.b![i]) + m; } else if (p.kind === 'ellipsoid' && !p.rot) { l = p.c[i] - p.size![i]; h = p.c[i] + p.size![i]; } lo[i] = Math.min(lo[i], l - pad); hi[i] = Math.max(hi[i], h + pad); }
  const N = lo.map((l, i) => Math.ceil((hi[i] - l) / res) + 1), nx = N[0], ny = N[1], nz = N[2]; if (nx * ny * nz > 6e7) throw new Error(`sdf grid too big ${N}`);
  const F = new Float32Array(nx * ny * nz).fill(1), B = 8, id = (x: number, y: number, z: number) => x + nx * (y + ny * z), lists = new Map<number, CP[]>(), bx = Math.ceil(nx / B), by = Math.ceil(ny / B);
  const act: number[] = [], brad = B * res * .87;
  for (let Z = 0; Z < nz; Z += B) for (let Y = 0; Y < ny; Y += B) for (let X = 0; X < nx; X += B) { const cx = lo[0] + (X + B / 2) * res, cy = lo[1] + (Y + B / 2) * res, cz = lo[2] + (Z + B / 2) * res; const l: CP[] = []; let any = false;
    for (const p of ps) if (Math.hypot(cx - p.c[0], cy - p.c[1], cz - p.c[2]) < p.br + brad + (p.k ?? .02) + .05 && ev(p, cx, cy, cz) < brad * 1.6 + (p.k ?? .02) + .04) { l.push(p); if (!p.op || p.op === 'add') any = true; }
    if (!any) continue; lists.set(X / B + bx * (Y / B + by * (Z / B)), l); act.push(X, Y, Z);
    for (let z = Z; z < Math.min(Z + B, nz); z++) for (let y = Y; y < Math.min(Y + B, ny); y++) for (let x = X; x < Math.min(X + B, nx); x++) { const wx = lo[0] + x * res, wy = lo[1] + y * res, wz = lo[2] + z * res; let d = fold(l, wx, wy, wz); if (disp && Math.abs(d) < .06) d += disp(wx, wy, wz); F[id(x, y, z)] = d; } }
  const vi = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [], V: number[] = [], I: number[] = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let a = 0; a < act.length; a += 3) for (let z = act[a + 2]; z < Math.min(act[a + 2] + B, nz - 1); z++) for (let y = act[a + 1]; y < Math.min(act[a + 1] + B, ny - 1); y++) for (let x = act[a]; x < Math.min(act[a] + B, nx - 1); x++) {
    let mask = 0; const g = [0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { g[i] = F[id(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (g[i] < 0) mask |= 1 << i; } if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [i, j] of E) { if ((g[i] < 0) === (g[j] < 0)) continue; const t = g[i] / (g[i] - g[j]); sx += (i & 1) + ((j & 1) - (i & 1)) * t; sy += (i >> 1 & 1) + ((j >> 1 & 1) - (i >> 1 & 1)) * t; sz += (i >> 2) + ((j >> 2) - (i >> 2)) * t; n++; }
    vi[id(x, y, z)] = P.length / 3; P.push(lo[0] + (x + sx / n) * res, lo[1] + (y + sy / n) * res, lo[2] + (z + sz / n) * res); V.push(x, y, z); }
  for (let v = 0; v < V.length; v += 3) { const x = V[v], y = V[v + 1], z = V[v + 2], c = F[id(x, y, z)] < 0;
    const q = (a: number, b: number, d: number, e: number, flip: boolean) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? I.push(a, d, b, a, e, d) : I.push(a, b, d, a, d, e); };
    if (y > 0 && z > 0 && c !== F[id(x + 1, y, z)] < 0) q(vi[id(x, y, z)], vi[id(x, y - 1, z)], vi[id(x, y - 1, z - 1)], vi[id(x, y, z - 1)], !c);
    if (x > 0 && z > 0 && c !== F[id(x, y + 1, z)] < 0) q(vi[id(x, y, z)], vi[id(x, y, z - 1)], vi[id(x - 1, y, z - 1)], vi[id(x - 1, y, z)], !c);
    if (x > 0 && y > 0 && c !== F[id(x, y, z + 1)] < 0) q(vi[id(x, y, z)], vi[id(x - 1, y, z)], vi[id(x - 1, y - 1, z)], vi[id(x, y - 1, z)], !c); }
  const nv = P.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), surf = new Float32Array(nv * 4), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), h = res * .6, ao = o.ao ?? .1, sharp = o.weightSharp ?? 45;
  const tw = new Map<number, number>();
  for (let v = 0; v < nv; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], l = lists.get(Math.floor(V[v * 3] / B) + bx * (Math.floor(V[v * 3 + 1] / B) + by * Math.floor(V[v * 3 + 2] / B)))!;
    const f = (a: number, b: number, c: number) => fold(l, a, b, c) + (disp ? disp(a, b, c) : 0);
    let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h); const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; nor.set([gx, gy, gz], v * 3);
    let occ = 1; if (ao) { let s = 0; for (let i = 1; i <= 4; i++) { const t = ao * i / 4; s += Math.max(0, t - f(x + gx * t, y + gy * t, z + gz * t)) / t / (1 << (i - 1)); } occ = THREE.MathUtils.clamp(1 - s * .6, .15, 1); }
    let W = 0, r = 0, g = 0, b = 0, ro = 0, me = 0, em = 0, best = 1e9, tex = 0; tw.clear();
    for (const p of l) { const d = ev(p, x, y, z); if (p.op === 'sub') { if (Math.abs(d) < res * 1.5) { /* carved faces take the cutter's material */ const w = 40; W += w; r += p.col.r * w; g += p.col.g * w; b += p.col.b * w; ro += (p.mat.rough ?? .8) * w; me += (p.mat.metal ?? 0) * w; em += (p.mat.emissive ?? 0) * w; best = -1; tex = TEX[p.mat.tex ?? 'skin']; } continue; } if (p.op === 'int') continue;
      const dd = Math.max(d, 0), w = Math.exp(-dd * 260); W += w; r += p.col.r * w; g += p.col.g * w; b += p.col.b * w; ro += (p.mat.rough ?? .8) * w; me += (p.mat.metal ?? 0) * w; em += (p.mat.emissive ?? 0) * w; if (d < best) { best = d; tex = TEX[p.mat.tex ?? 'skin']; }
      const bw = Math.exp(-dd * sharp); if (bw > .002) for (const [i, k] of p.bi) tw.set(i, (tw.get(i) ?? 0) + bw * k); }
    W = W || 1; col.set([r / W * occ, g / W * occ, b / W * occ], v * 3); surf.set([ro / W, me / W, em / W, tex], v * 4);
    if (rig) { const s = [...tw].sort((a, b) => b[1] - a[1]).slice(0, 4), T = s.reduce((a, c) => a + c[1], 0) || 1; s.forEach(([i, w], j) => { si[v * 4 + j] = i; sw[v * 4 + j] = w / T; }); if (!s.length) sw[v * 4] = 1; } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('aSurf', new THREE.BufferAttribute(surf, 4));
  if (rig) { G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); } G.setIndex(I); return G;
}

// ── authoring helpers ──
export const cap = (a: V3, b: V3, r: number, r2: number, bone: Prim['bone'], mat: Mat, k = .02, op?: Prim['op']): Prim => ({ kind: 'capsule', a, b, r, r2, bone, mat, k, op });
export const ell = (a: V3, size: V3, bone: Prim['bone'], mat: Mat, k = .02, rot?: V3, op?: Prim['op']): Prim => ({ kind: 'ellipsoid', a, size, bone, mat, k, rot, op });
export const box = (a: V3, size: V3, r: number, bone: Prim['bone'], mat: Mat, k = .005, rot?: V3, op?: Prim['op']): Prim => ({ kind: 'box', a, size, r, bone, mat, k, rot, op });
export const sph = (a: V3, r: number, bone: Prim['bone'], mat: Mat, k = .02, op?: Prim['op']): Prim => ({ kind: 'sphere', a, r, bone, mat, k, op });
export const tor = (a: V3, r: number, r2: number, bone: Prim['bone'], mat: Mat, k = .01, rot?: V3): Prim => ({ kind: 'torus', a, r, r2, bone, mat, k, rot });
/** duplicates primitives across X with L↔R bones swapped */
export function mirror(ps: Prim[]): Prim[] { const sw = (n: string) => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n, mx = (v?: V3): V3 | undefined => v && [-v[0], v[1], v[2]];
  return ps.flatMap(p => [p, { ...p, a: mx(p.a), b: mx(p.b), rot: p.rot && [p.rot[0], -p.rot[1], -p.rot[2]] as V3, fn: p.fn && ((x, y, z) => p.fn!(-x, y, z)), bound: p.bound && { c: mx(p.bound.c)!, r: p.bound.r }, bone: typeof p.bone === 'string' ? sw(p.bone) : Object.fromEntries(Object.entries(p.bone).map(([n, w]) => [sw(n), w])) } as Prim]); }
