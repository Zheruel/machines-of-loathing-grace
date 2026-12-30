/** Keyboard + mouse + gamepad + scripted input → actions with a press buffer. */
import type { Ctx } from '../core/types'; import { T } from '../combat/tuning';
export type Action = 'light' | 'heavy' | 'guard' | 'dodge' | 'heal' | 'art' | 'execute' | 'lock';
const ACTIONS: Action[] = ['light', 'heavy', 'guard', 'dodge', 'heal', 'art', 'execute', 'lock'];
const KEYS: Record<string, Action> = { Space: 'dodge', KeyR: 'heal', KeyF: 'art', KeyE: 'execute', KeyQ: 'lock' };
const PAD: [number, Action][] = [[0, 'dodge'], [1, 'heal'], [2, 'light'], [3, 'heavy'], [4, 'guard'], [5, 'light'], [6, 'guard'], [7, 'heavy'], [10, 'art'], [11, 'lock'], [12, 'art'], [13, 'execute']];
interface A { src: number /* bitmask of sources holding it */; at: number /* last press, input clock */; fresh: boolean /* press not consumed yet */ }
export class Input {
  now = 0; mx = 0; my = 0 /* move, right / forward, length ≤ 1 */; lookX = 0; lookY = 0 /* radians since last read */; padLook = false;
  private a = {} as Record<Action, A>; private keys = new Set<string>(); private sx = 0; private sy = 0; private pad: boolean[] = []; private wasLocked = false; private wantPause = false; private mouseAct: Action = 'light';
  constructor(private ctx: Ctx) {
    for (const k of ACTIONS) this.a[k] = { src: 0, at: -9, fresh: false };
    const fight = () => ctx.flow.state === 'fight', typing = (e: Event) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '');
    addEventListener('keydown', e => { if (typing(e)) return; if (fight() && /^(Space|Tab|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat) { if (fight()) this.keys.add(e.code); /* still held after a pause or respawn: keep walking */ return; } if (e.code === 'Escape') { this.wantPause = fight(); return; } this.keys.add(e.code); const k = KEYS[e.code]; if (k) this.press(k, 1); });
    addEventListener('keyup', e => { this.keys.delete(e.code); const k = KEYS[e.code]; if (k) this.release(k, 1); });
    ctx.canvas.addEventListener('mousedown', e => { if (!fight()) return; this.lock(); if (e.button === 1) e.preventDefault(); if (e.button === 0) this.press(this.mouseAct = e.shiftKey ? 'heavy' : 'light', 2); else if (e.button === 2) this.press('guard', 2); else if (e.button === 1) this.press('lock', 2); });
    addEventListener('mouseup', e => { if (e.button === 0) { this.release('light', 2); this.release('heavy', 2); } else if (e.button === 2) this.release('guard', 2); else if (e.button === 1) this.release('lock', 2); });
    ctx.canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement !== ctx.canvas) return; const s = .0022 * ctx.settings.sensitivity, m = 260 /* browsers sometimes report one absurd jump */; if (Math.abs(e.movementX) > m || Math.abs(e.movementY) > m) return; this.lookX += e.movementX * s; this.lookY += e.movementY * s * (ctx.settings.invertY ? -1 : 1); });
    addEventListener('blur', () => { this.clear(); if (fight() && !navigator.webdriver) this.wantPause = true; }); document.addEventListener('visibilitychange', () => { if (document.hidden && fight()) (window as any).__game?.pause(true); /* no frames run while hidden: pause now */ });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === ctx.canvas; if (!on && this.wasLocked && fight()) this.wantPause = true; this.wasLocked = on; });
    document.addEventListener('pointerlockerror', () => {});
    ctx.bus.on('flow:state', e => { this.clear(); if (e.state === 'fight') this.lock(); else if (e.state !== 'dead' && e.state !== 'transition' && document.pointerLockElement === ctx.canvas) { this.wasLocked = false; document.exitPointerLock(); } });
    (window as any).__input = { press: (k: Action) => this.press(k, 8), release: (k: Action) => this.release(k, 8), tap: (k: Action) => { this.press(k, 8); this.release(k, 8); }, move: (x: number, y: number) => { this.sx = x; this.sy = y; }, look: (x: number, y: number) => { this.lookX += x; this.lookY += y; }, clear: () => { this.sx = this.sy = 0; this.clear(); } };
  }
  private lock() { const c = this.ctx.canvas; if (document.pointerLockElement === c || navigator.webdriver) return; try { (c.requestPointerLock() as any)?.catch?.(() => {}); } catch {} }
  press(k: Action, src = 1) { const a = this.a[k]; if (!a) return; if (!a.src) { a.at = this.now; a.fresh = true; } a.src |= src; }
  release(k: Action, src = 1) { const a = this.a[k]; if (a) a.src &= ~src; }
  held(k: Action) { return this.a[k].src !== 0; } heldFor(k: Action) { return this.a[k].src ? this.now - this.a[k].at : 0; }
  /** pressed within the buffer and not used yet */
  want(k: Action) { const a = this.a[k]; return a.fresh && this.now - a.at <= T.buffer + 1e-6; }
  /** use a press; anything pressed before it is forgotten, so mashing never queues surprises */
  take(k: Action) { const at = this.a[k].at; this.a[k].fresh = false; for (const n of ACTIONS) if (this.a[n].at <= at) this.a[n].fresh = false; }
  clear() { this.keys.clear(); for (const k of ACTIONS) { this.a[k].src = 0; this.a[k].fresh = false; } this.lookX = this.lookY = 0; }
  update(raw: number, scale: number) {
    if (this.wantPause) { this.wantPause = false; if (this.ctx.flow.state === 'fight') { (window as any).__game?.pause(true); return; } }
    if (scale > .05) this.now += raw; // freeze frames do not eat the buffer
    const K = this.keys, on = (...c: string[]) => c.some(x => K.has(x)) ? 1 : 0; let x = this.sx + on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y = this.sy + on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    this.padLook = false; const g = navigator.getGamepads?.().find(p => p && p.connected && p.mapping === 'standard');
    if (g) { const dz = (v: number) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; x += dz(g.axes[0]); y -= dz(g.axes[1]); const lx = dz(g.axes[2]), ly = dz(g.axes[3]), s = this.ctx.settings.sensitivity; if (lx || ly) this.padLook = true; this.lookX += lx * Math.abs(lx) * 3.4 * s * raw; this.lookY += ly * Math.abs(ly) * 2.2 * s * raw * (this.ctx.settings.invertY ? -1 : 1);
      const was = this.pad, now = g.buttons.map(b => b.pressed || b.value > .4); for (const k of ACTIONS) { let h = false, w = false; for (const [i, n] of PAD) if (n === k) { h ||= now[i]; w ||= was[i]; } if (h && !w) this.press(k, 4); else if (!h && w) this.release(k, 4); } if (now[9] && !was[9] && this.ctx.flow.state === 'fight') this.wantPause = true; this.pad = now; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = x; this.my = y; }
}
