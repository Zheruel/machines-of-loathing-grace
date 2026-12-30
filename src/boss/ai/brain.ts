/** Rhythm: read the room → a string of 1-4 attacks → a real pause. Bait and punish on top. */
import { ATTACKS, type Atk } from './attacks'; import { MERCY, type Boss, type Co } from './core';
const OPEN: Record<1 | 2 | 3, string[]> = { 1: ['leap'], 2: ['spin', 'wingsweep'], 3: ['doubleslam'] }, HALF: Record<1 | 2 | 3, string[]> = { 1: ['ratelimit', 'thrust'], 2: ['geniuses', 'judgement'], 3: ['landscape', 'gaze'] }, LAST: Record<1 | 2 | 3, string[]> = { 1: ['scaling', 'essay'], 2: ['rsp', 'dive'], 3: ['layoffs', 'century'] };
/** natural follow-ups: they read as one sentence */
const LINK: Record<string, string[]> = { sweep: ['hands', 'combo_a', 'thrust', 'ponder', 'gesture'], combo_a: ['thrust', 'sweep', 'gesture', 'leap'], hands: ['sweep', 'ponder', 'gesture', 'combo_a'], leap: ['sweep', 'hands'], thrust: ['sweep', 'scaling'], wingsweep: ['flurry', 'spin', 'bow', 'rsp'], flurry: ['wingsweep', 'spin', 'dive'], spin: ['wingsweep', 'flurry', 'pages'], dive: ['wingsweep', 'flurry'], pages: ['dive', 'spin'], slam_l: ['slam_r', 'rake', 'lunge', 'doubleslam'], slam_r: ['slam_l', 'rake', 'lunge', 'sycophant'], rake: ['slam_r', 'slam_l', 'doubleslam', 'lunge'], doubleslam: ['rake', 'tendrils'], tendrils: ['lunge', 'slam_l'] };
const get = (b: Boss, id: string) => ATTACKS[b.phase].find(a => a.id === id)!;
function weight(b: Boss, a: Atk) { const d = b.dist(), h = b.hist, n = h.length; if ((a.tier ?? 0) > b.tier) return 0; if (n > 1 && h[n - 1] === a.id && h[n - 2] === a.id) return 0; if ((b.cds[a.id] ?? 0) > b.t) return 0; let w = a.w; if (h[n - 1] === a.id) w *= .15; else if (h.slice(-3).includes(a.id)) w *= .45; else if (!h.includes(a.id)) w *= 1.5;
  if (d < a.min) w *= .08; if (d > a.max) w *= d < a.max + 5 ? .4 : .05; if (a.closer && d > 6) w *= 1.8; if (a.kind === 'aoe' && a.id !== 'gesture' && d > 7) w *= 1.4; if (a.kind === 'aoe' && b.haz.busy()) w *= .1; return w; }
export function pick(b: Boss, pool: Atk[] = ATTACKS[b.phase]): Atk { let s = 0; const ws = pool.map(a => { const w = weight(b, a); s += w; return w; }); if (s <= 0) return ATTACKS[b.phase].find(a => a.id !== b.hist.at(-1) && (a.tier ?? 0) <= b.tier && a.link) ?? pool[0]; let r = b.ctx.rng() * s; for (let i = 0; i < pool.length; i++) if ((r -= ws[i]) <= 0 && ws[i] > 0) return pool[i]; return pool[ws.findIndex(w => w > 0)]; }
/** get into range, wait out live hazards, then swing */
function* go(b: Boss, a: Atk, cut: boolean): Co { const run = { 1: 5.6, 2: 6.6, 3: 3 }[b.phase], far = Math.max(a.min + .5, a.max * .88); let e = b.t + (b.phase === 3 ? 2.2 : 1.7); while (b.dist() > far && b.t < e) { yield; const y = b.toPlayer(); b.walk(Math.sin(y), Math.cos(y), run, true); }
  if (b.dist() > a.max + 2) { const c = pick(b, ATTACKS[b.phase].filter(x => x.max >= b.dist() && (x.tier ?? 0) <= b.tier)); if (c && c.max >= b.dist()) a = c; }
  const lead = b.leadOf(a.id); e = b.t + 4; while (b.haz.busyUntil() + MERCY > b.t + lead && b.t < e) { yield; circle(b, 1); } b.cut = cut; yield* b.exe(a); b.cut = false; }
let side = 1;
function circle(b: Boss, k: number) { const y = b.toPlayer(), d = b.dist(), want = { 1: 4.8, 2: 6, 3: 6.6 }[b.phase], out = Math.max(-1, Math.min(1, (d - want) / 2)), sp = { 1: 1.7, 2: 3, 3: 1.5 }[b.phase] * k; if (b.phase === 3 && Math.abs(d - want) < 2.4) { b.stand(); return; } const s = b.phase === 3 ? 0 : side; b.walk(Math.sin(y) * out + Math.cos(y) * s * .8, Math.cos(y) * out - Math.sin(y) * s * .8, sp); }
/** the pause between strings. Heals and turtling are noticed here */
function* rest(b: Boss, sec: number): Co { if (b.ctx.rng() < .5) side = -side; const r = b.ctx.rng(), end = b.t + sec, heal0 = b.healAt, far = b.dist() > 5.5; let close = 0; b.voice.idle();
  const mode = far && r < .3 ? 'talk' : far && r < .42 && b.phase === 1 ? 'glasses' : r < .85 ? 'circle' : 'still'; if (mode === 'glasses' && b.clipReal('glasses')) { b.voice.say(['p1_glasses'], 0, 40); yield* b.act('glasses'); return; }
  while (b.t < end) { yield; if (b.healAt !== heal0) { const p = b.temp < .5 ? .15 : b.temp > 1 ? .8 : .5; if (b.ctx.rng() < p) return; b.healAt = heal0; b.healAt = -9; return; } if (b.dist() < (b.phase === 3 ? 4.2 : 2.6)) { if ((close += b.dt) > .35 && b.pressured > 2) return; } if (mode === 'talk') b.stand('talk'); else if (mode === 'still') b.stand(); else circle(b, 1); } }
const punish: Record<1 | 2 | 3, string[]> = { 1: ['thrust', 'leap'], 2: ['spin', 'dive', 'pages'], 3: ['tendrils', 'lunge', 'gaze'] };
export function* brain(b: Boss): Co {
  const T = b.temp < .5 ? 1.5 : b.temp > 1 ? .72 : 1;
  if (!b.opened) { b.opened = true; yield* b.wait(.5, 3); for (const id of OPEN[b.phase]) yield* go(b, get(b, id), false); }
  for (;;) {
    b.state = 'neutral'; const R = b.ctx.rng;
    // milestones: announced, then the signature
    const mile = b.tier === 2 && !b.crossed25 ? 2 : b.tier === 1 && !b.crossed60 ? 1 : 0;
    if (mile) { b.crossed60 = true; if (mile === 2) b.crossed25 = true; if (b.phase !== 3 && b.dist() < 5) yield* b.reposition(); b.voice.say([`p${b.phase}_${mile === 2 ? 'desperation' : 'halfway'}`], 1); if (b.clipReal('talk')) { const e = b.t + .8; while (b.t < e) { yield; b.stand('talk'); } } for (const id of (mile === 2 ? LAST : HALF)[b.phase]) { yield* go(b, get(b, id), false); yield* rest(b, .5 * T); } }
    const healed = b.t - b.healAt < 1.1; let a = healed ? pick(b, punish[b.phase].map(i => get(b, i))) : pick(b); if (healed) b.healAt = -9;
    // bait: give ground, then come straight back
    if (!healed && b.phase === 1 && b.dist() < 3.6 && R() < .16) { yield* b.act('backhop'); yield* b.wait(.12 + R() * .35, 4); a = R() < .6 ? get(b, R() < .5 ? 'thrust' : 'leap') : pick(b); }
    const more = [.3, .5, .68][b.tier] / Math.sqrt(T), maxLen = 2 + b.tier; let len = 1;
    for (;;) { const nx = LINK[a.id]?.map(i => get(b, i)).filter(x => x && (x.tier ?? 0) <= b.tier) ?? [], chain = len < maxLen && nx.length > 0 && R() < more; const id = a.id; yield* go(b, a, chain && !!a.link); if (!chain) break; len++; const opts = nx.filter(x => weight(b, x) > 0 && x.id !== id && b.dist() < x.max + 2.5); if (!opts.length) break; a = pick(b, opts); yield* b.wait(.06 + R() * .16, 5); }
    const greedy = b.pressured >= 4 && b.phase !== 3; if (greedy && R() < .75) yield* b.reposition();
    yield* rest(b, ([.95, .7, .5][b.tier] + R() * [.9, .7, .55][b.tier] + (len > 1 ? .35 : 0)) * T);
  }
}
