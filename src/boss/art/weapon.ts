/** The Exponent: shaft is the x-axis (ticks, arrowhead), cutting edge is literally z = a·e^(k·y). */
import * as THREE from 'three'; import type { V3 } from '../../kit/rig'; import { type Mat } from '../../kit/sdf'; import { dress, tube, sheet } from '../../kit/geo'; import { type Art, type G, T, tex, uvs, mix, ss } from './lib'; import type { BladeSeg } from './rigs';
export function weaponGeo(A: Art, B: BladeSeg, o: { steel: string; shaft: string; gold: string; glow: number }): G[] {
  const O = A.rig.rest.weaponR, P = (x: number, y: number, z: number): V3 => [O.x + x, O.y + y, O.z + z], g: G[] = [], K = (B.tip - B.base) / 1.3, gold: Mat = { color: o.gold, rough: .3, metal: 1 }, W = 'weaponR', put = (q: G, m: Mat, id?: number, tint?: any) => { const d = dress(q, A.rig, m, W, tint); g.push(id === undefined ? d : tex(d, id)); return d; };
  const a = B.baseOffset[2], k = Math.log(B.tipOffset[2] / a) / (B.tip - B.base), end = B.base + .70 * K, zt = B.tipOffset[2], k2 = Math.log(zt / .02 + 1) / (B.tip - end);
  // shaft + leather grips
  const r0 = .0165 * K; put(tube([P(0, B.butt + .05, 0), P(0, 0, 0), P(0, end - .02, 0)], () => r0, { seg: 30, sides: 10 }), { color: o.shaft, rough: .45, tex: 'bone' }, o.glow ? T.gild : undefined);
  for (const [c, h] of [[0, .17], [-.52 * K, .15]] as const) put(tube([P(0, c - h, 0), P(0, c, 0), P(0, c + h, 0)], t => r0 * 1.22 + .0016 * Math.sin(t * 95), { seg: 64, sides: 10 }), { color: '#2b1c18', rough: .8, tex: 'leather' });
  // ticks: every 10 cm, long ones every 50
  for (let i = Math.ceil((B.butt + .12) / .1); i * .1 < B.base + .1; i++) { const y = i * .1, big = i % 5 === 0; if (Math.abs(y) < .18 || Math.abs(y + .52 * K) < .16) continue; const t = new THREE.TorusGeometry(r0 * 1.06, big ? .0055 * K : .0026 * K, 6, 14); t.rotateX(Math.PI / 2); t.translate(...P(0, y, 0)); put(t, gold, T.gild); if (big) { const b = new THREE.BoxGeometry(.006 * K, .009 * K, .085 * K); b.translate(...P(0, y, 0)); put(b, gold, T.gild); } else { const b = new THREE.BoxGeometry(.004 * K, .005 * K, .05 * K); b.translate(...P(0, y, 0)); put(b, gold, T.gild); } }
  // butt: weighted origin node
  { const s = new THREE.OctahedronGeometry(.038 * K, 1); s.scale(1, 1.3, 1); s.translate(...P(0, B.butt + .045, 0)); put(s, gold, T.gild); const c = new THREE.CylinderGeometry(r0 * 1.5, r0 * 1.15, .07 * K, 12); c.translate(...P(0, B.butt + .11, 0)); put(c, gold, T.gild); }
  // axis arrowhead, passes through the blade
  { const L = .20 * K, h = sheet((u, v) => { const an = u * Math.PI * 2, r = v < .28 ? mix(r0 * 1.2, .036 * K, v / .28) : .036 * K * (1 - (v - .28) / .72); return P(Math.sin(an) * r * .55, end - .05 + v * L, Math.cos(an) * r); }, 12, 10, 0, true); put(h, gold, T.gild); }
  // collar where the curve leaves the axis
  put(tube([P(0, B.base - .10 * K, 0), P(0, B.base - .02, 0), P(0, B.base + .09 * K, .004)], t => r0 * (1.25 + .55 * Math.sin(t * Math.PI)) + .002 * Math.sin(t * 40), { seg: 26, sides: 12 }), gold, T.gild);
  // blade: loop u: edge → back on +X side, back → edge on −X side
  const edge = (t: number): [number, number] => { const y = B.base + (B.tip - B.base) * t; return [y, a * Math.exp(k * (y - B.base))]; }, back = (t: number): [number, number] => { const s = Math.pow(t, .8), y = mix(end, B.tip, s); return [y, .02 * (Math.exp(k2 * (y - end)) - 1) - (1 - s) * .012]; };
  const f = (t: number, w: number, side: number): V3 => { const e = edge(t), b = back(t), W2 = Math.hypot(b[0] - e[0], b[1] - e[1]), th = Math.min(.017 * K, W2 * .16) * (w < .16 ? w / .16 * .55 : w < .8 ? mix(.55, 1, (w - .16) / .64) : mix(1, .5, (w - .8) / .2)); return P(side * th, mix(e[0], b[0], w), mix(e[1], b[1], w)); };
  for (const sd of [1, -1]) { const ws = [0, .05, .15, .17, .3, .5, .7, .8, .9, 1], q = sheet((u, v) => { const i = u * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(i)), w = mix(ws[j], ws[j + 1], i - j); return f(1 - Math.pow(1 - v, 1.25) * .999, sd > 0 ? w : 1 - w, sd); }, ws.length - 1, 56); if (sd < 0) { const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = uv.getX(i) * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(x)); uv.setX(i, mix(ws[j], ws[j + 1], x - j)); } put(q, { color: o.steel, rough: .3, metal: 1, emissive: 0 }, T.blade); }
  put(sheet((u, v) => { const t = 1 - Math.pow(1 - v, 1.25) * .999; return f(t, 1, mix(1, -1, u)); }, 1, 56), { color: o.steel, rough: .4, metal: 1 }, T.gild);
  // area-under-the-curve struts
  void ss; void uvs; return g; }
