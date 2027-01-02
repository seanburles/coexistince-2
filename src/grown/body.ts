// A grown body as it is drawn, on any day of its growth: its skeleton, what lives in it, and the films in its young pores.
//
// While the days go by the skeleton is drawn plainly. When it is to stand still it is made once more, rounded, with no more
// than the walls that are up by that day. It is one closed surface on every one of them.

import { closer, roundOf, type Closer, type Faces, type View } from './closer.ts';
import { films, tissueOf, type Fresh } from './flesh.ts';
import { dayOf, lifeOf, poser } from './life.ts';
import { isPore, netOf } from './net.ts';
import { holesOf, outOf, type Out } from './out.ts';
import { printOf, type Print } from './print.ts';
import { isRaw, rawBodyOf } from './rawbody.ts';
import { runsOf, widen, type Runs } from './runs.ts';
import { withinOf } from './within.ts';
import { normals, rounded, shapeOf, soften, split, type Meets, type Shape } from './shape.ts';
import type { Grown } from './sim.ts';
import { buds, meant, SLICE, spot, type Trunk } from './trunk.ts';

/** a surface to be drawn: where it is, which way it faces, and four numbers to each corner that say what it is made of there */
export type Matter = Fresh;
/** the skeleton as it stands still. The first `few` of its corners make the same surface more plainly, by an index of their own; and `raw` says where each of these stood before it was drawn toward its neighbours */
export type Still = Matter & { few: number; plain: Uint32Array; raw: Float32Array; round: Round };
/** What it takes for a skeleton to be rounded where it is drawn (live.ts), and does not change: how many corners it has before that, what touches what in it, its faces when it is rounded, and where those are to be found */
export interface Round extends Meets { few: number; quads: Uint32Array; runs: Runs; /** all of it lies there from the first, and what is still to come is left out where it is drawn (`stood`, in bars.ts) */ cut?: boolean }
type Turned = { pos: Float32Array; nor: Float32Array; kind: Float32Array };
/** the same faces over and over, and where their corners stood on each of some days, and which way they faced */
export interface Layers { index: Uint32Array; days: number[]; pos: Float32Array[]; nor: Float32Array[] }
/** What changes from one moment to the next, and room for it: these go to and fro, and are filled again each time. */
export interface Moment { day: number; bone: Turned & { raw: Float32Array; many: number; /** and so many of its faces, once it is rounded */ faces: number }; mass: Turned & { /** and how much of its index is there by then, if not all of it is */ many?: number }; film: Fresh & { used: number; many: number }; /** whether it is to be gone over from one time to the next: then all of it is placed as it stands at that time, and every corner stays the corner it was */ steady?: boolean }
export interface Body {
  /** the days on which its points were begun and its pores came, in order */ came: { points: Float32Array; pores: Float32Array };
  /** its last day, and the ball it fits in by then; and some places all over it, its ends among them, to see how large it looks from anywhere */ last: number; ball: { x: number; y: number; z: number; r: number }; outline: Float32Array; /** where it stands, by the day: x, y, z, how far round that, and the day from which on. It goes pore by pore, each through all the places that it came by, and then along its points; `tracks` says where each of them begins */ hull: Float32Array; tracks: Uint32Array;
  /** where its days lie, if it is a month that lies on its side: x, y, z of the middle, half its breadth, half its height, and the day, slice by slice */ trunk: Float32Array | null; /** for each of these slices, from where to where what the water did that day can be measured on it: x, y, z of the one end, and of the other */ across: Float32Array | null; /** and what each did to it, and where: an arm that it began (where that leaves it), or a window that the rain opened */ signs: Sign[];
  /** what stays as it is of what lives in it */ mass: { index: Uint32Array };
  /** its skeleton for a time as it is drawn when it stands still; and what lives in it at that time */
  still(t: number): Still; soft(t: number): Pick<Moment, 'mass' | 'film'>;
  /** what comes out of its bone */ out(): Out;
  /** what is in a picture of its skeleton as it was last made to stand still, as finely as it has to be there: see `closer` */ closer(v: View): Closer | null;
  /** what stays as it is of its skeleton while it grows: this is made only when it is first asked for */ grows(): { index: Uint32Array; round: Round };
  room(): Moment;
  /** puts all of it where it stood at a time */
  at(t: number, to: Moment): void;
  /** which corners make its films, where each has a place of its own (see `steady`) */ films(): Uint32Array;
  /** its skin as it stood on some of its days, without its pores: what an X-ray shows inside of it */ layers(days: number[]): Layers;
  /** places all over its bone, for what is to grow on to it (knit.ts): x, y, z, the way out there, how thick it is, and the day. (Only those that are made of bars and walls can say it) */ holds?(): Float32Array;
  /** its skeleton at a time as it is to be printed: see `printOf` */
  print(t: number, mm: number, least: number): Print;
}

export interface Sign { day: number; what: 'arm' | 'window'; at: [number, number, number]; /** where it lies on a slice that is still to open (see `there`) */ rides?: number[]; /** from when on there is something to be seen there, if that is not at once */ seen?: number; /** how many measured pools it is for */ pools?: number; /** it is for the wind of that day, and not for what the water did */ wind?: boolean; /** or for an earthquake of that day */ shook?: boolean }
/** where an arm comes out of the body, and when: it sets out from the middle of a slice, and is out once it has gone as far as that is broad */
function leaves(T: Trunk, { path, laid }: Grown['strands'][number]): Pick<Sign, 'at' | 'seen'> { const out = spot(T, path[0], path[1], path[2]).w; let k = 0; while (k + 8 <= path.length && Math.hypot(path[k] - path[0], path[k + 1] - path[1], path[k + 2] - path[2]) < out) k += 4; return { at: [path[k], path[k + 1], path[k + 2]], seen: laid[k / 4] }; }
/** the slice that something lies on, if that opens only after it was laid */
function ridesOn(g: Grown, at: ArrayLike<number>): Pick<Sign, 'rides'> { if (!buds(g.build!.kind)) return {}; const T = g.trunk!, o = Math.round(spot(T, at[0], at[1], at[2]).at) * SLICE; return { rides: [T[o], T[o + 1], T[o + 2], T[o + 5], meant(T[o + 3], g.days.length - T[o + 5])] }; }
/** What the water did is how broad the slice of a day is, with the mantle at its sides; or, on one that opens along its back, how wide that opening is */
function acrossOf(g: Grown): Float32Array {
  const T = g.trunk!, n = T.length / SLICE, to = new Float32Array(n * 6), slit = g.build!.kind === 'slit', line = slit ? g.mouths?.find((m) => m.line)?.line ?? [] : [];
  for (let i = 0; i < n; i++) {
    const o = i * SLICE, s = spot(T, T[o], T[o + 1], T[o + 2]); let mid = [T[o], T[o + 1], T[o + 2]], half = s.fin > 0.02 ? 0.88 * s.w + s.fin : s.w;
    if (slit) { let k = -1, near = 0.02; for (let q = 0; q < line.length; q += 4) { const d = Math.abs(line[q + 1] - T[o + 1]); if (d < near) { near = d; k = q; } } half = k < 0 ? 0 : line[k + 3]; mid = k < 0 ? mid.map((v, c) => v + s.n[c] * s.h) : line.slice(k, k + 3); }
    for (let c = 0; c < 3; c++) { to[i * 6 + c] = mid[c] - s.e[c] * half; to[i * 6 + 3 + c] = mid[c] + s.e[c] * half; }
  }
  return to;
}
/** where all of it stood, from the first day to the last */
function hullOf(g: Grown, net: ReturnType<typeof netOf>): Pick<Body, 'hull' | 'tracks'> {
  const all: number[] = [], tracks: number[] = [];
  net.cells.forEach((v, i) => { let was: number[] | null = null; const r = Math.min(0.05, Math.max(0.012, net.bore[i] / 2)); tracks.push(all.length / 5); for (const m of g.moments) { if (v >= m.count) continue; const p = [m.x[v * 3], m.x[v * 3 + 1], m.x[v * 3 + 2]]; if (was && Math.hypot(p[0] - was[0], p[1] - was[1], p[2] - was[2]) < 0.02) continue; was = p; all.push(...p, r, m.day); } if (!was) { all.push(net.C[i * 3], net.C[i * 3 + 1], net.C[i * 3 + 2], r, g.skin.born[v]); } });
  for (const s of g.strands) for (let k = 8; k < s.laid.length; k += 2) { tracks.push(all.length / 5); all.push(s.path[k * 4], s.path[k * 4 + 1], s.path[k * 4 + 2], Math.min(0.03, s.path[k * 4 + 3]), s.laid[k]); }
  for (const s of g.strands) { tracks.push(all.length / 5); all.push(...s.p, 0.01, s.laid[s.laid.length - 1]); } return { hull: Float32Array.from(all), tracks: Uint32Array.from(tracks) };
}

export function bodyOf(g: Grown): Body {
  if (isRaw(g.build)) return rawBodyOf(g);
  const net = netOf(g), life = lifeOf(g, net), pose = poser(g, net, life), mass = g.trunk ? withinOf(g, net) : tissueOf(g, net), holes = holesOf(g, net), film = films(net, holes), last = life.days[life.days.length - 1], f = (n: number) => new Float32Array(n);
  let grown: { shape: Shape; soft: ReturnType<typeof soften> } | undefined; const growing = () => (grown ??= ((shape) => ({ shape, soft: soften(shape) }))(shapeOf(net, true)));
  // What lives in it is a good deal of work to place. So while it grows it is placed four times a day only, and goes over softly from each of these to the next: nothing in it starts or stops at once (it is a quadratic spline through three of them). The one after those is made ready meanwhile, a little with every moment
  const EVERY = 0.25, hold = { day: 0, J: f(net.J.length), Jn: f(net.J.length) }; let keys: Turned[] = [], amid = -1, made = 0, seen = -9;
  const ready = (i: number, upto: number) => { for (; made < upto; made++) { if (!made) { const p = pose(Math.min(last, i * EVERY)); hold.day = p.day; hold.J.set(p.J); hold.Jn.set(p.Jn); } mass.step(made, hold, keys[3]); } }, same = (a: Turned, b: Turned) => { b.pos.set(a.pos); b.nor.set(a.nor); b.kind.set(a.kind); };
  const flesh = (stand: ReturnType<typeof pose>, to: Turned) => {
    const t = stand.day, on = t - seen, at = Math.floor(t / EVERY + 0.5); seen = t; if (!keys.length) keys = [0, 1, 2, 3].map(() => turned(mass.corners));
    // (put to another day altogether, it is placed as it stood there, and goes on from that)
    if (on < 0 || on >= EVERY) { mass.place(stand, keys[1]); same(keys[1], to); amid = -1; made = 0; return; }
    if (amid < 0) { same(keys[1], keys[0]); ready((amid = at) + 1, mass.steps); [keys[2], keys[3]] = [keys[3], keys[2]]; made = 0; }
    for (; amid < at; amid++) { ready(amid + 2, mass.steps); keys = [keys[1], keys[2], keys[3], keys[0]]; made = 0; }
    const u = t / EVERY - amid + 0.5, a = (1 - u) * (1 - u) / 2, b = u * u / 2, c = 1 - a - b, [A, C, B] = keys; for (const k of ['pos', 'nor', 'kind'] as const) { const x = A[k], y = C[k], z = B[k], w = to[k]; for (let i = 0; i < w.length; i++) w[i] = x[i] * a + y[i] * c + z[i] * b; }
    ready(amid + 2, Math.ceil(mass.steps * Math.min(1, u / Math.max(0.01, 1 - on / EVERY)))); // (all of it by the last moment before it is wanted, and as much with each)
  };
  let stands: Faces | undefined;
  /** how many of a row of days have come */ const come = (days: Float32Array, t: number) => { let a = 0, b = days.length; while (a < b) { const m = (a + b) >> 1; if (days[m] <= t) a = m + 1; else b = m; } return a; };
  const turned = (n: number): Turned => ({ pos: f(n * 3), nor: f(n * 3), kind: f(n * 4) });
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let o = 0; o < net.J.length; o++) { lo[o % 3] = Math.min(lo[o % 3], net.J[o]); hi[o % 3] = Math.max(hi[o % 3], net.J[o]); } for (const s of g.strands) s.p.forEach((v, c) => { lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); });
  const mid = lo.map((v, c) => (v + hi[c]) / 2); let r = 0; for (let o = 0; o < net.J.length; o += 3) r = Math.max(r, Math.hypot(net.J[o] - mid[0], net.J[o + 1] - mid[1], net.J[o + 2] - mid[2])); for (const s of g.strands) r = Math.max(r, Math.hypot(...s.p.map((v, c) => v - mid[c])));
  return {
    outline: Float32Array.from([...net.J.filter((_, o) => Math.floor(o / 3) % 9 === 0), ...g.strands.flatMap((s) => s.p)]),
    ...hullOf(g, net),
    trunk: g.trunk ? Float32Array.from({ length: g.trunk.length / SLICE * 6 }, (_, i) => g.trunk![Math.floor(i / 6) * SLICE + (i % 6)]) : null,
    across: g.trunk ? acrossOf(g) : null,
    signs: g.trunk ? [...g.strands.map((s): Sign => ({ day: s.born, what: 'arm', ...leaves(g.trunk!, s), ...ridesOn(g, s.path) })), ...(g.mouths ?? []).filter((m) => !m.line && !m.lesser).map((m): Sign => ({ day: m.day, what: 'window', at: m.at as Sign['at'], ...ridesOn(g, m.at), ...(m.pools ? { pools: m.pools } : {}) }))].sort((a, b) => (a.seen ?? a.day) - (b.seen ?? b.day)) : [],
    came: { points: Float32Array.from(g.strands, (s) => s.born).sort(), pores: Float32Array.from(g.trunk ? net.cells.filter((_, i) => isPore(net, i)) : net.cells, (v) => g.skin.born[v]).sort() }, last, ball: { x: mid[0], y: mid[1], z: mid[2], r }, mass: { index: mass.index },
    grows() {
      const { shape } = growing(), { quads, meets } = split(shape), pos = f(shape.corners * 3), kind = f(shape.corners * 4), runs = runsOf(quads, (shape.place(pose(last), pos, kind), pos));
      // (it stood otherwise before: so a run of its faces reaches as far as it ever does)
      for (let t = 1; t < last; t += 2) { const stand = pose(t); shape.place(stand, pos, kind); widen(runs, quads, pos, shape.at[come(shape.born!, stand.day)]); } return { index: shape.index, round: { few: shape.corners, ...meets(), quads: new Uint32Array(quads.buffer), runs } };
    },
    soft(t) { const stand = pose(t), m = turned(mass.corners), f = { ...turned(film.corners), index: new Uint32Array(film.most) }; made = 0; mass.place(stand, m); return { mass: m, film: { ...f, ...film.place(stand, f) } }; },
    room: () => ({ day: 0, bone: { ...turned(growing().shape.corners), raw: f(growing().shape.corners * 3), many: 0, faces: 0 }, mass: turned(mass.corners), film: { ...turned(film.corners), index: new Uint32Array(film.most), used: 0, many: 0 } }),
    at(t, to) {
      const stand = pose(t), { shape, soft } = growing(), up = come(shape.born!, stand.day); to.day = stand.day; shape.place(stand, to.bone.pos, to.bone.kind); to.bone.raw.set(to.bone.pos); soft(to.bone.pos, up); to.bone.faces = shape.at[up];
      to.bone.many = come(shape.from!, stand.day) * 3; if (to.steady) { normals(to.bone.pos, shape.index, to.bone.nor); mass.place(stand, to.mass); film.all(stand, to.film); return; }
      normals(to.bone.pos, shape.index, to.bone.nor, 3, to.bone.many);
      Object.assign(to.film, film.place(stand, to.film)); flesh(stand, to.mass);
    },
    still(t) {
      const day = dayOf(g, net, pose(t)), s = shapeOf(day), r = rounded(s), raw = f(s.corners * 3), kind = f(s.corners * 4), out = { pos: f(r.corners * 3), nor: f(r.corners * 3), kind: f(r.corners * 4), index: r.index };
      s.place(day, raw, kind); r.place(raw, kind, out.pos, out.kind); normals(out.pos, r.quads, out.nor, 4); stands = { pos: out.pos.slice(), nor: out.nor.slice(), kind: out.kind.slice(), quads: r.quads, round: roundOf(r.quads, r.corners) };
      return { ...out, few: s.corners, plain: s.index, raw, round: { few: s.corners, ...r.meets(), quads: Uint32Array.from(r.quads), runs: runsOf(r.quads, raw) } };
    },
    out() { const stand = pose(last), m = turned(mass.corners); made = 0; mass.place(stand, m); return outOf(g, net, pose, m.pos, holes); },
    films: () => film.index(),
    layers(days) {
      const nj = net.junctions, nc = net.cells.length, index: number[] = []; net.loop.forEach((l, i) => l.forEach((j, k) => index.push(nj + i, j, l[(k + 1) % l.length])));
      // (it is smoothed: where a cell has only just come to be its corners still lie in one place, and there the skin would look torn)
      const n = nj + nc, sum = f(n * 3), many = f(n), faces = Uint32Array.from(index), all = days.map((t) => {
        const p = pose(t), pos = f(n * 3), nor = f(n * 3); pos.set(p.J); net.loop.forEach((l, i) => { const o = (nj + i) * 3; for (const j of l) for (let c = 0; c < 3; c++) pos[o + c] += p.J[j * 3 + c] / l.length; });
        for (let pass = 0; pass < 14; pass++) { sum.fill(0); many.fill(0); for (let k = 0; k < faces.length; k += 3) for (let e = 0; e < 3; e++) { const a = faces[k + e], b = faces[k + (e + 1) % 3], dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2], w = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4; many[a] += w; many[b] += w; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += pos[b * 3 + c] * w; sum[b * 3 + c] += pos[a * 3 + c] * w; } } const k = pass & 1 ? -0.52 : 0.5; for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) pos[v * 3 + c] += (sum[v * 3 + c] / many[v] - pos[v * 3 + c]) * k; }
        normals(pos, faces, nor); return { pos, nor };
      });
      return { index: faces, days, pos: all.map((a) => a.pos), nor: all.map((a) => a.nor) };
    },
    closer: (v) => (stands ? closer(stands, v) : null),
    print: (t, mm, least) => printOf(dayOf(g, net, pose(t)), mm, least),
  };
}
