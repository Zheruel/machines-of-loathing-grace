/** All player combat numbers in one place (bible: "Numbers"). Seconds, metres, points. */
export const T = {
  buffer: .22,
  hp: 100, stamina: 100, posture: 100, heals: 4, heal: 55,
  regen: 45, regenDelay: .5, regenBusy: .5 /* regen multiplier while guarding or running */,
  cost: { light: 12, heavy: 26, dodge: 18 }, blockCost: .6 /* × hit.posture, off stamina and onto player posture */, chip: .3 /* blocked aoe damage */,
  postureDecay: 14, postureDelay: 1.2,
  light: [16, 16, 18, 26], lightPosture: [4, 4, 5, 8], heavy: 44, heavyFull: 62, heavyPosture: 9, heavyFullPosture: 12, art: 120, artPosture: 24, execute: 200,
  chargeMin: .16, chargeFull: .8, chargeMax: 1.7, holdToCharge: .19,
  deflect: .18, perfect: .10, deflectPosture: 7, perfectPosture: 13, projectilePosture: .4 /* × when a projectile is deflected */, guardMin: .2 /* a tap still guards this long */,
  iFrom: .05, iTo: .38, justDodge: .3 /* a hit evaded this early in the roll counts as "just" */,
  gain: { light: .035, heavy: .07, deflect: .05, perfect: .09, justDodge: .08 },
  stop: { light: .045, heavy: .09, art: .07, deflect: .07, perfect: .11, hurt: .05, hurtHeavy: .09 },
  mercy: { light: .35, heavy: .5 } /* no second hit this soon after being hit */,
  speed: { walk: 3.1, back: 2.2, side: 2.4, guard: 1.5, heal: 1.5, run: 6.3 },
  knock: { light: .35, heavy: .9, launch: 2 } /* metres pushed on top of the clip's own travel */,
  blade: { base: .06, tip: 1.0, fat: .13 /* forgiveness radius */ },
};
export const tempDeflect = (t: number) => t <= .3 ? 1.6 : 1;
