/** Authoring layer over kit/rig poses for both Darios: angular blade arcs, footwork that sticks to the floor, head tracking, hand shapes, free-standing glaive.
 *  Coordinates: model space metres, +Z forward, +X his left. Angles in degrees: yaw 0 = forward, +90 = his left. */
import * as THREE from 'three';
import { moveAt, solveIK, type BuiltRig, type ClipDef, type Ease, type Key, type V3 } from '../../kit/rig';
const D = Math.PI / 180;
/** direction from yaw/pitch. pitch may pass 90 (over the head, behind) */
export const A = (yaw: number, pitch = 0): V3 => [Math.sin(yaw * D) * Math.cos(pitch * D), Math.sin(pitch * D), Math.cos(yaw * D) * Math.cos(pitch * D)];
/** cutting edge for a blade at yaw/pitch. roll 0 = cuts toward his left (+yaw), 180 = right, -90 = down, 90 = up/back */
const edgeOf = ([y, p, r]: V3): V3 => { const a = A(y + 90), b: V3 = [-Math.sin(y * D) * Math.sin(p * D), Math.cos(p * D), -Math.cos(y * D) * Math.sin(p * D)], c = Math.cos(r * D), s = Math.sin(r * D); return [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]; };
/** hand position from polar around the spine: yaw, height, radius */
export const H = (yaw: number, y: number, r: number): V3 => [Math.sin(yaw * D) * r, y, Math.cos(yaw * D) * r];

export type Hand = 'fist' | 'relax' | 'flat' | 'spread' | 'point' | 'pinch' | 'claw';
const HANDS: Record<Hand, [number, number, number, number, number]> = { /* fing tip index indexTip thumb */ fist: [75, 85, 5, 60, 30], relax: [18, 22, -4, 12, 8], flat: [2, 2, 0, 0, 0], spread: [-10, -4, -4, 0, -22], point: [75, 85, -75, 0, 32], pinch: [28, 30, 24, 40, 42], claw: [22, 62, 0, 58, -14] };
export type Face = 'calm' | 'angry' | 'strain' | 'worried' | 'smile' | 'shut' | 'wide' | 'shout';
const FACES: Record<Face, [number, number, number]> = { /* lid brow jaw */ calm: [4, 0, 1], angry: [12, 14, 2], strain: [24, 18, 7], worried: [2, -16, 4], smile: [14, -5, 5], shut: [52, -8, 5], wide: [-11, -10, 7], shout: [-6, 14, 17] };

export interface K {
  t: number; ease?: Ease; reset?: boolean;
  hips?: V3; root?: V3; rot?: Record<string, V3>;
  /** absolute head orientation in model space: [pitch, yaw, roll]. The neck does the work, limits included */
  head?: V3;
  R?: V3; L?: V3; R2?: V3; L2?: V3; pR?: V3; pL?: V3; pR2?: V3; pL2?: V3;
  /** glaive yaw, pitch, roll (see edgeOf) */
  b?: V3;
  /** left hand on the shaft at this distance, null = free */
  off?: number | null;
  /** direction of the thumbs of free hands (gives the forearm roll) + wrist bend (+ = hand bent back) */
  tl?: V3; wl?: number; wr?: number;
  /** second hands: [roll about forearm, wrist bend] */
  w2l?: [number, number]; w2r?: [number, number];
  fl?: Hand; fr?: Hand; fl2?: Hand; fr2?: Hand; face?: Face;
  /** travel into this key along a true arc: h = around the body, v = over the top. blade turns in yaw/pitch space */
  arc?: 'h' | 'v';
  /** wings, P2 */ wing?: Wing | [Wing, Wing];
}
/** wing pose per row A B C: [raise, sweep(+ back, - forward), fold 0..1] */
export type Wing = [V3, V3, V3];
export interface Step { f: 'L' | 'R'; t: [number, number]; /** landing spot relative to the body at landing time */ at?: [number, number, number?]; h?: number; /** heel lift when planted */ heel?: number }
export interface Spec extends Omit<ClipDef, 'keys' | 'base' | 'post' | 'steps'> {
  base: Omit<K, 't'>; keys: K[]; steps?: number[];
  /** whole-body turn on the spot [t, deg] */ yaw?: [number, number, Ease?][];
  foot?: Step[]; stance?: Record<'L' | 'R', [number, number, number, number?]>; feet?: boolean;
  /** custom foot path (loops): returns model-space ball position etc */ footFn?: (side: 'L' | 'R', t: number) => FootPose;
  /** hovering body, P2. metres, degrees, applied rigidly after IK (poses are authored standing) */ lift?: [number, number, Ease?][]; pitch?: [number, number, Ease?][]; roll?: [number, number, Ease?][];
  /** wing beats per clip, amplitude 0..1 track */ beat?: [number, [number, number, Ease?][]];
  /** breaths per clip and amplitude in degrees */ breath?: [number, number];
  /** held-tension tremble [t0, t1, amp] */ tremble?: [number, number, number][];
  /** glaive leaves the hand and stands/lies on its own: [t, weight][] */ free?: { w: [number, number][]; pos: V3; dir: V3; edge: V3; fixed?: boolean };
  after?: (t: number, rig: BuiltRig) => void;
  /** squeeze or stretch everything after t0 so the clip ends at the given time: [t0, new dur] */ tail?: [number, number];
}
export interface FootPose { x: number; z: number; y?: number; yaw: number; pitch: number; toe?: number }
type State = Omit<K, 't' | 'ease' | 'arc' | 'reset'>;

export const E: Record<string, (x: number) => number> = { linear: x => x, smooth: x => x * x * (3 - 2 * x), in: x => x * x, out: x => 1 - (1 - x) ** 2, inout: x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2, in3: x => x ** 3, out3: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5, hold: x => x < 1 ? 0 : 1 };
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const track = (tr: [number, number, Ease?][], t: number) => { if (t <= tr[0][0]) return tr[0][1]; for (let i = 1; i < tr.length; i++) if (t <= tr[i][0]) { const a = tr[i - 1], b = tr[i]; return lerp(a[1], b[1], E[b[2] ?? 'smooth']((t - a[0]) / (b[0] - a[0] || 1))); } return tr[tr.length - 1][1]; };
const lv = <T extends number[]>(a: T, b: T, u: number) => a.map((v, i) => lerp(v, b[i], u)) as T;
const polar = (p: V3): V3 => [Math.atan2(p[0], p[2]) / D, p[1], Math.hypot(p[0], p[2])];

function fingers(rot: Record<string, V3>, s: 'L' | 'R', n: Hand, two = '') { const h = HANDS[n], k = s === 'L' ? -1 : 1, S = two + s; rot['fing' + S] = [0, 0, h[0] * k]; rot['tip' + S] = [0, 0, h[1] * k]; rot['index' + S] = [0, 0, h[2] * k]; rot['indexTip' + S] = [0, 0, h[3] * k]; rot['thumb' + S] = [0, h[4] * k * -.5, h[4] * k]; }
function wings(rot: Record<string, V3>, w: Wing | [Wing, Wing]) { const pair = (typeof (w as any)[0][0] === 'number' ? [w, w] : w) as [Wing, Wing]; (['L', 'R'] as const).forEach((S, i) => { const m = i ? -1 : 1; 'ABC'.split('').forEach((r, j) => { const [up, back, fold] = pair[i][j]; const a = back < 0 ? .78 : .55, b = back < 0 ? .16 : .3, c = back < 0 ? .06 : .25; /* forward: stiff reach. back: soft curl */ rot[`wing${r}${S}_0`] = [0, (back * a + fold * 38) * m, (up * .5 - fold * 12) * m]; rot[`wing${r}${S}_1`] = [0, (back * b + fold * 62) * m, (up * .32 - fold * 18) * m]; rot[`wing${r}${S}_2`] = [0, (back * c + fold * 55) * m, (up * .28 - fold * 26) * m]; }); }); }
const q1 = new THREE.Quaternion(), F0 = { L: new THREE.Vector3(.574, -.819, 0).normalize(), R: new THREE.Vector3(-.574, -.819, 0).normalize() }, Zx = new THREE.Vector3(0, 0, 1);
function wrist2(s: 'L' | 'R', roll: number, bend: number): V3 { const m = s === 'L' ? 1 : -1, q = new THREE.Quaternion().setFromAxisAngle(F0[s], roll * m * D).multiply(q1.setFromAxisAngle(Zx, bend * m * D)), e = new THREE.Euler().setFromQuaternion(q); return [e.x / D, e.y / D, e.z / D]; }

function toKey(t: number, s: State, ease: Ease | undefined): Key {
  const rot: Record<string, V3> = { ...s.rot };
  if (s.head) rot.head = s.head; if (s.fl) fingers(rot, 'L', s.fl); if (s.fr) fingers(rot, 'R', s.fr); if (s.fl2) fingers(rot, 'L', s.fl2, '2'); if (s.fr2) fingers(rot, 'R', s.fr2, '2');
  rot.toeL = [s.wl ?? 0, 0, 0]; rot.toeR = [s.wr ?? 0, 0, 0]; // wrist bend is carried in the toes, see post
  if (s.w2l) rot.hand2L = wrist2('L', ...s.w2l); if (s.w2r) rot.hand2R = wrist2('R', ...s.w2r); if (s.wing) wings(rot, s.wing);
  if (s.face) { const [l, b, j] = FACES[s.face]; rot.lidL = rot.lidR = [l, 0, 0]; rot.browL = [0, 0, b]; rot.browR = [0, 0, -b]; rot.jaw = [j, 0, 0]; }
  const ik: Key['ik'] = {}; if (s.R) ik.handR = { p: s.R, pole: s.pR ?? [-.6, -.5, -.8] }; if (s.L) ik.handL = { p: s.L, pole: s.pL ?? [.6, -.5, -.8] }; if (s.R2) ik.hand2R = { p: s.R2, pole: s.pR2 ?? [-.7, -.7, -.5] }; if (s.L2) ik.hand2L = { p: s.L2, pole: s.pL2 ?? [.7, -.7, -.5] };
  const blade: Key['blade'] = {}; if (s.b) blade.weaponR = { dir: A(s.b[0], s.b[1]), edge: edgeOf(s.b) }; if (s.tl) blade.weaponL = { dir: s.tl };
  return { t, ease, hips: s.hips ?? [0, 0, 0], root: s.root ?? [0, 0, 0], rot, ik, blade, offhand: s.off ?? null };
}
/** every channel between two resolved states, for arc keys */
function mix(a: State, b: State, u: number, mode: 'h' | 'v', c: V3): State {
  const o: State = { ...(u < .5 ? a : b) }, z: V3 = [0, 0, 0]; o.hips = lv(a.hips ?? z, b.hips ?? z, u); o.root = lv(a.root ?? z, b.root ?? z, u); if (a.head && b.head) o.head = lv(a.head, b.head, u); o.rot = {}; for (const n of new Set([...Object.keys(a.rot ?? {}), ...Object.keys(b.rot ?? {})])) o.rot[n] = lv(a.rot?.[n] ?? z, b.rot?.[n] ?? z, u);
  if (a.b && b.b) o.b = lv(a.b, b.b, u); if (a.off != null && b.off != null) o.off = lerp(a.off, b.off, u); o.wl = lerp(a.wl ?? 0, b.wl ?? 0, u); o.wr = lerp(a.wr ?? 0, b.wr ?? 0, u);
  if (a.w2l && b.w2l) o.w2l = lv(a.w2l, b.w2l, u); if (a.w2r && b.w2r) o.w2r = lv(a.w2r, b.w2r, u);
  if (a.wing && b.wing) { const f = (w: any): number[] => (typeof w[0][0] === 'number' ? [w, w] : w).flat(2), n = lv(f(a.wing), f(b.wing), u), g = (i: number): Wing => [0, 1, 2].map(r => n.slice(i + r * 3, i + r * 3 + 3)) as Wing; o.wing = [g(0), g(9)]; }
  for (const k of ['R', 'L', 'R2', 'L2'] as const) if (a[k] && b[k]) { if (mode === 'h') { const p = polar(a[k]!), q = polar(b[k]!); o[k] = H(lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)); } else { const d = (p: V3) => p.map((v, i) => v - c[i]) as V3, p = d(a[k]!), q = d(b[k]!), l = lerp(Math.hypot(...p), Math.hypot(...q), u), m = lv(p, q, u), n = Math.hypot(...m) || 1; o[k] = m.map((v, i) => v / n * l + c[i]) as V3; } }
  for (const k of ['pR', 'pL', 'tl', 'pR2', 'pL2'] as const) if (a[k] && b[k]) o[k] = lv(a[k]!, b[k]!, u);
  return o;
}
const merge = (a: State, k: Partial<K>): State => { const { t, ease, arc, reset, ...s } = k as K; void t; void ease; void arc; void reset; return { ...a, ...s, rot: { ...a.rot, ...s.rot } }; };

export const STANCE1: Record<'L' | 'R', [number, number, number, number?]> = { L: [.23, .3, 14], R: [-.27, -.24, -44] };
const wquat = (o: THREE.Object3D, q = new THREE.Quaternion()) => { o.updateWorldMatrix(true, false); return q.setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)); };
const wpos = (o: THREE.Object3D, v = new THREE.Vector3()) => { o.updateWorldMatrix(true, false); return v.setFromMatrixPosition(o.matrixWorld); };
const setW = (o: THREE.Object3D, q: THREE.Quaternion) => { o.quaternion.copy(wquat(o.parent!).invert().multiply(q)); };
const eul = (x: number, y: number, z: number, o: THREE.EulerOrder = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D, y * D, z * D, o));

/** Put a foot on its ball at x,z with heel pitch, extending the heel automatically when the leg would not reach. */
export function plantFoot(rig: BuiltRig, S: 'L' | 'R', f: FootPose) {
  const an = rig.rest['foot' + S], toe = rig.rest['toe' + S], off = toe.clone().sub(an); off.x = 0; const ground = f.y ?? 0, qy = eul(0, f.yaw, 0), ball = new THREE.Vector3(f.x, toe.y + ground, f.z).add(new THREE.Vector3(0, 0, off.z).applyQuaternion(qy)), hip = wpos(rig.by['thigh' + S]);
  const max = (rig.rest['shin' + S].distanceTo(rig.rest['thigh' + S]) + an.distanceTo(rig.rest['shin' + S])) * .992, ank = (p: number) => ball.clone().sub(off.clone().applyQuaternion(eul(p, f.yaw, 0)));
  let p = f.pitch; if (ank(p).distanceTo(hip) > max) { let lo = p, hi = 75; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ank(m).distanceTo(hip) > max) lo = m; else hi = m; } p = hi; const a = ank(p), v = a.clone().sub(hip), hz = Math.hypot(v.x, v.z), need = Math.sqrt(Math.max(0, max * max - v.y * v.y)); if (hz > need && hz > 1e-4) { const k = 1 - need / hz; ball.x -= v.x * k; ball.z -= v.z * k; } } // still short: the toe drags
  const hf = new THREE.Vector3(0, 0, 1).applyQuaternion(wquat(rig.by.hips)), ff = new THREE.Vector3(0, 0, 1).applyQuaternion(qy); hf.y = 0; hf.normalize(); const side = new THREE.Vector3(S === 'L' ? 1 : -1, 0, 0).applyQuaternion(qy), pole = ff.multiplyScalar(.75).addScaledVector(hf, .45).addScaledVector(side, .2); { const to = ank(p).sub(hip).normalize(); pole.y += Math.max(0, to.dot(hf)) * 1.6; } // leg reaching forward: knee points up
  solveIK(rig, rig.def.ik['foot' + S], ank(p), pole); setW(rig.by['foot' + S], eul(p, f.yaw, 0)); rig.by['toe' + S].quaternion.copy(eul(f.toe ?? (p > 0 ? -p * .92 * cl(1 - ground / .12) : 0), 0, 0));
}

function squeeze(s: Spec): Spec { const [t0, end] = s.tail!, k = (end - t0) / (s.dur - t0), m = (t: number) => t <= t0 ? t : +(t0 + (t - t0) * k).toFixed(4), tr = <T extends any[]>(a?: T[]) => a?.map(e => [m(e[0]), ...e.slice(1)] as unknown as T);
  return { ...s, tail: undefined, dur: end, cancel: s.cancel === undefined ? undefined : m(s.cancel), keys: s.keys.map(e => ({ ...e, t: m(e.t) })), foot: s.foot?.map(f => ({ ...f, t: [m(f.t[0]), m(f.t[1])] })), move: tr(s.move), events: tr(s.events), yaw: tr(s.yaw), lift: tr(s.lift), pitch: tr(s.pitch), roll: tr(s.roll), beat: s.beat && [s.beat[0], tr(s.beat[1])!], free: s.free && { ...s.free, w: tr(s.free.w)! } }; }
export function clip(s: Spec): ClipDef { if (s.tail) s = squeeze(s);
  const { base, keys, yaw, foot = [], footFn, breath, tremble = [], free, after, lift, pitch, roll, beat, tail, stance = STANCE1, feet = true, ...rest } = s; void tail;
  const C: V3 = [0, 1.95, 0]; const out: Key[] = []; let cur: State = { ...base, rot: { ...base.rot } }, pt = 0;
  for (const k of keys) { const next = k.reset ? merge({ ...base, rot: { ...base.rot } }, k) : merge(cur, k);
    // face/finger bones and rot names must exist in every key so nothing lags
    if (k.arc) { const n = Math.max(3, Math.ceil((k.t - pt) * 48)); for (let i = 1; i <= n; i++) out.push(toKey(pt + (k.t - pt) * i / n, mix(cur, next, E[k.ease ?? 'in'](i / n), k.arc, C), 'linear')); } else out.push(toKey(k.t, next, k.ease));
    cur = next; pt = k.t; }
  const names = new Set(out.flatMap(k => Object.keys(k.rot!))); for (const k of out) for (const n of names) k.rot![n] ??= [0, 0, 0]; // a bone keyed once must return to rest, not carry forward
  const def: ClipDef = { ...rest, keys: out };
  const mv = (t: number) => moveAt(def, t, { x: 0, z: 0 });
  const path = { L: [] as any[], R: [] as any[] };
  for (const S of ['L', 'R'] as const) { let [x, z, y, heel = 0] = stance[S]; const m0 = mv(0); x += m0.x; z += m0.z; for (const st of foot.filter(f => f.f === S).sort((a, b) => a.t[0] - b.t[0])) { const m = mv(st.t[1]), at = st.at ?? stance[S], h2 = st.at ? st.heel ?? 0 : stance[S][3] ?? 0; const n = { t0: st.t[0], t1: st.t[1], x0: x, z0: z, y0: y, x: at[0] + m.x, z: at[1] + m.z, y: at[2] ?? stance[S][2], h: st.h, k0: heel, k: h2 }; path[S].push(n); x = n.x; z = n.z; y = n.y; heel = h2; } path[S].unshift({ t0: -2, t1: -1, x: stance[S][0] + m0.x, z: stance[S][1] + m0.z, y: stance[S][2], k: stance[S][3] ?? 0 }); }
  if (!def.steps) def.steps = foot.map(f => f.t[1]).sort((a, b) => a - b);
  const footAt = (S: 'L' | 'R', t: number): FootPose => { const p = path[S]; let i = p.length - 1; while (i > 0 && p[i].t0 > t) i--; const e = p[i], m = mv(t); if (t >= e.t1) return { x: e.x - m.x, z: e.z - m.z, yaw: e.y, pitch: e.k };
    const u = cl((t - e.t0) / (e.t1 - e.t0)), g = E.smooth(u), d = Math.hypot(e.x - e.x0, e.z - e.z0), h = e.h ?? cl(d * .22, .05, .2), a = Math.sin(Math.PI * Math.pow(u, .85)); return { x: lerp(e.x0, e.x, g) - m.x, z: lerp(e.z0, e.z, g) - m.z, y: a * h, yaw: lerp(e.y0, e.y, g), pitch: lerp(e.k0, e.k, g) + Math.sin(Math.PI * cl(u * 1.5)) * (h > .4 ? 55 : 24) - Math.sin(Math.PI * cl(u * 2 - 1)) * 9}; };
  const grip = out.map(k => [k.t, k.offhand == null ? 0 : 1, k.ease === 'smooth' ? undefined : k.ease] as [number, number, Ease?]);
  /** the kit places the wrist assuming the palm faces the shoulder; pull the left palm the last centimetres onto the shaft */
  const regrip = (rig: BuiltRig, w: number) => { const by = rig.by, hand = by.handL, q = wquat(hand); for (let i = 0; i < 3; i++) { const o = wpos(by.weaponR), ax = new THREE.Vector3(0, 1, 0).applyQuaternion(wquat(by.weaponR)), e = wpos(by.weaponL).sub(o); e.addScaledVector(ax, -e.dot(ax)); if (e.length() < .004) return; const h = wpos(hand), sh = wpos(by.armL), pole = wpos(by.foreL).sub(h.clone().add(sh).multiplyScalar(.5)); if (pole.length() < .06) return; solveIK(rig, rig.def.ik.handL, h.addScaledVector(e, -w), pole); setW(hand, q); } };
  def.post = (t, rig) => {
    const gw = E.smooth(cl(track(grip, t) * 2.5 - 1.5)); if (gw > 0) regrip(rig, gw);
    const by = rig.by, wl = by.toeL.quaternion, wr = by.toeR.quaternion, bend = [2 * Math.atan2(wl.x, wl.w), 2 * Math.atan2(wr.x, wr.w)], want = by.head.quaternion.clone();
    by.toeL.quaternion.identity(); by.toeR.quaternion.identity(); by.handL.quaternion.multiply(q1.setFromAxisAngle(Zx, bend[0])); 
    if (bend[1]) { const w = wquat(by.weaponR), p = wpos(by.weaponR); by.handR.quaternion.multiply(q1.setFromAxisAngle(Zx, -bend[1])); void p; setW(by.weaponR, w); }
    if (yaw) by.root.quaternion.copy(eul(0, track(yaw, t), 0));
    if (breath) { const [n, a] = breath, w = Math.sin(t / def.dur * n * 2 * Math.PI - .6), w2 = Math.sin(t / def.dur * n * 2 * Math.PI - 1.5); by.chest.quaternion.multiply(eul(-w * a, 0, 0)); by.spine.quaternion.multiply(eul(w * a * .4, 0, 0)); by.clavL.quaternion.multiply(eul(0, 0, w2 * a * .8)); by.clavR.quaternion.multiply(eul(0, 0, -w2 * a * .8)); }
    for (const [a, b, m] of tremble) if (t > a && t < b) { const e = Math.sin(Math.PI * (t - a) / (b - a)) ** .5 * m; by.chest.quaternion.multiply(eul(Math.sin(t * 83) * e, Math.sin(t * 71 + 1) * e, Math.sin(t * 97 + 2) * e * .5)); }
    { // head looks where asked, within human limits
      const c = wquat(by.chest), rel = c.clone().invert().multiply(want); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const an = 2 * Math.acos(cl(rel.w, -1, 1)) / D, lim = an < 62 ? an : an < 90 ? lerp(62, 74, (an - 62) / 28) : 74 * (1 - E.smooth((an - 90) / 90)); const r = new THREE.Quaternion().slerp(rel, an > 1e-3 ? lim / an : 1); by.neck.quaternion.copy(new THREE.Quaternion().slerp(r, .42)); by.head.quaternion.copy(by.neck.quaternion.clone().invert().multiply(r)); }
    if (lift || pitch || roll) { const pv = new THREE.Vector3(0, 2.1, 0), q = by.root.quaternion.clone().multiply(eul(pitch ? track(pitch, t) : 0, 0, roll ? track(roll, t) : 0)); by.root.position.copy(pv).sub(pv.clone().applyQuaternion(q)); by.root.position.y += lift ? track(lift, t) : 0; by.root.quaternion.copy(q); }
    if (beat && by.wingAL_0) { const [n, amp] = beat, w = track(amp, t), ph = t / def.dur * n * 2 * Math.PI; by.root.position.y += Math.sin(ph - 1.9) * .075 * w;
      for (const S of ['L', 'R']) { const m = S === 'L' ? 1 : -1; ['A', 'B', 'C'].forEach((r, i) => { for (let j = 0; j < 3; j++) { const p = ph - j * .75 - i * .35, a = [13, 11, 15][j] * [1, .85, .6][i] * w; by[`wing${r}${S}_${j}`].quaternion.multiply(eul(0, Math.cos(p) * a * .35 * m, Math.sin(p) * a * m)); } }); } }
    if (feet) for (const S of ['L', 'R'] as const) plantFoot(rig, S, footFn ? footFn(S, t) : footAt(S, t));
    if (free) { const w = track(free.w, t); if (w > 0) { const m = free.fixed ? { x: 0, z: 0 } : mv(t), y = new THREE.Vector3(...free.dir).normalize(), e = new THREE.Vector3(...free.edge); e.addScaledVector(y, -e.dot(y)).normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, e), y, e)), b = by.weaponR, p = wpos(b).lerp(new THREE.Vector3(free.pos[0] - m.x, free.pos[1], free.pos[2] - m.z), w), Q = wquat(b).slerp(q, w); b.position.copy(b.parent!.worldToLocal(p)); setW(b, Q); } }
    after?.(t, rig);
  };
  return def;
}

/** Ground gait. Feet run on a treadmill at `speed` along `dir` (deg, 0 = forward). duty = share of the cycle on the ground. */
export function gait(o: { dur: number; speed: number; dir?: number; duty?: number; lift?: number; heel?: number; track?: number; toe?: [number, number]; bias?: number; phase?: number }) {
  const { dur, speed, dir = 0, duty = .6, lift = .16, heel = 1, toe = [8, -14], bias = 0, phase = 0 } = o, dx = Math.sin(dir * D), dz = Math.cos(dir * D), half = speed * dur * duty / 2, w = o.track ?? .16, sideways = Math.abs(dx);
  const fn = (S: 'L' | 'R', t: number): FootPose => { const ph = ((t / dur + phase + (S === 'L' ? 0 : .5)) % 1 + 1) % 1, sx = S === 'L' ? w : -w; let s: number, y = 0, pitch = 0;
    if (ph < duty) { const u = ph / duty; s = half - 2 * half * u; pitch = (E.in3(cl((u - .55) / .45)) * 42 - (1 - E.out(cl(u / .22))) * 16 * (1 - sideways)) * heel; if (dz < 0 && !sideways) pitch = E.in(1 - cl(u / .4)) * 30 * heel; }
    else { const u = (ph - duty) / (1 - duty), v = 2 * half / duty * (1 - duty); void v; s = -half + 2 * half * (u * u * (3 - 2 * u)); y = Math.sin(Math.PI * u) ** .9 * lift; pitch = dz < -.5 ? lerp(-8, 30, u) * heel : (lerp(42, -16 * (1 - sideways), E.smooth(cl(u * 1.25)))) * heel; }
    return { x: sx * (1 + sideways * .35) + dx * s, z: dz * s + bias + (S === 'L' ? .04 : -.04) * sideways * 2, y, yaw: S === 'L' ? toe[0] : toe[1], pitch, toe: y > .02 ? -pitch * .4 : undefined }; };
  return { fn, steps: [((0 - phase) % 1 + 1) % 1 * dur, ((.5 - phase) % 1 + 1) % 1 * dur].sort((a, b) => a - b) };
}
export function hopSteps(...s: [Step['f'], number, number, Step['at']?, number?, number?][]): Step[] { return s.map(([f, a, b, at, h, heel]) => ({ f, t: [a, b], at, h, heel })); }
