/** Boss mouth. One helper for bus + audio + subtitle, with cooldowns so he talks a lot but never over himself. */
import { S, VO } from '../../story/script'; import type { Boss } from './core';
export class Voice { private until = 0; private last: Record<string, number> = {}; private taunt = 9; private lowPlayer = 0; private variant: Record<string, number> = {}; private now = 0;
  constructor(private b: Boss) { const bus = b.ctx.bus, on = () => b.active; bus.on('player:heal', e => { if (e.start && on() && b.ctx.rng() < .6) this.pool('heal', 14); }); bus.on('player:death', () => { this.until = 0; this.pool('kill', 0, 1); }); bus.on('player:execute', e => { if (e.stage === 'stab') this.say([`p${b.phase}_interpret`], 1); });
    bus.on('player:hit', e => { if (on() && !b.broken && e.kind !== 'light' && b.ctx.rng() < .3) this.pool('hit', 12); }); }
  reset() { this.until = 0; this.last = {}; this.taunt = 9; this.lowPlayer = 0; } stop() { this.until = 0; }
  /** first known id wins. pri 1 interrupts */
  say(ids: string[], pri = 0, cd = 0): boolean { const id = ids.find(i => S.lines[i]); if (!id) return false; if (!pri && this.now < this.until) return false; if (cd && (this.last[id] ?? -99) + cd > this.now) return false; const l = S.lines[id], b = this.b, sec = b.ctx.audio.say(id) || 1.1 + l.text.length * .05; this.last[id] = this.now; this.until = this.now + sec + .8; this.taunt = Math.max(this.taunt, 8);
    b.ctx.bus.emit('boss:say', { line: id }); if (b.ctx.settings.subtitles) b.ctx.ui.subtitle(l.who === 'narrator' ? '' : S.boss[({ dario: 1, seraph: 2, horror: 3 } as const)[l.who]].name, l.text, sec); return true; }
  attack(id: string) { const k = `p${this.b.phase}_${id}`, always = /ponder|bow|sycophant|layoffs/.test(id), first = this.last['a:' + k] === undefined; if (!always && !first && (this.last['a:' + k] + 18 > this.now || this.b.ctx.rng() < .35)) return; const v = this.variant[k] = (this.variant[k] ?? 1) + 1, ids = v % 2 ? [k + '_b', k] : [k, k + '_b']; if (this.say(ids, always ? 1 : 0)) this.last['a:' + k] = this.now; }
  pool(p: 'taunt' | 'hit' | 'heal' | 'lowhp' | 'kill', cd = 20, pri = 0) { const a = VO?.[this.b.phase]?.[p]?.filter(i => (this.last[i] ?? -999) + cd * 2 < this.now); if (!a?.length || (this.last['p:' + p] ?? -999) + cd > this.now) return false; const ok = this.say([a[Math.floor(this.b.ctx.rng() * a.length) % a.length]], pri); if (ok) this.last['p:' + p] = this.now; return ok; }
  hitPlayer(_: string) { const p = this.b.ctx.player; if (p.hp > 0 && p.hp / p.maxHp < .3 && this.now > this.lowPlayer) { if (this.pool('lowhp', 0)) this.lowPlayer = this.now + 45; } }
  /** called from strolls: talks only when nothing was said for a while */
  idle() { if (this.now > this.until + this.taunt && this.pool('taunt', 22)) this.taunt = 8 + this.b.ctx.rng() * 9; }
  update(dt: number) { this.now += dt; } }
