# Dario rigs (FROZEN: animate on these)
Source: src/boss/art/rigs.ts. Model space, metres, +Z forward, +X = his left, all rest rotations identity. Spring chains (names starting skirt/stole/curl) are driven by springs: never key them.

## Conventions
- **Finger curl**: LEFT = rotate **z negative**, RIGHT = rotate **z positive** (fist: fing 75, tip 85, thumb ~30 + a little y). `fing` = all four knuckles, `tip` = second joint of middle/ring/pinky, `index` (child of fing) and `indexTip` = index finger. Fist but pointing: fing 75, tip 85, index -75. Spread hand flat: z +10 (L). Any hand on the glaive needs the fist. Rest pose is a relaxed, slightly open hand.
- Hand rest: fingers point down-out along the forearm, thumb side = +Z, palm faces the thigh. Glaive runs through the palm along the hand's Z.
- **Face**: `jaw` x+ opens (max 18). `lidL/R` x+ closes (55 = shut; -12 = wide open). Blinking is automatic: only key lids for expressions. `eyeL/R` aim. `browL/R` z tilts, or move with `post`. `glasses` pivots at the bridge: glasses taunt = post-move it ~1.5 cm up/back in y/z as the finger pushes. x+ = slides down the nose.
- **Weapon** at weaponR, +Y to blade, +Z edge. Blade segment BLADE1 / BLADE2, exported from model.ts. Shaft usable for the off hand: P1 y -0.8..0.65, P2 y -1..0.8. Never let the butt (-0.9 / -1.1) go through the floor. The blade hooks toward +Z by 0.62 / 0.78 m at the tip.
- P1 BLADE1 = {"base":0.75,"tip":2.05,"baseOffset":[0,0,0.03],"tipOffset":[0,0,0.62],"butt":-0.9}
- P2 BLADE2 = {"base":0.92,"tip":2.52,"baseOffset":[0,0,0.04],"tipOffset":[0,0,0.78],"butt":-1.1}
- **P2 extra IK**: `hand2L`, `hand2R` (same rest direction as main hands, so rotations carry over). Keep them apart from the main arms, in front of the chest or raised to the sides.
- **P2 wings**: `wing{A top,B middle,C bottom}{L,R}_{0,1,2}`. Rest = open. Left wing: rot z+ raises, z- lowers; y+ sweeps back, y- sweeps FORWARD. Right wing: mirror both signs. Distribute over the 3 joints for whip (tip lags). Page feathers reach ~1 m past joint 2 and have automatic flutter.
- **P2 halo**: child of head, z rotation is automatic: do not key it (tilt x/y is fine).
- P2 hovers: lift with `hips`, point the feet (foot x+ 50..60), one knee slightly bent, legs trailing back.

## BOSS1_RIG (2.5 m)
| bone | parent | x | y | z |
|---|---|---|---|---|
| root | - | 0.000 | 0.000 | 0.000 |
| hips | root | 0.000 | 1.466 | 0.000 |
| spine | hips | 0.000 | 1.632 | 0.007 |
| chest | spine | 0.000 | 1.868 | 0.000 |
| neck | chest | 0.000 | 2.188 | -0.014 |
| head | neck | 0.000 | 2.299 | 0.014 |
| jaw | head | 0.000 | 2.354 | 0.028 |
| clavL | chest | 0.062 | 2.118 | 0.000 |
| armL | clavL | 0.257 | 2.125 | -0.014 |
| foreL | armL | 0.511 | 1.762 | -0.021 |
| handL | foreL | 0.748 | 1.425 | 0.000 |
| fingL | handL | 0.820 | 1.320 | 0.007 |
| thumbL | handL | 0.765 | 1.383 | 0.042 |
| weaponL | handL | 0.804 | 1.345 | 0.017 |
| thighL | hips | 0.132 | 1.410 | 0.000 |
| shinL | thighL | 0.146 | 0.750 | 0.021 |
| footL | shinL | 0.153 | 0.118 | -0.021 |
| toeL | footL | 0.160 | 0.035 | 0.167 |
| clavR | chest | -0.062 | 2.118 | 0.000 |
| armR | clavR | -0.257 | 2.125 | -0.014 |
| foreR | armR | -0.511 | 1.762 | -0.021 |
| handR | foreR | -0.748 | 1.425 | 0.000 |
| fingR | handR | -0.820 | 1.320 | 0.007 |
| thumbR | handR | -0.765 | 1.383 | 0.042 |
| weaponR | handR | -0.804 | 1.345 | 0.017 |
| thighR | hips | -0.132 | 1.410 | 0.000 |
| shinR | thighR | -0.146 | 0.750 | 0.021 |
| footR | shinR | -0.153 | 0.118 | -0.021 |
| toeR | footR | -0.160 | 0.035 | 0.167 |
| glasses | head | 0.000 | 2.435 | 0.160 |
| eyeL | head | 0.047 | 2.435 | 0.106 |
| lidL | head | 0.047 | 2.435 | 0.106 |
| browL | head | 0.050 | 2.477 | 0.132 |
| tipL | fingL | 0.856 | 1.269 | -0.004 |
| indexL | fingL | 0.820 | 1.320 | 0.044 |
| indexTipL | indexL | 0.855 | 1.271 | 0.047 |
| eyeR | head | -0.047 | 2.435 | 0.106 |
| lidR | head | -0.047 | 2.435 | 0.106 |
| browR | head | -0.050 | 2.477 | 0.132 |
| tipR | fingR | -0.856 | 1.269 | -0.004 |
| indexR | fingR | -0.820 | 1.320 | 0.044 |
| indexTipR | indexR | -0.855 | 1.271 | 0.047 |

## BOSS2_RIG (3.1 m)
| bone | parent | x | y | z |
|---|---|---|---|---|
| root | - | 0.000 | 0.000 | 0.000 |
| hips | root | 0.000 | 1.817 | 0.000 |
| spine | hips | 0.000 | 2.024 | 0.009 |
| chest | spine | 0.000 | 2.317 | 0.000 |
| neck | chest | 0.000 | 2.713 | -0.017 |
| head | neck | 0.000 | 2.851 | 0.017 |
| jaw | head | 0.000 | 2.920 | 0.034 |
| clavL | chest | 0.077 | 2.627 | 0.000 |
| armL | clavL | 0.319 | 2.635 | -0.017 |
| foreL | armL | 0.634 | 2.185 | -0.026 |
| handL | foreL | 0.928 | 1.766 | 0.000 |
| fingL | handL | 1.017 | 1.637 | 0.009 |
| thumbL | handL | 0.948 | 1.715 | 0.052 |
| weaponL | handL | 0.996 | 1.668 | 0.021 |
| thighL | hips | 0.164 | 1.748 | 0.000 |
| shinL | thighL | 0.181 | 0.930 | 0.026 |
| footL | shinL | 0.189 | 0.146 | -0.026 |
| toeL | footL | 0.198 | 0.043 | 0.207 |
| clavR | chest | -0.077 | 2.627 | 0.000 |
| armR | clavR | -0.319 | 2.635 | -0.017 |
| foreR | armR | -0.634 | 2.185 | -0.026 |
| handR | foreR | -0.928 | 1.766 | 0.000 |
| fingR | handR | -1.017 | 1.637 | 0.009 |
| thumbR | handR | -0.948 | 1.715 | 0.052 |
| weaponR | handR | -0.996 | 1.668 | 0.021 |
| thighR | hips | -0.164 | 1.748 | 0.000 |
| shinR | thighR | -0.181 | 0.930 | 0.026 |
| footR | shinR | -0.189 | 0.146 | -0.026 |
| toeR | footR | -0.198 | 0.043 | 0.207 |
| glasses | head | 0.000 | 3.019 | 0.198 |
| eyeL | head | 0.059 | 3.019 | 0.131 |
| lidL | head | 0.059 | 3.019 | 0.131 |
| browL | head | 0.062 | 3.071 | 0.164 |
| tipL | fingL | 1.062 | 1.574 | -0.005 |
| indexL | fingL | 1.017 | 1.637 | 0.055 |
| indexTipL | indexL | 1.060 | 1.577 | 0.059 |
| eyeR | head | -0.059 | 3.019 | 0.131 |
| lidR | head | -0.059 | 3.019 | 0.131 |
| browR | head | -0.062 | 3.071 | 0.164 |
| tipR | fingR | -1.062 | 1.574 | -0.005 |
| indexR | fingR | -1.017 | 1.637 | 0.055 |
| indexTipR | indexR | -1.060 | 1.577 | 0.059 |
| clav2L | chest | 0.086 | 2.386 | 0.034 |
| arm2L | clav2L | 0.258 | 2.368 | 0.060 |
| fore2L | arm2L | 0.540 | 1.966 | 0.052 |
| hand2L | fore2L | 0.802 | 1.593 | 0.078 |
| fing2L | hand2L | 0.892 | 1.464 | 0.086 |
| tip2L | fing2L | 0.937 | 1.400 | 0.072 |
| index2L | fing2L | 0.892 | 1.464 | 0.133 |
| indexTip2L | index2L | 0.935 | 1.403 | 0.136 |
| thumb2L | hand2L | 0.833 | 1.549 | 0.129 |
| wingAL_0 | chest | 0.100 | 2.620 | -0.200 |
| wingAL_1 | wingAL_0 | 0.620 | 3.150 | -0.420 |
| wingAL_2 | wingAL_1 | 1.450 | 3.450 | -0.480 |
| wingBL_0 | chest | 0.110 | 2.420 | -0.210 |
| wingBL_1 | wingBL_0 | 0.850 | 2.600 | -0.450 |
| wingBL_2 | wingBL_1 | 1.700 | 2.550 | -0.520 |
| wingCL_0 | chest | 0.100 | 2.200 | -0.200 |
| wingCL_1 | wingCL_0 | 0.650 | 1.950 | -0.420 |
| wingCL_2 | wingCL_1 | 1.250 | 1.450 | -0.500 |
| clav2R | chest | -0.086 | 2.386 | 0.034 |
| arm2R | clav2R | -0.258 | 2.368 | 0.060 |
| fore2R | arm2R | -0.540 | 1.966 | 0.052 |
| hand2R | fore2R | -0.802 | 1.593 | 0.078 |
| fing2R | hand2R | -0.892 | 1.464 | 0.086 |
| tip2R | fing2R | -0.937 | 1.400 | 0.072 |
| index2R | fing2R | -0.892 | 1.464 | 0.133 |
| indexTip2R | index2R | -0.935 | 1.403 | 0.136 |
| thumb2R | hand2R | -0.833 | 1.549 | 0.129 |
| wingAR_0 | chest | -0.100 | 2.620 | -0.200 |
| wingAR_1 | wingAR_0 | -0.620 | 3.150 | -0.420 |
| wingAR_2 | wingAR_1 | -1.450 | 3.450 | -0.480 |
| wingBR_0 | chest | -0.110 | 2.420 | -0.210 |
| wingBR_1 | wingBR_0 | -0.850 | 2.600 | -0.450 |
| wingBR_2 | wingBR_1 | -1.700 | 2.550 | -0.520 |
| wingCR_0 | chest | -0.100 | 2.200 | -0.200 |
| wingCR_1 | wingCR_0 | -0.650 | 1.950 | -0.420 |
| wingCR_2 | wingCR_1 | -1.250 | 1.450 | -0.500 |
| halo | head | 0.000 | 3.075 | -0.310 |
