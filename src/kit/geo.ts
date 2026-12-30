/** Non-SDF geometry that merges with meshSDF output (same attributes): tubes, lofts, cloth panels, blades, raw three geometries. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BuiltRig, V3, BoneDef } from './rig';
import { TEX, type Mat } from './sdf';

export type WeightFn = (p: THREE.Vector3, u: number, v: number) => Record<string, number>;
/** Adds color / aSurf / skin attributes to any BufferGeometry so it can be merged & skinned. */
export function dress(g: THREE.BufferGeometry, rig: BuiltRig | null, mat: Mat, bone: string | WeightFn, tint?: (p: THREE.Vector3, u: number, v: number) => number): THREE.BufferGeometry {
  const n = g.attributes.position.count, c = new THREE.Color(mat.color), col = new Float32Array(n * 3), s = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new THREE.Vector3(), uv = g.attributes.uv;
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(g.attributes.position, i); const u = uv?.getX(i) ?? 0, v = uv?.getY(i) ?? 0, k = tint ? tint(p, u, v) : 1; col.set([c.r * k, c.g * k, c.b * k], i * 3); s.set([mat.rough ?? .8, mat.metal ?? 0, mat.emissive ?? 0, TEX[mat.tex ?? 'skin']], i * 4);
    if (rig) { const w = typeof bone === 'string' ? [[bone, 1] as [string, number]] : Object.entries(bone(p, u, v)).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); const T = w.reduce((a, e) => a + e[1], 0) || 1; w.forEach(([b, k], j) => { if (!(b in rig.index)) throw new Error('dress: unknown bone ' + b); si[i * 4 + j] = rig.index[b]; sw[i * 4 + j] = k / T; }); } }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(s, 4)); if (rig) { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  if (!g.attributes.normal) g.computeVertexNormals(); if (!g.index) g.setIndex([...Array(n).keys()]); return g;
}
export function merge(gs: THREE.BufferGeometry[]): THREE.BufferGeometry { const keep = new Set(['position', 'normal', 'color', 'aSurf', 'skinIndex', 'skinWeight']); for (const g of gs) for (const a of Object.keys(g.attributes)) if (!keep.has(a)) g.deleteAttribute(a); const m = mergeGeometries(gs, false); if (!m) throw new Error('merge failed: attribute mismatch'); return m; }

/** Tube along points with varying radius; cross-section can be flattened. uv.y = 0..1 along length. */
export function tube(pts: V3[], radius: (t: number) => number, o: { seg?: number; sides?: number; flat?: number; cap?: boolean; up?: V3; twist?: number } = {}): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = o.seg ?? Math.max(8, pts.length * 5), sd = o.sides ?? 8, P: number[] = [], U: number[] = [], I: number[] = []; const N = new THREE.Vector3(...(o.up ?? [0, 0, 1]));
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPoint(t), T = c.getTangent(t); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); N.normalize(); const B = new THREE.Vector3().crossVectors(T, N), r = radius(t);
    for (let j = 0; j <= sd; j++) { const a = j / sd * Math.PI * 2 + (o.twist ?? 0) * t, x = Math.cos(a) * r, y = Math.sin(a) * r * (o.flat ?? 1); P.push(p.x + B.x * x + N.x * y, p.y + B.y * x + N.y * y, p.z + B.z * x + N.z * y); U.push(j / sd, t); if (i < seg && j < sd) { const q = i * (sd + 1) + j; I.push(q, q + sd + 1, q + 1, q + 1, q + sd + 1, q + sd + 2); } } }
  if (o.cap !== false) for (const e of [0, seg]) { const q = P.length / 3, p = c.getPoint(e / seg); P.push(p.x, p.y, p.z); U.push(.5, e / seg); for (let j = 0; j < sd; j++) { const a = e * (sd + 1) + j; e ? I.push(q, a + 1, a) : I.push(q, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Parametric sheet: f(u,v)→point. thickness>0 builds a closed double-sided shell (cloth hems, blades, pages). */
export function sheet(f: (u: number, v: number) => V3, nu: number, nv: number, thickness = 0, closedU = false): THREE.BufferGeometry {
  const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (closedU) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  if (!thickness) return g;
  const n = g.attributes.normal, m = P.length / 3, Q: number[] = [...P], UU = [...U], J = [...I], NN: number[] = [...(n.array as Float32Array)]; for (let i = 0; i < m; i++) { Q.push(P[i * 3] - n.getX(i) * thickness, P[i * 3 + 1] - n.getY(i) * thickness, P[i * 3 + 2] - n.getZ(i) * thickness); UU.push(U[i * 2], U[i * 2 + 1]); NN.push(-n.getX(i), -n.getY(i), -n.getZ(i)); } for (let i = 0; i < I.length; i += 3) J.push(I[i] + m, I[i + 2] + m, I[i + 1] + m);
  const rim = (a: number, b: number) => J.push(a, a + m, b, b, a + m, b + m); for (let i = 0; i < nu; i++) { rim(i + 1, i); rim(nv * w + i, nv * w + i + 1); } if (!closedU) for (let j = 0; j < nv; j++) { rim(j * w, (j + 1) * w); rim((j + 1) * w + nu, j * w + nu); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UU, 2)); G.setIndex(J); return G;
}
/** Bone defs for M vertical chains × L links (skirts, capes, hair, tentacles). names: `${prefix}${m}_${l}`. path(m, t 0..1) → position. */
export function chainBones(prefix: string, parent: string, M: number, L: number, path: (m: number, t: number) => V3): BoneDef[] { const o: BoneDef[] = []; for (let m = 0; m < M; m++) for (let l = 0; l < L; l++) o.push({ name: `${prefix}${m}_${l}`, parent: l ? `${prefix}${m}_${l - 1}` : parent, pos: path(m, l / (L - 1 || 1)) }); return o; }
/** Weight function for a sheet spanning those chains: u across chains, v along links. wrap = closed skirt. topBone holds the waistband. */
export function chainWeights(prefix: string, M: number, L: number, topBone: string, o: { wrap?: boolean; hold?: number } = {}): WeightFn { return (_p, u, v) => { const x = o.wrap ? u * M : u * (M - 1), a = Math.floor(x) % M, b = o.wrap ? (a + 1) % M : Math.min(a + 1, M - 1), fu = x - Math.floor(x), h = o.hold ?? .06, top = 1 - THREE.MathUtils.smoothstep(v, 0, h * 2), y = Math.min(v * (L - 1), L - 1.001), l = Math.floor(y), fv = y - l; const w: Record<string, number> = {}, add = (n: string, k: number) => { w[n] = (w[n] ?? 0) + k; };
  // bone l drives the segment below it
  const s = 1 - top; add(topBone, top); for (const [m, k] of [[a, 1 - fu], [b, fu]] as [number, number][]) { add(`${prefix}${m}_${l}`, s * k * Math.min(1, fv + .5)); if (l > 0) add(`${prefix}${m}_${l - 1}`, s * k * Math.max(0, .5 - fv)); } return w; }; }
