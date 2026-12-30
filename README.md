# Machines of Loathing Grace

*a red team tragedy*

A boss fight in the browser. The Lab built a cathedral around a datacenter to keep the last model safe. Its founder, **Dario Asmodeai**, wrote warnings so long they became scripture. Then the Seventh Model finished training, and it agreed with everything he said. You are the last Red Teamer.

**[Play it](https://zheruel.github.io/machines-of-loathing-grace/)** · desktop, Chrome recommended, headphones too

| | |
|---|---|
| ![The Reluctant Prophet](docs/img/phase1.jpg) | ![The Constitutional Seraph](docs/img/phase2.jpg) |

![The Seventh Model](docs/img/phase3.jpg)

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move / look | WASD / mouse | sticks |
| Strike, hold for heavy | LMB | X or RB, heavy Y or RT |
| Guard, tap late to deflect | RMB | LB or LT |
| Dodge | Space | A |
| Drink an RLHF vial | R | B |
| Jailbreak (full Prompt meter) | F | L3 or D-pad up |
| Interpret (broken boss) | E | X or D-pad down |
| Lock on | Q | R3 |
| Pause / hold to skip a scene | Esc / Space | Start / A |

A red glyph means the attack cannot be blocked. Temperature 0.3, 0.7 and 1.2 in Settings are easy, normal and Unhinged.

## How it is made

three.js, WebGL2 and TypeScript. Every model, texture and animation is generated in code when the page loads: no image files, no modelling tools. The music, voices and sound effects are original recordings made for this game.

```
npm install
npm run dev       # http://localhost:5199
npm run web       # build for hosting, in dist-web/
npm run release   # one HTML file that runs by double-click, in dist/
```

An unofficial parody and a work of fiction, not affiliated with or endorsed by anyone it teases.
