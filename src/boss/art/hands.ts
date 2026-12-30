/** Long expressive hands, separate fingers, relaxed rest pose. Built for the left side and mirrored. */
import type { V3 } from '../../kit/rig'; import { meshSDF, cap, ell, type Mat, type Prim } from '../../kit/sdf'; import { type Art, type G, T, tex, uvs, both, add3, mul3, norm3 } from './lib';
const F: V3 = [.574, -.819, 0], N: V3 = [-.819, -.574, 0], Z: V3 = [0, 0, 1];
/** tag '' = main hands, '2' = second pair */
export function handGeo(A: Art, tag: '' | '2', o: { skin: string; nail: string; forearm?: number }): G[] {
  const b = (n: string) => n + tag + 'L', S = A.S, w = A.R(b('hand')), kn = A.R(b('fing')), sk: Mat = { color: o.skin, rough: .55 }, none = 0; void none;
  const at = (f: number, z: number, n: number, from = w): V3 => add3(add3(add3(from, F, f), Z, z), N, n), m = (p: V3) => mul3(p, S), c = (p: V3, q: V3, r: number, r2: number, bone: Prim['bone'], k = .006, mt = sk, op?: Prim['op']) => cap(m(p), m(q), r * S, r2 * S, bone, mt, k * S, op);
  const off = -.012, ps: Prim[] = []; // back of the hand sits outside the grip axis
  ps.push(c(at(-.02, -.002, -.003), at(.018, .0, off), .0185, .019, b('hand'), .01));
  const fingers: [string, string, number, number, number, number, number][] = [ // base, tip bone, z, L1, L2, L3, r
    [b('index'), b('indexTip'), .0270, .0440, .0290, .0230, .0088], [b('fing'), b('tip'), .0085, .0480, .0330, .0245, .0091], [b('fing'), b('tip'), -.0098, .0450, .0310, .0235, .0086], [b('fing'), b('tip'), -.0270, .0360, .0245, .0205, .0076]];
  for (const [B, TP, z, l1, l2, l3, r] of fingers) { const pink = z < -.02 ? -.006 : 0, spread = z * .16, d0 = norm3(add3(F, Z, spread)), k0: V3 = at(pink, z, off, [kn[0], kn[1], w[2] + .002]);
    ps.push(c(at(.012, z * .55, off), k0, .0125, .0112, b('hand'), .014));
    ps.push(c(k0, add3(k0, d0, .001), r * 1.22, r * 1.22, B, .008)); const p1 = add3(k0, d0, l1), d1 = norm3(add3(d0, N, .22)), p2 = add3(p1, d1, l2), d2 = norm3(add3(d0, N, .48)), p3 = add3(p2, d2, l3);
    ps.push(c(k0, p1, r * 1.08, r * .98, B, .005), c(p1, add3(p1, d1, .0005), r * 1.07, r * 1.07, TP, .004), c(p1, p2, r * .97, r * .88, TP, .003), c(p2, add3(p2, d2, .0005), r * .96, r * .96, TP, .003), c(p2, p3, r * .87, r * .70, TP, .003)); }
  // palm pads, thumb
  ps.push(c(at(.030, -.022, off + .007), at(.066, -.024, off + .006), .0125, .011, b('hand'), .014), c(at(.018, .016, off + .008), at(.050, .028, off + .008), .0150, .0120, b('hand'), .012));
  const t0 = at(.020, .024, off + .010), dt = norm3(add3(add3(mul3(F, .70), Z, .66), N, .30)), t1 = add3(t0, dt, .036), dt1 = norm3(add3(dt, F, .35)), t2 = add3(t1, dt1, .031), dt2 = norm3(add3(dt, F, .75)), t3 = add3(t2, dt2, .022);
  ps.push(c(t0, t1, .0135, .0108, b('thumb'), .010), c(t1, t2, .0108, .0098, b('thumb'), .004), c(t2, t3, .0104, .0082, b('thumb'), .004));
  const fr = o.forearm ?? 0; if (fr) { const e = A.R(b('fore')), a = A.R(b('arm')), d = norm3(add3(w, e, -1)); ps.push(c(add3(w, d, -.02), add3(e, d, .09), .0205, .0355, b('fore'), .02), c(add3(e, d, .09), e, .0355, .0310, b('fore'), .02)); if (fr > 1) ps.push(c(e, add3(a, add3(e, a, -1), .45), .031, .040, b('arm'), .02), c(add3(a, add3(e, a, -1), .45), a, .040, .047, b('arm'), .02), ell(m(a), mul3([.052, .056, .050], S), b('arm'), sk, .02 * S)); }
  const parts = [meshSDF(ps.filter(p => fr < 1 || !(p.kind === 'capsule' && [b('fore'), b('arm')].includes(p.bone as string)) && p.bone !== b('arm')), A.rig, { res: (tag ? .0061 : .0051) * S, ao: .016 * S, weightSharp: 260 / S, pad: .008 })];
  if (fr) parts.push(meshSDF(ps.filter(p => p.bone === b('fore') || p.bone === b('arm')), A.rig, { res: .015 * S, ao: .05 * S, weightSharp: 45, displace: () => 0 }));
  return parts.flatMap(g => both(uvs(tex(g, T.skin), () => [0, .12]), A.rig)); }
