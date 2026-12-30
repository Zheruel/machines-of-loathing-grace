/** Player animation driver on top of Character: speed-blended 4-way locomotion with matched phase, snapshot cross-fades, and separate upper/lower halves so he can drink while walking.
 *  Times are set by gameplay, so what you see is exactly what hits. If someone else calls char.play() (cinematics) we fade out and stay out of the way until resume(). */
import * as THREE from 'three'; import type { Character } from '../kit/Character'; import type { ClipDef } from '../kit/rig'; import * as clipsMod from './clips';
const F = (dur: number, x: Partial<ClipDef> = {}): ClipDef => ({ dur, keys: [], ...x });
/** Timing used while a clip does not exist yet. */
const FALLBACK: Record<string, ClipDef> = {
  idle: F(3, { loop: true }), walk_f: F(1, { loop: true }), walk_b: F(1, { loop: true }), walk_l: F(1, { loop: true }), walk_r: F(1, { loop: true }), run: F(.7, { loop: true }), guard: F(2, { loop: true }), guard_walk: F(1, { loop: true }),
  atk1: F(.8, { hits: [[.2, .32]], cancel: .42, move: [[0, 0, 0], [.32, 0, .9]] }), atk2: F(.8, { hits: [[.2, .32]], cancel: .42, move: [[0, 0, 0], [.32, 0, .8]] }), atk3: F(.85, { hits: [[.22, .34]], cancel: .46, move: [[0, 0, 0], [.34, 0, .9]] }), atk4: F(1.1, { hits: [[.34, .46]], cancel: .74, move: [[0, 0, 0], [.46, 0, 1.3]] }),
  heavy_charge: F(1, { loop: true }), heavy_release: F(.95, { hits: [[.14, .28]], cancel: .62, move: [[0, 0, 0], [.28, 0, 1.6]] }), art: F(1.9, { hits: [[.4, .6], [.95, 1.2]], cancel: 1.5, move: [[0, 0, 0], [.3, 0, 0], [1.2, 0, 3]] }), execute: F(2.4, { events: [[.7, 'stab']], cancel: 2.1 }),
  dodge_f: F(.62, { cancel: .43, move: [[0, 0, 0], [.42, 0, 3.7], [.6, 0, 3.9]] }), dodge_b: F(.62, { cancel: .43, move: [[0, 0, 0], [.42, 0, -3.3], [.6, 0, -3.5]] }), dodge_l: F(.62, { cancel: .43, move: [[0, 0, 0], [.42, 3.5, 0], [.6, 3.7, 0]] }), dodge_r: F(.62, { cancel: .43, move: [[0, 0, 0], [.42, -3.5, 0], [.6, -3.7, 0]] }),
  deflect_l: F(.3, { cancel: .2 }), deflect_r: F(.3, { cancel: .2 }), block_hit: F(.36, { cancel: .24 }), guard_break: F(1.3, { cancel: 1.1 }), heal: F(1.3, { cancel: 1, events: [[.62, 'cast']] }), hit_light: F(.5, { cancel: .3 }), hit_heavy: F(.95, { cancel: .68 }), knockdown: F(1.9, { cancel: 1.5 }), death: F(2.6), kneel: F(3, { loop: true }), rise: F(2), victory: F(2) };
const STAND_IN: Record<string, string> = { atk2: 'atk1', atk3: 'atk1', atk4: 'atk1', heavy_release: 'atk1', art: 'atk1', execute: 'atk1', guard_walk: 'guard', run: 'walk_f' };
const DEF_LOCO: Record<string, number> = { walk_f: 2.6, walk_b: 2.2, walk_l: 2.2, walk_r: 2.2, run: 5.6, guard_walk: 1.5 };
/** natural foot speed of a loop in m/s, from clips.ts LOCO when present */
const GROUP: Record<string, string> = { walk_f: 'walk', walk_l: 'strafe', walk_r: 'strafe', guard_walk: 'guard' };
export function locoSpeed(n: string): number { const L = (clipsMod as any).LOCO ?? {}, v = L[n] ?? L[GROUP[n]] ?? DEF_LOCO[n]; return v > .1 ? v : 2; }
const LOWER = /^(root|hips|thigh|shin|foot|toe)/, LOCO_SET = ['idle', 'kneel', 'walk_f', 'walk_b', 'walk_l', 'walk_r', 'run', 'guard', 'guard_walk'];
interface Act { name: string; a: THREE.AnimationAction; w: number; from: number; tgt: number; on: boolean }
class Layer { acts = new Map<string, Act>(); active = 'loco'; key = ''; k = 1; fade = .1; constructor(readonly lower: boolean) {} }
const { damp, clamp } = THREE.MathUtils, ss = (x: number) => x * x * (3 - 2 * x);
export class Animator {
  /** guard amount 0..1: legs step any direction while the blade stays up */ private g = 0; phase = 0; idleT = 0; t = 0; sub: Record<string, number> = {}; external = false; private L = [new Layer(true), new Layer(false)]; private mine: THREE.AnimationAction | null = null; private ext: { a: THREE.AnimationAction; w: number; k: number } | null = null; private halves = new Map<string, THREE.AnimationClip>(); private want: Record<string, number> = {}; idle = 'idle'; dominant = 'idle';
  constructor(public char: Character) { for (const n of LOCO_SET) this.sub[n] = this.want[n] = 0; this.sub.idle = 1; }
  has(n: string) { return !!this.char.clips[n]; }
  def(n: string): ClipDef { return this.char.clips[n] ? this.char.defs[n] : FALLBACK[n] ?? FALLBACK.idle; }
  private visual(n: string): string { if (this.has(n)) return n; const s = STAND_IN[n]; return s ? this.visual(s) : n === 'idle' ? Object.keys(this.char.clips)[0] : this.visual('idle'); }
  private act(L: Layer, name: string, alt: number): Act { const v = this.visual(name), id = v + (alt ? '#' : ''); let e = L.acts.get(id); if (!e) { const cid = id + (L.lower ? '|L' : '|U'); let c = this.halves.get(cid); if (!c) { const src = this.char.clips[v]; c = new THREE.AnimationClip(cid, src.duration, src.tracks.filter(t => LOWER.test(t.name) === L.lower)); this.halves.set(cid, c); } const a = this.char.mixer.clipAction(c); a.setLoop(THREE.LoopRepeat, Infinity); e = { name: v, a, w: 0, from: 0, tgt: 0, on: false }; L.acts.set(id, e); } return e; }
  private go(L: Layer, active: string, fade: number) { if (active === 'loco') { if (L.active === 'loco') return; L.active = 'loco'; } else { const v = this.visual(active), was = L.key; L.active = active; L.key = was === v ? v + '#' : v; this.act(L, active, L.key.endsWith('#') ? 1 : 0); } for (const e of L.acts.values()) e.from = e.w; L.k = fade > 0 ? 0 : 1; L.fade = Math.max(fade, 1e-3); }
  /** one-shot (or held loop) on the whole body, or only the upper half */
  play(name: string, fade = .08, upper = false): ClipDef { if (this.external) this.resume(fade); this.t = 0; this.go(this.L[1], name, fade); this.go(this.L[0], upper ? 'loco' : name, fade); return this.def(name); }
  loco(fade = .15) { if (this.external) this.resume(fade); this.go(this.L[0], 'loco', fade); this.go(this.L[1], 'loco', fade); }
  /** ground covered by one cycle of a gait, metres */
  private reach(n: string) { return locoSpeed(n) * this.def(n).dur; }
  /** gait: local velocity (x left, z forward) in m/s */
  gait(vx: number, vz: number, guard: boolean, running: boolean, dt: number) { const W = this.want, sp = Math.hypot(vx, vz), walk = THREE.MathUtils.clamp(sp / 1.4, 0, 1); for (const n of LOCO_SET) W[n] = 0;
    this.g = damp(this.g, guard ? 1 : 0, 16, dt); const fz = this.reach(guard && vz > 0 ? 'guard_walk' : vz < 0 ? 'walk_b' : 'walk_f'), fx = this.reach(vx > 0 ? 'walk_l' : 'walk_r'), qx = Math.abs(vx) / fx, qz = Math.abs(vz) / fz, q = qx + qz || 1, s = Math.abs(vx) + Math.abs(vz) || 1, run = running ? THREE.MathUtils.smoothstep(sp, 3, 5) : THREE.MathUtils.smoothstep(sp, 3.3, 5.2) * Math.max(0, vz) / s * (guard ? 0 : 1), r = walk * (1 - run); W[guard ? 'guard' : this.idle] = 1 - walk; W.run = walk * run; const z = r * qz / q, x = r * qx / q; if (vz > 0) W[guard ? 'guard_walk' : 'walk_f'] = z; else W.walk_b = z; if (vx > 0) W.walk_l = x; else W.walk_r = x;
    // diagonals mix two gaits: weights point the blended step along the travel, and its true length (a vector, not a sum) sets the cadence, so planted feet stay put
    let sx = 0, sz = 0, rw = 0, best = 0; for (const n of LOCO_SET) { const w = this.sub[n] = damp(this.sub[n], W[n], 13, dt); if (w > best) { best = w; this.dominant = n; } if (n !== 'idle' && n !== 'kneel' && n !== 'guard' && w > .001) { const l = w * this.reach(n); if (n === 'walk_l') sx += l; else if (n === 'walk_r') sx -= l; else sz += n === 'walk_b' ? -l : l; rw += w; } }
    const p0 = this.phase; if (rw > .02) this.phase = (this.phase + dt * clamp(sp / Math.max(.2, Math.hypot(sx, sz) / rw), .5, 3.2)) % 1; this.idleT += dt; return p0; }
  /** other code took the character over with char.play()? */
  sense() { if (!this.external && this.mine && this.char.action !== this.mine) { this.external = true; this.mine.stopFading(); for (const L of this.L) { for (const e of L.acts.values()) e.from = e.w; L.k = 0; L.fade = .14; } } return this.external; }
  resume(fade = .15) { if (!this.external) return; const a = this.char.action; this.external = false; this.mine = null; if (a) { const w = a.getEffectiveWeight(); a.stopFading(); this.ext = { a, w, k: 0 }; } for (const L of this.L) { L.active = ''; L.key = ''; for (const e of L.acts.values()) e.from = e.w = 0; L.k = 0; L.fade = Math.max(fade, 1e-3); } }
  hardReset() { this.resume(0); if (this.ext) { this.ext.a.stop(); this.ext = null; } for (const n of LOCO_SET) this.sub[n] = 0; this.sub[this.idle] = 1; for (const L of this.L) { L.active = 'loco'; L.key = ''; L.k = 1; for (const e of L.acts.values()) e.from = e.w = 0; } }
  private loop(L: Layer, n: string, w: number) { const a = this.act(L, n, 0), d = a.a.getClip().duration; a.tgt += w; a.a.time = n === 'idle' || n === 'guard' || n === 'kneel' ? this.idleT % d : this.phase * d; }
  /** t = gameplay time inside the current clip */
  apply(t: number, dt: number) { this.t = t; let dom: Act | null = null, domW = -1;
    for (const L of this.L) { L.k = Math.min(1, L.k + dt / L.fade); const e = ss(L.k); for (const a of L.acts.values()) a.tgt = 0;
      if (!this.external) {
        if (L.active === 'loco') { let sum = 0; for (const n of LOCO_SET) sum += this.sub[n]; for (const n of LOCO_SET) if (this.sub[n] > .004) { const w = this.sub[n] / sum, g = !L.lower && n.startsWith('walk') ? this.g : 0; if (g < 1) this.loop(L, n, w * (1 - g)); if (g > 0) this.loop(L, 'guard_walk', w * g); } }
        else { const a = this.act(L, L.active, L.key.endsWith('#') ? 1 : 0), d = a.a.getClip().duration, def = this.def(L.active); a.tgt = 1; a.a.time = def.loop ? t % d : Math.min(this.has(L.active) ? t : t / def.dur * d, d - 1e-4); } }
      for (const a of L.acts.values()) { a.w = a.from * (1 - e) + a.tgt * e;
        if (a.w > .001) { if (!a.on) { const tm = a.a.time; a.a.play(); a.a.time = tm; a.on = true; } a.a.timeScale = 0; a.a.setEffectiveWeight(a.w); if (L.lower && a.w > domW) { domW = a.w; dom = a; } }
        else if (a.on) { a.a.stop(); a.on = false; } } }
    if (this.ext) { const x = this.ext; x.k = Math.min(1, x.k + dt / this.L[0].fade); const w = x.w * (1 - ss(x.k)); if (w <= .001 || x.k >= 1) { x.a.stop(); this.ext = null; } else x.a.setEffectiveWeight(w); }
    if (!this.external && dom) { const m = (dom as Act).a; this.mine = m; this.char.action = m; this.char.current = this.L[0].active === 'loco' ? this.dominant : this.L[0].active; } }
}
