/** Third-person camera: over-the-shoulder follow, lock-on framing that keeps player and threat visible at any threat size, trauma shake. */
import * as THREE from 'three'; import type { Ctx, CameraApi, PlayerApi } from '../core/types'; import type { Input } from './input';
const { clamp, damp, smoothstep, lerp } = THREE.MathUtils, V = () => new THREE.Vector3(), TAU = Math.PI * 2;
export const angDiff = (a: number, b: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a: number, b: number, l: number, dt: number) => a + angDiff(a, b) * (1 - Math.exp(-l * dt));
/** exact 1st-order lag behind a target that moved linearly p0→p1 during dt: no jitter when frame times vary */
const ramp = (x: number, p0: number, p1: number, l: number, dt: number) => { if (dt <= 0) return x; const lag = (p1 - p0) / dt / l; return p1 - lag + (x - p0 + lag) * Math.exp(-l * dt); };
const noise = (t: number, s: number) => Math.sin(t * 37.1 + s) * .5 + Math.sin(t * 61.7 + s * 2.3) * .32 + Math.sin(t * 97.3 + s * 4.1) * .18;
/** per phase: base distance, air above the head that must stay in frame */
const FRAME = { 1: { d: 3.7, up: .45 }, 2: { d: 4.3, up: .7 }, 3: { d: 6.2, up: 1.1 } } as const;
export class FollowCamera implements CameraApi {
  mode: CameraApi['mode'] = 'follow'; yaw = 0; pitch = .2; fovBase = 55;
  private pivot = V(); private last = V(); private T = V(); private T0 = V(); private H = V() /* top of its head, smoothed */; private hp = V(); private exe = 0; private dist = 4.1; private occ = 99; private lockW = 1; private vy = 0; private vp = .1; private offY = 0; private offP = 0; private run = 0; private trauma = 0; private decay = 1.6; private kick = 0; private t = 0; private side = .5;
  private snap = true; private blend = 1; private fromP = V(); private fromQ = new THREE.Quaternion(); private was: CameraApi['mode'] = 'follow'; private shaken = V(); private clean = V(); private cleanQ = new THREE.Quaternion(); private hasShake = false; private C = V(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private Q = new THREE.Quaternion(); private tmp = V(); private lp = V();
  running = false;
  constructor(private ctx: Ctx, private p: PlayerApi, private input: Input) {}
  shake(amount: number, sec = .5) { if (!(amount > 0)) return; this.trauma = Math.min(1, Math.max(this.trauma, amount) + Math.min(this.trauma, amount) * .35); this.decay = Math.max(.5, this.trauma / Math.max(.1, sec)); }
  /** degrees; negative = zoom in */
  punch(f: number) { this.kick = clamp(this.kick + f, -16, 16); }
  snapBehind() { this.snap = true; this.blend = 1; this.yaw = this.p.yaw; this.pitch = .16; this.offY = this.offP = 0; }
  update(_dt: number, raw: number) {
    const cam = this.ctx.camera, inp = this.input; let lx = inp.lookX, ly = inp.lookY; inp.lookX = inp.lookY = 0; if (this.ctx.flow.state === 'paused') return; raw = Math.min(raw, .05); this.t += raw; this.trauma = Math.max(0, this.trauma - this.decay * raw); this.kick = damp(this.kick, 0, 9, raw);
    if (this.hasShake && cam.position.equals(this.shaken)) { cam.position.copy(this.clean); cam.quaternion.copy(this.cleanQ); } this.hasShake = false;
    if (this.mode !== 'follow') { this.was = this.mode; this.applyShake(cam); return; }
    if (this.was !== 'follow') { this.was = 'follow'; if (!this.snap) { this.blend = 0; this.fromP.copy(cam.position); this.fromQ.copy(cam.quaternion); } }
    if (!this.p.control) lx = ly = 0; this.follow(raw, lx, ly);
    this.E.set(-this.vp, this.vy + Math.PI, 0); this.Q.setFromEuler(this.E); cam.position.copy(this.C); cam.quaternion.copy(this.Q);
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + raw / .9); const k = smoothstep(this.blend, 0, 1); cam.position.lerpVectors(this.fromP, this.C, k); cam.quaternion.slerpQuaternions(this.fromQ, this.Q, k); }
    this.run = damp(this.run, this.running ? 1 : 0, 4, raw); const f = this.fovBase + this.run * 5 + this.kick; if (Math.abs(cam.fov - f) > .002) { cam.fov = f; cam.updateProjectionMatrix(); } this.applyShake(cam); }
  private applyShake(cam: THREE.PerspectiveCamera) { const k = this.trauma * this.trauma * this.ctx.settings.shake; if (k < 1e-4) return; this.clean.copy(cam.position); this.cleanQ.copy(cam.quaternion); this.hasShake = true; const t = this.t; cam.position.x += noise(t, 1) * .11 * k; cam.position.y = Math.max(.25, cam.position.y + noise(t, 5) * .11 * k); cam.position.z += noise(t, 9) * .11 * k; this.E.set(noise(t, 2) * .034 * k, noise(t, 6) * .034 * k, noise(t, 11) * .05 * k); cam.quaternion.multiply(this.Q.setFromEuler(this.E)); this.shaken.copy(cam.position); }
  private follow(dt: number, lx: number, ly: number) {
    const { ctx, p } = this, b = ctx.boss, ph = FRAME[(b?.phase ?? 1) as 1 | 2 | 3], snap = this.snap; this.snap = false; const px = p.pos.x, pz = p.pos.z;
    if (snap || this.last.distanceToSquared(p.pos) > 9) { this.pivot.set(px, p.pos.y, pz); this.last.copy(p.pos); }
    this.pivot.x = ramp(this.pivot.x, this.last.x, px, 13, dt); this.pivot.z = ramp(this.pivot.z, this.last.z, pz, 13, dt); this.pivot.y = ramp(this.pivot.y, this.last.y, p.pos.y, 10, dt); this.last.copy(p.pos);
    // threat point, smoothed so swings of the chest never shake the view
    const locked = p.lockOn && !!b; if (b) { b.lockPoint(this.lp); if (!isFinite(this.lp.x + this.lp.y + this.lp.z)) this.lp.copy(b.pos); if (b.phase < 3) this.lp.y = Math.min(this.lp.y, 3.1); /* the dive goes 16 m up: watch the ground, that is where it lands */ if (snap) { this.T.copy(this.lp); this.T0.copy(this.lp); } const l = 9; this.T.x = ramp(this.T.x, this.T0.x, this.lp.x, l, dt); this.T.y = ramp(this.T.y, this.T0.y, this.lp.y, 5, dt); this.T.z = ramp(this.T.z, this.T0.z, this.lp.z, l, dt); this.T0.copy(this.lp);
      this.hp.copy(this.lp).y += .6; for (const s of b.hurt()) if (s.part === 'head') { this.hp.copy(s.pos).y += s.r; break; } if (b.phase < 3) this.hp.y = Math.min(this.hp.y, 4.7); if (snap) this.H.copy(this.hp); else { this.H.x = damp(this.H.x, this.hp.x, 4, dt); this.H.y = damp(this.H.y, this.hp.y, 4, dt); this.H.z = damp(this.H.z, this.hp.z, 4, dt); } }
    this.lockW = snap ? (locked ? 1 : 0) : damp(this.lockW, locked ? 1 : 0, 7, dt); const half = THREE.MathUtils.degToRad(this.fovBase) / 2, aspect = ctx.camera.aspect;
    const dx = this.T.x - this.pivot.x, dz = this.T.z - this.pivot.z, h = Math.hypot(dx, dz); let wantD: number = ph.d; const top = this.H.y + ph.up;
    // Interpret: swing round to a three-quarter view
    this.exe = damp(this.exe, p.state === 'execute' ? 1 : 0, 3.2, dt);
    if (locked) {
      // mouse nudges the view and springs back
      this.offY = clamp(this.offY - lx, -.7, .7); this.offP = clamp(this.offP + ly, -.35, .45); if (!lx && !ly) { this.offY = damp(this.offY, 0, 1.8, dt); this.offP = damp(this.offP, 0, 1.8, dt); }
      const near = smoothstep(h, .5, 2.6), wantY = Math.atan2(dx, dz) + this.offY + this.exe * .75; this.yaw = snap ? wantY : dampAng(this.yaw, wantY, 7.5 * Math.max(near, this.exe), dt);
      const tall = smoothstep(this.T.y, 2.6, 4.2), wantP = lerp(.2 + .13 * (1 - smoothstep(h, 1.5, 5)) /* look over his shoulder in melee */, -.03, tall) + this.offP; this.pitch = snap ? wantP : damp(this.pitch, wantP, 5, dt);
      const along = Math.max(0, (this.H.x - this.pivot.x) * Math.sin(this.yaw) + (this.H.z - this.pivot.z) * Math.cos(this.yaw)), room = half * 1.66; for (let i = 0; i < 12 && wantD < 10.5; i++) { const cy = 1.65 + wantD * Math.sin(this.pitch); if (Math.atan2(top - cy, wantD + along) + Math.atan2(cy - .15, wantD) <= room) break; wantD += .45; }
      if (aspect < 1.5) wantD *= 1.12;
    } else { this.offY = this.offP = 0; this.yaw -= lx; this.pitch = clamp(this.pitch + ly, -.55, 1.15); wantD = ph.d + .2; }
    this.yaw = angDiff(0, this.yaw); this.dist = snap ? wantD : damp(this.dist, wantD, 2.6, dt);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); let D = this.dist;
    // arena wall: stay inside it (the last phase is open sky)
    const R = ctx.world.radius + (b?.phase === 3 ? 5 : 1.6), ax = this.pivot.x, az = this.pivot.z, bb = -(ax * sy + az * cy), cc = ax * ax + az * az - R * R, disc = bb * bb - cc; if (disc > 0) D = Math.min(D, Math.max(1.5, (-bb + Math.sqrt(disc)) / Math.max(cp, .3)));
    // body between player and lens
    let o = 99; const hy = this.pivot.y + 1.55; if (b) for (const s of b.hurt()) { const qx = s.pos.x - ax, qy = s.pos.y - hy, qz = s.pos.z - az, along = -(qx * sy * cp - qy * sp + qz * cy * cp); if (along < .5 || along > D + s.r) continue; const off = Math.sqrt(Math.max(0, qx * qx + qy * qy + qz * qz - along * along)); if (off < s.r + .15) o = Math.min(o, Math.max(b.phase === 3 ? 3.4 : 1.8, along - s.r - .3)); }
    this.occ = snap ? o : o < this.occ ? damp(Math.min(this.occ, D), o, 10, dt) : damp(this.occ, o, 1.2, dt); D = Math.min(D, this.occ);
    const tight = smoothstep(D, 1.4, 3.6); this.side = damp(this.side, lerp(.2, .74, tight), 6, dt);
    const C = this.C.set(ax - sy * cp * D - cy * this.side, hy + .12 + sp * D + (1 - tight) * .35, az - cy * cp * D + sy * this.side); C.y = Math.max(C.y, .35); { const l = Math.hypot(C.x, C.z); if (l > R) { C.x *= R / l; C.z *= R / l; } }
    // view angles: free = along the orbit; locked = aim between the two, player never leaves the frame
    let vy = this.yaw, vp = this.pitch; const w = this.lockW;
    if (w > .001 && b) { const k = .82, tx = lerp(ax, this.T.x, k) - C.x, tz = lerp(az, this.T.z, k) - C.z, ly2 = Math.atan2(tx, tz), th = Math.hypot(this.T.x - C.x, this.T.z - C.z), eT = Math.atan2(top - C.y, Math.max(Math.hypot(this.H.x - C.x, this.H.z - C.z), .5)), eF = Math.atan2(this.pivot.y + .15 - C.y, D), eC = Math.atan2(this.pivot.y + 1.1 - C.y, D); let mid = (eT + eF) / 2; mid = Math.min(mid, eC + half * .82); mid = Math.max(mid, eT - half * .86 > eC + half * .82 ? -9 : Math.min(mid, eT)); if (mid < -8) mid = eC + half * .82; mid = clamp(mid, -.6, .8) - this.offP * .5;
      vy = this.yaw + angDiff(this.yaw, ly2) * w * .72 * smoothstep(th, .8, 3); vp = lerp(this.pitch, -mid, w); }
    if (snap) { this.vy = vy; this.vp = vp; } else { const l = lerp(60, 14, w); this.vy = w < .02 ? vy : dampAng(this.vy, vy, l, dt); this.vp = w < .02 ? vp : damp(this.vp, vp, l, dt); }
  }
}
