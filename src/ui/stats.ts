/** Run statistics for the Evaluation Report, gathered from the bus. A run starts at Begin and survives deaths, retries, quitting to title and reloads (Continue). */
import type { Ctx, Phase } from '../core/types';
import { S } from '../story/script';

export interface Run { t: [number, number, number]; deaths: number; deflects: number; perfect: number; dodges: number; late: number; dealt: number; taken: number; vials: number; interprets: number; lo: number; hi: number; reached: Phase; partial: boolean }
export interface Best { score: number; rank: number; time: number; deaths: number; temp: number }
export interface Result { run: Run; time: number; bars: number; score: number; rank: number; verdict: keyof typeof S.report.verdict; prev: Best | null; isBest: boolean }

const RUN = 'molg.run', BEST = 'molg.best';
const store = {
  get(k: string): any { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k: string) { try { localStorage.removeItem(k); } catch {} },
};
const fresh = (partial = false): Run => ({ t: [0, 0, 0], deaths: 0, deflects: 0, perfect: 0, dodges: 0, late: 0, dealt: 0, taken: 0, vials: 0, interprets: 0, lo: 9, hi: 0, reached: 1, partial });
const NUMS = ['deaths', 'deflects', 'perfect', 'dodges', 'late', 'dealt', 'taken', 'vials', 'interprets', 'lo', 'hi', 'reached'] as const;
const valid = (r: any): r is Run => !!r && Array.isArray(r.t) && r.t.length === 3 && r.t.every(Number.isFinite) && NUMS.every(k => Number.isFinite(r[k]));
const validBest = (b: any): b is Best => !!b && ['score', 'rank', 'time', 'deaths', 'temp'].every(k => Number.isFinite(b[k])) && !!S.report.ranks[b.rank];

export const clockText = (s: number) => { const n = Math.round(s), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60, sec = String(n % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };

function judge(r: Run, maxHp: number) {
  const time = r.t[0] + r.t[1] + r.t[2], bars = r.taken / (maxHp || 100), hot = r.lo > 1 && r.lo < 9, gentle = r.hi > 0 && r.hi < .5, whole = !r.partial;
  let score = 50 + (r.deaths ? -Math.min(36, r.deaths * 6) : 12) + (time < 360 ? 10 : time < 600 ? 6 : time < 900 ? 0 : -8) + Math.min(16, r.deflects * .4 + r.perfect * .8)
    + (bars < 1 ? 8 : bars < 3 ? 4 : bars > 8 ? -8 : 0) + (r.vials ? 0 : 4) + Math.min(6, r.interprets * 2) + (hot ? 12 : gentle ? -14 : 0);
  score = Math.round(Math.max(0, Math.min(100, score)));
  const rank = score >= 88 ? 4 : score >= 70 ? 3 : score >= 50 ? 2 : score >= 30 ? 1 : 0;
  const verdict: Result['verdict'] = !r.deaths ? (whole && !r.taken ? 'untouched' : hot ? 'flawlessHot' : !r.vials ? 'ascetic' : 'deathless')
    : !r.deflects ? 'yielding' : !r.vials ? 'ascetic2' : r.deaths >= 8 ? 'stubborn' : whole && time < 330 ? 'swift' : time > 900 ? 'glacial' : hot ? 'hot' : r.deflects >= 40 && r.perfect / r.deflects > .4 ? 'parry' : gentle ? 'gentle' : 'plain';
  return { time, bars, score, rank, verdict };
}

export function createStats(ctx: Ctx) {
  let run: Run | null = null, kept: Run | null = null, hp = 0, bhp = 0, since = 0;
  const bus = ctx.bus, live = () => ctx.flow.state === 'fight' ? run : null;
  /** only a run that owns a checkpoint is worth keeping: a fresh attempt must not clobber the one Continue belongs to */
  const save = () => { if (run && run.reached > 1) { kept = { ...run, t: [...run.t] }; store.set(RUN, kept); } };
  const rebase = () => { hp = ctx.player?.hp ?? 0; bhp = ctx.boss?.hp ?? 0; };
  bus.on('flow:state', ({ state, prev }) => {
    if (state === 'fight') { if (prev !== 'paused') rebase(); return; }
    if (state === 'dead' && run) run.deaths++;
    save();
  });
  bus.on('flow:phase', ({ phase }) => { run ??= fresh(phase > 1); if (phase > run.reached) run.reached = phase; save(); });
  bus.on('player:deflect', e => { const r = live(); if (r) { r.deflects++; if (e.perfect) r.perfect++; } });
  bus.on('player:dodge', () => { const r = live(); if (r) r.dodges++; });
  bus.on('player:justdodge', () => { const r = live(); if (r) r.late++; });
  bus.on('player:heal', e => { const r = live(); if (r && !e.start) r.vials++; });
  bus.on('player:execute', e => { const r = live(); if (r && e.stage === 'stab') r.interprets++; });
  addEventListener('pagehide', save);
  return {
    /** title menu: 0 = Begin, 2|3 = Continue from that checkpoint */
    start(from: number) {
      if (!from) { run = fresh(); return; }
      const s = kept ?? store.get(RUN); run = valid(s) ? { ...s, t: [...s.t] as Run['t'] } : fresh(true); if (run.reached < from) run.partial = true; run.reached = from as Phase;
    },
    /** every frame, after player and boss. Health is read, not inferred from events, so chip and hazards count too. */
    update(raw: number) {
      const s = ctx.flow.state; if (!run || (s !== 'fight' && s !== 'dead' && s !== 'transition')) return;
      const p = ctx.player.hp, b = ctx.boss.hp;
      if (s !== 'transition' && p < hp) run.taken += hp - p; if (s !== 'dead' && b < bhp) run.dealt += bhp - b; hp = p; bhp = b;
      if (s !== 'fight') return;
      const T = ctx.settings.temperature; run.t[ctx.flow.phase - 1] += raw; if (T < run.lo) run.lo = T; if (T > run.hi) run.hi = T;
      if ((since += raw) > 5) { since = 0; save(); }
    },
    /** the run is over: judge it, and enter it in the record if it was seen whole */
    finish(): Result {
      const r = run ?? fresh(true); run = null; kept = null;
      const j = judge(r, ctx.player.maxHp), old = store.get(BEST), prev = validBest(old) ? old : null;
      const isBest = !r.partial && (!prev || j.score > prev.score || j.score === prev.score && j.time < prev.time);
      if (isBest) store.set(BEST, { score: j.score, rank: j.rank, time: j.time, deaths: r.deaths, temp: r.hi } satisfies Best);
      return { run: r, prev, isBest, ...j };
    },
    forget() { run = kept = null; store.del(RUN); },
    best(): Best | null { const b = store.get(BEST); return validBest(b) ? b : null; },
  };
}
