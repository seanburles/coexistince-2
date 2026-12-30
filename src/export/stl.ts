// A skeleton, as a file a printer can take: checked first, then written as binary STL in
// millimetres, Z up. STL carries the shape only: no colour, no finish. The bone is printed,
// and with it, where the maker wants them, its sheets, made solid and one piece with it
// (see ./sheets.ts). What lives inside it is soft, and is not part of the file.

import type * as THREE from 'three';

export interface Report {
  triangles: number;
  /** edges with a triangle on one side only: holes in the surface */
  open: number;
  /** edges where more than two triangles meet: surfaces touching along a seam */
  crowded: number;
  /** separate pieces: more than one means loose parts */
  pieces: number;
  /** closed all over, and in one piece: a printer's slicer will take it as a solid */
  sound: boolean;
  /** how large it stands, in millimetres: across, deep, tall */
  size: [number, number, number];
  /** how much material it is, cm³ */
  volume: number;
}

interface Welded { at: Float64Array; tris: Uint32Array; points: number }

/** The surface with every corner that stands in one place made one corner: a drawn mesh keeps them apart where its shading turns. */
function weld(g: THREE.BufferGeometry): Welded {
  const pos = g.getAttribute('position').array as ArrayLike<number>, index = g.getIndex()?.array as ArrayLike<number> | undefined;
  const n = pos.length / 3, to = new Uint32Array(n), seen = new Map<string, number>(), at: number[] = [];
  // (to a hundred-thousandth of the body's size: finer than anything it is made of)
  const key = (i: number) => `${Math.round(pos[i * 3] * 1e5)},${Math.round(pos[i * 3 + 1] * 1e5)},${Math.round(pos[i * 3 + 2] * 1e5)}`;
  for (let i = 0; i < n; i++) {
    const k = key(i);
    let j = seen.get(k);
    if (j === undefined) { j = at.length / 3; seen.set(k, j); at.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); }
    to[i] = j;
  }
  const count = index ? index.length : n, tris: number[] = [];
  for (let i = 0; i + 2 < count; i += 3) {
    const a = to[index ? index[i] : i], b = to[index ? index[i + 1] : i + 1], c = to[index ? index[i + 2] : i + 2];
    // (a triangle with two corners in one place has no area, and is no part of the surface)
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  }
  return { at: Float64Array.from(at), tris: Uint32Array.from(tris), points: at.length / 3 };
}

/** Look a skeleton over as a printer would. `mm` is how many millimetres its longest side is to be. */
export function inspect(g: THREE.BufferGeometry, mm: number): Report & { scale: number } {
  const w = weld(g), { at, tris, points } = w;
  const edges = new Map<number, number>(), parent = new Int32Array(points);
  for (let i = 0; i < points; i++) parent[i] = i;
  const find = (a: number) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let i = 0; i < tris.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = tris[i + e], b = tris[i + ((e + 1) % 3)], k = a < b ? a * points + b : b * points + a;
    edges.set(k, (edges.get(k) ?? 0) + 1);
    parent[find(a)] = find(b);
  }
  let open = 0, crowded = 0;
  for (const c of edges.values()) { if (c === 1) open++; else if (c > 2) crowded++; }
  const roots = new Set<number>();
  for (let i = 0; i < tris.length; i++) roots.add(find(tris[i]));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < at.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], at[i + k]); hi[k] = Math.max(hi[k], at[i + k]); }
  const longest = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, scale = mm / longest;
  let vol = 0;
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i] * 3, b = tris[i + 1] * 3, c = tris[i + 2] * 3;
    vol += (at[a] * (at[b + 1] * at[c + 2] - at[b + 2] * at[c + 1]) - at[a + 1] * (at[b] * at[c + 2] - at[b + 2] * at[c]) + at[a + 2] * (at[b] * at[c + 1] - at[b + 1] * at[c])) / 6;
  }
  return {
    triangles: tris.length / 3, open, crowded, pieces: roots.size, sound: open === 0 && roots.size === 1 && tris.length > 0,
    // (as it will lie on the printer: across, deep, and tall, which is the body's own height)
    size: [(hi[0] - lo[0]) * scale, (hi[2] - lo[2]) * scale, (hi[1] - lo[1]) * scale],
    volume: (Math.abs(vol) * scale ** 3) / 1000, scale,
  };
}

/** The skeleton as binary STL, its longest side `mm` millimetres, standing on Z. */
export function toSTL(g: THREE.BufferGeometry, mm: number, name = 'COEXISTENCE skeleton, units: mm'): ArrayBuffer {
  const { at, tris } = weld(g), { scale } = inspect(g, mm);
  const lo = [Infinity, Infinity, Infinity];
  let far = -Infinity;
  for (let i = 0; i < at.length; i += 3) { for (let k = 0; k < 3; k++) lo[k] = Math.min(lo[k], at[i + k]); far = Math.max(far, at[i + 2]); }
  const buf = new ArrayBuffer(84 + (tris.length / 3) * 50), dv = new DataView(buf);
  for (let i = 0; i < Math.min(79, name.length); i++) dv.setUint8(i, name.charCodeAt(i) & 0x7f);
  dv.setUint32(80, tris.length / 3, true);
  // the body's (x, y up, z) is the printer's (x, −z, z up): it stands as it stood, and keeps its handedness. Its lowest point is on the bed,
  // and it sits in the corner of the bed, so that no number in the file is below nought (some old readers want that)
  const X = (v: number) => (at[v * 3] - lo[0]) * scale, Y = (v: number) => (far - at[v * 3 + 2]) * scale, Z = (v: number) => (at[v * 3 + 1] - lo[1]) * scale;
  let o = 84;
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    const ux = X(b) - X(a), uy = Y(b) - Y(a), uz = Z(b) - Z(a), vx = X(c) - X(a), vy = Y(c) - Y(a), vz = Z(c) - Z(a);
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (const f of [nx, ny, nz, X(a), Y(a), Z(a), X(b), Y(b), Z(b), X(c), Y(c), Z(c)]) { dv.setFloat32(o, f, true); o += 4; }
    o += 2;
  }
  return buf;
}

/** What is said of a file whose surface touches itself somewhere: nothing, where it does not. */
export const seamsOf = ({ crowded: n }: Report): string => (n > 0 ? ` In ${n} place${n === 1 ? '' : 's'} two walls meet along an edge: slicers usually mend that.` : '');

export function download(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
