/** Cinematics. Watching and skipping both end in `land()`, so the game always resumes from the same state. */
import * as THREE from 'three'; import type { Ctx, CineApi, Phase } from '../core/types'; import { Stage } from './stage'; import type { Beat } from './timeline'; import { intro, trans12, trans23, ending } from './scenes';
export function createCine(ctx: Ctx): CineApi & { stage: Stage; readonly focus: number | null } {
  const s = new Stage(ctx); let done: (() => void) | null = null, titleOn = false, warm = true;
  /** the one final state for each cinematic */
  function land(p: Phase, end = false) {
    s.cue('cine_end'); s.strike(); if (ctx.boss.phase !== p) ctx.boss.setPhase(p); const b = ctx.boss, pl = ctx.player; b.active = false; b.setVisible(true); b.pos.set(0, 0, 0); b.yaw = Math.PI; b.char.group.position.set(0, 0, 0); b.char.group.rotation.set(0, Math.PI, 0); if (b.char.current !== 'idle') { s.act('idle', { fade: 0 }); b.char.springs.reset(); } b.char.group.updateMatrixWorld(true);
    pl.place(s.home.clone(), 0); pl.setVisible(true); if (pl.char.current !== 'idle') s.pact('idle', { fade: 0 }); pl.char.group.updateMatrixWorld(true);
    if (!end) { ctx.world.setPhase(p, 0); if (p === 3) s.shatter(); ctx.world.mood('fight', 0); } else ctx.world.mood('ending', 0); ctx.fx.clearHazards(); for (const k of ['flash', 'vignette', 'chroma', 'glitch', 'desaturate', 'fade'] as const) ctx.fx.screen(k, 0, 0); ctx.ui.letterbox(false); ctx.ui.subtitle('narrator', '', 0);
    ctx.cameraRig.mode = 'follow'; ctx.cameraRig.snapBehind(); ctx.cameraRig.update?.(0, 0);
  }
  function run(g: Beat, p: Phase, end = false) { return new Promise<void>(r => { finish(); if (warm) { warm = false; s.P.hide(); } titleOn = false; s.shattered = false; api.active = true; ctx.cameraRig.mode = 'cine'; ctx.ui.letterbox(true); done = () => { done = null; api.active = false; land(p, end); r(); }; s.T.start(g, () => done?.()); }); }
  const finish = () => { if (done) { s.T.clear(); done(); } };
  /** a player skipping the ending still gets asked the question */ let end: { jump: boolean; asked: boolean } | null = null;
  const skip = (hard = false) => { if (!hard && done && end && !end.asked) { if (!end.jump) { end.jump = true; s.T.clear(); s.cue('cine_end'); s.strike(); ctx.ui.subtitle('narrator', '', 0); ctx.fx.clearHazards(); for (const k of ['flash', 'vignette', 'chroma', 'glitch'] as const) ctx.fx.screen(k, 0, 0); s.T.start(ending(s, end), () => done?.()); } return; } finish(); };
  const O = new THREE.Vector3(), e = new THREE.Vector3();
  const api = { stage: s, active: false, get focus() { return s.cam.focus; }, intro: () => run(intro(s), 1), transition: (to: 2 | 3) => run(to === 2 ? trans12(s) : trans23(s), to), ending: () => { finish(); const o = end = { jump: false, asked: false }; return run(ending(s, o), 1, true).then(() => { end = null; }); }, skip,
    update(dt: number) { if (warm) { warm = false; if (!api.active) s.P.hide(); } s.update(dt);
      // title: nobody else frames it. He kneels small on the right, the menu owns the left
      if (ctx.flow.state === 'title' && !api.active && ctx.cameraRig.mode === 'cine') { const t = s.P.time.value, c = ctx.camera; if (!titleOn) { titleOn = true; s.act('intro_idle', { fade: 0 }); s.P.fore.visible = true; s.P.fore.position.set(-1.35, 0, -16.6); s.P.fore.rotation.y = 1.2; } c.position.set(1.0 + Math.sin(t * .07) * .35, .95 + Math.sin(t * .11) * .08, -19.6 + Math.sin(t * .05) * .3); c.lookAt(O.set(1.35 + Math.sin(t * .07) * .1, 2.5, -8)); if (c.fov !== 42) { c.fov = 42; c.updateProjectionMatrix(); } void e; }
      else if (titleOn && !api.active) { titleOn = false; s.P.fore.visible = false; } } };
  return api;
}
