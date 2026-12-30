import type * as THREE from 'three'; import type { Character } from '../kit/Character'; import type { Bus } from './bus';
export type Phase = 1 | 2 | 3;
export type FlowState = 'loading' | 'title' | 'intro' | 'fight' | 'transition' | 'dead' | 'ending' | 'credits' | 'paused';
export interface Clock { time: number; raw: number; scale: number; /** freeze frames */ hitstop(sec: number): void; /** ease time scale to s for sec real seconds */ slowmo(s: number, sec: number): void }
export interface Settings { quality: 'low' | 'medium' | 'high' | 'ultra'; sensitivity: number; invertY: boolean; shake: number; master: number; music: number; sfx: number; voice: number; temperature: 0.3 | 0.7 | 1.2; subtitles: boolean }
/** Everything shared. Systems never import each other: talk through ctx + ctx.bus. */
export interface Ctx {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement; bus: Bus; clock: Clock; settings: Settings;
  flow: { state: FlowState; phase: Phase; checkpoint: Phase; deaths: number }; rng: () => number;
  player: PlayerApi; boss: BossApi; world: WorldApi; fx: FxApi; ui: UiApi; cine: CineApi; audio: AudioApi; cameraRig: CameraApi;
}
export interface System { init?(ctx: Ctx): void | Promise<void>; update?(dt: number, raw: number): void }
export type AttackKind = 'normal' /* deflectable + blockable */ | 'danger' /* red glyph: unblockable, dodge only */ | 'aoe' /* hazards: dodge or be elsewhere, block chips */;
export interface Hit { dmg: number; posture: number; kind: AttackKind; attack: string; pos: THREE.Vector3 /* contact */; dir: THREE.Vector3 /* push direction */; knock?: 'light' | 'heavy' | 'launch'; projectile?: boolean }
export type HitResult = 'hit' | 'deflect' | 'block' | 'dodge' | 'immune';
export interface PlayerApi extends System {
  char: Character; pos: THREE.Vector3 /* feet, world */; yaw: number; radius: number; height: number; hp: number; maxHp: number; stamina: number; maxStamina: number; posture: number; maxPosture: number; art: number /* 0..1 special meter */; heals: number; maxHeals: number; lockOn: boolean; state: string; alive: boolean;
  control: boolean /* false during cinematics */; receiveHit(h: Hit): HitResult; /** weapon segment in world space, for trails */ blade(out: [THREE.Vector3, THREE.Vector3]): void;
  drain(stamina: number): void; slow(mult: number, sec: number): void; push(v: THREE.Vector3): void; reset(full?: boolean): void; place(pos: THREE.Vector3, yaw: number): void; setVisible(v: boolean): void;
}
export interface HurtSphere { pos: THREE.Vector3; r: number; mult: number /* damage multiplier; 1.6 = weak spot */; part: string }
export interface BossApi extends System {
  char: Character; pos: THREE.Vector3; yaw: number; phase: Phase; name: string; title: string; hp: number; maxHp: number; posture: number; maxPosture: number; broken: boolean /* posture-broken, open to execution */; active: boolean /* AI on */; attack: string | null;
  hurt(): HurtSphere[]; receiveHit(dmg: number, posture: number, at: HurtSphere, dir: THREE.Vector3, kind: 'light' | 'heavy' | 'art' | 'deflect' | 'execute'): void; lockPoint(out: THREE.Vector3): THREE.Vector3; blade(out: [THREE.Vector3, THREE.Vector3]): boolean;
  setPhase(p: Phase): void /* swap model, refill, place at centre, AI off */; force(attack: string): void /* debug/test */; attacks(): string[]; reset(p: Phase): void; setVisible(v: boolean): void;
}
export interface WorldApi extends System { radius: number /* playable circle at origin, floor y=0 */; setPhase(p: Phase, sec: number): void /* blend lighting/sky/architecture to phase look */; /** the roof tears away; call during 2→3 */ shatter(): void; key: THREE.DirectionalLight; mood(m: 'title' | 'intro' | 'fight' | 'ending', sec: number): void }
export type HazardKind = 'scroll' /* essay unrolling along a line */ | 'ring' /* expanding shockwave */ | 'zone' /* ground circle, telegraph→burst */ | 'page' /* flying paper blade */ | 'orb' /* floating genius head projectile */ | 'beam' /* laser from→to */ | 'spike' /* tendril erupting from floor */ | 'wave' /* loss-landscape hill rolling */ | 'nova' /* arena-wide blast */ | 'safe' /* safe circle */ | 'line' /* ground line telegraph */ | 'cube' /* tungsten cube */;
export interface HazardOpts { pos: THREE.Vector3; to?: THREE.Vector3; yaw?: number; r?: number; width?: number; length?: number; progress?: number /* 0..1 telegraph fill or unroll */; live?: boolean /* damaging now */; color?: THREE.ColorRepresentation; text?: string }
export interface HazardHandle { set(o: Partial<HazardOpts>): void; /** play its natural finish and clean up */ end(burst?: boolean): void }
export interface FxApi extends System { hazard(kind: HazardKind, o: HazardOpts): HazardHandle; burst(kind: 'spark' | 'ink' | 'ember' | 'paper' | 'dust' | 'glyph' | 'gold' | 'void' | 'heal', pos: THREE.Vector3, dir?: THREE.Vector3, amount?: number): void; clearHazards(): void; render(raw: number): void /* replaces renderer.render: full post chain */; resize(w: number, h: number): void; /** 0..1 screen effects */ screen(k: 'flash' | 'desaturate' | 'vignette' | 'chroma' | 'fade' | 'glitch', v: number, sec?: number): void }
export interface UiApi extends System { subtitle(who: string, text: string, sec: number): void; banner(kind: 'death' | 'victory' | 'phase' | 'checkpoint', title: string, sub?: string): void; bossBar(show: boolean): void; hud(show: boolean): void; letterbox(on: boolean): void; loading(p: number, label: string): void; showTitle(on: boolean): void; choice(q: string, a: string[]): Promise<number>; /** the player's Evaluation Report; resolves on Continue */ report(): Promise<void>; credits(): Promise<void> }
export interface CineApi extends System { active: boolean; intro(): Promise<void>; transition(to: 2 | 3): Promise<void>; ending(): Promise<void>; /** hard = quitting to the title */ skip(hard?: boolean): void }
export interface CameraApi extends System { mode: 'follow' | 'cine' | 'free'; yaw: number; pitch: number; shake(amount: number, sec?: number): void; punch(fov: number): void; snapBehind(): void }
export interface AudioApi extends System { say(line: string): number /* plays voice id from story/script.ts, returns seconds (0 when absent) */; music(track: 'title' | 'p1' | 'p2' | 'p3' | 'ending' | 'death' | 'none', fade?: number): void; unlock(): void; play(id: string, o?: { pos?: THREE.Vector3; vol?: number; rate?: number }): void }
