import type { ClipSet } from '../../kit/rig'; import { clip, type K, type Spec } from './author'; import { gait, type Gait } from './gait';
/** ground speed (m/s) at which each cycle's feet do not slide. timeScale = actual / LOCO[clip]. Tuned to sit near combat/tuning.ts speeds */
export const LOCO = { walk: 2.6, run: 6.3, walk_f: 2.6, walk_b: 2.2, walk_l: 2.4, walk_r: 2.4, guard_walk: 1.5 };
export const IDLE: Omit<K, 't'> = { h: [0, -.065, .01], hr: [2, -28, 0], s: [-1, 5, 0], c: [1, 9, 1], look: [3, 0, 0], R: [-.13, .99, .3], b: [.2, -.3, .93], g: [0, -.95, -.3], lw: 0, oh: -.16, fw: 0, lr: [0, 0, 0], pR: [0, 0, 0], pL: [0, 0, 0] };
export const GUARD: Omit<K, 't'> = { ...IDLE, h: [0, -.12, -.03], hr: [5, -30, 0], s: [2, 4, 0], c: [4, 10, 0], look: [6, 0, 0], R: [-.02, 1.2, .36], b: [-.42, .88, .16], g: [.15, 0, 1] };
const TAU = Math.PI * 2;
export const LOCOMOTION: ClipSet = {};
const put = (n: string, s: Spec) => { LOCOMOTION[n] = clip(n, s); };
put('idle', { dur: 3.6, loop: true, keys: [{ t: 0, ...IDLE }, { t: 1.7, h: [.012, -.082, .006], hr: [2, -29, 0], s: [0, 5, 0], c: [4, 9, 1.5], look: [1, 0, 0], R: [-.128, .975, .305], b: [.215, -.33, .92] }, { t: 2.6, h: [.004, -.072, .004], hr: [2, -28, 0], s: [-1, 5, 0], c: [2, 9, 1], look: [3, 2, 0], R: [-.13, .987, .3], b: [.19, -.31, .93] }] });
put('guard', { dur: 2.6, loop: true, stance: { L: [.15, .24, 6], R: [-.17, -.26, -46] }, keys: [{ t: 0, ...GUARD }, { t: 1.25, h: [.004, -.134, -.03], s: [3, 4, 0], c: [6.5, 10, 0], R: [-.02, 1.19, .355], b: [-.43, .875, .17] }] });

/** body work over a foot cycle. L contact at phase 0. */
const walkBody = (g: Gait, o: { bob: number; sway: number; yaw: number; hands: number; low?: number; roll?: number }): Spec['wobble'] => (t, S) => { const p = TAU * t / g.T, d = TAU * g.duty * .5; // d: L mid-stance
  const two = Math.cos(2 * (p - d)), side = Math.cos(p - d), yaw = Math.cos(p) * o.yaw * Math.sign(g.v[1] || 1) * (Math.abs(g.v[1]) > .1 ? 1 : .3);
  S.h[1] += o.bob * two * (o.low ? -1 : 1); S.h[0] += o.sway * side; S.hr[1] -= yaw; S.hr[2] += (o.roll ?? 2.5) * Math.cos(p - d); S.s[1] += yaw * .6; S.c[1] += yaw * 1.05; S.s[2] -= (o.roll ?? 2.5) * .8 * side; S.c[0] += 1.2 * Math.cos(2 * (p - d) - 1);
  // hands trail the body by a beat
  S.R[1] += o.hands * Math.cos(2 * (p - d) - 1.1) * .06; S.R[0] += o.hands * .05 * Math.cos(p - .6); };
const walk = (n: string, g: Gait, k: Omit<K, 't'>, o: Parameters<typeof walkBody>[1]) => put(n, { dur: g.T, loop: true, keys: [{ t: 0, ...IDLE, ...k }], feet: gait(g), wobble: walkBody(g, o), steps: [0, g.T / 2] });
walk('walk_f', { T: .7, v: [0, LOCO.walk], duty: .5, front: .47, L: [.1, .02, 4], R: [-.1, -.02, -14], lift: .07, heel: 46, toeUp: 20 }, { h: [0, -.09, .015], hr: [8, -13, 0], s: [2, 4, 0], c: [3, 6, 0] }, { bob: .018, sway: .022, yaw: 9, hands: 1 });
walk('walk_b', { T: .64, v: [0, -LOCO.walk_b], duty: .53, front: .52, L: [.11, .06, 6], R: [-.12, -.04, -26], lift: .06, heel: -14, toeUp: -30 }, { h: [0, -.1, .0], hr: [1, -20, 0], s: [2, 5, 0], c: [4, 8, 0] }, { bob: .014, sway: .02, yaw: 7, hands: .8 });
walk('walk_l', { T: .54, v: [LOCO.walk_l, 0], duty: .53, front: .52, L: [.17, .13, 14], R: [-.13, -.13, -24], lift: .05, heel: 22, toeUp: 0 }, { h: [0, -.1, 0], hr: [4, -10, -3], s: [1, 0, 0], c: [3, 4, 2] }, { bob: .013, sway: .012, yaw: 5, hands: .7 });
walk('walk_r', { T: .54, v: [-LOCO.walk_r, 0], duty: .53, front: .52, L: [.13, .13, 8], R: [-.17, -.13, -44], lift: .05, heel: 22, toeUp: 0 }, { h: [0, -.1, 0], hr: [4, -30, 3], s: [1, 8, 0], c: [3, 11, -2] }, { bob: .013, sway: .012, yaw: 5, hands: .7 });
{ const g: Gait = { T: .78, v: [0, LOCO.guard_walk], duty: .58, front: .48, L: [.13, .08, 6], R: [-.14, -.1, -34], lift: .05, heel: 30, toeUp: 10 }; put('guard_walk', { dur: g.T, loop: true, keys: [{ t: 0, ...GUARD }], feet: gait(g), wobble: walkBody(g, { bob: .011, sway: .016, yaw: 5, hands: .5 }), steps: [0, g.T / 2] }); }
{ // run: low, forward, sword hand trailing the blade behind the right hip, left arm drives
  const g: Gait = { T: .58, v: [0, LOCO.run], duty: .27, front: .4, L: [.075, 0, 2], R: [-.075, 0, -5], lift: .1, heel: 52, toeUp: 12, kick: .26, over: .4 };
  put('run', { dur: g.T, loop: true, steps: [0, g.T / 2], feet: gait(g), keys: [{ t: 0, ...IDLE, h: [0, -.1, .02], hr: [16, -6, 0], s: [9, 0, 0], c: [9, -6, 0], look: [4, 0, 0], R: [-.43, .94, -.1], b: [-.36, -.2, -.91], g: [0, -1, .2], lw: 1, L: [.3, 1.05, .1], lr: [0, 0, 0] }],
    wobble: (t, S) => { const p = TAU * t / g.T, d = Math.PI * g.duty, side = Math.cos(p - d), sw = Math.cos(p - .1); S.h[1] -= .034 * Math.cos(2 * (p - d)); S.h[0] += .016 * side; S.hr[1] -= 11 * sw; S.hr[2] += 4 * side; S.s[1] += 8 * sw; S.c[1] += 15 * sw; S.s[2] -= 3 * side;
      const L = [.27 - .1 * -sw, 1.06 + .1 * -sw, .06 - .3 * sw]; const l = Math.hypot(L[0], L[1] - 1.3, L[2]); S.L = [L[0] / l, (L[1] - 1.3) / l, L[2] / l, l]; S.lr = [-70 + 25 * sw, 0, 15];
      S.R[1] += .05 * Math.cos(2 * (p - d) - 1); S.R[2] += .1 * sw; } }); }

// ── evasions: low, leaning, one hard push. i-frames .05-.38
const dodge = (n: string, s: Partial<Spec> & { keys: K[] }) => put(n, { dur: .54, cancel: .4, end: 'idle', events: [[.03, 'swing'], [.3, 'land']], ...s } as Spec);
dodge('dodge_f', { move: [[.02, 0, 0], [.42, 0, 3.0]], steps: [.34, .44], L: [[.04, .34, .13, 3.2, 6, .09]], R: [[.07, .44, -.15, 2.8, -42, .1]],
  keys: [{ t: 0, ...IDLE }, { t: .1, e: 'out', h: [0, -.3, .06], hr: [30, -34, 0], s: [14, 4, 0], c: [14, 10, 0], R: [-.34, .98, .02], b: [-.3, -.02, -.95], g: [0, -1, 0] }, { t: .27, h: [0, -.38, -.06], hr: [20, -34, 0], s: [12, 6, 0], c: [12, 10, 0], R: [-.34, 1.0, .02], b: [-.36, .02, -.93] }, { t: .4, h: [0, -.2, .02], hr: [12, -28, 0], s: [8, 6, 0], c: [10, 10, 0], R: [-.24, 1.0, .22], b: [-.2, -.3, .5] }] });
dodge('dodge_b', { move: [[.02, 0, 0], [.42, 0, -2.6]], steps: [.34, .44], R: [[.03, .34, -.15, -2.8, -42, .09]], L: [[.07, .44, .13, -2.4, 6, .1]],
  keys: [{ t: 0, ...IDLE }, { t: .1, e: 'out', h: [0, -.2, -.02], hr: [2, -28, 0], s: [14, 5, 0], c: [18, 9, 0], look: [-4, 0, 0], R: [-.1, 1.08, .34], b: [.1, .2, .97], g: [0, -1, .2] }, { t: .27, h: [0, -.26, .02], hr: [20, -30, 0], s: [14, 6, 0], c: [14, 10, 0], R: [-.1, 1.06, .34], b: [.12, .12, .98] }, { t: .4, h: [0, -.16, .02], hr: [10, -27, 0], s: [8, 5, 0], c: [10, 9, 0] }] });
dodge('dodge_l', { move: [[.02, 0, 0], [.42, 2.7, 0]], steps: [.34, .44], L: [[.04, .34, 2.83, .2, 6, .1]], R: [[.07, .44, 2.55, -.2, -42, .1]],
  keys: [{ t: 0, ...IDLE }, { t: .1, e: 'out', h: [.1, -.24, 0], hr: [10, -14, -24], s: [8, 4, -8], c: [10, 6, -4], look: [0, 0, -6], R: [-.18, .98, .28], b: [-.55, -.1, .8], g: [0, -1, 0] }, { t: .27, h: [-.04, -.34, 0], hr: [12, -20, 14], s: [10, 4, 4], c: [10, 6, 2], look: [0, 0, 0], R: [-.16, 1.0, .3], b: [-.4, -.1, .9] }, { t: .4, h: [0, -.16, 0], hr: [8, -26, 4], s: [6, 5, 0], c: [8, 9, 0] }] });
dodge('dodge_r', { move: [[.02, 0, 0], [.42, -2.7, 0]], steps: [.34, .44], R: [[.04, .34, -2.85, -.2, -42, .1]], L: [[.07, .44, -2.57, .2, 6, .1]],
  keys: [{ t: 0, ...IDLE }, { t: .1, e: 'out', h: [-.1, -.24, 0], hr: [10, -38, 24], s: [8, 8, 8], c: [10, 14, 4], look: [0, 0, 6], R: [-.02, 1.0, .32], b: [.6, -.05, .78], g: [0, -1, 0] }, { t: .27, h: [.04, -.34, 0], hr: [12, -34, -14], s: [10, 6, -4], c: [10, 12, -2], look: [0, 0, 0], R: [-.06, 1.0, .32], b: [.45, -.1, .88] }, { t: .4, h: [0, -.16, 0], hr: [8, -28, -4], s: [6, 5, 0], c: [8, 9, 0] }] });
