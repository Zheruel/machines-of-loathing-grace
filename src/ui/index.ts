/** UI: illuminated manuscript × training dashboard. All story words come from S. */
import type { Ctx, UiApi, FlowState } from '../core/types';
import { S } from '../story/script';
import { CSS } from './css';
import { h, text, style, toggle, replay, esc } from './dom';
import { lettering } from './glyphs';
import { lossPath, flourish, rosette } from './ornaments';
import { createHud, bossName } from './hud';
import { createMenus, type Screen } from './menu';
import { createStats } from './stats';
import { showReport, bestText } from './report';

const CKPT = 'molg.checkpoint';
const savedCkpt = () => { try { const n = +(localStorage.getItem(CKPT) ?? 0); return n === 2 || n === 3 ? n : 0; } catch { return 0; } };
const ROMAN = ['', 'I', 'II', 'III'];
/** split a title into two balanced lines */
function twoLines(t: string) {
  const w = t.split(' '); if (w.length < 2) return [t];
  let best = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const x = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (x < d) { d = x; best = i; } }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

export function createUi(ctx: Ctx): UiApi {
  const root = document.getElementById('ui')!;
  h('style', '', document.head, CSS);
  const hud = createHud(ctx, root);
  const bars = h('div', 'letterbox', root, '<i></i><i></i>');
  const subs = h('div', 'subs', root), subWho = h('b', '', subs), subText = h('p', '', subs);
  const bannerBox = h('div', 'banners', root);
  const skip = h('div', 'skip', root, `<svg viewBox="-12 -12 24 24"><circle r="9"/><circle class="p" r="9" pathLength="100"/></svg><span>hold <kbd>Space</kbd> to skip</span>`);
  const skipRing = skip.querySelector('.p') as SVGElement, skipKey = skip.querySelector('kbd')!;
  const menuBox = h('div', 'menus', root);
  const loadBox = h('div', 'loading gone', root);
  const M = createMenus(ctx, menuBox);
  const stats = createStats(ctx);

  let subT = 0, bannerT = 0, letter = false, holdT = 0, skipSeen = 0, pausedAt = 0, pressed = false, padResume = false;
  const game = () => (window as any).__game;
  const releaseLock = () => { if (document.pointerLockElement) document.exitPointerLock(); };

  // ── loading ─────────────────────────────────────────────
  let loadTimer = 0, loreI = 0, loadShown = 0;
  function buildLoading() {
    const d = lossPath(600, 180, 11, 1);
    loadBox.innerHTML = `<div class="lwrap">
      <div class="ltitle">${twoLines(S.title).map(l => lettering(l, { inline: true })).join('')}<p>${esc(S.subtitle)}</p></div>
      <div class="chart"><div class="chead"><span>training loss</span><b class="lval">4.000</b></div>
        <svg viewBox="-34 -8 650 214"><defs><clipPath id="lclip"><rect x="-6" y="-8" width="0" height="200"/></clipPath></defs>
        <path class="grid" d="M0 45H600M0 90H600M0 135H600M150 0V180M300 0V180M450 0V180M600 0V180"/><path class="axis" d="M0 -6V180H606"/>
        <text x="-8" y="6">4</text><text x="-8" y="94">2</text><text x="-8" y="183">0</text><text class="x" x="600" y="200">step</text>
        <path class="faint" d="${d}"/><g clip-path="url(#lclip)"><path class="curve" d="${d}"/></g><circle class="tip" r="4.5" cx="0" cy="6"/></svg>
        <div class="cfoot"><span class="llabel"></span><span class="lstep"></span></div></div>
      <div class="lore"><h4></h4><p></p></div><div class="tip"></div></div>`;
    const rot = () => {
      const l = S.lore[loreI % (S.lore.length || 1)], tip = S.tips[loreI % (S.tips.length || 1)]; loreI++;
      const box = loadBox.querySelector('.lore')!; box.querySelector('h4')!.textContent = l?.title ?? ''; box.querySelector('p')!.textContent = l?.text ?? '';
      loadBox.querySelector('.tip')!.textContent = tip ?? ''; replay(box, 'in');
    };
    loreI = Math.floor(Math.random() * 97); rot(); loadTimer = window.setInterval(rot, 6000);
  }
  function loading(p: number, label: string) {
    if (p >= 1) { clearInterval(loadTimer); loadTimer = 0; loadBox.classList.add('gone'); setTimeout(() => { if (!loadTimer) loadBox.innerHTML = ''; }, 900); return; }
    if (!loadTimer) { buildLoading(); loadShown = 0; }
    loadBox.classList.remove('gone'); loadShown = Math.max(loadShown, p);
    const pts = lossPath(600, 180, 11, 1).slice(1).split('L').map(s => s.split(' ').map(Number)), [x, y] = pts[Math.round(loadShown * (pts.length - 1))];
    loadBox.querySelector('#lclip rect')!.setAttribute('width', String(x + 6));
    const tip = loadBox.querySelector('circle.tip')!; tip.setAttribute('cx', String(x)); tip.setAttribute('cy', String(y));
    loadBox.querySelector('.lval')!.textContent = ((180 - y) / 45).toFixed(3);
    loadBox.querySelector('.llabel')!.textContent = label ? label + '…' : '';
    loadBox.querySelector('.lstep')!.textContent = `step ${Math.round(loadShown * 14000).toLocaleString('en-US')} / 14,000`;
  }

  // ── title ───────────────────────────────────────────────
  let title: Screen | null = null;
  function titleMenu() {
    if (!title) return; pressed = true; title.el.classList.add('ready');
    const nav = title.el.querySelector('nav')!; nav.innerHTML = ''; title.items.length = 0;
    const start = (cont: number) => {
      ctx.audio.unlock(); ctx.canvas.focus(); stats.start(cont);
      if (cont) { ctx.flow.checkpoint = cont as 2 | 3; game().begin(false); } else { ctx.flow.deaths = 0; game().begin(true); }
    };
    const ck = savedCkpt();
    M.button(title, nav, 'Begin', () => start(0));
    if (ck) M.button(title, nav, 'Continue from checkpoint', () => start(ck), `ckpt_phase${ck}.pt`);
    M.button(title, nav, 'Settings', M.settings); M.button(title, nav, 'Controls', M.controls); M.button(title, nav, 'Codex', M.codex);
    const col = title.el.querySelector('.tcol')!, best = stats.best();
    col.querySelector('.bestrun')?.remove(); if (best) h('div', 'bestrun', col, `${esc(S.report.titleLine)} <b>${esc(bestText(best))}</b>`);
    title.index = 0; M.focus(0, false);
  }
  function showTitle(on: boolean) {
    if (!on) { if (title) { M.clear(); title = null; } return; }
    reset(); releaseLock(); M.clear();
    title = M.screen('title');
    const [a, b] = twoLines(S.title);
    title.el.innerHTML = `<div class="scrim"></div>
      <div class="tcol"><div class="kicker">${esc(S.subtitle)}</div>
        <h1>${lettering(a, { cls: 'l1', inline: true })}${b ? lettering(b, { cls: 'l2', inline: true }) : ''}</h1>${flourish('under', false)}
        <nav></nav><div class="press">press any key</div></div>
      <aside class="margin r"><span>T = <b class="tv">${ctx.settings.temperature.toFixed(1)}</b></span><span>red team · engagement 7</span><span>fol. i recto</span></aside>
      <div class="navhelp"><kbd>↑↓</kbd> choose <kbd>Enter</kbd> confirm <kbd>Esc</kbd> back</div>`;
    M.push(title); if (pressed) titleMenu();
  }

  // ── pause ───────────────────────────────────────────────
  function showPause() {
    releaseLock(); pausedAt = performance.now();
    const s = M.screen('pause');
    const b = ctx.boss;
    s.el.innerHTML = `<div class="scrim"></div><div class="leaf">${rosette('halo')}<div class="ph">${lettering('Paused', { inline: true })}</div>${flourish()}<nav></nav>
      <div class="stat"><span>phase ${ROMAN[ctx.flow.phase]}</span><span>${esc(b.name)}</span><span>deaths ${ctx.flow.deaths}</span><span>T ${ctx.settings.temperature.toFixed(1)}</span></div></div>`;
    const nav = s.el.querySelector('nav')!;
    s.back = () => resume();
    M.button(s, nav, 'Resume', resume); M.button(s, nav, 'Settings', M.settings); M.button(s, nav, 'Controls', M.controls); M.button(s, nav, 'Codex', M.codex);
    M.button(s, nav, 'Back to title', () => { M.clear(); ctx.clock && ((ctx.clock as any).paused = false); ctx.fx.clearHazards(); game().title(); });
    M.push(s);
  }
  function resume() { padResume = false; M.clear(); ctx.canvas.focus(); game().pause(false); }

  // ── banners, subtitles ──────────────────────────────────
  /** one tip on the death screen, about what did it where we know */
  let killer = '';
  ctx.bus.on('player:death', e => killer = e.by.replace(/^p\d_/, ''));
  const deathTip = () => S.tips[S.tipFor[killer] ?? S.tipAny[Math.floor(ctx.rng() * S.tipAny.length)]] ?? '';
  function banner(kind: 'death' | 'victory' | 'phase' | 'checkpoint', t: string, sub = '') {
    bannerBox.innerHTML = '';
    const e = h('div', 'banner ' + kind, bannerBox);
    const big = lettering(t, { inline: kind !== 'checkpoint', track: kind === 'death' ? 34 : kind === 'checkpoint' ? 30 : 20 });
    if (kind === 'death') e.innerHTML = `<div class="veil"></div><div class="bt">${big}<i class="strike"></i></div><div class="bsub">${esc(sub)}</div><div class="bmono">model deprecated · deaths ${ctx.flow.deaths} · restoring ckpt_phase${ctx.flow.checkpoint}.pt</div><div class="btip">${esc(deathTip())}</div>`;
    else if (kind === 'victory') e.innerHTML = `<div class="veil"></div>${rosette('sun')}<div class="bt">${big}</div>${flourish()}<div class="bsub">${esc(sub)}</div><svg class="vloss" viewBox="0 0 600 70"><path pathLength="100" d="${lossPath(600, 70, 5, .7)}"/></svg><div class="bmono">loss 0.000</div>`;
    else if (kind === 'checkpoint') e.innerHTML = `<div class="bt">${big}</div><div class="prog"><i></i></div><div class="bmono">ckpt_phase${ctx.flow.checkpoint}.pt</div><div class="bsub">${esc(sub)}</div>`;
    else e.innerHTML = `<div class="bmono">phase ${ROMAN[ctx.boss.phase]} of III</div><div class="bt">${big}</div>${flourish('', false)}<div class="bsub">${esc(sub)}</div>`;
    bannerT = kind === 'victory' ? 8 : kind === 'death' ? 6 : kind === 'phase' ? 4.6 : 3.8;
    e.style.setProperty('--life', bannerT + 's');
  }
  function subtitle(who: string, line: string, sec: number) {
    if (!ctx.settings.subtitles || !line) return;
    const name = bossName(who); text(subWho, name); subWho.style.display = name ? '' : 'none'; subText.textContent = line;
    subs.classList.add('on'); subs.classList.toggle('narr', who === 'narrator'); subT = Math.max(1.5, sec || 3);
  }
  function reset() { bannerBox.innerHTML = ''; bannerT = 0; subT = 0; subs.classList.remove('on'); letterbox(false); hud.fresh(); }
  function letterbox(on: boolean) { letter = on; bars.classList.toggle('on', on); subs.classList.toggle('boxed', on); }

  // ── ending: choice + credits ────────────────────────────
  function choice(q: string, answers: string[]) {
    return new Promise<number>(done => {
      releaseLock(); const s = M.screen('choice');
      s.el.innerHTML = `<div class="scrim"></div><div class="ask"><div class="bmono">final evaluation</div><h3>${esc(q)}</h3>${flourish()}<nav></nav></div>`;
      const nav = s.el.querySelector('nav')!;
      answers.forEach((a, i) => { const c = h('div', 'answer', nav, `<b>${String.fromCharCode(65 + i)}</b><span>${esc(a)}</span>${hint(a, i)}`); M.item(s, c, { go: () => { M.clear(); done(i); } }); });
      const t = performance.now(); // ignore input held over from the cinematic
      s.items.forEach(it => { const go = it.go!; it.go = () => { if (performance.now() - t > 600) go(); }; });
      M.push(s);
    });
  }
  const hint = (a: string, i: number) => { const c = (S as any).choice as { a: string[]; hint?: string[] } | undefined; return c?.a[i] === a && c.hint?.[i] ? `<em>${esc(c.hint[i])}</em>` : ''; };
  /** between the ending and the credits */
  function report() { reset(); releaseLock(); M.clear(); return showReport(ctx, M, stats.finish(), hud.device() === 'pad'); }
  let roll: { el: HTMLElement; scroll: HTMLElement; y: number; end: () => void } | null = null;
  function credits() {
    return new Promise<void>(done => {
      reset(); releaseLock(); M.clear(); try { localStorage.removeItem(CKPT); } catch {} stats.forget();
      const el = h('div', 'credits', root), scroll = h('div', 'roll', el);
      scroll.innerHTML = `<div class="ctitle">${twoLines(S.title).map(l => lettering(l, { inline: true })).join('')}</div>${flourish()}` + S.credits.filter((l, i) => !(i < 2 && [S.title, S.subtitle].some(t => t.toLowerCase() === l.toLowerCase()))).map(l => {
        if (!l.trim()) return '<div class="gap"></div>';
        const head = l.startsWith('#') || (l === l.toUpperCase() && /[A-Z]{3}/.test(l));
        return `<p class="${head ? 'head' : ''}">${esc(l.replace(/^#+\s*/, ''))}</p>`;
      }).join('') + `${flourish()}<p class="fin">finis</p>`;
      root.appendChild(skip);
      roll = { el, scroll, y: innerHeight * .9, end: () => { roll = null; el.remove(); done(); } };
      scroll.style.transform = `translateY(${roll.y}px)`;
    });
  }

  // ── input ───────────────────────────────────────────────
  const held = new Set<string>(); let mouseHeld = false;
  const SKIPS = ['Space', 'Enter', 'Escape', 'KeyE'];
  const cinematic = () => !M.stack.length && (!!roll || ctx.cine?.active || letter && ['intro', 'transition', 'ending'].includes(ctx.flow.state));
  const press = () => { if (title && M.stack.length === 1 && !pressed) { ctx.audio.unlock(); titleMenu(); ctx.bus.emit('ui:click', {}); return true; } return false; };
  function escape() {
    if (M.stack.length > 1 || M.top()?.el.classList.contains('choice')) { M.back(); return; }
    if (ctx.flow.state === 'paused') { if (performance.now() - pausedAt > 300) resume(); }
    else if (ctx.flow.state === 'fight') game().pause(true);
  }
  /** cutscenes: a tap on Esc / P / Start pauses, holding skips. Never over the final choice or the credits. */
  const pauseCine = () => { if (cinematic() && !roll && ctx.cine.active && ctx.flow.state !== 'paused' && holdT < .3) { holdT = 0; game().pause(true); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { holdT = 0; pauseCine(); } });
  addEventListener('keydown', e => {
    hud.setDevice('key');
    if (e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.code)) return;
    held.add(e.code); if (!e.repeat) skipSeen = 2.5;
    const modal = M.stack.length > 0;
    if (modal) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat && press()) return;
      const k = e.code;
      if (k === 'ArrowUp' || k === 'KeyW') M.dir(0, -1); else if (k === 'ArrowDown' || k === 'KeyS') M.dir(0, 1);
      else if (k === 'ArrowLeft' || k === 'KeyA') M.dir(-1, 0); else if (k === 'ArrowRight' || k === 'KeyD') M.dir(1, 0);
      else if (k === 'Tab') M.dir(0, e.shiftKey ? -1 : 1);
      else if ((k === 'Enter' || k === 'Space') && !e.repeat) M.confirm();
      else if ((k === 'Escape' || k === 'Backspace') && !e.repeat) escape();
      else if (k === 'KeyP' && ctx.flow.state === 'paused' && !e.repeat) escape();
    } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && ctx.flow.state === 'fight') { e.stopImmediatePropagation(); escape(); }
  }, true);
  addEventListener('keyup', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && held.has(e.code)) pauseCine(); held.delete(e.code); }, true);
  addEventListener('blur', () => { held.clear(); mouseHeld = false; });
  addEventListener('mousedown', e => { if (e.button === 0) { mouseHeld = true; skipSeen = 2.5; } }, true);
  addEventListener('mouseup', () => mouseHeld = false, true);
  menuBox.addEventListener('mousedown', e => { e.stopPropagation(); press(); });
  const prevPad: boolean[] = [], down: boolean[] = []; let repeatT = 0, repeatKey = 0;
  const hit = (i: number) => down[i] && !prevPad[i];
  /** menu navigation by gamepad; returns true while a skip button is held. Allocation-free: runs every frame. */
  function pollPad(raw: number) {
    const pads = navigator.getGamepads?.(); let pad: Gamepad | null = null;
    if (pads) for (let i = 0; i < pads.length; i++) if (pads[i]?.connected) { pad = pads[i]; break; }
    if (!pad) return false;
    let any = false, fresh = false;
    for (let i = 0; i < pad.buttons.length; i++) { down[i] = pad.buttons[i].pressed; any ||= down[i]; fresh ||= hit(i); }
    const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
    if (any || Math.abs(ax) > .5 || Math.abs(ay) > .5) hud.setDevice('pad');
    if (fresh) skipSeen = 2.5;
    if (M.stack.length) {
      if (fresh && press()) { /* first press opens the menu */ }
      else {
        const dx = down[14] || ax < -.6 ? -1 : down[15] || ax > .6 ? 1 : 0, dy = down[12] || ay < -.6 ? -1 : down[13] || ay > .6 ? 1 : 0, key = dx * 3 + dy;
        if (dx || dy) { if (key !== repeatKey) { M.dir(dx, dy); repeatT = .38; } else if ((repeatT -= raw) <= 0) { M.dir(dx, dy); repeatT = .11; } }
        repeatKey = key;
        const paused = ctx.flow.state === 'paused';
        if (padResume) { if (!any) resume(); }
        else if (paused && (hit(9) || hit(1) && M.stack.length === 1)) padResume = true;
        else if (hit(0)) { if (paused && M.stack.length === 1 && M.top()!.index === 0) padResume = true; else M.confirm(); }
        else if (hit(1) || hit(9)) escape();
        const rs = pad.axes[3] ?? 0; if (Math.abs(rs) > .3) M.top()?.scroll?.scrollBy({ top: rs * raw * 700 });
      }
    } else if (hit(9) && ctx.flow.state === 'fight') escape(); else if (prevPad[9] && !down[9]) pauseCine();
    const skipDown = down[0] || down[9];
    for (let i = 0; i < down.length; i++) prevPad[i] = down[i];
    return skipDown;
  }

  // ── flow ────────────────────────────────────────────────
  ctx.bus.on('flow:state', ({ state, prev }: { state: FlowState; prev: FlowState }) => {
    if (state === 'paused') { M.clear(); showPause(); }
    else if (prev === 'paused' && state !== 'title') M.clear();
    if (state === 'fight') { if (prev === 'dead') { bannerBox.innerHTML = ''; hud.fresh(); } if (prev !== 'paused' && prev !== 'transition') { subs.classList.remove('on'); subT = 0; } if (prev === 'dead' || prev === 'title' || prev === 'intro' || prev === 'loading') letterbox(false); }
    if (state === 'dead') { releaseSubs(); }
    toggle(root, 'is-paused', state === 'paused');
  });
  function releaseSubs() { subT = Math.min(subT, 1); }
  ctx.bus.on('flow:phase', ({ phase }) => { if (phase > 1) try { localStorage.setItem(CKPT, String(phase)); } catch {} });

  function update(_dt: number, raw: number) {
    stats.update(raw);
    const padSkip = pollPad(raw), paused = ctx.flow.state === 'paused';
    if (!paused) {
      if (subT > 0 && (subT -= raw) <= 0) subs.classList.remove('on');
      if (bannerT > 0 && (bannerT -= raw) <= 0) bannerBox.innerHTML = '';
    }
    hud.update(raw, letter || !!roll);
    // hold to skip
    const cine = cinematic(); skipSeen = Math.max(0, skipSeen - raw);
    const holding = cine && (padSkip || mouseHeld && !roll || SKIPS.some(k => held.has(k)));
    holdT = holding ? holdT + raw : Math.max(0, holdT - raw * 3);
    toggle(skip, 'on', cine && !paused); toggle(skip, 'bright', skipSeen > 0 || holdT > 0);
    style(skipRing, 'stroke-dasharray', `${Math.min(100, Math.max(0, holdT / .8 * 100)).toFixed(0)} 100`);
    text(skipKey, hud.device() === 'pad' ? 'A' : 'Space');
    if (holdT >= .8) { holdT = -1e9; if (roll) roll.end(); else ctx.cine.skip(); }
    if (holdT < 0 && !holding) holdT = 0;
    if (roll) {
      const fast = held.has('ArrowDown') ? 6 : 1;
      roll.y -= raw * innerHeight * .065 * fast; roll.scroll.style.transform = `translateY(${roll.y.toFixed(1)}px)`;
      if (roll.y < -roll.scroll.offsetHeight + innerHeight * .25) roll.end();
    }
  }

  return { subtitle, banner, bossBar: hud.bossBar, hud: hud.hud, letterbox, loading, showTitle, choice, report, credits, update };
}
