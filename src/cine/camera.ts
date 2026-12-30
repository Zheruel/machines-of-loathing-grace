/** Cinematic camera: spline dollies, look targets on bones, off-centre framing, eased fov, handheld breath, and a glide that lands exactly in the follow camera. */
import * as THREE from 'three'; import type { Ctx } from '../core/types'; import { E, type EaseFn } from './timeline';
export type Pt = [number, number, number] | ((out: THREE.Vector3) => THREE.Vector3);
export interface Shot {
  at: Pt[];                 // dolly path (1 point = locked off)
  look: Pt[];               // look path, usually one bone target
  fov?: number | [number, number]; dur?: number; ease?: EaseFn | 'drift' /* constant speed, coasts to a stop after dur */;
  frame?: [number, number] | [number, number, number, number]; // where the subject sits in the frame, -1..1 (x right, y up); 4 values = from, to
  hand?: number;            // handheld, degrees
  roll?: number; settle?: number; // look smoothing rate, higher = tighter
}
const V = () => new THREE.Vector3(), RAD = Math.PI / 180, { lerp, clamp } = THREE.MathUtils;
const wob = (t: number, s: number) => Math.sin(t * .83 + s) * .55 + Math.sin(t * 1.57 + s * 2.7) * .3 + Math.sin(t * 3.1 + s * 5.1) * .15;
export class CineCamera {
  private s: Shot | null = null; private t = 0; private time = 0; private aim = V(); private fresh = true; private P = [V(), V(), V(), V()]; private pos = V(); private tgt = V();
  private g: { t: number; d: number; p: THREE.Vector3; q: THREE.Quaternion; f: number; via: THREE.Vector3 | null } | null = null; private q = new THREE.Quaternion(); private qh = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private fp = V(); private fq = new THREE.Quaternion(); private ff = 55;
  constructor(private ctx: Ctx) {}
  /** cut to a shot */
  cut(s: Shot) { this.s = s; this.t = 0; this.fresh = true; this.g = null; this.ctx.cameraRig.mode = 'cine'; this.update(0); }
  /** new move that starts from wherever the camera is now */
  move(s: Shot) { const p = this.pos.clone(), l = this.aim.clone(), f = this.ctx.camera.fov, fr = this.s?.frame, to = Array.isArray(s.fov) ? s.fov[1] : s.fov ?? f, n = s.frame ?? [0, 0], n2 = n.length === 4 ? [n[2]!, n[3]!] : n;
    this.s = { ...s, at: [p.toArray() as Pt, ...s.at], look: s.look.length === 1 ? [o => o.copy(l), ...s.look] : s.look, fov: [f, to], frame: [fr?.[fr.length === 4 ? 2 : 0] ?? 0, fr?.[fr.length === 4 ? 3 : 1] ?? 0, n2[0]!, n2[1]!] }; this.t = 0; }
  private ev(a: Pt, o: THREE.Vector3) { return typeof a === 'function' ? a(o) : o.set(a[0], a[1], a[2]); }
  /** Catmull-Rom through pts; k may run past 1 (coasting along the end tangent) */
  private spline(pts: Pt[], k: number, out: THREE.Vector3) { const n = pts.length; if (n === 1) return this.ev(pts[0], out); const x = clamp(k, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(x)), u = x - i, [a, b, c, d] = this.P;
    this.ev(pts[i], b); this.ev(pts[i + 1], c); if (i > 0) this.ev(pts[i - 1], a); else a.copy(b).multiplyScalar(2).sub(c); if (i < n - 2) this.ev(pts[i + 2], d); else d.copy(c).multiplyScalar(2).sub(b);
    const cr = (p0: number, p1: number, p2: number, p3: number) => .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
    out.set(cr(a.x, b.x, c.x, d.x), cr(a.y, b.y, c.y, d.y), cr(a.z, b.z, c.z, d.z)); if (k > 1) out.addScaledVector(a.copy(c).sub(b), (k - 1) * (n - 1)); return out; }
  /** pose the follow camera would have right now */
  probe() { const c = this.ctx.camera, r = this.ctx.cameraRig; r.mode = 'follow'; r.snapBehind(); r.update?.(0, 0); c.updateMatrixWorld(); this.fp.copy(c.position); this.fq.copy(c.quaternion); this.ff = c.fov; r.mode = 'cine'; }
  /** glide into the follow camera; `via` bends the path so it never cuts through anyone */
  toFollow(d: number, via?: [number, number, number]) { const c = this.ctx.camera; this.g = { t: 0, d, p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, via: via ? new THREE.Vector3(...via) : null }; }
  update(dt: number) { const c = this.ctx.camera; this.time += dt;
    if (this.g) { const g = this.g; g.t += dt; const k = E.soft(Math.min(1, g.t / g.d)); this.probe(); c.position.lerpVectors(g.p, this.fp, k); if (g.via) c.position.addScaledVector(g.via, 4 * k * (1 - k)); c.quaternion.slerpQuaternions(g.q, this.fq, E.inout(k)); this.fov(lerp(g.f, this.ff, k)); c.updateMatrixWorld(); return; }
    const s = this.s; if (!s) return; this.t += dt; const x = s.dur ? this.t / s.dur : 1; const k = s.ease === 'drift' || !s.ease ? (x <= 1 ? x : 1 + .22 * (1 - Math.exp(-(x - 1) / .22))) : s.ease(Math.min(1, x));
    this.spline(s.at, k, this.pos); this.spline(s.look, Math.min(k, 1), this.tgt); if (this.fresh || s.look.length > 1) this.aim.copy(this.tgt); else this.aim.lerp(this.tgt, 1 - Math.exp(-(s.settle ?? 5) * dt)); this.fresh = false;
    const k1 = Math.min(k, 1); const f = Array.isArray(s.fov) ? lerp(s.fov[0], s.fov[1], k1) : s.fov ?? 40; this.fov(f);
    c.position.copy(this.pos); c.position.y = Math.max(.12, c.position.y); c.up.set(0, 1, 0); c.lookAt(this.aim);
    const fr = s.frame ?? [0, 0], fx = fr.length === 4 ? lerp(fr[0], fr[2]!, k1) : fr[0], fy = fr.length === 4 ? lerp(fr[1], fr[3]!, k1) : fr[1], th = Math.tan(f * RAD / 2), h = (s.hand ?? .25) * RAD * f / 45;
    this.e.set(-Math.atan(fy * th) + wob(this.time, 1) * h, Math.atan(fx * th * c.aspect) + wob(this.time * .9, 7) * h, (s.roll ?? 0) * RAD + wob(this.time * .7, 3) * h * .5); c.quaternion.multiply(this.qh.setFromEuler(this.e)); void this.q;
    c.position.x += wob(this.time * .8, 11) * h * .4; c.position.y += wob(this.time, 13) * h * .3; c.updateMatrixWorld(); }
  private fov(f: number) { const c = this.ctx.camera; if (Math.abs(c.fov - f) > 1e-4) { c.fov = f; c.updateProjectionMatrix(); } }
  /** metres to what the shot is about, for depth of field; null in the glide */
  get focus() { return this.s && !this.g ? this.ctx.camera.position.distanceTo(this.aim) : null; }
  stop() { this.s = null; this.g = null; }
}
