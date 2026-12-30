/** Hand-drawn copper ornaments: loss curves, the exponential flourish, neural rosette, vials. */
const rand = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** noisy decaying curve from top-left to bottom-right of a w×h box */
export function lossPath(w: number, h: number, seed = 7, noise = 1, n = 90) {
  const r = rand(seed); let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, base = Math.exp(-3.4 * t), j = (r() - .5) * .2 * noise * (1 - t * .75) + (r() > .95 ? r() * .14 * noise : 0);
    d += (i ? 'L' : 'M') + (t * w).toFixed(1) + ' ' + (h - h * Math.max(.02, Math.min(1, .03 + base * .94 + j))).toFixed(1);
  }
  return d;
}

/** divider: ruled line with ticks that curls up into e^x at one or both ends */
export function flourish(cls = '', both = true) {
  const curve = 'M200 30 C262 30 286 27 298 4';
  const half = `<path d="M0 30 L200 30 ${curve.slice(curve.indexOf('C'))}"/><path class="thin" d="M14 34 L190 34 C246 34 282 33 300 18"/>` +
    [30, 60, 90, 120, 150, 180].map((x, i) => `<path class="thin" d="M${x} 30 v-${i % 2 ? 6 : 3}"/>`).join('') + `<path class="dot" d="M298 0 l3.5 4 -3.5 4 -3.5 -4z"/>`;
  return `<svg class="flourish ${cls}" viewBox="${both ? -306 : -4} -4 ${both ? 612 : 310} 44">${both ? `<g transform="scale(-1 1)">${half}</g>` : ''}<g>${half}</g><path class="dot" d="M0 24 l5 6 -5 6 -5 -6z"/></svg>`;
}

export function rosette(cls = '') {
  let s = ''; const ring = (n: number, r: number, off = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + off; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const a = ring(6, 30), b = ring(12, 62, .26), c = ring(18, 94);
  const link = (p: number[][], q: number[][], max: number) => p.forEach(u => q.forEach(v => { if (Math.hypot(u[0] - v[0], u[1] - v[1]) < max) s += `<path d="M${u[0].toFixed(1)} ${u[1].toFixed(1)}L${v[0].toFixed(1)} ${v[1].toFixed(1)}"/>`; }));
  link([[0, 0]], a, 40); link(a, b, 52); link(b, c, 52);
  s += [...a, ...b, ...c, [0, 0]].map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`).join('');
  return `<svg class="rosette ${cls}" viewBox="-104 -104 208 208">${s}<circle class="o" r="101"/><circle class="o" r="78"/></svg>`;
}

export const vial = () => `<svg viewBox="0 0 20 34" class="vial"><path class="liq" d="M7 14 C3 18 2 22 3 26 C4 31 7 32 10 32 C13 32 16 31 17 26 C18 22 17 18 13 14Z"/><path class="glass" d="M7 3 V13 C2 17 1 22 2 26 C3 32 6 33 10 33 C14 33 17 32 18 26 C19 22 18 17 13 13 V3 M5 3 H15"/></svg>`;

export const manicule = `<svg viewBox="0 0 40 20" class="mani"><path d="M1 5 H9 V16 H1Z M9 6 C15 6 17 3 23 4 L37 6 C40 6.5 40 9.5 37 10 L25 10 C29 10 29 13 25.5 13 C28 13.5 27 16 24 16 C26 17 25 19 22 19 C16 19 13 16 9 15Z"/></svg>`;
