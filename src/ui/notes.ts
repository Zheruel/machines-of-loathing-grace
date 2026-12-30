/** Marginal notes: the rules, one short line at a time, when they first matter. Each is shown once ever. */
import type { Ctx } from '../core/types';
import { S } from '../story/script';
import { h, text, toggle } from './dom';

type Id = keyof typeof S.notes;
/** strongest first: two triggers at once, the earlier wins */
const ORDER: Id[] = ['danger', 'heal', 'spent', 'deflect', 'break', 'art'];
const KEYS: Record<Id, [key: string, pad: string]> = { danger: ['Space', 'A'], heal: ['R', 'B'], spent: ['', ''], deflect: ['RMB', 'LB'], break: ['E', 'X'], art: ['F', 'L3'] };
const STORE = 'molg.notes', LIFE = 4;

export function createNotes(ctx: Ctx, parent: Element) {
  const box = h('div', 'note', parent), line = h('p', '', box), key = h('kbd', '', box);
  let seen = new Set<string>(); try { seen = new Set(JSON.parse(localStorage.getItem(STORE) ?? '[]')); } catch {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify([...seen])); } catch {} };
  const want = new Set<Id>(); let cur: Id | null = null, left = 0;
  const ask = (id: Id) => { if (!seen.has(id) && ctx.flow.state === 'fight') want.add(id); };
  ctx.bus.on('boss:telegraph', e => { if (e.kind === 'danger') ask('danger'); });
  ctx.bus.on('player:block', e => { if (!e.broke) ask('deflect'); });
  ctx.bus.on('player:lowstamina', () => ask('spent'));
  ctx.bus.on('boss:break', () => ask('break'));
  function clear() { cur = null; left = 0; want.clear(); toggle(box, 'on', false); }
  function show(id: Id) {
    // cut short before it could be read: offer it again another time
    if (cur && LIFE - left < 1.5) seen.delete(cur);
    cur = id; left = LIFE; seen.add(id); save(); text(line, S.notes[id]); toggle(box, 'danger', id === 'danger');
  }
  return {
    clear,
    update(raw: number, device: 'key' | 'pad', visible: boolean) {
      const st = ctx.flow.state;
      if (st === 'paused') return; // holds its place
      if (st !== 'fight' || !visible) { if (cur) clear(); want.clear(); return; }
      const p = ctx.player;
      if (p.alive && p.hp < 40 && p.heals > 0) ask('heal');
      if (p.art >= .999) ask('art');
      if (p.stamina <= 0) ask('spent');
      // the Interpret prompt already says it when you are close enough to use it
      if ((p as { canExecute?: boolean }).canExecute) { want.delete('break'); if (cur === 'break') left = 0; }
      if (cur && (left -= raw) <= 0) cur = null;
      if (want.size) { const id = ORDER.find(x => want.has(x))!; if (!cur || id === 'danger' && cur !== 'danger') show(id); want.clear(); }
      if (cur) text(key, KEYS[cur][device === 'pad' ? 1 : 0]);
      toggle(box, 'on', !!cur);
    },
  };
}
