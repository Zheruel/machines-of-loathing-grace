/** Spring-bone chains (cloth, hair, cables, tentacles). Call update(dt) AFTER mixer.update and any runtime IK. */
import * as THREE from 'three';
import type { BuiltRig } from './rig';
export interface ChainOpts { stiffness?: number /* pull to rest/animated pose, 0..1 per 60Hz */; drag?: number; gravity?: number; radius?: number; wind?: number }
export interface Collider { bone: string; a: THREE.Vector3; b: THREE.Vector3; r: number } // a,b in bone-local space
interface J { b: THREE.Bone; len: number; axis: THREE.Vector3; cur: THREE.Vector3; prev: THREE.Vector3; o: Required<ChainOpts>; d: number; /** animated pose vs. our last output: the mixer skips bones whose track value did not change */ base: THREE.Quaternion; out: THREE.Quaternion }
export class Springs {
  private js: J[] = []; colliders: Collider[] = []; wind = new THREE.Vector3(); floorY: number | null = 0.02; private t = 0; private first = true; private acc = 0;
  constructor(private rig: BuiltRig) {}
  /** names ordered root→tip. */
  chain(names: string[], o: ChainOpts = {}) { const O = { stiffness: .06, drag: .12, gravity: 6, radius: .03, wind: 1, ...o }; names.forEach((n, i) => { const b = this.rig.by[n], nx = names[i + 1]; const tail = nx ? this.rig.rest[nx].clone().sub(this.rig.rest[n]) : i ? this.rig.rest[n].clone().sub(this.rig.rest[names[i - 1]]) : new THREE.Vector3(0, -.1, 0); this.js.push({ b, len: tail.length(), axis: tail.normalize(), cur: new THREE.Vector3(), prev: new THREE.Vector3(), o: O, d: i / names.length, base: b.quaternion.clone(), out: new THREE.Quaternion(9, 9, 9, 9) }); }); return this; }
  /** capsule between two bones' rest positions, attached to the first */
  collide(bone: string, to: string, r: number) { this.colliders.push({ bone, a: new THREE.Vector3(), b: this.rig.rest[to].clone().sub(this.rig.rest[bone]), r }); return this; }
  reset() { this.first = true; }
  update(dt: number) { if (dt <= 0) return; this.acc = Math.min(this.acc + dt, 1 / 20); const h = 1 / 60; let steps = 0; while (this.acc >= h - 1e-5) { this.acc -= h; steps++; } this.step(steps || 0); }
  private step(n: number) {
    const wq = new THREE.Quaternion(), pq = new THREE.Quaternion(), w = new THREE.Vector3(), tgt = new THREE.Vector3(), nx = new THREE.Vector3(), s = new THREE.Vector3(); this.rig.root.updateWorldMatrix(true, true);
    const sc = this.rig.root.getWorldScale(s).x, C = this.colliders.map(c => { const m = this.rig.by[c.bone].matrixWorld; return { a: c.a.clone().applyMatrix4(m), b: c.b.clone().applyMatrix4(m), r: c.r * sc }; });
    for (const j of this.js) { const b = j.b; if (b.quaternion.equals(j.out)) b.quaternion.copy(j.base); else j.base.copy(b.quaternion); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent!.matrixWorld, b.matrix); w.setFromMatrixPosition(b.matrixWorld); b.parent!.getWorldQuaternion(pq); wq.copy(pq).multiply(b.quaternion); tgt.copy(j.axis).applyQuaternion(wq); const L = j.len * sc;
      if (this.first || j.cur.distanceToSquared(w) > 25 * sc * sc) { j.cur.copy(w).addScaledVector(tgt, L); j.prev.copy(j.cur); }
      for (let i = 0; i < n; i++) { const h = 1 / 60; if (j === this.js[0]) this.t += h; nx.copy(j.cur).sub(j.prev).multiplyScalar(1 - j.o.drag).add(j.cur); nx.y -= j.o.gravity * sc * h * h; const g = (Math.sin(this.t * 2.3 + w.x * 2 + j.d * 3) * .5 + .7) * j.o.wind * h * h; nx.addScaledVector(this.wind, g);
        s.copy(w).addScaledVector(tgt, L); nx.lerp(s, j.o.stiffness);
        for (const c of C) { const abx = c.b.x - c.a.x, aby = c.b.y - c.a.y, abz = c.b.z - c.a.z, l2 = abx * abx + aby * aby + abz * abz; let u = l2 ? ((nx.x - c.a.x) * abx + (nx.y - c.a.y) * aby + (nx.z - c.a.z) * abz) / l2 : 0; u = Math.min(1, Math.max(0, u)); const cx = c.a.x + abx * u, cy = c.a.y + aby * u, cz = c.a.z + abz * u; let dx = nx.x - cx, dy = nx.y - cy, dz = nx.z - cz; const R = c.r + j.o.radius * sc, d = Math.hypot(dx, dy, dz) || 1e-5; if (d < R) nx.set(cx + dx / d * R, cy + dy / d * R, cz + dz / d * R); }
        if (this.floorY !== null && nx.y < this.floorY) nx.y = this.floorY; nx.sub(w).setLength(L).add(w); j.prev.copy(j.cur); j.cur.copy(nx); }
      s.copy(j.cur).sub(w).normalize(); const dq = new THREE.Quaternion().setFromUnitVectors(tgt, s); wq.premultiply(dq); b.quaternion.copy(pq.invert().multiply(wq)); j.out.copy(b.quaternion); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent!.matrixWorld, b.matrix); }
    this.first = false; }
}
