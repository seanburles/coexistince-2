// A skeleton looked at from near.
//
// All of it is rounded once, which is enough from where it is seen first. From nearer the rim of a pore would turn out to be
// made of straight pieces. So whatever is in the picture and is bent by more than a straight piece can hide there is rounded
// again, and again, and the rest is left as it is. Where the two meet nothing is moved: so no gap can open between them.

/** four-sided faces, and what stands at their corners. `round` says how many faces there are round each corner, or 0 for one that is not to be moved */
export interface Faces { pos: Float32Array; nor: Float32Array; kind: Float32Array; quads: Int32Array; round: Uint8Array }
/** Where it is looked at from: the eye, and the ways to the right, up and back out of the picture; how many pixels a thing is wide that is as wide as it is far away; how far the picture reaches to the side and up, by the same measure; and where the lens is sharp, and how far it is open */
export interface View { eye: number[]; right: number[]; up: number[]; back: number[]; scale: number; wide: number; high: number; focus: number; open: number }
/** a part of a surface, finer, and by which index the rest of it is drawn: so much of that counts */
export interface Closer { part: { pos: Float32Array; nor: Float32Array; kind: Float32Array; index: Uint32Array }; rest: Uint32Array; many: number }

/** how many faces there are round each corner of a closed surface */
export function roundOf(quads: Int32Array, corners: number): Uint8Array { const n = new Uint8Array(corners); for (let i = 0; i < quads.length; i++) n[quads[i]]++; return n; }

/** by how many pixels a face may lie beside the surface it stands for */
const OUT = 0.35;

/** the faces in the picture that are bent by more than that, and no more than so many of them: the worst, if there are more */
function bent({ pos, nor, quads }: Faces, v: View, most: number): Int32Array {
  const n = quads.length / 4, found = new Int32Array(n), worse = new Float32Array(n), [ex, ey, ez] = v.eye, [rx, ry, rz] = v.right, [ux, uy, uz] = v.up, [bx, by, bz] = v.back; let many = 0;
  for (let f = 0; f < n; f++) {
    const a = quads[f * 4] * 3, c = quads[f * 4 + 2] * 3, x = (pos[a] + pos[c]) / 2 - ex, y = (pos[a + 1] + pos[c + 1]) / 2 - ey, z = (pos[a + 2] + pos[c + 2]) / 2 - ez, far = -(x * bx + y * by + z * bz); if (far < 0.02) continue;
    const size = (Math.abs(pos[a] - pos[c]) + Math.abs(pos[a + 1] - pos[c + 1]) + Math.abs(pos[a + 2] - pos[c + 2])) / far; if (Math.abs(x * rx + y * ry + z * rz) / far > v.wide * 1.03 + size || Math.abs(x * ux + y * uy + z * uz) / far > v.high * 1.03 + size) continue;
    // (between two corners a surface rises over the straight line by an eighth of how long that is, times how far it turns there. And what is out of focus may be plainer)
    let worst = 0; for (let k = 0; k < 4; k++) { const p = quads[f * 4 + k] * 3, q = quads[f * 4 + ((k + 1) & 3)] * 3, l = (pos[p] - pos[q]) ** 2 + (pos[p + 1] - pos[q + 1]) ** 2 + (pos[p + 2] - pos[q + 2]) ** 2, t = (nor[p] - nor[q]) ** 2 + (nor[p + 1] - nor[q + 1]) ** 2 + (nor[p + 2] - nor[q + 2]) ** 2; worst = Math.max(worst, l * t); }
    const blur = v.open * Math.abs(far - v.focus) / v.focus, by1 = Math.sqrt(worst) / 8 * v.scale / far / (1 + 0.5 * blur * v.scale / far); if (by1 > OUT) { found[many] = f; worse[many++] = by1; }
  }
  if (many <= most) return found.slice(0, many);
  const line = worse.slice(0, many).sort()[many - most]; let k = 0; for (let i = 0; i < many && k < most; i++) if (worse[i] >= line) found[k++] = found[i]; return found.slice(0, k);
}

/** those faces divided in four, and drawn toward one another (Catmull and Clark's way). What lies on the rim of them all stays where it was */
function divided(m: Faces, list: Int32Array): Faces {
  const nf = list.length, half = nf * 4, to = new Int32Array(m.round.length).fill(-1), own = new Int32Array(half), q = new Int32Array(half); let nv = 0;
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const c = m.quads[list[f] * 4 + k]; if (to[c] < 0) { to[c] = nv; own[nv++] = c; } q[f * 4 + k] = to[c]; }
  const got = roundOf(q, nv), edge = new Int32Array(half), far = new Int32Array(half), more = new Int32Array(half), first = new Int32Array(nv).fill(-1), ends = new Int32Array(half * 2), two = new Uint8Array(half); let ne = 0;
  for (let i = 0; i < half; i++) { const a = q[i], b = q[(i & 3) === 3 ? i - 3 : i + 1]; let e = -1; for (let j = first[b]; j >= 0; j = more[j]) if (far[j] === a) { e = edge[j]; two[e] = 1; break; } if (e < 0) { e = ne++; ends[e * 2] = a; ends[e * 2 + 1] = b; } edge[i] = e; far[i] = b; more[i] = first[a]; first[a] = i; }
  const n = nv + ne + nf, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), kind = new Float32Array(n * 4), quads = new Int32Array(half * 4), round = new Uint8Array(n).fill(4), e0 = nv * 3, f0 = (nv + ne) * 3, stays = new Uint8Array(nv), P = m.pos, N = m.nor, K = m.kind;
  for (let v = 0; v < nv; v++) { stays[v] = m.round[own[v]] === got[v] ? 0 : 1; round[v] = stays[v] ? 0 : got[v]; for (let c = 0; c < 4; c++) kind[v * 4 + c] = K[own[v] * 4 + c]; }
  for (let f = 0; f < nf; f++) {
    const o = f0 + f * 3, k = (nv + ne + f) * 4, i = f * 4; for (let s = 0; s < 4; s++) { const c = own[q[i + s]]; for (let d = 0; d < 3; d++) pos[o + d] += P[c * 3 + d] / 4; for (let d = 0; d < 4; d++) kind[k + d] += K[c * 4 + d] / 4; }
    for (let s = 0; s < 4; s++) { const v = q[i + s], e = nv + edge[i + s], b = nv + edge[s ? i + s - 1 : i + 3], w = (i + s) * 4; for (let d = 0; d < 3; d++) { pos[v * 3 + d] += pos[o + d]; pos[e * 3 + d] += pos[o + d]; } quads[w] = v; quads[w + 1] = e; quads[w + 2] = nv + ne + f; quads[w + 3] = b; }
  }
  for (let e = 0; e < ne; e++) { const a = ends[e * 2], b = ends[e * 2 + 1], A = own[a] * 3, B = own[b] * 3, o = e0 + e * 3; for (let d = 0; d < 3; d++) { const s = P[A + d] + P[B + d]; pos[o + d] = two[e] ? (pos[o + d] + s) / 4 : s / 2; pos[a * 3 + d] += s; pos[b * 3 + d] += s; } for (let d = 0; d < 4; d++) kind[(nv + e) * 4 + d] = (K[A / 3 * 4 + d] + K[B / 3 * 4 + d]) / 2; if (!two[e]) round[nv + e] = 0; }
  for (let v = 0; v < nv; v++) { const k = got[v], o = v * 3, w = own[v] * 3; for (let d = 0; d < 3; d++) pos[o + d] = stays[v] ? P[w + d] : (pos[o + d] / k + (k - 3) * P[w + d]) / k; }
  // which way it faces there, and on the rim as it did before
  for (let i = 0; i < quads.length; i += 4) { const a = quads[i] * 3, b = quads[i + 1] * 3, c = quads[i + 2] * 3, d = quads[i + 3] * 3, ux = pos[c] - pos[a], uy = pos[c + 1] - pos[a + 1], uz = pos[c + 2] - pos[a + 2], vx = pos[d] - pos[b], vy = pos[d + 1] - pos[b + 1], vz = pos[d + 2] - pos[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c, d]) { nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; } }
  for (let v = 0; v < nv; v++) if (stays[v]) for (let d = 0; d < 3; d++) nor[v * 3 + d] = N[own[v] * 3 + d]; for (let e = 0; e < ne; e++) if (!two[e]) for (let d = 0; d < 3; d++) nor[e0 + e * 3 + d] = N[own[ends[e * 2]] * 3 + d] + N[own[ends[e * 2 + 1]] * 3 + d];
  for (let i = 0; i < nor.length; i += 3) { const l = Math.sqrt(nor[i] * nor[i] + nor[i + 1] * nor[i + 1] + nor[i + 2] * nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  return { pos, nor, kind, quads, round };
}

const six = (quads: Int32Array, f: number, to: Uint32Array, at: number, by = 0) => { const a = quads[f * 4] + by, b = quads[f * 4 + 1] + by, c = quads[f * 4 + 2] + by, d = quads[f * 4 + 3] + by; to[at] = a; to[at + 1] = b; to[at + 2] = c; to[at + 3] = a; to[at + 4] = c; to[at + 5] = d; };

/** The part of a surface that has to be finer to be looked at from there, and the rest of it. Nothing, if it is good as it is. `most` is how many of its faces may be divided at the most, all in all */
export function closer(whole: Faces, view: View, most = 150000): Closer | null {
  let list = bent(whole, view, most); if (!list.length) return null;
  const n = whole.quads.length / 4, gone = new Uint8Array(n), rest = new Uint32Array(n * 6); let many = 0; for (const f of list) gone[f] = 1; for (let f = 0; f < n; f++) if (!gone[f]) { six(whole.quads, f, rest, many); many += 6; }
  const parts: Faces[] = [], left: Int32Array[] = []; let from = whole;
  for (let turn = 0; list.length; turn++) { const p = divided(from, list); most -= list.length; list = turn < 3 && most > 0 ? bent(p, view, most) : new Int32Array(0); const off = new Uint8Array(p.quads.length / 4); for (const f of list) off[f] = 1; const stay = new Int32Array(off.length - list.length); let k = 0; off.forEach((v, f) => { if (!v) stay[k++] = f; }); parts.push(p); left.push(stay); from = p; }
  const sum = (f: (p: Faces, i: number) => number) => parts.reduce((s, p, i) => s + f(p, i), 0), corners = sum((p) => p.round.length), part = { pos: new Float32Array(corners * 3), nor: new Float32Array(corners * 3), kind: new Float32Array(corners * 4), index: new Uint32Array(sum((_, i) => left[i].length) * 6) }; let at = 0, k = 0;
  parts.forEach((p, i) => { part.pos.set(p.pos, at * 3); part.nor.set(p.nor, at * 3); part.kind.set(p.kind, at * 4); for (const f of left[i]) { six(p.quads, f, part.index, k, at); k += 6; } at += p.round.length; });
  return { part, rest, many };
}
