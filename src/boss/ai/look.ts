/** Fight-driven look knobs: cracks open as hp falls, lenses blaze on cue, the giant watches and reaches. Cinematics own these while the fight is off. */
import * as THREE from 'three'; import { setGlasses, setTension } from '../art/fx'; import { setAim, setGaze, setHeat, setLook } from '../horror/model'; import type { Boss } from './core';
const eye = new THREE.Vector3(), aim = new THREE.Vector3();
export class Look { private glass = 0; private tension = 0; private gaze = 0; private heat = 0; /** slam target while an aimed attack is winding up */ aiming = false;
  constructor(private b: Boss) {}
  reset() { this.glass = this.tension = this.gaze = this.heat = 0; this.aiming = false; const { bodies } = this.b; for (const p of [1, 2] as const) { setGlasses(bodies[p].char, 0); setTension(bodies[p].char, 0); } try { const h = bodies[3].char; setGaze(h, 0); setHeat(h, 0); setLook(h, null); setAim(h, null); } catch { /* test bodies have no runtime */ } }
  /** follow the player's feet until the strike locks */
  target(on: boolean) { this.aiming = on; if (on) aim.copy(this.b.ctx.player.pos); }
  update(dt: number) { const b = this.b, k = 1 - Math.exp(-dt * 5), a = b.attack, wear = 1 - b.hp / b.maxHp; if (b.phase < 3) { const c = b.char; this.glass += ((a === 'judgement' || b.char.current === 'glasses' ? 1 : a === 'ponder' ? .35 : 0) - this.glass) * k; this.tension += ((b.phase === 1 ? wear : wear * .7) - this.tension) * k * .5; setGlasses(c, this.glass); setTension(c, this.tension); return; }
    this.gaze += ((a === 'gaze' ? 1 : a === 'layoffs' ? .6 : 0) - this.gaze) * k; this.heat += (wear * .5 + (a === 'layoffs' || a === 'century' ? .5 : 0) - this.heat) * k; const p = b.ctx.player.pos; try { setGaze(b.char, this.gaze); setHeat(b.char, this.heat); setLook(b.char, eye.set(p.x, p.y + 1.4, p.z)); setAim(b.char, this.aiming ? aim : null); } catch { /* test bodies */ } } }
