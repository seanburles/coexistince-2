// What of a skeleton is in the picture. Its faces come in runs of such as lie beside one another, and a run that is outside is left out whole.

/** where each run begins (and, last, where all of them end), one corner in the midst of it, and how far from there it reaches */
export interface Runs { from: Uint32Array; mid: Uint32Array; reach: Float32Array }

/** how many faces there are in a run at the most, and how far it may go */
const MANY = 128, WIDE = 0.05;

/** The runs of a surface that has been split (see `split`), as it stands at `pos` */
export function runsOf(quads: Int32Array | Uint32Array, pos: Float32Array): Runs {
  const n = quads.length / 4, from: number[] = [], mid: number[] = []; let k = 0;
  while (k < n) {
    const o = quads[k * 4] * 3, start = k; from.push(k); mid.push(o / 3);
    // (the corners of a face come one after another, and it is never parted)
    while (k < n) { let e = k, d = 0; const f = quads[k * 4 + 2]; while (e < n && quads[e * 4 + 2] === f) { const v = quads[e * 4] * 3; d = Math.max(d, Math.hypot(pos[v] - pos[o], pos[v + 1] - pos[o + 1], pos[v + 2] - pos[o + 2])); e++; } if (k > start && (e - start > MANY || d > WIDE)) break; k = e; }
  }
  from.push(n); const runs = { from: Uint32Array.from(from), mid: Uint32Array.from(mid), reach: new Float32Array(mid.length) }; widen(runs, quads, pos); return runs;
}
/** lets them reach as far as they do where it stands at `pos`, if that is further. The first `many` of its faces count */
export function widen({ from, mid, reach }: Runs, quads: Int32Array | Uint32Array, pos: Float32Array, many = quads.length / 4) {
  for (let i = 0; i < mid.length && from[i] < many; i++) { const o = mid[i] * 3; let far = 0; for (let k = from[i]; k < from[i + 1] && k < many; k++) { const v = quads[k * 4] * 3; far = Math.max(far, (pos[v] - pos[o]) ** 2 + (pos[v + 1] - pos[o + 1]) ** 2 + (pos[v + 2] - pos[o + 2]) ** 2); } reach[i] = Math.max(reach[i], Math.sqrt(far) * 1.05 + 0.004); }
}
