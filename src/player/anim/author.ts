/** Authoring layer for the player: layered pose keys (each channel has its own timing), feet planted in GROUND space against `move`,
 *  head that stays on target, edge that follows the cut, soft shoulders. Output is an ordinary ClipDef; the pose is written in `post`. */
import * as THREE from 'three';
import { applyPose, moveAt, solveIK, solveWeapon, setWorldQuat, type BuiltRig, type ClipDef, type Ease, type V3 } from '../../kit/rig';

/** A pose key. A channel that is omitted simply has no key here (it keeps travelling between its own keys). */
export interface K {
  t: number; e?: Ease;
  h?: V3;            // hips offset (m)
  hr?: V3; s?: V3; c?: V3;   // hips / spine / chest local euler (deg). +x forward, +y to own left, +z leans to own right
  look?: V3;         // head direction in MODEL space (deg), 0,0,0 = straight at the target
  R?: V3;            // right wrist, model-space metres for an upright torso; it rides along with the chest
  b?: V3; g?: V3;    // blade direction / edge direction, model space
  lw?: number;       // 0 = left hand on the grip, 1 = left hand free at L
  L?: V3; lr?: V3;   // free left wrist (same space as R), hand euler in model space
  oh?: number;       // off-hand grip offset along blade
  fL?: V3; fR?: V3; fLr?: V3; fRr?: V3; fw?: number;  // free (airborne / lying) ankles: upright-pose coordinates that ride with the hips and turn with them, and their weight
  pR?: V3; pL?: V3;  // elbow pole nudges, chest space, added to the automatic pole
  root?: V3;
  spin?: number;     // whole-body turn about the vertical (deg, + to own left). Planted feet and the target stay put
}
/** [t0, t1, x, z, yaw, lift?] in ground space (clip-start frame; body travel comes from `move`) */
export type Step = [number, number, number, number, number, number?];
export interface FootAt { x: number; z: number; yaw: number; roll: number; y: number; toe?: number }
export interface Spec {
  dur: number; loop?: boolean; keys: K[];
  from?: [string, number];                       // take the first pose and stance from another clip at a time (attack chain links)
  end?: string;                                  // settle into the first pose of this clip
  endAt?: number;                                // when the settle finishes (default dur)
  stance?: { L: V3; R: V3 };                     // [x, z, yaw]
  L?: Step[]; R?: Step[]; home?: [[number, number], [number, number]]; // step windows for L and R back to the idle stance
  rollL?: [number, number][]; rollR?: [number, number][];              // authored heel lift (deg)
  feet?: (t: number) => { L: FootAt; R: FootAt };                      // gait function, model space
  sink?: number;                                 // how deep the tip may enter the floor (default: stays 3 cm above)
  leads?: Partial<Record<'hips' | 'spine' | 'chest' | 'arm' | 'blade', number>>;
  wobble?: (t: number, s: Record<string, number[]>) => void;
  hits?: [number, number][]; cancel?: number; steps?: number[]; move?: [number, number, number][]; events?: [number, string][];
}
export const STANCE: { L: V3; R: V3 } = { L: [.13, .2, 6], R: [-.15, -.2, -42] };

const D = Math.PI / 180, V = (a: ArrayLike<number>) => new THREE.Vector3(a[0], a[1], a[2]), C0 = new THREE.Vector3(0, 1.3, 0), CHEST0 = 1.27;
const clamp = THREE.MathUtils.clamp, ss = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const eul = (r: ArrayLike<number>, o: THREE.EulerOrder = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, o));
const ez: Record<string, (x: number) => number> = { linear: x => x, in: x => x * x, out: x => 1 - (1 - x) ** 2, inout: x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2, in3: x => x ** 3, out3: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5, hold: x => x < 1 ? 0 : 1 };
interface Pt { t: number; v: number[]; e?: Ease }
type Tracks = Record<string, Pt[]>;
const CH = ['h', 'hr', 's', 'c', 'look', 'lw', 'lr', 'oh', 'fL', 'fR', 'fLr', 'fRr', 'fw', 'pR', 'pL', 'root', 'spin'] as const;
const DEF: Record<string, number[]> = { h: [0, 0, 0], hr: [0, 0, 0], s: [0, 0, 0], c: [0, 0, 0], look: [0, 0, 0], lw: [0], lr: [0, 0, 0], oh: [-.16], fw: [0], pR: [0, 0, 0], pL: [0, 0, 0], root: [0, 0, 0], spin: [0], fL: [.11, .085, 0], fR: [-.11, .085, 0], fLr: [0, 0, 0], fRr: [0, 0, 0] };

const polar = (p: V3) => { const d = V(p).sub(C0), l = d.length() || 1e-4; return [d.x / l, d.y / l, d.z / l, l]; };
const unpolar = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]).normalize().multiplyScalar(a[3]).add(C0);
function bladeQ(b: V3, g: V3) { const y = V(b).normalize(), z = V(g); z.addScaledVector(y, -z.dot(y)); if (z.lengthSq() < 1e-6) z.set(y.y, y.z, y.x).addScaledVector(y, -(y.y * y.x + y.z * y.y + y.x * y.z)); z.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }

function build(keys: K[], loop: number): Tracks {
  const T: Tracks = {}; const push = (c: string, t: number, v: number[], e?: Ease) => (T[c] ??= []).push({ t, v, e });
  let b: V3 | null = null, g: V3 = [0, 0, 1], pq: THREE.Quaternion | null = null;
  for (const k of keys) {
    for (const c of CH) { const v = k[c]; if (v !== undefined) push(c, k.t, typeof v === 'number' ? [v] : [...v], k.e); }
    if (k.R) push('R', k.t, polar(k.R), k.e); if (k.L) push('L', k.t, polar(k.L), k.e);
    if (k.b || k.g) { b = k.b ?? b ?? [0, 0, 1]; g = k.g ?? g; const q = bladeQ(b, g); if (pq && pq.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); pq = q; push('q', k.t, q.toArray(), k.e); }
  }
  if (loop) for (const c in T) { const a = T[c]; if (a.length > 1 && a[a.length - 1].t < loop - 1e-4) { const v = [...a[0].v]; if (c === 'q' && v.reduce((s, x, i) => s + x * a[a.length - 1].v[i], 0) < 0) for (let i = 0; i < 4; i++) v[i] *= -1; a.push({ t: loop, v, e: a[0].e }); } }
  return T;
}
function sample(a: Pt[], t: number, loop: number): number[] {
  const n = a.length; if (n === 1) return [...a[0].v]; if (loop) t = ((t % loop) + loop) % loop;
  if (t <= a[0].t) return [...a[0].v]; if (t >= a[n - 1].t) return [...a[n - 1].v];
  let i = 0; while (i < n - 1 && a[i + 1].t <= t) i++; const A = a[i], B = a[i + 1], dt = B.t - A.t, x = (t - A.t) / dt, e = B.e ?? 'smooth';
  if (e !== 'smooth') { const y = ez[e](x); return A.v.map((v, m) => v + (B.v[m] - v) * y); }
  const P = i > 0 ? a[i - 1] : loop ? a[n - 2] : A, Q = i + 2 < n ? a[i + 2] : loop ? a[1] : B, tp = i > 0 || !loop ? P.t : P.t - loop, tq = i + 2 < n || !loop ? Q.t : Q.t + loop, x2 = x * x, x3 = x2 * x;
  return A.v.map((v, m) => { const w = B.v[m], d = w - v; let m0 = B.t > tp ? (w - P.v[m]) / (B.t - tp) * dt : 0, m1 = tq > A.t ? (Q.v[m] - v) / (tq - A.t) * dt : 0; if (P === A) m0 = 0; if (Q === B) m1 = 0;
    // an eased neighbour stops at its key
    const lim = (k: number) => d === 0 || k / d < 0 ? 0 : Math.sign(d) * Math.min(Math.abs(k), 3 * Math.abs(d)); m0 = lim(m0); m1 = lim(m1);
    return (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) * w + (x3 - x2) * m1; });
}

// ── feet ──
function footPlan(start: V3, steps: Step[], roll: [number, number][] | undefined) {
  const rp = roll?.map(([t, v]) => ({ t, v: [v] }));
  return (t: number): FootAt => { let [x, z, yaw] = start, y = 0, r = 0, toe: number | undefined;
    for (const [t0, t1, nx, nz, ny, lift] of steps) { if (t >= t1) { x = nx; z = nz; yaw = ny; continue; } if (t <= t0) break; const k = (t - t0) / (t1 - t0), d = Math.hypot(nx - x, nz - z), e = ss(0, 1, k * .92 + .08 * k * k); const l = lift ?? .035 + .09 * Math.min(d, .9);
      x += (nx - x) * e; z += (nz - z) * e; yaw += (ny - yaw) * e; y = l * Math.sin(Math.PI * Math.pow(k, .8)); const amt = Math.min(1, d / .3) * (l > .001 ? 1 : 0); r = amt * (38 * Math.sin(Math.PI * clamp(k / .62, 0, 1)) - 14 * Math.sin(Math.PI * clamp((k - .62) / .38, 0, 1))); toe = -r * .5; break; }
    if (rp) r += sample(rp, t, 0)[0]; return { x, z, yaw, roll: r, y, toe }; };
}
/** ankle position for a foot whose sole reference point is (x,z): heel lift pivots on the ball, toe lift on the heel */
export function ankle(f: FootAt, o = new THREE.Vector3()) { const r = f.roll * D, c = Math.cos(r), s = Math.sin(r), y = f.yaw * D; let ay: number, az: number; if (f.roll >= 0) { ay = .025 + .06 * c + .135 * s; az = .135 - .135 * c + .06 * s; } else { ay = .085 * c - .05 * s; az = -.05 + .05 * c + .085 * s; }
  return o.set(f.x + Math.sin(y) * az, f.y + ay, f.z + Math.cos(y) * az); }

export interface Compiled { spec: Spec; T: Tracks; footL: (t: number) => FootAt; footR: (t: number) => FootAt; def: ClipDef }
export const REG: Record<string, Compiled> = {};
/** pose and stance (model space) of an authored clip at time t, for chaining */
function stateAt(name: string, t: number): { key: K; stance: { L: V3; R: V3 } } { const c = REG[name]; if (!c) throw new Error('author clip first: ' + name); const k: any = { t: 0 }, lp = c.spec.loop ? c.spec.dur : 0;
  for (const n in c.T) { const v = sample(c.T[n], t, lp); if (n === 'q') { const q = new THREE.Quaternion(...(v as [number, number, number, number])).normalize(); k.b = new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray(); k.g = new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray(); } else if (n === 'R' || n === 'L') k[n] = unpolar(v).toArray(); else k[n] = v.length === 1 ? v[0] : v; }
  if (k.spin) k.spin = ((k.spin + 540) % 360 + 360) % 360 - 180;
  const m = moveAt(c.def, t), f = c.spec.feet?.(t) ?? { L: c.footL(t), R: c.footR(t) }; return { key: k, stance: { L: [f.L.x - m.x, f.L.z - m.z, f.L.yaw], R: [f.R.x - m.x, f.R.z - m.z, f.R.yaw] } }; }

const wpos = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); }, wquat = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)); };

function pose(c: Compiled, t: number, rig: BuiltRig) {
  const { spec, T } = c, lp = spec.loop ? spec.dur : 0, ld = { hips: .03, spine: .018, chest: .01, arm: 0, blade: -.012, ...spec.leads }, ramp = lp ? 1 : Math.min(1, t / .1, Math.max(0, spec.dur - t) / .1), at = (n: string, l = 0) => T[n] ? sample(T[n], t + l * ramp, lp) : [...DEF[n]];
  const S: Record<string, number[]> = { h: at('h', ld.hips), hr: at('hr', ld.hips), s: at('s', ld.spine), c: at('c', ld.chest), look: at('look', ld.hips), R: at('R', ld.arm), q: at('q', ld.blade), lw: at('lw'), lr: at('lr'), oh: at('oh'), fw: at('fw'), fL: at('fL'), fR: at('fR'), fLr: at('fLr'), fRr: at('fRr'), pR: at('pR'), pL: at('pL'), root: at('root'), spin: at('spin', ld.hips) };
  if (T.L) S.L = at('L'); spec.wobble?.(t, S);
  // ── feet first: they decide how high the hips may ride
  const m = moveAt(c.def, t), F = spec.feet?.(t) ?? { L: c.footL(t), R: c.footR(t) }; if (!spec.feet) for (const f of [F.L, F.R]) { f.x -= m.x; f.z -= m.z; }
  const sp = S.spin[0]; if (sp) for (const f of [F.L, F.R]) { const a = -sp * D, x = f.x, z = f.z; f.x = x * Math.cos(a) + z * Math.sin(a); f.z = -x * Math.sin(a) + z * Math.cos(a); const y0 = f.yaw - sp, y1 = clamp(y0, -80, 80); f.x += .135 * (Math.sin(y0 * D) - Math.sin(y1 * D)); f.z += .135 * (Math.cos(y0 * D) - Math.cos(y1 * D)); f.yaw = y1; /* the ball of the foot pivots when the body turns past it */ }
  const fw = clamp(S.fw[0], 0, 1), hq = eul(S.hr), reach = .856 * .992, ank: Record<string, THREE.Vector3> = {}; let hy = S.h[1];
  const hipJ = (s: number, y: number) => new THREE.Vector3(.095 * s, -.04, 0).applyQuaternion(hq).add(new THREE.Vector3(S.h[0], .98 + y, S.h[2]));
  for (const [n, s] of [['L', 1], ['R', -1]] as const) { const f = F[n]; const j = hipJ(s, hy); if (fw < 1 && j.distanceTo(ankle(f)) > reach && f.roll >= 0) { let a = f.roll, b = 58; for (let i = 0; i < 14; i++) { const mid = (a + b) / 2; if (j.distanceTo(ankle({ ...f, roll: mid })) > reach) a = mid; else b = mid; } f.roll = b; }
    ank[n] = ankle(f); }
  // a planted foot pulls the hips down to it, a foot in the air is simply carried along
  { let drop = 0; for (const [n, s] of [['L', 1], ['R', -1]] as const) if (hipJ(s, hy).distanceTo(ank[n]) > reach) { let a = hy - .5, b = hy; for (let i = 0; i < 14; i++) { const mid = (a + b) / 2; if (hipJ(s, mid).distanceTo(ank[n]) > reach) b = mid; else a = mid; } drop = Math.max(drop, (hy - a) * (1 - ss(0, .06, F[n].y))); } hy -= drop * (1 - fw); }
  // ── torso
  applyPose(rig, { hips: [S.h[0], hy, S.h[2]], root: S.root, 'r:hips': S.hr, 'r:spine': S.s, 'r:chest': S.c });
  // ── legs
  const hw = wquat(rig.by.hips); for (const [n, s] of [['L', 1], ['R', -1]] as const) { const f = F[n], fr = S[n === 'L' ? 'fLr' : 'fRr'], q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw * D).multiply(eul([f.roll, 0, 0])), p = ank[n]; if (fw > 0) { const hy0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(2 * (hw.w * hw.y + hw.x * hw.z), 1 - 2 * (hw.x * hw.x + hw.y * hw.y)) * (S.hr[0] < -60 || S.hr[0] > 60 ? 0 : 1)); p.lerp(V(S['f' + n]).sub(new THREE.Vector3(0, .98, 0)).applyQuaternion(hy0).add(new THREE.Vector3(S.h[0], .98 + hy, S.h[2])), fw); q.slerp(hy0.multiply(eul(fr)), fw); }
    const pole = new THREE.Vector3(s * .14, .0, 1).applyQuaternion(hw).multiplyScalar(.55).add(new THREE.Vector3(s * .08, 0, 1).applyQuaternion(q)); solveIK(rig, rig.def.ik['foot' + n], p, pole); setWorldQuat(rig.by['foot' + n], q); rig.by['toe' + n].quaternion.copy(eul([(f.toe ?? (f.roll > 0 ? -f.roll : 0)) * (1 - fw), 0, 0])); }
  // ── head: stays on the target whatever the torso does
  const wy = ((-sp + 540) % 360 + 360) % 360 - 180, cq = wquat(rig.by.chest), want = cq.clone().invert().multiply(eul([S.look[0], S.look[1] + wy * (1 - ss(85, 175, Math.abs(wy))), S.look[2]], 'YXZ')); { const ang = 2 * Math.acos(clamp(Math.abs(want.w), 0, 1)), max = 82 * D; if (ang > max) want.slerp(new THREE.Quaternion(), 1 - max / ang); const half = new THREE.Quaternion().slerp(want, .42); rig.by.neck.quaternion.copy(half); rig.by.head.quaternion.copy(half.clone().invert().multiply(want)); }
  // ── arms
  const anchor = wpos(rig.by.chest).sub(new THREE.Vector3(0, CHEST0, 0)), arm = (n: 'L' | 'R', tgt: THREE.Vector3, w: number) => { const s = n === 'L' ? 1 : -1, clav = rig.by['clav' + n], sh = wpos(rig.by['arm' + n]);
    // shoulder girdle follows the hand a little
    const loc = tgt.clone().sub(sh).applyQuaternion(cq.clone().invert()), rl = loc.length(), up = clamp(loc.y / .55, -1, 1), fwd = clamp(loc.z / .55, -1, 1), far = ss(.36, .56, rl), lift = (up > 0 ? 26 * up : 6 * up), prot = 20 * fwd * (.4 + .6 * far) + 10 * Math.max(0, -s * loc.x / .55);
    const cl = eul([0, -s * prot, s * lift]); clav.quaternion.slerp(cl, w); rig.by['clav' + n].updateMatrixWorld(true);
    const e = ss(-.05, .38, loc.y), extra = S['p' + n], pole = new THREE.Vector3(s * (.62 + .25 * e), -.55 * (1 - e) + .05 * e, -.75 * (1 - e) + .42 * e).add(V(extra)).applyQuaternion(cq); solveIK(rig, rig.def.ik['hand' + n], tgt, pole, w); rig.by['arm' + n].updateMatrixWorld(true); };
  const Rp = unpolar(S.R).add(anchor), q = new THREE.Quaternion(...(S.q as [number, number, number, number])).normalize(), dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q), edge = new THREE.Vector3(0, 0, 1).applyQuaternion(q); alignEdge(c, t, ld.blade * ramp, dir, edge, lp);
  const lw = clamp(S.lw[0], 0, 1), sink = -(spec.sink ?? -.03), palm = rig.rest.weaponL.distanceTo(rig.rest.handL); let oh = S.oh[0], lastL: THREE.Vector3 | null = null;
  for (let it = 0; it < 4; it++) { arm('R', Rp, 1); solveWeapon(rig, rig.def.weapons.weaponR, dir, edge); rig.by.handR.updateMatrixWorld(true); const wR = wpos(rig.by.weaponR);
    const tip = wR.y + dir.y * 1.11; if (tip < sink) Rp.y += sink - tip; // the floor is solid
    if (lw < 1) { const grip = wR.clone().addScaledVector(dir, oh), from = wpos(rig.by.armL).sub(grip).normalize(); from.addScaledVector(dir, -from.dot(dir)).normalize(); const tgt = grip.clone().addScaledVector(from, palm);
      if (lw > 0 && S.L) tgt.lerp(unpolar(S.L).add(anchor), ss(0, 1, lw)); const wrist = lastL && lw === 0 ? lastL.clone() : tgt.clone(); // the palm, not the wrist, has to land on the hilt: refine
      for (let j = 0; j < 5; j++) { arm('L', wrist, 1); solveWeapon(rig, rig.def.weapons.weaponL, dir, edge); rig.by.handL.updateMatrixWorld(true); if (lw > 0) break; const err = grip.clone().sub(wpos(rig.by.weaponL)); if (err.length() < .003) break; wrist.addScaledVector(err, .85); }
      if (lw === 0) { lastL = wrist; tgt.copy(wrist); }
      if (lw > 0) { const h = wquat(rig.by.handL).slerp(eul(S.lr), ss(0, 1, lw)); setWorldQuat(rig.by.handL, h); rig.by.weaponL.quaternion.slerp(new THREE.Quaternion(), lw); }
      // left arm too short: slide up the hilt, then bring the sword to it
      if (it < 3 && lw < 1) { const miss = lw === 0 ? grip.sub(wpos(rig.by.weaponL)) : tgt.sub(wpos(rig.by.handL)), ml = miss.length(); if (ml > .002) { const slide = Math.min(.03, ml * .4) * (1 - lw); oh = Math.min(-.095, oh + (dir.dot(miss) < 0 ? slide : 0)); Rp.addScaledVector(miss, -.8 * (1 - lw)); } else if (tip >= sink) break; } }
    else if (tip >= sink) break; }
  if (lw < 1) { /* done above */ }
  else if (S.L) { arm('L', unpolar(S.L).add(anchor), 1); setWorldQuat(rig.by.handL, eul(S.lr)); }
  if (sp) rig.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sp * D); rig.root.updateMatrixWorld(true);
}
/** rolls the blade about its axis so the edge meets the motion once it is really moving */
function alignEdge(c: Compiled, t: number, l: number, dir: THREE.Vector3, edge: THREE.Vector3, lp: number) { const tip = (x: number) => { const q = sample(c.T.q, x + l, lp), d = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(...(q as [number, number, number, number])).normalize()); return unpolar(sample(c.T.R, x, lp)).addScaledVector(d, .7); }, v = tip(t + .006).sub(tip(t - .006)).divideScalar(.012); v.addScaledVector(dir, -v.dot(dir)); const sp = v.length(); if (sp < 3) return; v.divideScalar(sp); const cs = clamp(v.dot(edge), -1, 1), w = ss(3, 8, sp) * ss(-.35, .25, cs); if (w <= 0) return; const a = Math.atan2(new THREE.Vector3().crossVectors(edge, v).dot(dir), cs); edge.applyAxisAngle(dir, a * w); }

export function clip(name: string, spec: Spec): ClipDef {
  let keys = spec.keys, st = spec.stance ?? STANCE; if (spec.from) { const f = stateAt(...spec.from); st = spec.stance ?? f.stance; keys = [{ ...f.key, t: 0 }, ...keys]; }
  const T0 = spec.endAt ?? spec.dur; if (spec.end) { const k = stateAt(spec.end, 0).key, sp = keys.reduce((a, x) => x.spin ?? a, 0); if (sp) k.spin = Math.round(sp / 360) * 360; else delete k.spin; keys = [...keys, { ...k, t: T0, e: 'inout' }]; }
  const def: ClipDef = { dur: spec.dur, loop: spec.loop, keys: [{ t: 0 }, { t: spec.dur }], hits: spec.hits, cancel: spec.cancel, steps: spec.steps, move: spec.move, events: spec.events }; for (const k in def) if ((def as any)[k] === undefined) delete (def as any)[k];
  const L = [...(spec.L ?? [])], R = [...(spec.R ?? [])]; if (spec.home) { const m = spec.move?.[spec.move.length - 1] ?? [0, 0, 0], tw = Math.round(spec.keys.reduce((a, x) => x.spin ?? a, 0) / 360) * 360; L.push([...spec.home[0], STANCE.L[0] + m[1], STANCE.L[1] + m[2], STANCE.L[2] + tw]); R.push([...spec.home[1], STANCE.R[0] + m[1], STANCE.R[1] + m[2], STANCE.R[2] + tw]); }
  const c: Compiled = { spec, T: build(keys, spec.loop ? spec.dur : 0), footL: footPlan(st.L, L, spec.rollL), footR: footPlan(st.R, R, spec.rollR), def }; REG[name] = c; def.post = (t, rig) => pose(c, t, rig); return def;
}
/** left↔right mirror of a spec's body work is not offered: the sword hand never changes. */
/** 0 = left hand on the grip, 1 = free (for checks and fx) */
export const freeHand = (name: string, t: number) => { const T = REG[name]?.T.lw; return T ? sample(T, t, REG[name].spec.loop ? REG[name].spec.dur : 0)[0] : 0; };
