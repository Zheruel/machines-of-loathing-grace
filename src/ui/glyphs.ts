/** Original engraved capitals: centre-line skeletons inked with a simulated broad nib. Renders any string from S as SVG. */
type Stroke = [d: string, serifs?: string, weight?: number];
type Glyph = [width: number, strokes: Stroke[]];

const O_L = 'M45 4 C22 4 9 22 9 50 C9 78 22 96 45 96', O_R = 'M45 96 C68 96 81 78 81 50 C81 22 68 4 45 4';
const G: Record<string, Glyph> = {
  A: [86, [['M5 100 L43 0', 's'], ['M43 0 L81 100', 'e'], ['M21 67 L63 67']]],
  B: [66, [['M11 0 L11 100', 'se'], ['M11 4 L32 4 C62 4 62 47 32 47 L11 47'], ['M11 47 L35 47 C70 47 70 96 35 96 L11 96']]],
  C: [78, [['M70 17 C62 6 52 4 44 4 C22 4 9 23 9 50 C9 77 22 96 45 96 C57 96 66 91 73 81', 'se']]],
  D: [82, [['M11 0 L11 100', 'se'], ['M11 4 L32 4 C58 4 74 22 74 50 C74 78 58 96 32 96 L11 96']]],
  E: [60, [['M11 0 L11 100', 'se'], ['M11 4 L54 4', 'E'], ['M11 49 L43 49', 'E'], ['M11 96 L56 96', 'E']]],
  F: [56, [['M11 0 L11 100', 'se'], ['M11 4 L52 4', 'E'], ['M11 50 L43 50', 'E']]],
  G: [84, [['M70 17 C62 6 52 4 45 4 C22 4 9 23 9 50 C9 77 23 96 46 96 C58 96 68 93 74 88', 's'], ['M74 89 L74 56', ''], ['M58 56 L83 56', 'SE']]],
  H: [80, [['M11 0 L11 100', 'se'], ['M69 0 L69 100', 'se'], ['M11 49 L69 49']]],
  I: [22, [['M11 0 L11 100', 'se']]],
  J: [38, [['M26 0 L26 82 C26 106 12 114 0 104', 's']]],
  K: [74, [['M11 0 L11 100', 'se'], ['M66 0 L13 56', 's'], ['M30 40 L68 100', 'e']]],
  L: [56, [['M11 0 L11 100', 'se'], ['M11 96 L52 96', 'E']]],
  M: [100, [['M13 100 L19 0', 's', .55], ['M19 0 L50 94'], ['M50 94 L80 0', '', .9], ['M80 0 L87 100', 'e']]],
  N: [82, [['M11 100 L11 0', 'se', .5], ['M11 0 L71 98'], ['M71 100 L71 0', 'e', .5]]],
  O: [90, [[O_L], [O_R]]],
  P: [62, [['M11 0 L11 100', 'se'], ['M11 4 L32 4 C66 4 66 53 32 53 L11 53']]],
  Q: [90, [[O_L], [O_R], ['M46 95 C62 96 70 116 96 114']]],
  R: [72, [['M11 0 L11 100', 'se'], ['M11 4 L32 4 C64 4 64 50 32 50 L11 50'], ['M32 50 L66 100', 'e']]],
  S: [62, [['M51 17 C46 7 39 4 31 4 C19 4 11 12 11 25 C11 40 25 44 34 48 C46 53 53 60 53 73 C53 87 43 96 30 96 C20 96 13 91 9 82', 'se']]],
  T: [70, [['M3 4 L67 4', 'SE'], ['M35 4 L35 100', 'e']]],
  U: [80, [['M11 0 L11 64 C11 86 23 96 39 96 C57 96 69 84 69 62', 's'], ['M69 68 L69 0', 'e', .55]]],
  V: [82, [['M5 0 L41 100', 's'], ['M41 100 L77 0', 'e']]],
  W: [118, [['M5 0 L32 100', 's'], ['M32 100 L59 4', '', .9], ['M59 4 L86 100'], ['M86 100 L113 0', 'e']]],
  X: [76, [['M8 0 L68 100', 'se'], ['M68 0 L8 100', 'se']]],
  Y: [76, [['M6 0 L38 52', 's'], ['M70 0 L38 52', 's'], ['M38 50 L38 100', 'e']]],
  Z: [68, [['M10 4 L60 4', 'S'], ['M60 4 L8 96', '', 2.1], ['M8 96 L61 96', 'E']]],
  '0': [66, [['M33 4 C16 4 9 24 9 50 C9 76 16 96 33 96'], ['M33 96 C50 96 57 76 57 50 C57 24 50 4 33 4']]],
  '1': [40, [['M8 20 L24 4'], ['M24 2 L24 100', 'e']]],
  '2': [62, [['M11 24 C14 -4 54 -2 52 27 C51 47 26 70 10 96'], ['M10 96 L55 96', 'E']]],
  '3': [60, [['M11 14 C24 -4 52 2 50 25 C49 40 38 48 24 48'], ['M24 48 C62 46 60 96 29 96 C20 96 13 92 9 85']]],
  '4': [66, [['M42 2 L6 68'], ['M6 68 L62 68'], ['M44 2 L44 100', 'e']]],
  '5': [60, [['M50 4 L15 4'], ['M15 4 L13 46 C30 34 53 46 52 69 C51 96 22 102 9 88']]],
  '6': [62, [['M48 4 C22 10 10 36 10 62 C10 84 20 96 32 96 C61 96 61 47 32 47 C22 47 14 53 11 62']]],
  '7': [58, [['M6 4 L53 4', 'S'], ['M53 4 L22 100', '', 1.3]]],
  '8': [62, [['M31 4 C9 4 9 47 31 48 C55 50 61 96 31 96 C1 96 7 50 31 48 C53 47 53 4 31 4']]],
  '9': [62, [['M14 96 C40 90 52 64 52 38 C52 16 42 4 30 4 C1 4 1 53 30 53 C40 53 48 47 51 38']]],
  '.': [22, [['M11 88 L11 99', '', 1.3]]], ',': [22, [['M13 88 C16 100 10 108 6 112', '', 1.2]]], "'": [20, [['M11 0 L9 22', '', 1]]], '’': [20, [['M11 0 L9 22']]],
  ':': [22, [['M11 34 L11 45', '', 1.3], ['M11 88 L11 99', '', 1.3]]], '!': [22, [['M11 0 L11 68'], ['M11 88 L11 99', '', 1.3]]],
  '?': [56, [['M9 16 C20 -4 50 0 48 24 C47 42 28 44 27 68'], ['M27 88 L27 99', '', 1.3]]],
  '-': [40, [['M7 58 L33 58', '', 1.8]]], '—': [70, [['M4 58 L66 58', '', 1.5]]], ' ': [34, []],
};

type P = [number, number];
function sample(d: string): P[] {
  const t = d.match(/[MLC]|-?\d+(\.\d+)?/g)!, pts: P[] = []; let i = 0, c = '';
  const n = () => +t[i++];
  while (i < t.length) {
    if (/[MLC]/.test(t[i])) c = t[i++];
    const last = pts[pts.length - 1];
    if (c === 'M') pts.push([n(), n()]);
    else if (c === 'L') { const x = n(), y = n(), k = Math.max(2, Math.ceil(Math.hypot(x - last[0], y - last[1]) / 8)); const [ax, ay] = last; for (let j = 1; j <= k; j++) pts.push([ax + (x - ax) * j / k, ay + (y - ay) * j / k]); }
    else { const x1 = n(), y1 = n(), x2 = n(), y2 = n(), x = n(), y = n(), [ax, ay] = last; for (let j = 1; j <= 16; j++) { const s = j / 16, m = 1 - s; pts.push([m * m * m * ax + 3 * m * m * s * x1 + 3 * m * s * s * x2 + s * s * s * x, m * m * m * ay + 3 * m * m * s * y1 + 3 * m * s * s * y2 + s * s * s * y]); } }
  }
  return pts;
}

const NIB: P[] = [[0, 4.6], [25, 9], [45, 15], [90, 15.5], [115, 10.5], [135, 6], [160, 4.6], [180, 4.6]];
function nib(dx: number, dy: number) {
  const a = ((Math.atan2(dy, dx) * 180 / Math.PI) % 180 + 180) % 180;
  let i = 1; while (NIB[i][0] < a) i++;
  const [a0, w0] = NIB[i - 1], [a1, w1] = NIB[i];
  return w0 + (w1 - w0) * (a - a0) / (a1 - a0 || 1);
}
/** every polygon gets the same winding so overlaps union under nonzero fill */
function poly(p: P[]) {
  let area = 0; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length]; area += x0 * y1 - x1 * y0; }
  if (area < 0) p.reverse();
  return 'M' + p.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
}

function ink(strokes: Stroke[], heavy: number) {
  let body = '', inline = '';
  for (const [d, serifs = '', weight = 1] of strokes) {
    const p = sample(d), L: P[] = [], R: P[] = [], W: number[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const w = Math.max(3.6, nib(dx, dy) * weight * heavy); W.push(w);
      const nx = -dy / len * w / 2, ny = dx / len * w / 2; L.push([p[i][0] + nx, p[i][1] + ny]); R.push([p[i][0] - nx, p[i][1] - ny]);
    }
    body += poly([...L, ...R.reverse()]);
    // inline engraving along the heavy parts only
    let run = false; for (let i = 2; i < p.length - 2; i++) { if (W[i] > 11.5) { inline += (run ? 'L' : 'M') + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1); run = true; } else run = false; }
    for (const s of serifs) {
      const atEnd = s === 'e' || s === 'E', i = atEnd ? p.length - 1 : 0, [x, y] = p[i], w = W[i];
      if (s === 's' || s === 'e') {
        const top = y < 50, u = top ? 1 : -1, y0 = top ? 0 : 100, hw = w / 2;
        body += poly([[x - hw - 7, y0], [x + hw + 7, y0], [x + hw + 7, y0 + 2.4 * u], [x + hw, y0 + 8 * u], [x - hw, y0 + 8 * u], [x - hw - 7, y0 + 2.4 * u]]);
      } else {
        const out = atEnd ? 1 : -1, up = y > 70 ? 18 : y > 30 ? 10 : 2, dn = y < 30 ? 18 : y > 70 ? 2 : 10;
        body += poly([[x + out * 2, y - up], [x + out * 2, y + dn], [x - out * 2, y + Math.min(dn, 4)], [x - out * 9, y], [x - out * 2, y - Math.min(up, 4)]]);
      }
    }
  }
  return { body, inline };
}

const cache = new Map<string, { body: string; inline: string }>();
export interface LetterOpts { cls?: string; heavy?: number; track?: number; inline?: boolean }
/** SVG string; size it with CSS height. Cap height = 100 viewBox units. */
export function lettering(text: string, o: LetterOpts = {}) {
  const heavy = o.heavy ?? 1, track = o.track ?? 16; let x = 8, i = 0, out = '';
  for (const ch of text.toUpperCase()) {
    const g = G[ch] ?? G[ch.normalize('NFD')[0]] ?? G[' '], key = ch + heavy;
    if (g[1].length) {
      let k = cache.get(key); if (!k) cache.set(key, k = ink(g[1], heavy));
      out += `<g transform="translate(${x} 0)"><g class="gl" style="--i:${i++}"><path class="b" d="${k.body}"/>${o.inline ? `<path class="il" d="${k.inline}"/>` : ''}</g></g>`;
    }
    x += g[0] + track;
  }
  const w = x - track + 8;
  return `<svg class="lt ${o.cls ?? ''}" viewBox="0 -8 ${w} 126" preserveAspectRatio="xMidYMid meet" aria-label="${text.replace(/"/g, '&quot;')}">${out}</svg>`;
}
