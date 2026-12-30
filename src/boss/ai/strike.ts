/** Strike geometry: what part of the boss hurts, sampled from the live pose, tested against the player capsule. */
import * as THREE from 'three'; import type { Character } from '../../kit/Character'; import { moveAt, type ClipDef } from '../../kit/rig';
export interface Strike { bone: string; a: THREE.Vector3; b: THREE.Vector3; r: number; tag: string }
export const seg = (bone: string, a: number[], b: number[], r: number, tag: string): Strike => ({ bone, a: new THREE.Vector3(...a), b: new THREE.Vector3(...b), r, tag });
const v = () => new THREE.Vector3();
const d1 = v(), d2 = v(), rr = v();
/** squared distance between segments p1q1 and p2q2, closest points in c1 c2 */
export function segSeg(p1: THREE.Vector3, q1: THREE.Vector3, p2: THREE.Vector3, q2: THREE.Vector3, c1: THREE.Vector3, c2: THREE.Vector3) {
  d1.subVectors(q1, p1); d2.subVectors(q2, p2); rr.subVectors(p1, p2); const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(rr); let s = 0, t = 0; const cl = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
  if (a < 1e-9) t = e < 1e-9 ? 0 : cl(f / e); else { const c = d1.dot(rr); if (e < 1e-9) s = cl(-c / a); else { const b = d1.dot(d2), den = a * e - b * b; s = den > 1e-9 ? cl((b * f - c * e) / den) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); } } }
  c1.copy(p1).addScaledVector(d1, s); c2.copy(p2).addScaledVector(d2, t); return c1.distanceToSquared(c2);
}
export class Sweeper { now: THREE.Vector3[][]; old: THREE.Vector3[][]; fresh = true; private p = v(); private q = v(); private c1 = v(); private c2 = v();
  constructor(public char: Character, public list: Strike[]) { this.list = list.filter(s => char.rig.by[s.bone]); this.now = this.list.map(() => [v(), v()]); this.old = this.list.map(() => [v(), v()]); }
  sample() { const t = this.old; this.old = this.now; this.now = t; this.list.forEach((s, i) => { const b = this.char.rig.by[s.bone]; this.now[i][0].copy(s.a).applyMatrix4(b.matrixWorld); this.now[i][1].copy(s.b).applyMatrix4(b.matrixWorld); if (this.fresh) { this.old[i][0].copy(this.now[i][0]); this.old[i][1].copy(this.now[i][1]); } }); this.fresh = false; }
  /** did any strike matching tag pass through the capsule since the last sample? contact point → out */
  test(tag: RegExp | null, foot: THREE.Vector3, h: number, r: number, pad: number, out: THREE.Vector3) { const lo = _lo.copy(foot), hi = _hi.copy(foot); lo.y += r; hi.y += h - r;
    for (let i = 0; i < this.list.length; i++) { const s = this.list[i]; if (tag && !tag.test(s.tag)) continue; const n = this.now[i], o = this.old[i], sub = Math.min(8, 1 + Math.ceil(Math.max(n[0].distanceTo(o[0]), n[1].distanceTo(o[1])) / .35));
      for (let k = 1; k <= sub; k++) { this.p.lerpVectors(o[0], n[0], k / sub); this.q.lerpVectors(o[1], n[1], k / sub); const R = s.r + r + pad; if (segSeg(this.p, this.q, lo, hi, this.c1, this.c2) < R * R) { out.copy(this.c1); return true; } } }
    return false; } }
const _lo = v(), _hi = v();
/** Where each hit window lands in model space (travel excluded): lets the AI pick range, lunge length and facing from the animation itself. */
export interface Reach { /** closest and furthest stand-in the blow touches, metres from the root */ near: number; far: number; /** sweet spot */ best: number; /** facing correction so the strike lands on the player */ ang: number; /** z travel of the clip up to contact */ mz: number; /** seconds from window start to contact */ ct: number; /** false: the pose never reaches a standing player, use the sector test */ hits: boolean }
export function profile(c: Character, name: string, def: ClipDef, sw: Sweeper, tagOf: (i: number) => RegExp): Reach[] {
  const out: Reach[] = [], m = { x: 0, z: 0 }; if (!c.clips[name] || !def.hits) return out; const g = c.group, p0 = g.position.clone(), r0 = g.rotation.y; g.position.set(0, 0, 0); g.rotation.y = 0; const a = v(), foot = v(), aimed = AIMED.test(name);
  const pose = (t: number) => { c.play(name, { fade: 0, at: Math.min(def.dur, Math.max(0, t)), restart: true }); c.mixer.update(0); g.updateMatrixWorld(true); sw.sample(); };
  for (let w = 0; w < def.hits.length; w++) { const [h0, h1] = def.hits[w], tag = tagOf(w); const len = h1 - h0, N = Math.max(2, Math.ceil((Math.min(len, .4) + .02) * 60)); let sx = 0, sz = 0, n = 0;
    for (let i = 2; i <= 6; i++) { pose(h0 + len * i / 6); sw.list.forEach((s, j) => { if (tag && !tag.test(s.tag)) return; a.copy(sw.now[j][1]); if (a.y - s.r > 1.9) return; sx += a.x; sz += a.z; n++; }); }
    const ang = n ? Math.atan2(sx, sz) : 0, dir = aimed ? ang : 0;
    // stand-ins at every distance: who gets touched, and when
    const D: number[] = [], first: number[] = []; for (let d = .9; d < 13; d += .25) { D.push(d); first.push(-1); } sw.fresh = true; pose(h0 - 1 / 60);
    for (let i = 0; i <= N; i++) { pose(h0 + i / 60); D.forEach((d, k) => { if (first[k] < 0 && sw.test(tag, foot.set(Math.sin(dir) * d, 0, Math.cos(dir) * d), 1.8, .35, 0, a)) first[k] = i / 60; }); }
    const hit = D.filter((_, k) => first[k] >= 0), near = hit[0] ?? 0, far = hit[hit.length - 1] ?? 0, best = near + (far - near) * (aimed ? .5 : .6); let ct = .02, bd = 99; D.forEach((d, k) => { if (first[k] >= 0 && Math.abs(d - best) < bd) { bd = Math.abs(d - best); ct = Math.min(len, first[k]); } });
    moveAt(def, h0 + ct, m); out.push({ near, far, best, ang: dir, mz: m.z, ct, hits: hit.length > 0 }); }
  g.position.copy(p0); g.rotation.y = r0; g.updateMatrixWorld(true); sw.fresh = true; return out;
}
const AIMED = /slam|century|sycophant/;
