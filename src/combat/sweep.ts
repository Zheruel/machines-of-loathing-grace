/** Swept blade vs hurt spheres. No allocations. */
import * as THREE from 'three'; import type { HurtSphere } from '../core/types';
export type Seg = [THREE.Vector3, THREE.Vector3];
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3();
/** closest point on segment a→b to c, returns distance */
export function closest(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, out: THREE.Vector3) { d.subVectors(b, a); const l = d.lengthSq(); const u = l > 1e-9 ? THREE.MathUtils.clamp(p.subVectors(c, a).dot(d) / l, 0, 1) : 0; return out.copy(a).addScaledVector(d, u).distanceTo(c); }
const cp = new THREE.Vector3();
/** Earliest contact of a blade moving prev→cur. Ties inside a sub-step go to the highest multiplier (weak spots win). `contact` lands on the sphere's skin. */
export function sweep(prev: Seg, cur: Seg, spheres: HurtSphere[], fat: number, contact: THREE.Vector3): HurtSphere | null {
  if (!spheres.length) return null; const travel = Math.max(prev[0].distanceTo(cur[0]), prev[1].distanceTo(cur[1])), n = THREE.MathUtils.clamp(Math.ceil(travel / .12), 1, 24);
  for (let i = 1; i <= n; i++) { const k = i / n; a.lerpVectors(prev[0], cur[0], k); b.lerpVectors(prev[1], cur[1], k); let best: HurtSphere | null = null, bd = 1e9;
    for (const s of spheres) { const dist = closest(a, b, s.pos, cp) - s.r; if (dist > fat) continue; if (!best || s.mult > best.mult || (s.mult === best.mult && dist < bd)) { best = s; bd = dist; contact.copy(cp).sub(s.pos); if (contact.lengthSq() < 1e-6) contact.subVectors(a, s.pos); contact.setLength(s.r * .95).add(s.pos); } }
    if (best) return best; }
  return null; }
/** Horizontal radius of a sphere where it overlaps a standing body [lo,hi]; 0 when it is overhead. */
export function bodyRadius(s: HurtSphere, lo: number, hi: number) { const y = s.pos.y, dy = y > hi ? y - hi : y < lo ? lo - y : 0; return dy >= s.r ? 0 : Math.sqrt(s.r * s.r - dy * dy); }
