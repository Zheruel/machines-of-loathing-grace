/** Shared rig + pose→clip baker. Y up, characters face +Z, their LEFT is +X. Units: metres. All bones have IDENTITY rest rotation. */
import * as THREE from 'three';

export type V3 = [number, number, number];
export interface BoneDef { name: string; parent: string | null; pos: V3 /* rest position in MODEL space */ }
export interface IKChain { root: string; mid: string; end: string; pole: V3 }
export interface WeaponDef { bone: string; hand: string; fore: string }
export interface RigDef { bones: BoneDef[]; ik: Record<string, IKChain>; weapons: Record<string, WeaponDef>; /** centre bone for arc interpolation of hand targets */ arcCenter: string }

/** Standard humanoid, 1.8 m, A-pose. Options scale limb lengths for stylised proportions. */
export function humanoid(o: { height?: number; armLen?: number; legLen?: number; shoulder?: number; headUp?: number; extra?: BoneDef[] } = {}): RigDef {
  const s = (o.height ?? 1.8) / 1.8, al = o.armLen ?? 1, ll = o.legLen ?? 1, sh = o.shoulder ?? 1, hu = o.headUp ?? 0;
  const lift = 0.94 * (ll - 1); // hips rise with longer legs
  const Y = (y: number) => y + lift;
  const b: BoneDef[] = [
    { name: 'root', parent: null, pos: [0, 0, 0] },
    { name: 'hips', parent: 'root', pos: [0, Y(0.98), 0] },
    { name: 'spine', parent: 'hips', pos: [0, Y(1.10), 0.005] },
    { name: 'chest', parent: 'spine', pos: [0, Y(1.27), 0.0] },
    { name: 'neck', parent: 'chest', pos: [0, Y(1.50), -0.01] },
    { name: 'head', parent: 'neck', pos: [0, Y(1.58 + hu), 0.01] },
    { name: 'jaw', parent: 'head', pos: [0, Y(1.62 + hu), 0.02] },
  ];
  for (const [S, x] of [['L', 1], ['R', -1]] as const) {
    const sx = 0.185 * sh, u = 0.285 * al, f = 0.265 * al, sn = 0.574, cs = 0.819;
    const e = [sx + u * sn, 1.455 - u * cs], w = [e[0] + f * sn, e[1] - f * cs];
    b.push(
      { name: 'clav' + S, parent: 'chest', pos: [0.045 * x, Y(1.45), 0] },
      { name: 'arm' + S, parent: 'clav' + S, pos: [sx * x, Y(1.455), -0.01] },
      { name: 'fore' + S, parent: 'arm' + S, pos: [e[0] * x, Y(e[1]), -0.015] },
      { name: 'hand' + S, parent: 'fore' + S, pos: [w[0] * x, Y(w[1]), 0] },
      { name: 'fing' + S, parent: 'hand' + S, pos: [(w[0] + 0.052) * x, Y(w[1] - 0.075), 0.005] },
      { name: 'thumb' + S, parent: 'hand' + S, pos: [(w[0] + 0.012) * x, Y(w[1] - 0.03), 0.03] },
      { name: 'weapon' + S, parent: 'hand' + S, pos: [(w[0] + 0.04) * x, Y(w[1] - 0.057), 0.012] },
      { name: 'thigh' + S, parent: 'hips', pos: [0.095 * x, Y(0.94), 0] },
      { name: 'shin' + S, parent: 'thigh' + S, pos: [0.105 * x, 0.50 * ll, 0.015] },
      { name: 'foot' + S, parent: 'shin' + S, pos: [0.11 * x, 0.085, -0.015] },
      { name: 'toe' + S, parent: 'foot' + S, pos: [0.115 * x, 0.025, 0.12] },
    );
  }
  for (const d of b) d.pos = d.pos.map(v => v * s) as V3;
  b.push(...(o.extra ?? []));
  return {
    bones: b, arcCenter: 'chest',
    ik: {
      handL: { root: 'armL', mid: 'foreL', end: 'handL', pole: [0.6, -0.5, -0.8] }, handR: { root: 'armR', mid: 'foreR', end: 'handR', pole: [-0.6, -0.5, -0.8] },
      footL: { root: 'thighL', mid: 'shinL', end: 'footL', pole: [0.15, 0, 1] }, footR: { root: 'thighR', mid: 'shinR', end: 'footR', pole: [-0.15, 0, 1] },
    },
    weapons: { weaponR: { bone: 'weaponR', hand: 'handR', fore: 'foreR' }, weaponL: { bone: 'weaponL', hand: 'handL', fore: 'foreL' } },
  };
}

export interface BuiltRig { def: RigDef; root: THREE.Bone; bones: THREE.Bone[]; by: Record<string, THREE.Bone>; index: Record<string, number>; rest: Record<string, THREE.Vector3>; skeleton: THREE.Skeleton }
export function buildRig(def: RigDef): BuiltRig {
  const by: Record<string, THREE.Bone> = {}, index: Record<string, number> = {}, rest: Record<string, THREE.Vector3> = {}, bones: THREE.Bone[] = [];
  def.bones.forEach((d, i) => {
    const bn = new THREE.Bone(); bn.name = d.name; by[d.name] = bn; index[d.name] = i; rest[d.name] = new THREE.Vector3(...d.pos); bones.push(bn);
    if (d.parent) { if (!by[d.parent]) throw new Error(`bone ${d.name}: parent ${d.parent} must be listed first`); by[d.parent].add(bn); bn.position.copy(rest[d.name]).sub(rest[d.parent]); } else bn.position.copy(rest[d.name]);
  });
  const root = bones[0]; root.updateMatrixWorld(true);
  return { def, root, bones, by, index, rest, skeleton: new THREE.Skeleton(bones) };
}

// ───────────── poses ─────────────
export type Ease = 'smooth' | 'linear' | 'in' | 'out' | 'inout' | 'in3' | 'out3' | 'out5' | 'hold';
/** A key. Everything omitted CARRIES FORWARD from the previous key (first key: from the clip's base pose). */
export interface Key {
  t: number;                               // seconds
  ease?: Ease;                             // how we travel INTO this key. default 'smooth' (Catmull-Rom, no stop at key)
  hips?: V3;                               // offset from rest hips, metres (y negative = crouch)
  rot?: Record<string, V3>;                // local Euler XYZ in DEGREES per bone. +x pitches forward/down, +y turns to character's left, +z tilts to its right-hand side up
  ik?: Record<string, { p: V3; pole?: V3; rot?: V3 } | null>; // handL/R, footL/R targets in MODEL space (metres). feet: rot = Euler of the foot in model space
  blade?: Record<string, { dir: V3; edge?: V3 }>;  // weaponR/weaponL world(model)-space blade direction and edge direction
  offhand?: number | null;                 // two-handed grip: other hand is glued to the weapon this many metres along the blade axis from the main grip (negative = toward pommel)
  root?: V3;                               // translation of root bone (use sparingly, travel belongs in `move`)
  reset?: boolean;                         // start from base pose instead of carrying forward
}
export interface ClipDef {
  dur: number; loop?: boolean; base?: Omit<Key, 't'>; keys: Key[];
  offhandOf?: 'weaponR' | 'weaponL';
  /** Baked per-sample tweak hook, for breathing / noise / wings / tentacles. */
  post?: (t: number, rig: BuiltRig) => void;
  // ── gameplay data, read by Player/BossAI. seconds ──
  hits?: [number, number][]; cancel?: number; steps?: number[];
  move?: [number, number, number][];       // [t, x, z] cumulative local-space displacement keys (x left, z forward)
  events?: [number, string][];             // named markers
}
export type ClipSet = Record<string, ClipDef>;

const D = Math.PI / 180, _e = new THREE.Euler(), _m = new THREE.Matrix4();
const ez: Record<string, (x: number) => number> = { linear: x => x, in: x => x * x, out: x => 1 - (1 - x) ** 2, inout: x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2, in3: x => x ** 3, out3: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5, hold: x => x < 1 ? 0 : 1 };
type Flat = Record<string, number[]>; // channel → numbers

function flatten(rig: BuiltRig, base: Omit<Key, 't'> | undefined, keys: Key[]) {
  const center = rig.rest[rig.def.arcCenter] ?? new THREE.Vector3(0, 1, 0);
  const apply = (f: Flat, k: Omit<Key, 't'>) => {
    if (k.hips) f['hips'] = [...k.hips]; if (k.root) f['root'] = [...k.root];
    for (const b in k.rot) f['r:' + b] = [...k.rot[b]];
    for (const n in k.ik) { const v = k.ik[n]; if (!v) { f['w:' + n] = [0]; continue; } f['w:' + n] = [1];
      if (n.startsWith('hand')) { const d = new THREE.Vector3(...v.p).sub(center), l = d.length() || 1e-4; f['a:' + n] = [d.x / l, d.y / l, d.z / l, l]; } else f['p:' + n] = [...v.p];
      if (v.pole) f['o:' + n] = [...v.pole]; if (v.rot) f['q:' + n] = [...v.rot]; }
    for (const n in k.blade) { f['b:' + n] = [...new THREE.Vector3(...k.blade[n].dir).normalize().toArray()]; if (k.blade[n].edge) f['g:' + n] = [...k.blade[n].edge!]; }
    if (k.offhand !== undefined) { f['ow'] = [k.offhand === null ? 0 : 1]; if (k.offhand !== null) f['oh'] = [k.offhand]; }
  };
  const b0: Flat = {}; if (base) apply(b0, base);
  let cur = b0; const out: Flat[] = [];
  for (const k of keys) { cur = k.reset ? { ...b0 } : { ...cur }; apply(cur, k); out.push(cur); }
  const chans = new Set<string>(); out.forEach(f => Object.keys(f).forEach(c => chans.add(c)));
  // fill channels that appear late: back-fill with rest defaults
  const restP = (n: string) => rig.rest[rig.def.ik[n]?.end]?.toArray() ?? [0, 0, 0];
  for (const c of chans) { const sample = out.find(f => f[c])![c]; for (const f of out) if (!f[c]) {
    const kind = c.slice(0, 2), n = c.slice(2);
    f[c] = kind === 'r:' || kind === 'w:' || c === 'hips' || c === 'root' || c === 'ow' ? sample.map(() => 0) : kind === 'p:' ? restP(n) as number[] : [...sample];
  } }
  return { flats: out, chans: [...chans] };
}

function sampleFlat(keys: Key[], flats: Flat[], chans: string[], t: number, loop: number | 0): Flat {
  const n = keys.length; let i = 0; while (i < n - 1 && keys[i + 1].t <= t) i++;
  const j = Math.min(i + 1, n - 1), t0 = keys[i].t, t1 = keys[j].t, x = t1 > t0 ? THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1) : 0, e = keys[j].ease ?? 'smooth', out: Flat = {};
  const h = loop ? (i > 0 ? i - 1 : n - 2) : Math.max(i - 1, 0), k = loop ? (j < n - 1 ? j + 1 : 1) : Math.min(j + 1, n - 1);
  const th = loop && i === 0 ? keys[n - 2].t - loop : keys[h].t, tk = loop && j === n - 1 ? keys[1].t + loop : keys[k].t;
  for (const c of chans) { const a = flats[i][c], b = flats[j][c], r: number[] = [];
    if (e === 'smooth') { const p = flats[h][c], q = flats[k][c], dt = t1 - t0 || 1;
      for (let m = 0; m < a.length; m++) { let m0 = t1 > th ? (b[m] - p[m]) / (t1 - th) * dt : 0, m1 = tk > t0 ? (q[m] - a[m]) / (tk - t0) * dt : 0;
        const d = b[m] - a[m]; // monotone clamp: never overshoot a key
        if (d === 0) { m0 = m1 = 0; } else { if (m0 / d < 0) m0 = 0; if (m1 / d < 0) m1 = 0; m0 = Math.sign(d) * Math.min(Math.abs(m0), 3 * Math.abs(d)); m1 = Math.sign(d) * Math.min(Math.abs(m1), 3 * Math.abs(d)); }
        const x2 = x * x, x3 = x2 * x; r[m] = (2 * x3 - 3 * x2 + 1) * a[m] + (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) * b[m] + (x3 - x2) * m1; }
    } else { const y = ez[e](x); for (let m = 0; m < a.length; m++) r[m] = a[m] + (b[m] - a[m]) * y; }
    out[c] = r; }
  return out;
}

const wq = (o: THREE.Object3D, q = new THREE.Quaternion()) => { o.updateWorldMatrix(true, false); _m.extractRotation(o.matrixWorld); return q.setFromRotationMatrix(_m); };
const wp = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); };
export function setWorldQuat(o: THREE.Object3D, q: THREE.Quaternion) { const p = wq(o.parent!); o.quaternion.copy(p.invert().multiply(q)); }

/** Two-bone IK. Rest pose must have identity rotations. target/pole in the rig-root's space. Usable at runtime too (blend with w). */
export function solveIK(rig: BuiltRig, chain: IKChain, target: THREE.Vector3, pole: THREE.Vector3, w = 1) {
  const A = rig.by[chain.root], B = rig.by[chain.mid], C = rig.by[chain.end];
  const qa0 = A.quaternion.clone(), qb0 = B.quaternion.clone();
  const a = wp(A), rAB = rig.rest[chain.mid].clone().sub(rig.rest[chain.root]), rBC = rig.rest[chain.end].clone().sub(rig.rest[chain.mid]);
  const l1 = rAB.length(), l2 = rBC.length(), to = target.clone().sub(a); const d = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9995); to.normalize();
  const pl = pole.clone().addScaledVector(to, -pole.dot(to)); if (pl.lengthSq() < 1e-6) pl.set(0, 0, 1).addScaledVector(to, -to.z); pl.normalize();
  const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const u = to.clone().multiplyScalar(ca).addScaledVector(pl, sa).normalize();       // upper dir
  const mid = a.clone().addScaledVector(u, l1), v = a.clone().addScaledVector(to, d).sub(mid).normalize(); // lower dir
  // orient with a stable twist: plane normal at rest vs now
  const basis = (dir: THREE.Vector3, n: THREE.Vector3) => { const y = dir.clone().normalize(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)); };
  const restPole = new THREE.Vector3(...chain.pole), restTo = rig.rest[chain.end].clone().sub(rig.rest[chain.root]).normalize();
  const nRest = new THREE.Vector3().crossVectors(restTo, restPole).normalize(), nNow = new THREE.Vector3().crossVectors(to, pl).normalize();
  const orient = (r: THREE.Vector3, now: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(basis(now, nNow).multiply(basis(r, nRest).invert()));
  setWorldQuat(A, orient(rAB, u)); if (w < 1) A.quaternion.slerpQuaternions(qa0, A.quaternion.clone(), w);
  setWorldQuat(B, orient(rBC, v)); if (w < 1) B.quaternion.slerpQuaternions(qb0, B.quaternion.clone(), w);
  void C;
}

/** Orients weapon bone so local +Y → dir, +Z → edge; wrist follows naturally. */
export function solveWeapon(rig: BuiltRig, w: WeaponDef, dir: THREE.Vector3, edge: THREE.Vector3) {
  const hand = rig.by[w.hand], wep = rig.by[w.bone];
  const F = wp(hand).sub(wp(rig.by[w.fore])).normalize(), d = dir.clone().normalize();
  // hand grips perpendicular to forearm-ish: limit wrist to ±60° from square
  let g = d.clone().addScaledVector(F, -d.dot(F)); if (g.lengthSq() < 1e-4) g.set(0, 1, 0).addScaledVector(F, -F.y); g.normalize();
  const lean = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(d.dot(F), -1, 1)), -0.9, 0.9);
  const gg = g.clone().multiplyScalar(Math.cos(lean)).addScaledVector(F, Math.sin(lean)), ff = F.clone().multiplyScalar(Math.cos(lean)).addScaledVector(g, -Math.sin(lean));
  const rF = rig.rest[w.hand].clone().sub(rig.rest[w.fore]).normalize(), rG = new THREE.Vector3(0, 0, 1).addScaledVector(rF, -rF.z).normalize();
  const B = (f: THREE.Vector3, z: THREE.Vector3) => new THREE.Matrix4().makeBasis(f, z, new THREE.Vector3().crossVectors(f, z));
  setWorldQuat(hand, new THREE.Quaternion().setFromRotationMatrix(B(ff, gg).multiply(B(rF, rG).invert())));
  const e = edge.clone().addScaledVector(d, -edge.dot(d)); if (e.lengthSq() < 1e-5) e.set(d.y, d.z, d.x).addScaledVector(d, -(d.y * d.x + d.z * d.y + d.x * d.z)); e.normalize();
  setWorldQuat(wep, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, e), d, e)));
}

const lastQ = new Map<string, THREE.Quaternion>();
export function applyPose(rig: BuiltRig, f: Flat, offhandOf: string = 'weaponR') {
  for (const d of rig.def.bones) { const b = rig.by[d.name]; b.quaternion.identity(); const p = d.parent ? rig.rest[d.parent] : null; b.position.copy(rig.rest[d.name]); if (p) b.position.sub(p); }
  if (f['root']) rig.root.position.add(new THREE.Vector3(...f['root'] as V3));
  if (f['hips'] && rig.by.hips) rig.by.hips.position.add(new THREE.Vector3(...f['hips'] as V3));
  for (const c in f) if (c.startsWith('r:')) { const b = rig.by[c.slice(2)], r = f[c]; if (!b) throw new Error('unknown bone ' + c.slice(2)); b.quaternion.setFromEuler(_e.set(r[0] * D, r[1] * D, r[2] * D)); }
  rig.root.updateMatrixWorld(true);
  const C = rig.rest[rig.def.arcCenter];
  const ik = (n: string, tgt: THREE.Vector3, w: number) => { const ch = rig.def.ik[n]; if (!ch) throw new Error('unknown ik ' + n); solveIK(rig, ch, tgt, new THREE.Vector3(...(f['o:' + n] ?? ch.pole) as V3), w); rig.by[ch.root].updateMatrixWorld(true); };
  for (const n in rig.def.ik) { const w = f['w:' + n]?.[0]; if (!w) continue;
    const a = f['a:' + n], tgt = a ? new THREE.Vector3(a[0], a[1], a[2]).normalize().multiplyScalar(a[3]).add(C) : new THREE.Vector3(...f['p:' + n] as V3);
    ik(n, tgt, w); const q = f['q:' + n]; if (n.startsWith('foot')) setWorldQuat(rig.by[rig.def.ik[n].end], new THREE.Quaternion().setFromEuler(q ? _e.set(q[0] * D, q[1] * D, q[2] * D) : _e.set(0, 0, 0))); else if (q) setWorldQuat(rig.by[rig.def.ik[n].end], new THREE.Quaternion().setFromEuler(_e.set(q[0] * D, q[1] * D, q[2] * D))); }
  for (const n in rig.def.weapons) if (f['b:' + n]) { solveWeapon(rig, rig.def.weapons[n], new THREE.Vector3(...f['b:' + n] as V3), new THREE.Vector3(...(f['g:' + n] ?? [0, 0, 1]) as V3)); rig.by[rig.def.weapons[n].hand].updateMatrixWorld(true); }
  const ow = f['ow']?.[0];
  if (ow && f['oh']) { const main = rig.def.weapons[offhandOf], on = offhandOf === 'weaponR' ? 'L' : 'R', wb = rig.by[main.bone]; const q = wq(wb), dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const palm = rig.rest['weapon' + on].distanceTo(rig.rest['hand' + on]); const grip = wp(wb).addScaledVector(dir, f['oh'][0]); const from = wp(rig.by['arm' + on]).sub(grip).normalize();
    ik('hand' + on, grip.clone().addScaledVector(from.addScaledVector(dir, -from.dot(dir)).normalize(), palm), ow);
    const hb = rig.by['hand' + on], ob = rig.by['weapon' + on], h0 = hb.quaternion.clone(), o0 = ob.quaternion.clone();
    solveWeapon(rig, rig.def.weapons['weapon' + on], dir, new THREE.Vector3(0, 0, 1).applyQuaternion(q));
    if (ow < 1) { hb.quaternion.slerpQuaternions(h0, hb.quaternion.clone(), ow); ob.quaternion.slerpQuaternions(o0, ob.quaternion.clone(), ow); } // partial grip: the wrist blends too, no pop
    rig.root.updateMatrixWorld(true); }
}

export function bakeClip(rig: BuiltRig, name: string, c: ClipDef, fps = 40): THREE.AnimationClip {
  const { flats, chans } = flatten(rig, c.base, c.keys), n = Math.max(2, Math.round(c.dur * fps) + 1), times = new Float32Array(n);
  const q: Record<string, Float32Array> = {}, p: Record<string, Float32Array> = {}; for (const b of rig.bones) { q[b.name] = new Float32Array(n * 4); }
  const pos = new Set(['root', 'hips']); for (const b of pos) if (rig.by[b]) p[b] = new Float32Array(n * 3); const allP: Record<string, Float32Array> = {}; for (const b of rig.bones) allP[b.name] = new Float32Array(n * 3);
  lastQ.clear();
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * c.dur; times[i] = t; applyPose(rig, sampleFlat(c.keys, flats, chans, t, c.loop ? c.dur : 0), c.offhandOf); c.post?.(t, rig);
    for (const b of rig.bones) { const l = lastQ.get(b.name); if (l && l.dot(b.quaternion) < 0) b.quaternion.set(-b.quaternion.x, -b.quaternion.y, -b.quaternion.z, -b.quaternion.w); lastQ.set(b.name, b.quaternion.clone()); b.quaternion.toArray(q[b.name], i * 4); b.position.toArray(allP[b.name], i * 3); } }
  const tracks: THREE.KeyframeTrack[] = [];
  for (const b of rig.bones) { tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times as any, q[b.name] as any));
    const a = allP[b.name]; let moved = pos.has(b.name); for (let i = 3; i < a.length && !moved; i++) if (Math.abs(a[i] - a[i % 3]) > 1e-5) moved = true; if (moved) tracks.push(new THREE.VectorKeyframeTrack(b.name + '.position', times as any, a as any)); }
  for (const b of rig.bones) { b.quaternion.identity(); const d = rig.def.bones[rig.index[b.name]]; b.position.copy(rig.rest[b.name]); if (d.parent) b.position.sub(rig.rest[d.parent]); }
  return new THREE.AnimationClip(name, c.dur, tracks);
}

/** Mirror a clip left↔right (for L/R attack variants). Works for humanoid naming. */
export function mirrorClip(c: ClipDef): ClipDef {
  const sw = (n: string) => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n, mx = (v: V3): V3 => [-v[0], v[1], v[2]], me = (v: V3): V3 => [v[0], -v[1], -v[2]];
  const mk = <K extends Omit<Key, 't'>>(k: K): K => ({ ...k, hips: k.hips && mx(k.hips), root: k.root && mx(k.root), rot: k.rot && Object.fromEntries(Object.entries(k.rot).map(([n, v]) => [sw(n), me(v)])),
    ik: k.ik && Object.fromEntries(Object.entries(k.ik).map(([n, v]) => [sw(n), v && { p: mx(v.p), pole: v.pole && mx(v.pole), rot: v.rot && me(v.rot) }])), blade: k.blade && Object.fromEntries(Object.entries(k.blade).map(([n, v]) => [sw(n), { dir: mx(v.dir), edge: v.edge && mx(v.edge) }])) });
  const clean = (o: any): any => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };
  return { ...c, base: c.base && clean(mk(c.base)), keys: c.keys.map(k => clean(mk(k))), offhandOf: c.offhandOf === 'weaponL' ? 'weaponR' : 'weaponL', move: c.move?.map(([t, x, z]) => [t, -x, z]) };
}
/** cumulative move at time t */
export function moveAt(c: ClipDef, t: number, out = { x: 0, z: 0 }) { const m = c.move; out.x = out.z = 0; if (!m?.length) return out; if (t <= m[0][0]) { out.x = m[0][1]; out.z = m[0][2]; return out; }
  for (let i = 1; i < m.length; i++) if (t <= m[i][0]) { const a = m[i - 1], b = m[i]; let k = (t - a[0]) / (b[0] - a[0] || 1); k = k * k * (3 - 2 * k); out.x = a[1] + (b[1] - a[1]) * k; out.z = a[2] + (b[2] - a[2]) * k; return out; }
  const l = m[m.length - 1]; out.x = l[1]; out.z = l[2]; return out; }
