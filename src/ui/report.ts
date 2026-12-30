/** The Evaluation Report: a model card for the player, laid out as a manuscript leaf. */
import type { Ctx } from '../core/types';
import { S } from '../story/script';
import { h, esc } from './dom';
import { lettering } from './glyphs';
import { flourish, rosette, manicule } from './ornaments';
import { clockText, type Result, type Best } from './stats';
import type { createMenus } from './menu';

const ROMAN = ['I', 'II', 'III'];
const num = (n: number) => Math.round(n).toLocaleString('en-US');
export const deathsText = (n: number) => `${n} ${n === 1 ? 'death' : 'deaths'}`;
export const bestText = (b: Best) => { const r = S.report.ranks[b.rank]; return `${r.size} ${r.name} · ${clockText(b.time)} · ${deathsText(b.deaths)} · T ${b.temp.toFixed(1)}`; };

/** resolves when the reader presses Continue; never resolves if the screen is torn down (quit to title) */
export function showReport(ctx: Ctx, M: ReturnType<typeof createMenus>, res: Result, pad: boolean) {
  return new Promise<void>(done => {
    const W = S.report, B = W.bench, N = W.notes, r = res.run, rank = W.ranks[res.rank], s = M.screen('report');
    const d = (t: number) => `class="rv" style="--d:${t.toFixed(2)}s"`;
    const dash = '—', temp = r.hi ? (r.lo === r.hi ? r.hi.toFixed(1) : `${r.lo.toFixed(1)}–${r.hi.toFixed(1)}`) : dash;
    const rows: [string, string, string, string][] = [
      [B.time, clockText(res.time), '', N.time(res.time)],
      [B.deaths, num(r.deaths), '', N.deaths(r.deaths)],
      [B.deflects, num(r.deflects), `${num(r.perfect)} ${W.perfect}`, N.deflects(r.deflects, r.perfect)],
      [B.dodges, num(r.dodges), `${num(r.late)} ${W.lastInstant}`, N.dodges(r.dodges)],
      [B.dealt, num(r.dealt), '', N.dealt()],
      [B.taken, num(r.taken), '', N.taken(res.bars)],
      [B.vials, num(r.vials), W.vialUnit, N.vials(r.vials)],
      [B.interprets, num(r.interprets), '', N.interprets(r.interprets)],
      [B.temperature, temp, '', r.hi ? N.temperature(r.lo, r.hi) : dash],
    ];
    const longest = Math.max(1, ...r.t);
    const record = r.partial ? W.partial : res.isBest ? (res.prev ? W.beaten : W.first) : W.stands;
    s.el.innerHTML = `<div class="scrim"></div><div class="rsheet">${rosette('corner')}
      <header ${d(.1)}>${lettering(W.title, { inline: true })}<p>${esc(W.subtitle)}</p>${flourish()}<span class="folio">${esc(W.folio)}</span></header>
      <div class="rbody">
        <table class="bench"><thead><tr ${d(.3)}>${W.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, v, extra, note], i) =>
          `<tr ${d(.5 + i * .17)}><td>${esc(name)}</td><td><b>${v}</b>${extra ? `<small>${esc(extra)}</small>` : ''}</td><td>${esc(note)}</td></tr>`).join('')}</tbody></table>
        <aside>
          <div class="rank rv stamp" style="--d:2.3s">${rosette('seal')}<b>${rank.size}</b><h4>${esc(rank.name)}</h4><p>${esc(rank.note)}</p></div>
          <div class="phasechart rv" style="--d:1.9s"><h5>${esc(W.chart)}</h5>${r.t.map((t, i) => `<div><span>${ROMAN[i]}</span><i><u style="width:${(t / longest * 100).toFixed(1)}%"></u></i><em>${t ? clockText(t) : esc(W.unseen)}</em></div>`).join('')}</div>
          <div class="record rv${res.isBest ? ' new' : ''}" style="--d:2.6s">${res.prev ? `<h5>${esc(W.best)}</h5><p>${esc(bestText(res.prev))}</p>` : ''}<em>${esc(record)}</em></div>
        </aside>
      </div>
      <p class="verdict rv" style="--d:2.85s">${esc(W.verdict[res.verdict])}</p>
      <footer ${d(3.3)}><span class="go">${manicule}<span>${esc(W.cont)}</span><kbd>${pad ? 'A' : 'Enter'}</kbd></span></footer></div>`;
    // ignore input held over from the cinematic; an early press only finishes the reveal
    let t0 = performance.now(), all = false;
    M.item(s, s.el, { go: () => {
      const now = performance.now(); if (now - t0 < 700) return;
      if (!all && now - t0 < 3600) { all = true; t0 = now - 400; s.el.classList.add('all'); return; }
      M.clear(); done();
    } });
    M.push(s);
  });
}
