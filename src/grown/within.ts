// What lives inside a body that is grown along a trunk. (Kept from before: see laid.ts.)
//
// It fills the trunk from the tail on, and lags behind the living end, which stands empty and clear for a few days. It is laid out in
// lobes, in pairs to the left and to the right, and no two quite alike. How they lie is the way of its kind: round and heaped in rooms
// that rise and fall, in long folds under a mantle, slanting like leaves where a river stands, in grains under a slit, row beside row, as in a pod, and in
// rings where a lake left its shores. Of the second hue of the body each lobe has as much as the reading stood high when it was laid.
// A cord of it goes up into every arm.
//
// The corners of its surface stay the same all its life, ring after ring along the trunk. Rings that have not been laid yet lie
// together in the tip.

import type { Tissue } from './flesh.ts';
import type { Net } from './net.ts';
import type { Laid } from './laid.ts';
import { normals } from './shape.ts';
import { chance, clamp, mix, ownWander, smooth, type Grown } from './sim.ts';
import { buds, meant, opened, SLICE } from './trunk.ts';

/** how far apart its rings are, how many corners each has, and how many a ring of a cord */
const RING = 0.0072, RINGS = 300, ROUND = 132, CORD = 12;
/** How far off the skin its highest lobes stay; how far behind the living end it is, and how far it goes on into the dome that this ends in (to half the breadth of that); and how far from its own tip it has swollen to its full breadth, and its lobes have come up */
const NEAR = 0.034, LAGS = 0.135, INTO = 0.62, SWELLS = 0.26, BUDS = 0.42;
/** In a round room a round mass would look out like an eye. So there it is a bunch, some of whose berries stand far lower than the rest; it hangs to one side, another in every room; it leaves the top of the last room empty; and where it ends, which is where the rings of its corners all meet, how high it stands and how dark it is goes by the place and not by the ring: else there would be a dark point in the middle, with rays round it. (How low, how far to the side, how far in, and how far back that goes) */
const BERRIES = 0.10, HANGS = 0.20, INTO2 = 0.40, POLE = 0.10;
/** how much of the trunk it has to fill at the foot of an arm to go on into that: where it does not touch the wall, nothing of it is in there */
const FROM = 0.72;
/** how far into that dome it goes on in its first days already: so there is the colour of its place in it from the start, as much as in a grown one */
const YOUNG = 0.72;
/** how far a maker can have it press out through its pores */
const PRESSES = 0.034;
/** the furthest that all that makes it swell can move it out, together (room.ts) */
const MOST = 0.090;
/** Where it ends in an open mouth it is drawn together in folds, as a sea anemone is that has closed: a smooth round end in a round opening would look out of it like an eye. How many folds, how deep, and how far back they go */
const FOLDED = { many: 7, deep: 0.44, back: 0.36 };
/** how it is flattened underneath, as the trunk is */
const BELLY = 0.80;

/** How its lobes lie: how far one follows on another, how many steps it is from its back to its belly (there is one along the middle of its back and one along its belly, and between them they lie in pairs: so there are never two that look out side by side, as eyes would. Nought is a ring that goes all round; and long folds begin beside the middle), how much each overlaps the next (along, round about), how far they slant back toward the belly, how deep it goes down between them; and how high its fine folds stand, how far apart they are, and whether they run round about it (0) or along it (1) */
interface Way { along: number; round: number; over: [number, number]; slant: number; deep: number; fold: number; every: number; way: number }
const WAYS: Record<Laid, Way> = {
  rooms: { along: 0.118, round: 3, over: [0.76, 0.70], slant: 0, deep: 0.170, fold: 0.0012, every: 0.050, way: 0 },
  mantle: { along: 0.300, round: 4, over: [0.98, 0.80], slant: 0.03, deep: 0.085, fold: 0.0032, every: 0.26, way: 1 },
  waist: { along: 0.118, round: 3, over: [0.92, 0.96], slant: 0.085, deep: 0.080, fold: 0.0016, every: 0.036, way: 0 },
  // (and in a basket it is a sheaf of long cushions, as broad as the rows of its pores are far apart)
  basket: { along: 0.240, round: 4, over: [0.98, 0.86], slant: 0.06, deep: 0.080, fold: 0.0022, every: 0.22, way: 1 },
  shield: { along: 0.074, round: 9, over: [0.96, 0.94], slant: 0.02, deep: 0.070, fold: 0.0012, every: 0.045, way: 0 },
  // (and in a pod it is what one looks for in a pod: grains, row beside row)
  slit: { along: 0.094, round: 5, over: [0.90, 0.88], slant: 0.02, deep: 0.078, fold: 0.0008, every: 0.30, way: 0 },
  ledges: { along: 0.115, round: 0, over: [0.86, 1], slant: 0.05, deep: 0.095, fold: 0.0016, every: 0.040, way: 0 },
};

export function withinOf(g: Grown, net: Net): Tissue {
  const wander = ownWander(g.build!.lot), T = g.trunk!, kind = g.build!.kind, way = WAYS[kind], life = g.build!.by?.life ?? 0, open = kind === 'basket' || kind === 'ledges', flat = kind === 'shield', bunch = kind === 'rooms', near1 = flat ? 0.20 : 1, buds1 = kind === 'rooms' ? 0.05 : kind === 'slit' ? 0.20 : BUDS, into = flat ? 0.05 : (open ? 0.24 : kind === 'rooms' ? INTO2 : INTO) + (life > 0 ? (open ? 0.50 : 0.24) : 0.26) * life, ns = T.length / SLICE, own = g.days.map((d) => (d as { own?: number }).own ?? 0.5), last = g.days.length;
  // --- the trunk, ring by ring: where its middle is, the way it goes, the way to the right and up; how broad and high it is; the day ---
  const run = new Float32Array(ns); for (let i = 1; i < ns; i++) run[i] = run[i - 1] + Math.hypot(T[i * SLICE] - T[i * SLICE - SLICE], T[i * SLICE + 1] - T[i * SLICE - SLICE + 1], T[i * SLICE + 2] - T[i * SLICE - SLICE + 2]);
  const long = run[ns - 1], more = into * (T[(ns - 1) * SLICE + 3] + T[(ns - 1) * SLICE + 4]) / 2, whole = long + more, less = (flat ? 0.4 : into) * (T[3] + T[4]) / 2, rings = Math.max(12, Math.min(RINGS, Math.round((less + whole) / (flat ? 0.4 * RING : RING)))) + 1, C = new Float32Array(rings * 3), A = new Float32Array(rings * 3), E = new Float32Array(rings * 3), N = new Float32Array(rings * 3), W = new Float32Array(rings), H = new Float32Array(rings), S = new Float32Array(rings);
  const slice = (s: number, c: number) => { let i = Math.min(ns - 2, Math.max(0, Math.floor(s / long * (ns - 1)))); while (i > 0 && run[i] > s) i--; while (i < ns - 2 && run[i + 1] < s) i++; return mix(T[i * SLICE + c], T[(i + 1) * SLICE + c], clamp((s - run[i]) / (run[i + 1] - run[i] || 1))); };
  for (let r = 0; r < rings; r++) {
    // (beyond the last slice comes the dome, and before the first one the tip of its tail: there it goes straight on. So there is something of it from the first day)
    const s0 = (S[r] = r / (rings - 1) * (less + whole) - less), s = Math.min(long, Math.max(0, s0)); let l = 0; for (let c = 0; c < 3; c++) { C[r * 3 + c] = (slice(s - 0.02, c) + 2 * slice(s, c) + slice(s + 0.02, c)) / 4; A[r * 3 + c] = !T.faces ? slice(Math.min(long, s + 0.07), c) - slice(Math.max(0, s - 0.07), c) : c === 1 ? Math.sqrt(Math.max(0.01, 1 - slice(s, 6) ** 2 - slice(s, 7) ** 2)) : slice(s, c ? 7 : 6); l += A[r * 3 + c] ** 2; }
    l = Math.sqrt(l) || 1; if (s0 !== s) for (let c = 0; c < 3; c++) C[r * 3 + c] += A[r * 3 + c] / l * (s0 - s); const [ax, ay, az] = [A[r * 3] / l, A[r * 3 + 1] / l, A[r * 3 + 2] / l], k = Math.sqrt(Math.max(1e-9, 1 - ax * ax)), ex = k, ey = -ax * ay / k, ez = -ax * az / k; A.set([ax, ay, az], r * 3); E.set([ex, ey, ez], r * 3); N.set([ey * az - ez * ay, ez * ax - ex * az, ex * ay - ey * ax], r * 3);
    W[r] = slice(s, 3); H[r] = slice(s, 4);
  }
  // (and no broader than the wall that has really grown there: that is looked up, cell by cell. Those of arms and of a mantle stand further out, and do not count)
  {
    const at: number[][] = Array.from({ length: rings }, () => []), cells = net.C.length / 3; for (let i = 0; i < cells; i++) {
      const x = net.C[i * 3], y = net.C[i * 3 + 1], z = net.C[i * 3 + 2]; let r0 = 0, d0 = 9; for (let r = 0; r < rings; r += 4) { const d = Math.hypot(x - C[r * 3], y - C[r * 3 + 1], z - C[r * 3 + 2]) / (T.wound ? 0.02 + (W[r] + H[r]) / 2 : 1); if (d < d0) { d0 = d; r0 = r; } }
      for (let k = 0; k < 40; k++) { const u = (x - C[r0 * 3]) * A[r0 * 3] + (y - C[r0 * 3 + 1]) * A[r0 * 3 + 1] + (z - C[r0 * 3 + 2]) * A[r0 * 3 + 2], q = clamp(r0 + Math.round(u / (less + whole) * (rings - 1)), 0, rings - 1); if (q === r0) break; r0 = q; }
      const q = r0 * 3, dx = x - C[q], dy = y - C[q + 1], dz = z - C[q + 2], u = dx * A[q] + dy * A[q + 1] + dz * A[q + 2]; if (Math.abs(u) > 0.03) continue; const a = (dx * E[q] + dy * E[q + 1] + dz * E[q + 2]) / W[r0], b = (dx * N[q] + dy * N[q + 1] + dz * N[q + 2]) / H[r0]; at[r0].push(Math.hypot(a, b < 0 ? b / BELLY : b));
    }
    const fit = new Float32Array(rings).fill(1); for (let r = 0; r < rings; r++) { const near: number[] = []; for (let q = Math.max(0, r - 4); q <= Math.min(rings - 1, r + 4); q++) near.push(...at[q]); if (near.length > 11) fit[r] = Math.min(1, near.sort((a, b) => a - b)[Math.floor(near.length * 0.10)]); }
    for (let r = 0; r < rings; r++) { let k = 1; for (let q = Math.max(0, r - 3); q <= Math.min(rings - 1, r + 3); q++) k = Math.min(k, fit[q]); W[r] *= k; H[r] *= k; }
  }
  // (a pod is a bud at its living end, and opens behind that: so there a ring is only as broad as the wall is by then)
  const laid = buds(kind) ? Float32Array.from(S, (s) => slice(clamp(s, 0, long), 5)) : null, Wt = laid ? W.slice() : W, Ht = laid ? H.slice() : H, whole1 = laid && Float32Array.from(S, (s, r) => meant(slice(clamp(s, 0, long), 3), last - laid[r]));
  const opens = (t: number) => { if (!laid) return; const now = Math.min(t, last); for (let r = 0; r < rings; r++) { const k = Math.min(1, opened(whole1![r], now - laid[r]) / opened(whole1![r], last - laid[r])); Wt[r] = W[r] * k; Ht[r] = H[r] * k; M[r] = (Wt[r] + Ht[r]) / 2; } };
  // --- its lobes ---
  const rnd = chance(90001 + Math.round(long * 1e4) + 7919 * (g.build!.lot ?? 0)), lobes: { s: number; at: number; ls: number; la: number; high: number; tone: number }[] = [], step = Math.PI / Math.max(1, way.round), beside = way.way ? 0.5 : 0;
  for (let s = -way.along; s < long + way.along; s += way.along) for (let k = 0; k <= (beside ? way.round - 1 : way.round); k++) {
    // (a pair is alike, but for a little; and every other row is set between those of the one before)
    const shift = (rnd() - 0.5) * 0.5, off = (rnd() - 0.5) * 0.5, large = mix(0.80, 1.12, rnd()), high = mix(kind === 'rooms' ? BERRIES : 0.62, 1, rnd()), warm = rnd();
    for (const side of k === 0 && !beside ? [1] : k === way.round ? [1] : [1, -1]) {
      const a = (k + beside + (k === 0 && !beside ? 0.5 : 0.45) * off + (rnd() - 0.5) * 0.16) * step, sat = s + (shift + (k % 2 ? 0.5 : 0) + (rnd() - 0.5) * 0.24 + side * 0.09) * way.along - way.slant * a / Math.PI, day = slice(clamp(sat, 0, long), 5), i = clamp(Math.floor(day), 0, last - 1), so = own.slice(0, i + 1), lo = Math.min(...so), hi = Math.max(...so);
      lobes.push({ s: sat, at: side * a, ls: way.along * way.over[0] * large, la: way.round ? step * way.over[1] * large : 99, high: high * mix(0.9, 1.08, rnd()), tone: 0.08 + 0.52 * clamp(0.5 + (own[i] - (lo + hi) / 2) / Math.max(0.16, hi - lo)) + 0.34 * warm * warm });
    }
  }
  // (into the crown of a basket nothing of it goes: it hangs free in there, a good way off the rim)
  const cords = g.strands.map((s, i) => { let near = 9, ring = 0; for (let r = 0; r < rings; r++) { const d = Math.hypot(C[r * 3] - s.path[0], C[r * 3 + 1] - s.path[1], C[r * 3 + 2] - s.path[2]); if (d < near) { near = d; ring = r; } } return { s, i, ring, root: S[ring], many: s.path.length / 4 }; }).filter((c) => c.many > 9 && !(kind === 'basket' && c.root > long * 0.5)), at0 = rings * ROUND, n = at0 + cords.reduce((k, c) => k + c.many * CORD, 0);
  const up = new Float32Array(n), folds = new Float32Array(n), tone = new Float32Array(n).fill(0.3), lift = new Float32Array(at0), sin = new Float32Array(ROUND), cos = new Float32Array(ROUND); for (let k = 0; k < ROUND; k++) { const a = (k / ROUND) * 2 * Math.PI; sin[k] = Math.sin(a); cos[k] = Math.cos(a); }
  for (let r = 0; r < rings; r++) for (let k = 0; k < ROUND; k++) {
    const v = r * ROUND + k; let a = (k / ROUND) * 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; const b = Math.abs(a), s = S[r], sl = s + way.slant * 0; let sum = 0, all = 0, warm = 0, warmth = 0;
    // (each is a cushion, and the highest that there is at a place is what is seen there; where two meet they go over into one another, but not without a crease)
    for (const l of lobes) { const ds = (sl - l.s - (way.slant * (Math.abs(l.at) - b)) / Math.PI) / l.ls; if (ds > 1 || ds < -1) continue; let da = a - l.at; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI; da /= l.la; const q = 1 - ds * ds - da * da; if (q <= 0) continue; const h = Math.sqrt(q) * l.high, w = Math.exp(h * 15); sum += w; all += w * h; warm += q * q * l.tone; warmth += q * q; }
    up[v] = sum > 0 ? all / sum : 0; tone[v] = warmth > 1e-6 ? warm / warmth : 0.3;
    const x = C[r * 3] + E[r * 3] * sin[k] * W[r] + N[r * 3] * cos[k] * H[r], y = C[r * 3 + 1] + E[r * 3 + 1] * sin[k] * W[r] + N[r * 3 + 1] * cos[k] * H[r], z = C[r * 3 + 2] + E[r * 3 + 2] * sin[k] * W[r] + N[r * 3 + 2] * cos[k] * H[r];
    const drift = 1.7 * (wander(x * 5, y * 5, z * 5, 601) - 0.5), part = wander(x * 9, y * 9, z * 9, 607), p = way.way ? a / way.every + drift : (s + 0.35 * way.slant * b) / way.every + drift; folds[v] = (0.5 + 0.5 * Math.cos(2 * Math.PI * p) - 0.5) * way.fold * 2 * smooth(0.18, 0.62, part) + 0.010 * (wander(x * 13, y * 13, z * 13, 613) - 0.5);
  }
  // (under a wide opening it comes up into that, as a cushion does)
  for (const o of net.gates) if (!o.mouth || kind !== 'slit') { const c = [0, 0, 0]; for (const i of o.cells) for (let q = 0; q < 3; q++) c[q] += net.C[i * 3 + q] / o.cells.length; for (let v = 0; v < at0; v++) { const r = Math.floor(v / ROUND), k = v % ROUND, hh = cos[k] < 0 ? H[r] * BELLY : H[r], d = Math.hypot(C[r * 3] + E[r * 3] * sin[k] * W[r] + N[r * 3] * cos[k] * hh - c[0], C[r * 3 + 1] + E[r * 3 + 1] * sin[k] * W[r] + N[r * 3 + 1] * cos[k] * hh - c[1], C[r * 3 + 2] + E[r * 3 + 2] * sin[k] * W[r] + N[r * 3 + 2] * cos[k] * hh - c[2]) / (1.7 * o.wide); if (d < 1) lift[v] = Math.max(lift[v], smooth(1, 0.1, d)); } }
  const shy = new Uint8Array(at0);
  // (a cord is as uneven as the rest of it: here a little higher and there a little lower, and of more than one colour)
  { let o = at0; for (const { s, many } of cords) { const P = s.path; for (let r = 0; r < many; r++) for (let k = 0; k < CORD; k++) { const a = r * 4, g2 = (k / CORD) * 2 * Math.PI, x = P[a] + 0.030 * Math.cos(g2), y = P[a + 1] + 0.030 * Math.sin(g2), z = P[a + 2] + 0.022 * Math.sin(g2 + 1), v = o + r * CORD + k; up[v] = smooth(0.22, 0.74, wander(x * 24, y * 24, z * 24, 619)); tone[v] = 0.10 + 0.62 * wander(x * 9, y * 9, z * 9, 621); } o += many * CORD; } }

  // --- its faces ---
  const quads: number[] = []; for (let r = 0; r + 1 < rings; r++) for (let k = 0; k < ROUND; k++) { const a = r * ROUND + k, b = r * ROUND + (k + 1) % ROUND; quads.push(a, b, b + ROUND, a + ROUND); }
  { let o = at0; for (const c of cords) { for (let r = 0; r + 1 < c.many; r++) for (let k = 0; k < CORD; k++) { const a = o + r * CORD + k, b = o + r * CORD + (k + 1) % CORD; quads.push(a, b, b + CORD, a + CORD); } o += c.many * CORD; } }
  const faces = Int32Array.from(quads), index = new Uint32Array(faces.length / 4 * 6); for (let q = 0, i = 0; q < faces.length; q += 4) { const [a, b, c, d] = [faces[q], faces[q + 1], faces[q + 2], faces[q + 3]]; index[i++] = a; index[i++] = b; index[i++] = c; index[i++] = a; index[i++] = c; index[i++] = d; }

  /**
   * How much of the trunk it fills, ring by ring, from one place along it to another. Whatever is soft and under pressure is round: it is as
   * broad as all the balls together that fit in there, one beside another. So it ends round, and goes over softly into a room that opens all at once
   */
  const M = Float32Array.from(W, (w, r) => (w + H[r]) / 2), ball = new Float32Array(rings), fill = new Float32Array(rings), gap1 = (less + whole) / (rings - 1), many1 = Math.ceil(Math.max(...M) / gap1) + 1;
  const fills = (from: number, end: number): number => {
    // (a shield is far broader than it is high: what lives under it lies flat, and is as broad as that)
    if (flat) { for (let r = 0; r < rings; r++) { const s = S[r]; fill[r] = s <= from || s >= end ? 0 : M[r] * Math.sqrt(1 - Math.max(0, 1 - (s - from) / Math.max(0.01, less)) ** 2); } return Math.min(0.045, 0.5 * (end - from)); }
    let last = from; fill.fill(0); for (let r = 0; r < rings; r++) { const s = S[r]; if (s <= from || s >= end) { ball[r] = 0; continue; } let q = M[r]; for (let k = 1; k <= many1 && k * gap1 < q; k++) { const a = r - k, b = r + k; if (a >= 0) q = Math.min(q, Math.hypot(M[a], k * gap1)); if (b < rings) q = Math.min(q, Math.hypot(M[b], k * gap1)); } ball[r] = Math.min(q, end - s, s - from); if (end - s >= ball[r] + 1e-6) last = s; }
    for (let r = 0; r < rings; r++) for (let k = 0, q = ball[r]; k * gap1 < q; k++) { const v = Math.sqrt(q * q - (k * gap1) ** 2); if (r - k >= 0) fill[r - k] = Math.max(fill[r - k], v); if (r + k < rings) fill[r + k] = Math.max(fill[r + k], v); }
    return end - last;
  };
  /** how far along the trunk goes by a day */
  const front = (t: number) => { let a = 0, b = ns - 1; if (T[b * SLICE + 5] <= t) return long; while (b - a > 1) { const m = (a + b) >> 1; if (T[m * SLICE + 5] <= t) a = m; else b = m; } return mix(run[a], run[b], clamp((t - T[a * SLICE + 5]) / (T[b * SLICE + 5] - T[a * SLICE + 5] || 1))); };
  const kept = g.moments, place = ({ day: t }: { day: number }, { pos, nor, kind }: { pos: Float32Array; nor: Float32Array; kind: Float32Array }) => {
    // (it ends in a dome a little way behind the living end; and once that has come to rest it goes on for a while, and fills more of it)
    const here = new Float32Array(3), mid = (s: number, o: Float32Array) => { const f = clamp((s + less) / (less + whole)) * (rings - 1), i = Math.min(rings - 2, Math.floor(f)); for (let c = 0; c < 3; c++) o[c] = mix(C[i * 3 + c], C[i * 3 + 3 + c], f - i); return Math.min(rings - 1, Math.round(f)); };
    opens(t); const to = front(t), at = mid(to, here), end = Math.min(whole, Math.max(0.055, to - LAGS * near1 * smooth(0, 5, t) + into * 0.5 * (Wt[at] + Ht[at]) * mix(YOUNG, 1, smooth(1.5, 7, t)))), from = -less;
    const cap = Math.max(0.012, fills(from, end));
    for (let r = 0; r < rings; r++) {
      // (at its end the rings close in as they do on a dome, ever nearer to one another: evenly spaced they would leave it blunt)
      let s = clamp(S[r], from, end), w = Wt[r], h = Ht[r], wide = fill[r], cx = C[r * 3], cy = C[r * 3 + 1], cz = C[r * 3 + 2]; const off = S[r] !== s, q = r * 3, round = off ? 0 : clamp((s - (end - cap)) / cap); if (round > 0) { const a = round * Math.PI / 2; s = end - cap * (1 - Math.sin(a)); mid(s, here); [cx, cy, cz] = here; const f = clamp((s + less) / (less + whole)) * (rings - 1), i = Math.min(rings - 2, Math.floor(f)); w = mix(Wt[i], Wt[i + 1], f - i); h = mix(Ht[i], Ht[i + 1], f - i); wide = (flat ? (w + h) / 2 : cap) * Math.cos(a); }
      const dome = off ? 0 : Math.min(1, 2 * wide / (w + h)), gone = end - s, full = mix(0.88, 1, smooth(0, SWELLS * near1, gone)), bud = smooth(0.02 * near1, buds1 * near1, gone), drawn = open && !off ? FOLDED.deep * smooth(FOLDED.back, 0.02, gone) : 0, small = Math.min(w, h), gap = Math.min(NEAR, 0.36 * small) * 2 ** -Math.max(0, life) + 0.42 * small * Math.max(0, -life), deep = Math.min(way.deep, (bunch ? 0.72 : 0.46) * small) * (1 + 0.35 * Math.min(0, life) - 0.45 * Math.max(0, life));
      if (bunch && !off) { const f = 7.3 * s + 2.4 * Math.sin(2.1 * s) + 11 * (g.build!.lot ?? 0), far = HANGS * (w + h) / 2 * dome, x = Math.sin(f) * far, y = Math.cos(f) * far; cx += E[q] * x + N[q] * y; cy += E[q + 1] * x + N[q + 1] * y; cz += E[q + 2] * x + N[q + 2] * y; }
      if (off) mid(s, here);
      for (let k = 0; k < ROUND; k++) {
        const v = r * ROUND + k, o = v * 3, i = v * 4; if (off) { pos[o] = here[0]; pos[o + 1] = here[1]; pos[o + 2] = here[2]; kind[i] = 0.5; kind[i + 1] = 0.4; kind[i + 2] = 2 * shy[v]; kind[i + 3] = tone[v]; continue; }
        const x = sin[k] * w, y = cos[k] * (cos[k] < 0 ? h * BELLY : h), R = Math.sqrt(x * x + y * y), here1 = gone < POLE && !open && !flat ? mix((bunch ? 0.05 : 0.42) + (bunch ? 1.05 : 0.62) * wander((cx + (E[q] * x + N[q] * y) * dome) * 8, (cy + (E[q + 1] * x + N[q + 1] * y) * dome) * 8, (cz + (E[q + 2] * x + N[q + 2] * y) * dome) * 8, 631), up[v], smooth(0.03, POLE, gone)) : up[v], low = deep * (1 - here1) * bud * (1 - 0.9 * lift[v]), g0 = gap * (1 - 0.45 * lift[v]), d = g0 + low - (folds[v] * bud), f = Math.max(0.36, 1 - d / R) * full * dome * (bunch ? 1 - HANGS : 1) * (drawn ? 1 - drawn * (0.5 - 0.5 * Math.cos(FOLDED.many * (k / ROUND) * 2 * Math.PI + 5 * s + 1.4 * Math.sin(3 * (k / ROUND) * 2 * Math.PI + 1))) ** 1.5 : 1);
        pos[o] = cx + (E[q] * x + N[q] * y) * f; pos[o + 1] = cy + (E[q + 1] * x + N[q + 1] * y) * f; pos[o + 2] = cz + (E[q + 2] * x + N[q + 2] * y) * f;
        kind[i] = mix(mix(0.55, clamp(smooth(0.30, 0.86, here1) * 0.92 + folds[v] / Math.max(0.002, way.fold) * 0.10), Math.max(0.25, bud)), 0.80, 0.94 * lift[v]); kind[i + 1] = 1 - 0.8 * smooth(0.010, 0.160, R * (1 - f)); kind[i + 2] = 2 * shy[v]; kind[i + 3] = tone[v];
      }
    }
    // --- the cords in its arms ---
    let o0 = at0, w = 0; while (w < kept.length - 2 && kept[w + 1].day <= t) w++; const u = clamp((t - kept[w].day) / (kept[w + 1].day - kept[w].day)); for (const { s, i: which, ring, root, many } of cords) {
      const P = s.path; let laid = 0; while (laid < many && s.laid[laid] <= t) laid++; const skin = mix(kept[w].ends[which]?.at ?? 7, kept[w + 1].ends[which]?.at ?? 7, u), whole = many - 1, tip = clamp(Math.min(laid - 1, skin - 4), 0, whole) * smooth(0, 3, t - s.laid[0]) * smooth(0.12, 0.30, end - root) * smooth(FROM, 1, fill[ring] / M[ring]); let px = 0, py = 0, pz = 1;
      for (let r = 0; r < many; r++) {
        const f = Math.min(r, tip), a = Math.min(many - 2, Math.floor(f)), m = f - a, b = Math.min(many - 1, a + 1), q = Math.max(0, a - 1), z1 = Math.min(many - 1, b + 1); let dx = P[z1 * 4] - P[q * 4], dy = P[z1 * 4 + 1] - P[q * 4 + 1], dz = P[z1 * 4 + 2] - P[q * 4 + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        // (a way across it that turns as little as it can from ring to ring)
        let k0 = px * dx + py * dy + pz * dz; let ax = px - dx * k0, ay = py - dy * k0, az = pz - dz * k0, la = Math.hypot(ax, ay, az); if (la < 0.05) { [ax, ay, az] = Math.abs(dx) < 0.8 ? [1 - dx * dx, -dx * dy, -dx * dz] : [-dx * dy, 1 - dy * dy, -dy * dz]; la = Math.hypot(ax, ay, az); } ax /= la; ay /= la; az /= la; px = ax; py = ay; pz = az; const bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax;
        const R = mix(P[a * 4 + 3], P[b * 4 + 3], m), left = tip - r, dome = left <= 0 ? 0 : Math.min(1, Math.sqrt(1 - Math.max(0, 1 - left / 5) ** 2)) * mix(0.35, 1, smooth(0, 22, left)), swell = 0.74 + 0.42 * wander(P[a * 4] * 11, P[a * 4 + 1] * 11, P[a * 4 + 2] * 11, 617), rr = Math.min(0.56 * R * (1 + 0.5 * Math.exp(-(((r - 7) / 7) ** 2))), Math.max(0.0015, R - 0.012)) * swell * mix(1, 0.62, smooth(0.3, 1, r / whole)) * dome;
        for (let k = 0; k < CORD; k++) { const g2 = (k / CORD) * 2 * Math.PI, v = o0 + r * CORD + k, o = v * 3, high = rr * (0.80 + 0.26 * up[v]), cs = Math.cos(g2) * high, sn = Math.sin(g2) * high; for (let c = 0; c < 3; c++) pos[o + c] = mix(P[a * 4 + c], P[b * 4 + c], m) + (c === 0 ? ax : c === 1 ? ay : az) * cs + (c === 0 ? bx : c === 1 ? by : bz) * sn; const i = v * 4; kind[i] = 0.42 + 0.48 * up[v]; kind[i + 1] = 0.9; kind[i + 2] = 0.55 * smooth(3, 12, r) + 2 * 13; kind[i + 3] = tone[v]; }
      } o0 += many * CORD;
    }
    normals(pos, faces, nor, 4);
    // (where a maker has given it more life than its days did, it presses out through the pores)
    if (life > 0) { for (let v = 0; v < at0; v++) { const much = PRESSES * Math.min(1.2, life) * (1 - shy[v] / 15); for (let c = 0; c < 3; c++) pos[v * 3 + c] += nor[v * 3 + c] * much; } normals(pos, faces, nor, 4); }
  };
  // How far it can come out at a place when it swells: under the middle of an open pore about as far as that is wide, and under a rib not quite as far as to the bone.
  // So it stands out through the pores, as a cushion does, and never through the bone. It is looked up once, for it as it lies in the end.
  // (A rib lies half way between the middles of two pores. Those that are one wide opening have none between them)
  {
    const rest = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), kind: new Float32Array(n * 4) }, P = rest.pos, Q = net.C, U = net.Cn; place({ day: last }, rest);
    const size = 0.09, near = new Map<number, number[]>(), cells = Q.length / 3, box = (v: number) => Math.floor(v / size) + 512, key = (x: number, y: number, z: number) => x + 1024 * (y + 1024 * z), open = new Set<number>(net.gates.flatMap((o) => [...o.cells])); for (let i = 0; i < cells; i++) { const k = key(box(Q[i * 3]), box(Q[i * 3 + 1]), box(Q[i * 3 + 2])), l = near.get(k); if (l) l.push(i); else near.set(k, [i]); }
    for (let v = 0; v < at0; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], bx = box(x), by = box(y), bz = box(z), all: number[] = [], far: number[] = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const i of near.get(key(bx + a, by + b, bz + c)) ?? []) { all.push(i); far.push((Q[i * 3] - x) ** 2 + (Q[i * 3 + 1] - y) ** 2 + (Q[i * 3 + 2] - z) ** 2); }
      let i = -1, d = 9; far.forEach((q, k) => { if (q < d) { d = q; i = all[k]; } }); if (i < 0) continue; let free = 1; far.forEach((q, k) => { const o = all[k]; if (o === i || net.one[o] === net.one[i]) return; const apart = Math.hypot(Q[i * 3] - Q[o * 3], Q[i * 3 + 1] - Q[o * 3 + 1], Q[i * 3 + 2] - Q[o * 3 + 2]); free = Math.min(free, (q - d) / (apart * apart)); });
      const off = (Q[i * 3] - x) * U[i * 3] + (Q[i * 3 + 1] - y) * U[i * 3 + 1] + (Q[i * 3 + 2] - z) * U[i * 3 + 2], through = smooth(0.10, 0.80, free) * (open.has(i) ? 1 : net.shut[i] ? 0 : 1 - smooth(0.4, 0.8, net.fill[i])); shy[v] = Math.round(15 * (1 - clamp((0.85 * Math.max(0, off - 0.008) + 1.1 * net.bore[i] * through) / MOST)));
    }
  }
  return { corners: n, index, steps: 1, step: (_, p, to) => place(p, to), place };
}
