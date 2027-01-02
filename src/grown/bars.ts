// Bone that is not a net: bars that part and run together again, ribs and thorns, as one smooth surface.
//
// It is given as strands, each a row of places with how thick it is there and on which day that was laid. Where two of them come near each
// other they flow into one, as bone does and as a river does with its arms. What is wanted is the surface that lies round all of them. It is
// looked for in a grid of small cubes, and there is one corner of it to each piece of it in a cube (not one to a cube: so no two parts of it
// ever hang together at a mere point, and it is closed and can be printed). Each corner knows which place of which strand it belongs to, and comes away
// from that as the strand gets thicker. Nothing of it ever moves sideways. And while the body grows each strand has a closed skin of its own over that surface (sleeves.ts):
// what is seen of a young one is that, and the smooth surface comes up out of it when all is there that it is to go over. So an end that grows is one round point, and has no torn edge.

import { clamp, smooth } from './sim.ts';
import { sleevesOf } from './sleeves.ts';

export interface Strands { /** x, y, z, how thick, and the day, place after place */ at: Float32Array; /** and what each of these places comes out of when it is young: the middle of the bar that it is a strand of (x, y, z), if that is not the place itself */ axis?: Float32Array; /** how much of it is glass, and not milk (nothing, if it is not said) */ clear?: number; /** it lies so close among others that it need not be asked where it is, if it is said of the whole where that is (`hull`, raw.ts) */ close?: boolean; /** it does not have to wait for any other: where it begins it stands in the bone of another body (knit.ts) */ alone?: boolean }
export interface Hollow { at: [number, number, number]; r: number; day: number }
export interface Bars {
  corners: number; /** four corners to each of its faces */ quads: Uint32Array;
  P: Float32Array; /** the place that a corner belongs to, and what that comes out of */ C: Float32Array; A: Float32Array; /** a neighbour of it that was there before it: where it lies as long as it is not there itself */ from: Int32Array; /** all corners, one after another as they were laid */ order: Uint32Array; N: Float32Array; day: Float32Array; /** how thick it is there, and how clear */ broad: Float32Array; clear: Float32Array;
  /** and, on a wall that lies where it will from the first (stood): 1 for each corner that does so, and nothing for one of what goes out from it later */ fixed?: Uint8Array;
  /** and, on bars that grow: where each corner lies inside the skins that those have for themselves (x, y, z), and from which day on it comes up out of them to its place (NEVER: it is none of the smooth surface). And those skins, and
   *  from which day on each corner of them goes back into the middle of its bar */ hid?: Float32Array; sleeves?: Bars; gone?: Float32Array; /** (and, of each face, whether it closes a web between two bars that never touch: nothing, or by how much of their thickness they are apart there) */ seams?: Float32Array;
  /** and, where there is an opening in it that comes later than its wall: how far the midst of its rim has to go to be shut (x, y, z); how far the lip stands out there where it lies then (x, y, z), how many days that takes, and from which day on; from which day until which it opens (none, if that ends at nothing); and how far out of the midst of the wall, and which way, each corner lies as long as it is shut (x, y, z) */ shut?: Float32Array; opens?: Float32Array; face?: Float32Array; /** (and what it is as long as it is shut: part of the floor of an opening, 1, or the foot of a thorn that has not risen, -1) */ folds?: Int8Array;
  /** and, where its edge is a soft lip as long as it is new: how far that stands beyond where it sets (x, y, z), how many days it takes to draw in to there, and from which day on */ lip?: Float32Array;
  /** and, where what is at a corner is drawn before that is laid, from which day on: a thorn that has not set out yet is a low knob on the wall, and no hole in it */ seen?: Float32Array;
  /** and, on a wall whose edge goes on evenly along it: which way round its middle each corner lies (as a part of one round; less than nothing, where it is none of that wall), on which day that edge comes to it, and how far out of the midst of the wall it lies there; where the edge is each day; and where each corner lies when that comes to it (x, y, z), and which way is out there, as far as it is to go (x, y, z) */ way?: Float32Array; edge?: Edge; rest?: Float32Array;
  /** and, of what is a crystal, how many steps out from its middle: there are lines on it. (Less than nothing, where it is none) */ lines?: Float32Array;
  /** and, of what stands on a wall: which corner of that it goes along with, as long as that is not yet where it will be. (Less than nothing, where there is none) */ rides?: Int32Array;
}

/** Where a wall that goes on evenly has its edge while it is laid, day after day: by the waves that this makes once round (the midst of it first, and then of each wave x, y, z of its one half and of its other). And it is no open
 * one. All that is still to come lies before it as a film, as on a bubble that is blown: how high that stands in its middle, and which way (x, y, z); and so many days of what is to come lie between its edge and there. What has
 * been laid is as smooth as the film is at first, and comes to be what it is in so many days */
export interface Edge { days: number; step: number; waves: number; at: Float32Array; high: Float32Array; ahead: number; settles: number; /** and the day on which the last of it is laid. Then the film closes over all that is still to come, however little that is: else it ends flat, once that is less than it goes over */ until?: number }
/** over how many days of what is still to come the film goes on a day */
export const aheadOn = (e: Edge, day: number): number => (e.until === undefined ? e.ahead : Math.max(0.15, Math.min(e.ahead, e.until - day)));
/** the same for one day: what `onEdge` asks for */
export function edgeOn(e: Edge, day: number): { at: Float64Array; high: number[] } {
  const y = Math.max(0, Math.min(e.days - 1.001, day / e.step)), j = Math.floor(y), v = y - j, n = 3 + e.waves * 6, at = new Float64Array(n); for (let k = 0; k < n; k++) at[k] = e.at[j * n + k] * (1 - v) + e.at[(j + 1) * n + k] * v;
  return { at, high: [0, 1, 2].map((c) => e.high[j * 3 + c] * (1 - v) + e.high[(j + 1) * 3 + c] * v) };
}
/** It is never gone up to its very middle, only so far: there it is closed by the faces of what comes last. Did all that is still to come lie in one single point, it would face no way there, and no light could be worked out for it */
export const TIP = 0.985;
/** The place on that film that lies a way round, and so far from the edge to its middle (from nothing to one): the finer a wave of the edge is, the sooner it is gone there. And which way is out of it */
export function onEdge({ at, high }: ReturnType<typeof edgeOn>, way: number, far: number, to: number[] | Float32Array, out: number[]): void {
  const c = Math.cos(far * Math.PI / 2), s = Math.sin(far * Math.PI / 2), ca = Math.cos(way * 2 * Math.PI), sa = Math.sin(way * 2 * Math.PI); let x = 0, y = 0, z = 0, p = 1, ck = 1, sk = 0;
  for (let k = 3; k < at.length; k += 6) { p *= c; if (p < 1e-3) break; const q = ck * ca - sk * sa; sk = (sk * ca + ck * sa); ck = q; const u = p * ck, w = p * sk; x += u * at[k] + w * at[k + 3]; y += u * at[k + 1] + w * at[k + 4]; z += u * at[k + 2] + w * at[k + 5]; }
  const h = Math.hypot(high[0], high[1], high[2]) || 1e-9, r = Math.sqrt(x * x + y * y + z * z) || 1e-9, wide = r / Math.max(c, 0.05), a = c * h / r, b = s * wide / h; out[0] = x * a + high[0] * b; out[1] = y * a + high[1] * b; out[2] = z * a + high[2] * b;
  const l = Math.hypot(out[0], out[1], out[2]) || 1e-9; for (let q = 0; q < 3; q++) out[q] /= l; to[0] = at[0] + x + high[0] * s; to[1] = at[1] + y + high[1] * s; to[2] = at[2] + z + high[2] * s;
}

/** which of the twelve edges of a cube that are cut belong together: by the cube's eight corners (inside or not), and how many pieces that makes */
const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const FACES: number[][] = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
const PIECES = (() => {
  const name = new Map<string, number>(); EDGES.forEach(([a, b], i) => { name.set(`${a},${b}`, i); name.set(`${b},${a}`, i); }); const of = new Int8Array(256 * 12).fill(-1), many = new Uint8Array(256);
  for (let c = 0; c < 256; c++) {
    const on = (v: number) => (c >> v) & 1, up = Array.from({ length: 12 }, (_, i) => i), root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i]))), cut = EDGES.map(([a, b]) => on(a) !== on(b));
    for (const f of FACES) {
      const e = [0, 1, 2, 3].map((k) => name.get(`${f[k]},${f[(k + 1) % 4]}`)!), is = e.filter((i) => cut[i]); if (is.length === 2) up[root(is[0])] = root(is[1]);
      // (where a face is cut four times, each of the two corners that lie inside is cut off by itself: whichever cube it is seen from)
      else if (is.length === 4) for (let k = 0; k < 4; k++) if (on(f[k])) up[root(e[(k + 3) % 4])] = root(e[k]);
    }
    const seen = new Map<number, number>(); for (let i = 0; i < 12; i++) if (cut[i]) { const r = root(i); if (!seen.has(r)) seen.set(r, seen.size); of[c * 12 + i] = seen.get(r)!; } many[c] = seen.size;
  }
  return { of, many };
})();

/** the four edges of each of its faces; and which face a cube shares with the next one in x, in y and in z: as its own, and as that of the other */
const ROUND = FACES.map((f) => [0, 1, 2, 3].map((k) => EDGES.findIndex(([a, b]) => (a === f[k] && b === f[(k + 1) % 4]) || (b === f[k] && a === f[(k + 1) % 4])))), SHARED: [number, number][] = [[5, 4], [3, 2], [1, 0]];

/** How much of its thickness a bar has so many days after it was laid: it comes with a round end; or as a hair (`hair`), that gets wide only later. And after how many days it has so much of it */
export const full = (age: number, takes: number, hair = false): number => (age <= 0 ? 0 : hair ? 1 - Math.exp(-((age / takes) ** HAIR)) : Math.sqrt(1 - Math.exp(-age / takes)));
export const sinceFull = (much: number, takes: number, hair = false): number => (hair ? takes * (-Math.log(1 - much)) ** (1 / HAIR) : -takes * Math.log(1 - much * much));
const HAIR = 1.6;

/** How much two bars flow into one another at a place, by how alike the ways are on which each of them would be left there (one: the same way). They do where they part and where they cross, as the crook of a fork is filled. But where one of them lies in the other it is that one bar still, and no thicker for it: or it would have a knob wherever some of them end together */
const crook = (alike: number) => Math.min(1, (Math.max(0, 1 - alike) / 0.15) ** 0.6);

/** (`asOne`: where two of them lie in one another they are one bar, and not a thicker one. `takes`: in how many days they get thick, if they are to be seen growing; `fine`: they are drawn just as they come out here, and not rounded once more; `hair`: they are as fine as that for some days first) */
export function barsOf(all: Strands[], hollows: Hollow[] = [], cube = 0.0125, flow = 0.014, asOne = false, takes = 0, fine = false, hair = false): Bars {
  // --- every piece of a strand, from one place to the next ---
  const seg: number[] = [], axes: number[] = [], of: number[] = [], lo = [9, 9, 9], hi = [-9, -9, -9]; let most = 0;
  all.forEach((s, i) => { const a = s.at, n = a.length / 5; for (let k = 0; k < n; k++) { for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], a[k * 5 + c] - a[k * 5 + 3]); hi[c] = Math.max(hi[c], a[k * 5 + c] + a[k * 5 + 3]); } most = Math.max(most, a[k * 5 + 3]); if (k + 1 < n) { seg.push(...a.subarray(k * 5, k * 5 + 10)); of.push(i); if (s.axis) axes.push(...s.axis.subarray(k * 3, k * 3 + 6)); else axes.push(a[k * 5], a[k * 5 + 1], a[k * 5 + 2], a[k * 5 + 5], a[k * 5 + 6], a[k * 5 + 7]); } } });
  // (finer than a cube the grid could not hold it: there it is found stouter, and then drawn in to what it is)
  const S = Float64Array.from(seg), ns = of.length, least = 0.95 * cube, thin = new Float64Array(ns * 2); for (let k = 0; k < ns; k++) for (const [e, q] of [[0, 3], [1, 8]]) { const r = S[k * 10 + q]; S[k * 10 + q] = Math.max(r, least); thin[k * 2 + e] = r / Math.max(r, least); }
  const pad = flow * 4 + cube * 2, o = lo.map((v) => v - pad - cube), size = hi.map((v, c) => Math.ceil((v + pad + cube - o[c]) / cube) + 1), [nx, ny, nz] = size, total = nx * ny * nz, sum = new Float32Array(total), near = new Float32Array(total).fill(9), touched: number[] = [], /** (at first the way to the nearest of them) */ F = new Float32Array(total).fill(9);
  /** how far a place is from a piece of a strand: less than nothing inside of it */
  const off = (k: number, x: number, y: number, z: number): number => { const q = k * 10, ax = S[q], ay = S[q + 1], az = S[q + 2], ex = S[q + 5] - ax, ey = S[q + 6] - ay, ez = S[q + 7] - az, l = ex * ex + ey * ey + ez * ez || 1e-12; let t = ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - ex * t, dy = y - ay - ey * t, dz = z - az - ez * t; at = t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (S[q + 3] + (S[q + 8] - S[q + 3]) * t); }; let at = 0;
  const K = 1 / flow, reach = flow * 4 + cube; for (let k = 0; k < ns; k++) {
    const q = k * 10, r = Math.max(S[q + 3], S[q + 8]) + reach, a = [0, 1, 2].map((c) => Math.max(0, Math.floor((Math.min(S[q + c], S[q + 5 + c]) - r - o[c]) / cube))), b = [0, 1, 2].map((c) => Math.min(size[c] - 1, Math.ceil((Math.max(S[q + c], S[q + 5 + c]) + r - o[c]) / cube)));
    // (in each row only as far to either side as a ball reaches that holds all of the piece)
    const mx = (S[q] + S[q + 5]) / 2, my = (S[q + 1] + S[q + 6]) / 2, mz = (S[q + 2] + S[q + 7]) / 2, ball = (r + 1e-6 + Math.hypot(S[q + 5] - S[q], S[q + 6] - S[q + 1], S[q + 7] - S[q + 2]) / 2) ** 2;
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) { const dy = o[1] + y * cube - my, dz = o[2] + z * cube - mz, w2 = ball - dy * dy - dz * dz; if (w2 <= 0) continue; const w = Math.sqrt(w2), x0 = Math.max(a[0], Math.ceil((mx - w - o[0]) / cube)), x1 = Math.min(b[0], Math.floor((mx + w - o[0]) / cube)); let i = (z * ny + y) * nx + x0; for (let x = x0; x <= x1; x++, i++) { const d = off(k, o[0] + x * cube, o[1] + y * cube, o[2] + z * cube); if (d > reach) continue; if (near[i] === 9) touched.push(i); if (d < near[i]) near[i] = d; } }
    if (k + 1 === ns || of[k + 1] !== of[k]) { for (const i of touched) { sum[i] += Math.exp(-Math.max(near[i], -40 * flow) * K); if (near[i] < F[i]) F[i] = near[i]; near[i] = 9; } touched.length = 0; }
  }
  // --- which of its pieces are near a place ---
  const wide = Math.max(0.05, most), box = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor((x - o[0]) / wide) * 512 + Math.floor((y - o[1]) / wide)) * 512 + Math.floor((z - o[2]) / wide);
  for (let k = 0; k < ns; k++) { const q = k * 10, r = Math.max(S[q + 3], S[q + 8]) + reach, a = [0, 1, 2].map((c) => Math.floor((Math.min(S[q + c], S[q + 5 + c]) - r - o[c]) / wide)), b = [0, 1, 2].map((c) => Math.floor((Math.max(S[q + c], S[q + 5 + c]) + r - o[c]) / wide)); for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const w = (x * 512 + y) * 512 + z, l = box.get(w); if (l) l.push(k); else box.set(w, [k]); } }
  // (inside where that comes to more than one)
  const holes = hollows.map((h) => [...h.at, h.r]), value = (i: number) => (sum[i] > 0 ? -flow * Math.log(sum[i]) : 9), best = new Float64Array(all.length), which = new Int32Array(all.length), part = new Float64Array(all.length), here = new Int32Array(all.length), soon = new Float64Array(all.length), seen = new Int32Array(all.length), mine = new Int32Array(ns); let asked = 0;
  /** which bars are near a place, and how near: of each of them only the nearest piece counts */ const about = (x: number, y: number, z: number, list: ArrayLike<number>, few: number): number => { let n = 0; asked++; for (let e = 0; e < few; e++) { const k = list[e], d = off(k, x, y, z), i = of[k]; if (d > reach) continue; if (seen[i] !== asked) { seen[i] = asked; here[n++] = i; best[i] = 9; } if (d < best[i]) { best[i] = d; which[i] = k; part[i] = at; } } return n; };
  const carried = new Uint8Array(all.length); /** where a bar comes out of another one, by the place at which it begins: the middle of that one (x, y, z), how thick that is there, and from which day on it goes from there to its own beginning */ const roots = new Map<number, number[]>(); if (takes) waited();
  /** No bar goes on faster than that can be followed. And none begins where there is nothing yet: it waits until what it comes out of is so thick that it stands in it, or for a day, if it begins at its skin or beside it. (It is gone through as water would rise over them, from what was laid first: always on to
   *  the place that comes next in time of all that can be reached. What was laid at the very first begins by itself, and so does what nothing leads to) */
  function waited() {
    const own: number[] = [], where: number[] = [], base = new Int32Array(ns), of_: number[] = [], thick: number[] = [], next: [number, number][][] = []; let n = 0; const place = (o: number, i: number) => { own.push(S[o + 4]); where.push(S[o], S[o + 1], S[o + 2]); thick.push(S[o + 3]); of_.push(i); next.push([]); n++; };
    for (let k = 0; k < ns; k++) { const q = k * 10; if (!k || of[k] !== of[k - 1]) place(q, of[k]); base[k] = n - 1; place(q + 5, of[k]); const d = Math.hypot(S[q + 5] - S[q], S[q + 6] - S[q + 1], S[q + 7] - S[q + 2]) / FASTEST; next[n - 2].push([n - 1, d]); next[n - 1].push([n - 2, d]); }
    const holds = (far: number, r: number) => Math.min(1, sinceFull(Math.min(0.99, far / r / 0.85), takes, hair)); for (let p = 0; p < n; p++) { const x = where[p * 3], y = where[p * 3 + 1], z = where[p * 3 + 2], l = box.get(key(x, y, z)); if (!l) continue; const m = about(x, y, z, l, l.length); for (let h = 0; h < m; h++) { const i = here[h]; if (i === of_[p] || best[i] > thick[p]) continue; const q = which[i] * 10, r = S[q + 3] + (S[q + 8] - S[q + 3]) * part[i], to = base[which[i]] + (part[i] > 0.5 ? 1 : 0); next[to].push([p, holds(best[i] + r, r)]); next[p].push([to, holds(best[i] + r, thick[p])]); } }
    const day = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), heap: [number, number][] = [], put = (d: number, v: number) => { let i = heap.length; heap.push([d, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, take = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
    const least = own.map((_, i) => i).sort((a, b) => own[a] - own[b]), alone = Math.min(FIRST, own[least[0]] + EARLY); for (let a = 0; a < n; ) { let b = a, m = a; while (b < n && of_[b] === of_[a]) { if (own[b] < own[m]) m = b; b++; } if (own[m] <= alone || all[of_[a]].alone) { day[m] = own[m]; put(day[m], m); } a = b; }
    for (let e = 0; ; ) { while (heap.length) { const [d, v] = take(); if (done[v] || d > day[v]) continue; done[v] = 1; for (const [w, far] of next[v]) { const t = Math.max(own[w], d + far); if (!done[w] && t < day[w]) { day[w] = t; from[w] = v; put(t, w); } } } while (e < n && done[least[e]]) e++; if (e >= n) break; day[least[e]] = own[least[e]]; put(day[least[e]], least[e]); }
    for (let k = 0; k < ns; k++) { S[k * 10 + 4] = day[base[k]]; S[k * 10 + 9] = day[base[k] + 1]; }
    // (and what comes out of a bar that is still on its way from its middle to its own place goes along with it)
    const seg = (p: number) => { const k = p - of_[p] - 1; return k >= 0 && of[k] === of_[p] ? [k, 1] : [k + 1, 0]; }, lies = (p: number, c: number) => { const [k, e] = seg(p); return axes[k * 6 + e * 3 + c] - S[k * 10 + e * 5 + c]; };
    for (const p of own.map((_, p) => p).sort((a, b) => day[a] - day[b])) { const a = from[p], i = of_[p]; if (a < 0 || of_[a] === i || all[i].axis || (p > 0 && of_[p - 1] === i && day[p - 1] < day[p]) || (p + 1 < n && of_[p + 1] === i && day[p + 1] < day[p])) continue; const by = [0, 1, 2].map((c) => lies(a, c)); if (Math.hypot(by[0], by[1], by[2]) < 0.002) continue; for (let k = seg(p)[0], b = k; ; ) { while (k > 0 && of[k - 1] === i) k--; for (b = k; b < ns && of[b] === i; b++) for (const e of [0, 1]) { const w = Math.exp(-Math.max(0, S[b * 10 + 4 + e * 5] - day[a]) / UNFOLDS); for (let c = 0; c < 3; c++) axes[b * 6 + e * 3 + c] = S[b * 10 + e * 5 + c] + by[c] * w; } carried[i] = 1; break; } }
    for (let p = 0; p < n; p++) { const a = from[p]; if (a < 0 || of_[a] === of_[p] || (p > 0 && of_[p - 1] === of_[p] && day[p - 1] < day[p]) || (p + 1 < n && of_[p + 1] === of_[p] && day[p + 1] < day[p])) continue; const far = Math.hypot(where[a * 3] - where[p * 3], where[a * 3 + 1] - where[p * 3 + 1], where[a * 3 + 2] - where[p * 3 + 2]), r = Math.min(thick[a], thick[p]); if (far > 0.25 * r) roots.set(p, [where[a * 3], where[a * 3 + 1], where[a * 3 + 2], 0.8 * r, Math.max(day[a], day[p] - Math.max(0.2, far / FASTEST)), ...[0, 1, 2].map((c) => where[a * 3 + c] + lies(a, c) * Math.exp(-Math.max(0, day[p] - day[a]) / UNFOLDS))]); }
  }
  /** how alike the ways are that lead away from them there */ const alike = (x: number, y: number, z: number): number => { const l = box.get(key(x, y, z)); if (!l) return 1; const n = about(x, y, z, l, l.length); let w = 0, gx = 0, gy = 0, gz = 0; for (let h = 0; h < n; h++) { const i = here[h], q = which[i] * 10, t = part[i], dx = x - S[q] - (S[q + 5] - S[q]) * t, dy = y - S[q + 1] - (S[q + 6] - S[q + 1]) * t, dz = z - S[q + 2] - (S[q + 7] - S[q + 2]) * t, m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, e = Math.exp(-best[i] * K); w += e; gx += e * dx / m; gy += e * dy / m; gz += e * dz / m; } return w ? Math.sqrt(gx * gx + gy * gy + gz * gz) / w : 1; };
  // (that has to be asked only where it can tell on which side of the surface a place lies)
  for (let i = 0; i < total; i++) { const v = value(i), m = F[i]; F[i] = !asOne || m - v < 1e-5 || v > 2 * cube || m < -2 * cube ? v : m - (m - v) * crook(alike(o[0] + (i % nx) * cube, o[1] + (Math.floor(i / nx) % ny) * cube, o[2] + Math.floor(i / (nx * ny)) * cube)); }
  for (const [hx, hy, hz, r] of holes) { const R = r + cube * 2.5, a = [hx, hy, hz].map((v, c) => Math.max(0, Math.floor((v - R - o[c]) / cube))), b = [hx, hy, hz].map((v, c) => Math.min(size[c] - 1, Math.ceil((v + R - o[c]) / cube))); for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const i = (z * ny + y) * nx + x, d = r - Math.hypot(o[0] + x * cube - hx, o[1] + y * cube - hy, o[2] + z * cube - hz); F[i] = carved(F[i], d); } }
  // --- one corner to each piece of it in a cube ---
  const first = new Int32Array(total).fill(-1), kind = new Uint8Array(total), cut: number[] = [], P: number[] = [], V = (x: number, y: number, z: number) => (z * ny + y) * nx + x, jump = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]; let corners = 0;
  // (from one cube to the next half of its corners are the same)
  for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) { let c = 0; for (let k = 0; k < 8; k += 2) if (F[V(0, y, z) + jump[k]] < 0) c |= 2 << k; for (let x = 0; x + 1 < nx; x++) {
    const i = V(x, y, z); c = (c >> 1) & 85; if (F[i + 1] < 0) c |= 2; if (F[i + nx + 1] < 0) c |= 8; if (F[i + nx * ny + 1] < 0) c |= 32; if (F[i + nx * ny + nx + 1] < 0) c |= 128; if (c === 0 || c === 255) continue; kind[i] = c; cut.push(i);
  } }
  // (Two cubes can share two lines of it that run between the same two pieces: there it would touch itself along an edge, and could not be printed. Of the four corners of the face
  // between them the one that lies nearest to it is taken to be on its other side there, and so the two lines are none any more, or one)
  const steps = [1, nx, nx * ny], sames = (c: number, f: number): boolean => { const o = ROUND[f], at = PIECES.of, a = at[c * 12 + o[0]]; return at[c * 12 + o[1]] === a && at[c * 12 + o[2]] === a && at[c * 12 + o[3]] === a; };
  for (let pass = 0, turned = true; turned && pass < 12; pass++) {
    turned = false; for (const i of cut) { const c = kind[i]; if (!c) continue; for (let q = 0; q < 3; q++) { const [far, by] = SHARED[q], f = FACES[far], on = (c >> f[0]) & 1; if (((c >> f[2]) & 1) !== on || ((c >> f[1]) & 1) === on || ((c >> f[3]) & 1) === on) continue; const other = kind[i + steps[q]]; if (!other || !sames(c, far) || !sames(other, by)) continue; const g = f.map((k) => i + jump[k]).reduce((a, b) => (Math.abs(F[b]) < Math.abs(F[a]) ? b : a)); F[g] = F[g] < 0 ? 1e-7 : -1e-7; turned = true; for (const b of jump) { const j = g - b; let now = 0; for (let k = 0; k < 8; k++) if (F[j + jump[k]] < 0) now |= 1 << k; kind[j] = now === 255 ? 0 : now; } break; } }
    if (turned) { cut.length = 0; for (let i = 0; i < total; i++) if (kind[i]) cut.push(i); }
  }
  for (const i of cut) {
    const c = kind[i], x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny)); first[i] = corners; const many = PIECES.many[c];
    for (let p = 0; p < many; p++) { let sx = 0, sy = 0, sz = 0, n = 0; for (let e = 0; e < 12; e++) { if (PIECES.of[c * 12 + e] !== p) continue; const [a, b] = EDGES[e], fa = F[i + jump[a]], fb = F[i + jump[b]], t = fa / (fa - fb), u = (v: number, bit: number) => (v >> bit) & 1; sx += u(a, 0) + (u(b, 0) - u(a, 0)) * t; sy += u(a, 1) + (u(b, 1) - u(a, 1)) * t; sz += u(a, 2) + (u(b, 2) - u(a, 2)) * t; n++; } P.push(o[0] + (x + sx / n) * cube, o[1] + (y + sy / n) * cube, o[2] + (z + sz / n) * cube); corners++; }
  }
  const quads: number[] = [], corner = (i: number, e: number) => first[i] + PIECES.of[kind[i] * 12 + e];
  for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1; x + 1 < nx; x++) {
    const i = V(x, y, z); if (!kind[i]) continue; const here = F[i] < 0; for (let c = 0; c < 3; c++) {
      const j = i + (c === 0 ? 1 : c === 1 ? nx : nx * ny); if (F[j] < 0 === here) continue;
      // (the four cubes round this edge, and which of its edges it is to each of them)
      const [u, v] = c === 0 ? [nx, nx * ny] : c === 1 ? [nx * ny, 1] : [1, nx], es = c === 0 ? [0, 1, 3, 2] : c === 1 ? [4, 6, 7, 5] : [8, 9, 11, 10], q = [corner(i, es[0]), corner(i - u, es[1]), corner(i - u - v, es[2]), corner(i - v, es[3])]; quads.push(...(here ? [q[0], q[1], q[2], q[3]] : [q[0], q[3], q[2], q[1]]));
    }
  }
  // (they lie as the cubes cut them, close here and far apart there: so they are spread out evenly first, twice)
  { const m = new Uint8Array(corners); for (const v of quads) m[v]++; const s = new Float64Array(corners * 3); for (let pass = 0; pass < 2; pass++) { s.fill(0); for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const v = quads[q + k] * 3, a = quads[q + (k + 1) % 4] * 3, b = quads[q + (k + 3) % 4] * 3; for (let c = 0; c < 3; c++) s[v + c] += P[a + c] + P[b + c]; } for (let v = 0; v < corners; v++) if (m[v]) for (let c = 0; c < 3; c++) P[v * 3 + c] = 0.4 * P[v * 3 + c] + 0.6 * s[v * 3 + c] / (2 * m[v]); } }
  // --- and each is put where the surface really is, and told where it belongs ---
  const out: Bars = { corners, quads: Uint32Array.from(quads), P: Float32Array.from(P), C: new Float32Array(corners * 3), A: new Float32Array(corners * 3), N: new Float32Array(corners * 3), day: new Float32Array(corners), broad: new Float32Array(corners), clear: new Float32Array(corners), from: Int32Array.from({ length: corners }, (_, v) => v), order: Uint32Array.from({ length: corners }, (_, v) => v) }, slim = new Float32Array(corners), hid = new Float32Array(takes ? corners * 4 : 0), born = new Float32Array(takes ? corners : 0), piece = new Int32Array(takes ? corners : 0);
  for (let v = 0; v < corners; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; const x0 = x, y0 = y, z0 = z, l = box.get(key(x, y, z)); if (!l) continue;
    // (it never gets far from where it was found: so only those have to be asked again and again that are near it there)
    let few = 0, near_ = 0; for (const k of l) if (off(k, x, y, z) < reach + 1.5 * cube) mine[few++] = k;
    for (let turn = 0; turn < 5; turn++) {
      near_ = about(x, y, z, mine, few);
      let w = 0, gx = 0, gy = 0, gz = 0, cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, day = 0, broad = 0, fine = 0, glass = 0; for (let h = 0; h < near_; h++) { const i = here[h], e = Math.exp(-best[i] * K), q = which[i] * 10, t = part[i], px = S[q] + (S[q + 5] - S[q]) * t, py = S[q + 1] + (S[q + 6] - S[q + 1]) * t, pz = S[q + 2] + (S[q + 7] - S[q + 2]) * t, dx = x - px, dy = y - py, dz = z - pz, m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; w += e; gx += e * dx / m; gy += e * dy / m; gz += e * dz / m; cx += e * px; cy += e * py; cz += e * pz; { const o = which[i] * 6; ax += e * (axes[o] + (axes[o + 3] - axes[o]) * t); ay += e * (axes[o + 1] + (axes[o + 4] - axes[o + 1]) * t); az += e * (axes[o + 2] + (axes[o + 5] - axes[o + 2]) * t); } glass += e * (all[i].clear ?? 0); day += e * (S[q + 4] + (S[q + 9] - S[q + 4]) * t); broad += e * (S[q + 3] + (S[q + 8] - S[q + 3]) * t); fine += e * (thin[which[i] * 2] + (thin[which[i] * 2 + 1] - thin[which[i] * 2]) * t); }
      if (!w) break; let f = -flow * Math.log(w); gx /= w; gy /= w; gz /= w; if (asOne && near_ > 1) { let m = 9; for (let h = 0; h < near_; h++) m = Math.min(m, best[here[h]]); f = m - (m - f) * crook(Math.sqrt(gx * gx + gy * gy + gz * gz)); }
      for (const [hx, hy, hz, r] of holes) { const dx = x - hx, dy = y - hy, dz = z - hz, m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, d = r - m; if (d < -2 * cube) continue; const was = f; f = carved(f, d); const s = SOFT, h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - was) / s)); gx = gx * (1 - h) - dx / m * h; gy = gy * (1 - h) - dy / m * h; gz = gz * (1 - h) - dz / m * h; }
      const g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1e-9; out.N[v * 3] = gx / g; out.N[v * 3 + 1] = gy / g; out.N[v * 3 + 2] = gz / g; out.C[v * 3] = cx / w; out.C[v * 3 + 1] = cy / w; out.C[v * 3 + 2] = cz / w; out.A[v * 3] = ax / w; out.A[v * 3 + 1] = ay / w; out.A[v * 3 + 2] = az / w; out.day[v] = day / w; out.broad[v] = broad / w; out.clear[v] = glass / w; slim[v] = fine / w; if (turn === 4) break;
      const step = Math.max(-0.5 * cube, Math.min(0.5 * cube, f / Math.max(g, 0.3))); if (Math.abs(step) < 1e-6) break; x -= gx / g * step; y -= gy / g * step; z -= gz / g * step; const m = Math.hypot(x - x0, y - y0, z - z0), far = 1.25 * cube; if (m > far) { x = x0 + (x - x0) * far / m; y = y0 + (y - y0) * far / m; z = z0 + (z - z0) * far / m; }
    }
    const q = slim[v], C = out.C, o3 = v * 3; out.broad[v] *= q; out.P[o3] = C[o3] + (x - C[o3]) * q; out.P[o3 + 1] = C[o3 + 1] + (y - C[o3 + 1]) * q; out.P[o3 + 2] = C[o3 + 2] + (z - C[o3 + 2]) * q;
    if (takes) inward(v, x, y, z, near_, l, q);
  }
  /** While it grows: how a corner comes to its place. It goes on from there into the bars, always the shortest way (between two that part that leads down to where they do), until it lies deep in one of them. Where it is as far in as `DEEP` it lies below the skin that this bar has for itself,
   *  however thick that is on a day: as everything of it is as much nearer to the middle by then as the bar is thinner. So it is there for some time, and cannot be seen. And it comes up when the last of those is there that the surface goes over at its place */
  function inward(v: number, x: number, y: number, z: number, near_: number, list: number[], slim: number) {
    const o = v * 3, day = (i: number) => S[which[i] * 10 + 4] + (S[which[i] * 10 + 9] - S[which[i] * 10 + 4]) * part[i], thick = (i: number) => S[which[i] * 10 + 3] + (S[which[i] * 10 + 8] - S[which[i] * 10 + 3]) * part[i], mid = (i: number, a: ArrayLike<number>, w: number, e: number, c: number) => a[which[i] * w + c] + (a[which[i] * w + e + c] - a[which[i] * w + c]) * part[i];
    let m = 9, late = -Infinity, many = 0; for (let h = 0; h < near_; h++) m = Math.min(m, best[here[h]]); for (let h = 0; h < near_; h++) if ((best[here[h]] - m) * K < SHAPES) { late = Math.max(late, day(here[h])); many++; }
    let own = -1, deep = 9, first = -Infinity; const I = [x, y, z], p = [x, y, z], take = () => { own = -1; deep = 9; for (let h = 0; h < near_; h++) { const i = here[h], r = thick(i), d = (best[i] + r) / r; if (d < deep) { deep = d; own = i; } } }, lies = () => { const r = thick(own), c = [0, 1, 2].map((c) => mid(own, S, 10, 5, c)), d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) || 1, by = Math.min(d, DEEP * r) / d * slim; for (let k = 0; k < 3; k++) I[k] = c[k] + (p[k] - c[k]) * by; first = day(own); };
    take(); if (many > 1) {
      let few = 0; for (const k of list) if (off(k, x, y, z) < reach + 0.06) mine[few++] = k;
      for (let turn = 0; turn < 60 && deep > CORE; turn++) {
        let w = 0, gx = 0, gy = 0, gz = 0; for (let h = 0; h < near_; h++) { const i = here[h], e = Math.exp((m - best[i]) * K), dx = p[0] - mid(i, S, 10, 5, 0), dy = p[1] - mid(i, S, 10, 5, 1), dz = p[2] - mid(i, S, 10, 5, 2), l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; w += e; gx += e * dx / l; gy += e * dy / l; gz += e * dz / l; }
        const g = Math.sqrt(gx * gx + gy * gy + gz * gz) / (w || 1); if (g < 0.1) break; const step = Math.max(0.2 * cube, Math.min(0.6 * cube, 0.5 * (deep - (deep > DEEP ? DEEP : CORE)) * thick(own))) / (g * w); p[0] -= gx * step; p[1] -= gy * step; p[2] -= gz * step;
        near_ = about(p[0], p[1], p[2], mine, few); if (!near_) break; m = 9; for (let h = 0; h < near_; h++) m = Math.min(m, best[here[h]]); take(); if (first === -Infinity && deep <= DEEP) lies();
      }
      if (!near_) { p[0] = x; p[1] = y; p[2] = z; near_ = about(x, y, z, mine, few); take(); }
    }
    if (first === -Infinity) lies(); piece[v] = which[own]; for (let c = 0; c < 3; c++) { out.C[o + c] = mid(own, S, 10, 5, c); out.A[o + c] = mid(own, axes, 6, 3, c); hid[v * 4 + c] = I[c]; }
    out.day[v] = Math.max(first, day(own)); born[v] = out.day[v] + sinceFull(THIN, takes, hair); hid[v * 4 + 3] = Math.max(late + READY, born[v]);
  }
  if (!takes) return out; out.hid = hid; out.seen = born;
  // (Between two bars that do not touch yet it would be a web from the one to the other: so it is not laid there before they are so thick that they do. And if they never do, it is a seam: what is on either side of it grows towards the other, and it closes when
  // the two meet)
  { const { C, broad, day } = out, was = born.slice(), seams = (out.seams = new Float32Array(quads.length / 4)), known = new Map<number, number>();
    /** how thick the bars have to be, against how thick they get, so that their own skins cover the way between the middles that two corners belong to: more than one, if they never do */
    const covers = (v: number, w: number): number => { if (of[piece[v]] === of[piece[w]] && Math.abs(piece[v] - piece[w]) < 4) return 0; const a = v * 3, b = w * 3, x = C[a], y = C[a + 1], z = C[a + 2], dx = C[b] - x, dy = C[b + 1] - y, dz = C[b + 2] - z; if (Math.sqrt(dx * dx + dy * dy + dz * dz) < THIN * (broad[v] + broad[w])) return 0; const id = Math.min(v, w) * corners + Math.max(v, w), had = known.get(id); if (had !== undefined) return had;
      let most_ = 0; for (let u = 0.25; u < 0.8; u += 0.25) { const px = x + dx * u, py = y + dy * u, pz = z + dz * u, l = box.get(key(px, py, pz)); let k = 9; if (l) for (let h = about(px, py, pz, l, l.length) - 1; h >= 0; h--) { const i = here[h], q = which[i] * 10, r = S[q + 3] + (S[q + 8] - S[q + 3]) * part[i]; k = Math.min(k, (best[i] + r) / r); } most_ = Math.max(most_, k); } known.set(id, most_); return most_; };
    for (let q = 0; q < quads.length; q += 4) { let late = -Infinity, apart = 0; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) { const v = quads[q + i], w = quads[q + j], k = covers(v, w); apart = Math.max(apart, k); if (k > THIN && k < TOUCH) late = Math.max(late, Math.max(day[v], day[w]) + Math.min(WEB, sinceFull(k, takes, hair))); } if (apart >= TOUCH) seams[q / 4] = apart; if (late > -Infinity) for (let k = 0; k < 4; k++) { const v = quads[q + k]; if (late > born[v]) born[v] = late; } }
    for (let v = 0; v < corners; v++) if (born[v] > was[v]) hid[v * 4 + 3] = Math.max(hid[v * 4 + 3], born[v]); }
  // --- and the skins that they have for themselves, until the smooth one has come up out of them, and all about there has ---
  type Line = { at: number[]; axis?: number[]; clear?: number; on?: number }; const strands: Line[] = [], /** (one that is reached in its middle first has its root as a piece by itself) */ between: Line[] = []; for (let k = 0, p = 0; k < ns; k++, p++) {
    const q = k * 10, a = k * 6, i = of[k], begins = !k || of[k - 1] !== i, ends = k + 1 === ns || of[k + 1] !== i, moves = !!all[i].axis || !!carried[i], clear = all[i].clear, here_ = (e: number) => [S[q + e * 5], S[q + e * 5 + 1], S[q + e * 5 + 2], S[q + e * 5 + 3] * thin[k * 2 + e], S[q + e * 5 + 4]], mid_ = (e: number) => [axes[a + e * 3], axes[a + e * 3 + 1], axes[a + e * 3 + 2]];
    if (begins) { const r = roots.get(p); strands.push({ at: [...(r?.slice(0, 5) ?? []), ...here_(0)], axis: moves ? [...(r?.slice(5) ?? []), ...mid_(0)] : undefined, clear }); }
    const s = strands[strands.length - 1], r = roots.get(p + 1); s.at.push(...here_(1)); s.axis?.push(...mid_(1)); if (r && ends) { s.at.push(...r.slice(0, 5)); s.axis?.push(...r.slice(5)); } else if (r) between.push({ at: [...r.slice(0, 5), ...here_(1).with(3, r[3])], axis: moves ? [...r.slice(5), ...mid_(1)] : undefined, clear }); if (ends) p++;
    // (where a bar rests for some days before it goes on it ends in a half ball until then. That comes there as the bar does, out of the place before it: by itself it would lie in the water in front of that at first)
    if (Math.abs(S[q + 9] - S[q + 4]) > RESTS) { const e = S[q + 4] < S[q + 9] ? 0 : 1, b = here_(e), l = Math.hypot(S[q + 5] - S[q], S[q + 6] - S[q + 1], S[q + 7] - S[q + 2]) || 1, by = (e ? 1 : -1) * 0.3 * b[3] / l, h = e ? k + 1 : k - 1, had = !(e ? ends : begins), was = had ? [0, 1, 2, 3, 4].map((c) => S[h * 10 + e * 5 + c] * (c === 3 ? thin[h * 2 + e] : 1)) : b, from = had ? [0, 1, 2].map((c) => axes[h * 6 + e * 3 + c]) : mid_(e); between.push({ at: [b[0] + by * (S[q + 5] - S[q]), b[1] + by * (S[q + 6] - S[q + 1]), b[2] + by * (S[q + 7] - S[q + 2]), b[3], b[4], ...was], axis: moves ? [...mid_(e), ...from] : undefined, clear, on: strands.length - 1 }); }
  }
  const T = (out.sleeves = sleevesOf([...strands, ...between], (r) => 2 * Math.round(Math.max(3, Math.min(fine ? 11 : 6, Math.PI * Math.max(r, least) / cube))), fine)); T.gone = new Float32Array(T.corners);
  { const S_ = 0.03, bins = new Map<number, number[]>(), cell = (x: number, y: number, z: number) => (Math.floor(x / S_) + 512) * 1048576 + (Math.floor(y / S_) + 512) * 1024 + Math.floor(z / S_) + 512, X = out.P; for (let v = 0; v < corners; v++) { const c = cell(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]), l = bins.get(c); if (l) l.push(v); else bins.set(c, [v]); }
    for (let v = 0; v < T.corners; v++) { const o = v * 3, x = T.P[o], y = T.P[o + 1], z = T.P[o + 2]; let d = T.day[v] + READY; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const w of bins.get(cell(x + a * S_, y + b * S_, z + c * S_)) ?? []) if (hid[w * 4 + 3] > d && (X[w * 3] - x) ** 2 + (X[w * 3 + 1] - y) ** 2 + (X[w * 3 + 2] - z) ** 2 < S_ * S_) d = hid[w * 4 + 3]; T.gone[v] = d + RISES + 0.3; } }
  for (let pass = 0; pass < 2; pass++) { const was = T.gone.slice(); for (let q = 0; q < T.quads.length; q += 4) { let d = 0; for (let k = 0; k < 4; k++) d = Math.max(d, was[T.quads[q + k]]); for (let k = 0; k < 4; k++) if (T.gone[T.quads[q + k]] < d) T.gone[T.quads[q + k]] = d; } }
  return out;
}
/** how far in it lies below the skin of a bar, against how thick that is; and how far in the middle begins, that it comes out of */
const DEEP = 0.75, CORE = 0.35;
/** how thick a bar has to be until the smooth surface is laid into it, against its last day; and so many days after the last of its bars it comes up at a place, and in so many it is there */
const THIN = 0.45, READY = 1, /** (and what lies between two of them is there after so many days, if they take longer than that to come to each other) */ WEB = 4, /** (closer than so much of their thickness, they do) */ TOUCH = 0.97; export const RISES = 2.5;
/** how much further off than the nearest bar one can be (against how far two of them flow into one another) and still be one that the surface goes over */
const SHAPES = 2.2;
/**
 * It is gone through as water would rise over it, from the corner that was laid first: always on to the one that comes next in time of all that can be reached. So every corner has a neighbour that was there
 * before it, and none is there before that. Where a part of it was laid long before anything that joins it to the rest (the one of two bars, before a third has come across), it begins by itself, on its own day. But that is so in its first days only: whatever is laid later waits for what joins it, and nothing of it ever hangs in the water beside it
 */
export function flood(b: Pick<Bars, 'corners' | 'quads' | 'day' | 'from' | 'order' | 'A'>, fastest = Infinity) {
  const { corners: n, quads, day, from, order, A } = b, first = new Uint32Array(n + 1), next = new Uint32Array(quads.length), own = day.slice(), least = Uint32Array.from({ length: n }, (_, i) => i).sort((p, q) => own[p] - own[q] || p - q);
  for (const v of quads) first[v + 1]++; for (let v = 0; v < n; v++) first[v + 1] += first[v]; { const at = first.slice(0, n); for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) next[at[quads[q + k]]++] = quads[q + (k + 1) % 4]; }
  const seeds = new Set<number>(), seen = new Uint8Array(n), heap: number[] = [], up = (i: number) => { while (i) { const p = (i - 1) >> 1; if (day[heap[p]] <= day[heap[i]]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = () => { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && day[heap[c + 1]] < day[heap[c]]) c++; if (day[heap[i]] <= day[heap[c]]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } };
  for (let pass = 0; pass < 12; pass++) {
    day.set(own); seen.fill(0); heap.length = 0; let done = 0, e = 0; for (const s of seeds) { seen[s] = 1; from[s] = s; heap.push(s); up(heap.length - 1); }
    while (done < n) {
      if (!heap.length) { while (seen[least[e]]) e++; const s = least[e]; seeds.add(s); seen[s] = 1; from[s] = s; heap.push(s); }
      while (heap.length) { const v = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; down(); } order[done++] = v; for (let k = first[v]; k < first[v + 1]; k++) { const w = next[k]; if (seen[w]) continue; seen[w] = 1; from[w] = v; const soon = day[v] + (fastest < Infinity ? Math.hypot(A[w * 3] - A[v * 3], A[w * 3 + 1] - A[v * 3 + 1], A[w * 3 + 2] - A[v * 3 + 2]) / fastest : 0); if (day[w] < soon) day[w] = soon; heap.push(w); up(heap.length - 1); } }
    }
    // (what had to wait much too long: of each such part the one that was laid first is where it begins)
    let more = false; seen.fill(0); const list: number[] = []; for (const s of least) { if (seen[s] || own[s] > FIRST || day[s] - own[s] < WAITS) continue; seeds.add(s); more = true; list.push(s); seen[s] = 1; while (list.length) { const v = list.pop()!; for (let k = first[v]; k < first[v + 1]; k++) { const w = next[k]; if (!seen[w] && day[w] - own[w] >= WAITS) { seen[w] = 1; list.push(w); } } } }
    if (!more) break;
  }
}
/** The clear floor of an opening does not tear: a hole that grows in it would look out of it like an eye. Its glass goes, all of it at once and slowly; and while nothing of it is to be seen it draws back to its rim, and is seen
 * again when it lies there. (As parts of the time that the opening takes) */
export const GOES = { glass: 0.45, back: [0.45, 0.95], rim: 0.85 } as const;
/**
 * A wall lies where it will from the first, also what of it is still to come. Of each corner it is known how long ago it was laid, or how long it is until then; and where the wall is drawn, what is still to come is left out, point by point. So its edge
 * goes over it as one even line, whatever its cells are like, and nothing of it moves for that. (Did each corner come out of the one beside it, the edge would have teeth, and they would come and go.) What goes out from it later, its
 * thorns, grows as a bar does. And from one corner to the next the days go on evenly. (`given` are the days that the wall was made with)
 */
export function stood(b: Bars, given: Float32Array): void {
  const { corners: n, quads, day } = b, first = b.seen ?? given, fixed = (b.fixed = Uint8Array.from(given, (d, v) => { if (first[v] < d - 1e-6) return 0; day[v] = d; return 1; })), sum = new Float64Array(n), many = new Uint16Array(n);
  for (let pass = 0; pass < 4; pass++) { sum.fill(0); many.fill(0); for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const v = quads[q + k], w = quads[q + (k + 1) % 4]; if (fixed[v] && fixed[w]) { sum[v] += day[w]; many[v]++; sum[w] += day[v]; many[w]++; } } for (let v = 0; v < n; v++) if (many[v]) day[v] += 0.5 * (sum[v] / many[v] - day[v]); }
  // (and over a short way all round: else the rim of a pore, that has many corners close together, would come a little before the wall that it is in. What lies near by chance, as one coil does beside another, is of quite another day, and does not count)
  { const R = 0.045, bins = new Map<number, number[]>(), cell = (x: number, y: number, z: number) => (Math.floor(x / R) + 512) * 1048576 + (Math.floor(y / R) + 512) * 1024 + Math.floor(z / R) + 512, { P } = b; for (let v = 0; v < n; v++) if (fixed[v]) { const c = cell(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), l = bins.get(c); if (l) l.push(v); else bins.set(c, [v]); }
    for (let pass = 0; pass < 2; pass++) { const was = day.slice(); for (const [c, l] of bins) { const about: number[] = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const m = bins.get(c + x * 1048576 + y * 1024 + z); if (m) for (const w of m) about.push(w); } for (const v of l) { let s = 0, all = 0; const o = v * 3; for (const w of about) { const e = (P[w * 3] - P[o]) ** 2 + (P[w * 3 + 1] - P[o + 1]) ** 2 + (P[w * 3 + 2] - P[o + 2]) ** 2, apart = Math.abs(was[w] - was[v]); if (e >= R * R || apart >= 2.5) continue; const k = (1 - e / (R * R)) * (1 - apart / 2.5); s += k * was[w]; all += k; } if (all > 0) day[v] = s / all; } } } }
  // (what grows is joined to what is there: a few corners by themselves, before the edge has come to them, would be seen for a while as a splinter in front of it. What goes out from it later comes no sooner than its foot)
  const seen = joined(quads, n, Float32Array.from(day, (d, v) => (fixed[v] ? d : first[v]))); for (let v = 0; v < n; v++) if (fixed[v]) day[v] = seen[v]; if (b.seen) b.seen.set(seen);
}
/** The days of the corners of a wall, so that no splinter of it is there by itself: they are gone through from the first on, and where a small piece is met by what else is there by then, all of it comes only on that day. (What is larger than so many corners may begin by itself: the inside of a wall is joined to its outside only at its lip) */
function joined(quads: ArrayLike<number>, n: number, day: Float32Array, small = 90): Float32Array {
  const at = new Uint32Array(n + 1); for (let q = 0; q < quads.length; q++) at[quads[q] + 1] += 2; for (let v = 0; v < n; v++) at[v + 1] += at[v]; const near = new Uint32Array(at[n]), fill = at.slice(0, n); for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const v = quads[q + k]; near[fill[v]++] = quads[q + (k + 1) % 4]; near[fill[v]++] = quads[q + (k + 3) % 4]; }
  const to = day.slice(), row = Uint32Array.from({ length: n }, (_, v) => v).sort((a, b) => day[a] - day[b]), up = new Int32Array(n).fill(-1), all: (number[] | null)[] = new Array(n).fill(null), size = new Uint32Array(n), root = (v: number) => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; };
  for (const v of row) { up[v] = v; all[v] = [v]; size[v] = 1; for (let k = at[v]; k < at[v + 1]; k++) { if (up[near[k]] < 0) continue; let a = root(v), b = root(near[k]); if (a === b) continue; if (size[a] < size[b]) [a, b] = [b, a]; /* (the smaller one is met) */ const l = all[b]; if (l) for (const w of l) if (to[w] < day[v]) to[w] = day[v]; up[b] = a; size[a] += size[b]; all[a] = all[a] && l && size[a] < small ? all[a]!.concat(l) : null; all[b] = null; } }
  return to;
}
/** in so many days a bar that comes out of the middle of others has gone two thirds of the way to its own place; and one that does not go on for longer than this rests */
export const UNFOLDS = 1.3; const RESTS = 1.5;
/** how much later than it was laid a part of it can come to be seen, in days; and up to which day one can begin by itself. And how far a bar goes in a day, at the most */
const WAITS = 0.7, FIRST = 0.6, /** (and only within so much of a day after the first of them) */ EARLY = 0.15, FASTEST = 0.35;
/** a day that never comes */
export const NEVER = 1e9;
/** what is left of it where something is taken out, with a soft rim */
const SOFT = 0.006;
function carved(f: number, d: number): number { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (d - f) / SOFT)); return f + (d - f) * h + SOFT * h * (1 - h); }
/** whether every edge of it has two faces, one on each side, and in how many pieces it is */
export function closed(b: Pick<Bars, 'corners' | 'quads'>): { odd: number; pieces: number } {
  const e = new Map<number, number>(), up = Int32Array.from({ length: b.corners }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; let odd = 0;
  for (let q = 0; q < b.quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = b.quads[q + k], c = b.quads[q + (k + 1) % 4], w = a * b.corners + c; e.set(w, (e.get(w) ?? 0) + 1); up[root(a)] = root(c); }
  for (const [w, n] of e) { const a = Math.floor(w / b.corners), c = w % b.corners; if (n !== 1 || e.get(c * b.corners + a) !== 1) odd++; } const s = new Set<number>(); for (let i = 0; i < b.corners; i++) s.add(root(i)); return { odd, pieces: s.size };
}
