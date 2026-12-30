/** Everything a scene needs to direct: actors, lines, cues, light, runtime pose touches. Tolerates missing clips and model extras. */
import * as THREE from 'three'; import type { Ctx, Phase } from '../core/types'; import type { Character } from '../kit/Character'; import { solveIK, setWorldQuat } from '../kit/rig'; import { S } from '../story/script';
import * as D1 from '../boss/dario1/model'; import * as D2 from '../boss/dario2/model'; import * as H3 from '../boss/horror/model';
import { Timeline, E, type Beat } from './timeline'; import { CineCamera, type Pt } from './camera'; import { buildProps, type Props } from './props';
const V = () => new THREE.Vector3(), { clamp, damp } = THREE.MathUtils, RAD = Math.PI / 180;
type Extra = (c: Character, v: any) => void; const extra = (n: string): Extra | undefined => (D1 as any)[n] ?? (D2 as any)[n]; const horror = (n: string): Extra | undefined => (H3 as any)[n];
/** who is lit and from where: offset from a target, warm or cold */
interface Lamp { at: (o: THREE.Vector3) => THREE.Vector3; i: number; c: THREE.Color; r: number }
interface Reach { w: number; p: THREE.Vector3; rot: [number, number, number] | null; pole: THREE.Vector3 }
export class Stage {
  T = new Timeline(); cam: CineCamera; P: Props; home = new THREE.Vector3(0, 0, -13); shattered = false;
  gaze = { on: false, w: 0, want: 0, p: V(), tgt: null as null | ((o: THREE.Vector3) => THREE.Vector3), max: 38 }; private speak = { who: '', t: 0, d: 0 }; private lt: Lamp | null = null; private li = 0; private jaw = 0; private reach: Record<string, Reach> = {}; preach: Record<string, Reach> = {}; slip = 0; jawK = 9; hideWeapon = false; hidePlayerWeapon = false; private bpose = { p: V(), yaw: Math.PI, s: 1, on: false }; private sway: ((dt: number) => void)[] = []; uni = { flash: 0, dissolve: 0, color: null as THREE.Color | null };
  constructor(public ctx: Ctx) { this.cam = new CineCamera(ctx); this.P = buildProps(ctx); }
  get b() { return this.ctx.boss; } get pl() { return this.ctx.player; }
  // ── points ──
  bone = (n: string, x = 0, y = 0, z = 0): Pt => o => { const c = this.b.char; c.point(c.rig.by[n] ? n : 'head', o); o.x += x; o.y += y; o.z += z; return o; };
  pbone = (n: string, x = 0, y = 0, z = 0): Pt => o => { this.pl.char.point(n, o); o.x += x; o.y += y; o.z += z; return o; };
  // ── words ──
  est(id: string) { const l = S.lines[id]; if (!l) return 1; const w = l.text.split(/\s+/).length, p = (l.text.match(/[.!?…]+(\s|$)/g) ?? []).length; return .35 + w * .27 + p * .28 + (l.who === 'narrator' || l.who === 'horror' ? w * .03 : 0); }
  /** start a line, returns its length in seconds */
  say(id: string) { const l = S.lines[id]; if (!l) return 1; let d = 0; try { d = this.ctx.audio.say(id) || 0; } catch {} if (!(d > .2)) d = this.est(id); this.ctx.ui.subtitle(l.who, l.text, d + .25); this.speak = { who: l.who, t: 0, d }; if (l.who === 'horror' && this.b.phase === 3) this.h3('setSpeech', d); return d; }
  *line(id: string, gap = .35): Beat { yield this.say(id) + gap; }
  cue(name: string) { this.ctx.bus.emit('cine:cue', { name }); }
  // ── actors ──
  boss(p: [number, number, number], yaw: number, s = 1) { this.bpose = { p: new THREE.Vector3(...p), yaw, s, on: true }; this.applyBoss(); this.b.char.springs.reset(); }
  private applyBoss() { const b = this.b, q = this.bpose; b.pos.copy(q.p); b.yaw = q.yaw; const g = b.char.group; g.position.copy(q.p); g.rotation.set(0, q.yaw, 0); g.scale.setScalar(q.s); g.updateMatrixWorld(true); }
  player(p: [number, number, number], yaw: number) { this.pl.place(new THREE.Vector3(...p), yaw); const g = this.pl.char.group; g.position.set(...p); g.rotation.y = yaw; g.updateMatrixWorld(true); this.pl.char.springs.reset(); }
  /** play on a character; the first clip that exists wins. Returns its length */
  play(c: Character, names: string | string[], o: { fade?: number; speed?: number; at?: number; restart?: boolean } = {}) { const n = [names].flat().find(x => c.clips[x]) ?? (c.clips.idle ? 'idle' : null); if (!n) return 1; const d = c.play(n, o); if (o.fade === 0) { c.mixer.update(0); c.group.updateMatrixWorld(true); } return d.dur / (o.speed ?? 1); }
  act(names: string | string[], o?: { fade?: number; speed?: number; at?: number; restart?: boolean }) { return this.play(this.b.char, names, o); }
  pact(names: string | string[], o?: { fade?: number; speed?: number; at?: number; restart?: boolean }) { return this.play(this.pl.char, names, o); }
  freeze() { const a = this.b.char.action; if (a) a.timeScale = 0; }
  mats(c: Character) { return [c.mesh.material, ...c.layers.map(l => l.material)].flat().map((m: any) => m.u).filter(Boolean); }
  /** uDissolve / uFlash on every layer of the current boss */
  dissolve(k: number, color?: THREE.Color) { this.uni.dissolve = k; if (color) this.uni.color = color; } flash(k: number, color?: THREE.Color) { this.uni.flash = k; if (color) this.uni.color = color; }
  private applyUni(c = this.b.char, reset = false) { const u = this.uni; if (this.b.phase === 3) { try { horror('setDissolve')?.(c, reset ? 0 : u.dissolve); if (reset) horror('setGaze')?.(c, 0); } catch {} } for (const m of this.mats(c)) { m.uDissolve.value = reset ? 0 : u.dissolve; if (u.flash > 0 || reset) m.uFlash.value = reset ? 0 : u.flash; if (u.color && !reset) { m.uFlashColor?.value.copy(u.color); m.uDissolveColor?.value.copy(u.color).multiplyScalar(3); } } }
  glasses(v: number) { try { extra('setGlasses')?.(this.b.char, v); } catch {} } tension(v: number) { try { extra('setTension')?.(this.b.char, v); } catch {} } h3(fn: string, v: any) { try { horror(fn)?.(this.b.char, v); } catch {} }
  setPhase(p: Phase) { this.applyUni(this.b.char, true); this.b.char.group.scale.setScalar(1); this.b.setPhase(p); this.b.active = false; this.uni = { flash: 0, dissolve: 0, color: null }; }
  /** head follows a point, at most `max` degrees off the clip */
  look(at: Pt | null, max = 38) { this.gaze.want = at ? 1 : 0; this.gaze.max = max; if (at) { this.gaze.tgt = typeof at === 'function' ? at : o => o.set(at[0], at[1], at[2]); if (this.gaze.w < .02) this.gaze.tgt(this.gaze.p); } }
  /** hand to a model-space point (unscaled rig metres, +Z forward) */
  hand(who: 'boss' | 'player', side: 'L' | 'R', p: [number, number, number] | null, sec = .8, rot: [number, number, number] | null = null, pole: [number, number, number] = [side === 'L' ? .8 : -.8, -.8, -.4]) { const m = who === 'boss' ? this.reach : this.preach, k = 'hand' + side, r = m[k] ??= { w: 0, p: new THREE.Vector3(...(p ?? [0, 1, 0])), rot, pole: new THREE.Vector3(...pole) }, w0 = r.w, p0 = r.p.clone(), p1 = p ? new THREE.Vector3(...p) : p0; if (rot) r.rot = rot; r.pole.set(...pole); this.T.tween(sec, x => { r.w = w0 + ((p ? 1 : 0) - w0) * x; if (w0 > .01) r.p.lerpVectors(p0, p1, x); else r.p.copy(p1); }); }
  private solve(c: Character, m: Record<string, Reach>) { let any = false; for (const k in m) if (m[k].w > .001) any = true; if (!any) return; const g = c.group, p = g.position.clone(), r = g.rotation.y, s = g.scale.x; g.position.set(0, 0, 0); g.rotation.y = 0; g.scale.setScalar(1); g.updateMatrixWorld(true);
    const wb = c === this.b.char ? c.rig.by.weaponR : null, wq = new THREE.Quaternion(), wp = V(); if (wb) wb.matrixWorld.decompose(wp, wq, new THREE.Vector3());
    for (const k in m) { const R = m[k], ch = c.rig.def.ik[k]; if (R.w < .001 || !ch) continue; for (let o: THREE.Object3D | null = c.rig.by[ch.end]; o; o = o === c.rig.by[ch.root] ? null : o.parent) this.own(o); this.own(c.rig.by.weaponR); solveIK(c.rig, ch, R.p, R.pole, R.w); c.rig.by[ch.root].updateMatrixWorld(true); if (R.rot) { const h = c.rig.by[ch.end], q0 = h.quaternion.clone(); setWorldQuat(h, new THREE.Quaternion().setFromEuler(new THREE.Euler(R.rot[0] * RAD, R.rot[1] * RAD, R.rot[2] * RAD))); h.quaternion.slerpQuaternions(q0, h.quaternion.clone(), R.w); h.updateMatrixWorld(true); } }
    if (wb && wb.parent) { wb.position.copy(wb.parent.worldToLocal(wp)); setWorldQuat(wb, wq); }
    g.position.copy(p); g.rotation.y = r; g.scale.setScalar(s); g.updateMatrixWorld(true); }
  // ── light & screen ──
  light(at: Pt | null, i = 0, color: THREE.ColorRepresentation = '#ffb070', range = 14) { this.lt = at ? { at: typeof at === 'function' ? at : o => o.set(at[0], at[1], at[2]), i, c: new THREE.Color(color), r: range } : null; }
  fade(v: number, sec = 0) { this.ctx.fx.screen('fade', v, sec); }
  every(f: (dt: number) => void) { this.sway.push(f); return () => { const i = this.sway.indexOf(f); if (i >= 0) this.sway.splice(i, 1); }; }
  burst(kind: Parameters<Ctx['fx']['burst']>[0], at: Pt, amount = 1, dir?: THREE.Vector3) { const o = V(); typeof at === 'function' ? at(o) : o.set(...at); try { this.ctx.fx.burst(kind, o, dir, amount); } catch {} }
  shatter() { if (!this.shattered) { this.shattered = true; this.ctx.world.shatter(); } }
  // ── frame ──
  private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private f = V(); private d = V(); private ax = V();
  // The mixer skips bones whose key does not change, so whatever we add to a bone must be taken off again before the next frame, or it piles up.
  private held = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion; wp: THREE.Vector3; wq: THREE.Quaternion }>();
  private own(o?: THREE.Object3D) { if (o && !this.held.has(o)) this.held.set(o, { p: o.position.clone(), q: o.quaternion.clone(), wp: V(), wq: new THREE.Quaternion() }); }
  private seal() { for (const [o, h] of this.held) { h.wp.copy(o.position); h.wq.copy(o.quaternion); } }
  private release() { for (const [o, h] of this.held) { if (o.position.equals(h.wp)) o.position.copy(h.p); if (o.quaternion.equals(h.wq)) o.quaternion.copy(h.q); } this.held.clear(); }
  update(dt: number) {
    this.release(); this.P.time.value += dt; if (this.bpose.on) this.applyBoss(); this.T.update(dt); if (!this.T.running) return;
    this.applyUni(); const c = this.b.char, rig = c.rig.by; if (this.hideWeapon && rig.weaponR) rig.weaponR.scale.setScalar(1e-3); const pw = this.pl.char.rig.by.weaponR; if (this.hidePlayerWeapon && pw) pw.scale.setScalar(1e-3);
    if (this.b.phase < 3) for (const n of ['glasses', 'jaw', 'neck', 'head']) this.own(rig[n]); if (this.slip > 0 && rig.glasses && this.b.phase < 3) { rig.glasses.position.y -= .028 * this.slip; rig.glasses.position.z += .012 * this.slip; rig.glasses.rotateX(.3 * this.slip); } this.solve(c, this.reach); this.solve(this.pl.char, this.preach); for (const f of this.sway) f(dt);
    const g = this.gaze; g.w = damp(g.w, g.want, 3, dt); if (g.tgt && g.w > .01 && this.b.phase !== 3) { g.p.lerp(g.tgt(this.d), 1 - Math.exp(-4 * dt)); for (const [n, k] of [['neck', .35], ['head', .75]] as const) { const h = rig[n]; if (!h) continue; h.updateWorldMatrix(true, false); h.matrixWorld.decompose(this.ax, this.q, this.f); this.d.copy(g.p).sub(this.ax).normalize(); this.f.set(0, 0, 1).applyQuaternion(this.q); const a = this.f.angleTo(this.d); if (a < 1e-3) continue; const lim = Math.min(a, g.max * RAD) * k * g.w; this.ax.crossVectors(this.f, this.d).normalize(); this.q2.setFromAxisAngle(this.ax, lim).multiply(this.q); setWorldQuat(h, this.q2); h.updateMatrixWorld(true); } }
    const s = this.speak; s.t += dt; const talking = s.t < s.d - .1 && ((s.who === 'dario' && this.b.phase < 3) || (s.who === 'seraph' && this.b.phase === 2)); const t = s.t; this.jaw = damp(this.jaw, talking ? clamp(.25 + .75 * Math.sin(t * 17.3) * Math.sin(t * 6.1 + 1) + .35 * Math.sin(t * 29), 0, 1) : 0, 22, dt); if (rig.jaw && this.b.phase < 3 && this.jaw > .01) rig.jaw.rotateX(this.jaw * this.jawK * RAD);
    const L = this.P.light; if (this.lt) { this.li = damp(this.li, this.lt.i, 5, dt); this.lt.at(this.d); if (this.li < .02 || L.position.distanceToSquared(this.d) > 25) L.position.copy(this.d); else L.position.lerp(this.d, 1 - Math.exp(-8 * dt)); L.color.lerp(this.lt.c, 1 - Math.exp(-6 * dt)); L.distance = this.lt.r; } else this.li = damp(this.li, 0, 5, dt); L.intensity = this.li < .01 ? 0 : this.li;
    this.seal();
    this.cam.update(dt);
  }
  /** undo every touch. Both watching and skipping end here */
  strike() { this.release(); const c = this.b.char; this.T.clear(); this.sway.length = 0; this.reach = {}; this.preach = {}; this.gaze.w = this.gaze.want = 0; this.gaze.tgt = null; this.speak = { who: '', t: 9, d: 0 }; this.jaw = 0; this.uni = { flash: 0, dissolve: 0, color: null }; this.applyUni(c, true); this.glasses(0); this.tension(0); this.bpose.on = false; c.group.scale.setScalar(1); for (const x of [c, this.pl.char]) x.rig.by.weaponR?.scale.setScalar(1); this.slip = 0; this.jawK = 9; this.hideWeapon = this.hidePlayerWeapon = false; this.lt = null; this.li = 0; this.P.hide(); this.cam.stop(); }
}
export { E };
