/** Frozen after-images of a skinned character: shares geometry, copies the bone matrices once, never re-poses. */
import * as THREE from 'three'; import type { Character } from '../kit/Character'; import { mat } from './glsl';
const VS = /* glsl */`#include <skinning_pars_vertex>
varying vec3 vN,vW,vR; void main(){ vR=position; vec3 transformed=position; vec3 objectNormal=normal; 
#ifdef USE_SKINNING
 mat4 boneMatX=getBoneMatrix(skinIndex.x),boneMatY=getBoneMatrix(skinIndex.y),boneMatZ=getBoneMatrix(skinIndex.z),boneMatW=getBoneMatrix(skinIndex.w); mat4 sm=boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w; vec4 w=sm*bindMatrix*vec4(position,1.); transformed=w.xyz; objectNormal=mat3(sm)*normal;
#endif
 vN=normalize(objectNormal); vW=transformed; gl_Position=projectionMatrix*viewMatrix*vec4(transformed,1.); }`;
const FS = /* glsl */`varying vec3 vN,vW,vR; uniform float uAge; uniform vec3 uCol; void main(){ vec3 v=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(v,normalize(vN))),1.8); float n=fbm(vR.xy*5.+vR.z*3.); if(n<uAge*1.1-.05)discard; float a=1.-uAge; vec3 o=uCol*(f*1.25+.07)*a*a+vec3(3.2,.8,.15)*smoothstep(.09,0.,n-uAge*1.1+.05)*a; gl_FragColor=vec4(o,.22*a*(1.-f)); }`;
export class Ghosts { private list: { mesh: THREE.SkinnedMesh; sk: THREE.Skeleton; t: number; life: number; delay: number; src: THREE.SkinnedMesh; age: { value: number }; col: { value: THREE.Color } }[] = []; private i = 0;
  constructor(private scene: THREE.Scene, private n = 3) {}
  private make(src: THREE.SkinnedMesh) { const sk = new THREE.Skeleton(src.skeleton.bones, src.skeleton.boneInverses); sk.update = () => {}; const age = { value: 0 }, col = { value: new THREE.Color() }; const m = new THREE.SkinnedMesh(src.geometry, mat(VS, FS, { side: THREE.FrontSide }, { uAge: age, uCol: col })); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; this.scene.add(m); return { mesh: m, sk, t: 0, life: 1, delay: 0, src, age, col }; }
  spawn(ch: Character | undefined, life: number, r: number, g: number, b: number, delay = 0) { if (!ch?.mesh?.skeleton) return; let s = this.list[this.i]; if (!s || s.src !== ch.mesh) { if (s) { this.scene.remove(s.mesh); (s.mesh.material as THREE.Material).dispose(); s.sk.dispose(); } s = this.list[this.i] = this.make(ch.mesh); } this.i = (this.i + 1) % this.n; s.t = 0; s.life = life; s.delay = delay; s.col.value.setRGB(r, g, b); if (delay <= 0) this.freeze(s); s.mesh.visible = delay <= 0; }
  private freeze(s: Ghosts['list'][0]) { THREE.Skeleton.prototype.update.call(s.sk); }
  update(dt: number) { for (const s of this.list) { if (!s) continue; if (s.delay > 0) { s.delay -= dt; if (s.delay <= 0) { this.freeze(s); s.mesh.visible = true; } continue; } if (!s.mesh.visible) continue; s.t += dt; s.age.value = s.t / s.life; if (s.t >= s.life) s.mesh.visible = false; } }
}
