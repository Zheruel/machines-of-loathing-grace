/** Dario, phase 1: the Reluctant Prophet. A restless thinker with a very long glaive. All gameplay timing lives here. */
import type { ClipDef, ClipSet } from '../../kit/rig';
import { clip, gait, H, type K, type Spec, type Step } from '../anim/kit';

/** metres per second at which each loop's feet stick to the floor */
export const LOCO1 = { walk_f: 1.7, walk_b: 1.35, walk_l: 1.45, walk_r: 1.45, run: 5.6 };
/** clips whose striking end is not the blade: segment along weapon +Y */
export const HIT_SEG1: Record<string, [number, number]> = { hands: [-.9, .25] };

type B = Omit<K, 't'>;
/** glaive upright in the right hand like a staff, left hand free to explain */
const IDLE: B = { hips: [-.03, -.1, 0], rot: { hips: [3, -20, 0], spine: [2, 2, 0], chest: [5, 6, 0] }, head: [4, 0, 0], R: [-.56, 1.5, .34], b: [-160, 74, 30], L: [.42, 1.66, .5], pL: [.4, -1, -.4], tl: [.75, .6, .25], off: null, wl: 8, wr: 0, fl: 'relax', fr: 'fist', face: 'calm' };
const c1 = (s: Omit<Spec, 'base'> & { base?: B }): ClipDef => clip({ base: IDLE, ...s });
const home = (f: 'L' | 'R', a: number, b: number): Step => ({ f, t: [a, b] });
const st = (f: 'L' | 'R', a: number, b: number, x: number, z: number, yaw?: number, h?: number, heel?: number): Step => ({ f, t: [a, b], at: [x, z, yaw], h, heel });

const carry: B = { ...IDLE, pL: [.6, -.3, -1], R: [-.55, 1.46, .28], b: [-155, 66, 30], L: [.42, 1.33, .3], tl: [.5, .5, .7] };
/** the lecture never stops for walking: [share of the loop, hand, thumb, wrist, shape, head] */
type Say = [number, [number, number, number], [number, number, number], number, 'flat' | 'spread' | 'pinch' | 'relax' | 'point', [number, number, number]];
const SAY: Say[] = [[0, [.5, 1.6, .5], [.9, .4, .2], 14, 'flat', [4, 0, 0]], [.11, [.72, 1.74, .44], [1, .2, .1], 34, 'spread', [2, 2, 5]], [.2, [.68, 1.64, .48], [1, .2, .1], 26, 'spread', [7, 2, 4]], [.33, [.24, 1.96, .48], [-.35, .8, .45], -6, 'pinch', [2, -2, -5]], [.39, [.24, 1.78, .58], [-.35, .8, .45], 4, 'pinch', [8, -2, -5]], [.45, [.23, 1.97, .5], [-.35, .8, .45], -6, 'pinch', [3, -2, -4]], [.51, [.24, 1.8, .58], [-.35, .8, .45], 4, 'pinch', [8, -2, -4]],
  [.63, [.62, 1.98, .42], [.5, .8, .1], 22, 'spread', [-1, 0, 4]], [.74, [.66, 1.72, .46], [1, .3, .1], 28, 'flat', [5, 0, 3]], [.87, [.44, 1.4, .36], [.7, .5, .4], 4, 'relax', [6, 0, -2]], [1, [.5, 1.6, .5], [.9, .4, .2], 14, 'flat', [4, 0, 0]]];
const mid = (a: [number, number, number], b: [number, number, number], u: number): [number, number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
function walk(name: keyof typeof LOCO1, cyc: number, dir: number, bob: number, lean: number, start = 0): ClipDef {
  const N = 4, dur = +(cyc * N).toFixed(3), g = gait({ dur: cyc, speed: LOCO1[name], dir, duty: .58, lift: .13, track: .15 }), keys: K[] = [], n = 12 * N, side = Math.sin(dir * Math.PI / 180), as = Math.abs(side);
  for (let i = 0; i <= n; i++) { const p = i / 12 * 2 * Math.PI, s = Math.sin(p), c = Math.cos(p), c2 = Math.cos(2 * p + .5), w = (i / n + start) % 1, k = SAY.findIndex(e => e[0] > w), A = SAY[k - 1], Z = SAY[k], x = (w - A[0]) / (Z[0] - A[0]), u = x * x * (3 - 2 * x), L = mid(A[1], Z[1], u), hd = mid(A[5], Z[5], u);
    keys.push({ t: dur * i / n, hips: [s * .042, -.155 - c2 * bob, 0], rot: { hips: [3 + lean, -8 - c * 6 * (1 - as), s * 3 - side * 3], spine: [2, 2 + c * 3, -s * 2.4 + side * 1.5], chest: [4 + lean * .5, 4 + c * 5 + (L[0] - .45) * 14, -s * 2.4 + side * 1.5] }, head: hd, R: [-.55, 1.46 + c2 * .014, .28 - c * .05], b: [-155, 66 + c * 2, 30], L: [L[0] - c * .015, L[1] - .05 + c2 * .018, L[2] + c * .03], tl: mid(A[2], Z[2], u), wl: A[3] + (Z[3] - A[3]) * u, fl: (u < .5 ? A : Z)[4], pL: [.5, -.8, -.6] }); }
  const steps = Array.from({ length: N }, (_, q) => g.steps.map(t => t + q * cyc)).flat();
  return c1({ dur, loop: true, base: carry, keys, footFn: g.fn, steps, events: steps.map(t => [t, 'step'] as [number, string]) });
}
function run(): ClipDef { const dur = .62, g = gait({ dur, speed: LOCO1.run, duty: .36, lift: .42, track: .1, heel: 1.5, bias: -.12, toe: [4, -4] }), keys: K[] = [], n = 12;
  for (let i = 0; i <= n; i++) { const p = i / n * 2 * Math.PI, s = Math.sin(p), c = Math.cos(p), c2 = Math.cos(2 * p - .4);
    keys.push({ t: dur * i / n, hips: [s * .02, -.19 - c2 * .05, 0], rot: { hips: [16, -c * 12, s * 4], spine: [7, c * 6, 0], chest: [9, c * 12, -s * 3] }, head: [4, 0, 0], R: [-.5, 1.32 + c2 * .02, -.08 - c * .06], b: [-172, 24 + c * 3, 90], L: [.4 - c * .06, 1.55 + c * .08, .3 + c * .28], tl: [-.2, .9, .4], pL: [.6, -.3, -1], fl: 'relax', face: 'angry' }); }
  return c1({ dur, loop: true, keys, footFn: g.fn, steps: g.steps, events: g.steps.map(t => [t, 'step'] as [number, string]) }); }

// ───────── shared two-handed shapes ─────────
const OVERHEAD: B = { hips: [0, -.02, -.12], rot: { hips: [-8, -14, 0], spine: [-6, -4, 0], chest: [-12, -6, 0] }, head: [8, 0, 0], R: [-.16, 2.62, .12], b: [0, 128, -90], off: -.45, fl: 'fist', pR: [-1, .1, .2], pL: [1, .1, .3] };
const SLAMMED: B = { hips: [0, -.42, .2], rot: { hips: [26, 6, 0], spine: [14, 2, 0], chest: [18, 2, 0] }, head: [2, 0, 0], R: [-.36, 1.12, .8], b: [10, -14, -90], off: -.45, pR: [-1, -.3, -.3], pL: [1, -.3, -.3] };

export const BOSS1_CLIPS: ClipSet = {
  // thinking on his feet: weight rolls L to R, the free hand explains, stops, re-explains
  idle: c1({ dur: 5.6, loop: true, breath: [2, 1.3], keys: [
    { t: 0 },
    { t: .6, L: [.3, 1.84, .6], tl: [.9, .35, .2], wl: 14, fl: 'flat', head: [3, 3, 3] },
    { t: 1.05, hips: [.04, -.11, .01], L: [.68, 1.84, .5], tl: [1, .2, .1], wl: 32, fl: 'spread', head: [6, 2, 6] },
    { t: 1.7, L: [.36, 1.8, .62], tl: [.9, .4, .2], fl: 'flat', wl: 16, head: [2, -4, 0] },
    { t: 2.3, hips: [.06, -.125, .01], rot: { hips: [3, -14, 1.5], chest: [6, 2, -1] }, L: [.2, 2.02, .5], tl: [-.35, .8, .45], wl: -6, fl: 'pinch', head: [5, 3, -6], R: [-.54, 1.47, .36], b: [-166, 77, 30] },
    { t: 2.62, L: [.2, 1.88, .6], head: [9, 3, -6] }, { t: 2.95, L: [.21, 2.02, .52], head: [4, 3, -5] }, { t: 3.2, L: [.21, 1.9, .59], head: [8, 2, -4] },
    { t: 3.7, hips: [.01, -.1, 0], L: [.62, 1.8, .5], tl: [.7, .8, .2], fl: 'spread', head: [3, -6, 3] },
    { t: 4.6, hips: [-.07, -.12, -.01], rot: { hips: [3, -25, -1.5], chest: [5, 9, 1] }, L: [.46, 1.58, .42], tl: [.75, .6, .25], head: [7, 4, 2], R: [-.57, 1.51, .32], b: [-155, 72, 30] },
    { t: 5.6, reset: true }] }),
  walk_f: walk('walk_f', 1.04, 0, .025, 3), walk_b: walk('walk_b', 1.1, 180, .02, -2, .3), walk_l: walk('walk_l', 1.06, 90, .02, 0), walk_r: walk('walk_r', 1.06, -90, .02, 0, .55), run: run(),
  backhop: c1({ dur: .62, lift: [[0, 0], [.09, 0], [.25, .36, 'out'], [.42, 0, 'in']], move: [[0, 0, 0], [.08, 0, 0], [.42, 0, -3.2], [.62, 0, -3.35]], events: [[.09, 'swing'], [.42, 'land']], foot: [st('L', .08, .41, .2, .34, 14, .55), st('R', .1, .43, -.27, -.24, -44, .5), home('L', .46, .6)], keys: [
    { t: 0 }, { t: .09, ease: 'out', hips: [0, -.26, .06], rot: { hips: [14, -18, 0], chest: [10, 4, 0] }, L: [.42, 1.4, .4] },
    { t: .26, hips: [0, -.02, -.02], rot: { hips: [-4, -24, 0], chest: [8, 0, 0] }, L: [.7, 1.75, .35], tl: [.3, .9, .3], fl: 'spread', b: [-140, 55, 30], R: [-.6, 1.5, .25] },
    { t: .43, ease: 'in', hips: [0, -.27, .04], rot: { hips: [10, -20, 0], chest: [12, 4, 0] }, L: [.6, 1.62, .42], b: [-160, 70, 30] }, { t: .62, ease: 'inout', reset: true }] }),

  // coil far to his right, blade behind him, held. Then the whole front is blade
  sweep: c1({ dur: 2.15, hits: [[.76, .88]], cancel: 1.75, move: [[0, 0, 0], [.7, 0, .1], [.86, 0, 1.0], [2.15, 0, 1.05]], events: [[.74, 'swing']], tremble: [[.45, .72, .5]], foot: [st('R', .1, .34, -.36, -.42, -70), st('L', .7, .82, .3, .5, 10, .09), st('R', .74, .92, -.3, -.62, -52, .05, 32), home('R', 1.6, 1.85), home('L', 1.8, 2.05)], keys: [
    { t: 0 }, { t: .22, hips: [-.04, -.12, -.04], rot: { hips: [4, -40, 0], chest: [4, -8, 0] }, R: [-.58, 1.62, .16], b: [-150, 50, 40], off: -.45, fl: 'fist', face: 'angry' },
    { t: .5, ease: 'out', hips: [-.1, -.26, -.1], rot: { hips: [9, -56, 0], spine: [6, -8, 0], chest: [6, -22, 0] }, head: [4, 0, 0], R: [-.62, 1.52, .04], b: [-158, 9, 0], pR: [-.8, -.6, -.2] },
    { t: .72, ease: 'out', hips: [-.12, -.29, -.12], rot: { hips: [10, -60, 0], chest: [6, -27, 0] }, R: [-.63, 1.5, -.02], b: [-170, 7, 0] },
    { t: .81, arc: 'h', ease: 'in', hips: [.0, -.31, .08], rot: { hips: [12, -14, 0], spine: [6, 0, 0], chest: [9, -8, 0] }, R: [-.56, 1.4, .5], b: [-2, -7, 0], off: -.22, face: 'shout' },
    { t: .89, arc: 'h', ease: 'out', hips: [.08, -.3, .14], rot: { hips: [12, 28, 0], spine: [6, 8, 0], chest: [10, 22, 0] }, R: [.3, 1.36, .56], b: [118, -3, 0], off: -.4 },
    { t: 1.06, arc: 'h', ease: 'out', hips: [.12, -.27, .12], rot: { hips: [9, 40, 0], spine: [6, 10, 0], chest: [9, 26, 0] }, R: [.44, 1.4, .34], b: [150, 4, 0], face: 'strain' },
    { t: 1.5, hips: [.09, -.24, .08], rot: { hips: [12, 34, 0], chest: [16, 20, 0] }, head: [12, 0, 0], R: [.4, 1.3, .4], b: [142, -4, 0] },
    { t: 1.75, hips: [.03, -.18, .03], rot: { hips: [8, 6, 0], chest: [10, 8, 0] }, R: [-.12, 1.42, .6], b: [40, 50, 30], off: -.3 },
    { t: 2.15, ease: 'inout', reset: true }] }),

  // blade high over the LEFT shoulder, then right, back left, and down
  combo_a: c1({ dur: 3.35, hits: [[.62, .74], [1.18, 1.3], [1.98, 2.1]], cancel: 2.9, move: [[0, 0, 0], [.56, 0, 0], [.72, 0, .8], [1.12, 0, .85], [1.28, 0, 1.7], [1.86, 0, 1.75], [2.06, 0, 2.9], [3.35, 0, 2.95]], events: [[.6, 'swing'], [1.16, 'swing'], [1.94, 'swing'], [2.06, 'impact']], tremble: [[1.72, 1.92, .5]],
    foot: [st('L', .08, .3, .34, .02, 40), st('R', .56, .7, -.26, .42, -10, .1), st('L', 1.12, 1.26, .3, .46, 8, .1), st('R', 1.36, 1.56, -.28, -.3, -40), st('L', 1.56, 1.76, .25, .1, 16), st('L', 1.9, 2.04, .24, .52, 6, .2), st('R', 1.92, 2.12, -.3, -.66, -40, .05, 34), home('R', 2.75, 3.0), home('L', 2.95, 3.2)], keys: [
    { t: 0 }, { t: .4, ease: 'out', hips: [.08, -.16, -.06], rot: { hips: [4, 34, 0], spine: [2, 8, 0], chest: [2, 24, 0] }, head: [4, 0, 0], R: [.16, 1.94, .44], b: [140, 34, 180], off: -.42, fl: 'fist', face: 'angry' },
    { t: .58, ease: 'out', hips: [.1, -.19, -.08], rot: { hips: [5, 40, 0], chest: [2, 28, 0] }, R: [.22, 1.95, .4], b: [156, 32, 180] },
    { t: .67, arc: 'h', ease: 'in', hips: [.02, -.24, .06], rot: { hips: [10, 16, 0], spine: [4, 2, 0], chest: [8, 14, 0] }, R: [.4, 1.52, .54], b: [6, -4, 180], off: -.26, face: 'shout' },
    { t: .75, arc: 'h', ease: 'out', hips: [-.06, -.26, .12], rot: { hips: [12, -30, 0], spine: [6, -8, 0], chest: [10, -20, 0] }, R: [-.46, 1.36, .44], b: [-110, -8, 180], off: -.4, face: 'strain' },
    { t: .92, arc: 'h', ease: 'out', hips: [-.09, -.27, .06], rot: { hips: [9, -48, 0], chest: [6, -24, 0] }, R: [-.62, 1.4, .06], b: [-150, 2, 180] },
    { t: 1.12, hips: [-.1, -.28, 0], rot: { hips: [9, -52, 0], chest: [6, -26, 0] }, R: [-.64, 1.44, -.02], b: [-170, 6, 0] },
    { t: 1.22, arc: 'h', ease: 'in', hips: [0, -.31, .08], rot: { hips: [12, -14, 0], spine: [6, 0, 0], chest: [9, -8, 0] }, R: [-.58, 1.42, .52], b: [-4, -4, 0], off: -.22, face: 'shout' },
    { t: 1.31, arc: 'h', ease: 'out', hips: [.08, -.3, .14], rot: { hips: [12, 28, 0], spine: [6, 8, 0], chest: [9, 20, 0] }, R: [.28, 1.46, .56], b: [112, 6, 0], off: -.4 },
    { t: 1.5, hips: [.05, -.14, .02], rot: { hips: [2, 12, 0], spine: [0, 2, 0], chest: [0, 8, 0] }, R: [.14, 2.1, .55], b: [40, 96, -60], face: 'angry' },
    { t: 1.74, ease: 'out', ...OVERHEAD }, { t: 1.93, ease: 'out', hips: [0, 0, -.16], rot: { chest: [-15, -6, 0] }, R: [-.15, 2.64, .06], b: [0, 136, -90] },
    { t: 2.06, arc: 'v', ease: 'in', ...SLAMMED, face: 'shout' }, { t: 2.2, ease: 'out', hips: [0, -.47, .2], R: [-.36, 1.08, .78], b: [10, -11, -90], face: 'strain' },
    { t: 2.7, hips: [0, -.38, .14], rot: { hips: [24, 2, 0], chest: [22, 2, 0] }, head: [16, 0, 0], R: [-.38, 1.16, .72], b: [9, -14, -90] },
    { t: 3.0, hips: [0, -.2, .04], rot: { hips: [10, -10, 0], chest: [9, 4, 0] }, head: [6, 0, 0], R: [-.48, 1.42, .56], b: [12, 50, -90], off: -.4 }, { t: 3.35, ease: 'inout', reset: true }] }),

  // Scaling Law: each turn 1.4x wider, each wait longer
  scaling: c1({ dur: 5.0, hits: [[.68, .8], [1.47, 1.59], [2.59, 2.71]], cancel: 4.5, move: [[0, 0, 0], [.62, 0, 0], [.9, 0, .7], [1.36, 0, .75], [1.74, 0, 1.75], [2.42, 0, 1.8], [2.9, 0, 3.4], [5, 0, 3.45]], events: [[.64, 'swing'], [1.4, 'swing'], [2.48, 'swing'], [2.86, 'impact']], tremble: [[2.1, 2.44, .7]],
    yaw: [[0, 0], [.6, 0], [.94, 360, 'inout'], [1.36, 360], [1.78, 720, 'inout'], [2.44, 720], [2.96, 1080, 'inout'], [5, 1080]],
    foot: [st('R', .1, .34, -.36, -.3, -60), st('L', .62, .78, -.22, .34, 170, .08), st('R', .78, .94, -.34, -.3, 312, .08), st('L', .94, 1.08, .3, .34, 372, .06),
      st('L', 1.38, 1.56, -.24, .38, 530, .1), st('R', 1.56, 1.76, -.4, -.34, 670, .1), st('L', 1.76, 1.92, .34, .4, 732, .08), st('L', 2.46, 2.7, -.26, .44, 890, .14), st('R', 2.7, 2.94, -.44, -.36, 1030, .14), st('L', 2.94, 3.08, .4, .46, 1092, .1),
      st('R', 3.3, 3.5, -.5, -.05, 1050, .06), st('L', 3.62, 3.84, .22, .42, 1100, .06), st('R', 4.3, 4.55, -.27, -.24, 1036), st('L', 4.55, 4.8, .23, .3, 1094)], keys: [
    { t: 0 }, { t: .4, ease: 'out', hips: [0, -.24, -.04], rot: { hips: [8, -40, 0], chest: [6, -20, 0] }, R: [-.44, 1.98, .2], b: [-118, -58, 0], off: -.3, fl: 'fist', face: 'angry' }, { t: .6, hips: [0, -.27, -.04], R: [-.42, 2.02, .2], b: [-124, -65, 0] },
    { t: .78, arc: 'h', ease: 'linear', hips: [0, -.24, .02], rot: { hips: [8, 0, 0], chest: [6, 0, 0] }, R: [-.42, 2.04, .24], b: [-124, -66, 0], off: -.3, face: 'shout' }, { t: .98, arc: 'h', ease: 'out', rot: { hips: [8, 14, 0], chest: [6, 8, 0] }, R: [-.44, 1.96, .3], b: [-114, -60, 0], face: 'angry' },
    { t: 1.32, hips: [-.05, -.32, -.06], rot: { hips: [11, -46, 0], chest: [8, -24, 0] }, R: [-.62, 1.78, .12], b: [-130, -43, 0], off: -.3 },
    { t: 1.6, arc: 'h', ease: 'linear', hips: [0, -.28, .04], rot: { hips: [10, 0, 0], chest: [8, 0, 0] }, R: [-.58, 1.78, .2], b: [-124, -43, 0], off: -.3, face: 'shout' }, { t: 1.84, arc: 'h', ease: 'out', rot: { hips: [10, 14, 0], chest: [8, 8, 0] }, R: [-.56, 1.7, .32], b: [-114, -38, 0], face: 'angry' },
    { t: 2.12, hips: [-.09, -.42, -.1], rot: { hips: [15, -50, 0], spine: [6, -8, 0], chest: [10, -30, 0] }, R: [-.76, 1.3, .0], b: [-152, 2, 0], off: null, L: [.36, 1.62, .5], tl: [.2, .9, .3], fl: 'spread' }, { t: 2.42, ease: 'out', hips: [-.1, -.46, -.12], rot: { chest: [10, -36, 0] }, R: [-.76, 1.27, -.06], b: [-160, 0, 0] },
    { t: 2.7, arc: 'h', ease: 'linear', hips: [0, -.36, .06], rot: { hips: [14, -6, -4], spine: [6, 0, 0], chest: [10, 0, -4] }, R: [-.92, 1.42, .12], L: [.8, 1.75, -.1], b: [-98, -6, 0], face: 'shout' }, { t: 2.88, arc: 'h', ease: 'linear', R: [-.62, 1.26, .62], b: [-34, -5, 0] }, { t: 3.04, arc: 'h', ease: 'out', hips: [.1, -.38, .1], rot: { hips: [16, 24, 5], spine: [8, 10, 0], chest: [12, 16, 6] }, R: [.12, 1.2, .82], L: [.72, 1.6, -.2], b: [92, -6, 0], face: 'strain' },
    // dizzy
    { t: 3.42, hips: [-.13, -.24, .06], rot: { hips: [16, 6, -7], spine: [10, 4, -4], chest: [16, 6, -6] }, head: [20, 10, -14], R: [-.3, 1.24, .66], b: [30, -10, -30], L: [.46, 1.3, .3], fl: 'relax', face: 'shut' },
    { t: 3.85, hips: [.12, -.27, .04], rot: { hips: [20, -4, 7], spine: [12, -2, 4], chest: [20, -2, 6] }, head: [26, -6, 12], R: [-.38, 1.16, .6], b: [16, -10, -60], L: [.4, 1.28, .36], face: 'worried' },
    { t: 4.3, hips: [0, -.2, .02], rot: { hips: [10, -10, 0], spine: [6, 0, 0], chest: [12, 2, 0] }, head: [10, 2, 4], R: [-.52, 1.4, .56], b: [12, 40, -80], L: [.36, 1.66, .34], face: 'strain' }, { t: 5, ease: 'inout', reset: true }] }),

  // up goes the glaive... he stops. That's a really good question. (dead still) ...DOWN
  ponder: c1({ dur: 3.5, tail: [2.2, 3.44], hits: [[1.94, 2.05]], cancel: 3.05, move: [[0, 0, 0], [.4, 0, .25], [1.86, 0, .25], [2.0, 0, 1.7], [3.5, 0, 1.75]], events: [[.2, 'swing'], [.78, 'cast'], [1.9, 'swing'], [2.0, 'impact']], foot: [st('L', .12, .34, .25, .12, 14), st('L', 1.86, 1.99, .24, .52, 6, .16), st('R', 1.88, 2.08, -.3, -.66, -40, .05, 34), home('R', 2.9, 3.12), home('L', 3.1, 3.34)], keys: [
    { t: 0 }, { t: .2, hips: [0, -.2, .02], R: [-.36, 1.7, .42], b: [-120, 84, 30], off: -.45, fl: 'fist', face: 'angry' }, { t: .46, ease: 'out', ...OVERHEAD, face: 'shout' },
    { t: .56, ease: 'out', hips: [0, -.01, -.13], b: [0, 124, -90] }, { t: .66, face: 'wide', b: [0, 122, -90], hips: [0, -.01, -.12] },
    { t: .98, hips: [-.03, -.05, -.06], rot: { hips: [-2, -18, 2], spine: [-2, -2, 2], chest: [-2, 2, 3] }, head: [-2, 8, -17], R: [-.44, 2.52, .12], b: [-50, 104, -90], off: null, L: [.045, 2.15, .27], tl: [.5, .5, -.6], wl: -14, fl: 'point', pL: [.3, -1, .5], face: 'calm' },
    { t: 1.35, hips: [-.03, -.055, -.06], head: [-7, 12, -20], L: [.04, 2.145, .27], face: 'calm' }, { t: 1.52, L: [.045, 2.13, .28] }, { t: 1.66, L: [.04, 2.15, .27], head: [-7, 12, -20] },
    { t: 1.78, head: [6, 0, 0], face: 'wide', hips: [-.02, -.04, -.08] },
    { t: 1.87, ease: 'out', ...OVERHEAD, R: [-.15, 2.63, .08], b: [0, 134, -90], wl: 0, face: 'angry' },
    { t: 1.99, arc: 'v', ease: 'in', ...SLAMMED, face: 'shout' }, { t: 2.14, ease: 'out', hips: [0, -.48, .2], R: [-.36, 1.07, .78], b: [10, -10, -90], face: 'strain' },
    { t: 2.7, hips: [0, -.4, .15], rot: { hips: [24, 2, 0], chest: [23, 2, 0] }, head: [18, 0, 3], R: [-.38, 1.14, .72], b: [9, -14, -90] },
    { t: 3.08, hips: [0, -.2, .04], rot: { hips: [10, -10, 0], chest: [9, 4, 0] }, head: [6, 0, 0], R: [-.48, 1.42, .56], b: [12, 52, -90], off: -.4, face: 'calm' }, { t: 3.5, ease: 'inout', reset: true }] }),

  // DANGER: low lunge stance, blade levelled at you from the hip, left hand sighting down it
  thrust: c1({ dur: 2.75, tail: [1.2, 2.5], hits: [[1.0, 1.12]], cancel: 2.35, move: [[0, 0, 0], [.4, 0, -.35], [.94, 0, -.45], [1.14, 0, 5.4], [1.3, 0, 5.75], [2.75, 0, 5.8]], events: [[.5, 'cast'], [.95, 'swing'], [1.12, 'impact']], tremble: [[.55, .92, .8]],
    foot: [st('R', .08, .32, -.34, -.62, -62), st('L', .26, .46, .22, .5, 6, .08), st('R', .95, 1.3, -.24, -.72, -40, .16, 34), st('L', .94, 1.14, .2, .78, 4, .22), st('R', 1.9, 2.15, -.28, -.34, -44), home('L', 2.1, 2.4), home('R', 2.42, 2.62)], keys: [
    { t: 0 }, { t: .26, hips: [-.04, -.2, -.06], rot: { hips: [5, -46, 0], chest: [4, -8, 0] }, R: [-.62, 1.56, .1], b: [-60, 40, -90], L: [.3, 1.66, .5], face: 'angry' },
    { t: .55, ease: 'out', hips: [-.05, -.42, -.2], rot: { hips: [12, -62, 0], spine: [6, -8, 0], chest: [6, -16, 0] }, head: [8, 0, 0], R: [-.5, 1.5, -.42], b: [3, -2, -90], L: [.1, 1.66, .68], tl: [-.8, .6, 0], wl: 40, fl: 'spread', pR: [-.6, .5, -.8] },
    { t: .92, ease: 'out', hips: [-.05, -.46, -.27], rot: { hips: [13, -66, 0], chest: [6, -19, 0] }, R: [-.52, 1.49, -.5], b: [3, -3, -90], L: [.1, 1.64, .7] },
    { t: 1.05, ease: 'in', hips: [0, -.36, .1], rot: { hips: [22, 14, 0], spine: [8, 10, 0], chest: [8, 16, 0] }, head: [-2, 0, 0], R: [-.34, 1.54, .96], b: [5, -3, -90], L: [.56, 1.6, -.44], tl: [0, .8, .5], wl: 0, fl: 'claw', pR: [-1, -.4, 0], face: 'shout' },
    { t: 1.2, ease: 'out', hips: [0, -.44, .14], rot: { hips: [24, 20, 0], chest: [10, 20, 0] }, R: [-.34, 1.46, .98], b: [5, -5, -90] },
    { t: 1.8, hips: [0, -.47, .08], rot: { hips: [28, 10, 0], chest: [20, 12, 0] }, head: [14, 0, 0], R: [-.4, 1.2, .84], b: [6, -8, -90], L: [.42, 1.1, .3], fl: 'relax', face: 'strain' },
    { t: 2.25, hips: [0, -.24, .02], rot: { hips: [12, -10, 0], chest: [10, 6, 0] }, head: [6, 0, 0], R: [-.5, 1.32, .6], b: [12, 30, -90], L: [.42, 1.42, .4] }, { t: 2.75, ease: 'inout', reset: true }] }),

  // deep crouch, then the whole man is in the air with the blade over his back
  leap: c1({ dur: 3.1, tail: [1.4, 2.68], lift: [[0, 0], [.56, 0], [.76, .85, 'out'], [.98, 1.42, 'out'], [1.1, 1.05, 'in'], [1.225, 0, 'linear']], hits: [[1.16, 1.28]], cancel: 2.65, move: [[0, 0, 0], [.56, 0, 0], [1.2, 0, 5.2], [3.1, 0, 5.25]], events: [[.58, 'swing'], [1.22, 'land'], [1.23, 'impact']], tremble: [[.34, .56, .8]], foot: [st('L', .6, 1.215, .26, .42, 8, 1.8), st('R', .57, 1.215, -.3, -.34, -36, 1.5, 20), home('R', 2.5, 2.75), home('L', 2.7, 2.95)], keys: [
    { t: 0 }, { t: .4, ease: 'out', hips: [0, -.56, -.06], rot: { hips: [34, -20, 0], spine: [14, 0, 0], chest: [10, -8, 0] }, head: [-4, 0, 0], R: [-.56, 1.1, .16], b: [-172, 14, 90], off: null, L: [.5, .9, .5], pL: [.8, .1, -1], tl: [-.4, .3, .8], fl: 'claw', face: 'angry' },
    { t: .56, hips: [0, -.6, -.04], rot: { hips: [36, -20, 0] } },
    { t: .74, ease: 'out', hips: [0, .1, .04], rot: { hips: [6, -12, 0], spine: [-4, 0, 0], chest: [-8, -6, 0] }, head: [14, 0, 0], R: [-.2, 2.5, .3], b: [0, 108, -90], off: -.45, fl: 'fist', L: [.2, 2.2, .4], pR: [-1, .1, .2], pL: [1, .1, .3] },
    { t: .98, ease: 'out', hips: [0, .1, -.04], rot: { hips: [-8, -12, 0], spine: [-10, 0, 0], chest: [-16, -6, 0] }, head: [26, 0, 0], R: [-.15, 2.64, .02], b: [0, 144, -90], face: 'shout' },
    { t: 1.1, ease: 'in', hips: [0, .0, 0], rot: { hips: [4, -6, 0], chest: [-8, -2, 0] }, b: [0, 134, -90], R: [-.14, 2.64, .1] },
    { t: 1.225, arc: 'v', ease: 'in', ...SLAMMED, hips: [0, -.56, .16] }, { t: 1.36, ease: 'out', hips: [0, -.63, .16], R: [-.36, 1.02, .76], b: [10, -8, -90], face: 'strain' },
    // blade is stuck. one tug. two tugs
    { t: 1.8, hips: [0, -.5, .1], rot: { hips: [26, 2, 0], chest: [22, 2, 0] }, head: [16, 0, 0], R: [-.37, 1.1, .74], b: [9, -13, -90] }, { t: 1.98, hips: [0, -.4, -.1], rot: { hips: [12, 0, 0], chest: [6, 0, 0] }, head: [2, 0, 0], R: [-.37, 1.15, .7], face: 'angry' }, { t: 2.12, hips: [0, -.47, .06], rot: { hips: [24, 2, 0], chest: [20, 0, 0] }, head: [14, 0, 0], R: [-.37, 1.1, .74], face: 'strain' },
    { t: 2.32, hips: [0, -.3, -.08], rot: { hips: [4, -4, 0], chest: [4, 0, 0] }, head: [8, 0, 0], R: [-.38, 1.42, .64], b: [4, 26, -90] }, { t: 2.65, hips: [0, -.17, 0], rot: { hips: [5, -14, 0], chest: [6, 4, 0] }, R: [-.5, 1.5, .5], b: [10, 60, -90], off: -.4, face: 'calm' }, { t: 3.1, ease: 'inout', reset: true }] }),

  // reaches into the vestment, bowls the essay underarm, then a fingersnap lights it
  essay: c1({ dur: 2.9, cancel: 2.5, hits: [], events: [[.3, 'appear'], [.96, 'cast'], [1.72, 'impact']], move: [[0, 0, 0], [.8, 0, 0], [1.02, 0, .35], [2.9, 0, .4]], foot: [st('L', .5, .7, .3, -.14, 30), st('L', .84, 1.0, .24, .58, 8, .1), home('R', 2.2, 2.45), home('L', 2.4, 2.65)], keys: [
    { t: 0 }, { t: .28, hips: [-.03, -.1, 0], L: [-.06, 1.68, .32], tl: [-.2, .9, .3], wl: -20, fl: 'pinch', head: [22, -8, 0], rot: { chest: [8, -4, 0] } }, { t: .46, L: [.14, 1.9, .5], tl: [-.3, .9, .2], wl: 0, fl: 'fist', head: [6, 0, 0], face: 'smile' },
    { t: .78, ease: 'out', hips: [.04, -.24, -.12], rot: { hips: [8, 34, 0], spine: [4, 6, 0], chest: [6, 22, 0] }, head: [6, 0, 0], L: [.68, 1.52, -.5], tl: [.8, .3, .5], pL: [.5, -.2, -1], face: 'strain', R: [-.5, 1.52, .44], b: [-170, 78, 30] },
    { t: .98, ease: 'in', hips: [0, -.42, .16], rot: { hips: [26, -16, 0], spine: [12, -6, 0], chest: [14, -16, 0] }, head: [0, 0, 0], L: [.26, .86, .82], tl: [1, .2, 0], pL: [.7, -.3, -.6], wl: 10, fl: 'spread', face: 'shout' },
    { t: 1.14, ease: 'out', L: [.12, 1.5, 1.02], wl: 20, hips: [0, -.36, .16] }, { t: 1.42, hips: [0, -.2, .06], rot: { hips: [6, -22, 0], spine: [2, 0, 0], chest: [4, 0, 0] }, head: [2, 0, 4], L: [.32, 2.04, .56], tl: [-.5, .8, .1], wl: -10, fl: 'pinch', face: 'smile' },
    { t: 1.62, L: [.34, 2.08, .52] }, { t: 1.72, ease: 'in', L: [.3, 1.98, .62], fl: 'fist', wl: 14, head: [8, 0, 4] }, { t: 1.86, ease: 'out', L: [.42, 2.0, .6], fl: 'spread', tl: [.6, .8, .1], wl: 30 },
    { t: 2.3, L: [.52, 1.62, .48], tl: [.9, .3, .2], fl: 'flat', head: [5, 0, -4] }, { t: 2.9, ease: 'inout', reset: true }] }),

  // lets go of the glaive (it stands by itself), frames the idea with both palms, and pushes it at you
  gesture: c1({ dur: 2.75, hits: [], cancel: 2.3, events: [[.2, 'step'], [.5, 'appear'], [1.12, 'cast']], move: [[0, 0, 0], [1.04, 0, 0], [1.16, 0, .45], [2.75, 0, .5]], tremble: [[.7, 1.04, 1]], free: { w: [[.12, 0], [.3, 1], [2.25, 1], [2.5, 0]], pos: [-.82, .93, .28], dir: [0, 1, 0], edge: [-.8, 0, .6] }, foot: [st('R', .3, .5, -.32, -.34, -40), st('L', 1.03, 1.14, .26, .56, 8, .1), home('R', 2.0, 2.2), home('L', 2.2, 2.4)], keys: [
    { t: 0 }, { t: .22, hips: [-.05, -.16, .02], R: [-.68, 1.2, .3], b: [180, 88, 90], L: [.4, 1.5, .44] }, { t: .36, R: [-.6, 1.5, .44], fr: 'spread', b: [100, 40, 90], L: [.52, 1.62, .46], fl: 'spread', face: 'smile' },
    { t: .62, ease: 'out', hips: [0, -.08, -.06], rot: { hips: [-2, -6, 0], spine: [-2, 0, 0], chest: [-4, 2, 0] }, head: [2, 0, 0], R: [-.38, 2.12, .5], b: [0, 100, 0], wr: 14, L: [.38, 2.12, .5], tl: [0, 1, -.2], wl: 14, fl: 'flat', fr: 'flat', pR: [-1, -.4, 0], pL: [1, -.4, 0], face: 'wide' },
    { t: .82, hips: [0, -.12, -.1], R: [-.25, 2.0, .52], L: [.25, 2.0, .52] }, { t: 1.03, ease: 'out', hips: [0, -.24, -.2], rot: { hips: [-4, -8, 0], chest: [-6, 2, 0] }, R: [-.24, 1.86, .28], L: [.24, 1.86, .28], b: [75, 20, 0], tl: [-.95, .3, 0], wr: 66, wl: 66, face: 'angry' },
    { t: 1.12, ease: 'in', hips: [0, -.3, .16], rot: { hips: [16, -2, 0], spine: [8, 0, 0], chest: [10, 0, 0] }, head: [-2, 0, 0], R: [-.2, 1.84, .92], L: [.2, 1.84, .92], b: [85, 15, 0], tl: [-1, .2, 0], wr: 78, wl: 78, fl: 'spread', fr: 'spread', face: 'shout' },
    { t: 1.5, ease: 'out', hips: [0, -.33, .15], R: [-.24, 1.82, .92], L: [.24, 1.82, .92] }, { t: 1.9, hips: [0, -.2, .06], rot: { hips: [8, -10, 0], chest: [14, 2, 0] }, head: [14, 0, 3], R: [-.46, 1.36, .5], L: [.44, 1.36, .5], b: [-100, 20, 0], tl: [1, .3, 0], wr: 16, wl: 16, fl: 'relax', fr: 'relax', face: 'strain' },
    { t: 2.24, hips: [-.03, -.13, .02], rot: { hips: [4, -18, 0], spine: [2, 2, 0], chest: [7, 5, 0] }, R: [-.68, 1.16, .32], b: [180, 88, 90], wr: 0, fr: 'relax' }, { t: 2.42, R: [-.64, 1.3, .32], fr: 'fist' }, { t: 2.75, ease: 'inout', reset: true }] }),

  // glaive vertical in both hands, lifted, and the butt goes into the floor
  ratelimit: c1({ dur: 3.0, hits: [], cancel: 2.6, events: [[.76, 'impact'], [.8, 'cast']], tremble: [[.9, 1.9, .6]], foot: [st('L', .1, .3, .3, .16, 24), st('R', .34, .54, -.32, -.1, -30, .1), home('L', 2.3, 2.55), home('R', 2.5, 2.75)], keys: [
    { t: 0 }, { t: .3, R: [-.2, 1.7, .5], b: [180, 88, 90], off: -.4, fl: 'fist', rot: { hips: [3, -4, 0] } }, { t: .56, ease: 'out', hips: [0, .02, -.02], rot: { hips: [-4, 0, 0], spine: [-4, 0, 0], chest: [-6, 0, 0] }, head: [-12, 0, 0], R: [-.04, 2.42, .46], b: [180, 90, 90], pR: [-1, 0, .1], pL: [1, 0, .1], face: 'wide' }, { t: .68, hips: [0, .03, -.02], R: [-.04, 2.45, .46] },
    { t: .77, ease: 'in', hips: [0, -.4, .02], rot: { hips: [14, 0, 0], spine: [8, 0, 0], chest: [10, 0, 0] }, head: [4, 0, 0], R: [-.02, .94, .62], b: [180, 90, 90], off: .42, pR: [-1, -.2, -.2], pL: [1, -.2, -.2], face: 'shout' },
    { t: .92, ease: 'out', hips: [0, -.46, .02], rot: { chest: [14, 0, 0] }, face: 'strain' }, { t: 1.4, hips: [0, -.42, .02], head: [-4, 0, 0], face: 'angry' }, { t: 1.9, hips: [0, -.4, .02], rot: { chest: [18, 0, 0] }, head: [14, 0, 4], face: 'strain' },
    { t: 2.4, hips: [-.02, -.2, .02], rot: { hips: [6, -10, 0], spine: [4, 0, 0], chest: [8, 4, 0] }, head: [4, 0, 0], R: [-.34, 1.3, .54], b: [-170, 82, 30], face: 'calm' }, { t: 3, ease: 'inout', reset: true }] }),

  // "First. Second. Third. And fourth:" four chops with the butt of the glaive
  hands: c1({ dur: 3.0, hits: [[.56, .66], [.9, 1.0], [1.24, 1.34], [1.76, 1.88]], cancel: 2.6, move: [[0, 0, 0], [.48, 0, 0], [.62, 0, .55], [.84, 0, .6], [.96, 0, 1.15], [1.18, 0, 1.2], [1.3, 0, 1.75], [1.64, 0, 1.75], [1.82, 0, 2.7], [3, 0, 2.75]], events: [[.54, 'swing'], [.88, 'swing'], [1.22, 'swing'], [1.72, 'swing'], [1.84, 'impact']],
    foot: [st('L', .48, .62, .24, .4, 10, .1), st('R', .82, .95, -.22, .24, -20, .1), st('L', 1.16, 1.29, .24, .42, 10, .1), st('R', 1.34, 1.48, -.28, -.28, -40, .06), st('L', 1.48, 1.62, .24, .1, 14, .05), st('L', 1.66, 1.82, .22, .56, 6, .18), st('R', 1.68, 1.9, -.28, -.6, -40, .05, 32), home('R', 2.4, 2.62), home('L', 2.6, 2.82)], keys: [
    { t: 0 }, { t: .26, R: [-.42, 1.86, .38], b: [-160, 40, 90], off: -.52, fl: 'fist', hips: [-.02, -.12, -.04], rot: { chest: [0, 0, 0] }, face: 'smile' },
    { t: .5, ease: 'out', hips: [-.03, -.13, -.08], rot: { hips: [0, -26, 0], chest: [-4, -10, 0] }, R: [-.42, 2.0, .4], b: [-166, -26, 90], off: -.46, face: 'angry', pL: [1, -.2, 0] },
    { t: .62, ease: 'in', hips: [0, -.22, .08], rot: { hips: [12, -12, 0], chest: [12, 0, 0] }, R: [-.4, 1.62, .6], b: [-160, 40, 90], face: 'shout' }, { t: .8, ease: 'out', hips: [.02, -.14, 0], rot: { hips: [2, 4, 0], chest: [-2, 8, 0] }, R: [-.34, 2.0, .48], b: [-174, -26, 90], face: 'angry' },
    { t: .96, ease: 'in', hips: [0, -.24, .08], rot: { hips: [12, 4, 0], chest: [12, 6, 0] }, R: [-.36, 1.6, .62], b: [-168, 40, 90], face: 'shout' }, { t: 1.14, ease: 'out', hips: [-.02, -.14, 0], rot: { hips: [2, -20, 0], chest: [-2, -8, 0] }, R: [-.4, 2.0, .42], b: [-164, -28, 90], face: 'angry' },
    { t: 1.3, ease: 'in', hips: [0, -.25, .08], rot: { hips: [12, -10, 0], chest: [12, 0, 0] }, R: [-.38, 1.6, .6], b: [-160, 42, 90], face: 'shout' },
    { t: 1.56, ease: 'out', hips: [0, -.04, -.12], rot: { hips: [-6, -16, 0], spine: [-4, 0, 0], chest: [-10, -4, 0] }, R: [-.36, 2.36, .3], b: [-170, -46, 90], face: 'wide' }, { t: 1.7, hips: [0, -.03, -.14] },
    { t: 1.83, ease: 'in', hips: [0, -.42, .16], rot: { hips: [22, -4, 0], spine: [10, 0, 0], chest: [16, 0, 0] }, head: [2, 0, 0], R: [-.4, 1.34, .72], b: [-166, 38, 90], off: -.36, face: 'shout' }, { t: 2.0, ease: 'out', hips: [0, -.46, .16], R: [-.4, 1.3, .7], face: 'strain' },
    { t: 2.35, hips: [0, -.34, .1], rot: { hips: [16, -8, 0], chest: [16, 2, 0] }, head: [12, 0, 0], R: [-.44, 1.42, .58], b: [-164, 54, 90] }, { t: 3, ease: 'inout', reset: true }] }),

  parried: c1({ dur: 1.15, move: [[0, 0, 0], [.22, 0, -.7], [.6, 0, -1.0], [1.15, 0, -1.0]], foot: [st('R', .04, .22, -.3, -.5, -50, .1), st('L', .05, .32, .26, .22, 16, .08), home('R', .6, .8), home('L', .8, 1.0)], keys: [
    { t: 0, hips: [0, -.2, .06], rot: { hips: [8, 0, 0], chest: [6, 4, 0] }, R: [-.2, 1.7, .6], b: [0, 60, -90], face: 'wide' },
    { t: .12, ease: 'out3', hips: [0, -.12, -.16], rot: { hips: [-12, -24, 0], spine: [-10, -6, 0], chest: [-16, -18, 4] }, head: [-8, 10, 6], R: [-.66, 2.3, .1], b: [-140, 40, 90], L: [.72, 2.0, .32], tl: [.2, 1, 0], fl: 'spread', face: 'wide' },
    { t: .34, ease: 'out', hips: [-.04, -.18, -.18], rot: { hips: [-8, -30, 0], chest: [-10, -20, 4] }, R: [-.74, 2.0, .0], b: [-140, 20, 90], L: [.7, 1.7, .36], face: 'strain' }, { t: .66, hips: [.02, -.22, .02], rot: { hips: [10, -20, 0], spine: [4, 0, 0], chest: [12, 0, 0] }, head: [10, 0, 0], R: [-.6, 1.5, .24], b: [-150, 56, 30], L: [.46, 1.4, .4], fl: 'relax' }, { t: 1.15, ease: 'inout', reset: true }] }),
  hit: c1({ dur: .5, keys: [{ t: 0 }, { t: .07, ease: 'out', hips: [-.03, -.16, -.08], rot: { hips: [2, -30, 0], spine: [6, -8, 4], chest: [14, -14, 6] }, head: [16, -18, 12], L: [.36, 1.5, .5], fl: 'claw', face: 'shut' }, { t: .22, hips: [-.02, -.15, -.04], rot: { chest: [9, -4, 2] }, head: [9, -4, 4], face: 'strain' }, { t: .5, ease: 'inout', reset: true }] }),
  // one knee, both hands on the shaft, page after page falling out
  stagger: c1({ dur: 2.4, loop: true, breath: [2, 3.2], stance: { L: [.26, .42, 12], R: [-.2, -.66, -14, 72] }, base: { ...IDLE, hips: [0, -.7, 0], rot: { hips: [16, -6, 0], spine: [14, 0, 0], chest: [16, 2, 0] }, head: [38, 4, 4], R: [-.36, 1.0, .58], b: [-150, 84, 30], off: .24, fl: 'fist', pR: [-1, -.4, -.2], pL: [1, -.4, -.2], face: 'strain' }, keys: [{ t: 0 }, { t: 1.2, hips: [.03, -.725, .02], rot: { chest: [20, 0, 3] }, head: [44, -3, -4], b: [-146, 82, 30] }, { t: 2.4, reset: true }] }),
  stagger_end: c1({ dur: 1.3, events: [[.62, 'swing']], stance: { L: [.26, .42, 12], R: [-.2, -.66, -14, 72] }, foot: [st('R', .42, .66, -.27, -.24, -44, .12), st('L', .72, .92, .23, .3, 14)], base: IDLE, keys: [
    { t: 0, hips: [0, -.7, 0], rot: { hips: [16, -6, 0], spine: [14, 0, 0], chest: [16, 2, 0] }, head: [38, 4, 4], R: [-.36, 1.0, .58], b: [-150, 84, 30], off: .24, fl: 'fist', face: 'strain' }, { t: .24, hips: [.02, -.68, .06], rot: { hips: [22, -6, 0], chest: [20, 0, 0] }, head: [6, 0, 0], face: 'angry' },
    { t: .62, hips: [0, -.24, .04], rot: { hips: [10, -14, 0], spine: [4, 0, 0], chest: [8, 0, 0] }, head: [4, 0, 0], R: [-.42, 1.4, .5], b: [-155, 78, 30], off: .3 }, { t: .84, hips: [0, -.1, -.02], rot: { hips: [0, -22, 0], chest: [-3, 2, 0] }, R: [-.62, 1.6, .3], b: [-150, 66, 30], off: null, L: [.62, 1.6, .5], tl: [.6, .7, .2], fl: 'spread', face: 'shout' }, { t: 1.3, ease: 'inout', reset: true }] }),
  // both knees, hands in the curls, trying to hold the thoughts in
  kneel: c1({ dur: 3.2, loop: true, breath: [3, 3], tremble: [[.2, 1.1, 1.2], [1.8, 3.0, 1.6]], stance: { L: [.22, -.6, 8, 74], R: [-.22, -.62, -8, 74] }, free: { w: [[0, 1]], pos: [-.95, .93, .2], dir: [-.05, 1, .06], edge: [-.8, 0, .6] }, base: { ...IDLE, hips: [0, -.72, 0], rot: { hips: [14, 0, 0], spine: [16, 0, 0], chest: [20, 0, 0] }, head: [48, 0, 0], R: [-.2, 1.66, .7], L: [.2, 1.66, .7], b: [40, 60, 0], tl: [-.4, .5, -.7], wl: -26, wr: -26, fl: 'claw', fr: 'claw', pR: [-1, -.6, .4], pL: [1, -.6, .4], face: 'shut' }, keys: [
    { t: 0 }, { t: .8, rot: { chest: [24, 5, 3] }, head: [54, 8, 6], R: [-.21, 1.62, .7], L: [.2, 1.62, .7], face: 'strain' }, { t: 1.5, hips: [0, -.7, 0], rot: { spine: [10, 0, 0], chest: [10, -4, -2] }, head: [34, -8, -6], R: [-.23, 1.76, .62], L: [.23, 1.76, .62], face: 'shout' }, { t: 2.3, rot: { spine: [16, 0, 0], chest: [22, 0, 0] }, head: [52, 3, 0], R: [-.2, 1.64, .7], L: [.2, 1.64, .7], face: 'strain' }, { t: 3.2, reset: true }] }),

  // back to you, reading his own essay, correcting it with small nods
  intro_idle: c1({ dur: 5, loop: true, breath: [2, 1.2], yaw: [[0, 180]], stance: { L: [-.17, -.05, 190], R: [.17, .05, 168] }, free: { w: [[0, 1]], pos: [-.78, .93, .3], dir: [0, 1, 0], edge: [-.8, 0, .6] }, base: { ...IDLE, hips: [0, -.03, 0], rot: { hips: [0, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0] }, head: [24, 180, 0], L: [.2, 1.6, .5], tl: [.5, .4, .7], wl: 0, fl: 'pinch', R: [-.24, 1.62, .44], b: [-40, 40, 0], fr: 'point', face: 'calm' }, keys: [
    { t: 0 }, { t: .8, R: [-.06, 1.66, .5], head: [26, 176, 0] }, { t: 1.6, R: [.02, 1.6, .52], head: [27, 172, 2] }, { t: 1.9, R: [-.2, 1.72, .46], head: [22, 180, 0] }, { t: 2.7, hips: [.05, -.04, 0], rot: { hips: [0, 0, 2], chest: [5, 0, -2] }, R: [-.32, 1.86, .4], head: [14, 184, -8], fr: 'pinch' }, { t: 3.4, R: [-.3, 1.84, .42], head: [17, 184, -8] }, { t: 4.1, hips: [-.03, -.03, 0], rot: { hips: [0, 0, -1], chest: [5, 0, 1] }, R: [-.24, 1.6, .46], head: [25, 180, 3], fr: 'point' }, { t: 5, reset: true }] }),
  // one more line... oh. You. The finger goes up, he turns, takes the glaive without looking
  intro_turn: c1({ dur: 4.6, events: [[.5, 'step'], [3.0, 'appear'], [3.5, 'swing']], yaw: [[0, 180], [1.0, 180], [2.3, 360]], stance: { L: [-.17, -.05, 190], R: [.17, .05, 168] }, foot: [st('L', 1.05, 1.4, .12, -.14, 250, .07), st('R', 1.45, 1.85, -.2, -.16, 316, .07), st('L', 1.95, 2.3, .23, .3, 374, .07), st('R', 2.9, 3.1, -.27, -.24, 316, .05)], free: { w: [[0, 1], [3.0, 1], [3.25, 0]], pos: [-.78, .93, .3], dir: [0, 1, 0], edge: [-.8, 0, .6] }, keys: [
    { t: 0, hips: [0, -.03, 0], rot: { hips: [0, 0, 0], spine: [3, 0, 0], chest: [5, 0, 0] }, head: [24, 180, 0], L: [.2, 1.6, .5], tl: [.5, .4, .7], wl: 0, fl: 'pinch', R: [-.24, 1.62, .44], b: [-40, 40, 0], fr: 'point' },
    { t: .5, head: [4, 180, 0], R: [-.4, 1.9, .4] }, { t: .75, R: [-.4, 2.3, .28], pR: [-.7, -1, .2], b: [60, 10, 0], head: [2, 184, 6], face: 'wide' }, { t: 1.15, R: [-.4, 2.32, .28], head: [2, 230, 0], face: 'calm' }, { t: 2.3, head: [4, 360, 0], R: [-.38, 2.1, .46], L: [.32, 1.56, .46], rot: { chest: [4, 0, 0] } },
    { t: 2.7, R: [-.46, 1.7, .56], b: [-90, 20, 0], fr: 'flat', wr: 20, L: [.46, 1.7, .52], tl: [1, .2, 0], wl: 24, fl: 'spread', head: [6, 360, 6], face: 'smile', hips: [0, -.07, 0] }, { t: 3.05, R: [-.66, 1.16, .34], wr: 0, b: [180, 88, 90], fr: 'relax', head: [3, 360, 2], face: 'calm' }, { t: 3.25, fr: 'fist', R: [-.68, 1.18, .34], rot: { hips: [3, -20, 0], spine: [2, 2, 0], chest: [5, 6, 0] } },
    { t: 3.55, ease: 'out', R: [-.62, 1.7, .4], b: [-60, 60, 90], hips: [-.03, -.06, 0], face: 'angry', L: [.5, 1.5, .4] }, { t: 4.0, ...IDLE, head: [4, 360, 0], b: [-160, 74, 30] }, { t: 4.6 }] }),
  glasses: c1({ dur: 2.0, events: [[.66, 'cast']], keys: [{ t: 0 }, { t: .42, head: [16, 0, 0], L: [.09, 2.16, .5], tl: [-.9, .3, -.1], wl: 6, fl: 'point', pL: [.7, -.9, .1], rot: { chest: [8, 4, 0] }, face: 'calm' }, { t: .54, head: [20, 0, 0], L: [.06, 2.18, .43] }, { t: .74, ease: 'out', head: [-9, 0, 0], L: [.06, 2.23, .4], rot: { chest: [0, 6, 0] }, face: 'smile' }, { t: 1.12, head: [-11, -4, 5] }, { t: 1.42, L: [.4, 2.0, .58], tl: [.3, .9, .1], fl: 'spread', head: [-4, 0, 4], wl: 14 }, { t: 2.0, ease: 'inout', reset: true }],
    after: (t, rig) => { const g = rig.by.glasses, sl = t < .5 ? Math.min(1, t / .3) : t < .7 ? 1 - (t - .5) / .2 : 0; g.position.y -= .016 * sl; g.position.z += .012 * sl; } }),
  // full lecture mode
  talk: c1({ dur: 7.2, loop: true, breath: [2, 1], free: { w: [[0, 1]], pos: [-.8, .93, .22], dir: [0, 1, 0], edge: [-.8, 0, .6] }, base: { ...IDLE, R: [-.3, 1.74, .56], pR: [-.4, -1, -.4], b: [-60, 30, 0], wr: 16, fr: 'flat', L: [.3, 1.74, .56], tl: [.8, .5, .1], wl: 16, fl: 'flat', rot: { hips: [2, -10, 0], spine: [2, 0, 0], chest: [5, 4, 0] } }, keys: [
    { t: 0 }, { t: .5, R: [-0.5, 1.84, 0.59], L: [0.5, 1.84, 0.59], fr: 'spread', fl: 'spread', head: [2, 0, 4], hips: [.03, -.1, 0], face: 'smile' }, { t: .95, R: [-0.42, 1.7, 0.59], L: [0.42, 1.7, 0.59], head: [7, 0, 3] },
    { t: 1.5, R: [-0.2, 1.98, 0.55], b: [0, 80, 0], fr: 'pinch', wr: 0, L: [0.44, 1.5, 0.39], fl: 'relax', head: [3, -5, -4], face: 'calm' }, { t: 1.75, R: [-0.2, 1.86, 0.61], head: [8, -5, -4] }, { t: 2.0, R: [-0.18, 1.98, 0.55], head: [3, -5, -4] }, { t: 2.25, R: [-0.18, 1.86, 0.61], head: [8, -4, -3] },
    { t: 2.9, hips: [-.05, -.11, 0], L: [0.56, 1.96, 0.43], tl: [.9, .5, 0], fl: 'spread', wl: 26, R: [-0.36, 1.54, 0.47], fr: 'relax', b: [-80, 30, 0], head: [0, 12, 6], face: 'wide' }, { t: 3.5, L: [0.48, 1.8, 0.53], head: [5, 6, 4] },
    { t: 4.1, L: [0.16, 1.82, 0.59], R: [-0.16, 1.82, 0.59], tl: [0, 1, .1], b: [0, 86, 0], wl: 4, wr: 4, fl: 'flat', fr: 'flat', head: [7, 0, 0], face: 'calm', hips: [0, -.1, .02] }, { t: 4.4, L: [0.18, 1.72, 0.65], R: [-0.18, 1.72, 0.65], head: [11, 0, 0] }, { t: 4.8, L: [0.42, 1.78, 0.63], R: [-0.42, 1.78, 0.63], head: [4, 0, -3] },
    { t: 5.4, L: [0.62, 1.72, 0.43], R: [-0.62, 1.72, 0.43], tl: [1, .2, 0], b: [-90, 12, 0], wl: 26, wr: 26, fl: 'spread', fr: 'spread', rot: { clavL: [0, 0, 12], clavR: [0, 0, -12] }, head: [2, 0, 9], face: 'worried' }, { t: 6.0, rot: { clavL: [0, 0, 0], clavR: [0, 0, 0] }, head: [8, 0, 5], face: 'calm' }, { t: 7.2, reset: true }] }),
  // sits on the floor like a graduate student, explains it gently, stops, looks at his hands
  epilogue: c1({ dur: 9, loop: true, breath: [3, 1.6], stance: { L: [.27, .78, 16], R: [-.3, .7, -20] }, free: { w: [[0, 1]], pos: [-.95, .04, .1], dir: [.12, 0, 1], edge: [-1, 0, 0] }, base: { ...IDLE, hips: [0, -1.24, -.12], rot: { hips: [-14, 0, 0], spine: [16, 0, 0], chest: [20, 2, 0] }, head: [12, 0, 0], L: [.27, .8, .66], tl: [-.6, .7, .3], wl: -24, fl: 'relax', R: [-.29, .78, .62], b: [40, 60, 0], wr: -24, fr: 'relax', pL: [.6, -1, -.1], pR: [-.6, -1, -.1], face: 'smile' }, keys: [
    { t: 0 }, { t: 1.1, L: [.2, 1.02, .68], tl: [.7, .6, 0], wl: 14, fl: 'flat', head: [8, 4, 4] }, { t: 1.7, L: [.34, .96, .7], fl: 'spread', head: [11, 2, 4] }, { t: 2.6, L: [.27, .8, .66], tl: [-.6, .7, .3], wl: -24, fl: 'relax', head: [18, -4, 0], face: 'calm' },
    { t: 3.8, R: [-.13, .92, .6], b: [-60, 20, 0], wr: 10, fr: 'flat', L: [.12, .92, .62], tl: [.9, .3, 0], wl: 10, fl: 'flat', head: [40, 0, 0], rot: { chest: [24, 0, 0] } }, { t: 5.2, head: [42, 3, 3], fl: 'relax', fr: 'relax' }, { t: 6.4, head: [6, 0, -4], rot: { chest: [16, 2, 0] }, R: [-.29, .79, .62], L: [.27, .81, .66], b: [40, 60, 0], wr: -24, wl: -24, tl: [-.6, .7, .3], face: 'smile' }, { t: 7.6, rot: { clavL: [0, 0, 7], clavR: [0, 0, -7] }, head: [8, 0, 6] }, { t: 9, reset: true }] }),
};
void H;
