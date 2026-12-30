// Real path to every fight (title → Begin or Continue, real keys) in the built game, with the output level tapped. node dev/heardfight.mjs [url]
import { chromium } from 'playwright'; import { pathToFileURL } from 'url'; import { slot } from '../tools/heavy.mjs';
await slot(); const base = process.argv[2] ?? pathToFileURL('dist/index.html').href; let bad = 0;
const ok = (c, m, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m, x); };
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
setTimeout(() => { console.log('timeout'); process.exit(2); }, 115000);
const TAP = ck => { if (ck > 1) localStorage.setItem('molg.checkpoint', String(ck));
  const C = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { const n = this.context.createAnalyser(); n.fftSize = 32768; C.call(this, n); (window.__an ??= []).push(n); } return C.call(this, d, ...a); };
  window.__db = () => (window.__an ?? []).map(n => { const f = new Float32Array(n.fftSize); n.getFloatTimeDomainData(f); let s = 0, p = 0; for (const v of f) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: +(10 * Math.log10(s / f.length + 1e-12)).toFixed(1), peak: +p.toFixed(2), ctx: n.context.state }; }).sort((x, y) => y.rms - x.rms)[0] ?? null; };
async function fight(ph) {
  const cx = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await cx.newPage(); await p.addInitScript(TAP, ph); const w = ms => p.waitForTimeout(ms), st = () => p.evaluate('__game.ctx.flow.state');
  p.on('pageerror', e => ok(false, `phase ${ph} pageerror`, e.message)); p.on('console', m => { if (m.type() === 'error' || /Missing audio/.test(m.text())) ok(false, `phase ${ph} console`, m.text().slice(0, 200)); });
  const t = Date.now(); await p.goto(base); await p.waitForFunction('window.__ready===true', null, { timeout: 90000 }); const ready = Date.now() - t; await w(800); await p.keyboard.press('KeyX'); await w(900);
  if (ph > 1) { await p.keyboard.press('ArrowDown'); await w(200); } await p.keyboard.press('Enter'); await w(1500);
  if (ph === 1) { await p.keyboard.down('Space'); await w(1300); await p.keyboard.up('Space'); }
  for (let i = 0; i < 20 && await st() !== 'fight'; i++) await w(200); await p.evaluate('__game.ctx.player.god=true'); await w(5000);
  let best = null; for (let i = 0; i < 6; i++) { const d = await p.evaluate('__db()'); if (d && (!best || d.rms > best.rms)) best = d; await w(700); }
  const s = await p.evaluate('({state:__game.ctx.flow.state,phase:__game.ctx.boss.phase})'); ok(s.state === 'fight' && s.phase === ph, `phase ${ph} reached`, JSON.stringify(s) + ` loaded in ${ready} ms`); ok(best && best.rms > -38 && best.peak < 1, `phase ${ph} sound`, JSON.stringify(best)); await cx.close(); }
await Promise.all([1, 2, 3].map(fight)); console.log(bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
