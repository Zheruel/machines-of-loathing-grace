/** ASMODEAI clips. Authored with small helpers: body() bends the neck/spine to put the head somewhere, hand() places a wrist, fing() poses 27 finger bones. */
import * as THREE from 'three';
import { mirrorClip, solveIK, type BuiltRig, type ClipDef, type ClipSet, type Key, type V3 } from '../../kit/rig';
import { BOSS3_RIG, FING, FINGERS } from './rig';
type Rot = Record<string, V3>; type S = 'L' | 'R';
const R: Record<string, V3> = Object.fromEntries(BOSS3_RIG.bones.map(b => [b.name, b.pos])), D = Math.PI / 180;

// ── body ──
const SEG: [string, V3][] = [['spine', [0, 0, 0]], ['chest', [0, 0, 0]], ['neck', [0, 0, 0]], ['neck2', [0, 0, 0]], ['head', [0, 0, 0]]];
/** sagittal forward kinematics: head bone (y,z) for lean (spine+chest) and neck bend, degrees */
function headPos(lean: number, neck: number, hips: V3): [number, number] { let y = R.spine[1] + hips[1], z = R.spine[2] + hips[2], a = 0; const add = [lean * .5, lean * .5, neck * .5, neck * .5]; for (let i = 0; i < 4; i++) { a += add[i] * D; const p = R[SEG[i][0]], q = R[SEG[i + 1][0]], dy = q[1] - p[1], dz = q[2] - p[2]; y += dy * Math.cos(a) - dz * Math.sin(a); z += dy * Math.sin(a) + dz * Math.cos(a); } return [y, z]; }
/** lean/neck that bring the head bone to height y, depth z */
function reach(y: number, z: number, hips: V3): [number, number] { let best = 1e9, L = 0, N = 0; for (let s = 16, l0 = 30, n0 = 0, span = 100; s >= .5; s /= 2, span /= 2.2) { const cl = l0, cn = n0; for (let l = cl - span; l <= cl + span; l += s) for (let n = cn - span; n <= cn + span; n += s) { if (l < -35 || l > 105 || n < -75 || n > 75) continue; const [a, b] = headPos(l, n, hips), e = (a - y) ** 2 + (b - z) ** 2 + 4e-5 * (n * n + l * l * .3); if (e < best) { best = e; L = l; N = n; } } l0 = L; n0 = N; } return [L, N]; }
interface Body { hips?: V3; hy?: V3 /* hips rot */; lean?: number; neck?: number; head?: [number, number] /* y,z target of the head bone */; look?: V3 /* absolute-ish head pitch, yaw, roll */; twist?: number; side?: number; jaw?: number; brow?: number /* + = worried/kind, - = angry */ }
function body(o: Body): Pick<Key, 'hips' | 'rot'> { const hips = o.hips ?? [0, 0, 0]; let lean = o.lean ?? 8, neck = o.neck ?? 6; if (o.head) [lean, neck] = reach(o.head[0], o.head[1], hips); const [p, y, r] = o.look ?? [6, 0, 0], tw = o.twist ?? 0, sd = o.side ?? 0, br = o.brow ?? 0, hx = o.hy ?? [0, 0, 0];
  return { hips, rot: { hips: hx, spine: [lean * .5, tw * .4, sd * .5], chest: [lean * .5, tw * .6, sd * .5], neck: [neck * .5, y * .3, r * .2], neck2: [neck * .5, y * .3, r * .3], head: [p - lean - neck - hx[0], y * .4, r * .5], jaw: [(o.jaw ?? 2) - 5, 0, 0], browL: [br * -.1, 0, -br], browR: [br * -.1, 0, br] } }; }

// ── fingers ── curl per joint; spread multiplies the fan
type Pose = { c: number[] | number[][]; spread?: number; thumb?: [number, number, number, number] /* yaw in, curls */ };
const P: Record<string, Pose> = {
  relax: { c: [[10, 16, 18, 14], [12, 18, 18, 14], [14, 20, 20, 15], [17, 22, 20, 16], [20, 24, 22, 16], [24, 26, 24, 18]], thumb: [0, 10, 14, 10] },
  flat: { c: [-7, 1, 1, 1], spread: .7, thumb: [-8, 2, 4, 4] }, splay: { c: [-22, -8, 1, 4], spread: 1.25, thumb: [-22, -10, -4, 0] },
  claw: { c: [-26, 34, 38, 34], spread: .8, thumb: [-10, -8, 34, 34] }, fist: { c: [68, 84, 74, 48], spread: -.35, thumb: [30, 30, 46, 46] }, cup: { c: [[14, 16, 14, 10], [16, 18, 15, 10], [18, 18, 16, 12], [20, 20, 18, 12], [24, 22, 18, 14], [28, 24, 20, 14]], spread: .5, thumb: [-14, 6, 10, 8] },
  pinch: { c: [[44, 40, 34, 22], [16, 20, 18, 14], [4, 12, 14, 10], [-4, 8, 10, 8], [-10, 6, 8, 8], [-16, 4, 8, 6]], spread: .9, thumb: [26, 26, 30, 22] },
  point: { c: [[-4, 3, 3, 2], [58, 74, 60, 40], [66, 78, 64, 42], [70, 80, 66, 44], [74, 80, 66, 44], [78, 80, 66, 44]], thumb: [26, 26, 40, 34] },
  limp: { c: [22, 26, 24, 20], spread: .1, thumb: [6, 16, 16, 12] },
};
function fing(s: S, name: keyof typeof P | string, amt = 1, ripple = 0): Rot { const p = P[name], o: Rot = {}, x = s === 'L' ? 1 : -1; for (let i = 0; i < FINGERS; i++) { const c = (Array.isArray(p.c[0]) ? p.c[i] : p.c) as number[]; for (let j = 0; j < 4; j++) o[`fg${i}_${j}${s}`] = [c[j] * amt + ripple * Math.sin(i * 1.3 + j), j ? 0 : FING[i].yaw * (p.spread ?? 0) * x * amt, 0]; } const t = p.thumb ?? [0, 0, 0, 0]; o[`fg6_0${s}`] = [t[1] * amt, t[0] * x * amt, 0]; o[`fg6_1${s}`] = [t[2] * amt, 0, 0]; o[`fg6_2${s}`] = [t[3] * amt, 0, 0]; return o; }

// ── hands ── x is OUTWARD for either side. rot: Euler of the hand: [0,0,0] flat palm down, [-90,0,0] palm to the player, z=180 palm up. y/z are given for the left and mirrored.
type H = { p: V3; rot?: V3; pole?: V3 };
const hand = (s: S, p: V3, rot?: V3, pole?: V3): NonNullable<Key['ik']> => { const x = s === 'L' ? 1 : -1; const h: H = { p: [p[0] * x, p[1], p[2]] }; if (rot) h.rot = [rot[0], rot[1] * x, rot[2] * x]; if (pole) h.pole = [pole[0] * x, pole[1], pole[2]]; return { ['hand' + s]: h }; };
interface K { t: number; ease?: Key['ease']; b?: Body; L?: [V3, V3?, V3?]; R?: [V3, V3?, V3?]; fL?: string | [string, number]; fR?: string | [string, number]; root?: V3; rot?: Rot }
function key(k: K): Key { const o: Key = { t: k.t }; if (k.ease) o.ease = k.ease; if (k.root) o.root = k.root; let rot: Rot = {}; if (k.b) { const b = body(k.b); o.hips = b.hips; rot = { ...b.rot }; } if (k.fL) rot = { ...rot, ...(typeof k.fL === 'string' ? fing('L', k.fL) : fing('L', ...k.fL)) }; if (k.fR) rot = { ...rot, ...(typeof k.fR === 'string' ? fing('R', k.fR) : fing('R', ...k.fR)) }; Object.assign(rot, k.rot); if (Object.keys(rot).length) o.rot = rot; if (k.L || k.R) o.ik = { ...(k.L && hand('L', ...k.L)), ...(k.R && hand('R', ...k.R)) }; return o; }

// ── stance ── everything starts and ends here
const PO: V3 = [1, .55, -.75];
// He props himself on one hand like a lecturer on a desk; the other is mid-sentence.
const PL: V3 = [1, .7, -.55];
const ST: Omit<K, 't'> = { b: { hips: [-.25, -.1, .1], lean: 17, neck: -1, look: [14, 5, -9], twist: 9, side: 5, jaw: 1, brow: 4 }, L: [[3.8, 4.2, 4.2], [-74, -4, 12], PO], R: [[3.9, .4, 4.3], [0, 10, 0], PL], fL: 'relax', fR: 'flat' };
const { t: _t, ...BASE } = key({ t: 0, ...ST }); void _t;
/** secondary motion baked over every clip: breath, micro sway, finger life, forearm twist */
const N1 = (t: number, s: number) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 4.7 + s * 4.1) * .2;
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const rx = (rig: any, n: string, x: number, y = 0, z = 0) => rig.by[n].quaternion.multiply(_q.setFromEuler(_e.set(x * D, y * D, z * D)));
/** remembers where the wrists are, so breath and shockwaves can move the body without dragging planted hands along */
function grab(rig: BuiltRig) { rig.root.updateMatrixWorld(true); const s = (['L', 'R'] as const).map(S => { const h = rig.by['hand' + S], a = rig.by['arm' + S], f = rig.by['fore' + S], p = h.getWorldPosition(new THREE.Vector3()), A = a.getWorldPosition(new THREE.Vector3()), pole = f.getWorldPosition(new THREE.Vector3()).sub(A), to = p.clone().sub(A).normalize(); pole.addScaledVector(to, -pole.dot(to)); return { S, h, p, q: h.getWorldQuaternion(new THREE.Quaternion()), pole }; });
  return () => { rig.root.updateMatrixWorld(true); for (const x of s) { if (x.pole.lengthSq() < 1e-4) continue; solveIK(rig, rig.def.ik['hand' + x.S], x.p, x.pole, 1); x.h.parent!.updateWorldMatrix(true, false); x.h.quaternion.copy(x.h.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(x.q)); } }; }
interface Extra { shake?: [number, number, number][] /* t, amp°, decay */; breath?: number; life?: number; pant?: [number, number] }
function clip(dur: number, keys: K[], o: Partial<ClipDef> & Extra = {}): ClipDef { const { shake = [], breath = 1, life = 1, post, ...rest } = o; const loop = !!o.loop, W = loop ? Math.max(1, Math.round(dur / 3.2)) * 2 * Math.PI / dur : 2;
  return { dur, base: BASE, keys: keys.map(key), ...rest, post: (t, rig) => { const pin = grab(rig); const br = Math.sin(t * W) * breath; rx(rig, 'chest', -1.6 * br); rx(rig, 'neck', 1.2 * br); rx(rig, 'clavL', 0, 0, 2.2 * br); rx(rig, 'clavR', 0, 0, -2.2 * br);
      const w2 = loop ? W * 2 : 3.1; for (const s of ['L', 'R']) for (let i = 0; i < 7; i++) rx(rig, `fg${i}_1${s}`, 5 * life * Math.sin(t * w2 + i * .9 + (s === 'L' ? 0 : 2))); 
      for (const [t0, a, dc] of shake) if (t > t0) { const u = t - t0, k = a * Math.exp(-u * dc), v = Math.sin(u * 34), v2 = Math.sin(u * 27 + 1); rx(rig, 'chest', k * v, 0, k * .5 * v2); rx(rig, 'neck2', k * 1.2 * v2); rx(rig, 'head', -k * 1.6 * v, 0, k * v2); rx(rig, 'jaw', Math.abs(k * 2.4 * v)); }
      pin();
      post?.(t, rig); rig.root.updateMatrixWorld(true); } }; }
const st = (t: number, o: Partial<K> = {}): K => ({ t, ...ST, ...o });

// Floor contact: wrist height when the palm lies flat
const F = .40;
const LS: [V3, V3?, V3?] = ST.L!, RS: [V3, V3?, V3?] = ST.R!;

// ───────────── locomotion & loops ─────────────
const idle = clip(9.6, [
  st(0), st(.8, { b: { hips: [-.3, -.05, .15], lean: 20, neck: -2, look: [12, 9, -14], jaw: 6, brow: 12, twist: 13, side: 6 }, L: [[3.5, 5.0, 4.6], [-84, -12, 6], PO], fL: 'pinch' }),
  st(1.25, { ease: 'in', b: { hips: [-.3, -.12, .2], lean: 22, neck: -3, look: [15, 8, -12], jaw: 2, brow: 12, twist: 12, side: 6 }, L: [[3.3, 4.1, 5.2], [-60, -12, 0], PO], fL: 'pinch' }), st(1.7, { b: { hips: [-.3, -.05, .15], lean: 20, neck: -2, look: [12, 8, -13], jaw: 6, brow: 12, twist: 12, side: 6 }, L: [[3.7, 4.9, 4.5], [-82, -8, 14], PO], fL: 'pinch' }),
  // comes down for a closer look at you
  st(2.9, { ease: 'inout', b: { hips: [-.1, -.35, .45], lean: 34, neck: -4, look: [27, -5, 16], jaw: 5, brow: 18, twist: 2, side: 2 }, L: [[3.7, 3.3, 4.6], [-46, -4, 60], PO], fL: 'cup' }), st(4.0, { b: { hips: [-.05, -.4, .5], lean: 35, neck: -6, look: [26, 4, 20], jaw: 8, brow: 22, twist: -1, side: 1 }, L: [[3.5, 3.7, 4.9], [-40, -4, 96], PO], fL: ['cup', .6] }),
  // weight goes over to the other arm
  st(4.75, { ease: 'inout', b: { hips: [.2, -.1, .1], lean: 18, neck: 0, look: [12, -10, 10], jaw: 3, brow: 2, twist: -8, side: -4 }, L: [[4.0, .4, 4.3], [0, 10, 0], PL], fL: 'flat', R: [[3.9, 2.8, 4.4], [-30, 0, 30], PO], fR: 'relax' }),
  st(5.5, { b: { hips: [.35, .05, 0], lean: 13, neck: 3, look: [10, -12, 13], jaw: 7, brow: 6, twist: -15, side: -7 }, L: [[4.0, .4, 4.3], [0, 10, 0], PL], fL: 'flat', R: [[3.6, 5.0, 4.5], [-80, -10, 0], PO], fR: 'point' }), st(6.0, { ease: 'in', b: { hips: [.35, -.05, .1], lean: 16, neck: 1, look: [13, -11, 11], jaw: 2, brow: 6, twist: -14, side: -7 }, L: [[4.0, .4, 4.3], [0, 10, 0], PL], fL: 'claw', R: [[3.3, 4.3, 5.1], [-62, -16, 0], PO], fR: 'point' }), st(6.5, { b: { hips: [.35, .05, 0], lean: 13, neck: 3, look: [10, -10, 13], jaw: 7, brow: 8, twist: -14, side: -7 }, L: [[4.0, .4, 4.3], [0, 10, 0], PL], fL: 'claw', R: [[3.8, 5.0, 4.3], [-82, -4, 0], PO], fR: 'point' }),
  st(7.5, { b: { hips: [.25, 0, 0], lean: 15, neck: 0, look: [14, -4, -10], jaw: 2, brow: 14, twist: -9, side: -5 }, L: [[4.0, .4, 4.3], [0, 10, 0], PL], fL: 'flat', R: [[4.2, 4.1, 4.0], [-52, 6, 96], PO], fR: 'splay' }), st(8.4, { ease: 'inout', b: { hips: [-.1, -.2, .15], lean: 20, neck: -2, look: [15, 2, -4], jaw: 3, brow: 6, twist: 2, side: 1 }, L: [[3.9, 2.6, 4.4], [-34, 0, 20], PO], R: [[3.9, .4, 4.3], [0, 10, 0], PL], fR: 'claw' }), st(9.6)], { loop: true, life: 2.2 });
const talk = clip(7.2, [
  st(0), st(.8, { b: { lean: 14, neck: 0, look: [4, 10, 8], jaw: 12, brow: 16, twist: 8 }, L: [[2.4, 4.6, 5.0], [-80, -20, 0], PO], fL: 'pinch', R: [[4.4, 2.6, 3.4], [-20, 10, 90], PO], fR: 'cup' }),
  st(1.3, { b: { lean: 17, neck: -2, look: [6, 10, 8], jaw: 4, brow: 16, twist: 8 }, L: [[2.3, 4.0, 5.4], [-66, -20, 0], PO], fL: 'pinch', R: [[4.4, 2.6, 3.4], [-20, 10, 90], PO], fR: 'cup' }), st(1.8, { b: { lean: 14, neck: 0, look: [4, 8, 6], jaw: 14, brow: 16, twist: 8 }, L: [[2.5, 4.7, 5.1], [-84, -20, 0], PO], fL: 'pinch', R: [[4.4, 2.6, 3.4], [-20, 10, 90], PO], fR: 'cup' }),
  st(2.9, { b: { lean: 4, neck: 8, look: [2, 0, 0], jaw: 10, brow: 20 }, L: [[5.6, 4.4, 3.2], [-40, 30, 100], PO], fL: 'splay', R: [[5.6, 4.4, 3.2], [-40, 30, 100], PO], fR: 'splay' }), st(3.6, { b: { lean: 6, neck: 6, look: [6, 0, -4], jaw: 3, brow: 20 }, L: [[5.2, 3.9, 3.6], [-30, 26, 120], PO], fL: 'cup', R: [[5.2, 3.9, 3.6], [-30, 26, 120], PO], fR: 'cup' }),
  st(4.7, { b: { lean: 16, neck: -2, look: [8, -10, -8], jaw: 13, brow: 4, twist: -8 }, R: [[2.0, 4.4, 5.4], [-70, -10, 0], PO], fR: 'point', L: [[4.2, 2.8, 3.6], [-30, 0, 70], PO], fL: 'cup' }), st(5.3, { b: { lean: 18, neck: -2, look: [10, -10, -8], jaw: 4, brow: 4, twist: -8 }, R: [[1.9, 3.7, 5.8], [-44, -10, 0], PO], fR: 'point', L: [[4.2, 2.8, 3.6], [-30, 0, 70], PO], fL: 'cup' }), st(6.1, { b: { lean: 12, neck: 2, look: [8, -4, 0], jaw: 9, brow: 8 } }), st(7.2)], { loop: true, life: 2 });
/** hands plant and drag the whole mass */
const crawl = clip(2.6, [
  { t: 0, b: { lean: 26, neck: -8, look: [10, -8, -15], twist: -14, side: -8, jaw: 5, brow: -6 }, L: [[3.4, F, 6.9], [0, -8, 0], [1, .8, -.3]], fL: 'flat', R: [[3.6, F, 2.9], [0, -6, 0], [1, .8, -.3]], fR: 'flat' },
  { t: .65, b: { hips: [.32, -.3, .3], lean: 30, neck: -12, look: [12, 0, 0], jaw: 2, brow: -6 }, L: [[3.5, F, 4.9], [0, -8, 0], [1, .8, -.3]], R: [[3.9, 2.6, 5.2], [18, -6, 0], [1, .8, -.3]], fR: 'relax' },
  { t: 1.3, b: { lean: 26, neck: -8, look: [10, 8, 15], twist: 14, side: 8, jaw: 5, brow: -6 }, L: [[3.6, F, 2.9], [0, -6, 0], [1, .8, -.3]], R: [[3.4, F, 6.9], [0, -8, 0], [1, .8, -.3]], fL: 'flat', fR: 'flat' },
  { t: 1.95, b: { hips: [-.32, -.3, .3], lean: 30, neck: -12, look: [12, 0, 0], jaw: 2, brow: -6 }, L: [[3.9, 2.6, 5.2], [18, -6, 0], [1, .8, -.3]], R: [[3.5, F, 4.9], [0, -8, 0], [1, .8, -.3]], fL: 'relax' },
  { t: 2.6, b: { lean: 26, neck: -8, look: [10, -8, -15], twist: -14, side: -8, jaw: 5, brow: -6 }, L: [[3.4, F, 6.9], [0, -8, 0], [1, .8, -.3]], fL: 'flat', R: [[3.6, F, 2.9], [0, -6, 0], [1, .8, -.3]], fR: 'flat' }],
  { loop: true, steps: [0, 1.3], events: [[.02, 'step'], [1.3, 'step']], breath: .4, life: .3 });
/** turning to its left: left hand steps out, right hand follows */
const turn_l = clip(2, [
  { t: 0, b: { lean: 20, neck: -4, look: [10, 14, 6], twist: 6, jaw: 3 }, L: [[4.4, F, 4.2], [0, 4, 0], [1, .8, -.3]], R: [[4.0, F, 4.6], [0, -4, 0], [1, .8, -.3]], fL: 'flat', fR: 'flat' },
  { t: .5, b: { lean: 18, neck: -2, look: [10, 22, 8], twist: 14, jaw: 5 }, L: [[5.6, 2.3, 3.4], [14, 20, 0], [1, .8, -.3]], R: [[3.4, F, 5.2], [0, 6, 0], [1, .8, -.3]], fL: 'relax' },
  { t: .95, ease: 'in', b: { lean: 23, neck: -6, look: [12, 20, 6], twist: 12, side: 3, jaw: 2 }, L: [[5.6, F, 2.9], [0, 24, 0], [1, .8, -.3]], fL: 'flat' },
  { t: 1.45, b: { lean: 18, neck: -2, look: [10, 14, 6], twist: 8, jaw: 5 }, L: [[5.0, F, 3.6], [0, 14, 0], [1, .8, -.3]], R: [[3.4, 2.1, 5.2], [14, -10, 0], [1, .8, -.3]], fR: 'relax' },
  { t: 2, ease: 'in', b: { lean: 20, neck: -4, look: [10, 14, 6], twist: 6, jaw: 3 }, L: [[4.4, F, 4.2], [0, 4, 0], [1, .8, -.3]], R: [[4.0, F, 4.6], [0, -4, 0], [1, .8, -.3]], fL: 'flat', fR: 'flat' }],
  { loop: true, steps: [.95, 1.98], events: [[.95, 'step'], [1.98, 'step']], breath: .4, life: .3 });

// ───────────── attacks ─────────────
const UP: V3 = [1, .1, -.6];
/** the left palm goes up like a verdict, hangs, and falls */
const slam_l = clip(3.3, [st(0),
  { t: .2, ease: 'out', b: { hips: [-.1, -.35, .15], lean: 24, neck: -6, look: [12, 10, 6], twist: 4, side: 3, jaw: 2, brow: -8 }, L: [[3.8, 3.2, 3.8], [-30, 0, 20], PO], fL: 'fist', R: [[4.1, .45, 4.2], [0, 6, 0], PO], fR: 'flat' },
  { t: .58, ease: 'inout', b: { hips: [-.25, .2, -.35], lean: -12, neck: 14, look: [8, 10, -14], twist: 20, side: -10, jaw: 10, brow: -10 }, L: [[3.6, 8.5, 1.3], [-74, 0, 0], UP], fL: 'splay', R: [[4.2, .5, 4.2], [0, 6, 0], PO], fR: 'claw' },
  { t: .88, ease: 'out', b: { hips: [-.35, .4, -.6], lean: -20, neck: 19, look: [12, 9, -20], twist: 27, side: -14, jaw: 20, brow: -16 }, L: [[3.0, 9.4, .5], [-96, 0, 0], UP], fL: ['splay', 1.25] },
  { t: .97, ease: 'in', b: { hips: [-.05, .1, .1], lean: 10, neck: 8, look: [18, 5, -8], twist: 8, side: -4, jaw: 26, brow: -16 }, L: [[2.3, 8.9, 2.3], [-96, 0, 0], UP], fL: ['splay', 1.1] },
  { t: 1.04, ease: 'in3', b: { hips: [.2, -.35, .55], lean: 42, neck: -4, look: [34, 0, 4], twist: -14, side: 6, jaw: 2, brow: -14 }, L: [[.9, F, 6.7], [0, -10, 0], [1, .9, -.3]], fL: 'flat' },
  { t: 1.11, ease: 'out', b: { hips: [.25, -.6, .8], lean: 50, neck: -13, look: [42, 0, 10], twist: -18, side: 9, jaw: 12, brow: -12 }, L: [[.9, F - .06, 6.8], [0, -10, 0], [1, .9, -.3]], fL: ['splay', 1.45] },
  { t: 1.32, b: { hips: [.2, -.45, .62], lean: 44, neck: -8, look: [33, 2, 8], twist: -14, side: 7, jaw: 4, brow: -10 }, L: [[.9, F, 6.8], [0, -10, 0], [1, .9, -.3]], fL: ['splay', 1.1] },
  { t: 1.75, b: { hips: [.15, -.35, .5], lean: 39, neck: -6, look: [28, 2, 14], twist: -12, side: 5, jaw: 7, brow: 6 }, L: [[.9, F, 6.8], [0, -10, 0], [1, .9, -.3]], fL: ['claw', .7] },
  { t: 2.3, b: { hips: [.1, -.25, .4], lean: 36, neck: -4, look: [26, 4, 9], twist: -10, side: 4, jaw: 4, brow: 0 }, L: [[.95, F, 6.7], [0, -10, 0], [1, .9, -.3]], fL: 'relax' }, st(3.3)],
  { hits: [[.98, 1.12]], events: [[.85, 'swing'], [1.04, 'impact']], cancel: 2.4, shake: [[1.04, 4, 4.5]] });
const doubleslam = clip(3.8, [st(0),
  { t: .25, ease: 'out', b: { hips: [0, -.55, .3], lean: 32, neck: -10, look: [16, 0, 8], jaw: 2, brow: -10 }, L: [[3.4, 1.4, 4.4], [-10, 0, 0], PO], R: [[3.7, .8, 4.3], [-6, 6, 0], PO], fL: 'claw', fR: 'claw' },
  { t: .72, ease: 'inout', b: { hips: [0, .35, -.4], lean: -14, neck: 11, look: [-8, 0, -8], jaw: 16, brow: -12, side: 3 }, L: [[4.9, 8.4, 1.5], [-60, 10, 0], UP], R: [[4.6, 7.7, 1.8], [-60, 10, 0], UP], fL: ['splay', 1.2], fR: ['splay', 1.2] },
  { t: 1.16, ease: 'out', b: { hips: [0, .75, -.9], lean: -31, neck: 22, look: [-6, 0, 0], jaw: 34, brow: -18 }, L: [[1.5, 10, -.7], [-118, 0, 0], UP], R: [[1.5, 10, -.7], [-118, 0, 0], UP], fL: 'fist', fR: 'fist' },
  { t: 1.25, ease: 'in', b: { hips: [0, .3, .1], lean: 6, neck: 12, look: [10, 0, 0], jaw: 38, brow: -18 }, L: [[1.4, 9.2, 1.6], [-100, 0, 0], UP], R: [[1.4, 9.2, 1.6], [-100, 0, 0], UP] },
  { t: 1.32, ease: 'in3', b: { hips: [0, -.45, .8], lean: 50, neck: -8, look: [30, 0, 0], jaw: 6, brow: -16 }, L: [[.95, .95, 6.6], [6, -4, 0], [1, .9, -.3]], R: [[.95, .95, 6.6], [6, -4, 0], [1, .9, -.3]], fL: 'fist', fR: 'fist' },
  { t: 1.41, ease: 'out', b: { hips: [0, -.75, 1.0], lean: 59, neck: -18, look: [42, 0, 0], jaw: 22, brow: -14 }, L: [[1.0, .9, 6.7], [4, -4, 0], [1, .9, -.3]], R: [[1.0, .9, 6.7], [4, -4, 0], [1, .9, -.3]] },
  { t: 1.6, ease: 'out3', b: { hips: [0, -.6, .85], lean: 53, neck: -13, look: [34, 0, 6], jaw: 14, brow: -12 }, L: [[1.4, F, 6.6], [0, 0, 0], [1, .9, -.3]], R: [[1.4, F, 6.6], [0, 0, 0], [1, .9, -.3]], fL: ['splay', 1.45], fR: ['splay', 1.45] },
  { t: 2.1, b: { hips: [-.1, -.45, .7], lean: 47, neck: -8, look: [30, 5, 15], jaw: 5, side: 4 }, L: [[1.5, F, 6.6], [0, 0, 0], [1, .9, -.3]], R: [[1.4, F, 6.6], [0, 0, 0], [1, .9, -.3]], fL: ['claw', .6], fR: 'flat' },
  { t: 2.8, b: { hips: [.1, -.3, .5], lean: 42, neck: -6, look: [26, -4, -12], jaw: 9, brow: 4, side: -4 }, L: [[1.6, F, 6.4], [0, 0, 0], [1, .9, -.3]], R: [[1.6, F, 6.4], [0, 0, 0], [1, .9, -.3]], fL: 'relax', fR: ['claw', .5] }, st(3.8)],
  { hits: [[1.26, 1.4]], events: [[1.12, 'swing'], [1.32, 'impact']], cancel: 2.9, shake: [[1.32, 6.5, 3.6]] });
/** the left hand rakes the floor from far left to far right, fingers combing sparks */
const LOW: V3 = [1, .8, -.4];
const rake = clip(3.1, [st(0),
  { t: .5, ease: 'inout', b: { hips: [.15, 0, -.1], lean: 8, neck: 2, look: [12, 14, -18], twist: 30, side: 10, jaw: 8, brow: -10 }, L: [[7.1, 2.6, 2.2], [-24, 60, -30], LOW], fL: ['splay', 1.3], R: [[4.0, F, 4.0], [0, 0, 0], PO], fR: 'claw' },
  { t: .95, ease: 'out', b: { hips: [.4, -.35, -.35], lean: 14, neck: 0, look: [14, 20, -24], twist: 42, side: 15, jaw: 20, brow: -14 }, L: [[8.0, .75, 1.6], [6, 82, 0], LOW], fL: 'claw' },
  { t: 1.05, ease: 'in3', b: { hips: [.1, -.4, .3], lean: 34, neck: -8, look: [22, 8, -6], twist: 12, side: 6, jaw: 8 }, L: [[4.6, .72, 6.4], [6, 44, 0], LOW] },
  { t: 1.17, ease: 'linear', b: { hips: [-.2, -.4, .4], lean: 38, neck: -10, look: [24, -18, 6], twist: -20, side: -4, jaw: 6 }, L: [[-1.4, .72, 6.9], [6, -16, 0], LOW] },
  { t: 1.32, ease: 'out3', b: { hips: [-.4, -.3, .3], lean: 34, neck: -8, look: [20, -34, 18], twist: -44, side: -12, jaw: 3 }, L: [[-4.6, 1.0, 5.0], [0, -52, 14], [1, .8, .2]], fL: ['splay', 1.35] },
  { t: 1.9, b: { hips: [-.35, -.25, .25], lean: 32, neck: -8, look: [18, -24, 8], twist: -34, side: -6, jaw: 6 }, L: [[-4.4, .5, 5.0], [0, -50, 8], [1, .8, .2]], fL: 'relax' }, { t: 2.3, b: { hips: [-.2, -.2, .2], lean: 26, neck: -4, look: [16, -14, 5], twist: -22, side: -4, jaw: 4 }, L: [[-2.6, 1.0, 5.6], [-10, -36, 10], [1, .8, .1]] }, st(3.1)],
  { hits: [[1.0, 1.24]], events: [[.95, 'swing'], [1.1, 'impact']], cancel: 2.4, shake: [[1.17, 1.4, 5]] });
/** all fingers go into the floor like roots; spikes erupt on every cast */
const tendrils = clip(3.6, [st(0),
  { t: .6, ease: 'inout', b: { hips: [0, .2, -.2], lean: -4, neck: 6, look: [-12, 0, 0], jaw: 10, brow: -8 }, L: [[3.4, 5.6, 4.6], [30, -10, 0], PO], R: [[3.4, 5.6, 4.6], [30, -10, 0], PO], fL: 'splay', fR: 'splay' },
  { t: .9, ease: 'out', b: { hips: [0, .3, -.3], lean: -8, neck: 6, look: [-18, 0, 0], jaw: 16, brow: -12 }, L: [[3.2, 6.1, 4.5], [40, -10, 0], PO], R: [[3.2, 6.1, 4.5], [40, -10, 0], PO], fL: ['claw', .6], fR: ['claw', .6] },
  { t: 1.02, ease: 'in3', b: { hips: [0, -.3, .3], lean: 30, neck: -14, look: [6, 0, 0], jaw: 22, brow: -14 }, L: [[2.7, 1.25, 5.0], [68, -10, 0], [1, 1, -.2]], R: [[2.7, 1.25, 5.0], [68, -10, 0], [1, 1, -.2]], fL: 'flat', fR: 'flat' },
  { t: 1.4, b: { hips: [0, -.35, .3], lean: 34, neck: -22, look: [0, 8, 6], jaw: 28, brow: -14 }, L: [[2.7, 1.05, 5.0], [68, -10, 0], [1, 1, -.2]], R: [[2.7, 1.05, 5.0], [68, -10, 0], [1, 1, -.2]] },
  { t: 1.85, b: { hips: [0, -.3, .3], lean: 32, neck: -20, look: [0, -8, -6], jaw: 22, brow: -12 } }, { t: 2.3, b: { hips: [0, -.35, .3], lean: 34, neck: -22, look: [2, 4, 4], jaw: 26, brow: -12 } },
  { t: 2.8, b: { hips: [0, -.2, .2], lean: 28, neck: -10, look: [14, 0, 0], jaw: 6, brow: 0 }, L: [[2.8, 1.3, 5.0], [60, -10, 0], [1, 1, -.2]], R: [[2.8, 1.3, 5.0], [60, -10, 0], [1, 1, -.2]] }, st(3.6)],
  { events: [[1.02, 'impact'], [1.05, 'cast'], [1.5, 'cast'], [1.95, 'cast']], cancel: 2.8, shake: [[1.02, 2, 5], [1.5, 1.2, 5], [1.95, 1.2, 5]] });
/** pushes the glasses up with one enormous finger. Then every eye opens. hits window = beam on */
const gaze = clip(4.8, [st(0),
  { t: .45, ease: 'inout', b: { lean: 6, neck: 4, look: [16, 0, 4], jaw: 1, brow: 4 }, R: [[2.2, 5.0, 4.5], [-112, -24, 0], [1, .3, -.4]], fR: 'point', L: [[4.4, F, 3.6], [0, 6, 0], PO], fL: 'claw' },
  { t: .75, ease: 'out', b: { lean: 5, neck: 4, look: [18, 0, 4], jaw: 1, brow: 6 }, R: [[1.90, 5.18, 3.55], [-122, -24, 0], [1, .3, -.4]], fR: 'point' }, { t: .95, ease: 'inout', b: { lean: 3, neck: 4, look: [2, 0, 0], jaw: 1, brow: 0 }, R: [[1.88, 5.69, 3.40], [-122, -24, 0], [1, .3, -.4]] },
  { t: 1.35, ease: 'inout', b: { hips: [0, .1, -.3], lean: -6, neck: 10, look: [-8, 26, 0], jaw: 8, brow: -14 }, R: [[4.4, F, 3.6], [0, 6, 0], PO], fR: 'claw' },
  { t: 1.6, ease: 'out', b: { hips: [0, -.1, .3], lean: 24, neck: -6, look: [16, 46, 6], twist: 10, jaw: 24, brow: -18 } }, { t: 2.7, ease: 'inout', b: { hips: [0, -.1, .3], lean: 26, neck: -6, look: [14, 0, 0], twist: 0, jaw: 28, brow: -18 } }, { t: 3.6, ease: 'inout', b: { hips: [0, -.1, .3], lean: 24, neck: -6, look: [16, -46, -6], twist: -10, jaw: 24, brow: -18 } },
  { t: 4.0, b: { lean: 24, neck: 0, look: [30, -20, -4], jaw: 8, brow: 4 } }, st(4.8)], { hits: [[1.6, 3.6]], events: [[.95, 'swing'], [1.6, 'cast']], cancel: 3.9, shake: [[1.6, .8, .6]] });
/** the whole head comes down on you and stays there, panting */
const lunge = clip(4.2, [st(0),
  { t: .55, ease: 'inout', b: { hips: [0, .3, -.5], lean: -20, neck: -12, look: [-4, 0, 22], jaw: 10, brow: -14 }, L: [[5.0, 1.6, 3.4], [10, 14, 0], PO], R: [[5.0, 1.6, 3.4], [10, 14, 0], PO], fL: 'claw', fR: 'claw' },
  { t: 1.05, ease: 'out', b: { hips: [0, .6, -1.1], lean: -31, neck: -30, look: [-6, 0, 30], jaw: 50, brow: -20 }, L: [[5.4, .72, 2.8], [6, 14, 0], PO], R: [[5.4, .72, 2.8], [6, 14, 0], PO] },
  { t: 1.16, ease: 'in3', b: { hips: [0, -.7, 1.0], head: [1.75, 5.2], look: [14, 0, -4], jaw: 40, brow: -20 }, L: [[5.0, .72, 3.2], [6, 14, 0], PO], R: [[5.0, .72, 3.2], [6, 14, 0], PO] },
  { t: 1.22, ease: 'out', b: { hips: [0, -.8, 1.1], head: [1.3, 5.3], look: [20, 0, -8], jaw: -6, brow: -18 } }, { t: 1.6, b: { hips: [0, -.75, 1.0], head: [1.42, 5.2], look: [16, 4, -12], jaw: 8, brow: 0 }, fL: 'relax', fR: 'relax' },
  { t: 2.1, b: { hips: [0, -.8, 1.0], head: [1.28, 5.2], look: [18, -3, -10], jaw: 2, brow: 6 } }, { t: 2.6, b: { hips: [0, -.75, 1.0], head: [1.42, 5.15], look: [16, 2, -8], jaw: 10, brow: 6 } }, { t: 3.1, b: { hips: [0, -.7, .9], head: [1.7, 5.05], look: [18, 0, -4], jaw: 3, brow: 0 }, L: [[4.6, F, 3.6], [0, 10, 0], PO], R: [[4.6, F, 3.6], [0, 10, 0], PO], fL: 'flat', fR: 'flat' }, st(4.2)],
  { hits: [[1.1, 1.24]], events: [[1.05, 'swing'], [1.2, 'impact']], move: [[0, 0, 0], [.55, 0, -.4], [1.05, 0, -.6], [1.17, 0, 3], [3.0, 0, 3], [4.1, 0, 0]], cancel: 3.1, shake: [[1.2, 4, 4]] });
/** lifts the edge of the floor like a tablecloth and snaps it. Three times. */
const heave = (t: number, last = false, g = 1): K[] => [{ t: t - .38, ease: 'inout', b: { hips: [.2 * g, .25, -.25], lean: 4, neck: 4, look: [6, -6 * g, 15 * g], twist: 10 * g, side: -7 * g, jaw: 10, brow: -6 }, L: [[3.0, 4.1 + .8 * g, 3.4], [-62, -6, 0], PO], R: [[3.0, 4.1 - .8 * g, 3.4], [-62, -6, 0], PO], fL: 'cup', fR: 'cup' }, { t, ease: 'in3', b: { hips: [0, -.3, .5], lean: 36, neck: -10, look: [18, 0, 0], jaw: 18, brow: -12 }, L: [[2.7, F + .1, 7.0], [0, 0, 0], LOW], R: [[2.7, F + .1, 7.0], [0, 0, 0], LOW], fL: ['splay', 1.35], fR: ['splay', 1.35] }, { t: t + (last ? .5 : .2), b: { hips: [0, -.25, .45], lean: 34, neck: -8, look: [16, 0, 0], jaw: 8, brow: -8 }, L: [[3.1, F, 7.0], [0, 8, 0], LOW], R: [[3.1, F, 7.0], [0, 8, 0], LOW] }];
const landscape = clip(4.9, [st(0), { t: .35, b: { lean: 20, neck: -2, look: [18, 0, 0], jaw: 3 }, L: [[2.8, F, 5.4], [0, 0, 0], LOW], R: [[2.8, F, 5.4], [0, 0, 0], LOW], fL: 'flat', fR: 'flat' }, ...heave(1.0), ...heave(1.9, false, -1), ...heave(2.8, true), { t: 3.9, b: { hips: [0, -.2, .3], lean: 30, neck: -4, look: [20, 0, 4], jaw: 8, brow: 4 }, L: [[3.0, F, 6.6], [0, 4, 0], LOW], R: [[3.0, F, 6.6], [0, 4, 0], LOW], fL: 'relax', fR: 'relax' }, st(4.9)], { events: [[1.0, 'cast'], [1.0, 'impact'], [1.9, 'cast'], [1.9, 'impact'], [2.8, 'cast'], [2.8, 'impact']], cancel: 3.9, shake: [[1, 2, 6], [1.9, 2, 6], [2.8, 3, 5]] });
/** a breath the size of the room. cast = safe circles appear, impact = nova */
const layoffs = clip(6.4, [st(0),
  { t: .8, ease: 'inout', b: { lean: 24, neck: 4, look: [26, 0, 0], jaw: 2, brow: 8 }, L: [[1.0, 3.2, 4.6], [-60, -40, 40], PO], R: [[1.0, 3.2, 4.6], [-60, -40, 40], PO], fL: 'cup', fR: 'cup' },
  { t: 2.2, ease: 'inout', b: { hips: [0, .4, -.4], lean: -14, neck: 0, look: [-14, 0, 0], jaw: 18, brow: 6 }, L: [[6.6, 5.6, 2.4], [-40, 50, 90], [1, -.2, -.8]], R: [[6.6, 5.6, 2.4], [-40, 50, 90], [1, -.2, -.8]], fL: 'splay', fR: 'splay' },
  { t: 3.5, ease: 'out', b: { hips: [0, .75, -.7], lean: -26, neck: -8, look: [-34, 0, 0], jaw: 40, brow: 0 }, L: [[7.6, 7.4, .6], [-50, 70, 90], [1, -.2, -.8]], R: [[7.6, 7.4, .6], [-50, 70, 90], [1, -.2, -.8]], fL: ['splay', 1.2], fR: ['splay', 1.2] },
  { t: 3.62, ease: 'in3', b: { hips: [0, -.5, .8], lean: 46, neck: -22, look: [4, 0, 0], jaw: 52, brow: -20 }, L: [[2.6, F, 6.4], [0, 0, 0], LOW], R: [[2.6, F, 6.4], [0, 0, 0], LOW], fL: ['splay', 1.45], fR: ['splay', 1.45] },
  { t: 4.1, ease: 'out', b: { hips: [0, -.5, .8], lean: 48, neck: -20, look: [10, 0, 0], jaw: 44, brow: -14 } }, { t: 4.7, b: { hips: [0, -.7, .7], lean: 56, neck: 0, look: [42, 0, 5], jaw: 14, brow: 10 }, L: [[2.8, F, 5.8], [0, 0, 0], LOW], R: [[2.8, F, 5.8], [0, 0, 0], LOW], fL: 'relax', fR: 'relax' }, { t: 5.5, b: { hips: [0, -.65, .7], lean: 54, neck: 0, look: [40, 0, 2], jaw: 6, brow: 10 } }, st(6.4)],
  { hits: [[3.6, 3.8]], events: [[1.0, 'cast'], [3.5, 'swing'], [3.62, 'impact']], cancel: 5.5, shake: [[3.62, 5, 2.4]] });
/** Compressed Century: seven alternating palms, each decade shorter, the last one held */
export const CENTURY = [1.0, 1.38, 1.74, 2.08, 2.40, 2.70, 3.30];
const century = clip(6.2, (() => { const ks: K[] = [st(0), { t: .55, ease: 'inout', b: { hips: [0, .25, -.3], lean: -8, neck: 8, look: [4, 0, 0], jaw: 16, brow: -14 }, L: [[3.4, 8.2, 1.8], [-70, 0, 0], UP], R: [[3.4, 7.0, 2.8], [-60, 0, 0], UP], fL: 'splay', fR: 'splay' }]; const X = [.8, .7, .3, .6, .4, .2, .2], Z = [6.2, 6.5, 7.0, 6.6, 7.2, 6.8, 7.0];
  CENTURY.forEach((t, i) => { const s: S = i % 2 ? 'R' : 'L', o: S = i % 2 ? 'L' : 'R', last = i === 6, sg = s === 'L' ? 1 : -1, wind = last ? .2 : .13;
    ks.push({ t: t - wind, ease: 'out', b: { hips: [-.15 * sg, last ? .4 : .1, last ? -.3 : .1], lean: last ? -10 : 14, neck: last ? 10 : -2, look: [last ? 0 : 16, 5 * sg, -4 * sg], twist: 14 * sg, side: -5 * sg, jaw: 16, brow: -16 }, [s]: [[last ? 2.4 : 3.0, last ? 9.4 : 6.4 + (i % 3) * .3, last ? 1.0 : 3.6], [last ? -90 : -56, 0, 0], UP], ['f' + s]: 'splay' } as K);
    ks.push({ t, ease: 'in3', b: { hips: [.15 * sg, last ? -.55 : -.25, last ? .8 : .4], lean: last ? 50 : 34, neck: -8, look: [26, -4 * sg, 4 * sg], twist: -12 * sg, side: 5 * sg, jaw: 5, brow: -16 }, [s]: [[X[i], F, Z[i]], [0, -6, 0], [1, .9, -.3]], ['f' + s]: ['splay', last ? 1.45 : 1.15], ...(last ? {} : { [o]: [[3.0, 5.4, 3.8], [-50, 0, 0], UP], ['f' + o]: 'relax' }) } as K); });
  ks.push({ t: 3.42, ease: 'out', b: { hips: [.15, -.7, .9], lean: 56, neck: -14, look: [38, 0, 5], jaw: 20, brow: -10 }, R: [[2.6, F, 5.4], [0, 0, 0], LOW], fR: 'flat' }, { t: 4.0, b: { hips: [0, -.8, .9], head: [1.65, 4.8], look: [24, 0, 10], jaw: 14, brow: 12 }, fL: 'limp', fR: 'limp' }, { t: 4.6, b: { hips: [0, -.7, .9], head: [1.9, 4.8], look: [20, 0, 8], jaw: 5, brow: 14 } }, { t: 5.2, b: { hips: [0, -.8, .9], head: [1.65, 4.8], look: [24, 0, 6], jaw: 14, brow: 12 } }, st(6.2)); return ks; })(),
  { hits: CENTURY.map(t => [t - .05, t + .07] as [number, number]), events: [[.6, 'swing'], ...CENTURY.map(t => [t, 'impact'] as [number, string])], cancel: 5.2, shake: CENTURY.map((t, i) => [t, i === 6 ? 4.5 : 1.8, i === 6 ? 4 : 8] as [number, number, number]) });
/** "That is such a good point." The kindest hand in the world. Then it closes. */
const sycophant = clip(4.4, [st(0),
  { t: .7, ease: 'inout', b: { lean: 20, neck: 4, look: [16, -4, 12], twist: -6, jaw: 4, brow: 26 }, L: [[3.4, 2.4, 4.4], [-30, -10, 110], PO], fL: 'cup', R: [[2.2, 2.0, 5.4], [-18, -8, 165], PO], fR: ['fist', .5] },
  { t: 1.35, ease: 'inout', b: { hips: [0, -.2, .3], lean: 30, neck: 4, look: [24, -4, 28], twist: -12, jaw: 6, brow: 30 }, R: [[.7, .75, 5.9], [-6, -6, 178], [1, .4, -.8]], fR: ['cup', .4] },
  { t: 1.85, b: { hips: [0, -.2, .3], lean: 31, neck: 4, look: [24, -4, 34], twist: -12, jaw: 9, brow: 32 }, R: [[.7, .62, 6.0], [-4, -6, 180], [1, .4, -.8]], fR: 'splay' },
  { t: 1.93, ease: 'in', b: { hips: [0, -.2, .35], lean: 32, neck: 2, look: [24, -4, 4], twist: -12, jaw: 2, brow: -24 }, R: [[.7, 1.0, 5.9], [-14, -6, 180], [1, .4, -.8]], fR: ['fist', .8] }, { t: 1.99, ease: 'out', R: [[.7, 1.25, 5.8], [-20, -6, 180], [1, .4, -.8]], fR: 'fist' },
  { t: 2.5, ease: 'inout', b: { lean: 18, neck: 2, look: [18, -8, 0], twist: -6, jaw: 12, brow: -14 }, R: [[1.0, 2.9, 5.0], [-50, -10, 180], PO], fR: 'fist' }, { t: 3.1, b: { hips: [0, -.1, .1], lean: 22, neck: 4, look: [26, -8, 8], twist: -6, jaw: 3, brow: 20 }, R: [[1.2, 2.5, 4.9], [-34, -10, 180], PO], fR: ['cup', 1] }, { t: 3.5, b: { hips: [0, -.1, .1], lean: 22, neck: 4, look: [26, -8, -8], twist: -6, jaw: 3, brow: 22 } }, st(4.4)],
  { hits: [[1.88, 2.0]], events: [[.7, 'cast'], [1.85, 'swing'], [1.95, 'impact']], cancel: 3.5, shake: [[1.95, 1.4, 6]] });

// ───────────── reactions ─────────────
const parried = clip(1.7, [
  { t: 0, b: { hips: [.1, -.3, .5], lean: 36, neck: -4, look: [30, 0, 4], jaw: 4, brow: -10 }, L: [[1.2, .8, 6.4], [-10, -10, 0], LOW], fL: 'flat', R: [[3.8, 2.4, 4.2], [-30, 0, 30], PO], fR: 'relax' },
  { t: .14, ease: 'out3', b: { hips: [-.2, .35, -.5], lean: -14, neck: -4, look: [-20, 10, 14], twist: 24, side: -8, jaw: 26, brow: 20 }, L: [[5.4, 6.2, 1.8], [-100, 40, 30], UP], fL: 'splay', R: [[5.2, 3.6, 2.6], [-60, 30, 30], PO], fR: 'splay' },
  { t: .6, b: { hips: [-.25, .1, -.5], lean: -8, neck: 4, look: [6, 6, 18], twist: 16, side: -6, jaw: 14, brow: 22 }, L: [[5.6, 4.8, 1.6], [-80, 40, 40], PO], fL: 'relax' }, { t: 1.05, b: { hips: [-.1, -.1, -.2], lean: 8, neck: 6, look: [22, 0, 8], twist: 8, jaw: 6, brow: 14 }, L: [[4.6, 3.6, 3.0], [-60, 10, 40], PO], R: [[4.0, 2.8, 3.8], [-30, 0, 60], PO], fR: 'relax' }, st(1.7)], { shake: [[.02, 3, 5]] });
const HD = (t: number, y: number, z: number, look: V3, jaw: number, o: Partial<K> = {}): K => ({ t, b: { hips: [0, -.85 + (y - 1.5) * .3, 1.0], head: [y, z], look, jaw, brow: 18 }, L: [[3.3, F, 4.9], [0, 6, 0], LOW], R: [[2.9, F, 5.5], [0, -4, 0], LOW], fL: 'limp', fR: 'limp', ...o });
const stagger = clip(3.2, [HD(0, 1.26, 5.0, [20, 0, 6], 10), HD(.8, 1.48, 5.0, [15, 3, 8], 4), HD(1.6, 1.26, 5.0, [21, 0, 4], 12), HD(2.4, 1.44, 4.95, [16, -3, 3], 4), HD(3.2, 1.26, 5.0, [20, 0, 6], 10)], { loop: true, breath: .6, life: .5 });
const stagger_end = clip(1.9, [HD(0, 1.26, 5.0, [20, 0, 6], 10), { ...HD(.4, 1.2, 4.9, [26, 0, 0], 0), fL: 'claw', fR: 'claw' }, { t: .85, ease: 'inout', b: { hips: [0, .3, -.4], lean: -10, neck: -14, look: [-26, 0, 0], jaw: 44, brow: -20 }, L: [[5.2, 3.6, 3.4], [-60, 30, 40], PO], R: [[5.2, 3.6, 3.4], [-60, 30, 40], PO], fL: 'splay', fR: 'splay' }, { t: 1.3, b: { hips: [0, .2, -.3], lean: -6, neck: -8, look: [-14, 0, 0], jaw: 38, brow: -18 } }, st(1.9)], { events: [[.8, 'swing']], shake: [[.85, 1.6, 2]] });
const hit = clip(.7, [st(0), st(.07, { ease: 'out', b: { hips: [0, 0, -.2], lean: 0, neck: -6, look: [-8, 8, 10], twist: 7, jaw: 14, brow: 14 } }), st(.3, { b: { lean: 7, neck: 2, look: [12, 4, 5], twist: 3, jaw: 5, brow: 8 } }), st(.7)], { shake: [[.05, 2, 7]] });
/** Out of the floor: two hands first, then everything else he became. */
const birth = clip(5.6, [
  { t: 0, root: [0, -11, 0], b: { lean: 30, neck: 20, look: [50, 0, 0], jaw: 0, brow: 0 }, L: [[2.6, -3.4, 3.4], [-90, 0, 0], [1, .2, -.4]], R: [[2.4, -5.2, 3.0], [-90, 0, 0], [1, .2, -.4]], fL: 'limp', fR: 'limp' },
  { t: .35, ease: 'in', root: [0, -10, 0], L: [[2.7, 1.8, 3.6], [-86, 0, 0], [1, .2, -.4]], fL: 'splay' }, { t: .62, ease: 'inout', L: [[3.0, 1.9, 4.2], [-40, 0, 0], [1, .4, -.4]] }, { t: .74, ease: 'in3', root: [0, -9.4, 0], L: [[3.1, F, 4.6], [0, 0, 0], [1, .4, -.4]], fL: 'claw' },
  { t: 1.1, ease: 'inout', root: [0, -9, 0], R: [[2.8, 2.2, 4.0], [-70, 0, 0], [1, .3, -.4]], fR: 'splay' }, { t: 1.28, ease: 'in3', R: [[3.0, F, 4.8], [0, 0, 0], [1, .4, -.4]], fR: 'claw' },
  { t: 2.5, ease: 'inout', root: [0, -3.6, 0], b: { lean: 26, neck: 22, look: [54, 0, 0], jaw: 0, brow: 0 }, L: [[3.3, F, 4.4], [0, 4, 0], PO], R: [[3.2, F, 4.5], [0, 4, 0], PO] },
  { t: 3.3, ease: 'out', root: [0, 0, 0], b: { hips: [0, -.4, .2], lean: 28, neck: 20, look: [46, 0, 0], jaw: 0, brow: 4 }, L: [[3.6, F, 4.2], [0, 6, 0], PO], R: [[3.4, F, 4.4], [0, 4, 0], PO] }, { t: 3.7, b: { hips: [0, -.35, .2], lean: 26, neck: 16, look: [40, 0, 6], jaw: 0, brow: 6 } },
  { t: 4.15, ease: 'inout', b: { lean: 14, neck: 6, look: [12, 0, 12], jaw: 3, brow: 16 } }, { t: 4.7, ease: 'inout', b: { hips: [0, .4, -.4], lean: -10, neck: 2, look: [-8, 0, 0], jaw: 30, brow: -12 }, L: [[5.8, 4.6, 3.4], [-60, 30, 40], PO], R: [[5.8, 4.6, 3.4], [-60, 30, 40], PO], fL: 'splay', fR: 'splay' },
  { t: 5.1, b: { hips: [0, .35, -.3], lean: -6, neck: 0, look: [-4, 0, 0], jaw: 26, brow: -10 } }, st(5.6)], { events: [[.35, 'appear'], [.74, 'impact'], [1.28, 'impact'], [3.2, 'land'], [3.95, 'cast'], [4.65, 'swing']], shake: [[.74, 0, 5], [4.6, 1.4, 1.6]] });
/** It unravels, and still has one more point to make. */
const death = clip(6, [st(0),
  { t: .25, ease: 'out3', b: { hips: [0, .2, -.6], lean: -18, neck: -14, look: [-34, 0, 10], jaw: 44, brow: 26 }, L: [[5.6, 5.0, 2.0], [-90, 30, 30], PO], R: [[5.2, 4.2, 2.6], [-80, 30, 30], PO], fL: 'splay', fR: 'splay' },
  { t: 1.0, b: { hips: [.2, 0, -.5], lean: -4, neck: 0, look: [4, 10, 18], jaw: 20, brow: 28 }, L: [[1.0, 4.4, 2.6], [-70, -70, 20], PO], fL: 'claw', R: [[4.6, 1.6, 3.6], [-10, 10, 20], PO], fR: 'relax' }, { t: 1.9, ease: 'inout', b: { hips: [0, -.7, .3], lean: 34, neck: 8, look: [36, 0, 8], jaw: 8, brow: 28 }, L: [[2.6, F, 4.6], [0, 0, 0], LOW], fL: 'limp', R: [[3.6, F, 4.4], [0, 0, 0], LOW], fR: 'limp' },
  { t: 2.7, ease: 'inout', b: { hips: [0, -.8, .5], lean: 40, neck: -10, look: [10, 0, 12], jaw: 7, brow: 32 }, R: [[1.0, 2.6, 6.4], [-40, -8, 90], PO], fR: 'cup' }, { t: 3.2, b: { hips: [0, -.8, .5], lean: 40, neck: -12, look: [6, 0, 14], jaw: 10, brow: 34 }, R: [[.7, 3.5, 6.6], [-64, -8, 20], PO], fR: 'pinch' }, { t: 3.6, b: { hips: [0, -.8, .5], lean: 41, neck: -11, look: [9, 0, 14], jaw: 5, brow: 34 }, R: [[.7, 3.1, 6.8], [-52, -8, 20], PO], fR: 'pinch' }, { t: 4.0, b: { hips: [0, -.8, .5], lean: 41, neck: -12, look: [7, 0, 14], jaw: 9, brow: 34 }, R: [[.8, 3.5, 6.6], [-60, -8, 30], PO], fR: 'pinch' },
  { t: 4.5, ease: 'inout', b: { hips: [0, -.9, .6], lean: 50, neck: -2, look: [30, 0, 14], jaw: 4, brow: 30 }, R: [[.9, 2.2, 6.6], [-20, -8, 150], PO], fR: ['cup', .6] }, { t: 5.0, ease: 'in', b: { hips: [0, -1.5, .8], lean: 78, neck: 14, look: [66, 0, 12], jaw: 12, brow: 20 }, R: [[1.0, F + .15, 6.6], [0, -8, 176], LOW], fR: 'limp' }, { t: 5.3, ease: 'out', b: { hips: [0, -1.55, .8], lean: 82, neck: 16, look: [74, 0, 10], jaw: 5, brow: 14 } }, { t: 6, b: { hips: [0, -1.65, .8], lean: 84, neck: 16, look: [76, 0, 10], jaw: 6, brow: 10 } }],
  { events: [[.1, 'swing'], [1.9, 'land'], [3.2, 'cast'], [5.0, 'impact']], shake: [[.2, 3, 2.5], [5, 2, 5]], breath: .5, life: .6 });

const swapEv = (c: ClipDef) => mirrorClip(c);
/** clip.post is not mirrored by the kit, ours is symmetric so it can be reused as is */
export const BOSS3_CLIPS: ClipSet = { idle, talk, crawl, turn_l, turn_r: swapEv(turn_l), slam_l, slam_r: swapEv(slam_l), doubleslam, rake, tendrils, gaze, lunge, landscape, layoffs, century, sycophant, parried, stagger, stagger_end, hit, birth, death };
