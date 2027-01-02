// How what comes out of a body moves.
//
// Bone never moves. What is alive in it does, slowly and with some doubt. Each sac fills and draws back at a time of its own, a few of
// them at once and never all, leans a little, and comes to rest. And each thread hangs in the water as a fine rope does: there is a
// shape that it makes for, out of its pore and then along with the water, with slow bends that run down it; it comes to that little by
// little, its end last; and where bone is in its way it lies along that, and never goes through. One that has got caught draws
// itself in, and after a while feels its way out again. Sacs that lie as froth under a clear floor are pressed flat there, and get round when that goes.
//
// Where the body goes, they are drawn along: a thread stays behind a little, the more so toward its end.
//
// All of it goes by a clock of its own (`time`): where that runs slower everything does, and where it stands everything stands still.

import * as THREE from 'three';
import { GOES } from './bars.ts';
import type { Bones } from './bones.ts';
import type { Outs } from './hands.ts';
import type { Line } from './knit.ts';
import { OWN, PRESSED, STANDS, type Out } from './out.ts';
import { ROWS } from './sacs.ts';
import { clamp, mix, smooth, wander } from './sim.ts';
import { NODES, THREAD_ROWS } from './threads.ts';
import { edgeAt, PANELS } from './webs.ts';

/** How a body is just now. All that is said of places and ways is said as it lies in itself */
export interface Mood {
  /** how far what comes out of it is out altogether, from nothing to one */ open: number;
  /** which way it feels for something, and how much: less than nothing, where it draws back from it */ way: THREE.Vector3; toward: number;
  /** which way the water carries what hangs in it, and how much */ stream: THREE.Vector3;
  /** how it lay just before, in the terms of how it lies now: what hangs in the water is left behind a little when a body moves */ carry?: THREE.Matrix4;
  /** how strong the light is that runs along its threads, and how fast it does */ lit?: number; quick?: number;
  /** how much of another's colour has come into a place */ gift?: (x: number, y: number, z: number) => number;
  /** a place on what it feels for, for one of its threads: it is put into `to`; and whether there is any */ goal?: (x: number, y: number, z: number, chance: number, to: number[]) => boolean;
  /** and what keeps a thread from going into that */ keep?: (p: Float32Array, o: number, off: number) => boolean; /** and what keeps it out of what else there is in its way */ past?: (p: Float32Array, o: number, off: number) => boolean;
  /** the lines that some of its threads come to lie on, for bone to be laid about them there (knit.ts); and how many days that has gone on */ lines?: Map<number, Line>; run?: number;
  /** how deep its sheets breathe, against what they do by themselves (one): what the water of its place does says that */ deep?: number;
}
/** the least that is left of its way from one of its points to the next (as a cosine): so that it bends, and is never broken */
const BENDS = 0.988;
/** how much fuller than it ever is by itself a large sac gets that has come to what it feels for */
export const FULLER = 0.65;
/** how fast a thread ever moves, as a part of its length in a second; and how long it takes to come to its shape, by its root and at its end, in seconds */
const FASTEST = 0.17, COMES = [0.45, 2.1];
/** And how fast any of it goes at the very most, however it is pushed, in units a second: as it feels its way, and as it is drawn in. What was held back by bone and slips off is not thrown over, and nothing twitches. (What is seen of it follows a moment later, in seconds: so where it is pushed to and fro it lies still) */
const MOST = [0.40, 0.85], CALM = 0.07;
/** how much of a thread is on its way to its line, between what lies there and what still feels about; how hard it is drawn to that; and how far it may go in a second at most, or for a day that goes by, where the days hurry */
const LAYS = 0.8, DRAWS = 1.1, GLIDES = [0.8, 6.2];

/** How the sheets of a body are given to the card, and how they breathe: how far on that is, how far they stand out between their ribs, how much later each piece is than the one before it, and how far their edge is drawn in; and which row is the edge of each just now */
export interface Sheets { uLay: THREE.DataTexture; uLaws: THREE.DataTexture; uOwns: THREE.DataTexture; uHoles: THREE.DataTexture; uBreath: THREE.Vector4; uEnds: number[] }
/** one breath in so many seconds; and how far what lives in the shell comes out with it at the most, and how much it heaves meanwhile, here more and there less */
const BREATH = 5.6;
export const BREATHES = 0.026, HEAVES = 0.0045;

export class Soft {
  /** the sheets, if it has some */ readonly sheets: Sheets | null; private wave = 0; private deep = 1; /** how full it is just now of what it breathes: from a third less than it is at rest to as full as it gets (one) */ breath = 0;
  /** what of them there is, against what its place has given it: from none (-1) by that (0) to more (1) */ private sacs = 0; private threads = 0;
  readonly out: Out; readonly bones: Bones | null; readonly list: THREE.DataTexture; readonly ropes: THREE.DataTexture; time = 0; /** the day it was last placed for */ day = -9; /** how far all of it has come out since it was there: it does not stand there all at once, unless that is asked for */ private rise: number; private beat = 0; /** how many threads touch what they feel for, and where one of them does */ touches = 0; readonly spot = new THREE.Vector3();
  private a: Float32Array; private full: Float32Array; private lean: Float32Array; private first = true; private was = -9; private r: Float32Array; private p: Float32Array; private far: Float32Array; /** for how long each has been bent too sharply; and, once that was too long, how long it still stays drawn in */ private caught: Float32Array; private c = [0, 0, 0]; private n = [0, 0, 0]; private t = [0, 0, 0]; private at = 0; private ran = -1; private mid = new Float32Array(3); /** where along a thread it was moved just now, and how near to that each of its points is */ private bent = new Float32Array(NODES); /** how it lay just before, how far the water has held each of its points back since then; and how it is seen */ private prior = new Float32Array(NODES * 3); private lag = new Float32Array(NODES); private seen: Float32Array; private line = new Float32Array(NODES * 3); /** where its points are to lie, if it has a line to come to, and how much each of them does */ private laid = new Float32Array(NODES * 4);
  constructor(out: Out, bones: Bones | null = null, atOnce = true) {
    this.out = out; this.bones = bones; this.rise = atOnce ? 1 : 0; const n = Math.max(1, out.sacs.many), m = Math.max(1, out.threads.many), table = (a: Float32Array, w: number, h: number) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.a = new Float32Array(n * ROWS * 4); this.full = new Float32Array(n); this.lean = new Float32Array(n * 2); this.list = table(this.a, n, ROWS); this.r = new Float32Array(NODES * m * THREAD_ROWS * 4); this.p = new Float32Array(m * NODES * 3); this.seen = new Float32Array(m * NODES * 3); this.far = new Float32Array(m); this.caught = new Float32Array(m); this.ropes = table(this.r, NODES, m * THREAD_ROWS);
    const w = out.webs; this.sheets = w?.many ? { uLay: table(w.lay, w.wide, w.rows), uLaws: table(w.laws, w.rows, 2), uOwns: table(w.owns, w.owns.length / 8, 2), uHoles: table(w.holes, w.most, w.holes.length / 4 / w.most), uBreath: new THREE.Vector4(), uEnds: new Array(PANELS).fill(0) } : null;
  }
  wants(o: Outs = {}): this { this.sacs = o.sacs ?? 0; this.threads = o.threads ?? 0; return this; }
  /** all of it stands as it would at the first moment of its time: so that it is the same in a picture whenever that is taken */
  settle() { this.time = this.beat = 0; this.wave = 0.18; this.rise = 1; this.first = true; this.caught.fill(0); }
  /** goes on by so many seconds of its own time, on a day */
  step(day: number, dt: number, mood: Mood) {
    // (put to quite another day, it stands there as it would have come to stand)
    if (Math.abs(day - this.was) > 0.6) this.first = true; this.was = this.day = day; this.rise = dt > 0 ? Math.min(1, this.rise + dt / 2.6) : 1; this.time += dt; this.beat += dt * 0.11 * (mood.quick ?? 1); this.fill(day, dt, mood); this.breathe(day, dt, mood); this.hang(day, this.first ? 0 : Math.min(dt, 0.05), mood); this.first = false; this.list.needsUpdate = this.ropes.needsUpdate = true;
  }
  /** how the rim of one of them lies on a day: its middle, the way out, a way to the side, and how wide it is */
  private lies(of: { many: number; each: number; stands: Float32Array }, i: number, day: number) {
    const { many, stands } = of, most = stands.length / STANDS / Math.max(1, many) - 1, q = clamp(day * of.each, 0, most - 1e-3), m = Math.floor(q), f = q - m, A = (m * many + i) * STANDS, B = A + many * STANDS, { c, n, t } = this;
    for (let d = 0; d < 3; d++) { c[d] = mix(stands[A + d], stands[B + d], f); n[d] = mix(stands[A + 3 + d], stands[B + 3 + d], f); t[d] = mix(stands[A + 6 + d], stands[B + 6 + d], f); } const l = Math.hypot(n[0], n[1], n[2]) || 1; for (let d = 0; d < 3; d++) n[d] /= l;
    const u = t[0] * n[0] + t[1] * n[1] + t[2] * n[2]; for (let d = 0; d < 3; d++) t[d] -= u * n[d]; const e = Math.hypot(t[0], t[1], t[2]) || 1; for (let d = 0; d < 3; d++) t[d] /= e; this.at = mix(stands[A + 9], stands[B + 9], f);
  }
  /** The sheets fill and slacken between their ribs, as in a slow breath: now all of them together, and now one after the other, from piece to piece. What it feels for makes them fill more, and what it draws back from less */
  private breathe(day: number, dt: number, mood: Mood) {
    const s = this.sheets, w = this.out.webs, to = clamp((mood.deep ?? 1) * (0.55 + 0.45 * mood.open) * (1 + 0.5 * mood.toward), 0.15, 1.6); this.deep = this.first ? to : this.deep + (to - this.deep) * (1 - Math.exp(-dt / 2)); this.wave = (this.wave + dt / BREATH) % 1000;
    // (and what lives in the shell breathes as they do, all of it at once; no breath is quite as deep as the one before)
    const a = Math.sin(2 * Math.PI * this.wave); this.breath = (0.5 + 0.5 * a * (1 - 0.22 * a) - 0.35) / 0.54 * Math.min(1.2, this.deep) * mix(0.62, 1, wander(this.time * 0.045, 3.5, 0.5, 57)); if (!s || !w) return;
    for (let i = 0; i < w.many; i++) s.uEnds[i] = edgeAt(w.laid, w.from[i], w.from[i + 1] - w.from[i], day); s.uBreath.set(this.wave, 0.085 * this.deep, smooth(0.35, 0.65, wander(this.time * 0.028, 0.5, 0.5, 101)), 0.17 * Math.min(1.25, this.deep));
  }
  private fill(day: number, dt: number, mood: Mood) {
    const { sacs: s } = this.out, { many, shown, own } = s, { a, full, lean, time, c, n, t } = this, W = Math.max(1, many) * 4, count = this.sacs < 0 ? shown * (1 + this.sacs) : mix(shown, many, this.sacs), open = clamp(mood.open + (this.sacs > 0 ? 0.4 * this.sacs : 0));
    for (let i = 0; i < many; i++) {
      const k = i * OWN, here = smooth(own[k + 3], own[k + 3] + 2.5, day) * smooth(0, 1, count - i) * smooth(0, 1, this.rise), chance = own[k + 4], large = own[k + 5] > 0, o = i * 4; if (here <= 0) { a[W * 4 + o + 1] = 0; full[i] = 0; continue; } this.lies(s, i, day);
      // (each at a time of its own; and the ones that face what it feels for come out the most, or go back the most)
      const slow = (large ? 0.085 : 0.15) * (0.8 + 0.5 * chance), w = wander(time * slow + i * 3.7, i * 1.31 + 0.5, 0.5, 77), face = smooth(-0.1, 0.85, n[0] * mood.way.x + n[1] * mood.way.y + n[2] * mood.way.z), to = clamp(open * (0.40 + 0.60 * smooth(0.22, 0.70, w)) + (mood.toward > 0 ? 0.75 : 0.6) * mood.toward * face);
      full[i] = this.first ? to : full[i] + (to - full[i]) * (1 - Math.exp(-dt / (large ? 1.5 : 0.8)));
      const blown = (large ? mix(own[k + 1], own[k + 5], Math.max(this.sacs, FULLER * mood.toward * face, 0)) : own[k + 1]) * here * mix(0.10, 1, full[i]), over = s.under && s.under[o + 1] > 0 ? 1 - smooth(s.under[o], s.under[o + 1], day) : 0, /** (what there is of the glass over it) */ glass = s.under && s.under[o + 3] > 0 ? (day < s.under[o + 3] ? 2 - smooth(0, GOES.glass, (day - s.under[o + 2]) / (s.under[o + 3] - s.under[o + 2])) : 0.4) : 0, b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], pull = 0.30 * mood.toward * (1 - Math.abs(face - 0.5)), lx = 0.42 * (wander(time * 0.11 + i, 0.5, i * 0.7, 79) - 0.5) + pull * (t[0] * mood.way.x + t[1] * mood.way.y + t[2] * mood.way.z), ly = 0.42 * (wander(time * 0.10 + i, 7.5, i * 0.7, 83) - 0.5) + pull * (b[0] * mood.way.x + b[1] * mood.way.y + b[2] * mood.way.z), z = this.first ? 1 : 1 - Math.exp(-dt / 1.6);
      lean[i * 2] += (lx - lean[i * 2]) * z; lean[i * 2 + 1] += (ly - lean[i * 2 + 1]) * z; const angle = over > 0 ? mix(blown, Math.min(blown, PRESSED), over) : blown, tall = smooth(0.8, 2.2, angle);
      a.set([c[0], c[1], c[2], angle], o); a.set([n[0], n[1], n[2], own[k]], W + o); a.set([t[0], t[1], t[2], own[k + 2]], W * 2 + o); a.set([lean[i * 2] * tall, lean[i * 2 + 1] * tall, time * 0.45 + i, 0.17 * (1 - smooth(0.55, 1.9, angle)) * (large ? 1 : 0.6)], W * 3 + o); a.set([this.at, 1 + glass, chance, mood.gift?.(c[0], c[1], c[2]) ?? 0], W * 4 + o);
    }
  }
  private hang(day: number, dt: number, mood: Mood) {
    const { threads: s } = this.out, { many, shown, own } = s, { r, p, far, time, c, n, t, first, bones } = this, count = this.threads < 0 ? shown * (1 + this.threads) : mix(shown, many, this.threads), LINE = NODES * 4, { bent, prior, lag, seen, line, laid } = this, q = [0, 0, 0], d = [0, 0, 0], g = [0, 0, 0], m3 = this.mid, S = mood.stream, E = mood.carry?.elements, run = mood.run ?? 0, glides = Math.max(GLIDES[0] * dt, GLIDES[1] * Math.abs(run - this.ran)); this.ran = run; this.touches = 0; bones?.on(day);
    for (let i = 0; i < many; i++) {
      const k = i * OWN, [rim, foot, thick, length, born, chance] = [own[k], own[k + 1], own[k + 2], own[k + 3], own[k + 4], own[k + 5]], row = i * THREAD_ROWS * LINE, there = smooth(born, born + 0.8, day) * smooth(0, 0.6, count - i) * smooth(0, 0.3, this.rise); if (there <= 0) { r[row + 2 * LINE + 3] = 0; far[i] = 0; continue; } this.lies(s, i, day);
      // How far it is out: each by itself, a little more and a little less; all the way, where it feels for something that it faces; and hardly at all, where it draws back
      const L = mood.lines?.get(i), onto = L ? smooth(L.from, L.to, mood.run ?? 0) : 0, led = onto > 0, face = n[0] * mood.way.x + n[1] * mood.way.y + n[2] * mood.way.z, reach = Math.max(Math.max(0, mood.toward) * smooth(-0.45, 0.35, face), smooth(0, 0.25, onto)), w = wander(time * 0.055 + i * 5.3, i * 0.77 + 0.5, 0.5, 89), to = clamp(mix(mood.open * (0.72 + 0.28 * smooth(0.25, 0.70, w)), 1, reach) * (1 + 0.86 * Math.min(0, mood.toward))) * (1 + 0.45 * Math.max(0, this.threads)), held = this.caught[i] < 0; far[i] = first ? to : far[i] + ((held ? 0.10 : to) - far[i]) * (1 - Math.exp(-dt / (held ? 1.1 : 2.6)));
      const long = mix(length * mix(0.16, 1, smooth(born, born + 9, day)) * smooth(0, 1, count - i) * smooth(-0.1, 1, this.rise) * Math.max(0.03, far[i]), L ? L.long : 0, smooth(0, 0.85, onto)), step = long / (NODES - 1), o0 = i * NODES * 3, b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], aims = led ? (g[0] = L!.at[NODES * 3 - 3], g[1] = L!.at[NODES * 3 - 2], g[2] = L!.at[NODES * 3 - 1], true) : reach > 0.02 && !!mood.goal && mood.goal(c[0], c[1], c[2], chance, g), curl = (chance > 0.5 ? 1 : -1) * mix(0.35, 1.5, wander(i * 2.3 + 0.5, 0.5, 0.5, 91)), turn = chance * 40, bends = 0.9 + 0.65 * length;
      if (led) for (let j = 0; j < NODES; j++) { const at = L!.at, f = j / (NODES - 1), s = Math.min(NODES - 1.001, j * step / L!.long * (NODES - 1)), m = Math.floor(s), w = (1 - smooth(0, 0.25, f)); laid[j * 4 + 3] = onto >= 1 ? 1 : smooth(0, LAYS, onto * (1 + LAYS) - f); for (let x = 0; x < 3; x++) laid[j * 4 + x] = mix(at[m * 3 + x], at[m * 3 + 3 + x], s - m) + (c[x] - at[x]) * w; }
      const went = Math.hypot(c[0] - p[o0], c[1] - p[o0 + 1], c[2] - p[o0 + 2]); for (let x = 0; x < 3; x++) { q[x] = c[x]; p[o0 + x] = c[x]; } lag.fill(went);
      if (E && !first) for (let j = 2; j < NODES; j++) { const o = o0 + j * 3, x = p[o], y = p[o + 1], z = p[o + 2], w = 0.8 * smooth(0, 0.45, j / (NODES - 1)) * (led ? 1 - laid[j * 4 + 3] : 1); p[o] += (E[0] * x + E[4] * y + E[8] * z + E[12] - x) * w; p[o + 1] += (E[1] * x + E[5] * y + E[9] * z + E[13] - y) * w; p[o + 2] += (E[2] * x + E[6] * y + E[10] * z + E[14] - z) * w; lag[j] += Math.hypot(p[o] - x, p[o + 1] - y, p[o + 2] - z); }
      for (let o = 0; o < NODES * 3; o++) prior[o] = p[o0 + o];
      let aiming = aims; for (let j = 1; j < NODES; j++) {
        const f = j / (NODES - 1), o = o0 + j * 3, much = smooth(0.02, 0.55, f), x1 = 1.8 * (wander(f * bends - time * 0.085 + i * 9.1, i * 0.7 + 0.5, time * 0.03, 93) - 0.5), x2 = 1.8 * (wander(f * bends - time * 0.075 + i * 4.7, i * 1.3 + 0.5, time * 0.03, 97) - 0.5), th = turn + curl * f * f * 4.4, e = 0.42 * f * f, own1 = much * x1 + e * Math.cos(th), own2 = much * x2 + e * Math.sin(th), up = 1 - 0.72 * smooth(0, 0.7, f), along = 0.80 * smooth(0.03, 0.7, f);
        for (let x = 0; x < 3; x++) d[x] = n[x] * up + t[x] * own1 + b[x] * own2; d[0] += S.x * along; d[1] += S.y * along; d[2] += S.z * along; let l = Math.hypot(d[0], d[1], d[2]) || 1; for (let x = 0; x < 3; x++) d[x] /= l;
        // (what feels for something makes for that; and what is left of it when it is there lies along it, and hangs down)
        if (aiming) { const gx = g[0] - q[0], gy = g[1] - q[1], gz = g[2] - q[2], m = Math.hypot(gx, gy, gz) || 1, much = 2.4 * reach * smooth(0.02, 0.35, f); if (m < Math.max(0.06, 1.2 * step)) aiming = false; d[0] += gx / m * much; d[1] += gy / m * much; d[2] += gz / m * much; l = Math.hypot(d[0], d[1], d[2]) || 1; for (let x = 0; x < 3; x++) d[x] /= l; }
        if (j > 2) bones?.round(q, d); for (let x = 0; x < 3; x++) q[x] += d[x] * step; if (led) for (let x = 0, u = laid[j * 4 + 3]; x < 3; x++) q[x] = mix(q[x], laid[j * 4 + x], u);
        // (it comes to that shape slowly, its end last, and never fast)
        if (first) { for (let x = 0; x < 3; x++) p[o + x] = q[x]; continue; } const ease = 1 - Math.exp(-dt / mix(COMES[0], COMES[1], f)), mx = (q[0] - p[o]) * ease, my = (q[1] - p[o + 1]) * ease, mz = (q[2] - p[o + 2]) * ease, m = Math.hypot(mx, my, mz), most = FASTEST * Math.max(0.25, length) * dt, by = m > most ? most / m : 1; p[o] += mx * by; p[o + 1] += my * by; p[o + 2] += mz * by;
      }
      // Its points are held together, each as far from the one before as it should be; and none is let into bone, its own or another's
      const hold = () => { let ux = n[0], uy = n[1], uz = n[2]; for (let x = 0; x < 3; x++) p[o0 + 3 + x] = c[x] + n[x] * step; for (let j = 2; j < NODES; j++) {
        const o = o0 + j * 3; let dx = p[o] - p[o - 3], dy = p[o + 1] - p[o - 2], dz = p[o + 2] - p[o - 1]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const u = dx * ux + dy * uy + dz * uz;
        if (u < BENDS) { let sx = dx - u * ux, sy = dy - u * uy, sz = dz - u * uz, m = Math.hypot(sx, sy, sz); if (m < 1e-3) { sx = t[0]; sy = t[1]; sz = t[2]; m = 1; } const k = Math.sqrt(1 - BENDS * BENDS) / m; dx = ux * BENDS + sx * k; dy = uy * BENDS + sy * k; dz = uz * BENDS + sz * k; }
        p[o] = p[o - 3] + dx * step; p[o + 1] = p[o - 2] + dy * step; p[o + 2] = p[o - 1] + dz * step; ux = dx; uy = dy; uz = dz; } };
      hold(); let met = false; const passes = first ? 7 : 3; for (let pass = 0; pass < passes; pass++) { bent.fill(0); for (let j = 2; j < NODES; j++) { const o = o0 + j * 3, off = Math.hypot(p[o] - c[0], p[o + 1] - c[1], p[o + 2] - c[2]), much = smooth(0.03, 0.11, off); if (led && laid[j * 4 + 3] > 0.5) continue; if (much > 0 && bones) { if (bones.clear(p, o, 0.012, much)) bent[j] = 1; if (j > 2) { m3[0] = (p[o] + p[o - 3]) / 2; m3[1] = (p[o + 1] + p[o - 2]) / 2; m3[2] = (p[o + 2] + p[o - 1]) / 2; const a = m3[0], b = m3[1], e = m3[2]; if (bones.clear(m3, 0, 0.012, much)) { bent[j] = bent[j - 1] = 1; for (const k of [o, o - 3]) { p[k] += m3[0] - a; p[k + 1] += m3[1] - b; p[k + 2] += m3[2] - e; } } } } if (mood.keep?.(p, o, 0.004)) { met = true; bent[j] = 1; this.spot.set(p[o], p[o + 1], p[o + 2]); } if (mood.past?.(p, o, 0.006)) bent[j] = 1; }
        // (and where it was moved, and for a little way on both sides of that, it is bent and not broken: elsewhere it keeps its own slow bends. But the last word has the bone)
        if (pass === passes - 1) break; for (let j = 1; j < NODES; j++) bent[j] = Math.max(bent[j], bent[j - 1] - 0.14); for (let j = NODES - 2; j >= 0; j--) bent[j] = Math.max(bent[j], bent[j + 1] - 0.14);
        for (let k = 0; k < 3; k++) for (let i = 2; i < NODES - 1; i++) { const j = k % 2 ? NODES - i : i, o = o0 + j * 3, by = 0.45 * bent[j]; if (by > 0) for (let x = 0; x < 3; x++) p[o + x] += by * ((p[o + x - 3] + p[o + x + 3]) / 2 - p[o + x]); } hold(); }
      // (all of it is held back alike, so that it keeps its shape)
      if (!first) { const most = MOST[held || mood.toward < -0.1 ? 1 : 0] * dt; let over = 1; for (let j = 2; j < NODES; j++) { const o = o0 + j * 3, m = Math.hypot(p[o] - prior[j * 3], p[o + 1] - prior[j * 3 + 1], p[o + 2] - prior[j * 3 + 2]), may = most + lag[j] + 1e-7; if (m > may * over) over = m / may; } if (over > 1) for (let o = 6; o < NODES * 3; o++) p[o0 + o] = prior[o] + (p[o0 + o] - prior[o]) / over; }
      // (what is to lie on a line is drawn to it, from its root on, and at last it lies on it and does not move any more: there is bone about it from then on)
      if (led) { met = onto > 0.97; if (met) this.spot.set(g[0], g[1], g[2]); for (let j = 1; j < NODES; j++) { const u = laid[j * 4 + 3], o = o0 + j * 3, z = first ? u : u >= 1 ? 1 : 1 - Math.exp(-dt * DRAWS * u / (1.001 - u)); const dx = (laid[j * 4] - p[o]) * z, dy = (laid[j * 4 + 1] - p[o + 1]) * z, dz = (laid[j * 4 + 2] - p[o + 2]) * z, m = Math.hypot(dx, dy, dz), by = !first && m > glides ? glides / m : 1; p[o] += dx * by; p[o + 1] += dy * by; p[o + 2] += dz * by; } }
      const by = first || dt <= 0 ? 1 : 1 - Math.exp(-dt / CALM); for (let o = o0; o < o0 + NODES * 3; o++) seen[o] = o < o0 + 6 ? p[o] : seen[o] + (p[o] - seen[o]) * by;
      // (and where it folds all the same, for a moment, it is seen round there)
      if (!first) for (let k = 0; k < 3; k++) for (let j = 3; j < NODES - 1; j++) { const o = o0 + j * 3, ax = seen[o] - seen[o - 3], ay = seen[o + 1] - seen[o - 2], az = seen[o + 2] - seen[o - 1], bx = seen[o + 3] - seen[o], by = seen[o + 4] - seen[o + 1], bz = seen[o + 5] - seen[o + 2], u = (ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1); if (u < 0.92) { const w = 0.5 * smooth(0.92, 0.55, u); seen[o] += w * (bx - ax) / 2; seen[o + 1] += w * (by - ay) / 2; seen[o + 2] += w * (bz - az) / 2; } }
      // (what is drawn is a line without corners: each bend is spread out over the points about it, and only in the picture, or it would be drawn straight by and by)
      for (let o = 0; o < NODES * 3; o++) line[o] = seen[o0 + o]; for (let k = 0; k < 10; k++) for (let i = 3; i < NODES - 1; i++) { const o = (k % 2 ? NODES + 1 - i : i) * 3; for (let x = o; x < o + 3; x++) line[x] += 0.5 * ((line[x - 3] + line[x + 3]) / 2 - line[x]); }
      if (met) this.touches++;
      // what the card is told: where its points are; a way to the side at each, carried along so that nothing is twisted; and the rest
      let sx = t[0], sy = t[1], sz = t[2], hx = n[0], hy = n[1], hz = n[2], sharp = 1; for (let j = 0; j < NODES; j++) {
        const o = j * 3, a = j ? o - 3 : o, z = j < NODES - 1 ? o + 3 : o; let x = line[z] - line[a], y = line[z + 1] - line[a + 1], v = line[z + 2] - line[a + 2]; if (!j) { x = n[0]; y = n[1]; v = n[2]; } const l = Math.hypot(x, y, v) || 1; x /= l; y /= l; v /= l; if (j > 2 && j < NODES - 3) sharp = Math.min(sharp, hx * x + hy * y + hz * v); hx = x; hy = y; hz = v; const u = sx * x + sy * y + sz * v; sx -= u * x; sy -= u * y; sz -= u * v; const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m;
        const w = row + j * 4; r[w] = line[o]; r[w + 1] = line[o + 1]; r[w + 2] = line[o + 2]; r[w + 3] = 0; r[w + LINE] = sx; r[w + LINE + 1] = sy; r[w + LINE + 2] = sz; r[w + LINE + 3] = j % 4 ? r[w + LINE - 1] : mood.gift?.(line[o], line[o + 1], line[o + 2]) ?? 0;
      }
      this.caught[i] = held ? Math.min(0, this.caught[i] + dt) : sharp < 0.72 && long > 0.14 && !led ? this.caught[i] + dt : Math.max(0, this.caught[i] - 2 * dt); if (this.caught[i] > 0.5) this.caught[i] = -4.5;
      r.set([rim * this.at, foot, thick * mix(0.7, 1, smooth(born, born + 9, day)), there, long, chance, this.beat + chance * 7, mood.lit ?? 0.55, n[0], n[1], n[2], 0], row + 2 * LINE);
    }
  }
  leave() { this.list.dispose(); this.ropes.dispose(); if (this.sheets) for (const t of Object.values(this.sheets)) if (t instanceof THREE.Texture) t.dispose(); }
}
