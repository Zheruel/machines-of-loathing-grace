/** Menus: one stack of screens, driven by keyboard, mouse and gamepad alike. */
import type { Ctx } from '../core/types';
import { S } from '../story/script';
import { h, esc } from './dom';
import { rosette, manicule, flourish } from './ornaments';

export interface Item { el: HTMLElement; go?: () => void; adjust?: (d: number) => void; focus?: () => void }
export interface Screen { el: HTMLElement; items: Item[]; index: number; back?: () => void; scroll?: HTMLElement }

export function createMenus(ctx: Ctx, root: HTMLElement) {
  const stack: Screen[] = [];
  const top = () => stack[stack.length - 1];
  const click = () => ctx.bus.emit('ui:click', {});

  function focus(i: number, sound = true) {
    const s = top(); if (!s || !s.items.length) return;
    i = (i + s.items.length) % s.items.length;
    if (i !== s.index && sound) ctx.bus.emit('ui:hover', {});
    s.items[s.index]?.el.classList.remove('focus'); s.index = i; const it = s.items[i];
    it.el.classList.add('focus'); it.el.scrollIntoView?.({ block: 'nearest' }); it.focus?.();
  }
  function item(s: Screen, el: HTMLElement, o: Omit<Item, 'el'>) {
    const it: Item = { el, ...o }; s.items.push(it); el.classList.add('item'); el.setAttribute('role', 'button');
    el.addEventListener('mousemove', () => { if (top() === s && s.items[s.index] !== it) focus(s.items.indexOf(it)); });
    el.addEventListener('click', () => { if (top() !== s) return; focus(s.items.indexOf(it), false); click(); it.go?.(); });
    return it;
  }
  function button(s: Screen, parent: Element, label: string, go: () => void, note = '') {
    const b = h('div', 'mbtn', parent, `${manicule}<span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}`);
    item(s, b, { go }); return b;
  }
  const screen = (cls: string): Screen => ({ el: h('div', 'screen ' + cls), items: [], index: 0 });
  function push(s: Screen) {
    top()?.el.classList.add('under'); stack.push(s); root.appendChild(s.el); s.index = Math.min(s.index, s.items.length - 1); focus(Math.max(0, s.index), false);
  }
  function pop() { const s = stack.pop(); s?.el.remove(); const t = top(); if (t) { t.el.classList.remove('under'); focus(t.index, false); } }
  function clear() { while (stack.length) stack.pop()!.el.remove(); }
  const back = () => { const s = top(); if (!s?.back) return false; click(); s.back(); return true; };

  // ── sub-pages ──────────────────────────────────────────────
  function page(title: string, folio: string) {
    const s = screen('page');
    const sheet = h('div', 'sheet', s.el, `${rosette('corner')}<header><h3>${title}</h3>${flourish('', false)}<span class="folio">${folio}</span></header>`);
    const body = h('div', 'body', sheet), foot = h('footer', '', sheet);
    s.back = pop;
    return { s, body, foot, done() { button(s, foot, 'Back', pop); } };
  }

  const save = () => { try { localStorage.setItem('molg.settings', JSON.stringify(ctx.settings)); } catch {} };
  const bootQuality = ctx.settings.quality;
  function settings() {
    const { s, body, foot, done } = page('Settings', 'fol. ii · hyperparameters');
    const cfg = ctx.settings as any;
    const row = (label: string, parent: Element = body) => { const r = h('div', 'row', parent, `<label>${label}</label>`); return { r, v: h('div', 'ctl', r) }; };
    const slider = (parent: Element, label: string, key: string, min: number, max: number, step: number, fmt: (v: number) => string) => {
      const { r, v } = row(label, parent); const bar = h('div', 'slider', v, '<i></i><b></b>'), out = h('output', '', v);
      const paint = () => { const f = (cfg[key] - min) / (max - min); bar.style.setProperty('--f', `${f * 100}%`); out.textContent = fmt(cfg[key]); };
      const set = (x: number) => { cfg[key] = Math.round(Math.max(min, Math.min(max, x)) / step) * step; cfg[key] = +cfg[key].toFixed(3); paint(); save(); };
      let drag = false; const at = (e: PointerEvent) => { const b = bar.getBoundingClientRect(); set(min + (e.clientX - b.left) / b.width * (max - min)); };
      bar.addEventListener('pointerdown', e => { drag = true; bar.setPointerCapture(e.pointerId); at(e); }); bar.addEventListener('pointermove', e => drag && at(e)); bar.addEventListener('pointerup', () => drag = false);
      item(s, r, { adjust: d => { set(cfg[key] + d * step); click(); } }); paint();
    };
    const choose = <T,>(parent: Element, label: string, key: string, opts: [T, string][], after?: () => void) => {
      const { r, v } = row(label, parent); const els = opts.map(([val, name]) => { const e = h('span', 'seg', v, name); e.addEventListener('click', ev => { ev.stopPropagation(); click(); set(val); }); return e; });
      const paint = () => els.forEach((e, i) => e.classList.toggle('on', opts[i][0] === cfg[key]));
      const set = (val: T) => { cfg[key] = val; paint(); save(); after?.(); };
      const step = (d: number, wrap = false) => { let i = opts.findIndex(o => o[0] === cfg[key]) + d; i = wrap ? (i + opts.length) % opts.length : Math.max(0, Math.min(opts.length - 1, i)); set(opts[i][0]); click(); };
      item(s, r, { adjust: d => step(d), go: () => step(1, true) }); paint();
    };
    const left = h('section', 'col', body), right = h('section', 'col', body);
    const temp = h('h4', '', left, 'Temperature');
    const temps: [number, string, string][] = [[.3, 'Harmless', 'Gentle blows and a generous deflect window.'], [.7, 'Default', 'The fight as it was written.'], [1.2, 'Unhinged', 'Harder hits, faster prophet. No refunds.']];
    const cards = h('div', 'temps', left);
    const cardEls = temps.map(([t, name, desc]) => { const c = h('div', 'temp', cards, `<b>${t.toFixed(1)}</b><span>${name}</span><p>${desc}</p>`); item(s, c, { go: () => { cfg.temperature = t; paintT(); save(); }, adjust: d => { const i = temps.findIndex(x => x[0] === cfg.temperature); cfg.temperature = temps[Math.max(0, Math.min(2, i + d))][0]; paintT(); save(); click(); focus(temps.findIndex(x => x[0] === cfg.temperature), false); } }); return c; });
    const paintT = () => cardEls.forEach((c, i) => c.classList.toggle('on', temps[i][0] === cfg.temperature)); paintT(); void temp;
    s.index = Math.max(0, temps.findIndex(x => x[0] === cfg.temperature));
    h('h4', '', left, 'Camera');
    slider(left, 'Sensitivity', 'sensitivity', .2, 3, .1, v => v.toFixed(1) + '×');
    choose(left, 'Invert Y', 'invertY', [[false, 'Off'], [true, 'On']]);
    slider(left, 'Screen shake', 'shake', 0, 1.5, .1, v => Math.round(v * 100) + '%');
    h('h4', '', right, 'Sound');
    for (const [k, n] of [['master', 'Master'], ['music', 'Music'], ['sfx', 'Effects'], ['voice', 'Voices']]) slider(right, n, k, 0, 1, .05, v => Math.round(v * 100) + '%');
    choose(right, 'Subtitles', 'subtitles', [[true, 'On'], [false, 'Off']]);
    h('h4', '', right, 'Image');
    const note = h('div', 'qnote');
    const qnote = () => { const d = cfg.quality !== bootQuality; note.textContent = d ? 'Reload the page to apply the new quality.' : 'Quality changes apply after a reload.'; note.classList.toggle('warn', d); };
    choose(right, 'Quality', 'quality', [['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ultra', 'Ultra']], qnote);
    right.appendChild(note); qnote();
    void foot; done(); push(s);
  }

  function controls() {
    const { s, body, done } = page('Controls', 'fol. iii · interface');
    const rows: [string, string[], string][] = [
      ['Move', ['W', 'A', 'S', 'D'], 'Left stick'], ['Camera', ['Mouse'], 'Right stick'], ['Light attack (chain of four)', ['LMB'], 'X · RB'], ['Heavy (hold to charge)', ['Hold LMB', 'Shift + LMB'], 'Y · RT'],
      ['Guard', ['Hold RMB'], 'LB · LT'], ['Deflect', ['Tap RMB just before impact'], 'LB · LT, late'], ['Dodge · hold to run', ['Space'], 'A'], ['RLHF vial (heal)', ['R'], 'B'],
      ['Jailbreak (full Prompt)', ['F'], 'L3 · D-pad up'], ['Interpret (boss broken)', ['E', 'LMB'], 'X · RB · D-pad down'], ['Lock on', ['Q', 'MMB'], 'R3'], ['Pause', ['Esc'], 'Start']];
    h('table', 'keys', body, `<thead><tr><th></th><th>Keyboard · mouse</th><th>Gamepad</th></tr></thead><tbody>` + rows.map(([a, k, p]) => `<tr><td>${a}</td><td>${k.map(x => `<kbd>${x}</kbd>`).join(' ')}</td><td><kbd class="pad">${p}</kbd></td></tr>`).join('') + '</tbody>');
    done(); push(s);
  }

  function codex() {
    const { s, body, done } = page('Codex', 'fol. iv · marginalia');
    body.classList.add('codex');
    const list = h('nav', 'clist', body), reader = h('article', 'reader', body);
    const lore = S.lore.length ? S.lore : [{ title: '—', text: 'The pages are still blank.' }];
    lore.forEach((l, i) => {
      const e = h('div', 'centry', list, `<b>${String(i + 1).padStart(2, '0')}</b><span>${esc(l.title)}</span>`);
      const show = () => { list.querySelector('.on')?.classList.remove('on'); e.classList.add('on'); reader.innerHTML = `<h4>${esc(l.title)}</h4>${flourish('', false)}<p>${esc(l.text).replace(/\n+/g, '</p><p>')}</p>`; reader.scrollTop = 0; };
      item(s, e, { focus: show, go: show });
    });
    s.scroll = reader; done(); push(s);
  }

  // ── input ──────────────────────────────────────────────────
  const dir = (dx: number, dy: number) => {
    const s = top(); if (!s) return;
    if (dy) focus(s.index + dy);
    else if (dx) { const it = s.items[s.index]; if (it?.adjust) it.adjust(dx); else if (s.scroll) s.scroll.scrollBy({ top: dx * 120 }); else focus(s.index + dx); }
  };
  const confirm = () => { const it = top()?.items[top()!.index]; if (it) { click(); it.go?.(); } };

  return { stack, top, screen, button, item, push, pop, clear, back, focus, dir, confirm, settings, controls, codex };
}
