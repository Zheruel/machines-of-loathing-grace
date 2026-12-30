/** Game-time timeline. A beat is a generator: `yield 1.5` waits seconds, `yield () => done` waits for a condition, `yield* other()` runs a sub-beat. Nothing here touches timers or promises, so manual stepping, pause and skip are exact. */
export type Beat = Generator<number | (() => boolean), void, void>;
export type EaseFn = (x: number) => number;
export const E = {
  linear: (x: number) => x, in: (x: number) => x * x, out: (x: number) => 1 - (1 - x) ** 2, out3: (x: number) => 1 - (1 - x) ** 3,
  inout: (x: number) => x * x * (3 - 2 * x), soft: (x: number) => x * x * x * (x * (x * 6 - 15) + 10),
};
interface Track { g: Beat; wait: number; cond: (() => boolean) | null }
interface Tween { t: number; d: number; f: (k: number) => void; e: EaseFn }
export class Timeline {
  time = 0; private tracks: Track[] = []; private tweens: Tween[] = []; private onDone: (() => void) | null = null; private main: Track | null = null;
  get running() { return !!this.main; }
  start(g: Beat, onDone: () => void) { this.clear(); this.time = 0; this.onDone = onDone; this.main = this.fork(g); }
  /** run a beat in parallel */
  fork(g: Beat): Track { const t = { g, wait: 0, cond: null }; this.tracks.push(t); return t; }
  /** f(0..1) over d seconds, called at once with 0 and always with 1 at the end */
  tween(d: number, f: (k: number) => void, e: EaseFn = E.inout) { if (d <= 0) { f(1); return; } f(e(0)); this.tweens.push({ t: 0, d, f, e }); }
  at(d: number, f: () => void) { this.fork((function* () { yield d; f(); })()); }
  /** drop everything without finishing it (skip) */
  clear() { this.tracks.length = 0; this.tweens.length = 0; this.main = null; this.onDone = null; }
  update(dt: number) {
    if (!this.main) return; this.time += dt;
    for (let i = 0; i < this.tweens.length; i++) { const w = this.tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.d); w.f(w.e(k)); if (k >= 1) this.tweens.splice(i--, 1); if (!this.main) return; }
    for (const t of [...this.tracks]) {
      t.wait -= dt; let guard = 0;
      while ((t.cond ? t.cond() : t.wait <= 1e-6) && guard++ < 64) {
        if (t.cond) { t.cond = null; t.wait = 0; }
        const r = t.g.next(); if (!this.main) return; // a beat may have ended the cinematic
        if (r.done) { const i = this.tracks.indexOf(t); if (i >= 0) this.tracks.splice(i, 1); if (t === this.main) { const f = this.onDone; this.clear(); f?.(); return; } break; }
        if (typeof r.value === 'function') t.cond = r.value; else t.wait += r.value;
      }
    }
  }
}
