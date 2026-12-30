# Cinematic cues (`cine:cue` → `{ name }`)
Emitted by src/cine/scenes.ts. Times are seconds from the start of the cinematic with silent (estimated) line lengths. Everything is anchored to the voice lines, so with real voice files the times stretch but the order and the picture never change. Every cinematic, watched or skipped, ends with `cine_end`: **stop any cinematic voice or loop there**.

Voice lines are played by the cinematics through `ctx.audio.say(id)` (ids in CINE_IDS). `say` must return the length in seconds, 0 if absent.
Music calls made here: `none` at the start of the intro, `p2` at `wings`, `none` at `cut_off`, `p3` at `scale`, `ending` when the epilogue passage starts.

| Cinematic | ~t | Cue | What it should be |
|---|---|---|---|
| intro (46 s) | 0.0 | intro_dark | room tone in the dark, distant fans |
| | 0.0 | intro_candles | close candle flames |
| | 5.9 | intro_nave | wide air, huge reverb, server hum |
| | 10.4 | intro_player | leather, cord, a breath behind the mask |
| | 12.5 | intro_rise | stands up, blade off the stone |
| | 18.4 | intro_turn | paper lowered, robe turning, glaive taken (3 s after) |
| | 32.0 | intro_glasses | small glass glint |
| | 36.6 | intro_glaive | The Exponent raised, rising tone |
| | 39.7 | name_1 | name card hit |
| 1→2 (32 s) | 0.0 | t12_kneel | knees on stone, panting |
| | 2.5 | fans_stop | **every fan and hum winds down to nothing**, silence until rollout |
| | 11.2, 15.4 | we_agree | soft choir breath, light swell. Same sound both times |
| | 19.6 | rollout | rising choir and light, 4 s |
| | 22.7 | vestment_burst | cloth tearing into paper |
| | 23.6 | wings | white-gold impact, six wings unfold over 2 s |
| | 27.6 | name_2 | name card hit |
| 2→3 (39 s) | 0.0 | t23_collapse | gold feathers and paper settling |
| | 6.4, 12.5, 22.9 | voice | sub drop: the Seventh Model is speaking |
| | 22.1 | cut_off | hard digital cut, then 0.5 s of nothing |
| | 26.4 | shatter | **the roof tears away**, 3 s+ |
| | 28.7 | birth | a hand slams at +0.74 s, the other at +1.28 s, body rises |
| | 32.5 | first_eye | wet click, many lids |
| | 33.3 | scale | roar, full size |
| | 34.7 | name_3 | name card hit |
| ending (54 s + 27-33 s) | 0.0 | end_unravel | recoil, groan |
| | 1.9, 6.0 | end_fall | huge body hits the floor |
| | 5.2 | end_pages | it comes apart as thousands of pages, 4 s |
| | 9.7 | end_floor | quiet, wind, dawn |
| | 14.2 | end_lamp | desk lamp hum |
| | 29.4 | end_good_chapter | the one warm chord |
| | 38.4 | end_book | paper weight, hands |
| | 47.6 | end_wide | air |
| | 53.6 | choice, choice_align / choice_deprecate | waits for the player |
| align | 54.7 | racks_wake | fans spin up one bay at a time over ~10 s, gentle |
| | 65.1 | rack_reply | a ripple of beeps runs past: it disagrees |
| | 68.2 | door | far door opens, morning |
| deprecate | 54.7 | racks_sleep | all fans running |
| | 56.7 → 68.6 | rack_off (x20) | one relay clunk per row, every ~0.65 s, getting nearer |
| | 70.0 | door | far door opens, wind, morning |
| both | 72.4 / 78.8 | victory | ALIGNMENT ACHIEVED |
