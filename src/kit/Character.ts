/** Skinned character runtime: mixer with cross-fades, springs, sockets. */
import * as THREE from 'three';
import { buildRig, bakeClip, type RigDef, type BuiltRig, type ClipSet, type ClipDef } from './rig';
import { Springs } from './springs';
import { charMaterial } from './materials';
export interface CharacterModel { geometry: THREE.BufferGeometry; material?: THREE.Material; /** extra skinned layers (double-sided cloth, glass…) */ layers?: { geometry: THREE.BufferGeometry; material: THREE.Material }[]; setup?: (c: Character) => void }
export class Character {
  rig: BuiltRig; group = new THREE.Group(); mesh: THREE.SkinnedMesh; layers: THREE.SkinnedMesh[] = []; mixer: THREE.AnimationMixer; springs: Springs; clips: Record<string, THREE.AnimationClip> = {}; defs: ClipSet;
  current = ''; action: THREE.AnimationAction | null = null; private acts: Record<string, THREE.AnimationAction> = {}; onUpdate: ((dt: number) => void)[] = []; material: THREE.Material;
  constructor(def: RigDef, model: (rig: BuiltRig) => CharacterModel, clips: ClipSet = {}, fps = 40) {
    this.rig = buildRig(def); const m = model(this.rig); this.defs = clips; for (const n in clips) try { this.clips[n] = bakeClip(this.rig, n, clips[n], fps); } catch (e) { console.error('clip', n, e); }
    this.material = m.material ?? charMaterial(); this.group.add(this.rig.root); const add = (g: THREE.BufferGeometry, mt: THREE.Material) => { const s = new THREE.SkinnedMesh(g, mt); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.group.add(s); s.bind(this.rig.skeleton, new THREE.Matrix4()); return s; };
    this.mesh = add(m.geometry, this.material); this.layers = (m.layers ?? []).map(l => add(l.geometry, l.material)); this.mixer = new THREE.AnimationMixer(this.group); this.springs = new Springs(this.rig); m.setup?.(this); }
  /** Cross-fade to a clip. Always restarts unless it is a loop that is already playing. */
  play(name: string, o: { fade?: number; speed?: number; at?: number; restart?: boolean } = {}): ClipDef { const c = this.clips[name], d = this.defs[name]; if (!c) { console.warn('missing clip', name); return d ?? { dur: .5, keys: [] }; } const f = o.fade ?? .12, prev = this.action; if (this.current === name && d.loop && !o.restart) { prev!.timeScale = o.speed ?? 1; return d; }
    // same clip twice in a row needs a second action to cross-fade with itself
    let key = name; if (prev && prev === this.acts[name]) key = name + '#2'; const a = this.acts[key] ??= this.mixer.clipAction(key === name ? c : Object.assign(c.clone(), { name: key })); a.reset(); a.setLoop(d.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = o.speed ?? 1; a.time = o.at ?? 0; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (prev && prev !== a) { if (f > 0) { a.crossFadeFrom(prev, f, false); } else prev.stop(); } this.action = a; this.current = name; return d; }
  get time() { return this.action?.time ?? 0; }
  update(dt: number) { this.mixer.update(dt); this.group.updateMatrixWorld(true); for (const f of this.onUpdate) f(dt); this.springs.update(dt); const u = (this.material as any).u; if (u) u.uTime.value += dt; }
  /** world position of a bone, optionally offset in bone-local space */
  point(bone: string, out = new THREE.Vector3(), local?: THREE.Vector3) { const b = this.rig.by[bone]; if (local) return b.localToWorld(out.copy(local)); return out.setFromMatrixPosition(b.matrixWorld); }
  attach(bone: string, o: THREE.Object3D) { this.rig.by[bone].add(o); return o; }
}
