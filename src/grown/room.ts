// Two bodies in one dark room, through the days of a season.
//
// Both are there from the first day, as small as they begin, and grow beside each other. What they do is what their days make of
// them (course.ts): they are drawn together and touch, or come and stop and go back, or keep apart. They go on growing all the
// while, each of them by its own days alone: nothing in its bone comes from the other. What a meeting leaves behind is colour, size, and a stain.
//
// Bone does not move. What is alive in them does: it draws together, and with that they are pushed along, as a jellyfish is, and
// glide, and slow down. It swells toward the other, or draws back deep into its bone. Through the wide openings it comes out as
// sacs, and through some pores as threads. Drawn to the other, the sacs on that side fill, and the threads reach over, find its
// bone and lie along it; in doubt they feel about, and go back; and where it keeps away from it all of that goes back into the bone.
// Where they touch, with the one or the other, some of the colour of each goes over into the other. It spreads there for some days, and it stays.
//
// And every time they come together something comes of it that can be seen (course.ts says what, by their two waters). The one gives: it draws in,
// and grows pale, and its sacs go back; and the other takes, and swells, and more sacs come out of it. Or both of them are bleached where they
// touch. Or a clear skin closes round both, and they go over into one colour and draw together at one time: they have become one. Or
// it closes round something that begins to grow between them, and when it opens there are three. What goes over is light, and runs through the one to the other.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { fedAt, openAt, openness, paleAt, tieAt, type Be, type Deed, type Tie } from './course';
import { asked, ownColour, type Drift } from './drift';
import type { Sign } from './body';
import { onClick } from './click';
import type { Stance } from './frame';
import { sendsOf } from './kinds';
import { LEANS, type End, type Line } from './knit';
import type { Being } from './live';
import { LookAt } from './look';
import { One, type From } from './one';
import { Pace } from './pace';
import type { Colours } from './palette';
import { clamp, mix, smooth, type Day } from './sim';
import { hasSkin, shocksOf, stirred } from './skin';
import { BREATHES } from './soft';
import { Spread, type Lies } from './tags';
import { MARKS, tuning } from './stuff';
import { Stands, touching } from './touch';
import { there } from './trunk';
import { Veil } from './veil';

export interface Guest { id: string; from: From; /** the colours it has of its own */ colours: Colours; /** from which side it is seen there: so it is held */ held: Stance; /** how high the water stood at its place, day by day, from nought to one: what lives in it goes by that */ own?: (number | undefined)[] }
export interface Staged { /** the second one may be missing: then the first stays alone */ guests: [Guest, Guest | null]; course: Tie[]; /** what comes of it when they are together; and the new one that they make, if they do, with the day it begins on */ deeds?: Deed[]; born?: { day: number; guest: Guest }; /** and the net of bone that grows between them, if they do that (knit.ts): from which day on, out of which days, and in which colours */ knit?: { day: number; days: Day[]; lot: number; colours: Colours } }
/** by what light they are seen: that of the lamps; the black light, which shows what is alive; or the X-ray, which shows what they have grown through */
export type Light = 'day' | 'black' | 'xray';
/** how things stand, for whoever writes about it */
export interface State { day: number; last: number; both: boolean; be: Be; tie: Tie; touching: boolean; forced: boolean; playing: boolean; over: boolean; /** what is coming of it just now; and whether there is a new one between them */ deeds: Deed[]; born: boolean }
/** a rectangle on the page */
export interface Box { l: number; t: number; r: number; b: number }

/** seconds to a day, or to a step of a season: either has some thirty of them, and takes a little more than four minutes; how long a glide lasts, how fast they ever go, and how long what lives in them draws together */
const PER_DAY = 7.8, /** (and on the first of them it goes more slowly: that is when they begin. So it does when a new one begins) */ SLOWER = 0.55, GLIDE = 2.7, FASTEST = 0.42, SQUEEZE = 1.3;
/** how long the first of them waits for the other before it is shown without it, in seconds: at the start, and behind the scenes */
const WAITS = 2.5, WAITS2 = 30;
/** the days whose layers the X-ray shows: they come further and further apart, as what grows does */
const LAYERS = [3, 5, 8, 13, 21];
/** How far what lives in a body comes out as the water of its place stands high, and goes back as it stands low; how far its second colour spreads by that, and draws together; and how many seconds it takes to follow */
const FILLS = 0.022, SPREADS = 0.30, FOLLOWS = 2.6, GOLDEN = [0.24, 0.50];
/** how wide the lens opens on the place where two of them touch, and on one that somebody has clicked on, against how far off that is */
const TOUCHES = 0.085, PICKED = 0.15;
/** how much further what lives in one of them swells that is given something, and how much it draws in where it gives; how many more sacs come out of the one, and how many fewer are left of the other; and how much of its colour that one loses */
const SWELLS = 0.044, DRAWS = 0.036, SACS = 0.9, PALES = 0.72, FADES = 0.62;
/** On their first days two of them are hardly larger than specks. How far off each other they are then, and how much higher the one is than the other; and how far to both sides of them, and up and down, is seen from the first: they swell, and the eye keeps still */
const LONE = 0.34, HIGHER = 0.50, FIRST = [0.48, 0.28];
/** Where a new one goes to that began between the two: up out of there, and toward whoever looks. In how many days it has left them; how far off the line between them it is then at the least, against how large they are; and which way that is */
const LEAVES = [0.05, 3.2], OFF = 0.62, OUT = new THREE.Vector3(0, 0.80, 0.60);
/** There is water between two that come to one another, and it has to get out of the way first. How fast they still are when they touch, and how much faster for all that there is between them; how long it takes them to give way to it, in seconds; how fast each of them goes back when they have touched, where they are drawn to one another and where not, and for how long they are at it; and how much of the turn that is still before them they feel already, a little of it, or more, and how fast they make room for that, for all that is still missing of it */
const SOFT = 0.02, THIN = 0.6, GIVES = 0.35, BACK = [0.014, 0.034], PARTS = 1.8, AHEAD = [0.12, 0.28, 0.55], SLOWLY = 1.2;
/** How long what goes over from one to the other takes through each of them, in seconds; how long there is none after that, at the least and at the most; how wide it is; and how far what it comes to swells with it */
const RUNS = 3.4, RESTS = [4, 11], WIDE = 0.50, GULPS = 0.016;
/** how much of the other's colour there is at a place where the other has just touched it */
const TAKES = 0.60;
/** those of the colours of a body that are of what lives in it */
const FLESH = ['uLow', 'uHigh', 'uAmber', 'uPale', 'uFire', 'uEmber', 'uAura', 'uInk', 'uFlush', 'uDusk', 'uVeil'] as const;
/** when the skin round a new one begins to tear, and when it is gone, for how many days it has */
export const HATCHES = [0.40, 0.66];
/** (what light is left when it has gone through it is as pale then as it is) */
const PALE: Partial<Record<(typeof FLESH)[number], number>> = { uInk: 0.90, uFlush: 0.93, uDusk: 0.13 };
/** (what grows pale keeps a breath of its own colour: a yellow that went toward grey would be olive) */
const BREATH = 0.22;
/** (and in the spiral it lies so thick that more of it has to go before that is seen: less of a breath stays, and it loses by so much more) */
const THICK = { breath: 0.10, loses: 1.26 };
/** In how many days two that grow together come to lie as they will; and how many days of the net go by in a second where it is late */
const GRIPS = 1.3, HURRIES = 1.6;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), GOLD = (Math.sqrt(5) - 1) / 2;
const push = (s: number) => (s < 0 || s > SQUEEZE ? 0 : Math.sin(Math.PI * s / SQUEEZE) ** 2 * 2 / SQUEEZE), drawn = (s: number) => smooth(0, 0.6, s) * (1 - smooth(0.7, 3.4, s));

type Tune = ReturnType<typeof tuning>;
/** where another has touched it: how much of that one's colour is there (less than nothing: so much of its own has gone out of it) */
interface Mark { at: THREE.Vector3; day: number; much: number; /** how large it was then, to what it is when grown */ size: number }
/** and how far round that place it has come after so many days */
const wideOf = (m: Mark, on: number) => (m.much < 0 ? Math.min(0.66, 0.24 + 0.10 * Math.sqrt(on)) : Math.min(0.8, 0.20 + 0.23 * Math.sqrt(on))) * m.size;
class Swimmer {
  one: One; being: Being; stands: Stands | null = null; sign: number; side: number; colours: Colours; tune: Tune = tuning(); from: From; id: string;
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); goal = new THREE.Vector3(); way = new THREE.Vector3(); /** how far it leans over, and round; and how it is held */ private lies: number; private rise: number; lean = 0; round = 0; leanTo = 0; roundTo = 0; nod = 0; nodTo = 0; /** how far it has gone over from lying as it will to lying as the two do that have grown together, and how that is */ bound = 0; readonly boundTo = new THREE.Quaternion(); readonly stance: Stance; /** what comes out of it is known */ out: Promise<void>; isOut = () => {};
  /** when it was last pushed on, how hard and which way, and when it will be again */ since = -9; hard = 0; next = 0; many = 0; aim = new THREE.Vector3(); jet = new THREE.Vector3(); reach = 0.15; mid = new THREE.Vector3(); swell = 0; toward = 0; glow = 1; heave = 0; here = 0; beat = 0;
  /** how open its days make it; how far that lets out what comes out of it, how much that feels for the other, how strong its light is and how fast it runs; how it lay before; and for how long its threads have been touching the other, and when that last gave it anything */
  opens: number[]; /** the earthquakes of its days, if its skin answers to them (skin.ts) */ shocks: [number, number][] | null; open = 0.7; feels = 0; lit = 0.5; quick = 1; lay: THREE.Matrix4 | null = null; held = 0; gave = -99;
  /** how high the water stands at its place (see `Guest`), and how far what lives in it has followed that */ water: number[] | null; level = 0.5; private levelled = -99;
  /** the day it was last lit on (before the first time, none), and how much of that is to be done in haste */ lamps = -1; haste = 0; /** where the other has touched it, as it lies in itself, and on which day */ marks: Mark[] = []; /** what it sends out into the water, if it is one that does */ drift: Drift | null = null; /** how much it has had of the other one, or has given it; and how far it has swollen just now with what comes to it */ fed = 0; gulp = 0; private worn = ''; box: Box | null = null; /** and which small squares of the page it takes up */ cover: Spread | null = null;
  constructor(look: LookAt, g: Guest, sign: number) { this.id = g.id; this.thick = g.from.grow.habit.build?.kind === 'rooms'; this.from = g.from; this.colours = g.colours; this.opens = openness(g.from.grow.days).map((o) => o.open); this.shocks = hasSkin(g.from.grow.habit.build?.kind) ? shocksOf(g.from.grow.days) : null; this.water = g.own?.every((v) => v !== undefined) ? (g.own as number[]) : null; for (const [k, v] of Object.entries(g.colours)) (this.tune as unknown as Record<string, { value: { set?: (...a: number[]) => void } }>)[k]?.value.set?.(...v); this.being = look.live.being(this.tune); this.one = new One(look, this.being); this.sign = sign; this.stance = g.held; this.out = new Promise((done) => { this.isOut = done; }); this.side = g.held.turn * Math.PI / 180; this.lies = g.held.lean * Math.PI / 180; this.rise = g.held.rise * Math.PI / 180; }
  /** what lives in it goes by its water, slowly; only where the day is quite another one it is there at once */
  follows(day: number, dt: number) { const w = this.water; if (!w) return; const x = clamp(day - 0.5, 0, w.length - 1), i = Math.min(w.length - 2, Math.floor(x)), to = mix(w[i], w[i + 1], x - i); this.level += (to - this.level) * (Math.abs(day - this.levelled) > 1 ? 1 : 1 - Math.exp(-dt / FOLLOWS)); this.levelled = day; }
  /** by chance, but always the same: numbers that never come round */ odd(k: number) { return ((this.many + 1) * GOLD * (k + 1) + (this.sign > 0 ? 0.37 : 0) + k * 0.29) % 1; }
  turned(to: THREE.Quaternion) { const q = new THREE.Quaternion(); to.setFromAxisAngle(Z, this.lean - this.lies).multiply(q.setFromAxisAngle(X, this.nod + this.rise)).multiply(q.setFromAxisAngle(Y, this.round - this.side)); return this.bound ? to.slerp(this.boundTo, this.bound) : to; }
  /** how it will lie when it has done so much of the turn that is still before it */
  will(so: number): THREE.Quaternion { const { lean, round, nod } = this; this.lean += (this.leanTo - lean) * so; this.round += (this.roundTo - round) * so; this.nod += (this.nodTo - nod) * so; const q = this.turned(new THREE.Quaternion()); this.lean = lean; this.round = round; this.nod = nod; return q; }
  /** the colour that it gives: its own, as that was before any of it went */ get gives() { const { uHigh, uAmber } = this.colours; return new THREE.Vector3(...uHigh).lerp(new THREE.Vector3(...uAmber), 0.35); }
  /** how much of the other's colour there is at a place of it (as stuff.ts has it, but for its small unevenness); or how much of its own is gone there */
  gift(day: number, x: number, y: number, z: number, gone = false): number { let g = 0; for (const m of this.marks) { if (m.much < 0 !== gone) continue; const on = Math.max(0, day - m.day); g = Math.max(g, Math.abs(m.much) * smooth(0, 1.6, on) * smooth(1, 0.08, Math.hypot(x - m.at.x, y - m.at.y, z - m.at.z) / wideOf(m, on))); } return g; }
  /** and what colour it has there by all that: its own as that is by now, or what has come in, or next to none */
  colourAt(day: number, x: number, y: number, z: number, lot: number): number[] {
    const { uHigh, uAmber, uInk, uGift } = this.tune, own = ownColour({ uHigh: uHigh.value.toArray(), uAmber: uAmber.value.toArray(), uInk: uInk.value.toArray() }, lot), g = this.gift(day, x, y, z), c = uGift.value.toArray().map((v, i) => mix(own[i], v, g)), grey = 0.20 + 0.95 * (0.36 * c[0] + 0.50 * c[1] + 0.14 * c[2]), gone = 0.92 * smooth(0.1, 0.75, this.gift(day, x, y, z, true)); return c.map((v, i) => mix(v, [0.92, 0.88, 0.83][i] * grey, gone));
  }
  private thick: boolean;
  /** its colours as they are now: how far they have gone over into those of the other one, and how far it has been drained */
  wears(other: Colours, into: number, less: number) {
    const drained = Math.min(1, less * (this.thick ? THICK.loses : 1)), breath = this.thick ? THICK.breath : BREATH;
    const key = `${into.toFixed(3)} ${drained.toFixed(3)}`; if (key === this.worn) return; this.worn = key;
    for (const k of FLESH) { const a = this.colours[k], b = other[k], v = [0, 1, 2].map((i) => mix(a[i], (a[i] + b[i]) / 2, into)), g = 0.30 * v[0] + 0.55 * v[1] + 0.15 * v[2], tint = this.colours.uHigh.map((c) => (Math.max(c, 0) / Math.max(...this.colours.uHigh)) ** breath), pale = (PALE[k] ? tint.map((c) => c * PALE[k]!) : null) ?? tint.map((c) => (g * 1.1 + (k === 'uHigh' || k === 'uAmber' || k === 'uPale' ? 0.20 : 0.04)) * c); (this.tune[k].value as THREE.Vector3).set(mix(v[0], pale[0], drained), mix(v[1], pale[1], drained), mix(v[2], pale[2], drained)); }
  }
  /** it is a little lighter for a while, from a place on, or toward it; `p` is how much of its way that has gone */
  runs(at: THREE.Vector3, p: number, on: boolean, much: number) {
    const u = this.tune.uPass.value, long = 2 * this.reach + 0.16, w = p > 0 && p < 1 ? much * smooth(0, 0.30, p) * smooth(1, 0.55, p) : 0; if (w <= 0) return; this.being.within(at); u.set(at.x, at.y, at.z, w);
    this.tune.uPassAt.value.set(long * (on ? p : 1 - p), (on ? 1 : -1) * WIDE * clamp(this.reach / 0.6, 0.3, 1)); if (on) this.gulp = w * Math.sin(Math.PI * p);
  }
  leave() { this.one.leave(); this.drift?.leave(); this.drift = null; }
}
interface Pair { a: Swimmer; b: Swimmer; course: Tie[]; /** they can be shown: both of them, or the first alone where the other is long in coming */ first: Promise<void>; ready: boolean; /** the new one that they make, if they do, and the day it begins on; and what comes of all their meetings */ c: Swimmer | null; born: number; deeds: Deed[]; /** the net that grows between them, if it does; from which day on; how many of its days are over; and how each of the two lies at it */ n: Swimmer | null; knits: number; run: number; lies: { way: THREE.Quaternion; at: THREE.Vector3 }[] | null; /** and the lines in it that the threads of either come to lie on; and how long all of that takes, against what it does as a rule */ lines: Map<number, Line>[]; soon: number }
const all = (p: Pair | null): Swimmer[] => (p ? [p.a, p.b, ...(p.c ? [p.c] : []), ...(p.n ? [p.n] : [])] : []);

export class Room {
  readonly look: LookAt; readonly camera = new THREE.PerspectiveCamera(19, 1, 0.1, 60); controls!: OrbitControls; readonly state: State; light: Light = 'day';
  private on: Pair; private waits: Pair | null = null; private canvas: HTMLCanvasElement; private was = performance.now(); private clock = 0; private tick = 0; private pace: Pace; private many = 0; private hands = -1e9; private dist = 9; private size0 = [1, 1]; private stop = false; private upright = true; private bond = 0; private doubt = 0; private forced = -1e9; private apart = 3; private quick = true; private touched = -1e9; private spot: THREE.Vector3 | null = null; private goalMid = new THREE.Vector3(); private recall = true; private wide = 0.4; private high = 0.4; private black = 0; private xray = 0; private dark = 0; private going: (() => void) | null = null; private free = { top: 0.1, bottom: 0.1, left: 0.07, right: 0.07 }; private boxed = false; private lastNear = 1; /** how near they will be able to come in a while; when they last touched and went back from that; and how much what lives in them is still stirred by it */ private soon = AHEAD.map(() => 0); /** how fast each two of them are giving way to one another just now */ private shove = [0, 0, 0]; private parted = -1e9; private jolt = 0;
  /** Where somebody has clicked on one of them, as that lies in itself, and when: there the lens is sharp then. By itself it goes to where the two touch. How far it has come to such a place, how far off that is, and how wide it opens for it */ private picked: { s: Swimmer; at: THREE.Vector3; since: number } | null = null; private tight = 0; private sharp = 8; private opens = TOUCHES;
  /** what is done with every picture, once it is drawn */ drawnTo?: (s: State) => void; readonly done: Promise<void>; calm: boolean; speed = 1; /** the day stands still, and they go on living in it */ holds = false; /** it is drawn as large as it is, however long that takes */ held = false; /** nobody sees it: nothing is drawn, and no time goes by */ asleep = false; private alone: boolean; private airs: boolean;
  get a() { return this.on.a; } get b() { return this.on.b; }

  constructor(canvas: HTMLCanvasElement, staged: Staged, o: { calm?: boolean; look?: LookAt; day?: number; /** the room has specks and haze in it, unless this says no */ air?: boolean } = {}) {
    this.canvas = canvas; this.calm = !!o.calm; this.alone = !staged.guests[1]; this.look = o.look ?? new LookAt(canvas); this.look.live.first.shown = false; this.airs = o.air !== false; this.pace = new Pace(this.look.live);
    this.state = { day: o.day ?? 0, last: staged.course.length, both: false, be: 'hesitate', tie: staged.course[0], touching: false, forced: false, playing: false, over: false, deeds: [], born: false };
    onClick(canvas, (x, y, about) => this.pick(x, y, about)); this.fit(); addEventListener('resize', this.fit); if (staged.guests[1]) this.sleeve = new Veil(this.look.drifts); /* (nothing is to be seen of it yet, but it is made ready with the rest) */ const warm = this.look.warm(true); this.on = this.pair(staged, true);
    this.done = Promise.all([warm, this.on.first]).then(() => { this.look.live.settle(); this.a.being.shown = true; this.dist = -1; this.state.playing = true; this.was = performance.now(); requestAnimationFrame(this.frame); });
  }
  /** two bodies are made ready, or fetched, both at once. One that is late, or that cannot be had, does not keep the other waiting for long */
  private pair(staged: Staged, hurry = false): Pair {
    const [one, other] = staged.guests, a = new Swimmer(this.look, one, -1), b = new Swimmer(this.look, other ?? one, 1); b.pos.set(3.2, 0.1, -0.5);
    // (one that will be given something will have more sacs then: they are reckoned with from the first)
    const deeds = staged.deeds ?? [], born = staged.born, c = born ? new Swimmer(this.look, born.guest, 0) : null, takes = (s: Swimmer) => deeds.some((d) => d.does === 'gives' && (d.who === 0 ? b : a) === s);
    const open = (s: Swimmer, hurry: boolean, day = this.state.day) => { s.one.calm = this.calm; s.one.whenOut = (o) => { const q = s.one; s.stands = new Stands(q.hull, q.tracks, s.being.centre, q.radius, q.last, One.takes(o, { ...s.from.outs, sacs: clamp((s.from.outs?.sacs ?? 0) + (takes(s) ? SACS : 0), -1, 1) })); s.haste = 140; s.isOut(); const w = s.from.grow.habit.build, sort = this.calm ? null : sendsOf(w?.kind, w?.wall); if (sort) s.drift = this.look.drifts.make(sort, s.colours); }; return s.one.open(s.from, hurry ? day : 0, hurry).then((q) => { s.stands ??= new Stands(q.hull, q.tracks, s.being.centre, q.radius, q.last); s.reach = s.stands.mid(hurry ? day : 0, s.mid); }); }, knit = other ? staged.knit : undefined, n = knit ? new Swimmer(this.look, { id: `${a.id} and ${b.id}`, from: { grow: { days: knit.days, habit: {} as From['grow']['habit'] } }, colours: knit.colours, held: { turn: 0, rise: 0, lean: 0 } }, 0) : null, p: Pair = { a, b, course: staged.course, ready: false, first: Promise.resolve(), c, born: born?.day ?? Infinity, deeds, n, knits: knit?.day ?? Infinity, run: -1, lies: null, lines: [], soon: 1 }, one1 = open(a, hurry), two = other ? open(b, hurry).catch((e) => console.warn(e)) : null; if (n) n.being.amid = true;
    p.first = one1.then(() => two && Promise.race([two, new Promise<void>((go) => setTimeout(go, (hurry ? WAITS : WAITS2) * 1000))])).then(() => { p.ready = true; if (!c) return; const day = this.state.day - p.born; void open(c, hurry && day > -2, Math.max(0, day)).catch((e) => console.warn(e)); });
    // (the net is worked out from what both of them have come to be)
    if (n && knit) void Promise.all([a.out, b.out]).then(() => Promise.all([a.one.holds(), b.one.holds()])).then((holds) => { n.one.calm = true; const ends = [a, b].map((s, i) => ({ holds: holds[i], hull: s.one.hull, held: s.stance, sheets: s.one.soft?.out.webs?.many ? s.one.soft.out.webs.lay : undefined, threads: s.one.soft && (s.from.outs?.threads ?? 0) > -1 && s.one.soft.out.threads.many ? s.one.soft.out.threads : null })) as [End, End]; return n.one.open({ ...n.from, knit: { ends, days: knit.days, from: knit.day, lot: knit.lot } }, 0); }).then((q) => { n.being.pivot.set(0, 0, 0); n.reach = 0.5 * q.radius; n.haste = 140; p.soon = q.knit!.soon; p.lines = [0, 1].map((i) => new Map(q.knit!.lines.filter((l) => l.of === i).map((l) => [l.which, l]))); p.lies = q.knit!.lies.map(({ turn: m, move }) => ({ way: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1)), at: new THREE.Vector3(...move) })); }).catch((e) => console.warn(e));
    return p;
  }
  /** the two that come after these are made ready behind the scenes */ async next(staged: Staged) { for (const s of all(this.waits)) s.leave(); const p = (this.waits = this.pair(staged)); await p.first; }
  get nextIsReady() { return !!this.waits?.ready; }
  /** the room goes dark, and when there is light again the next two are in it (or the same two, on their first day) */
  turn(again = false): Promise<void> { return new Promise((done) => { if (this.going || !(again || this.waits?.ready)) { done(); return; } this.going = () => { if (again) { this.forced = -1e9; this.seek(0); done(); return; } const gone = this.on; this.on = this.waits!; this.waits = null; for (const s of all(gone)) s.leave(); for (const v of [this.cocoon, this.sleeve]) if (v) v.there = 0; this.picked = null; Object.assign(this.state, { day: 0, last: this.on.course.length, both: false, be: 'hesitate', tie: this.on.course[0], touching: false, forced: false, over: false, deeds: [], born: false }); this.quick = true; this.recall = false; this.forced = -1e9; this.a.being.shown = true; this.hands = -1e9; this.extent(false); this.dist = -1; done(); }; }); }

  /** the picture is as large as its window; and on a screen that is taller than it is wide the two stand over one another */
  private fit = () => {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const s = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3.8e6 / (w * h)))), up = this.alone || w >= h * 0.9; this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.look.size(Math.round(w * s), Math.round(h * s)); this.size0 = [w, h];
    if (!this.controls || up !== this.upright) { this.upright = up; this.controls?.dispose(); this.camera.up.copy(up ? Y : X); this.camera.position.set(0, 0, this.dist); this.controls = new OrbitControls(this.camera, this.canvas); this.controls.enableDamping = true; this.controls.dampingFactor = 0.07; this.controls.enablePan = false; this.controls.zoomToCursor = true; this.controls.minDistance = 0.7; this.controls.maxDistance = 26; for (const e of ['start', 'end'] as const) this.controls.addEventListener(e, () => { this.hands = performance.now(); }); }
  };
  /** so much of the window is taken up by words, at each of its sides (in points of the page): they stand in what is left */
  leaves(o: Partial<{ top: number; bottom: number; left: number; right: number }>) { const [w, h] = this.size0; for (const [k, v] of Object.entries(o)) this.free[k as 'top'] = v / (k === 'top' || k === 'bottom' ? h : w); }
  get playing() { return this.state.playing; } set playing(on: boolean) { this.state.playing = on; }
  /** to another day at once */
  seek(t: number) { const S = this.state, to = clamp(t, 0, S.last); this.quick = Math.abs(to - S.day) > 1; this.recall ||= this.quick; S.day = to; S.over = false; for (const s of [this.a, this.b]) s.marks = s.marks.filter((m) => m.day <= to); }
  /** the day one of them stands at: the new one has days of its own */ private when(s: Swimmer) { return s === this.on.n ? Math.max(0, this.on.run) : s === this.on.c ? Math.max(0, this.state.day - this.on.born) : this.state.day; }
  /** the skin about what grows between them, and the one that closes round the two */ private cocoon: Veil | null = null; private sleeve: Veil | null = null; private born = new THREE.Vector3(); private line = new THREE.Vector3(1, 0, 0);
  /** they come together now, whatever their days say; and after a while go on as before */ meet() { this.forced = this.clock; }
  leave() { this.stop = true; removeEventListener('resize', this.fit); this.controls.dispose(); for (const p of [this.on, this.waits]) for (const s of all(p)) s.leave(); this.cocoon?.leave(); this.sleeve?.leave(); }

  /** The net between them, once there is any of it: and how many of its days are over. (Where it was worked out too late for that, it catches up with its day, and does not stand there all at once) */
  private knits(met: boolean, step: number): Swimmer | null {
    const P = this.on, { n } = P; if (!n) return null; const want = this.state.day - P.knits, on = met && !!P.lies && want > 0; n.being.shown = on; if (!on) { P.run = -1; for (const s of [P.a, P.b]) s.bound = 0; return null; }
    const first = P.run < 0; P.run = this.quick || !this.state.playing ? want : Math.min(want, Math.max(0, P.run) + step * HURRIES); if (first) { n.since = -99; if (!this.state.playing) this.quick = true; } return n;
  }
  /**
   * Two that have grown together are one body. They go to where they lie at the net between them, softly; and from then on what moves is the one of them: it is pushed on when what lives in both draws together, and glides, and turns a little.
   * (Each is held by its own bone, and not by its middle: that wanders as it grows)
   */
  private asOne(n: Swimmer, step: number, now: number) {
    const P = this.on, two = [P.a, P.b], at = P.lies!.map((l, i) => two[i].mid.clone().applyQuaternion(l.way).add(l.at)), grip = P.run >= GRIPS * P.soon ? 1 : smooth(0, GRIPS * P.soon, P.run), anew = n.since < -90, mid = at[0].clone().add(at[1]).multiplyScalar(0.5);
    if (anew) { n.lean = n.round = n.nod = n.leanTo = n.roundTo = n.nodTo = 0; n.next = now; if (grip === 1) { n.pos.copy(mid).negate(); n.vel.set(0, 0, 0); } else { n.pos.copy(two[0].pos).add(two[1].pos).multiplyScalar(0.5).sub(mid); n.vel.copy(two[0].vel).add(two[1].vel).multiplyScalar(0.5); } n.since = now - 9; }
    n.goal.copy(mid).applyQuaternion(n.turned(new THREE.Quaternion())).negate(); if (step) this.swim(n, step, now, true); n.turned(n.being.way);
    for (const [i, s] of two.entries()) {
      const to = at[i].clone().applyQuaternion(n.being.way).add(n.pos), was = s.pos.clone(); s.boundTo.copy(n.being.way).multiply(P.lies![i].way); s.bound = grip;
      if (grip === 1) s.pos.copy(to); else if (step) { const k = 1 - Math.exp(-step / 2.4); s.vel.multiplyScalar(Math.exp(-step / GLIDE)); s.pos.addScaledVector(s.vel, step * (1 - grip)).lerp(to, 1 - Math.exp(-step * 0.5 * grip / (1.001 - grip))); s.lean += (s.leanTo - s.lean) * k; s.round -= s.round * k; s.nod -= s.nod * k; }
      if (anew && grip === 1) s.vel.set(0, 0, 0); else if (step && grip === 1) s.vel.lerp(was.subVectors(s.pos, was).divideScalar(step), 1 - Math.exp(-step / 0.3)); s.turned(s.being.way); s.goal.copy(to); s.since = n.since; s.beat = n.beat; s.hard = n.hard; s.aim.copy(n.aim); s.many = n.many; s.next = now;
    }
  }
  /** how it moves: it is pushed on when what lives in it draws together, and glides from that */
  private swim(s: Swimmer, dt: number, now: number, still: boolean) {
    if (now >= s.next) {
      s.aim.copy(s.goal).sub(s.pos).addScaledVector(s.vel, -GLIDE); const far = s.aim.length(); s.hard = clamp(far / GLIDE * 0.8, 0, FASTEST); if (far > 1e-6) s.aim.divideScalar(far); s.since = now; s.many++; s.beat = clamp(s.hard / 0.16, 0.22, 1);
      s.next = now + (still ? 5.2 : 3.4) + 2.4 * s.odd(0) - 0.8 * clamp(far, 0, 1);
      s.roundTo += (s.odd(1) - 0.5) * 0.30; s.roundTo *= 0.86; s.nodTo = (s.odd(2) - 0.5) * 0.22;
    }
    const e = now - s.since, f = push(e); s.vel.addScaledVector(s.aim, s.hard * f * dt); s.vel.multiplyScalar(Math.exp(-dt / GLIDE)); s.pos.addScaledVector(s.vel, dt);
    // (it turns as it is pushed on, and hardly otherwise)
    const k = 1 - Math.exp(-dt / 2.4 * (0.35 + 2.2 * drawn(e))); s.lean += (s.leanTo - s.lean) * k; s.round += (s.roundTo - s.round) * k; s.nod += (s.nodTo - s.nod) * k;
  }
  /**
   * Two that are near one another. The nearer they are, the slower they come. And where the one comes into the other, as it turns or grows, or is about to, both give way: slowly at first, and slowly at last, and
   * they do not glide on from that (`gap`: how much water there is between them, or less than none; `soon`: how much there will be; `k`: which two of the three it is)
   */
  private gives(k: 0 | 1 | 2, p: Swimmer, q: Swimmer, u: THREE.Vector3, gap: number, soon: number, small: number, step: number) {
    if (!step) return; const ease = 1 - Math.exp(-step / GIVES), v = q.vel.clone().sub(p.vel).dot(u), least = -(SOFT * small + THIN * Math.max(0, Math.min(gap, soon))); if (v < least) { const j = (least - v) * ease / 2; p.vel.addScaledVector(u, -j); q.vel.addScaledVector(u, j); }
    const to = Math.max(0, -SLOWLY * soon, gap < 0 ? Math.min(0.40, -2.4 * gap + 9 * gap * gap) : 0), way = (this.shove[k] += (to - this.shove[k]) * ease) * step / 2; p.pos.addScaledVector(u, -way); q.pos.addScaledVector(u, way);
  }
  /** they have touched: each is marked there by the other. (In a place that has been touched before there is more of it; and there are never more places than the card is told of) */
  private mark() {
    if (!this.spot) return; const { a, b } = this, deeds = this.state.deeds, pale = deeds.some((d) => d.does === 'pales'), gives = deeds.find((d) => d.does === 'gives'), at = a.being.without(this.spot.clone());
    for (const s of [a, b]) if (!gives || (gives.who === 0 ? b : a) === s) this.into(s, s.being.within(at.clone()), 0.28, MARKS, pale ? 0.86 : TAKES, 0.12, 1, pale);
  }
  /** Something of the other comes into one of them at a place, and runs on from there to what lives in it; or its own colour goes out of it there, and that stays where they touched. Near a place where that has been before there is more of it, and so there is where it has as many of them already as it can have */
  private into(s: Swimmer, at: THREE.Vector3, near: number, most: number, much: number, more: number, size: number, pale: boolean, day = this.when(s)) {
    if (!pale) at = s.stands!.middle(at, day, 0.6 * clamp(s.reach / 0.9, 0.3, 1) * size); const way = pale ? -1 : 1, old = s.marks.reduce<Mark | null>((m, n) => (m && m.at.distanceTo(at) <= n.at.distanceTo(at) ? m : n), null);
    if (old && (old.at.distanceTo(at) < near || (s.marks.length >= most && most < MARKS))) { old.much = Math.sign(old.much) === way ? way * Math.min(1, Math.abs(old.much) + more) : old.much + way * more * 2; return; }
    if (s.marks.length >= MARKS) s.marks.shift(); s.marks.push({ at, day, much: way * much, size: clamp(s.reach / 0.9, 0.3, 1) * size });
  }
  /** What their earlier meetings have left on them, for whoever comes in the middle, or goes to another day: each lies where they touched then, and is as large as they were */
  private recalls() {
    this.recall = false; const { a, b, state: S } = this, large = (reach: number) => clamp(reach / 0.9, 0.3, 1);
    for (const d of this.on.deeds) {
      if (d.does === 'makes' || d.from >= S.day - 0.4) continue; const day = d.from + 0.3, pale = d.does === 'pales', then = this.touchedOn(day); if (!then) continue;
      for (const [i, s] of [a, b].entries()) if ((d.does !== 'gives' || d.who !== i) && !s.marks.some((m) => m.day >= d.from && m.day <= d.to && m.much < 0 === pale)) this.into(s, then.at[i], 0.28, MARKS, pale ? 0.86 : TAKES, 0.06, large(then.reach[i]) / large(s.reach), pale, day);
    }
  }
  /** Where they touched on a day that is over, as they lie when they are drawn together: the place on either of them, as it lies in itself; and how far each reached then */
  private touchedOn(day: number): { at: THREE.Vector3[]; reach: number[] } | null {
    const two = [this.a, this.b], mids = two.map(() => new THREE.Vector3()), reach = two.map((s, i) => s.stands!.mid(day, mids[i])), [way, other] = two.map((s, i) => { const was = s.lean, q = new THREE.Quaternion(); s.lean = i ? LEANS : -LEANS; s.turned(q); s.lean = was; return q; });
    const back = way.clone().invert(), u = X.clone().applyQuaternion(back), m = this.laidIn(back, other, mids[0], mids[1]), { at, where } = touching(two[0].stands!, day, two[1].stands!, day, m, u, reach[0] + reach[1] + 0.3);
    return where && { at: [where, where.clone().addScaledVector(u, -at).applyMatrix4(m.invert())], reach };
  }
  /** what lays the second of two out in the first, as that lies in itself, with their middles in one place (`back` turns the first one back) */
  private laidIn(back: THREE.Quaternion, way: THREE.Quaternion, p: THREE.Vector3, q: THREE.Vector3) { return new THREE.Matrix4().makeRotationFromQuaternion(back.clone().multiply(way)).multiply(new THREE.Matrix4().makeTranslation(-q.x, -q.y, -q.z)).premultiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); }
  /**
   * Where a new one is to be, with the two at `p` and `q`: on the line between them at first (`part` of the way along it), and then out of that, as far as it has to be to lie on neither of them, and as far at
   * the least as leaves it clear water about it (`leaves`: how much of that way it has gone)
   */
  private seat(c: Swimmer, p: THREE.Vector3, q: THREE.Vector3, part: number, hold: number, leaves: number, to: THREE.Vector3) {
    const { a, b } = this, u = q.clone().sub(p), D = u.length() || 1; u.divideScalar(D); const out = OUT.clone().addScaledVector(u, -OUT.dot(u)).normalize(), [ra, rb] = [[a, p], [b, q]].map(([s, at]) => this.near(s as Swimmer, c, c.pos.clone().sub(at as THREE.Vector3).normalize()) + hold);
    const x = mix(part * D, clamp((D * D + ra * ra - rb * rb) / (2 * D), 0.2 * D, 0.8 * D), leaves), far = Math.max(OFF * (a.reach + b.reach) / 2, Math.sqrt(Math.max(0, ra * ra - x * x)), Math.sqrt(Math.max(0, rb * rb - (D - x) ** 2))); to.copy(p).addScaledVector(u, x).addScaledVector(out, far * leaves);
  }
  /** What comes out of one of them, and what that does: how far it is out and how much it feels for the other goes by the day (`doubt`: how far the two have gone back from one another just now) */
  private comesOut(s: Swimmer, met: boolean, step: number, now: number, close: number, jolt: number) {
    const c = this.on.c, young = this.state.born && !!c && s !== c, { soft } = s.one, S = this.state, pale = S.deeds.some((d) => d.does === 'pales'), o = s === this.a ? this.b : this.a, B = s.being, e = now - s.since, [open, feels, lit, quick] = !met ? [1, 0, 0.5, 1] : S.be === 'attract' ? [1.08, 0.40 + 0.60 * close, 0.45 + 0.20 * close, 1.3] : S.be === 'repel' ? [0.55, -0.55 - 0.35 * close, 0.12, 0.6] : [0.92, (0.12 + 0.58 * close) * (1 - 1.7 * this.doubt), 0.45, 1], k = 1 - Math.exp(-step / 1.5);
    s.open += (open - s.open) * k; s.feels += (feels - s.feels) * k; s.lit += (lit - s.lit) * k; s.quick += (quick - s.quick) * k; if (!soft) return; { const { sacs = 0, threads = 0 } = s.from.outs ?? {}; soft.wants({ sacs: clamp(sacs + SACS * s.fed, -1, 1), threads: threads <= -1 ? -1 : clamp(threads + 0.5 * s.fed, -1, 1) }); }
    // (how it lies in the room, and how that is in its own terms: what hangs from it stays behind a little)
    const lies = (s: Swimmer) => new THREE.Matrix4().makeRotationFromQuaternion(s.being.way).setPosition(s.pos).multiply(new THREE.Matrix4().makeTranslation(-s.being.pivot.x, -s.being.pivot.y, -s.being.pivot.z)), lay = lies(s), back = lay.clone().invert(), carry = s.lay ? back.clone().multiply(s.lay) : undefined, t = s.one.at; s.lay = lay; if (step <= 0 && Math.abs(soft.day - t) < 1e-6) return;
    const stream = new THREE.Vector3(0.06, -0.60, 0.04).addScaledVector(s.vel, -1.6).applyQuaternion(B.way.clone().invert()), bones = met ? o.one.bones : null, near = !!bones && s.feels > -0.3 && s.pos.distanceTo(o.pos) < s.reach + o.reach + 1.2, { n, run } = this.on, net = n?.being.shown && n.one.bones && s !== n ? n : null, lines = net ? this.on.lines[s === this.a ? 0 : 1] : undefined; let goal, keep, past; if (net) {
      // (and none of them goes through the net between them)
      const ribs = net.one.bones!, E = lies(net).invert().multiply(lay).elements, F = back.clone().multiply(lies(net)).elements, v = this.three, at = (m: number[], x: number, y: number, z: number, c: number) => m[c] * x + m[c + 4] * y + m[c + 8] * z + m[c + 12]; ribs.on(net.one.at);
      past = (p: Float32Array, q: number, off: number) => { const x = p[q], y = p[q + 1], z = p[q + 2]; for (let i = 0; i < 3; i++) v[i] = at(E, x, y, z, i); if (!ribs.clear(v, 0, off)) return false; for (let i = 0; i < 3; i++) p[q + i] = at(F, v[0], v[1], v[2], i); return true; };
    } if (near) {
      bones!.on(o.one.at); const E = lies(o).invert().multiply(lay).elements, F = back.clone().multiply(lies(o)).elements, v = this.three, at = (m: number[], x: number, y: number, z: number, c: number) => m[c] * x + m[c + 4] * y + m[c + 8] * z + m[c + 12];
      goal = (x: number, y: number, z: number, chance: number, to: number[]) => { if (!bones!.facing(at(E, x, y, z, 0), at(E, x, y, z, 1), at(E, x, y, z, 2), chance, to)) return false; const [a, b, c] = to; for (let i = 0; i < 3; i++) to[i] = at(F, a, b, c, i); return true; };
      keep = (p: Float32Array, q: number, off: number) => { const x = p[q], y = p[q + 1], z = p[q + 2]; for (let i = 0; i < 3; i++) v[i] = at(E, x, y, z, i); if (!bones!.clear(v, 0, off)) return false; for (let i = 0; i < 3; i++) p[q + i] = at(F, v[0], v[1], v[2], i); return true; };
    }
    soft.step(t, step, { open: clamp((0.70 + 0.35 * openAt(s.opens, Math.max(0, t))) * s.open + 0.20 * drawn(e) * s.beat + 0.15 * jolt, 0.2, 1), way: B.u.uToward.value, toward: s.feels, stream, carry, lit: s.lit, quick: s.quick, gift: s.marks.length ? (x, y, z) => s.gift(S.day, x, y, z) : undefined, goal, keep, past, lines, run }); this.look.live.stirred(B);
    // (its threads have held on to the other for a while: something of its colour has gone over by them)
    s.held = soft.touches && step ? s.held + step : Math.max(0, s.held - 2 * step); if (s.held > 1.8 && now - s.gave > 5 && s.feels > 0.2) { s.gave = now; this.into(o, o.being.within(B.without(soft.spot.clone())), 0.34, MARKS - 1, 0.85 * TAKES, 0.06, 0.8, pale); }
    // A little of what is dissolved in it goes through its wall into the water between them, and the other one takes some of that up, or the new one, for as long as that grows. There is more of it from one that gives, and hardly any where they keep from one another
    const { drift } = s; if (!drift || !step) return; const to = young ? c! : o, there = met && to.one.vents.length > 0, front = this.three2; if (!s.one.grew(t, front)) front.set([s.mid.x, s.mid.y, s.mid.z]);
    drift.step(step, { being: B, day: t, vents: s.one.vents, front, size: Math.sqrt(clamp(s.reach / 0.9, 0.2, 1.1) * clamp(met ? (s.reach + to.reach) / 1.8 : s.reach / 0.9, 0.3, 1.1)), much: asked(s.from.outs?.sends) * (!met ? 0.8 : S.be === 'attract' ? 1 + 0.3 * close : S.be === 'repel' ? 0.45 : 0.7) * (1 - 0.45 * s.fed) * smooth(1.2, 5, t), colour: (x, y, z, lot) => s.colourAt(S.day, x, y, z, lot), feels: s === c ? 0 : young ? 0.75 : s.feels, other: there ? { being: to.being, vents: to.one.vents, day: this.when(to) } : null });
    for (const g of drift.arrives) if (g.when <= this.look.drifts.time && now - s.gave > 2.4) { s.gave = now; if (to !== c) this.into(to, g.at.clone(), 0.34, MARKS - 1, 0.78 * TAKES, 0.07, 0.8, pale); }
  }
  private three2 = new Float32Array(3);
  private three = new Float32Array(3);

  private frame = () => {
    if (this.stop) return; requestAnimationFrame(this.frame); const now0 = performance.now(); if (this.asleep) { this.was = now0; return; } const raw = (now0 - this.was) / 1000, real = Math.min(0.05, raw), dt = real * this.speed, /* (the days go by the clock, also where the pictures come slowly) */ went = Math.min(0.25, raw) * this.speed; this.was = now0; this.tick++;
    const S = this.state; if (this.going && this.dark >= 1) { this.going(); this.going = null; } const { a, b } = this, course = this.on.course; if (S.playing) { this.clock += dt; if (S.day >= S.last) S.over = true; else if (!this.holds) S.day = Math.min(S.last, S.day + went / PER_DAY * Math.min(mix(SLOWER, 1, smooth(0.4, 2, S.day)), this.on.c ? mix(1, SLOWER, smooth(-0.7, 0, S.day - this.on.born) * (1 - smooth(1, 2.6, S.day - this.on.born))) : 1)); } const now = this.clock, step = S.playing ? dt : 0;
    this.dark = clamp(this.dark + (this.going ? real / 1.5 : -real / 1.8)); this.look.expose = 1 - smooth(0, 1, this.dark);

    // --- who is there, and what they are to each other ---
    // (as a rule both are there. Only one that was long in coming comes in later, from out of the picture)
    const met = !this.alone && b.one.ready && !!b.stands; if (met && !S.both) { b.being.shown = true; b.pos.set(a.pos.x + (this.quick ? 1.6 : this.wide + b.reach + 1.1), 0.12, this.quick ? 0 : -0.5); b.vel.set(0, 0, 0); b.next = 0; this.apart = b.pos.x - a.pos.x; if (this.quick) b.here = 1; } S.both = met; if (!met) { b.being.shown = false; b.here = 0; } b.here += ((met ? 1 : 0) - b.here) * (1 - Math.exp(-step / 3));
    S.forced = now - this.forced < 16; S.tie = tieAt(course, S.day - 1e-6); const be: Be = S.forced ? 'attract' : S.tie.be; if (be !== S.be) { S.be = be; this.bond = now; } const since = now - this.bond;
    const P = this.on, { c } = P, made = met && !!c && c.one.ready && !!c.stands && S.day > P.born, joins = P.deeds.find((d) => d.does === 'joins'), joined = met && joins ? smooth(joins.from, joins.from + 3.2, S.day) : 0, here = made ? [a, b, c!] : met ? [a, b] : [a];
    /* (while time is held nothing moves by itself: so if the new one is ready only now, all of them take their places anew) */ if (made && !S.born && !S.playing) this.quick = true;
    if (c) { c.being.shown = made; c.here = !made ? 0 : this.quick ? 1 : c.here + (1 - c.here) * (1 - Math.exp(-step / 2.4)); } S.born = made; const net = this.knits(met, step); S.deeds = met ? P.deeds.filter((d) => S.day > d.from && S.day <= d.to) : []; for (const [i, s] of [a, b].entries()) s.fed = met ? fedAt(P.deeds, i as 0 | 1, S.day) : 0;

    // --- where each of them wants to be ---
    // (where they go to another day at once, they lie as they would by then)
    const leans = (doubt: number) => (joined ? LEANS * (P.n ? 1 : 1 - joined) : be === 'attract' ? LEANS : be === 'repel' ? -0.24 : 0.12 * (1 - 2 * doubt)); if (met && this.quick) { b.lean = leans(0); a.lean = -b.lean; }
    for (const s of all(P)) if (s.stands) { s.reach = s.stands.mid(this.when(s), s.mid); s.being.pivot.copy(s.mid); s.turned(s.being.way); }
    if (met) {
      if (this.quick) { if (net) net.since = -99; a.pos.set(-1, 0, 0); b.pos.set(1, 0, 0); this.soon = AHEAD.map(() => 0); this.shove = [0, 0, 0]; } const d = b.pos.clone().sub(a.pos); let far = d.length(); const u = d.clone().divideScalar(far || 1), near = this.near(a, b, u);
      // (they come, and stop, and go back, and are never still for the same time twice)
      // (where something of the one is about to come in the way of the other, as they turn, they make room for it in time)
      if (step) this.soon[this.tick % AHEAD.length] = this.near(a, b, u, AHEAD[this.tick % AHEAD.length]); const room = Math.max(near, ...(step ? this.soon : []));
      const beat = 11 + 3 * a.odd(3), turn = ((since + 3) % beat) / beat, doubt = (this.doubt = smooth(0.30, 0.50, turn) * (1 - smooth(0.86, 1, turn)));
      // (which way the line between them goes: on the first days the one is higher than the other, and further off)
      const lone = 1 - smooth(0.8, 4.4, S.day), tilt = (1 - smooth(1, 7, S.day)) * ((a.id.length + b.id.length) % 2 ? 1 : -1), line = new THREE.Vector3(1, 0.10 * Math.sin(now * 0.05) + HIGHER * tilt, -0.10 * Math.cos(now * 0.037) - 0.6 * HIGHER * tilt).normalize();
      // (and by how large they are: a hand's breadth between two that are small would be a gulf)
      const small = clamp((a.reach + b.reach) / 1.6, 0.25, 1), gap = be === 'attract' ? -0.004 - 0.008 * joined : small * (be === 'repel' ? 1.05 : 0.16 + 0.46 * doubt), apart0 = room + gap + LONE * lone;
      // (A new one begins on the line between them, and they make room for it there as long as it is small. Then it goes up out of that, into water of its own: they are together again, and it stays near them, as far from each as they are from one another)
      const age = made ? S.day - P.born : 0, leaves = made ? smooth(LEAVES[0], LEAVES[1], age) : 0, toC = made ? [this.near(a, c!, u), this.near(c!, b, u)] : [0, 0], hold = small * (be === 'attract' ? 0.02 : be === 'repel' ? 0.50 : 0.10 + 0.20 * doubt), want = made ? mix(Math.max(apart0, toC[0] + toC[1] + 2 * hold), apart0, leaves) : apart0, part = made ? (toC[0] + hold) / (toC[0] + toC[1] + 2 * hold) : 0.5;
      /* (one that is ready only when it has left them long ago is put where it is by then: between them it would push them apart) */ const seated = () => { c!.pos.lerpVectors(a.pos, b.pos, part).addScaledVector(OUT, leaves * 0.6 * (a.reach + b.reach)); if (leaves) for (let k = 0; k < 6; k++) this.seat(c!, a.pos, b.pos, part, hold, leaves, c!.pos); };
      if (this.quick) { this.apart = Math.max(near + 0.02, want); a.pos.copy(line).multiplyScalar(-this.apart / 2); b.pos.copy(line).multiplyScalar(this.apart / 2); if (made) seated(); for (const s of here) s.being.at.copy(s.pos); far = this.apart; this.quick = false; } this.apart += (want - this.apart) * (1 - Math.exp(-step / 1.1));
      a.goal.copy(line).multiplyScalar(-this.apart / 2); b.goal.copy(line).multiplyScalar(this.apart / 2); if (made) { if (c!.here < 0.02) seated(); this.seat(c!, a.goal, b.goal, part, hold, leaves, c!.goal); }
      b.leanTo = leans(doubt); a.leanTo = -b.leanTo;
      // they touch, and are never inside one another
      const deep = near - far, between = made ? [[a, c!], [c!, b]].map(([p, q], i) => { const v = q.pos.clone().sub(p.pos), l = v.length() || 1; v.divideScalar(l); const in1 = this.near(p, q, v) - l; this.gives(i ? 2 : 1, p, q, v, -in1, -in1, small, step); return in1; }) : null; S.touching = between ? Math.min(...between) > -0.05 : deep > -0.03; if (this.recall) this.recalls();
      // (and when they have, they go back a little, as softly as they came)
      if (deep > -0.03 && step && now - this.touched > 1.5) { this.mark(); this.parted = this.touched = now; } if (S.touching && step) this.touched = Math.max(this.touched, now - 1.4);
      if (!net) this.gives(0, a, b, u, -deep, far - room, small, step); const parts = (now - this.parted) / PARTS; if (parts < 1 && !made && !net) { const j = BACK[be === 'attract' ? 0 : 1] * small * 2 * Math.sin(Math.PI * parts) ** 2 * step / PARTS; a.vel.addScaledVector(u, -j); b.vel.addScaledVector(u, j); }
      for (const s of [a, b]) { const o = s === a ? b : a; s.way.copy(o.pos).sub(s.pos).normalize(); s.being.u.uToward.value.copy(s.way).applyQuaternion(s.being.way.clone().invert()); }
    } else { S.touching = false; a.goal.set(0, 0, 0); a.leanTo = 0; }
    if (net) this.asOne(net, step, now); else if (step) { this.swim(a, step, now, !met || be !== 'repel'); if (met) this.swim(b, step, now, be !== 'repel'); if (made) this.swim(c!, step, now, true); if (joined > 0.4 && a.since === now) b.next = now; }
    this.closes(met, made, joined, step, now);
    this.runs(met, made, step, now);

    // --- what lives in them, and by what light it is seen ---
    const close = met ? 1 - smooth(0.05, 0.9, a.pos.distanceTo(b.pos) - this.lastNear) : 0, jolt = (this.jolt += (Math.exp(-(now - this.touched) / 1.6) * (now - this.touched < 9 ? 1 : 0) - this.jolt) * (1 - Math.exp(-step / 0.55))), pales = met ? paleAt(this.on.deeds, S.day) : 0, ease3 = 1 - Math.exp(-real / 0.45);
    this.black += ((this.light === 'black' ? 1 : 0) - this.black) * ease3; this.xray += ((this.light === 'xray' ? 1 : 0) - this.xray) * ease3; if (this.black < 1e-3) this.black = 0; if (this.xray < 1e-3) this.xray = 0; this.look.live.shine = 0.85 * this.black + 0.35 * this.xray;
    for (const s of net ? [...here, net] : here) {
      const e = now - s.since, k = 1 - Math.exp(-step / 1.5), to = !met ? [0.002, 0, 1, 0.0035] : be === 'attract' ? [0.006, 0.020 + 0.034 * close, 1.25 + 0.9 * close, 0.005] : be === 'repel' ? [-0.022, -0.004, 0.6, 0.002] : [-0.002, 0.026 * close * (1 - smooth(0.25, 0.45, ((since + 3) % 11) / 11)), 0.95, 0.004], t = s.tune;
      s.swell += (to[0] - s.swell) * k; s.toward += (to[1] - s.toward) * k; s.glow += (to[2] - s.glow) * k; s.heave += (to[3] - s.heave) * k; const small = clamp(s.reach / 0.6, 0.25, 1);
      s.follows(this.when(s), step); if (s !== c && s !== net) s.wears((s === a ? b : a).colours, 0.92 * joined, Math.max(PALES * Math.max(0, -s.fed), FADES * pales)); const high = 2 * s.level - 1, far = SPREADS * high; t.uGold.value.set(GOLDEN[0] - far, GOLDEN[1] - far);
      s.being.u.uStir.value.set((s.swell + BREATHES * (s.one.soft?.breath ?? 0) + FILLS * high - 0.016 * drawn(e) * s.beat + s.fed * (s.fed > 0 ? SWELLS : DRAWS) + GULPS * s.gulp) * small, s.toward * small, (s.heave + 0.012 * jolt) * small, now * 0.55 + (s === b ? 2 : 0)); if (s === net) s.being.u.uStir.value.set(0, 0, 0.0006, now * 0.55);
      t.uOwn.value = 0.022 * s.glow * (1 + 0.5 * drawn(e) * s.beat + 0.5 * jolt + 0.9 * Math.max(0, s.fed)); t.uGlow.value = 0.030 * s.glow * (1 + 0.8 * Math.max(0, s.fed));
      if (s.shocks) t.uSkin.value.set(stirred(s.shocks, this.when(s), s.from.outs?.skin), now, 0, 0);
      t.uBlack.value = this.black; t.uXray.value = this.xray; t.uDay.value.set(1, 1, 1).lerp(new THREE.Vector3(0.10, 0.085, 0.26), this.black).lerp(new THREE.Vector3(0.03, 0.035, 0.05), this.xray);
      if (this.light === 'xray') s.one.layers(LAYERS); for (const l of s.being.layers) (l.mesh.material as THREE.RawShaderMaterial).uniforms.uThere.value = smooth(l.day, l.day + 1.4, s.one.at);
      const o = s === a ? b : a; if (met && o.one.ready && s !== net) { s.being.u.uGuestAt.value.copy(o.pos); s.being.at.copy(s.pos); s.being.within(s.being.u.uGuestAt.value); s.being.u.uGuest.value.set(...(o.colours.uFire as [number, number, number] ?? [1, 0.3, 0.05])).multiplyScalar(0.55 * o.glow * b.here * (1 - this.black) * (1 - this.xray)); } else s.being.u.uGuest.value.set(0, 0, 0);
      t.uGift.value.copy(o.gives); for (let i = 0; i < MARKS; i++) { const m = s.marks[i], on = m ? Math.max(0, this.when(s) - m.day) : 0; t.uGiftIs.value.setComponent(i, m ? m.much * smooth(0, 1.6, on) : 0); if (m) (t.uGiftAt.value[i] as THREE.Vector4).set(m.at.x, m.at.y, m.at.z, wideOf(m, on)); }
      s.being.at.copy(s.pos);
    }
    { const { drifts } = this.look; drifts.much = this.look.expose; drifts.by(this.black, this.xray); drifts.step(step); } for (const s of here) this.comesOut(s, met, step, now, close, jolt);

    // --- the eye ---
    if (this.tick % 5 === 1 || this.dist < 0) this.extent(met); const { top, bottom, left, right } = this.free, tan = Math.tan(this.camera.fov * Math.PI / 360), aspect = this.camera.aspect, [long, tall] = this.upright ? [this.wide, this.high] : [this.high, this.wide], away = Math.max(Math.max(tall, 0.05) / tan / Math.max(0.3, 1 - top - bottom), Math.max(long, 0.05) / tan / aspect / Math.max(0.3, 1 - left - right)) * 1.03 + 0.35, ease = this.dist < 0 ? 1 : 1 - Math.exp(-real * Math.max(1, this.speed) / 1.9), own = now0 - this.hands < 9000;
    // (in the middle of what is left of the window)
    const lift = this.goalMid.clone().addScaledVector(this.upright ? Y : X, -(bottom - top) * away * tan).addScaledVector(this.upright ? X : Y, (this.upright ? 1 : -1) * (right - left) * away * tan * aspect);
    if (!own) { this.controls.target.lerp(lift, ease); const off = this.camera.position.clone().sub(this.controls.target), d = this.dist < 0 ? away : off.length(); this.dist = d + (away - d) * ease; off.normalize().lerp(Z, ease === 1 ? 1 : this.hands > 0 ? 1 - Math.exp(-dt / 5) : 1).normalize(); this.camera.position.copy(this.controls.target).addScaledVector(off, this.dist); }
    this.controls.update(); this.camera.updateMatrixWorld();

    // --- they are drawn ---
    const took = real * Math.max(1, this.speed); a.one.to(S.day, took); b.one.to(S.day, took); if (c) c.one.to(this.when(c), took, made ? 1 : 0.4); if (P.n) P.n.one.to(this.when(P.n), took, net ? 1 : 0.4); if (this.waits) { this.waits.a.one.to(0, took, 0.3); this.waits.b.one.to(0, took, 0.3); } // (they are put on the card little by little: nobody waits for them)
    const L = this.look.live;
    // (Light comes to them from many sides, and each has to be asked again as they grow. They grow slowly: so it goes round them a side at a time, now the one and now the other. Only one that has just come, or has gone to quite another day, is lit at once)
    for (const s of net ? [...here, net] : here) { const i = s === b ? 1 : 0, now0 = s.lamps < 0; if (Math.abs(s.one.at - s.lamps) > 0.6) s.haste = 60; s.lamps = s.one.at; L.light(now0 ? 999 : s.haste > 0 ? 5 : !met || this.tick % 2 === i ? 1 : 0, s.being, now0 || this.tick % 8 === 4 * i); s.haste -= 5; }
    const back = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 2), deep = (s: Swimmer) => this.camera.position.clone().sub(s.pos).dot(back) - s.reach * 0.30, plain = met ? Math.min(deep(a), deep(b)) * 0.6 + Math.max(deep(a), deep(b)) * 0.4 : deep(a);
    // (The lens sees all of them, as a rule. When they touch it goes to where that is, and opens; and where somebody clicked it does so there, for a while)
    if (this.picked && (now0 - this.picked.since > 40000 || !this.picked.s.being.shown)) this.picked = null; const { picked } = this, news = made && S.day - P.born < 6, spot = picked ? picked.s.being.without(picked.at.clone()) : news ? c!.pos.clone() : net ? net.pos.clone() : met && be === 'attract' && this.spot ? a.being.without(this.spot.clone()) : null, much = picked ? 1 : news ? 0.75 * smooth(6, 4.4, S.day - P.born) : spot ? smooth(0.55, 0.97, close) : 0, ke = this.calm ? 1 : 1 - Math.exp(-real / (picked ? 0.24 : 0.9));
    if (spot) { const z = this.camera.position.clone().sub(spot).dot(back); this.sharp = this.tight < 0.02 ? z : this.sharp + (z - this.sharp) * ke; this.opens += ((picked ? PICKED : TOUCHES) - this.opens) * (this.tight < 0.02 ? 1 : ke); } this.tight += (much - this.tight) * ke; if (this.tight < 1e-3) this.tight = 0;
    const focus = mix(plain, this.sharp, this.tight), seen = { camera: this.camera, target: this.controls.target, focus: Math.max(0.3, focus), open: mix(0.030, this.opens, this.tight) * focus / 8 };
    this.breathes(step, met); this.look.draw(seen); this.look.show(0); this.look.renderer.info.reset();
    // (a machine that has not the time for all of it draws them smaller)
    const many = L.beings.filter((q) => q.shown).length; if (many !== this.many) { this.many = many; this.pace.anew(); }
    if (S.playing && !this.held && this.tick > 40) this.pace.took(raw);
    if (this.boxed) this.frames(); this.drawnTo?.(S);
  };
  /**
   * What goes over between them can be seen, faintly, by whoever looks: now and then one of them is a little lighter for a while, toward the place where they touch, and then the other from there
   * on, which swells as it comes. It begins as the one draws together, has come to its end before there is another, and is not there at every stroke. It goes from the one that gives to the one that
   * takes; where they have become one, to and fro; and from either of them into the new one. Where their waters do not agree nothing goes over
   */
  private goes: { who: Swimmer | null; since: number; until: number; many: number; much: number } = { who: null, since: -99, until: 0, many: 0, much: 0 };
  private runs(met: boolean, made: boolean, step: number, now: number) {
    const { a, b, state: S, on: P, goes: g } = this, { c } = P; for (const s of all(P)) { s.tune.uPass.value.w = 0; s.gulp = 0; } if (!met || !this.spot) { g.who = null; g.much = 0; return; }
    const does = (d: string) => S.deeds.find((o) => o.does === d), gives = does('gives'), makes = !!does('makes'), can = S.be !== 'attract' ? [] : makes ? [a, b] : gives ? [gives.who ? b : a] : does('joins') || S.forced ? [g.many % 2 ? a : b] : [];
    if (now > g.until) { const who = can.find((s) => now - s.since < 0.25); if (who) { g.who = who; g.since = who.since; g.many++; g.until = now + 1.8 * RUNS + mix(RESTS[0], RESTS[1], who.odd(4)); } }
    // (they part, or are something else to each other: then it fades where it is)
    const near = can.length ? smooth(0.35, 0.10, a.pos.distanceTo(b.pos) - this.lastNear - (made ? 2 * c!.reach : 0)) : 0; g.much += (near - g.much) * (1 - Math.exp(-step / 0.8)); const { who } = g; if (!who || !all(P).includes(who) || g.much < 0.01) return;
    const e = (now - g.since) / RUNS, at = () => (made ? c!.pos.clone() : a.being.without(this.spot!.clone())), to = made ? c : makes ? null : who === a ? b : a; who.runs(at(), e, false, g.much); to?.runs(at(), e - 0.8, true, g.much);
  }
  /** The clear skin that closes round what they do between them: round both, once they have become one; and round the new one, from a little before there is anything of it to be seen */
  private closes(met: boolean, made: boolean, joined: number, step: number, now: number) {
    const { a, b, state: S, on: P } = this, { c } = P, { drifts } = this.look, k = 1 - Math.exp(-step / 1.2), small = clamp((a.reach + b.reach) / 1.6, 0.25, 1), at = this.spot && met ? a.being.without(this.spot.clone()) : null; if (met) this.line.lerp(b.pos.clone().sub(a.pos).normalize(), k || 1).normalize();
    // (one skin round the two of them: it begins as two that touch, as drops do, and draws out into one)
    const w = joined > 0 && at ? (this.sleeve ??= new Veil(drifts)) : this.sleeve; if (w) {
      if (joined > 0 && at) { const mid = at.clone().lerp(a.pos.clone().add(b.pos).multiplyScalar(0.5), joined), beat = 1 + 0.030 * drawn(now - a.since), grown = mix(0.14, 1, joined), far = a.pos.distanceTo(b.pos) / 2 + 0.46 * (a.reach + b.reach), ease = step ? 1 - Math.exp(-step / 0.9) : 1; if (w.there < 0.01) w.at.copy(mid); w.at.lerp(mid, ease); w.axis.copy(this.line); w.long += (far * grown * beat - w.long) * ease; w.wide += (0.92 * Math.max(a.reach, b.reach) * grown * beat - w.wide) * ease; w.waist = mix(0.62, 0.16, joined); w.uneven = 0.10; w.torn = 0; w.between(a.colours.uHigh, b.colours.uHigh, a.colours.uAlive); }
      w.there = smooth(0, 0.25, joined); w.put();
    }
    const brews = c && met ? smooth(P.born - 1.3, P.born - 0.1, S.day) : 0, v = brews > 0 ? (this.cocoon ??= new Veil(drifts)) : this.cocoon; if (v) {
      if (brews > 0 && c) {
        const day = S.day - P.born, last = c.one.last, to = made ? c.pos : at; if (to) { if (v.there < 0.01) this.born.copy(to); this.born.lerp(to, made ? 1 - Math.exp(-step / 0.5) : k); } v.at.copy(this.born); v.axis.copy(this.line); const large = made ? Math.max(0.12 * small, 1.10 * c.reach + 0.035) : 0.12 * small * brews, beat = 1 + 0.04 * Math.sin(now * 1.1); v.long += (large * 0.94 * beat - v.long) * (step ? 1 - Math.exp(-step / 0.9) : 1); v.wide += (large * 1.04 * beat - v.wide) * (step ? 1 - Math.exp(-step / 0.9) : 1);
        v.torn = smooth(HATCHES[0] * last, HATCHES[1] * last, day); v.uneven = 0.16 + 0.10 * v.torn; v.between(a.colours.uHigh, b.colours.uHigh, a.colours.uAlive);
      } v.there = brews; v.put();
    }
  }
  /** The water that they are in: what hangs in it goes aside when they come, and is driven off behind them when they draw together. (By other light it is hardly seen; and when the room goes dark it goes with that, but for a little) */
  private breathes(step: number, met: boolean) {
    const { air } = this.look; air.much = this.airs ? 0.3 + 0.7 * this.look.expose : 0; if (!this.airs) return; air.by(this.black, this.xray);
    air.step(step, this.controls.target, this.camera.position, (this.state.born ? all(this.on) : met ? [this.a, this.b] : [this.a]).map((s) => ({ at: s.pos, reach: s.reach, speed: s.vel, drives: s.jet.copy(s.aim).multiplyScalar(-0.9 * s.hard * push(this.clock - s.since)) })));
  }
  /** the lens goes to the place on one of them that is nearest there, or lets go of the last one */
  private pick(x: number, y: number, about: number) {
    const { a, b, state: S } = this, r = this.canvas.getBoundingClientRect(), v = new THREE.Vector3(), eye = this.camera.position; this.picked = null; let near = Infinity;
    for (const s of S.born ? all(this.on) : S.both ? [a, b] : [a]) { const [p, n] = this.laidOut(s); for (let i = 0; i < n; i += 3) { v.set(p[i], p[i + 1], p[i + 2]); const far = v.distanceTo(eye); v.project(this.camera); const off = Math.hypot((v.x + 1) / 2 * r.width + r.left - x, (1 - v.y) / 2 * r.height + r.top - y); if (off < 2.2 * about && far + off * 0.004 < near) { near = far + off * 0.004; this.picked = { s, at: s.being.within(new THREE.Vector3(p[i], p[i + 1], p[i + 2])), since: performance.now() }; } } }
  }
  /** how near their pivots can come along the line between them; or how near in a while, as they are turning now */
  private near(a: Swimmer, b: Swimmer, u: THREE.Vector3, soon = 0): number {
    const [wa, wb] = [a, b].map((s) => (soon ? s.will(soon) : s.being.way)), qa = wa.clone().invert(), m = this.laidIn(qa, wb, a.mid, b.mid), way = u.clone().applyQuaternion(qa), on = (more: number) => touching(a.stands!, this.when(a) + more, b.stands!, this.when(b) + more, m, way, a.reach + b.reach + 0.3);
    // (where they stand is known for every half day; and in between they grow on)
    const { at: was, where } = on(soon ? 0.2 : 0), at = soon ? was : mix(was, on(0.5).at, (this.when(b) * 2) % 1); if (soon || a !== this.a || b !== this.b) return Math.max(0.03, at); this.spot = where; return (this.lastNear = Math.max(0.1, at));
  }
  private laidOut(s: Swimmer, fine = false): [Float32Array, number] { /* (it is looked at as it will be drawn next. It must not be turned to that already: it would stand still for a picture after it, and go on by two steps in the one that follows) */ const m = new THREE.Matrix4().makeRotationFromQuaternion(s.turned(new THREE.Quaternion())).setPosition(s.pos).multiply(new THREE.Matrix4().makeTranslation(-s.mid.x, -s.mid.y, -s.mid.z)); return s.stands!.lay(this.when(s), m, fine); }
  /** how much room they take up, as they are looked at from in front */
  private extent(met: boolean) {
    let l = 9, r = -9, d = 9, u = -9; for (const s of this.state.born && met ? all(this.on) : met ? [this.a, this.b] : [this.a]) {
      const [p, n] = this.laidOut(s); let sl = 9, sr = -9, sd = 9, su = -9; for (let i = 0; i < n; i += 3) { sl = Math.min(sl, p[i]); sr = Math.max(sr, p[i]); sd = Math.min(sd, p[i + 1]); su = Math.max(su, p[i + 1]); }
      // (the one that is still coming in counts for as much as it is there)
      if (s === this.b && this.b.here < 0.98) { const k = smooth(0, 1, this.b.here); sl = mix(r, sl, k); sr = mix(r, sr, k); sd = mix(d, sd, k); su = mix(u, su, k); } l = Math.min(l, sl); r = Math.max(r, sr); d = Math.min(d, sd); u = Math.max(u, su);
    }
    // (One that is small is looked at from near, but not so near that it could not be seen to grow: and on the first days the eye does not come any nearer)
    const least = (v: number, f: number) => (v ** 4 + f ** 4) ** 0.25;
    const w = (r - l) / 2, h = (u - d) / 2, ra = this.a.being.radius, rb = this.b.being.radius, k = 0.13 * (met ? 1 - smooth(0.35, 0.75, (this.a.reach + this.b.reach) / (ra + rb)) : 1); this.goalMid.set((l + r) / 2, (d + u) / 2, 0); this.wide = least(mix(w, met ? (ra + rb) * 0.8 : ra * 0.8, k), FIRST[0]); this.high = least(mix(h, met ? Math.max(ra, rb) : ra, k), FIRST[1]);
  }
  /** Where they are on the page, each in a rectangle that goes along softly. Asked for once, it is kept up from then on */
  boxes(): [Box | null, Box | null, Box | null] { if (!this.boxed) { this.boxed = true; this.frames(true); } return [this.a.box, this.state.both ? this.b.box : null, this.state.born ? this.on.c!.box : null]; }
  /** what they take up of the page: the first of them (0), the other (1), or the new one (2), and then those beside it */
  covers(which: 0 | 1 | 2): Lies[] { const own = [this.a, this.b, this.on.c][which], here = this.state.born ? all(this.on) : [this.a, this.b]; return [...here.filter((s) => s === own), ...here.filter((s) => s !== own)].flatMap((s) => (s.cover ? [s.cover] : [])); }
  private frames(once = false) {
    const v = new THREE.Vector3(), [W, H] = this.size0; for (const s of all(this.on)) {
      if (!s.stands || !s.being.shown) { s.box = s.cover = null; continue; } if (!once && s.box && (this.tick + (s === this.b ? 1 : s === this.a ? 0 : 2)) % 3) continue;
      const [p, n] = this.laidOut(s, true), cover = (s.cover = new Spread(W, H)), more = s.stands.about * H / 2 / (Math.tan(this.camera.fov * Math.PI / 360) * this.camera.position.distanceTo(s.pos)); let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (let i = 0; i < n; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).project(this.camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); cover.add(x, y, more); }
      const k = s.box ? 0.35 : 1, o = s.box ?? { l, t, r, b }; s.box = { l: mix(o.l, l, k), t: mix(o.t, t, k), r: mix(o.r, r, k), b: mix(o.b, b, k) };
    }
  }
  /** where the first of them (or the other) grew on a day, on the page; nowhere, if no point of it did */
  private at3 = new Float32Array(3); grew(second: boolean, day: number): { x: number; y: number } | null { const s = second ? this.b : this.a; if (!s.stands || !s.being.shown || !s.one.grew(day, this.at3)) return null; return this.onPage(s.being.without(new THREE.Vector3(...this.at3))); }
  /** and how broad it was made on a day, if it is one that lies on its side: from where to where, on the page */
  private at6 = new Float32Array(6); measure(second: boolean, day: number): [number[], number[]] | null { const s = second ? this.b : this.a, e = this.at6; if (!s.stands || !s.being.shown || !s.one.ends(day, e)) return null; const [p, q] = [0, 3].map((k) => this.onPage(s.being.without(new THREE.Vector3(e[k], e[k + 1], e[k + 2])))); return [[p.x, p.y], [q.x, q.y]]; }
  /** what the days of the first of them (or of the other) did to it, and where such a thing is on the page */
  signs(second: boolean): Sign[] { const s = second ? this.b : this.a; return s.being.shown && s.stands ? s.one.signs : []; }
  signAt(second: boolean, g: Sign): { x: number; y: number } { return this.onPage((second ? this.b : this.a).being.without(new THREE.Vector3(...there(g.at, g.rides, this.state.day)))); }
  /** a place in the room as it lies on the page, in points of that */
  onPage(p: THREE.Vector3): { x: number; y: number } { const v = p.clone().project(this.camera); return { x: (v.x + 1) / 2 * this.size0[0], y: (1 - v.y) / 2 * this.size0[1] }; }
}
