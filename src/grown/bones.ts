// Where the bone of a body stands on a day, for what has to keep clear of it: a few thousand little balls all over its skin and along
// its points, sorted into boxes, so that one can ask what is near a place without going through all of them. And how far out its wall
// stands about the way that its mass took: so that what hangs outside of it can go round.

import { smooth } from './sim.ts';

/** each ball stands in the middle of a pore, and the bars about that have to be covered too; and how large a box is */
const WIDER = 1.35, BOX = 0.1;

export class Bones {
  private readonly hull: Float32Array; private readonly tracks: Uint32Array; private lo = [9, 9, 9]; private many = [1, 1, 1]; private head: Int32Array; private next: Int32Array; private at: Float32Array; private day = -9; /** so many balls there are on the day it was last asked about */ count = 0; private near: Uint8Array; private path: Float32Array<ArrayBufferLike>; /** its trunk on that day, as balls one after another: x, y, z, how wide */ readonly trunk: Float32Array; /** and so many of them there are */ long = 0;
  constructor(hull: Float32Array, tracks: Uint32Array, path: Float32Array = new Float32Array()) {
    this.hull = hull; this.tracks = tracks; const m = path.length / 4, some = Math.min(m, 22); this.path = new Float32Array(some * 4); for (let k = 0; k < some; k++) this.path.set(path.subarray(Math.round(k * (m - 1) / Math.max(1, some - 1)) * 4).subarray(0, 4), k * 4); this.trunk = new Float32Array(some * 4); const hi = [-9, -9, -9]; for (let o = 0; o < hull.length; o += 5) for (let c = 0; c < 3; c++) { this.lo[c] = Math.min(this.lo[c], hull[o + c]); hi[c] = Math.max(hi[c], hull[o + c]); }
    this.lo = this.lo.map((v) => v - BOX); this.many = hi.map((v, c) => Math.ceil((v + BOX - this.lo[c]) / BOX) + 1); this.head = new Int32Array(this.many[0] * this.many[1] * this.many[2]).fill(-1); this.near = new Uint8Array(this.head.length); this.next = new Int32Array(tracks.length); this.at = new Float32Array(tracks.length * 4);
  }
  /** as it stands on that day, to a quarter of one */
  on(day: number) {
    const q = Math.round(day * 4); if (q === this.day) return; this.day = q; const { hull: H, tracks: T, head, next, at, lo, many } = this, t = q / 4; head.fill(-1); let n = 0;
    for (let i = 0; i < T.length; i++) {
      let o = T[i] * 5; const end = i + 1 < T.length ? T[i + 1] * 5 : H.length; if (H[o + 4] > t) continue; while (o + 5 < end && H[o + 9] <= t) o += 5;
      at[n * 4] = H[o]; at[n * 4 + 1] = H[o + 1]; at[n * 4 + 2] = H[o + 2]; at[n * 4 + 3] = H[o + 3] * WIDER; const k = (Math.floor((H[o + 2] - lo[2]) / BOX) * many[1] + Math.floor((H[o + 1] - lo[1]) / BOX)) * many[0] + Math.floor((H[o] - lo[0]) / BOX); next[n] = head[k]; head[k] = n++;
    }
    this.count = n;
    // (which boxes have any bone in them or beside them)
    const [X, Y, Z] = many; this.near.fill(0); for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (head[(z * Y + y) * X + x] >= 0) for (let c = Math.max(0, z - 1); c <= Math.min(Z - 1, z + 1); c++) for (let b = Math.max(0, y - 1); b <= Math.min(Y - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(X - 1, x + 1); a++) this.near[(c * Y + b) * X + a] = 1;
    // (and how far out most of the wall is about each place on the way of its mass: its points stand further out, and do not count)
    const { path, trunk } = this; let m = 0; while (m < path.length / 4 && path[m * 4 + 3] <= t + 0.5) m++; this.long = m; const off: number[][] = Array.from({ length: m }, () => []); for (let i = 0; i < n && m; i++) { let best = 0, d = 99; for (let k = 0; k < m; k++) { const e = (at[i * 4] - path[k * 4]) ** 2 + (at[i * 4 + 1] - path[k * 4 + 1]) ** 2 + (at[i * 4 + 2] - path[k * 4 + 2]) ** 2; if (e < d) { d = e; best = k; } } off[best].push(Math.sqrt(d)); }
    const wide = off.map((row) => (row.length > 5 ? row.sort((a, b) => a - b)[Math.floor(row.length * 0.55)] : 0)); for (let k = 0; k < m; k++) { let sum = 0, by = 0; for (let j = Math.max(0, k - 1); j <= Math.min(m - 1, k + 1); j++) if (wide[j]) { const w = j === k ? 2 : 1; sum += wide[j] * w; by += w; } trunk.set([path[k * 4], path[k * 4 + 1], path[k * 4 + 2], by ? sum / by : 0.05], k * 4); }
  }
  /** Turns a way that leads into its trunk, or close by it, so that it goes along the outside of that: `q` is where one is, `d` the way */
  round(q: number[], d: number[]) {
    const { trunk, long } = this; let gap = 9, x = 0, y = 0, z = 0; for (let k = 0; k < long; k++) { const a = q[0] - trunk[k * 4], b = q[1] - trunk[k * 4 + 1], c = q[2] - trunk[k * 4 + 2], l = Math.sqrt(a * a + b * b + c * c) + 1e-6, e = l - trunk[k * 4 + 3]; if (e < gap) { gap = e; x = a / l; y = b / l; z = c / l; } } if (gap > 0.22) return;
    const u = d[0] * x + d[1] * y + d[2] * z, by = Math.max(0, 0.75 * smooth(0.10, 0, gap) - Math.min(0, u) * smooth(0.22, 0.06, gap)); if (by <= 0) return; d[0] += x * by; d[1] += y * by; d[2] += z * by; const l = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
  }
  /** Moves a place (three numbers of `p`, from `o` on) out to where it is clear of all bone, by `off`, or by a part of that way (`much`). Gives whether anything stood in its way */
  clear(p: Float32Array, o: number, off: number, much = 1): boolean {
    const { head, next, at, lo, many } = this, a = Math.floor((p[o] - lo[0]) / BOX), b = Math.floor((p[o + 1] - lo[1]) / BOX), c = Math.floor((p[o + 2] - lo[2]) / BOX); let met = false; if (a < 0 || b < 0 || c < 0 || a >= many[0] || b >= many[1] || c >= many[2] || !this.near[(c * many[1] + b) * many[0] + a]) return false;
    for (let z = Math.max(0, c - 1); z <= Math.min(many[2] - 1, c + 1); z++) for (let y = Math.max(0, b - 1); y <= Math.min(many[1] - 1, b + 1); y++) for (let x = Math.max(0, a - 1); x <= Math.min(many[0] - 1, a + 1); x++) for (let n = head[(z * many[1] + y) * many[0] + x]; n >= 0; n = next[n]) {
      const dx = p[o] - at[n * 4], dy = p[o + 1] - at[n * 4 + 1], dz = p[o + 2] - at[n * 4 + 2], need = at[n * 4 + 3] + off, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= need * need) continue; const d = Math.sqrt(d2) + 1e-6, by = (need - d) / d * much; p[o] += dx * by; p[o + 1] += dy * by; p[o + 2] += dz * by; met = true;
    }
    return met;
  }
  /** the ball of bone nearest to a place, no further off than `most`: where in `at` it is, or less than nothing */
  nearest(x: number, y: number, z: number, most: number): number { let best = -1, d = most * most; const { at, count } = this; for (let i = 0; i < count; i++) { const e = (at[i * 4] - x) ** 2 + (at[i * 4 + 1] - y) ** 2 + (at[i * 4 + 2] - z) ** 2; if (e < d) { d = e; best = i; } } return best; }
  /** A place on its wall for something that feels for it from (x, y, z): one on that side of it, by chance, for not all of them go to the same */
  facing(x: number, y: number, z: number, chance: number, to: number[]): boolean {
    const { trunk, long } = this; if (!long) return false; let best = 0, gap = 1e9; for (let k = 0; k < long; k++) { const e = Math.hypot(x - trunk[k * 4], y - trunk[k * 4 + 1], z - trunk[k * 4 + 2]) - trunk[k * 4 + 3]; if (e < gap) { gap = e; best = k; } }
    const X = trunk[best * 4], Y = trunk[best * 4 + 1], Z = trunk[best * 4 + 2], r = trunk[best * 4 + 3], l = Math.hypot(x - X, y - Y, z - Z) || 1, a = (x - X) / l, b = (y - Y) / l, c = (z - Z) / l, flat = Math.abs(b) < 0.9, m = (flat ? Math.hypot(a, c) : Math.hypot(b, c)) || 1, e = flat ? [c / m, 0, -a / m] : [0, -c / m, b / m], f = [b * e[2] - c * e[1], c * e[0] - a * e[2], a * e[1] - b * e[0]];
    const th = chance * 40, s = 0.95 * Math.sqrt((chance * 7.3) % 1), u = s * Math.cos(th), v = s * Math.sin(th), i = this.nearest(X + r * (a + u * e[0] + v * f[0]), Y + r * (b + u * e[1] + v * f[1]), Z + r * (c + u * e[2] + v * f[2]), 0.5); if (i < 0) return false; this.place(i, to); return true;
  }
  place(i: number, to: number[]) { for (let c = 0; c < 3; c++) to[c] = this.at[i * 4 + c]; return to; }
}
