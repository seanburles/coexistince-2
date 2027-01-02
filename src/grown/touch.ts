// Where two bodies touch, and how near they can come. No body is ever inside another.
//
// Of each body it is known from which day on it stands where (`Body.hull`). That is laid into little boxes; and then what
// there is of the one on a day is moved toward the other, until something of it comes into a box that is taken by then.

import * as THREE from 'three';

/** The box that the bone of a body fits in, by quarters of a day: what has come by then, and it never goes back. The middle of that, and how far it reaches from there */
export function midsOf(hull: Float32Array, few: number, last: number): number[][] {
  const mids: number[][] = [], many = last * 4 + 5, lows = Array.from({ length: many }, () => [9, 9, 9, -9, -9, -9]); for (let o = 0; o < few; o += 5) { const q = Math.min(many - 1, Math.max(0, Math.ceil(hull[o + 4] * 4))), m = lows[q]; for (let c = 0; c < 3; c++) { m[c] = Math.min(m[c], hull[o + c]); m[c + 3] = Math.max(m[c + 3], hull[o + c]); } }
  const from = Math.max(0, lows.findIndex((m) => m[0] <= m[3])); for (let q = 0; q < many; q++) { const m = lows[Math.max(from, q)], w = q > from ? lows[q - 1] : m; for (let c = 0; c < 3; c++) { m[c] = Math.min(m[c], w[c]); m[c + 3] = Math.max(m[c + 3], w[c + 3]); } mids.push([(m[0] + m[3]) / 2, (m[1] + m[4]) / 2, (m[2] + m[5]) / 2, Math.hypot(m[3] - m[0], m[4] - m[1], m[5] - m[2]) / 2]); }
  // (and it goes over softly: a point that begins does not jerk it about)
  for (let pass = 0; pass < 3; pass++) { const was = mids.map((m) => m.slice()); mids.forEach((m, i) => { for (let c = 0; c < 4; c++) { let s = 0, n = 0; for (let k = -5; k <= 5; k++) { const w = was[Math.min(was.length - 1, Math.max(0, i + k))]; s += w[c]; n++; } m[c] = s / n; } }); }
  return mids;
}
export function midAt(mids: number[][], t: number, to: THREE.Vector3): number { const q = Math.min(mids.length - 1.001, Math.max(0, t * 4)), i = Math.floor(q), f = q - i, a = mids[i], b = mids[i + 1]; to.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); return a[3] + (b[3] - a[3]) * f; }

const N = 44, NEVER = 1e9;
/** Who takes only every so manieth of the pores of a body to know what it takes up of a picture: so far about each of them, in its own units, there may be more of it */
export function about(hull: Float32Array, tracks: Uint32Array, step: number): number { let s = 0; for (let i = 0; i < tracks.length; i++) s += hull[tracks[i] * 5 + 3]; return 2.5 * s / Math.max(1, tracks.length) * Math.sqrt(step); }
export class Stands {
  private day = new Float32Array(N * N * N).fill(NEVER); private lo: THREE.Vector3; private box: number; private hull: Float32Array; /** a few hundred of its pores: from where to where each goes in `hull` */ private some: [number, number][] = []; private from: Float32Array = new Float32Array(0); /** and twice as many, for a picture; and how far about each of these there may be more of it */ private fine: [number, number][] = []; private from2: Float32Array = new Float32Array(0); readonly about: number;
  /** by quarters of a day: the middle of what there is of it, and how far that reaches */ private mids: number[][] = [];
  constructor(hull: Float32Array, tracks: Uint32Array, centre: THREE.Vector3, radius: number, last: number, /** and what else there is of it that can be touched: every place of that is felt with */ more?: { hull: Float32Array; tracks: Uint32Array }, clear = 0.012) {
    const R = radius * 1.12 + 0.1; const few = hull.length, own = tracks.length; if (more) { const h = new Float32Array(few + more.hull.length), t = new Uint32Array(own + more.tracks.length); h.set(hull); h.set(more.hull, few); t.set(tracks); t.set(more.tracks.map((v) => v + few / 5), own); hull = h; tracks = t; } this.hull = hull; this.box = (2 * R) / N; this.lo = new THREE.Vector3(centre.x - R, centre.y - R, centre.z - R); const h = this.box;
    for (let o = 0; o < hull.length; o += 5) {
      const r = hull[o + 3] + clear + h * 0.35, at = [hull[o] - this.lo.x, hull[o + 1] - this.lo.y, hull[o + 2] - this.lo.z], a = at.map((v) => Math.max(0, Math.floor((v - r) / h))), b = at.map((v) => Math.min(N - 1, Math.floor((v + r) / h)));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { if (Math.hypot((x + 0.5) * h - at[0], (y + 0.5) * h - at[1], (z + 0.5) * h - at[2]) > r) continue; const k = (z * N + y) * N + x; if (hull[o + 4] < this.day[k]) this.day[k] = hull[o + 4]; }
    }
    // (a few hundred places all over it are enough to feel with)
    { const step = Math.max(1, Math.floor(own / 1800)); this.about = about(hull, tracks.subarray(0, own), step); for (let i = 0; i < tracks.length; i += i < own ? step : 1) this.fine.push([tracks[i] * 5, (i + 1 < tracks.length ? tracks[i + 1] * 5 : hull.length)]); this.from2 = new Float32Array(this.fine.length * 3); }
    const step = Math.max(1, Math.floor(own / 900)); for (let i = 0; i < tracks.length; i += i < own ? step : 1) this.some.push([tracks[i] * 5, (i + 1 < tracks.length ? tracks[i + 1] * 5 : hull.length)]); this.from = new Float32Array(this.some.length * 3);
    this.mids = midsOf(hull, few, last);
  }
  /** the middle of it at a time, as it lies in itself; and how far it reaches from there */
  mid(t: number, to: THREE.Vector3): number { return midAt(this.mids, t, to); }
  /** whether some of it is there by a time */ taken(x: number, y: number, z: number, t: number): boolean { const h = this.box, a = Math.floor((x - this.lo.x) / h), b = Math.floor((y - this.lo.y) / h), c = Math.floor((z - this.lo.z) / h); return a >= 0 && b >= 0 && c >= 0 && a < N && b < N && c < N && this.day[(c * N + b) * N + a] <= t; }
  /** the middle of what there is of it about a place, by a time: from the end of an arm that leads into its body */
  middle(at: THREE.Vector3, t: number, far: number): THREE.Vector3 {
    const H = this.hull; for (let k = 0; k < 4; k++) { let x = 0, y = 0, z = 0, n = 0; for (let o = 0; o < H.length; o += 5) { if (H[o + 4] > t) continue; const a = H[o] - at.x, b = H[o + 1] - at.y, c = H[o + 2] - at.z; if (a * a + b * b + c * c > far * far) continue; const w = H[o + 3] ** 2; x += a * w; y += b * w; z += c * w; n += w; } if (!n) break; at.set(at.x + x / n, at.y + y / n, at.z + z / n); }
    return at;
  }
  /** what there is of it at a time, laid out by `m`: x, y, z after one another; how many that are */
  lay(t: number, m: THREE.Matrix4, fine = false): [Float32Array, number] { const e = m.elements, to = fine ? this.from2 : this.from, H = this.hull; let n = 0; for (const [first, end] of fine ? this.fine : this.some) { if (H[first + 4] > t) continue; let o = first; while (o + 5 < end && H[o + 9] <= t) o += 5; const x = H[o], y = H[o + 1], z = H[o + 2]; to[n++] = e[0] * x + e[4] * y + e[8] * z + e[12]; to[n++] = e[1] * x + e[5] * y + e[9] * z + e[13]; to[n++] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return [to, n]; }
}

/** How far apart the pivots of two bodies are, the second standing from the first on the way `u`, when they just touch. `aIn` lays the second out from its pivot at the first's, as that lies in itself (that is: both of them turned as they are, and in one place); `u` is given in the first's own terms too */
export function touching(a: Stands, ta: number, b: Stands, tb: number, bInA: THREE.Matrix4, u: THREE.Vector3, most: number): { at: number; where: THREE.Vector3 | null } {
  const [P, n] = b.lay(tb, bInA), step = 0.03;
  for (let s = most; s > 0; s -= step) for (let i = 0; i < n; i += 3) if (a.taken(P[i] + u.x * s, P[i + 1] + u.y * s, P[i + 2] + u.z * s, ta)) {
    // (and that a little more closely)
    let lo = s, hi = s + step, w = i; for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; let hit = false; for (let j = 0; j < n; j += 3) if (a.taken(P[j] + u.x * m, P[j + 1] + u.y * m, P[j + 2] + u.z * m, ta)) { hit = true; w = j; break; } if (hit) lo = m; else hi = m; }
    return { at: hi, where: new THREE.Vector3(P[w] + u.x * hi, P[w + 1] + u.y * hi, P[w + 2] + u.z * hi) };
  }
  return { at: 0, where: null };
}
