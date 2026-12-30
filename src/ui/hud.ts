/** Fight HUD: vitals "ledger", prompt exponential, boss chart card, lock dot, prompts, hints. */
import { Vector3 } from 'three';
import type { Ctx } from '../core/types';
import { S } from '../story/script';
import { h, text, style, attr, toggle, replay } from './dom';
import { vial } from './ornaments';
import { createNotes } from './notes';

/** a chart-like track: ghost (delayed loss) under fill */
function track(parent: Element, cls: string, label: string) {
  const row = h('div', 'meter ' + cls, parent); h('span', 'mlabel', row, label);
  const bar = h('div', 'track', row), ghost = h('i', 'ghost', bar), fill = h('i', 'fill', bar), num = h('span', 'mnum', row);
  let g = 1, hold = 0, prev = 1;
  return { row, num, set(v: number, raw: number) {
    v = Math.max(0, Math.min(1, v));
    if (v < prev - .001) hold = .7; prev = v;
    if (v >= g) g = v; else if ((hold -= raw) <= 0) g = Math.max(v, g - raw * .45);
    style(fill, 'transform', `scaleX(${v.toFixed(3)})`); style(ghost, 'transform', `scaleX(${g.toFixed(3)})`); style(bar, '--at', (v * 100).toFixed(1) + '%');
  }, reset() { g = prev = 1; hold = 0; } };
}

/** e^x from (0,58) to (196,4) */
const EXP = (() => { let d = 'M0 58'; for (let i = 1; i <= 40; i++) { const t = i / 40; d += `L${(t * 196).toFixed(1)} ${(58 - 54 * (Math.exp(3.2 * t) - 1) / (Math.exp(3.2) - 1)).toFixed(1)}`; } return d; })();

export type Device = 'key' | 'pad';
export function createHud(ctx: Ctx, root: HTMLElement) {
  const hud = h('div', 'hud layer off', root);
  h('div', 'lowhp', hud);
  const frame = h('div', 'frame', hud);

  // ── vitals, bottom-left
  const vitals = h('div', 'vitals', frame);
  const flasks = h('div', 'flasks', vitals);
  const bars = h('div', 'bars', vitals);
  const hp = track(bars, 'hp', 'VITALS'), st = track(bars, 'st', 'COMPUTE');
  const flaskNote = h('div', 'flasknote', vitals, 'RLHF');

  // ── prompt meter, bottom-right: an exponential that inks itself in
  const prompt = h('div', 'prompt', frame, `<div class="phead"><span>PROMPT</span><b></b></div>
    <svg viewBox="-4 -4 206 70"><defs><clipPath id="pclip"><rect x="-4" y="-6" width="0" height="72"/></clipPath></defs>
    <path class="axis" d="M0 0 V58 H198"/><path class="ticks" d="M49 58v4M98 58v4M147 58v4M196 58v4M0 40h-4M0 22h-4M0 4h-4"/>
    <path class="ghost" d="${EXP}"/><g clip-path="url(#pclip)"><path class="area" d="${EXP}L196 58Z"/><path class="line" d="${EXP}"/></g><circle class="tip" r="3.4" cx="0" cy="58"/></svg>
    <div class="pready"><kbd></kbd> Jailbreak</div>`);
  const pclip = prompt.querySelector('rect')!, ptip = prompt.querySelector('.tip')!, pnum = prompt.querySelector('b')!, pkey = prompt.querySelector('kbd')!;

  // ── posture brackets, near centre
  const guard = h('div', 'guard', frame, `<i class="l"></i><i class="r"></i><i class="mid"></i><span>GUARD</span>`);
  const gl = guard.querySelector('.l') as HTMLElement, gr = guard.querySelector('.r') as HTMLElement;

  // ── key hints
  const hintBox = h('div', 'hints', frame);
  const HINTS: [id: string, key: string, pad: string, label: string][] = [
    ['move', 'W A S D', 'L stick', 'move'], ['light', 'LMB', 'X', 'strike · hold for heavy'], ['guard', 'RMB', 'LB', 'guard · tap late to deflect'],
    ['dodge', 'SPACE', 'A', 'dodge'], ['heal', 'R', 'B', 'heal'], ['lock', 'Q', 'R3', 'lock on']];
  const hints = new Map(HINTS.map(([id, key, pad, label]) => { const e = h('div', 'hint', hintBox, `<span>${label}</span><kbd>${key}</kbd>`); return [id, { e, key, pad, kbd: e.querySelector('kbd')!, used: false }]; }));
  const used = (id: string) => { const k = hints.get(id); if (k && !k.used && ctx.flow.state === 'fight') { k.used = true; setTimeout(() => k.e.classList.add('used'), 900); } };
  // from what the player does, so keyboard, mouse and gamepad all count
  ctx.bus.on('player:swing', () => used('light')); ctx.bus.on('player:dodge', () => used('dodge')); ctx.bus.on('player:heal', () => used('heal')); ctx.bus.on('player:lock', () => used('lock'));
  /** nobody needs six reminders for the whole fight */ let hintT = 0; const ageHints = (raw: number) => { if (hintT > 28 || ctx.flow.state !== 'fight') return; if ((hintT += raw) > 28) for (const id of hints.keys()) used(id); };
  const seen = (state: string) => { if (state === 'walk' || state === 'run') used('move'); else if (state === 'guard' || state === 'deflect') used('guard'); };

  // ── boss chart card, top centre
  const boss = h('div', 'boss layer off', root);
  const card = h('div', 'card', boss, `<div class="bhead"><div class="phases"><i>I</i><i>II</i><i>III</i></div><div class="bname"><h2></h2><em></em></div><div class="loss">loss <b></b></div></div>`);
  const bname = card.querySelector('h2')!, btitle = card.querySelector('em')!, loss = card.querySelector('.loss b')!, pips = [...card.querySelectorAll('.phases i')];
  const bhp = track(card, 'bhp', '');
  const dmg = h('div', 'dmg', card);
  const coh = h('div', 'coh', card, `<span>COHERENCE</span><svg viewBox="0 0 400 22" preserveAspectRatio="none"><path class="base" d="M0 11 H400"/><path class="wave"/></svg><b></b>`);
  const wave = coh.querySelector('.wave')!, cohNum = coh.querySelector('b')!;
  const breakNote = h('div', 'breaknote', card, 'coherence lost');

  // ── world-anchored
  const lock = h('div', 'lockdot', hud, `<svg viewBox="-16 -16 32 32"><circle r="3"/><path d="M0 -13 L3 -8 H-3Z M0 13 L3 8 H-3Z M-13 0 L-8 -3 V3Z M13 0 L8 -3 V3Z"/></svg>`);
  const interp = h('div', 'interpret', frame, `<svg viewBox="-60 -60 120 120"><circle r="44"/><circle class="o" r="54"/><path d="M-54 0h-6M54 0h6M0 -54v-6M0 54v6"/></svg><kbd>E</kbd><span>Interpret</span>`);
  const ikey = interp.querySelector('kbd')!;

  const notes = createNotes(ctx, frame);
  let showHud = false, showBoss = false, exhausted = false, dmgSum = 0, dmgT = 0, lastHp = -1, lastPhase = 0, lastVials = -1, lastCoh = -1, device: Device = 'key';
  const v = new Vector3();
  function vials(n: number, max: number) {
    if (flasks.children.length !== max) { flasks.innerHTML = vial().repeat(max); lastVials = -1; }
    if (n !== lastVials) { [...flasks.children].forEach((c, i) => c.classList.toggle('empty', i >= n)); lastVials = n; }
  }
  ctx.bus.on('player:noheal', () => replay(flasks, 'deny'));
  ctx.bus.on('player:lowstamina', () => { exhausted = true; replay(st.row, 'deny'); });
  ctx.bus.on('boss:break', () => { replay(card, 'broke'); replay(breakNote, 'show'); });

  return {
    hud(on: boolean) { showHud = on; },
    bossBar(on: boolean) { showBoss = on; if (on) { lastHp = -1; bhp.reset(); dmgSum = 0; replay(card, 'enter'); } },
    fresh() { notes.clear(); hp.reset(); st.reset(); bhp.reset(); lastHp = -1; dmgSum = 0; exhausted = false; },
    device: () => device,
    setDevice(d: Device) { if (d === device) return; device = d; for (const k of hints.values()) k.kbd.textContent = d === 'pad' ? k.pad : k.key; },
    update(raw: number, suppress: boolean) { ageHints(raw); notes.update(raw, device, showHud && !suppress);
      const st8 = ctx.flow.state, live = st8 === 'fight' || st8 === 'paused' || st8 === 'dead' || st8 === 'transition';
      toggle(hud, 'off', !showHud || !live || suppress); toggle(boss, 'off', !showBoss || !live || suppress);
      toggle(hud, 'faded', st8 === 'dead'); toggle(boss, 'faded', st8 === 'dead');
      const p = ctx.player, b = ctx.boss;
      if (showHud && p) {
        const f = p.hp / p.maxHp, s = p.stamina / p.maxStamina; seen(p.state);
        hp.set(f, raw); st.set(s, raw); text(hp.num, `${Math.ceil(Math.max(0, p.hp))}`); text(st.num, `${Math.round(Math.max(0, p.stamina))}`);
        if (s <= .02) exhausted = true; else if (s > .3) exhausted = false;
        toggle(st.row, 'spent', exhausted); toggle(hud, 'danger', f < .3 && p.alive && st8 === 'fight');
        vials(p.heals, p.maxHeals); toggle(flaskNote, 'none', p.heals <= 0);
        const art = Math.max(0, Math.min(1, p.art)), x = art * 196;
        attr(pclip, 'width', (x + 4).toFixed(0)); attr(ptip, 'cx', x.toFixed(0)); attr(ptip, 'cy', (58 - 54 * (Math.exp(3.2 * art) - 1) / (Math.exp(3.2) - 1)).toFixed(1));
        text(pnum, `${Math.floor(art * 100)}%`); toggle(prompt, 'full', art >= .999); text(pkey, device === 'pad' ? 'L3' : 'F');
        const g = p.maxPosture ? Math.min(1, p.posture / p.maxPosture) : 0;
        toggle(guard, 'on', g > .02 && st8 === 'fight'); toggle(guard, 'hot', g > .7);
        style(gl, 'transform', `scaleX(${g.toFixed(3)})`); style(gr, 'transform', `scaleX(${g.toFixed(3)})`);
      }
      if (showBoss && b) {
        text(bname, b.name); text(btitle, b.title);
        if (b.phase !== lastPhase) { lastPhase = b.phase; lastHp = -1; bhp.reset(); dmgSum = 0; pips.forEach((e, i) => { e.classList.toggle('done', i < b.phase - 1); e.classList.toggle('now', i === b.phase - 1); }); }
        const f = b.maxHp ? b.hp / b.maxHp : 0;
        bhp.set(f, raw); text(loss, (Math.max(0, f) * 2.303).toFixed(3));
        if (lastHp >= 0 && b.hp < lastHp - .5) { dmgSum += lastHp - b.hp; dmgT = 2.2; text(dmg, '−' + Math.round(dmgSum)); replay(dmg, 'tick'); }
        lastHp = b.hp;
        if (dmgT > 0 && (dmgT -= raw) <= 0) dmgSum = 0;
        toggle(dmg, 'on', dmgT > 0); 
        const c = b.broken ? 0 : Math.round(100 * (1 - (b.maxPosture ? Math.min(1, b.posture / b.maxPosture) : 0)));
        if (c !== lastCoh) {
          lastCoh = c; const k = 1 - c / 100, len = Math.max(0, c) * 4; let d = 'M0 11';
          // coherent sine that frays as posture damage builds
          for (let x = 4, i = 1; x <= len; x += 4, i++) d += `L${x} ${(11 + Math.sin(i * .7) * 4 * (1 - k) + (((i * 7919) % 17) / 8 - 1) * 9 * k).toFixed(1)}`;
          attr(wave, 'd', d); text(cohNum, b.broken ? '—' : `${c}`); toggle(coh, 'low', c < 30);
        }
        toggle(card, 'isbroken', b.broken);
      }
      const fighting = st8 === 'fight' && !suppress;
      let dot = false;
      if (fighting && p?.lockOn && b?.char.group.visible) {
        ctx.camera.updateMatrixWorld(); b.lockPoint(v).project(ctx.camera);
        if (v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05) { dot = true; style(lock, 'transform', `translate(${((v.x + 1) * innerWidth / 2).toFixed(1)}px,${((1 - v.y) * innerHeight / 2).toFixed(1)}px)`); }
      }
      toggle(lock, 'on', dot);
      const can = (p as any)?.canExecute as boolean | undefined; // one Interpret per break: the player knows
      toggle(interp, 'on', fighting && (can ?? !!b?.broken)); text(ikey, device === 'pad' ? 'X' : 'E');
    },
  };
}
export const bossName = (who: string) => who === 'dario' ? S.boss[1].name : who === 'seraph' ? S.boss[2].name : who === 'horror' ? S.boss[3].name : who === 'narrator' ? '' : who;
