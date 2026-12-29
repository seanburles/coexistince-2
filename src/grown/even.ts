// An order in which the points of a small square are taken so that, however many of them have been, they lie evenly
// scattered and in no lines: each next one goes where there is most room (Robert Ulichney's void and cluster). The square
// can be laid beside itself, over and over. Chance that is dealt by it leaves a grain too fine to be seen, and no pattern.

/** `size` must be a power of two. What comes back is a number from 0 to 1 for each point */
export function even(size = 64, reach = 1.9): Float32Array {
  const n = size * size, has = new Uint8Array(n), near = new Float32Array(n), R = Math.ceil(reach * 3.2), w = 2 * R + 1, soft = Float32Array.from({ length: w * w }, (_, i) => Math.exp(-((i % w - R) ** 2 + (Math.floor(i / w) - R) ** 2) / (2 * reach * reach))), order = new Float32Array(n);
  const put = (p: number, on: number) => { has[p] = on; const x = p % size, y = (p - x) / size, s = on ? 1 : -1; for (let j = 0; j < w; j++) { const row = ((y + j - R) & (size - 1)) * size; for (let i = 0; i < w; i++) near[row + ((x + i - R) & (size - 1))] += s * soft[j * w + i]; } };
  const most = (on: number) => { let best = -1, v = on ? -1 : 1e9; for (let p = 0; p < n; p++) if (has[p] === on && (on ? near[p] > v : near[p] < v)) { v = near[p]; best = p; } return best; };
  // (it begins with some points anywhere, and each that is crowded is moved to where there is room, until none is)
  const few = n >> 4; let seed = 7; for (let k = 0; k < few;) { seed = (seed * 16807) % 2147483647; const p = seed % n; if (!has[p]) { put(p, 1); k++; } } for (let k = 0; k < n; k++) { const p = most(1); put(p, 0); const q = most(0); put(q, 1); if (p === q) break; }
  const first = has.slice(); for (let k = few - 1; k >= 0; k--) { const p = most(1); put(p, 0); order[p] = (k + 0.5) / n; }
  for (let p = 0; p < n; p++) if (first[p]) put(p, 1); for (let k = few; k < n; k++) { const p = most(0); put(p, 1); order[p] = (k + 0.5) / n; }
  return order;
}
