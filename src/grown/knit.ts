// How two that have become one grow together: a net of bone between them.
//
// That is rare. Two waters have to be in balance, so that nothing has to even out between them (EVEN in course.ts); the two have to have stayed
// together for a quarter of their time; and one of them at the least has to have tendrils. Then these reach over to the other, and hold on to it. They lie
// still there, and bone is laid along them, from where they come from to where they have got to: so each of them lies in a tube of it in the end. Others
// go across from one of those tubes to the next, and that is a net, with both of them in it. From then on they are one, and move as one.
//
// How it lies is worked out here, and nothing of it is drawn by hand. Both of them are put as far from one another as they have to be for none of them to come into
// the other on their last day. Then places on their bone are looked for that face each other: the nearest two first, and others about those. What goes from the one to
// the other is a thread that is stretched, and where others hold on to it it gives way to them: so there are three ways at each of its corners, as in a net that is
// pulled. At either end it takes root: it parts there, and goes on over the bone it has come to, and into it. The wetter the days are that both of them have from then
// on, the wider the meshes; the colder, the stouter the bone; and the damper, the more threads.

import type { Strands } from './bars.ts';
import type { Stance } from './frame.ts';
import type { Raw } from './raw.ts';
import { chance, clamp, mix, smooth, wander, type Day } from './sim.ts';

type V3 = [number, number, number];
/** One of the two, as the net has to know it: places all over its bone (body.ts: `holds`) and all that there is of it (`hull`); how it is held; its sheets, if it has some (webs.ts: `lay`); and where its threads come out (out.ts), if it reaches for others with those */
export interface End { holds: Float32Array; hull: Float32Array; held: Stance; sheets?: Float32Array; threads?: { many: number; shown: number; own: Float32Array; stands: Float32Array } | null }
/** what it is made from: the two of them, as they are held; the days that both have from the one on which they joined (`from`), each halfway between what it is at the one place and at the other; and a number for its chances */
export interface Knits { ends: [End, End]; days: Day[]; from: number; lot: number }
/** how one of them lies in what they are together: turned so (row by row), and then moved so */
export interface Lie { turn: number[]; move: V3 }
/** the line that a thread comes to lie on: whose it is, and which of them; and x, y, z of each of its points, as that one lies in itself; how long that is, and from which day on and until which it goes there */
export interface Line { of: 0 | 1; which: number; at: Float32Array; long: number; from: number; to: number }
export interface Knit { lies: [Lie, Lie]; /** its bone, and what lives in it: x, y, z, how thick, and the day after they have joined */ bone: Strands[]; soft: Strands[]; lines: Line[]; /** how long all of it takes, against what it does where there are days enough (one); and how many days of its own its bone goes through in one of the calendar: so that all of it is closed on the last of them */ soon: number; pace: number }

/** How far they lean toward each other; how much water there is between them at the least, on their last day; how long a thread of it can be; how far one foot stands from the next, on either of them, while there is room for that; and how many there are */
export const LEANS = 0.26; const GAP = 0.17, LONGEST = 1.05, FEET = 0.34, MANY = [7, 12];
/** how thick it is, half across; how thick what goes across is, and a root at its end, against that; how long a root is, and how far one can go to the side */
const THICK = 0.0128, ACROSS = 0.80, ENDS = 0.34, ROOT = [0.07, 0.17], SIDE = 1.15;
/** how far it is from one of its places to the next; how far off another can be beside it; how wide its meshes are, on dry days and on wet ones; how strong what goes across holds, against what goes along; how stiff that is; and how far two that go along stay from one another */
const STEP = 0.036, FAR = 0.46, MESH = [0.075, 0.135], HOLDS = 1.7, STIFF = 0.22, APART = 0.074;
/** When it comes, in days: the first of its threads, and the last; how long one takes to get across; and what goes across from one to the next, how much later. All of that is as much sooner as there are fewer days than so many. And how long its bone needs after that, in days of its own, until every joint of it is closed, and in how much of the time that is */
const FIRST = 1.25, LAST = 1.15, TAKES = 1.5, THEN = [0.45, 1.6], WHOLE = 9, CLOSES = 9.8, SETS = 0.36, LEAST = 2;
/** how far it keeps from the sheets, which move; and from the film that stands before the edge of a wall as long as that goes on (rawbody.ts: that is told by places on it, each so thick; and so many days of it count); and how many points a thread has (threads.ts) */
const CLEAR = 0.050, DOME = 0.055, FILM = 0.040, SINCE = 3, NODES = 40;
/** on bone that is thinner than this nobody stands */
const THIN = 0.0135;
const PLACE = 8, CELL = 0.06, RAD = Math.PI / 180;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), by = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a: V3): V3 => by(a, 1 / (len(a) || 1)), lerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** how it is turned that is held so, and leans over by so much (the same as `turned` in room.ts) */
export function turnOf(held: Stance, lean: number): number[] {
  const c = lean - held.lean * RAD, b = held.rise * RAD, a = -held.turn * RAD, [cc, sc, cb, sb, ca, sa] = [Math.cos(c), Math.sin(c), Math.cos(b), Math.sin(b), Math.cos(a), Math.sin(a)];
  return [cc * ca - sc * sb * sa, -sc * cb, cc * sa + sc * sb * ca, sc * ca + cc * sb * sa, cc * cb, sc * sa - cc * sb * ca, -cb * sa, sb, cb * ca];
}
const at = (m: number[], p: ArrayLike<number>, o = 0): V3 => [m[0] * p[o] + m[1] * p[o + 1] + m[2] * p[o + 2], m[3] * p[o] + m[4] * p[o + 1] + m[5] * p[o + 2], m[6] * p[o] + m[7] * p[o + 1] + m[8] * p[o + 2]], back = (m: number[], p: V3): V3 => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];

/** places, sorted into boxes: so that one can ask what is near */
class Boxes {
  readonly P: Float32Array; readonly each: number; private boxes = new Map<number, number[]>();
  constructor(P: Float32Array, each: number) { this.P = P; this.each = each; for (let i = 0; i * each < P.length; i++) { const o = i * each, k = this.key(Math.floor(P[o] / CELL), Math.floor(P[o + 1] / CELL), Math.floor(P[o + 2] / CELL)), box = this.boxes.get(k); if (box) box.push(i); else this.boxes.set(k, [i]); } }
  private key(a: number, b: number, c: number) { return ((a + 512) * 1024 + b + 512) * 1024 + c + 512; }
  /** goes through all that are no further off than `most`, and how far each is, squared */
  round(p: V3, most: number, f: (i: number, d: number) => void) { const { P, each } = this, [a, b, c] = p.map((v) => Math.floor(v / CELL)), k = Math.ceil(most / CELL), m = most * most; for (let x = a - k; x <= a + k; x++) for (let y = b - k; y <= b + k; y++) for (let z = c - k; z <= c + k; z++) { const box = this.boxes.get(this.key(x, y, z)); if (box) for (const i of box) { const o = i * each, d = (P[o] - p[0]) ** 2 + (P[o + 1] - p[1]) ** 2 + (P[o + 2] - p[2]) ** 2; if (d < m) f(i, d); } } }
  /** the nearest of them, or less than nothing */
  near(p: V3, most: number): number { let best = -1, least = 9; this.round(p, most, (i, d) => { if (d < least) { least = d; best = i; } }); return best; }
}
/** the bone of one of them as it lies there: place after place, which way each faces, how thick it is there, and the day */
class Skin extends Boxes {
  constructor(holds: Float32Array, lie: Lie) { const P = new Float32Array(holds.length); for (let o = 0; o < holds.length; o += PLACE) { P.set(sum(at(lie.turn, holds, o), lie.move), o); P.set(at(lie.turn, holds, o + 3), o + 3); P[o + 6] = holds[o + 6]; P[o + 7] = holds[o + 7]; } super(P, PLACE); }
  place(i: number): V3 { const o = i * PLACE; return [this.P[o], this.P[o + 1], this.P[o + 2]]; }
  out(i: number): V3 { const o = i * PLACE; return [this.P[o + 3], this.P[o + 4], this.P[o + 5]]; }
  thick(i: number) { return this.P[i * PLACE + 6]; }
  day(i: number) { return this.P[i * PLACE + 7]; }
  /** where its skin is under a place beside it, between those that are known, and which way that faces; or nothing, if there is none */
  under(p: V3, most = 0.075): { at: V3; out: V3; high: number } | null {
    const first = this.near(p, most); if (first < 0) return null; const m = this.out(first), n: V3 = [0, 0, 0]; let all = 0, high = 0; const far = Math.sqrt(0.0016 + 1.6 * (len(sub(this.place(first), p)) ** 2));
    this.round(p, Math.min(far, 0.11), (i, d) => { const o = this.out(i); if (dot(o, m) < 0.15) return; const w = (1 - d / (far * far)) ** 2 + 1e-4; all += w; high += w * dot(sub(p, this.place(i)), o); for (let c = 0; c < 3; c++) n[c] += w * o[c]; }); const out = unit(n); high /= all; return { at: sum(p, out, -high), out, high };
  }
}

/** All the room that the film before an edge takes up on its way, as it is seen from the midst of that: how far it goes, by the way (in so many steps down and round). What comes into that is moved out of it, straight away from there */
const DOWN = 18, ROUND = 36;
class Dome {
  private c: V3 = [0, 0, 0]; private far = new Float32Array(DOWN * ROUND); readonly many: number;
  constructor(P: number[]) {
    const n = (this.many = P.length / 3), { c, far } = this; if (!n) return; for (let o = 0; o < P.length; o++) c[o % 3] += P[o] / n; for (let a = 0; a < DOWN; a++) for (let b = 0; b < ROUND; b++) { const t = (a + 0.5) / DOWN * Math.PI, f = b / ROUND * 2 * Math.PI, u: V3 = [Math.cos(t), Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f)]; let most = 0; for (let o = 0; o < P.length; o += 3) { const d: V3 = [P[o] - c[0], P[o + 1] - c[1], P[o + 2] - c[2]], l = len(d), k = dot(d, u) / (l || 1); if (k > 0.90) most = Math.max(most, l * smooth(0.90, 0.97, k)); } far[a * ROUND + b] = most; }
  }
  /** how far in it a place is (less than nothing: outside of it) */
  in(p: V3): number { if (!this.many) return -9; const d = sub(p, this.c), l = len(d) || 1e-6, a = clamp(Math.acos(clamp(d[0] / l, -1, 1)) / Math.PI * DOWN - 0.5, 0, DOWN - 1.001), b = ((Math.atan2(d[2], d[1]) / (2 * Math.PI) + 1) % 1) * ROUND, i = Math.floor(a), j = Math.floor(b) % ROUND, k = (j + 1) % ROUND, u = a - i, v = b - Math.floor(b), { far } = this; return mix(mix(far[i * ROUND + j], far[i * ROUND + k], v), mix(far[i * ROUND + ROUND + j], far[i * ROUND + ROUND + k], v), u) - l; }
  away(p: V3): V3 { return unit(sub(p, this.c)); }
}

/** how far to the other one each of them reaches, cell by cell, as one sees it from there; by all that there is of it, its sheets too */
const WIDE = 0.04, CELLS = 76;
function front(e: End, turn: number[], mid: V3, way: 1 | -1): Float32Array {
  const F = new Float32Array(CELLS * CELLS).fill(-9), put = (p: V3, r: number) => { const a = Math.floor(p[1] / WIDE + CELLS / 2), b = Math.floor(p[2] / WIDE + CELLS / 2), k = Math.ceil((r + 0.02) / WIDE); for (let y = Math.max(0, a - k); y <= Math.min(CELLS - 1, a + k); y++) for (let z = Math.max(0, b - k); z <= Math.min(CELLS - 1, b + k); z++) F[y * CELLS + z] = Math.max(F[y * CELLS + z], way * p[0] + r * 0.5); };
  for (let o = 0; o < e.holds.length; o += PLACE) put(sub(at(turn, e.holds, o), mid), 0.01); for (let o = 0; o < e.hull.length; o += 5) put(sub(at(turn, e.hull, o), mid), e.hull[o + 3]); return F;
}
const cellOf = (p: V3) => clamp(Math.floor(p[1] / WIDE + CELLS / 2), 0, CELLS - 1) * CELLS + clamp(Math.floor(p[2] / WIDE + CELLS / 2), 0, CELLS - 1);
/** where the middle of one of them is on its last day, as the room has it (touch.ts) */
function middle(hull: Float32Array): V3 { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let o = 0; o < hull.length; o += 5) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], hull[o + c]); hi[c] = Math.max(hi[c], hull[o + c]); } return lo.map((v, c) => (v + hi[c]) / 2) as V3; }
/** how near two straight pieces come to one another */
function between(a: V3, b: V3, c: V3, d: V3): number { let best = 9; for (let i = 0; i <= 8; i++) { const p = lerp(a, b, i / 8); for (let j = 0; j <= 8; j++) best = Math.min(best, len(sub(p, lerp(c, d, j / 8)))); } return best; }

export function knitOf({ ends, days, from, lot }: Knits): Knit {
  const rnd = chance(lot * 31 + 11), mean = (k: 'wet' | 'cold' | 'moist') => days.reduce((s, d) => s + (d[k] ?? 0.5), 0) / Math.max(1, days.length), wet = mean('wet'), thick = THICK * mix(0.9, 1.3, mean('cold')), damp = mean('moist'), soon = Math.min(1, Math.max(2, days.length) / WHOLE);
  // --- how they stand: as near as they can, by their last day ---
  const turns = ends.map((e, i) => turnOf(e.held, i ? LEANS : -LEANS)), mids = ends.map((e, i) => at(turns[i], middle(e.hull))), F = ends.map((e, i) => front(e, turns[i], mids[i], i ? -1 : 1)); let D = -9; for (let c = 0; c < CELLS * CELLS; c++) if (F[0][c] > -8 && F[1][c] > -8) D = Math.max(D, F[0][c] + F[1][c]); D = (D < -8 ? 1.2 : D) + GAP;
  const lies = turns.map((turn, i): Lie => ({ turn, move: sum(by(mids[i], -1), [(i ? D : -D) / 2, 0, 0]) })) as [Lie, Lie], skins = ends.map((e, i) => new Skin(e.holds, lies[i])), films = ends.map((e, i) => { const to: number[] = [], s = e.sheets; if (s) for (let o = 0; o < s.length; o += 8) if (s[o] || s[o + 1] || s[o + 2]) to.push(...sum(at(lies[i].turn, s, o), lies[i].move)); return new Boxes(Float32Array.from(to), 3); }), domes = ends.map((e, i) => { const to: number[] = [], h = e.hull; for (let o = 0; o < h.length; o += 5) if (Math.abs(h[o + 3] - FILM) < 1e-4 && h[o + 4] > from - SINCE) to.push(...sum(at(lies[i].turn, h, o), lies[i].move)); return new Dome(to); });
  // --- where it has its feet: on bone that is there by then, and has set ---
  const could = skins.map((s, side) => { const way = side ? -1 : 1, all: number[] = []; for (let i = 0; i * PLACE < s.P.length; i++) { const p = s.place(i), c = cellOf(p); if (s.out(i)[0] * way < 0.10 || s.day(i) > from + 1 || s.thick(i) < THIN || F[side][c] - (way * p[0] + D / 2) > 0.45) continue; all.push(i); } return all; });
  const some = (all: number[], n: number) => { for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all.slice(0, n); }, [A, B] = could.map((l) => some(l, 420));
  /** whether the way from the one place to the other is clear of both of them: but for so much of it at either end */
  const clear = (a: V3, b: V3, off = 0.030, leave = 0.045, arrive = 0.045) => { const l = len(sub(b, a)), n = Math.ceil(l / 0.03); for (let k = 1; k < n; k++) { const s = k / n * l, p = lerp(a, b, k / n); if (s > leave && l - s > arrive && skins.some((q) => q.near(p, off) >= 0)) return false; if (s > leave + 0.02 && l - s > arrive + 0.02 && films.some((q) => q.near(p, CLEAR) >= 0)) return false; } return true; }, /** and how much of it goes through the room that such a film takes up: it has to bend round that */ within = (a: V3, b: V3) => { let n = 0; for (let k = 1; k < 12; k++) if (domes.some((q) => q.in(lerp(a, b, k / 12)) > -DOME)) n++; return n / 11; };
  const pairs: { a: number; b: number; v: number }[] = []; for (const a of A) { const p = skins[0].place(a), n = skins[0].out(a); for (const b of B) { const d = sub(skins[1].place(b), p), l = len(d); if (l > LONGEST || l < 0.10) continue; const f = dot(d, n) / l, g = -dot(d, skins[1].out(b)) / l; if (f > 0.25 && g > 0.25) pairs.push({ a, b, v: l + 0.22 * (1 - f) + 0.22 * (1 - g) + 0.5 * within(p, skins[1].place(b)) }); } } pairs.sort((p, q) => p.v - q.v);
  const many = Math.round(mix(MANY[0], MANY[1], clamp(0.15 + 0.85 * damp))), feet: { p: V3; q: V3; n: V3; m: V3 }[] = [];
  for (let near = FEET; feet.length < many && near > 0.07; near *= 0.84) for (const c of pairs) { if (feet.length >= many) break; const p = skins[0].place(c.a), q = skins[1].place(c.b); if (feet.some((f) => len(sub(f.p, p)) < near || len(sub(f.q, q)) < near || between(f.p, f.q, p, q) < 0.55 * near) || !clear(p, q)) continue; feet.push({ p, q, n: skins[0].out(c.a), m: skins[1].out(c.b) }); }
  // --- it is stretched: each of them leaves the bone aslant, as a root does, and goes over to the other in a slow bend ---
  const P: V3[] = [], fixed: boolean[] = [], low: number[] = [], rows: number[][] = [], ways: { a: number; b: number; w: number }[] = [], tie = (a: number, b: number, w: number) => ways.push({ a, b, w }), put = (p: V3, held = false, least = 1) => { P.push(p); fixed.push(held); low.push(least); return P.length - 1; };
  for (const f of feet) {
    const l = len(sub(f.q, f.p)), u = by(sub(f.q, f.p), 1 / l), p = sum(f.p, f.n, 0.45 * thick), q = sum(f.q, f.m, 0.45 * thick), t0 = by(unit(sum(by(f.n, 0.55), u)), 1.05 * l), t1 = by(unit(sum(by(f.m, -0.55), u)), 1.05 * l), N = Math.max(8, Math.round(l / STEP)), row: number[] = [];
    for (let i = 0; i <= N; i++) { const s = i / N, h = [(1 + 2 * s) * (1 - s) ** 2, s * (1 - s) ** 2, s * s * (3 - 2 * s), s * s * (s - 1)]; row.push(put(sum(sum(by(p, h[0]), t0, h[1]), sum(by(q, h[2]), t1, h[3])), i < 1 || i > N - 1, Math.min(1, Math.min(i, N - i) / 3))); } rows.push(row);
    for (let i = 1; i <= N; i++) { tie(row[i - 1], row[i], 1); if (i > 1) tie(row[i - 2], row[i], STIFF); }
  }
  // --- and others go across, from each of them to those beside it, now here and now there as the stones of a wall lie ---
  const mid = rows.map((r) => P[r[r.length >> 1]]), beside: [number, number][] = [], across: number[][] = [], uses = new Map<number, number>(), used = (i: number) => uses.get(i) ?? 0, mesh = mix(MESH[0], MESH[1], wet); for (let i = 0; i < mid.length; i++) for (let j = i + 1; j < mid.length; j++) { const d = len(sub(mid[i], mid[j])); if (d < FAR && mid.every((q, k) => k === i || k === j || len(sub(q, mid[i])) ** 2 + len(sub(q, mid[j])) ** 2 > 0.92 * d * d)) beside.push([i, j]); }
  beside.forEach(([i, j], k) => {
    const A = rows[i], B = rows[j], L = (A.length + B.length) / 2 * STEP, pick = (r: number[], s: number) => { let best = -1, v = 9; for (let q = 3; q < r.length - 3; q++) { const e = Math.abs(q / (r.length - 1) - s) + 0.10 * used(r[q]) + 0.06 * (used(r[q - 1]) + used(r[q + 1])) + 0.03 * (used(r[q - 2]) + used(r[q + 2])); if (e < v) { v = e; best = q; } } return r[best]; };
    for (let s = 0.12 + (k % 2 ? 0.10 : 0.02) + 0.08 * rnd(); s < 0.90;) {
      const way = len(sub(P[A[Math.round(s * (A.length - 1))]], P[B[Math.round(s * (B.length - 1))]])), aslant = (rnd() < 0.5 ? 1 : -1) * mix(0.15, 0.42, rnd()) * way / L, a = pick(A, s + aslant), b = pick(B, s - aslant), had = s; s += Math.max(mesh, mix(0.75, 1.35, rnd()) * way) / L; if (had > 0.16 && rnd() < 0.08) continue; if (a === undefined || b === undefined || films.some((f) => f.near(lerp(P[a], P[b], 0.5), CLEAR) >= 0)) continue;
      uses.set(a, used(a) + 1); uses.set(b, used(b) + 1); const N = Math.max(3, Math.round(len(sub(P[b], P[a])) / STEP)), row = [a]; for (let q = 1; q < N; q++) row.push(put(lerp(P[a], P[b], q / N))); row.push(b); for (let q = 1; q < row.length; q++) tie(row[q - 1], row[q], HOLDS); across.push(row);
    }
  });
  // --- it is pulled at from all sides until it lies still; and it keeps clear of both of them, and of their sheets ---
  const alone = rows.map((r) => r.filter((v) => low[v] > 0.9)), force = P.map((): V3 => [0, 0, 0]), heavy = new Float32Array(P.length); for (const w of ways) { heavy[w.a] += w.w; heavy[w.b] += w.w; }
  for (let pass = 0; pass < 150; pass++) { for (const f of force) f[0] = f[1] = f[2] = 0; for (const { a, b, w } of ways) for (let c = 0; c < 3; c++) { const d = (P[b][c] - P[a][c]) * w; force[a][c] += d; force[b][c] -= d; } for (let i = 0; i < P.length; i++) if (!fixed[i]) for (let c = 0; c < 3; c++) P[i][c] += 0.60 * force[i][c] / heavy[i];
    if (pass % 3 === 2) for (let i = 1; i < alone.length; i++) for (let j = 0; j < i; j++) for (const a of alone[i]) for (const b of alone[j]) { const d = sub(P[a], P[b]), l = len(d); if (l > APART || l < 1e-5) continue; const k = 0.42 * (APART - l) / l; P[a] = sum(P[a], d, k); P[b] = sum(P[b], d, -k); }
    if (pass % 5 === 4) for (let i = 0; i < P.length; i++) { if (fixed[i]) continue; for (const s of skins) { const h = s.under(P[i], 0.06), least = mix(0.6 * thick, thick + 0.020, low[i]); if (h && h.high < least && h.high > -0.05) P[i] = sum(P[i], h.out, 0.6 * (least - h.high)); } for (const s of films) { const h = s.near(P[i], 0.8 * CLEAR); if (h >= 0 && low[i] > 0.9) { const d = sub(P[i], [s.P[h * 3], s.P[h * 3 + 1], s.P[h * 3 + 2]]), l = len(d) || 1; P[i] = sum(P[i], d, 0.5 * (0.8 * CLEAR - l) / l); } } for (const s of domes) { const h = s.in(P[i]) + DOME * low[i]; if (h > 0) P[i] = sum(P[i], s.away(P[i]), 0.5 * h * low[i]); } } }
  for (let pass = 0; pass < 2; pass++) for (const r of [...rows, ...across]) { const was = r.map((v) => P[v]); for (let i = 1; i < r.length - 1; i++) if (!fixed[r[i]]) P[r[i]] = lerp(was[i], lerp(was[i - 1], was[i + 1], 0.5), 0.5); }
  // --- how thick each place of it is, and when it comes: from the one that reached over, along to the other; and then across ---
  const owner = (k: number): 0 | 1 => (ends[0].threads && ends[1].threads ? ((k % 2) as 0 | 1) : ends[1].threads ? 1 : 0), bone: Strands[] = [], soft: Strands[] = [], when = new Float32Array(P.length), strand = (l: number[], alone = false) => bone.push({ at: Float32Array.from(l), ...(alone ? { alone } : {}) }), led = linesOf(ends, lies, rows.map((r) => r.map((v) => P[v])), owner, skins, films, from), order = rows.map((r, k) => ({ k, l: r.length + (led.some((o) => o.k === k) ? 0 : 99) })).sort((a, b) => a.l - b.l).map((o) => o.k), starts = new Float32Array(rows.length);
  rows.forEach((r, k) => {
    const n = r.length - 1, far = new Float64Array(n + 1); for (let i = 1; i <= n; i++) far[i] = far[i - 1] + len(sub(P[r[i]], P[r[i - 1]])); const l = far[n], start = (starts[k] = soon * (FIRST + LAST * order.indexOf(k) / Math.max(1, rows.length - 1))), own = owner(k), to: number[] = [], in_: number[] = []; for (let i = 0; i <= n; i++) { const s = far[i], day = (when[r[i]] = start + soon * TAKES * (own ? l - s : s) / l), e = Math.min(s, l - s), R = thick * mix(0.86, 1.20, wander(s * 9 + k * 7, k * 1.7, 0.5, 71)) * (1 + 0.28 * Math.exp(-((e / 0.05) ** 2))); to.push(...P[r[i]], R, day); if (e > 0.055) in_.push(...P[r[i]], 0.48 * R * smooth(0.05, 0.19, e) + 0.0006, day + 0.25); } strand(own ? turned(to) : to, true); if (in_.length > 15) soft.push({ at: Float32Array.from(own ? turned(in_) : in_) });
    // (and at either end it takes root: it parts, and goes on over the bone that it has come to, each a little to another side, and into it)
    for (const end of [0, 1] as const) { const skin = skins[end], i0 = end ? n : 0, p = P[r[i0]], u = unit(sub(p, P[r[end ? n - 2 : 2]])), came = when[r[i0]], first = end !== own, roots = 2 + (rnd() < 0.55 ? 1 : 0), turn0 = rnd() - 0.5; for (let q = 0; q < roots; q++) {
      const h0 = skin.under(p); if (!h0) break; const side = roots === 2 ? q * 2 - 1 : q - 1, turn = clamp(side * mix(0.45, SIDE, rnd()) + 0.5 * turn0, -1.5, 1.5), thin = skin.thick(skin.near(p, 0.11)) < 0.030, long = mix(ROOT[0], ROOT[1], rnd()) * (roots === 3 && q === 1 ? 1.2 : 1), N = Math.max(3, Math.round(long / 0.018)), l: number[] = [], start2 = first ? came - 0.05 : Math.max(0.05, came - 0.15); let d = sum(u, h0.out, -dot(u, h0.out)), at_: V3 = p; if (len(d) < 0.05) d = cross(h0.out, [0.3, 0.9, 0.2]); d = unit(d); { const t = cross(h0.out, d), to = (a: number) => unit(sum(by(d, Math.cos(a)), t, Math.sin(a))); let best = turn, v = -9; if (thin) for (let a = -12; a < 12; a++) { const w = a / 12 * Math.PI, h = skin.under(sum(p, to(w), 0.05)), f = h ? dot(h.out, h0.out) - 3 * Math.abs(h.high) + 0.06 * Math.cos(w - (q ? Math.PI : 0)) : -9; if (f > v) { v = f; best = w; } } if (thin && (q > 1 || v < 0.6)) continue; d = to(best); }
      l.push(...p, thick * 1.05, start2); for (let j = 1; j <= N; j++) { const f = j / N, R = thick * mix(1, ENDS, f ** 0.8), next = sum(at_, d, long / N), h = skin.under(next); if (!h) break; at_ = sum(h.at, h.out, R * mix(0.45, -0.75, f * f)); l.push(...at_, R, start2 + soon * 0.9 * f); d = sum(d, h.out, -dot(d, h.out)); const t = cross(h.out, d); d = unit(sum(d, t, 0.30 * (wander(j * 0.7 + k * 3, q * 5.3 + end * 9, 0.5, 73) - 0.5))); } if (l.length > 10) strand(l); } }
  });
  for (const row of across) { const r = when[row[0]] > when[row[row.length - 1]] ? row.slice().reverse() : row, n = r.length - 1, start = Math.max(when[r[0]], when[r[n]] - 0.4) + soon * mix(THEN[0], THEN[1], rnd()); strand(r.flatMap((v, i) => [...P[v], thick * ACROSS * (1 + 0.30 * (2 * i / n - 1) ** 2), start + soon * 0.9 * i / n])); }
  return { lies, bone, soft, soon, pace: Math.max(LEAST, CLOSES / (SETS * Math.max(2, days.length))), lines: led.map(({ k, ...line }) => ({ ...line, from: Math.max(0.05, starts[k] - soon * 1.15), to: starts[k] + soon })) };
}
/** the same row of places from its other end */
const turned = (l: number[]): number[] => { const to: number[] = []; for (let o = l.length - 5; o >= 0; o -= 5) to.push(l[o], l[o + 1], l[o + 2], l[o + 3], l[o + 4]); return to; };

/**
 * Which of its threads goes along which of those tubes: one that is long enough for it, and can get there from where it comes out without going through any bone. It leaves as it always does, and goes over into the tube in a bend, a
 * little way from its foot; from there on it lies in the middle of it. (And rather one that needs not go through a sheet for that; and none that is not there yet when they join)
 */
function linesOf(ends: [End, End], lies: [Lie, Lie], rows: V3[][], owner: (k: number) => 0 | 1, skins: Skin[], films: Boxes[], joined: number): (Omit<Line, 'from' | 'to'> & { k: number })[] {
  const lines: (Omit<Line, 'from' | 'to'> & { k: number })[] = [], along = (l: V3[]) => l.reduce((s, p, j) => (j ? s + len(sub(p, l[j - 1])) : 0), 0);
  for (const whose of [0, 1] as const) {
    const t = ends[whose].threads, lie = lies[whose]; if (!t) continue; const last = t.stands.length / 10 / t.many - 1, could: { i: number; k: number; v: number; way: V3[]; long: number }[] = [];
    for (let i = 0; i < t.shown; i++) {
      const o = (last * t.many + i) * 10, c = sum(at(lie.turn, t.stands, o), lie.move), n = unit(at(lie.turn, t.stands, o + 3)), most = 1.3 * t.own[i * 6 + 3]; if (t.own[i * 6 + 4] > joined - 1) continue;
      rows.forEach((row, k) => {
        if (owner(k) !== whose) return; const r = whose ? row.slice().reverse() : row; let best = 99, found: V3[] | null = null, long = 0;
        for (const e of [2, 3, 4, 6]) { const to = r[e], far = len(sub(to, c)), on = unit(sub(r[e + 1], r[e - 1])), rest = along(r.slice(e)); if (far + rest > most || far < 0.05) continue; for (const k0 of [0.9, 0.55, 0.3]) for (const k1 of [0.9, 0.55, 0.3]) {
          const bend: V3[] = [], N = Math.max(4, Math.ceil(far / 0.022)); for (let j = 0; j <= N; j++) { const s = j / N, h = [(1 + 2 * s) * (1 - s) ** 2, s * (1 - s) ** 2 * k0 * far, s * s * (3 - 2 * s), s * s * (s - 1) * k1 * far]; bend.push(sum(sum(by(c, h[0]), n, h[1]), sum(by(to, h[2]), on, h[3]))); }
          const l = along(bend), all = l + rest; if (all > most) continue; let s = 0, free = true, films_ = 0; for (let j = 1; j <= N && free; j++) { s += len(sub(bend[j], bend[j - 1])); if (s > 0.05 && l - s > 0.045 && skins.some((q) => q.near(bend[j], 0.020) >= 0)) free = false; else if (s > 0.05 && films.some((q) => q.near(bend[j], 0.030) >= 0)) films_++; } if (!free) continue;
          let turns = 0; for (let j = 1; j < N; j++) turns = Math.max(turns, 1 - dot(unit(sub(bend[j], bend[j - 1])), unit(sub(bend[j + 1], bend[j])))); const v = all / most + 0.4 * all + 2.5 * turns + 0.05 * films_; if (v < best) { best = v; found = [...bend, ...r.slice(e + 1)]; long = all; } } }
        if (found) could.push({ i, k, v: best, way: found, long });
      });
    }
    const gone = new Set<string>(); for (const { i, k, way, long } of could.sort((a, b) => a.v - b.v)) { if (gone.has(`t${i}`) || gone.has(`r${k}`)) continue; gone.add(`t${i}`).add(`r${k}`);
      // (and its points are all as far from one another)
      const far = [0]; for (let j = 1; j < way.length; j++) far.push(far[j - 1] + len(sub(way[j], way[j - 1]))); const to = new Float32Array(NODES * 3); let j = 0; for (let q = 0; q < NODES; q++) { const s = q / (NODES - 1) * long; while (j < far.length - 2 && far[j + 1] < s) j++; to.set(back(lie.turn, sub(lerp(way[j], way[j + 1], clamp((s - far[j]) / (far[j + 1] - far[j] || 1))), lie.move)), q * 3); }
      lines.push({ of: whose, which: i, k, at: to, long });
    }
  } return lines;
}

/** and how that is told to whoever makes a body of it (rawbody.ts) */
export const rawKnit = (k: Knit): Raw => { const own = (l: Strands[]) => l.map((s) => ({ ...s, at: Float32Array.from(s.at, (v, i) => (i % 5 === 4 ? v * k.pace : v)) })); return { pace: k.pace, strands: own(k.bone), hollows: [], panels: [], soft: own(k.soft), line: [], across: [], thorns: [], fine: [0.0115, 0.016], flesh: 0.0090, melts: 0.006, held: true }; };
