/** Foot cycles that match a ground speed: contact, down, pass, up, with heel strike, foot roll and toe-off. */
import type { FootAt } from './author'; import type { V3 } from '../../kit/rig';
const ss = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export interface Gait { T: number; v: [number, number]; duty: number; front: number /* share of the stance travel that lies ahead of the hip */; L: V3; R: V3 /* centre x, z, yaw */; lift: number; heel: number /* roll at toe-off */; toeUp: number /* roll at contact, negative = toe first */; kick?: number /* extra early lift behind (run) */; over?: number }
export const gait = (g: Gait) => { const sp = Math.hypot(...g.v), len = sp * g.duty * g.T, dx = g.v[0] / sp, dz = g.v[1] / sp, sw = (1 - g.duty) * g.T;
  const foot = (c: V3, ph: number): FootAt => { const p = ((ph % 1) + 1) % 1; let a: number, y = 0, roll: number, toe: number | undefined; const front = len * g.front, back = front - len;
    if (p < g.duty) { const u = p / g.duty; a = front - len * u; roll = -g.toeUp * (1 - ss(0, .2, u)) + g.heel * Math.pow(ss(.45, 1.12, u), 1.25) / Math.pow(ss(.45, 1.12, 1), 1.25); }
    else { const w = (p - g.duty) / (1 - g.duty), w2 = w * w, w3 = w2 * w, m = -sp * sw * (g.over ?? .55); a = (2 * w3 - 3 * w2 + 1) * back + (w3 - 2 * w2 + w) * m + (-2 * w3 + 3 * w2) * front + (w3 - w2) * m;
      y = g.lift * Math.sin(Math.PI * Math.pow(w, .85)) + (g.kick ?? 0) * Math.pow(Math.sin(Math.PI * Math.min(1, w / .8)), 2); roll = g.heel * (1 - ss(.15, .7, w)) + (g.kick ? 22 * Math.sin(Math.PI * Math.min(1, w / .5)) : 0) - g.toeUp * ss(.55, .95, w); toe = -roll * (1 - ss(0, .3, w)) * (roll > 0 ? 1 : 0); }
    return { x: c[0] + dx * a, z: c[1] + dz * a, yaw: c[2], roll, y, toe }; };
  return (t: number) => ({ L: foot(g.L, t / g.T), R: foot(g.R, t / g.T + .5) }); };
