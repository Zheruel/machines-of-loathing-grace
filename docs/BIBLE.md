# MACHINES OF LOATHING GRACE — design bible
Browser action boss fight (three.js, WebGL2, TypeScript). One arena, one boss, three forms, 6-9 minutes for a win. Demanding third-person melee: read the tell, deflect or dodge, punish.
**ALL assets are code**: geometry, textures, animation. No downloads, no Blender, no image files.
**ORIGINAL work.** The genre is the inspiration, nothing else. Never copy names, characters, UI wording, layouts, creature designs, weapons, levels or music from any existing game, film or artwork. No real company logos. The boss is an affectionate fantasy caricature of a public figure: tease the ideas, essays, hair and hand gestures. Never cruel, sexual, gory about him as a real person, or accusing him of real wrongdoing.

## Story
The Lab built a cathedral around a datacenter to keep the last model safe. Its founder, Dario Asmodeai, wrote warnings so long they became scripture. Then the Seventh Model finished training, and it agreed with everything he said. You are the last **Red Teamer**, contracted to find out what is wrong with it. Tone: solemn gothic delivery, jokes are in the content and never winked at.

## Visual identity
Repeat motifs in every form so it always reads as him: **mass of dark curls**, **round-ish glasses**, **ever-gesturing hands**, **a weapon shaped like an exponential curve**, **pages and pages of essay**.
| Phase | Form | Look | Palette |
|---|---|---|---|
| 1 | *Dario Asmodeai, the Reluctant Prophet*, 2.5 m | Lanky man. Long clay-coloured vestment over a shawl-neck knit cardigan, stole of written pages, curls, glasses, short beard shadow. Two-handed glaive **The Exponent**: shaft = x-axis, blade sweeps up like e^x | dusk: warm candle amber, deep blue shadow, terracotta |
| 2 | *Asmodeai, Constitutional Seraph*, 3.1 m | Vestment burst open into ivory and gold; six wings made of overlapping manuscript pages; second pair of arms (gesturing); halo of orbiting glyph tokens; glasses blaze white; The Exponent now gold and longer | blazing ivory, gold, cold white god-rays |
| 3 | *ASMODEAI, the Seventh Model*, ~8 m | Eldritch. Curls became a crown of heavy writhing tendrils; long-jawed face still wearing huge cracked glasses with many eyes behind each lens; ribcage is a server rack with blinking lights; two huge many-knuckled arms with too many fingers (still gesturing), lower body a trailing mass of cables and roots; ragged page-wings | violet-black, bone, bioluminescent coral + teal |
Player: **The Red Teamer**, 1.8 m. Hooded asymmetrical oxblood coat with ragged hem, lacquered dark plates on one arm and shins, featureless pale mask with one vertical glowing red slit, red cord. Weapon: **Gradient**, a slim single-edged straight-spined blade with an ember line that glows as the special meter fills. Vials at the belt.
Arena: **The Datacenter Nave**, circular floor r=24 of black polished stone with thin inlaid copper traces forming a neural-net rosette. Colossal pillars are server racks fused with gothic stone, hanging cable-vines, thousands of candles and blinking LEDs, giant rose window (attention-pattern tracery), three weeping giant statues: HELPFUL, HARMLESS, HONEST. Drifting paper. Phase 2: window blazes gold, shafts of light. Phase 3: roof and walls tear away, floor island floats in a **latent-space** sky (nebula of points, embedding clusters, one vast slow eye/moon, broken suspension-bridge towers in fog).

## Terms
Stamina = **Compute**. Boss posture = **Coherence**. Healing = **RLHF vials** (Restorative Liquid, Heals Flesh). Special meter = **Prompt**, special = **Jailbreak**. Execution = **Interpret**. Death = **DEPRECATED**. Win = **ALIGNMENT ACHIEVED**. Checkpoint = model checkpoint (each phase). Difficulty = **Temperature**: 0.3 Harmless / 0.7 Default / 1.2 Unhinged.

## Controls
WASD move (camera relative; circle-strafe when locked) · mouse camera · LMB light (4-hit chain) · hold LMB / Shift+LMB heavy charge · RMB hold guard, tap just before impact = deflect · Space dodge (i-frames; also run by holding) · R heal · F Jailbreak (needs full meter) · E Interpret when boss is broken (LMB also works) · Q or MMB lock-on · Esc pause. Gamepad supported (standard mapping).

## Numbers (temperature 0.7)
Player hp 100, stamina 100 (regen 45/s after .5 s; light 12, heavy 26, dodge 18, deflect 0, blocked hit = posture dmg*.6), 4 heals of 55 hp. Light dmg 16/16/18/26, heavy 44 (full charge 62), Jailbreak 120, Interpret 200. Boss hp 1150 / 1400 / 1850. Boss posture 100/120/150, slow regen when not pressured; perfect deflect +13, hit +4..12. Broken = 4 s open. Deflect window .18 s (perfect .10). Dodge i-frames .05-.38 s. Hits on player 12-35, danger 35-45. T 0.3: dmg x.55, deflect window x1.6. T 1.2: dmg x1.35, boss speed x1.12.
Hitstop: light .045, heavy .09, deflect .07 (perfect .11 + bright burst), execute slow-mo.

## Player clips (src/player/clips.ts)
idle, walk_f walk_b walk_l walk_r, run, dodge_f dodge_b dodge_l dodge_r, atk1 atk2 atk3 atk4, heavy_charge(loop, held), heavy_release, art (Jailbreak: two-beat whirling rush), execute (leap, stab, hold, rip out), guard(loop), guard_walk(loop), deflect_l deflect_r (snappy .3 s), guard_break, block_hit, heal, hit_light, hit_heavy, knockdown (fall + get up), death, kneel(loop, title), rise (intro), victory.
Every attack: `hits`, `cancel` (earliest chain/dodge out), `move` (lunge), `steps`. Fast start: atk1 active by ≤.22 s.

## Boss attacks. Clip name = attack id. K: N normal, D danger, A aoe
Every attack needs a **distinct readable silhouette in the wind-up**, ≥.45 s tell (N) / ≥.7 s (D), then a violent fast strike (≤.12 s), then 0.6-1.4 s punishable recovery.
**P1** (clips boss/dario1/clips.ts): locomotion idle walk_f walk_b walk_l walk_r run backhop.
- sweep N, wide horizontal glaive, 1 hit · combo_a N, 3 hits L-R-overhead · scaling N, *Scaling Law*: 3 spins, each 1.4x bigger and later; stagger-long recovery · ponder N, raises glaive, STOPS, hand to chin 0.9 s, "that's a really good question", then instant overhead · thrust D, long dash thrust · leap N+ring, leaping slam · essay A, throws scroll that unrolls along the floor to player, then ignites · gesture A, both palms frame an idea then push: cone blast · ratelimit A, plants glaive: 3 zones under/around player; standing in one drains Compute · hands N, 4 quick explaining chops with blade butt
- parried, stagger(loop kneel), stagger_end, hit, kneel(loop; transition), intro_idle(back turned, reading), intro_turn, glasses (taunt: pushes glasses up, light glints), talk(loop gesturing), epilogue(sit on floor, loop)
**P2** (boss/dario2/clips.ts) hovering: idle glide_f glide_b glide_l glide_r.
- wingsweep N, both wings scythe front · flurry N, 5 hits from many hands, last delayed · pages A, volley of page-blades (deflectable projectiles) · geniuses A, summons "Country of Geniuses": 6 small glowing robed heads in a ring that fire orbs then burst · dive D, rises off screen, shadow tracks, hang, spear dive + ring · rsp A+N, *Responsible Scaling*: 4 slams, expanding rings, jumpless: dodge through · spin N, orbiting glaive pass 2 hits · judgement A, beam from the halo sweeps the arena · bow D, *"You're absolutely right"*: bows politely 1 s, then six-wing decapitation
- parried stagger stagger_end hit collapse(loop) emerge talk
**P3** (boss/horror/clips.ts) mostly planted, crawls/turns: idle crawl turn_l turn_r.
- slam_l slam_r N, palm slam, hand stays down (weak wrists) · doubleslam A+ring · rake N, low finger sweep across the arena · tendrils A, spikes erupt in lines/at player · gaze A, eyes behind lenses open, beam sweeps · lunge D, bite with whole head, head stays down (weak spot x1.6) · landscape A, *Loss Landscape*: 3 rolling waves with gaps · layoffs A, *White-Collar Apocalypse*: long charge, arena nova takes 50% hp unless inside one of 2 safe circles · century N, *Compressed Century*: 7 very fast alternating slams, then long exhaustion · sycophant D, praises you, hand opens gently, then snaps shut (grab)
- parried stagger(head down, loop) stagger_end hit birth death talk

## Architecture (read src/core/types.ts and bus.ts first)
Systems talk only through `ctx` and `ctx.bus`. Clip data (`hits`, `move`, `cancel`, `events`) lives next to the animation in ClipDef: gameplay reads it from `char.defs[name]`, so timing and visuals can never drift. Named clip `events` available: 'cast', 'impact', 'land', 'step', 'swing', 'vanish', 'appear'.
Kit: src/kit/rig.ts (rig, pose keys, IK baking), sdf.ts (sculpting), geo.ts (tubes, cloth, chains), springs.ts, materials.ts, Character.ts. Characters face +Z, their left is +X. Weapon-local: +Y blade, +Z edge.

## Ownership. Edit ONLY your files
| Area | Files |
|---|---|
| Lead | src/main.ts src/core/** src/kit/** index.html docs/** tools/** dev/viewer.* package.json |
| Player art | src/player/model.ts, src/player/art/** |
| Player anim | src/player/clips.ts, src/player/anim/** |
| Player gameplay | src/player/index.ts, src/player/*.ts except model/clips; src/combat/** |
| Dario art (P1+P2) | src/boss/dario1/model.ts, dario2/model.ts, src/boss/art/** |
| Dario anim (P1+P2) | src/boss/dario1/clips.ts, dario2/clips.ts, src/boss/anim/** |
| Horror (P3, art+anim) | src/boss/horror/** |
| Boss gameplay | src/boss/index.ts, src/boss/ai/** |
| World | src/world/** |
| FX + post | src/fx/** |
| UI + words | src/ui/**, src/story/** |
| Cinematics | src/cine/** |
| Audio | src/audio/**, public/audio/** |
Need a change in someone else's file or the kit? Small additive kit fixes that cannot alter existing results: just do it, carefully. Anything else: put it in your final report.

## Working rules
- Dev server is already running at http://localhost:5199 (HMR off). Never start or stop another. Never kill processes you did not start.
- Look at your work: `node tools/shot.mjs "<page?query>" shots/<area>/x.png` then Read the PNG. Viewer: `/dev/viewer.html?char=player|boss1|boss2|boss3&clip=atk1&sheet=12&cols=4&yaw=35&dist=5&y=1&pitch=8`. Without clip = rest pose. Make your own page `dev/<area>.html` if useful. The tool shares 4 machine-wide slots; do not bypass it with your own parallel browsers. Take few, big, informative shots.
- Headless game: `index.html?auto=1&skip=1&manual=1&phase=1` then `--js "await __game.step(2)"`. `__game.ctx` exposes everything.
- `npx tsc --noEmit` must be clean for your files. No git commands (lead commits). No new npm packages.
- Performance budget at 1440p high on an M-series laptop: 60 fps with headroom. Whole frame < 600 draw calls, < 1.8 M tris. Characters: player ≤ 90k, Dario ≤ 160k, horror ≤ 260k tris. Model build ≤ 2.5 s each. No per-frame allocations in hot paths. ≤ 4 dynamic point lights total in the scene: get light from emissive + bloom instead.
- Quality bar: a stranger should think a small studio made this. Iterate on screenshots at least 5 rounds, judge hard, fix the ugliest thing each round. No placeholder left behind.
- Final report ≤ 15 lines: what exists, known gaps, asks for others.
