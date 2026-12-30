// Screenshot any dev page on the shared server.
// node tools/shot.mjs "<path?query>" out.png [--w 1280 --h 720] [--wait 0] [--js "await …"] [--seq "0.5,1,2" (extra shots, seconds after ready; out-0.png …)]
import { chromium } from 'playwright'; import { slot } from './heavy.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }; const rel = await slot();
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const kill = setTimeout(() => { console.error('TIMEOUT'); process.exit(2); }, 100000);
try { const p = await b.newPage({ viewport: { width: +opt('w', 1280), height: +opt('h', 720) } }); p.on('console', m => { const t = m.text(); if (!/\[vite\]|GPU stall/.test(t)) console.log(`[${m.type()}]`, t.slice(0, 600)); }); p.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')));
  await p.goto('http://localhost:5199/' + a[0].replace(/^\//, '')); await p.waitForFunction('window.__ready===true', null, { timeout: 60000 }).catch(() => console.log('!! __ready never became true')); const js = opt('js'); if (js) { const r = await p.evaluate(`(async()=>{${js}})()`); if (r !== undefined) console.log('js →', typeof r === 'string' ? r : JSON.stringify(r)); } await p.waitForTimeout(+opt('wait', 0) * 1000); await p.screenshot({ path: a[1] });
  const seq = opt('seq'); if (seq) { let t = 0, i = 0; for (const s of seq.split(',').map(Number)) { await p.waitForTimeout((s - t) * 1000); t = s; await p.screenshot({ path: a[1].replace(/\.png$/, `-${i++}.png`) }); } } } finally { clearTimeout(kill); await b.close(); rel(); }
