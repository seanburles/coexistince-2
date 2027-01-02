// One body by itself. It is grown in view, or read; it can be put to any day of its month, turned, and looked at from very near;
// and when nothing moves a photograph is taken of it, which is laid over the moving picture as soon as it is good enough.
//
// While a body is being grown its skin is seen, just as it stands that day, and when the body itself is ready it comes to light in that.
// Another body grows by itself: the one before it goes first. The same one, moved by hand, grows about the one that stands there, which
// stays until then. All that takes long is done in a worker (worker.ts).

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Layers, Moment } from './body';
import { Bones } from './bones';
import { onClick } from './click';
import { stamp } from './keep';
import { axisOf, FIRST, framed, lying, seenAs, type Stance } from './frame';
import { LookAt } from './look';
import type { From } from './one';
import { Pace } from './pace';
import { AMBER, type Colours } from './palette';
import type { Light } from './room';
import { openAt, openness } from './course';
import { asked, ownColour, type Drift } from './drift';
import type { Outs } from './hands';
import { sendsOf } from './kinds';
import type { Out } from './out';
import type { Print } from './print';
import { clamp, mix, smooth } from './sim';
import { hasSkin, shocksOf, stirred } from './skin';
import { BREATHES, HEAVES, Soft, type Mood } from './soft';
import { Spread } from './tags';
import { about, midAt, midsOf } from './touch';
import type { Ask, Told } from './worker';
import type { Report } from '../export/stl';

/** a file for a printer, and what is known of it */
export interface Printed { file: ArrayBuffer; report: Report; pores: { open: number; were: number }; set?: Print['set'] }
/** what is told of it while it goes on */
export interface Hears {
  /** it stands at another day, or on the way there */ day?(t: number): void;
  /** somebody has brought the lens to a place on it */ focused?(): void;
  /** it is being grown, and has come so far */ growing?(day: number, pores: number): void;
  /** it is there: what is seen now is this body */ there?(): void;
  /** how many points and pores it has by the day it stands at; and, where it stands still, how many corners its triangles have */ counts?(points: number, pores: number, corners: number): void;
  /** it goes on by itself, or no longer */ playing?(on: boolean): void;
  /** what was kept was grown from other readings or by another rule, and it is grown here instead */ stale?(): void;
  /** the photograph has begun to be seen, or is gone again */ still?(on: boolean): void;
}
export interface Options { /** from which side it is first seen, in degrees: how far round, how far up, and how far it leans */ turn?: number; rise?: number; lean?: number; /** how much of the picture it takes up; and how near it is looked at from */ fill?: number; far?: number; /** what is drawn at the most, against the points of the screen */ sharp?: number; fov?: number; /** seconds to a day, when it goes on by itself */ second?: number; /** how many exposures the photograph has at the most, and to a frame */ most?: number; each?: number; /** it is left as it is drawn while it moves */ plain?: boolean; /** where it is put, off its middle */ off?: [number, number, number]; /** how bright the picture is */ expose?: number; /** the room has specks and haze in it, unless this says no */ air?: boolean; /** how wide and how high the room is, about the middle of the canvas, that it has to fit into: all of the canvas, if nothing is said */ within?: () => [number, number] }

const buffers = (m: Moment) => [m.bone.pos, m.bone.nor, m.bone.kind, m.bone.raw, m.mass.pos, m.mass.nor, m.mass.kind, m.film.pos, m.film.nor, m.film.kind, m.film.index].map((a) => a.buffer);
/** how wide the lens opens on a place that somebody has clicked on, against how far off that is */
const OPENS = 0.17;
/** and by how much of that on the end that grows, while its days go by */
const FOLLOWS = 0.6;
/** and on the first of its days time goes more slowly, by so much: that is when it begins */
const SLOWER = 0.5;
/** the days whose layers the X-ray shows: they come further and further apart, as what grows does (see room.ts) */
const LAYERS = [3, 5, 8, 13, 21];

interface Answer<T> { done(t: T): void; bad(e: Error): void }
/** all that belongs to one body: the worker that has it, what of it is on the card, and which day that is */
class Held {
  readonly worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  /** what came first: it as it stood on the day that was asked for */ first: Extract<Told, { body: unknown }> | null = null; grows: Extract<Told, { grows: unknown }> | null = null; layers: Layers | null = null; layered = false;
  parts: Partial<Record<'bone' | 'mass' | 'film' | 'sac' | 'thread' | 'web', THREE.Mesh>> = {}; /** what comes out of it, and how open its days make it for that */ out: Out | null = null; soft: Soft | null = null; /** and what it sends out into the water, if it is one that does (drift.ts) */ drift: Drift | null = null; /** how large it was, day by day (touch.ts) */ mids: number[][] | null = null; opens: number[]; /** the earthquakes of its days, if its skin answers to them (skin.ts) */ shocks: [number, number][] | null; still: THREE.Mesh | null = null; stillFor = -1; room: Moment[] = []; shown: Moment | null = null; waiting = false; asked = -1; at = -1; gone = false; /** whether it came to be seen is told to whoever asked for it */ given: (there: boolean) => void = () => {};
  constructor(public from: From, public colours: Colours, /** it is another body, and not the same one changed */ readonly fresh: boolean) { this.opens = openness(from.grow.days).map((o) => o.open); this.shocks = hasSkin(from.grow.habit.build?.kind) ? shocksOf(from.grow.days) : null; }
  ask(a: Ask, over: Transferable[] = []) { this.worker.postMessage(a, over); }
  /** what was asked of it that takes a while, and is not answered yet: the body written down, and a file for a printer. It is answered in the order in which it was asked */ keeps: Answer<Uint8Array>[] = []; files: Answer<Printed>[] = [];
  leave(look: LookAt) { for (const a of [...this.keeps, ...this.files]) a.bad(new Error('Another body took its place meanwhile. Try again.')); this.keeps = []; this.files = []; this.gone = true; this.worker.terminate(); for (const m of [this.still, ...Object.values(this.parts)]) if (m) look.drop(m); this.still = null; this.parts = {}; this.soft?.leave(); this.soft = null; this.drift?.leave(); this.drift = null; }
}

export class Studio {
  readonly look: LookAt; readonly camera: THREE.PerspectiveCamera; readonly controls: OrbitControls; readonly hears: Hears; readonly o: Options; light: Light = 'day';
  /** the day it is to stand at, and its last */ want = 31; last = 31; playing = false; /** a body is there to be seen */ ready = false; /** and one is being made that is not there yet */ get busy() { return !!this.next; }
  private canvas: HTMLCanvasElement; private on: Held | null = null; private next: Held | null = null; private warm: Promise<unknown>; private stop = false;
  private moved = true; private held = false; private own = false; private was = performance.now(); private outline: Float32Array = new Float32Array(3); private radius = 1.4; private whole = 8; private wide = 1;
  /** how dark it is while one takes the place of another: from one to nothing; and what is done when it is quite dark */ private lit = 0; private dark: (() => void) | null = null; private black = 0; private xray = 0;
  /** the skin of one that is growing: whether there is one, how much of it is seen, and how it stood last (and how much of its time it had then) */ private budded = false; private bud = 0; private skin: [Float32Array, number] | null = null;
  /** how far a body has come to light in its own skin; and where the lens is on its way to meanwhile */ private rise = 1; private goal: { at: THREE.Vector3; far: number; wide: number } | null = null;
  /** the place on it that somebody has clicked on: there the lens is sharp, and it opens so wide that hardly anything else is. Where it is sharp on its way there; and how far that has come, from nothing to one */ private picked: THREE.Vector3 | null = null; private sharp = new THREE.Vector3(); private tight = 0; /** how far it opens for that, to one */ private opens = 1;
  private quiet = 0; private each: number; private pace: Pace; private drew = false; private done = 0; private near = 0; private asking = false; private rest = 0; private asked = 0; private behind = 0; private settled = false; private isStill = false; private frozen = false;
  readonly most: number; private readonly good: number; /** what of the bone was made finer for the picture, and how long that took (to be looked at from outside) */ fine: number[] = [];

  constructor(canvas: HTMLCanvasElement, hears: Hears = {}, o: Options = {}) {
    this.canvas = canvas; this.hears = hears; this.o = o; this.look = new LookAt(canvas); this.pace = new Pace(this.look.live); this.camera = new THREE.PerspectiveCamera(o.fov ?? FIRST.fov, 1, 0.1, 50); this.controls = new OrbitControls(this.camera, canvas); this.controls.enableDamping = true; this.controls.dampingFactor = 0.09;
    this.controls.addEventListener('change', () => { this.moved = true; }); this.controls.addEventListener('start', () => { this.held = this.own = true; this.goal = null; }); this.controls.addEventListener('end', () => { this.held = false; }); this.controls.enabled = false; this.clicks();
    this.most = Math.min(o.most ?? 960, this.look.most); this.good = Math.min(96, this.most); this.each = o.each ?? 6; this.look.expose = 0; this.camera.position.set(0, 0, 8);
    addEventListener('resize', this.fit); this.fit(); this.warm = this.look.warm(); requestAnimationFrame(this.frame);
  }

  // --- which body ---

  /** This body is to be seen, as it stands on a day. Until it is ready the one before it stays, unless it is another altogether (`fresh`): then that goes as soon as there is something of the new one. And one that was still being made for this is let go */
  open(from: From, colours: Colours = AMBER, day = 31, fresh = false): Promise<boolean> {
    this.drop(); const h = (this.next = new Held(from, colours, fresh)), { grow } = from, make = () => h.ask({ grow: grow.days, habit: grow.habit, day, buds: true, ...(grow.beside ? { beside: grow.beside } : {}) }); if (!this.on) { this.wear(colours); this.goal = null; }
    return new Promise((done, bad) => {
      h.given = done; h.worker.onerror = (e) => { if (h.gone) return; e.preventDefault(); if (h === this.next) this.drop(); bad(new Error(e.message || 'It could not be grown')); };
      h.worker.onmessage = ({ data }: MessageEvent<Told>) => { if (h.gone) return; this.heard(h, data, make); if ('body' in data) void this.warm.then(() => this.swap(h, day)); };
      if (from.kept) h.ask({ read: from.kept.url, from: from.kept.from, day }); else make();
    });
  }
  /** the one that is being made is not wanted any more */
  drop() { const h = this.next; if (!h) return; this.next = this.dark = null; h.leave(this.look); h.given(false); this.shed(); this.moved = true; }
  /** the skin is not needed any more */ private shed() { this.look.live.bud(this.look.live.first, null); this.bud = 0; this.budded = false; this.skin = null; }
  private wear(colours: Colours) { const t = this.look.tune; for (const [k, v] of Object.entries(colours) as [keyof Colours, number[]][]) t[k].value.set(v[0], v[1], v[2]); }
  /** other colours for the body that is there: that is done at once */
  colour(colours: Colours) { if (this.on) this.on.colours = colours; if (this.next) this.next.colours = colours; this.wear(colours); this.on?.drift?.colour(colours); this.moved = true; }

  /** and with more of what comes out of it, or less: at once too. It moves for a while then, so that one sees what that has done */
  outs(o: Outs) { for (const h of [this.on, this.next]) if (h) { const was = h.from.outs ?? {}; if ((was.sacs ?? 0) === (o.sacs ?? 0) && (was.threads ?? 0) === (o.threads ?? 0) && (was.sends ?? 0) === (o.sends ?? 0) && (was.skin ?? 0) === (o.skin ?? 0)) continue; h.from = { ...h.from, outs: { ...o } }; h.soft?.wants(o); if (h === this.on) { this.stirs = true; this.rate = 1; this.since = 0; this.until = 6; this.stood = -1; } } }

  /** the body that stood there is gone, and nothing is there but what grows */
  private clear() { const { look } = this; this.on?.leave(look); look.live.leaveLayers(look.live.first); this.on = null; this.ready = false; this.controls.enabled = false; this.own = false; this.goal = null; this.picked = null; this.tight = 0; this.play(false); }
  /** It is ready. If its skin stands there by itself, it comes to light in that. If another body does, it goes dark for a moment, and when there is light again this one is there */
  private swap(h: Held, day: number) {
    if (h !== this.next) return; this.dark = () => {
      const look = this.look, { body: b, still, soft } = h.first!, first = !this.on, born = first && this.budded; if (h.fresh) this.own = false; if (this.on) { this.on.leave(look); look.live.leaveLayers(look.live.first); } this.on = h; this.next = null; if (born) this.rise = 0; else this.shed(); this.wear(h.colours);
      this.last = b.last; this.radius = b.ball.r; this.outline = b.outline; look.centre.set(b.ball.x, b.ball.y, b.ball.z); look.radius = b.ball.r * 0.98; h.at = h.first!.day; h.stillFor = h.at; if (first || h.fresh) this.want = Math.min(day, b.last); this.want = Math.min(this.want, b.last);
      h.still = look.add(still, 'bone'); h.parts.mass = look.add({ ...soft.mass, index: b.mass.index }, 'flesh'); h.parts.mass.geometry.setDrawRange(0, soft.mass.many ?? Infinity); h.parts.film = look.add(soft.film, 'film'); h.parts.film.geometry.setDrawRange(0, soft.film.many); h.first = { ...h.first!, still: null as never, soft: null as never }; if (h.grows) this.lay(h); if (h.out) this.comes(h); this.by(this.light);
      this.controls.enabled = true; if (born) this.goal = this.first(b.outline, this.o.fill ?? FIRST.fill); else if (this.own && this.stance.lean === this.about) this.reach(); else this.start(); this.moved = true; if (!this.ready) { this.ready = true; look.live.settle(); } this.count(h.at, still.index.length); this.hears.there?.(); this.hears.day?.(h.at); h.given(true);
    };
  }
  /** what it takes for it to stand at any day is laid out: that comes a moment after the rest */
  private lay(h: Held) { const { grows, room } = h.grows!; h.grows = null; h.room = room; const c = room[0].bone.pos.length / 3; h.parts.bone = this.look.add({ ...grows, pos: new Float32Array(c * 3), nor: new Float32Array(c * 3), kind: new Float32Array(c * 4), raw: new Float32Array(c * 3) }, 'bone'); h.parts.bone.visible = false; }

  /** what comes out of it is there: it swells out of its bone little by little */
  private comes(h: Held) { const { hull, tracks } = h.first!.body; h.soft = new Soft(h.out!, new Bones(hull, tracks, h.out!.path), this.calm).wants(h.from.outs); [h.parts.sac, h.parts.thread, h.parts.web] = this.look.comes(h.out!, h.soft); this.rate = 1; this.until = 9; this.stirs = true; this.since = 0; this.stood = -1; this.moved = true; const b = h.from.grow.habit.build, sort = this.calm ? null : sendsOf(b?.kind, b?.wall); if (sort) h.drift = this.look.drifts.make(sort, h.colours); }
  /** It moves for a while, and then it is still for a while, and never as long as the last time. While it is still the photograph is taken */
  private stir(h: Held, dt: number) {
    const { soft } = h; if (!soft) return;
    // (where nothing is to move by itself, all of it stands there at once as it would on that day)
    if (this.calm) { this.stirs = false; this.rate = 0; const t = Math.max(0, h.at); if (this.stood === h.at) return; this.stood = h.at; soft.settle(); soft.step(t, 0, this.mood(openAt(h.opens, t))); this.look.live.stirred(); this.moved = true; return; }
    this.since += dt; if (this.since > this.until) { this.stirs = !this.stirs; this.since = 0; this.turns++; const by = (this.turns * 0.618034) % 1; this.until = this.stirs ? 8 + 6 * by : 13 + 7 * by; }
    this.rate += ((this.stirs ? 1 : 0) - this.rate) * (1 - Math.exp(-dt / 0.9)); if (!this.stirs && this.rate < 0.02) this.rate = 0; const t = Math.max(0, h.at), open = openAt(h.opens, t);
    // (and what lives in the shell breathes: as long as it moves at all, and it comes to rest as it is in the photograph)
    const goes = smooth(0, 1, this.rate); this.look.live.first.u.uStir.value.set(BREATHES * soft.breath * goes, 0, HEAVES * goes, soft.time * 0.55);
    if (this.rate <= 0 && this.stood === h.at) return; this.stood = h.at; soft.step(t, dt * this.rate, this.mood(open)); this.look.live.stirred(); this.moved = true;
  }
  /** Its skin, if it has one that answers to a shock: how far it is stirred goes by its day, and the shapes on it run for as long as anything else of it moves */
  private skins(h: Held, dt: number) { const v = this.look.tune.uSkin.value, s = h.shocks ? stirred(h.shocks, Math.max(0, h.at), h.from.outs?.skin) : 0, on = s && !this.calm ? dt * Math.max(this.rate, this.playing ? 1 : 0) : 0; if (s === v.x && !on) return; v.x = s; v.y += on; this.moved = true; }
  /** a body by itself: nothing is near that it could feel for */ private mood(open: number): Mood { return { open: clamp(0.70 + 0.35 * open, 0.35, 1), way: this.none, toward: 0, stream: this.stream }; }
  /** nothing is to move by itself */ calm = matchMedia('(prefers-reduced-motion: reduce)').matches; private rate = 0; private until = 9; private stirs = false; private since = 0; private turns = 0; private stood = -1; private none = new THREE.Vector3(); /** the water goes by it slowly, and a little downward */ private stream = new THREE.Vector3(0.25, -0.85, 0.15);
  private heard(h: Held, data: Told, make: () => void) {
    const look = this.look, on = h === this.on;
    if ('stale' in data) { this.hears.stale?.(); make(); }
    else if ('heard' in data) {
      if (data.bud && h === this.next) {
        look.live.bud(look.live.first, data.bud, 0); this.budded = true; this.skin = [data.bud.pos, data.heard / h.from.grow.days.length]; this.moved = true;
        if (!this.on) this.round(); else if (h.fresh) this.dark ??= () => { this.clear(); this.wear(h.colours); this.bud = 0; this.round(); };
      } this.hears.growing?.(data.heard, data.pores);
    }
    else if ('body' in data) h.first = data;
    else if ('grows' in data) { h.grows = data; if (on) this.lay(h); }
    else if ('out' in data) { h.out = data.out; if (on) this.comes(h); }
    else if ('layers' in data) { h.layers = data.layers; if (on) { look.live.layer(look.live.first, data.layers); this.moved = true; } }
    else if ('kept' in data) h.keeps.shift()?.done(data.kept);
    else if ('file' in data) h.files.shift()?.done(data);
    else if (!on) return;
    else if ('moment' in data) {
      const m = data.moment; if (h.shown) h.room.push(h.shown); h.shown = m; h.at = h.asked; h.waiting = false; this.quiet = 0; look.renew(h.parts.bone!, m.bone); look.renew(h.parts.mass!, m.mass); look.renew(h.parts.film!, m.film); h.parts.bone!.visible = true; if (h.still) { look.drop(h.still); h.still = null; } this.moved = true; this.count(m.day, 0);
    } else if ('near' in data) { this.asking = false; if (this.near === 1 && h.still) { look.closer(h.still, data.near); this.near = 2; this.fine = data.near ? [data.near.many / 6, data.near.part.index.length / 6, Math.round(performance.now() - this.asked)] : []; } }
    else if ('still' in data) { h.waiting = false; if (data.day === h.at && this.want === h.at) { if (h.still) look.drop(h.still); h.still = look.add(data.still, 'bone'); h.parts.bone!.visible = false; this.moved = true; this.count(h.at, data.still.index.length); } }
  }
  private count(t: number, corners: number) { const c = this.on?.first?.body.came; if (!c || !this.hears.counts) return; const by = (days: Float32Array) => { let k = 0; while (k < days.length && days[k] <= t) k++; return k; }; this.hears.counts(by(c.points), by(c.pores), corners); }

  // --- what can be done with it ---

  /** how the one that is there is held, or the one that comes, while there is none */
  private get stance(): Stance { const { o } = this; return (this.on ?? this.next)?.from.stance ?? { turn: o.turn ?? FIRST.turn, rise: o.rise ?? FIRST.rise, lean: o.lean ?? FIRST.lean }; }
  /** whoever drags it turns it about the line of it that stands upright in the picture */ private about = 0;
  private leans(lean: number) { if (lean === this.about) return; this.about = lean; const c = this.controls as unknown as Record<'_quat' | '_quatInverse', THREE.Quaternion>; c._quat.setFromUnitVectors(new THREE.Vector3(...axisOf(lean)), new THREE.Vector3(0, 1, 0)); c._quatInverse.copy(c._quat).invert(); }
  /** What it is on its days, for whoever writes something beside it: where its days lie, and what each of them did to it (body.ts) */ get days() { const b = this.on?.first?.body; return b ? { trunk: b.trunk, across: b.across, signs: b.signs } : null; }
  /** and how it lies in its picture, if it lies on its side (frame.ts) */ get lies() { const b = this.on?.first?.body; return b?.trunk ? lying(b.outline, [b.ball.x, b.ball.y, b.ball.z], b.trunk, this.on!.from.grow.habit.build?.kind) : null; }
  /** where a place of it is on the page, in points from the corner of the canvas */
  onPage(x: number, y: number, z: number): [number, number] { const v = this.spot.set(x, y, z).project(this.camera); return [(v.x + 1) / 2 * this.canvas.clientWidth, (1 - v.y) / 2 * this.canvas.clientHeight]; } private spot = new THREE.Vector3();
  /** and which small squares of a page it takes up as it stands now, thorns and all (tags.ts): `w` and `h` are how large that is, and `x` and `y` where its picture is on it. Some of its pores are enough to know that */
  cover(w: number, h: number, x: number, y: number): Spread | null {
    const b = this.on?.first?.body; if (!b) return null; const { hull: H, tracks: T } = b, t = this.at, to = new Spread(w, h), W = this.canvas.clientWidth, L = this.canvas.clientHeight, v = this.spot;
    const each = Math.max(1, Math.floor(T.length / 1500)), more = about(H, T, each) * L / 2 / (Math.tan(this.camera.fov * Math.PI / 360) * this.camera.position.distanceTo(this.controls.target)); for (let i = 0; i < T.length; i += each) { let o = T[i] * 5; const end = i + 1 < T.length ? T[i + 1] * 5 : H.length; if (H[o + 4] > t) continue; while (o + 5 < end && H[o + 9] <= t) o += 5; v.set(H[o], H[o + 1], H[o + 2]).project(this.camera); to.add((v.x + 1) / 2 * W + x, (1 - v.y) / 2 * L + y, more); }
    return to;
  }
  /** the day it stands at */ get at() { return this.on?.at ?? -1; }
  /** on which day each of its points came, and each of its pores */ get came() { return this.on?.first?.body.came ?? null; }
  /** the first of its days on which there is anything of it: one that has a kind begins as a small ball (germ.ts) */ private get least() { return this.on?.from.grow.habit.build ? 0 : 0.6; }
  /** to another day */ seek(t: number) { this.play(false); this.want = clamp(t, this.least, this.last); }
  /** it goes on by itself, from its first day if it stands at its last */
  play(on: boolean) { if (on && !this.on) return; if (on && this.want >= this.last - 0.01) this.want = this.least; if (on !== this.playing) { this.playing = on; this.hears.playing?.(on); } }
  /** by what light it is seen */ by(light: Light) { this.light = light; if (light === 'xray' && this.on && !this.on.layered) { this.on.layered = true; this.on.ask({ layers: LAYERS }); } this.moved = true; }
  /** its skeleton as it stands on the day that is shown, as a file for a printer */
  print(mm: number, least: number, name: string): Promise<Printed> { if (!this.on) return Promise.reject(new Error('There is no body yet')); this.play(false); const h = this.on; return new Promise((done, bad) => { h.files.push({ done, bad }); h.ask({ print: this.want, mm, least, name }); }); }
  /** the body itself, written down: `from` says of which readings and habit it is (see `stamp`) */
  kept(from: string): Promise<Uint8Array> { if (!this.on) return Promise.reject(new Error('There is no body yet')); const h = this.on; return new Promise((done, bad) => { h.keeps.push({ done, bad }); h.ask({ keep: from }); }); }
  /** what is seen just now, as a picture */
  shot(): Promise<Blob> { this.look.show(this.done); return new Promise((done, bad) => this.canvas.toBlob((b) => (b ? done(b) : bad(new Error('No picture came of it'))), 'image/jpeg', 0.92)); }
  /** Its picture on its last day, in a square, from where it is looked at first; and how wide it is to its height there. It takes a moment, in which the page is shown the picture that was there before */
  async portrait(size = 1600, exposures = 320): Promise<{ picture: Blob; wide: number }> {
    if (!this.on) throw new Error('There is no body yet'); const { canvas, camera, controls, look } = this, light = this.light, over = document.createElement('canvas'); this.play(false); this.light = 'day'; this.want = this.last;
    for (let k = 0; k < 400 && !(this.on.still && this.on.at === this.last && !look.live.dark && !this.black && !this.xray && !this.dark && this.lit >= 1 && this.rise >= 1 && !this.goal && this.on.soft); k++) await new Promise((r) => setTimeout(r, 20)); if (!this.on.still) throw new Error('It did not come to rest');
    // (what is seen meanwhile is the page's own last picture of it)
    this.look.show(this.done); over.width = canvas.width; over.height = canvas.height; over.getContext('2d')!.drawImage(canvas, 0, 0); over.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; canvas.after(over); this.frozen = true;
    this.look.air.much = this.look.drifts.much = 0; // (in its picture it is alone; and what comes out of it stands there as it would at the first moment)
    if (this.on.soft) { const { soft, opens } = this.on; soft.settle(); soft.step(this.last, 1e-6, this.mood(openAt(opens, this.last))); this.stood = -1; }
    const was = { p: camera.position.clone(), t: controls.target.clone(), up: camera.up.clone(), zoom: camera.zoom, aspect: camera.aspect, wide: this.wide, whole: this.whole, w: canvas.width, h: canvas.height, expose: look.expose, own: this.own };
    try {
      look.closer(this.on.still, null); camera.aspect = 1; look.size(size, size); this.start(); look.expose = 1; this.lit = 1; const { wide } = this, seen = { camera, target: controls.target, ...this.lens() }; look.begin(); for (let n = 0; n < exposures; n += 4) { look.shoot(4, seen); while (look.busy) await new Promise((r) => setTimeout(r, 2)); }
      look.show(1); const flat = document.createElement('canvas'), c = flat.getContext('2d')!; flat.width = flat.height = size; c.drawImage(canvas, 0, 0);
      // (a thread may hang out further than the picture goes: it fades before its edge)
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x < 0 ? size : 0, b = y < 0 ? size : 0, g = c.createLinearGradient(a, b, a + x * size * 0.05, b + y * size * 0.05); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, size, size); }
      const picture = await new Promise<Blob | null>((done) => flat.toBlob(done, 'image/jpeg', 0.88)); if (!picture) throw new Error('No picture came of it'); return { picture, wide };
    } finally { this.frozen = false; camera.aspect = was.aspect; this.wide = was.wide; this.whole = was.whole; this.own = was.own; look.size(was.w, was.h); look.expose = was.expose; camera.up.copy(was.up); camera.position.copy(was.p); controls.target.copy(was.t); this.zoom(); controls.update(); this.light = light; this.moved = true; this.near = 0; setTimeout(() => over.remove(), 260); }
  }
  leave() { this.stop = true; removeEventListener('resize', this.fit); this.controls.dispose(); this.drop(); this.on?.leave(this.look); this.look.renderer.dispose(); }

  // --- from where it is looked at ---

  fit = () => {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight; if (!w || !h || this.frozen) return; const s = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(5.2e6 / (w * h)))) * (this.o.sharp ?? 1); this.camera.aspect = w / h; this.zoom(); this.look.size(Math.round(w * s), Math.round(h * s)); if (this.ready && !this.own) this.start(); this.moved = true;
  };
  /** It is first set in a square, as its portrait is, and the lens then fits that square into a window of any shape: so it stands there just as in the picture, and is looked at from as near on a phone as on a wall. `wide` is how wide it is to its height */
  private zoom() { const { camera, wide, canvas } = this, [w, h] = this.frozen || !this.o.within ? [camera.aspect, 1] : this.o.within().map((v) => Math.max(40, v) / canvas.clientHeight); camera.zoom = Math.min(h * Math.max(1, wide), w * Math.max(1, 1 / wide)); this.controls.panSpeed = 1 / camera.zoom; camera.updateProjectionMatrix(); }
  /** look at it from a side, near enough for it to fill its share of the picture. It hangs there leaning, as a thing does that nobody has stood up */
  from(turn: number, rise: number, lean: number, near = 1) {
    const { camera, controls } = this, { side, up } = seenAs({ turn, rise, lean }), s = new THREE.Vector3(...side); this.leans(lean); camera.up.set(...up); const { at, far } = this.set(this.outline, s, this.o.fill ?? FIRST.fill); if (this.o.off) at.add(new THREE.Vector3(...this.o.off));
    this.whole = far; camera.position.copy(at).addScaledVector(s, far * near); controls.target.copy(at); controls.update(); this.moved = true;
  }
  /** where to look, and from how far, for all of it to be in the picture from a side: `fill` is how much of the picture it takes up */
  private set(all: Float32Array, side: THREE.Vector3, fill: number) { const { camera, look } = this, f = framed(all, look.centre.toArray(), side.toArray(), camera.up.toArray(), camera.fov, fill); this.wide = f.wide; this.zoom(); return { at: new THREE.Vector3(...f.at), far: f.far, wide: f.wide }; }
  start() { const { turn, rise, lean } = this.stance; this.from(turn, rise, lean, this.o.far ?? 1); }
  /** back to where it was looked at from first */ home() { this.own = false; this.picked = null; this.start(); }
  /** another body stands there now, and is looked at from the same side, and from as near for its size */
  private reach() { const { camera, controls } = this, near = camera.position.distanceTo(controls.target) / this.whole, side = camera.position.clone().sub(controls.target).normalize(), { at, far } = this.set(this.outline, side, this.o.fill ?? FIRST.fill); this.whole = far; controls.target.copy(at); camera.position.copy(at).addScaledVector(side, far * near); controls.update(); }
  /** where the lens has to be for all of it to be seen from the side that a body is first seen from */
  private first(all: Float32Array, fill: number) { const { o, look, camera } = this, { side, up } = seenAs(this.stance), f = framed(all, look.centre.toArray(), side, up, camera.fov, fill), at = new THREE.Vector3(...f.at); if (o.off) at.add(new THREE.Vector3(...o.off)); return { at, far: f.far * (o.far ?? 1), wide: f.wide }; }
  /** The skin of one that grows by itself. It is kept in the middle, and looked at from further off than it needs, so that one sees how it grows; and toward its last day from as near as the body that will come of it */
  private round() {
    const { look } = this, [pos, part] = this.skin!, n = pos.length / 3, step = Math.max(1, Math.floor(n / 1000)), some = new Float32Array(Math.floor(n / step) * 3); for (let i = 0; i < some.length / 3; i++) for (let c = 0; c < 3; c++) some[i * 3 + c] = pos[i * step * 3 + c];
    const v = new THREE.Vector3(); look.centre.set(0, 0, 0); for (let i = 0; i < some.length; i += 3) look.centre.addScaledVector(v.fromArray(some, i), 3 / some.length); let r = 0.3; for (let i = 0; i < some.length; i += 3) r = Math.max(r, v.fromArray(some, i).distanceTo(look.centre)); look.radius = this.radius = r;
    const late = smooth(0.45, 1, part), begun = !this.goal, goal = (this.goal = this.first(some, THREE.MathUtils.lerp(0.62, this.o.fill ?? FIRST.fill, late))); goal.far = Math.max(goal.far, 3.4 * (1 - late)); if (begun) this.approach(99);
  }
  /** and it goes there, softly */
  private approach(dt: number) {
    const goal = this.goal!, k = 1 - Math.exp(-dt / 0.42), { camera, controls } = this, { side, up } = seenAs(this.stance); this.leans(this.stance.lean); this.wide += (goal.wide - this.wide) * k; this.whole += (goal.far - this.whole) * k; controls.target.lerp(goal.at, k); if (dt > 9) { this.wide = goal.wide; this.whole = goal.far; controls.target.copy(goal.at); }
    this.zoom(); camera.up.set(...up); camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(...side), this.whole); camera.lookAt(controls.target); camera.updateMatrixWorld(); this.moved = true;
    if (this.on && Math.abs(goal.far - this.whole) < 4e-4 * goal.far && Math.abs(goal.wide - this.wide) < 1e-3 && goal.at.distanceTo(controls.target) < 4e-4 * goal.far) { this.goal = null; this.start(); }
  }
  /** A click on it, and not the beginning of a turn, brings the lens to that place; one beside it lets that go again */
  private clicks() { onClick(this.canvas, (x, y, about) => { if (!this.ready || this.frozen) return; const to = this.under(x, y, about); this.sharpen(to); if (to) this.hears.focused?.(); }); }
  /** the lens goes to a place on it; or, without one, back to how it sees by itself */
  sharpen(to: THREE.Vector3 | null) { if (to && this.tight < 0.02) { const { focus } = this.lens(), { camera } = this; this.sharp.copy(to).addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2), to.clone().sub(camera.position).dot(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2)) * -1 - focus); } this.picked = to; this.moved = true; }
  /** the nearest place of its bone within so many points of the screen from there */
  private under(x: number, y: number, about: number): THREE.Vector3 | null {
    const m = this.on?.still ?? this.on?.parts.bone, all = m?.geometry.getAttribute('position')?.array as Float32Array | undefined; if (!all) return null; const { camera, canvas } = this, box = canvas.getBoundingClientRect(), e = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, wide = box.width / 2, high = box.height / 2, to = [x - box.left - wide, box.top + high - y]; let best = -1, near = Infinity;
    for (let i = 0; i < all.length; i += 3) { const a = all[i], b = all[i + 1], c = all[i + 2], w = e[3] * a + e[7] * b + e[11] * c + e[15]; if (w < 0.05 || w >= near) continue; const h = (e[0] * a + e[4] * b + e[8] * c + e[12]) / w * wide - to[0], v = (e[1] * a + e[5] * b + e[9] * c + e[13]) / w * high - to[1]; if (h * h + v * v < about * about) { best = i; near = w; } }
    return best < 0 ? null : new THREE.Vector3(all[best], all[best + 1], all[best + 2]);
  }
  /** While its days go by, and as long as it stands at one of them, the lens stays with the end that is growing: on its skin there, on the side that is seen */
  private living(): THREE.Vector3 | null {
    const h = this.on, T = h?.first?.body.trunk; if (!h || !T || !this.ready || this.o.plain || h.at < 0 || h.at >= this.last - 0.05) return null; const t = h.at; let i = 0; while (i + 11 < T.length && T[i + 11] <= t) i += 6;
    const j = Math.min(T.length - 6, i + 6), u = T[j + 5] > T[i + 5] ? clamp((t - T[i + 5]) / (T[j + 5] - T[i + 5])) : 0, [x, y, z, w, up] = [0, 1, 2, 3, 4].map((c) => T[i + c] + (T[j + c] - T[i + c]) * u), v = new THREE.Vector3(x, y, z); return v.add(this.camera.position.clone().sub(v).setLength(0.85 * Math.min(w, up)));
  }
  /** the lens on its way to where it is to be sharp */
  private focuses(dt: number) {
    const k = this.calm ? 1 : 1 - Math.exp(-dt * 4.5), end = this.picked ? null : this.living(), on = this.picked ?? end, to = on ? 1 : 0, opens = end ? FOLLOWS : 1; if (on) { if (end && this.tight < 0.02) this.sharp.copy(end); if (this.sharp.distanceToSquared(on) > 1e-8) { this.sharp.lerp(on, k); this.moved = true; } if (this.opens !== opens) { this.opens = Math.abs(this.opens - opens) < 2e-3 || this.tight < 0.02 ? opens : this.opens + (opens - this.opens) * k; this.moved = true; } }
    if (this.tight !== to) { this.tight = Math.abs(this.tight - to) < 2e-3 ? to : this.tight + (to - this.tight) * k; this.moved = true; } }
  /** where the lens is sharp, and how far it is open: on what is nearest about the middle of the picture. Come closer and it closes, as a macro lens has to, or hardly anything would be sharp. Where somebody has said what is to be sharp, it is that, and it is opened wide */
  private lens(): { focus: number; open: number } {
    const by = this.itself(); if (!this.tight) return by; const { camera, controls } = this, d = camera.position.distanceTo(controls.target), z = this.sharp.clone().sub(camera.position).dot(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2)) * -1; return { focus: Math.max(0.2, THREE.MathUtils.lerp(by.focus, z, this.tight)), open: THREE.MathUtils.lerp(by.open, Math.max(by.open, this.opens * OPENS * Math.min(1, d / this.whole) ** 0.7 * d / 8), this.tight) };
  }
  private itself() {
    const { camera, controls, outline } = this, v = new THREE.Vector3(), way = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), e = camera.position, t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom, d = e.distanceTo(controls.target); camera.updateMatrixWorld(); camera.matrixWorld.extractBasis(right, up, way); let sum = 0, all = 0, least = 99; const at: number[] = [];
    if (!this.ready) return { focus: d, open: 0.02 * d / 8 };
    for (let i = 0; i < outline.length; i += 3) { v.set(outline[i], outline[i + 1], outline[i + 2]).sub(e); const z = -v.dot(way); if (z < 0.1) continue; const r = Math.hypot(v.dot(right), v.dot(up)) / z / t; if (r > 0.9) continue; const s = z + r * 0.5; at.push(z, s); least = Math.min(least, s); }
    for (let i = 0; i < at.length; i += 2) { const w = Math.exp(-(at[i + 1] - least) / 0.05); sum += at[i] * w; all += w; }
    const near = THREE.MathUtils.smoothstep(d / this.whole, 0.45, 0.95); return { focus: THREE.MathUtils.lerp(all ? sum / all + 0.03 : d, d - this.radius * 0.22, near), open: THREE.MathUtils.lerp(0.115 * Math.min(1, d / this.whole) ** 1.3, 0.045, near) * d / 8 };
  }
  /** and the same for the one who has to say how fine the bone must be from there */
  private seenFrom() { const { camera, canvas } = this, [right, up, back] = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, i).toArray()), high = Math.tan(camera.fov * Math.PI / 360) / camera.zoom; return { eye: camera.position.toArray(), right, up, back, scale: canvas.height / 2 / high, wide: high * camera.aspect, high, ...this.lens() }; }

  // --- a picture at a time ---

  // As long as anything moves the moving picture is shown, which is clean from its first frame. Once nothing does, a photograph is
  // taken behind it, a few exposures to a frame, and is laid over it when it is good enough to be seen.
  private frame = () => {
    if (this.stop) return; requestAnimationFrame(this.frame); const now = performance.now(), dt = Math.min(0.1, (now - this.was) / 1000); this.was = now; if (this.frozen) return; const { look, camera, controls } = this, h = this.on;
    if (!h && !this.next?.first && !this.budded) return;
    // (one goes, and the other comes)
    if (this.dark) { if (h) this.lit = Math.max(0, this.lit - dt / 0.26); if (!h || this.lit <= 0) { const turn = this.dark; this.dark = null; turn(); if (!h && !this.budded) this.lit = 1; } this.moved = true; } else if (this.lit < 1) { this.lit = Math.min(1, this.lit + dt / 0.45); this.moved = true; } look.expose = smooth(0, 1, this.lit) * (this.o.expose ?? 1);
    if (this.rise < 1) { this.rise = Math.min(1, this.rise + dt / 1.2); this.moved = true; } if (this.goal) this.approach(dt); this.focuses(dt); const risen = smooth(0, 1, this.rise);
    // (about a body that stands there the skin is a hint of what will come; and of another body nothing is seen while the one before it is there)
    if (this.budded) { const { next } = this; this.bud += ((next ? 1 : 0) - this.bud) * (1 - Math.exp(-dt / 0.35)); if (!next && this.bud < 4e-3) this.shed(); else look.live.fade(look.live.first, this.bud * (this.on && next ? (next.fresh ? 0 : 0.8) : 1)); this.moved = true; }
    const ease = 1 - Math.exp(-dt / 0.3), T = look.tune; for (const [k, to] of [['black', this.light === 'black' ? 1 : 0], ['xray', this.light === 'xray' ? 1 : 0]] as const) if (Math.abs(this[k] - to) > 1e-3) { this[k] += (to - this[k]) * ease; this.moved = true; } else if (this[k] !== to) { this[k] = to; this.moved = true; }
    const other = this.black > 0 || this.xray > 0; T.uBlack.value = this.black; T.uXray.value = this.xray; T.uDay.value.set(1, 1, 1).lerp(new THREE.Vector3(0.10, 0.085, 0.26), this.black).lerp(new THREE.Vector3(0.03, 0.035, 0.05), this.xray); look.live.shine = 0.85 * this.black + 0.35 * this.xray + 0.5 * this.bud * (this.on ? 1 - risen : 1); T.uDay.value.multiplyScalar(risen); T.uOwn.value = 0.022 * risen; T.uGlow.value = 0.030 * risen;
    if (h) for (const l of look.live.first.layers) (l.mesh.material as THREE.RawShaderMaterial).uniforms.uThere.value = smooth(l.day, l.day + 1.4, h.at);
    if (h) {
      const before = camera.position.clone(); controls.update(); { const step = before.distanceTo(camera.position) / before.distanceTo(controls.target); if (this.moved && !this.held && step > 0 && step < 1.5e-4) { controls.enableDamping = false; controls.update(); controls.enableDamping = true; } } // (what is left of a turn once it can hardly be seen is let go, so that it comes to rest)
      if (this.playing) { this.want = Math.min(this.last, this.want + dt / (this.o.second ?? 1.1) * mix(SLOWER, 1, smooth(0.4, 2.4, this.want))); if (this.want >= this.last) this.play(false); }
      if (h.parts.bone) {
        if (!h.waiting && this.want !== h.at && h.room.length) { const to = h.room.pop()!; h.asked = this.want; h.waiting = true; h.ask({ at: this.want, to }, buffers(to)); }
        else if (!this.o.plain && !h.waiting && this.want === h.at && !h.still && h.stillFor !== h.at && (this.quiet += dt) > 0.12) { h.waiting = true; h.stillFor = h.at; h.ask({ still: h.at }); }
        if (this.want !== h.at) h.stillFor = -1;
      }
      this.hears.day?.(this.playing ? this.want : h.at < 0 ? this.want : h.at);
    }
    if (h) { this.stir(h, dt); this.skins(h, dt); }
    let shown = false; if (!this.calm) this.breathes(dt);
    if (this.moved || look.live.dark) {
      if (this.calm) this.breathes(0); shown = true; const seen = { camera, target: controls.target, ...this.lens() }; look.live.light(h?.still ? 999 : 26, undefined, true, this.rate > 0 ? 3 : 12); look.draw(seen); look.begin(); look.show(0); this.moved = false; this.done = this.near = this.rest = 0; if (this.isStill) { this.isStill = false; this.hears.still?.(false); }
      // (a machine that has not the time for all of it draws the moving picture smaller; the photograph is always whole)
      if (this.drew) this.pace.took(dt); this.drew = true;
      if (!this.canvas.classList.contains('on')) this.canvas.classList.add('on');
    } else this.drew = false;
    if (this.drew || other || !h) { /* (it has just been drawn; and by these lights there is no photograph) */ }
    else if (h.still && this.near < 2 && !this.o.plain) { if (!this.near && !this.asking && (this.rest += dt) > 0.04) { this.near = 1; this.asking = true; this.asked = now; h.ask({ near: this.seenFrom() }); } }
    else if (h.still || this.o.plain) {
      // (as many to a frame as are done by the next one)
      if (look.count < this.most) { if (look.busy) this.behind++; else { if (!this.o.each) this.each = this.behind ? Math.max(2, this.each - this.behind) : Math.min(12, this.each + 1); this.behind = 0; look.shoot(Math.min(this.each, this.most - look.count), { camera, target: controls.target, ...this.lens() }); } }
      if (look.count >= this.good && (this.done < 1 || look.count < this.most)) this.done = Math.min(1, this.done + dt / 0.7); if (look.count < this.most || this.done < 1 || !this.settled) { look.show(this.done * this.done * (3 - 2 * this.done)); shown = true; this.settled = look.count >= this.most && this.done >= 1; }
      if (this.done > 0 && !this.isStill) { this.isStill = true; this.hears.still?.(true); }
    }
    // (what hangs in the room goes on, also when nothing else does)
    if (!shown && !this.calm && look.air.much > 0) look.show(this.done * this.done * (3 - 2 * this.done));
    if (this.moved || this.done < 1) this.settled = false;
  };
  /** the water that it is in, with what hangs in there */
  private breathes(dt: number) {
    const { air, expose, drifts, live } = this.look, h = this.on, d = h?.drift; drifts.much = Math.min(1, expose); if (d && h.out) { drifts.step(dt); drifts.by(this.black, this.xray); const T = h.first!.body.trunk, t = Math.max(0, h.at); let i = 0; if (T) while (i + 11 < T.length && T[i + 11] <= t) i += 6; d.step(dt, { being: live.first, day: t, vents: h.out.vents, front: T ? T.subarray(i, i + 3) : live.first.centre.toArray(), size: clamp(midAt((h.mids ??= midsOf(h.first!.body.hull, h.first!.body.hull.length, h.first!.body.last)), t, new THREE.Vector3()) / 0.9, 0.25, 1.1), much: asked(h.from.outs?.sends), colour: (_x, _y, _z, lot) => ownColour(h.colours, lot), feels: 0 }); } air.much = this.o.air === false ? 0 : 0.3 + 0.7 * Math.min(1, expose); if (!air.much) return; air.by(this.black, this.xray); air.step(dt, this.controls.target, this.camera.position); }
  /** how far the photograph has come: how many exposures, and how much of it is seen */ get photograph() { return { count: this.on?.still || this.o.plain ? this.look.count : 0, done: this.done, each: this.each }; } get width() { return this.wide; }
}
/** says of which readings and habit a body is, for `kept` and for whoever reads it again */
export { stamp };
