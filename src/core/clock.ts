import type { Clock } from './types';
export class GameClock implements Clock { time = 0; raw = 0; scale = 1; private stop = 0; private slowT = 0; private slowS = 1; paused = false;
  hitstop(s: number) { this.stop = Math.max(this.stop, s); } slowmo(s: number, sec: number) { this.slowS = s; this.slowT = sec; }
  tick(raw: number) { this.raw += raw; if (this.paused) { this.scale = 0; return 0; } let t = 1; if (this.stop > 0) { this.stop -= raw; t = .02; } else if (this.slowT > 0) { this.slowT -= raw; t = this.slowS; } this.scale = t < this.scale ? t : Math.min(t, this.scale + raw * 6); if (t === .02) this.scale = t; const dt = raw * this.scale; this.time += dt; return dt; } }
