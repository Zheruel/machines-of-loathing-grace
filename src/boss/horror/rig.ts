/** ASMODEAI skeleton. ~8 m, faces +Z, left = +X. Hands rest palm-down, fingers forward (+Z), so an ik `rot` of [0,0,0] is a flat slam. */
import type { BoneDef, RigDef, V3 } from '../../kit/rig';
export const TENDRILS = 14, TL = 6, ROOTS = 9, RL = 6, FINGERS = 6;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotAx = (v: V3, k: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/** centre of the skull in rest space; face front is +Z */
export const HC: V3 = [0, 7.35, 1.05];
/** Crown tendrils: start on the scalp, sweep outward, then the curl tightens exponentially (his curls, his curve). */
export interface Tendril { p0: V3; dir: V3; axis: V3; len: number; r: number; pts: V3[]; curl: number }
const TD: [number, number, number, number, number][] = [ // azimuth° (0=front,+=left), elevation°, length, radius, curl
  [14, 62, 2.5, .20, 1], [-20, 60, 2.9, .22, -1], [52, 52, 3.1, .23, 1], [-56, 50, 2.8, .22, -1], [88, 40, 3.3, .24, 1], [-90, 42, 3.4, .24, -1], [100, 8, 2.9, .20, 1], [-100, 6, 3.0, .20, -1],
  [130, 50, 3.6, .25, 1], [-134, 48, 3.5, .25, -1], [178, 66, 3.9, .27, 1], [150, 12, 3.2, .22, 1], [-152, 10, 3.3, .22, -1], [2, 84, 3.4, .23, -1]];
export const TENDRIL: Tendril[] = TD.map(([az, el, len, r, curl], i) => { const a = az * Math.PI / 180, e = el * Math.PI / 180, n: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const p0: V3 = [HC[0] + n[0] * .60, HC[1] + .32 + n[1] * .60, HC[2] - .18 + n[2] * .70]; let d = norm([n[0] * 1.15, n[1] + .25, n[2] * .8 + (Math.abs(az) < 70 ? .25 : -.1)]);
  let ax = norm(cross(d, Math.abs(d[1]) > .93 ? [0, 0, 1] : [0, 1, 0])); ax = norm(add(ax, [0, 0, 1], (curl) * .8 * Math.sign(1))); ax = norm(add(ax, d, -(ax[0] * d[0] + ax[1] * d[1] + ax[2] * d[2])));
  const pts: V3[] = [p0]; let p = p0; const N = 48, dir0 = d; for (let k = 0; k < N; k++) { const t = k / N, kap = (.55 * Math.sin(t * 5 + i) + 21 * Math.exp(3.1 * (t - 1))) / N; d = rotAx(d, ax, -kap * (i % 3 === 1 ? -1 : 1) * 1.0); p = add(p, d, len * 1.22 / N); p = add(p, ax, (.004 + .012 * t * t) * (Math.sin(i * 3 + 1) > 0 ? 1 : -1)); pts.push(p); }
  return { p0, dir: dir0, axis: ax, len, r, pts, curl }; });
/** Floor roots: fan out over the ground, sparse in front so the player has room. */
export const ROOT_AZ = [28, -34, 72, -78, 112, -116, 150, -152, 180];
export const ROOT_PTS: V3[][] = ROOT_AZ.map((az, i) => { const a = az * Math.PI / 180, L = [3.4, 3.7, 5.4, 5.1, 6.3, 6.6, 6.9, 6.4, 7][i], o: V3[] = []; for (let k = 0; k <= 30; k++) { const t = k / 30, rad = .55 + L * t, w = Math.sin(t * 6.3 + i * 2.1) * .55 * t, y = 2.5 * Math.exp(-t * 5.2) + .16 * (1 - t) + .05; const s = Math.sin(a), c = Math.cos(a); o.push([s * rad + c * w, y, -.95 + c * rad - s * w]); } return o; });
const at = (pts: V3[], t: number): V3 => { const x = t * (pts.length - 1), i = Math.min(Math.floor(x), pts.length - 2), f = x - i; return add([pts[i][0] * (1 - f), pts[i][1] * (1 - f), pts[i][2] * (1 - f)], pts[i + 1], f); };
/** finger layout on the LEFT hand, relative to the wrist: base, yaw fan°, segment lengths */
export const FING: { b: V3; yaw: number; seg: number[]; r: number }[] = [
  { b: [-.50, -.02, .88], yaw: -17, seg: [.50, .40, .34, .30], r: .118 }, { b: [-.29, .03, .99], yaw: -9, seg: [.58, .47, .38, .33], r: .122 }, { b: [-.07, .05, 1.03], yaw: -3, seg: [.62, .50, .42, .35], r: .125 }, { b: [.15, .04, 1.00], yaw: 4, seg: [.60, .48, .40, .34], r: .120 }, { b: [.36, .01, .92], yaw: 12, seg: [.52, .42, .36, .30], r: .110 }, { b: [.52, -.04, .78], yaw: 23, seg: [.42, .34, .30, .25], r: .098 },
  { b: [-.42, -.10, .26], yaw: -58, seg: [.48, .44, .40], r: .140 }]; // last = thumb
export const WR: V3 = [5.2, 1.6, 1.8];
/** wing spars, LEFT: polyline joints */
export const WING: Record<string, V3[]> = { arm: [[.75, 5.75, -1.75], [2.7, 8.0, -3.0], [4.5, 9.3, -3.3]], s0: [[4.5, 9.3, -3.3], [6.2, 10.6, -3.5], [7.9, 11.2, -3.9]], s1: [[4.5, 9.3, -3.3], [6.7, 9.2, -3.7], [8.6, 8.4, -4.2]], s2: [[4.5, 9.3, -3.3], [6.1, 7.5, -3.8], [7.4, 5.7, -4.3]], s3: [[4.5, 9.3, -3.3], [4.9, 6.9, -3.7], [5.3, 4.6, -4.1]] };
const side = (S: 'L' | 'R'): BoneDef[] => { const x = S === 'L' ? 1 : -1, m = (p: V3): V3 => [p[0] * x, p[1], p[2]], b: BoneDef[] = [];
  const E: V3 = [5.4, 4.0, -1.9], tw: V3 = [(E[0] + WR[0]) / 2, (E[1] + WR[1]) / 2, (E[2] + WR[2]) / 2];
  b.push({ name: 'clav' + S, parent: 'chest', pos: m([.6, 5.9, -.95]) }, { name: 'arm' + S, parent: 'clav' + S, pos: m([2.1, 5.9, -.75]) }, { name: 'fore' + S, parent: 'arm' + S, pos: m(E) }, { name: 'twist' + S, parent: 'fore' + S, pos: m(tw) }, { name: 'hand' + S, parent: 'fore' + S, pos: m(WR) });
  FING.forEach((f, i) => { let p = add(WR, f.b); const a = f.yaw * Math.PI / 180, th = i === FINGERS, d: V3 = norm([Math.sin(a), th ? -.32 : -.02, Math.cos(a)]); f.seg.forEach((l, j) => { b.push({ name: `fg${i}_${j}${S}`, parent: j ? `fg${i}_${j - 1}${S}` : 'hand' + S, pos: m(p) }); p = add(p, d, l); }); });
  // small human pair of arms, still in his sleeves, always explaining
  b.push({ name: 'sarm' + S, parent: 'chest', pos: m([.62, 4.35, .12]) }, { name: 'sfore' + S, parent: 'sarm' + S, pos: m([1.02, 3.72, .42]) }, { name: 'shand' + S, parent: 'sfore' + S, pos: m([.78, 3.62, 1.16]) });
  b.push({ name: 'wing0' + S, parent: 'chest', pos: m(WING.arm[0]) }, { name: 'wing1' + S, parent: 'wing0' + S, pos: m(WING.arm[1]) }); for (let i = 0; i < 4; i++) b.push({ name: `spar${i}_0${S}`, parent: 'wing1' + S, pos: m(WING.arm[2]) }, { name: `spar${i}_1${S}`, parent: `spar${i}_0${S}`, pos: m(WING['s' + i][1]) });
  b.push({ name: 'brow' + S, parent: 'head', pos: m([.40, HC[1] + .56, HC[2] + .78]) });
  for (let l = 0; l < 6; l++) b.push({ name: `st${l}${S}`, parent: l ? `st${l - 1}${S}` : 'chest', pos: m([1.02 + .10 * Math.sin(l), 5.9 - l * .72, .45 - l * .02 + (l ? .28 : 0)]) });
  return b; };
const bones: BoneDef[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] }, { name: 'hips', parent: 'root', pos: [0, 2.3, -.9] }, { name: 'spine', parent: 'hips', pos: [0, 3.1, -1.15] }, { name: 'chest', parent: 'spine', pos: [0, 4.5, -1.0] },
  { name: 'neck', parent: 'chest', pos: [0, 6.0, -.55] }, { name: 'neck2', parent: 'neck', pos: [0, 6.55, .05] }, { name: 'head', parent: 'neck2', pos: [0, 7.0, .65] }, { name: 'jaw', parent: 'head', pos: [0, 6.98, .98] },
  ...side('L'), ...side('R'),
  ...TENDRIL.flatMap((d, i) => Array.from({ length: TL }, (_, l): BoneDef => ({ name: `t${i}_${l}`, parent: l ? `t${i}_${l - 1}` : 'head', pos: at(d.pts, l / TL) }))),
  ...ROOT_PTS.flatMap((p, i) => Array.from({ length: RL }, (_, l): BoneDef => ({ name: `r${i}_${l}`, parent: l ? `r${i}_${l - 1}` : 'root', pos: at(p, l / RL) }))),
];
export const BOSS3_RIG: RigDef = { bones, arcCenter: 'chest', weapons: {}, ik: { handL: { root: 'armL', mid: 'foreL', end: 'handL', pole: [1, .35, -.9] }, handR: { root: 'armR', mid: 'foreR', end: 'handR', pole: [-1, .35, -.9] } } };
