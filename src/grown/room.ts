// Two bodies in one dark room, through the days of one month.
//
// First there is one of them, alone, and it grows. After some days the other comes in out of the dark, half grown itself; and from
// then on what they do is what their days make of them (course.ts): they are drawn together and touch, or come and stop and go
// back, or keep apart. They go on growing all the while, and what they were to each other stays in their bones: a point that
// grows on a day when they are drawn together bends toward the other one, and on a day when they are not it bends away.
//
// Bone does not move. What is alive in them does: it draws together, and with that they are pushed along, as a jellyfish is, and
// glide, and slow down. It swells toward the other, and comes out through the pores on that side, or draws back deep into its bone.
// Where they touch some of the colour of each goes over into the other. It spreads there for some days, and it stays.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { COMES, pullAt, tieAt, type Be, type Tie } from './course';
import type { Being } from './live';
import { LookAt } from './look';
import { One, type From } from './one';
import { Pace } from './pace';
import type { Colours } from './palette';
import { clamp, mix, smooth } from './sim';
import { MARKS, tuning } from './stuff';
import { Stands, touching } from './touch';

export interface Guest { id: string; from: From; /** the colours it has of its own */ colours: Colours; /** which side of it is seen, in degrees */ side: number }
export interface Staged { /** the second one may be missing: then the first stays alone */ guests: [Guest, Guest | null]; course: Tie[] }
/** by what light they are seen: that of the lamps; the black light, which shows what is alive; or the X-ray, which shows what they have grown through */
export type Light = 'day' | 'black' | 'xray';
/** how things stand, for whoever writes about it */
export interface State { day: number; last: number; both: boolean; be: Be; tie: Tie; touching: boolean; forced: boolean; playing: boolean; over: boolean }
/** a rectangle on the page */
export interface Box { l: number; t: number; r: number; b: number }

/** seconds to a day; how long a glide lasts, how fast they ever go, and how long what lives in them draws together */
const PER_DAY = 4.6, GLIDE = 2.7, FASTEST = 0.42, SQUEEZE = 1.3;
/** the days whose layers the X-ray shows: they come further and further apart, as what grows does */
const LAYERS = [3, 5, 8, 13, 21];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), GOLD = (Math.sqrt(5) - 1) / 2;
const push = (s: number) => (s < 0 || s > SQUEEZE ? 0 : Math.sin(Math.PI * s / SQUEEZE) ** 2 * 2 / SQUEEZE), drawn = (s: number) => smooth(0, 0.6, s) * (1 - smooth(0.7, 3.4, s));

type Tune = ReturnType<typeof tuning>;
class Swimmer {
  one: One; being: Being; stands: Stands | null = null; sign: number; side: number; colours: Colours; tune: Tune = tuning(); from: From; id: string;
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); goal = new THREE.Vector3(); way = new THREE.Vector3(); /** how far it leans over, and round */ lean = 0; round = 0; leanTo = 0; roundTo = 0; nod = 0; nodTo = 0;
  /** when it was last pushed on, how hard and which way, and when it will be again */ since = -9; hard = 0; next = 0; many = 0; aim = new THREE.Vector3(); reach = 0.15; mid = new THREE.Vector3(); swell = 0; toward = 0; glow = 1; heave = 0; here = 0; beat = 0;
  /** the day it was last lit on, and how much of that is to be done in haste */ lit = 0; haste = 0; /** where the other has touched it, as it lies in itself, and on which day */ marks: { at: THREE.Vector3; day: number; much: number }[] = []; box: Box | null = null;
  constructor(look: LookAt, g: Guest, sign: number) { this.id = g.id; this.from = g.from; this.colours = g.colours; for (const [k, v] of Object.entries(g.colours)) (this.tune as unknown as Record<string, { value: { set?: (...a: number[]) => void } }>)[k]?.value.set?.(...v); this.being = look.live.being(this.tune); this.one = new One(look, this.being); this.sign = sign; this.side = g.side * Math.PI / 180; }
  /** by chance, but always the same: numbers that never come round */ odd(k: number) { return ((this.many + 1) * GOLD * (k + 1) + (this.sign > 0 ? 0.37 : 0) + k * 0.29) % 1; }
  turned(to: THREE.Quaternion) { const q = new THREE.Quaternion(); return to.setFromAxisAngle(Z, this.lean).multiply(q.setFromAxisAngle(X, this.nod)).multiply(q.setFromAxisAngle(Y, this.round - this.side)); }
  /** the colour that it gives */ get gives() { const t = this.tune; return new THREE.Vector3().copy(t.uHigh.value).lerp(t.uAmber.value, 0.35); }
  leave() { this.one.leave(); }
}
interface Pair { a: Swimmer; b: Swimmer; course: Tie[]; /** the first of them can be shown */ first: Promise<void>; ready: boolean }

export class Room {
  readonly look: LookAt; readonly camera = new THREE.PerspectiveCamera(19, 1, 0.1, 60); controls!: OrbitControls; readonly state: State; light: Light = 'day';
  private on: Pair; private waits: Pair | null = null; private canvas: HTMLCanvasElement; private was = performance.now(); private clock = 0; private tick = 0; private pace: Pace; private hands = -1e9; private dist = 9; private size0 = [1, 1]; private stop = false; private upright = true; private bond = 0; private forced = -1e9; private apart = 3; private met = false; private quick = false; private drawnOnce = false; private touched = -1e9; private spot: THREE.Vector3 | null = null; private goalMid = new THREE.Vector3(); private wide = 0.4; private high = 0.4; private black = 0; private xray = 0; private dark = 0; private going: (() => void) | null = null; private free = { top: 0.1, bottom: 0.1, left: 0.07, right: 0.07 }; private boxed = false; private lastNear = 1;
  /** what is done with every picture, once it is drawn */ drawnTo?: (s: State) => void; readonly done: Promise<void>; calm: boolean; speed = 1; /** the day stands still, and they go on living in it */ holds = false; /** it is drawn as large as it is, however long that takes */ held = false; /** nobody sees it: nothing is drawn, and no time goes by */ asleep = false; private alone: boolean;
  get a() { return this.on.a; } get b() { return this.on.b; }

  constructor(canvas: HTMLCanvasElement, staged: Staged, o: { calm?: boolean; look?: LookAt; day?: number } = {}) {
    this.canvas = canvas; this.calm = !!o.calm; this.alone = !staged.guests[1]; this.look = o.look ?? new LookAt(canvas); this.look.live.first.shown = false; this.pace = new Pace(this.look.live);
    this.state = { day: o.day ?? 0.6, last: staged.course.length, both: false, be: 'hesitate', tie: staged.course[0], touching: false, forced: false, playing: false, over: false };
    this.fit(); addEventListener('resize', this.fit); const warm = this.look.warm(true); this.on = this.pair(staged, true);
    this.done = Promise.all([warm, this.on.first]).then(() => { this.look.live.settle(); this.a.being.shown = true; this.quick = this.state.day > COMES + 0.5; this.state.playing = true; this.was = performance.now(); requestAnimationFrame(this.frame); });
  }
  /** two bodies are made ready, or fetched: the first of them at once, and the other after it */
  private pair(staged: Staged, hurry = false): Pair {
    const [one, other] = staged.guests, a = new Swimmer(this.look, one, -1), b = new Swimmer(this.look, other ?? one, 1); b.pos.set(3.2, 0.1, -0.5);
    const open = (s: Swimmer, hurry: boolean) => s.one.open(s.from, hurry ? this.state.day : 0.6, hurry).then((q) => { s.stands = new Stands(q.hull, q.tracks, s.being.centre, q.radius, q.last); s.reach = s.stands.mid(this.state.day, s.mid); }), p: Pair = { a, b, course: staged.course, ready: false, first: open(a, hurry).then(() => { p.ready = true; if (other) void open(b, false); }) }; return p;
  }
  /** the two that come after these are made ready behind the scenes */ async next(staged: Staged) { this.waits?.a.leave(); this.waits?.b.leave(); const p = (this.waits = this.pair(staged)); await p.first; }
  get nextIsReady() { return !!this.waits?.ready; }
  /** the room goes dark, and when there is light again the next two are in it */
  turn(): Promise<void> { return new Promise((done) => { if (!this.waits?.ready || this.going) { done(); return; } this.going = () => { const { a, b } = this.on; this.on = this.waits!; this.waits = null; a.leave(); b.leave(); Object.assign(this.state, { day: 0.6, last: this.on.course.length, both: false, be: 'hesitate', tie: this.on.course[0], touching: false, forced: false, over: false }); this.met = this.quick = this.drawnOnce = false; this.forced = -1e9; this.a.being.shown = true; this.hands = -1e9; this.extent(false); this.dist = -1; done(); }; }); }

  /** the picture is as large as its window; and on a screen that is taller than it is wide the two stand over one another */
  private fit = () => {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const s = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3.8e6 / (w * h)))), up = this.alone || w >= h * 0.9; this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.look.size(Math.round(w * s), Math.round(h * s)); this.size0 = [w, h];
    if (!this.controls || up !== this.upright) { this.upright = up; this.controls?.dispose(); this.camera.up.copy(up ? Y : X); this.camera.position.set(0, 0, this.dist); this.controls = new OrbitControls(this.camera, this.canvas); this.controls.enableDamping = true; this.controls.dampingFactor = 0.07; this.controls.enablePan = false; this.controls.zoomToCursor = true; this.controls.minDistance = 0.7; this.controls.maxDistance = 26; for (const e of ['start', 'end'] as const) this.controls.addEventListener(e, () => { this.hands = performance.now(); }); }
  };
  /** so much of the window is taken up by words, at each of its sides (in points of the page): they stand in what is left */
  leaves(o: Partial<{ top: number; bottom: number; left: number; right: number }>) { const [w, h] = this.size0; for (const [k, v] of Object.entries(o)) this.free[k as 'top'] = v / (k === 'top' || k === 'bottom' ? h : w); }
  get playing() { return this.state.playing; } set playing(on: boolean) { this.state.playing = on; }
  /** to another day at once */
  seek(t: number) { const S = this.state, to = clamp(t, 0.6, S.last); this.quick = Math.abs(to - S.day) > 1; S.day = to; S.over = false; for (const s of [this.a, this.b]) s.marks = s.marks.filter((m) => m.day <= to); }
  /** they come together now, whatever their days say; and after a while go on as before */ meet() { this.forced = this.clock; if (this.state.day < COMES) this.met = true; }
  leave() { this.stop = true; removeEventListener('resize', this.fit); this.controls.dispose(); for (const p of [this.on, this.waits]) { p?.a.leave(); p?.b.leave(); } }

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
  /** they have touched: each is marked there by the other. (In a place that has been touched before there is more of it; and there are never more places than the card is told of) */
  private mark() {
    if (!this.spot) return; const { a, b } = this, day = this.state.day, at = a.being.without(this.spot.clone());
    for (const s of [a, b]) { const p = s.being.within(at.clone()), old = s.marks.find((m) => m.at.distanceTo(p) < 0.28); if (old) old.much = Math.min(1, old.much + 0.12); else { if (s.marks.length >= MARKS) s.marks.shift(); s.marks.push({ at: p, day, much: 0.72 }); } }
  }

  private frame = () => {
    if (this.stop) return; requestAnimationFrame(this.frame); const now0 = performance.now(); if (this.asleep) { this.was = now0; return; } const raw = (now0 - this.was) / 1000, real = Math.min(0.05, raw), dt = real * this.speed; this.was = now0; this.tick++;
    const S = this.state; if (this.going && this.dark >= 1) { this.going(); this.going = null; } const { a, b } = this, course = this.on.course; if (S.playing) { this.clock += dt; if (S.day >= S.last) S.over = true; else if (!this.holds) S.day = Math.min(S.last, S.day + dt / PER_DAY); } const now = this.clock, step = S.playing ? dt : 0;
    this.dark = clamp(this.dark + (this.going ? real / 1.5 : -real / 1.8)); this.look.expose = 1 - smooth(0, 1, this.dark);

    // --- who is there, and what they are to each other ---
    const met = b.one.ready && !!b.stands && (S.day >= COMES || this.met); if (met && !S.both) { S.both = true; b.being.shown = true; b.pos.set(a.pos.x + (this.quick ? 1.6 : this.wide + b.reach + 1.1), 0.12, this.quick ? 0 : -0.5); b.vel.set(0, 0, 0); b.next = 0; this.apart = b.pos.x - a.pos.x; if (this.quick) b.here = 1; } S.both = met; if (!met) { b.being.shown = false; b.here = 0; } b.here += ((met ? 1 : 0) - b.here) * (1 - Math.exp(-step / 3));
    S.forced = now - this.forced < 16; S.tie = tieAt(course, S.day - 1e-6); const be: Be = S.forced ? 'attract' : S.tie.be; if (be !== S.be) { S.be = be; this.bond = now; } const since = now - this.bond;

    // --- where each of them wants to be ---
    a.reach = a.stands!.mid(S.day, a.mid); a.being.pivot.copy(a.mid); if (b.stands) { b.reach = b.stands.mid(S.day, b.mid); b.being.pivot.copy(b.mid); }
    for (const s of [a, b]) s.turned(s.being.way);
    if (met) {
      const d = b.pos.clone().sub(a.pos), far = d.length(), u = d.clone().divideScalar(far || 1), near = this.near(u);
      // (they come, and stop, and go back, and are never still for the same time twice)
      const beat = 11 + 3 * a.odd(3), turn = ((since + 3) % beat) / beat, doubt = smooth(0.30, 0.50, turn) * (1 - smooth(0.86, 1, turn));
      const gap = be === 'attract' ? -0.004 : be === 'repel' ? 1.05 : 0.16 + 0.46 * doubt; if (this.quick) { this.apart = near + Math.max(0.02, gap); b.pos.copy(a.pos).addScaledVector(X, this.apart); this.quick = false; } this.apart += (near + gap - this.apart) * (1 - Math.exp(-step / 1.1));
      const line = new THREE.Vector3(1, 0.10 * Math.sin(now * 0.05), -0.10 * Math.cos(now * 0.037)).normalize(); a.goal.copy(line).multiplyScalar(-this.apart / 2); b.goal.copy(line).multiplyScalar(this.apart / 2);
      const lean = be === 'attract' ? 0.26 : be === 'repel' ? -0.24 : 0.12 * (1 - 2 * doubt); a.leanTo = -lean; b.leanTo = lean;
      // they touch, and are never inside one another
      const deep = near - far; S.touching = deep > -0.02; if (S.touching && step && now - this.touched > 1.5) this.mark(); if (S.touching && step) this.touched = Math.max(this.touched, now - 1.4);
      if (deep > 0) { const m = Math.min(deep, 0.12) * (1 - Math.exp(-step / 0.14)) / 2; a.pos.addScaledVector(u, -m); b.pos.addScaledVector(u, m); const v = b.vel.clone().sub(a.vel).dot(u); if (v < 0) { if (v < -0.03 && now - this.touched > 1.3) this.touched = now; const j = -v * 0.62; a.vel.addScaledVector(u, -j); b.vel.addScaledVector(u, j); } }
      for (const s of [a, b]) { const o = s === a ? b : a; s.way.copy(o.pos).sub(s.pos).normalize(); s.being.u.uToward.value.copy(s.way).applyQuaternion(s.being.way.clone().invert()); }
    } else { S.touching = false; a.goal.set(0, 0, 0); a.leanTo = 0; }
    if (step) { this.swim(a, step, now, !met || be !== 'repel'); if (met) this.swim(b, step, now, be !== 'repel'); }

    // --- what lives in them, and by what light it is seen ---
    const close = met ? 1 - smooth(0.05, 0.9, a.pos.distanceTo(b.pos) - this.lastNear) : 0, jolt = Math.exp(-(now - this.touched) / 1.6) * (now - this.touched < 9 ? 1 : 0), ease3 = 1 - Math.exp(-real / 0.45);
    this.black += ((this.light === 'black' ? 1 : 0) - this.black) * ease3; this.xray += ((this.light === 'xray' ? 1 : 0) - this.xray) * ease3; if (this.black < 1e-3) this.black = 0; if (this.xray < 1e-3) this.xray = 0; this.look.live.shine = 0.85 * this.black + 0.35 * this.xray;
    for (const s of [a, b]) {
      const e = now - s.since, k = 1 - Math.exp(-step / 1.5), to = !met ? [0.002, 0, 1, 0.0035] : be === 'attract' ? [0.006, 0.020 + 0.034 * close, 1.25 + 0.9 * close, 0.005] : be === 'repel' ? [-0.016, -0.004, 0.6, 0.002] : [-0.002, 0.026 * close * (1 - smooth(0.25, 0.45, ((since + 3) % 11) / 11)), 0.95, 0.004], t = s.tune;
      s.swell += (to[0] - s.swell) * k; s.toward += (to[1] - s.toward) * k; s.glow += (to[2] - s.glow) * k; s.heave += (to[3] - s.heave) * k; const small = clamp(s.reach / 0.6, 0.25, 1);
      s.being.u.uStir.value.set((s.swell - 0.016 * drawn(e) * s.beat) * small, s.toward * small, (s.heave + 0.012 * jolt) * small, now * 0.55 + (s === b ? 2 : 0));
      t.uOwn.value = 0.022 * s.glow * (1 + 0.5 * drawn(e) * s.beat + 1.2 * jolt); t.uGlow.value = 0.030 * s.glow;
      t.uBlack.value = this.black; t.uXray.value = this.xray; t.uDay.value.set(1, 1, 1).lerp(new THREE.Vector3(0.10, 0.085, 0.26), this.black).lerp(new THREE.Vector3(0.03, 0.035, 0.05), this.xray);
      if (this.light === 'xray') s.one.layers(LAYERS); for (const l of s.being.layers) (l.mesh.material as THREE.RawShaderMaterial).uniforms.uThere.value = smooth(l.day, l.day + 1.4, s.one.at);
      const o = s === a ? b : a; if (met && o.one.ready) { s.being.u.uGuestAt.value.copy(o.pos); s.being.at.copy(s.pos); s.being.within(s.being.u.uGuestAt.value); s.being.u.uGuest.value.set(...(o.colours.uFire as [number, number, number] ?? [1, 0.3, 0.05])).multiplyScalar(0.55 * o.glow * b.here * (1 - this.black) * (1 - this.xray)); } else s.being.u.uGuest.value.set(0, 0, 0);
      t.uGift.value.copy(o.gives); for (let i = 0; i < MARKS; i++) { const m = s.marks[i], on = m ? Math.max(0, S.day - m.day) : 0; t.uGiftIs.value.setComponent(i, m ? m.much * smooth(0, 1.6, on) : 0); if (m) (t.uGiftAt.value[i] as THREE.Vector4).set(m.at.x, m.at.y, m.at.z, Math.min(0.8, 0.20 + 0.23 * Math.sqrt(on))); }
      s.being.at.copy(s.pos);
    }

    // --- the eye ---
    if (this.tick % 5 === 1 || this.dist < 0) this.extent(met); const { top, bottom, left, right } = this.free, tan = Math.tan(this.camera.fov * Math.PI / 360), aspect = this.camera.aspect, [long, tall] = this.upright ? [this.wide, this.high] : [this.high, this.wide], away = Math.max(Math.max(tall, 0.05) / tan / Math.max(0.3, 1 - top - bottom), Math.max(long, 0.05) / tan / aspect / Math.max(0.3, 1 - left - right)) * 1.03 + 0.35, ease = this.dist < 0 ? 1 : 1 - Math.exp(-real * Math.max(1, this.speed) / 1.9), own = now0 - this.hands < 9000;
    // (in the middle of what is left of the window)
    const lift = this.goalMid.clone().addScaledVector(this.upright ? Y : X, -(bottom - top) * away * tan).addScaledVector(this.upright ? X : Y, (this.upright ? 1 : -1) * (right - left) * away * tan * aspect);
    if (!own) { this.controls.target.lerp(lift, ease); const off = this.camera.position.clone().sub(this.controls.target), d = this.dist < 0 ? away : off.length(); this.dist = d + (away - d) * ease; off.normalize().lerp(Z, ease === 1 ? 1 : this.hands > 0 ? 1 - Math.exp(-dt / 5) : 1).normalize(); this.camera.position.copy(this.controls.target).addScaledVector(off, this.dist); }
    this.controls.update(); this.camera.updateMatrixWorld();

    // --- they are drawn ---
    const took = real * Math.max(1, this.speed); a.one.to(S.day, took); b.one.to(met ? S.day : COMES, took); if (this.waits) { this.waits.a.one.to(0.6, took, 0.3); this.waits.b.one.to(COMES, took, 0.3); } // (they are put on the card little by little: nobody waits for them)
    const L = this.look.live, first = !this.drawnOnce;
    // (Light comes to them from many sides, and each has to be asked again as they grow. They grow slowly: so it goes round them a side at a time, now the one and now the other. Only one that has just come, or has gone to quite another day, is lit at once)
    for (const s of met ? [a, b] : [a]) { const i = s === b ? 1 : 0, now0 = i ? b.here < 0.02 : first; if (Math.abs(s.one.at - s.lit) > 0.6) s.haste = 60; s.lit = s.one.at; L.light(now0 ? 999 : s.haste > 0 ? 5 : !met || this.tick % 2 === i ? 1 : 0, s.being, now0 || this.tick % 8 === 4 * i); s.haste -= 5; }
    const back = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 2), deep = (s: Swimmer) => this.camera.position.clone().sub(s.pos).dot(back) - s.reach * 0.30, focus = met ? Math.min(deep(a), deep(b)) * 0.6 + Math.max(deep(a), deep(b)) * 0.4 : deep(a), seen = { camera: this.camera, target: this.controls.target, focus: Math.max(0.3, focus), open: 0.030 * focus / 8 };
    this.look.draw(seen); this.look.show(0); this.drawnOnce = true; this.look.renderer.info.reset();
    // (a machine that has not the time for all of it draws them smaller)
    if (S.playing && !this.held && this.tick > 40) this.pace.took(raw);
    if (this.boxed) this.frames(); this.drawnTo?.(S);
  };
  /** how near their pivots can come along the line between them */
  private near(u: THREE.Vector3): number {
    const { a, b } = this, qa = a.being.way.clone().invert(), m = new THREE.Matrix4().makeRotationFromQuaternion(qa.clone().multiply(b.being.way)), t = this.state.day, p = a.mid, q = b.mid; m.multiply(new THREE.Matrix4().makeTranslation(-q.x, -q.y, -q.z)); m.premultiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    const { at, where } = touching(a.stands!, t, b.stands!, t, m, u.clone().applyQuaternion(qa), a.reach + b.reach + 0.3); this.spot = where; return (this.lastNear = Math.max(0.1, at));
  }
  private laidOut(s: Swimmer): [Float32Array, number] { s.turned(s.being.way); const m = new THREE.Matrix4().makeRotationFromQuaternion(s.being.way).setPosition(s.pos).multiply(new THREE.Matrix4().makeTranslation(-s.mid.x, -s.mid.y, -s.mid.z)); return s.stands!.lay(Math.max(1.5, this.state.day), m); }
  /** how much room they take up, as they are looked at from in front */
  private extent(met: boolean) {
    let l = 9, r = -9, d = 9, u = -9; for (const s of met ? [this.a, this.b] : [this.a]) {
      const [p, n] = this.laidOut(s); let sl = 9, sr = -9, sd = 9, su = -9; for (let i = 0; i < n; i += 3) { sl = Math.min(sl, p[i]); sr = Math.max(sr, p[i]); sd = Math.min(sd, p[i + 1]); su = Math.max(su, p[i + 1]); }
      // (the one that is still coming in counts for as much as it is there)
      if (s === this.b && this.b.here < 0.98) { const k = smooth(0, 1, this.b.here); sl = mix(r, sl, k); sr = mix(r, sr, k); sd = mix(d, sd, k); su = mix(u, su, k); } l = Math.min(l, sl); r = Math.max(r, sr); d = Math.min(d, sd); u = Math.max(u, su);
    }
    // (one that is small is looked at from near, but not so near that it could not be seen to grow)
    const w = (r - l) / 2, h = (u - d) / 2, room = this.a.being.radius; this.goalMid.set((l + r) / 2, (d + u) / 2, 0); this.wide = met ? w : mix(w, room * 0.8, 0.13); this.high = met ? h : mix(h, room, 0.13);
  }
  /** Where they are on the page, each in a rectangle that goes along softly. Asked for once, it is kept up from then on */
  boxes(): [Box | null, Box | null] { if (!this.boxed) { this.boxed = true; this.frames(true); } return [this.a.box, this.state.both ? this.b.box : null]; }
  private frames(once = false) {
    const v = new THREE.Vector3(), [W, H] = this.size0; for (const s of [this.a, this.b]) {
      if (!s.stands || !s.being.shown) { s.box = null; continue; } if (!once && s.box && (this.tick + (s === this.b ? 1 : 0)) % 3) continue;
      const [p, n] = this.laidOut(s); let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (let i = 0; i < n; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).project(this.camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
      const k = s.box ? 0.35 : 1, o = s.box ?? { l, t, r, b }; s.box = { l: mix(o.l, l, k), t: mix(o.t, t, k), r: mix(o.r, r, k), b: mix(o.b, b, k) };
    }
  }
  /** where the first of them (or the other) grew on a day, on the page; nowhere, if no point of it did */
  private at3 = new Float32Array(3); grew(second: boolean, day: number): { x: number; y: number } | null { const s = second ? this.b : this.a; if (!s.stands || !s.being.shown || !s.one.grew(day, this.at3)) return null; return this.onPage(s.being.without(new THREE.Vector3(...this.at3))); }
  /** a place in the room as it lies on the page, in points of that */
  onPage(p: THREE.Vector3): { x: number; y: number } { const v = p.clone().project(this.camera); return { x: (v.x + 1) / 2 * this.size0[0], y: (1 - v.y) / 2 * this.size0[1] }; }
}
