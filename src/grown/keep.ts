// A grown body, kept.
//
// To grow one takes a browser ten seconds, and nobody should have to wait for that. So it is grown once, by
// `npm run grow`, and what came of it is written down: how its skin stood twice a day, and the strands and the living
// mass inside it. Reading that back takes a moment. Nothing in it is a picture or a model. All that is seen is still made from it here.

import type { Day, Grown, Moment, Strand } from './sim.ts';
import { trunkOf } from './trunk.ts';

/** how finely a place is written down: fifty times finer than the finest thread is wide */
const FINE = 16384;
interface Head { count: number; kept: number[]; ends: Moment['ends'][]; strands: Strand[]; mass: Grown['mass']; days: Day[]; quakes: Grown['quakes']; /** which habit and which readings it was grown from */ from: string; bone?: number; build?: Grown['build']; mouths?: Grown['mouths']; trunk?: number[] }

/** one browser reckons the last figure of a number a little otherwise than another, and what is not there may be said or left out: that makes no difference here, nor in what order things are said */
const plain = (v: unknown): unknown => (typeof v === 'number' ? Number(v.toPrecision(10)) : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, plain(x)])) : v);
/** says which habit and which readings a body comes from, so that one that is out of date is never shown for another */
export const stamp = (all: unknown, habit: unknown): string => { let h = 2166136261; for (const c of JSON.stringify(plain([all, habit]))) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

/** by cell and moment: how far it has come since the moment before; and a cell that is new, how far it is from the one it was part of */
const before = (w: number, v: number, was: number, parent: Int32Array) => (w && v < was ? v : -2 - Math.max(-1, parent[v]));

export function keep(g: Grown, from: string): Uint8Array {
  const { skin: s, moments: M } = g, n = s.count, all = M.reduce((a, m) => a + m.count, 0), near = (v: number) => Math.round(v * 1e6) / 1e6;
  const places = new Int16Array(all * 3), sets = new Uint8Array(all), many = new Uint8Array(all + n), beside: number[] = []; let o = 0, last = new Int32Array(0), rings: number[][] = [], lastSet = new Uint8Array(0);
  for (const [w, m] of M.entries()) {
    const now = Int32Array.from(m.x, (v) => Math.round(v * FINE)), set = Uint8Array.from(m.set, (v) => Math.round(v * 255));
    for (let v = 0; v < m.count; v++, o++) {
      const b = before(w, v, rings.length, s.parent); for (let c = 0; c < 3; c++) places[o * 3 + c] = now[v * 3 + c] - (b >= 0 ? last[b * 3 + c] : b < -1 ? now[(-2 - b) * 3 + c] : 0);
      sets[o] = set[v] - (v < lastSet.length ? lastSet[v] : 0); const r = m.ring[v], q = rings[v]; if (q && q.length === r.length && r.every((e, k) => e === q[k])) many[o] = 255; else { many[o] = r.length; beside.push(...r); }
    }
    last = now; rings = m.ring; lastSet = set;
  }
  for (let v = 0; v < n; v++) { many[all + v] = s.ring[v].length; beside.push(...s.ring[v]); }
  const head: Head = { count: n, kept: M.flatMap((m) => [m.day, m.count]), ends: M.map((m) => m.ends), strands: g.strands, mass: g.mass, days: g.days, quakes: g.quakes, from, ...(g.bone ? { bone: g.bone } : {}), ...(g.build ? { build: g.build, mouths: g.mouths } : {}), ...(g.trunk ? { trunk: g.trunk } : {}) };
  const text = new TextEncoder().encode(JSON.stringify(head, (_, v) => (typeof v === 'number' ? near(v) : v)));
  // (numbers of two bytes are written as all their upper bytes and then all their lower ones: the upper ones are nearly all the same)
  const halves = (a: Int16Array | Uint16Array) => { const b = new Uint8Array(a.length * 2); a.forEach((v, i) => { b[i] = (v >> 8) & 255; b[a.length + i] = v & 255; }); return b; }, raw = (a: ArrayBufferView) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const parts = [text, halves(places), sets, many, halves(Uint16Array.from(beside)), raw(Float32Array.from(s.x.subarray(0, n * 3))), raw(s.born.slice(0, n)), raw(s.parent.slice(0, n)), raw(s.set.slice(0, n)), raw(s.tformed.slice(0, n)), raw(s.want.slice(0, n)), s.dead.slice(0, n)];
  const out = new Uint8Array(4 * (parts.length + 1) + parts.reduce((a, p) => a + p.length, 0)), view = new DataView(out.buffer); view.setUint32(0, parts.length, true); let at = 4 * (parts.length + 1); parts.forEach((p, i) => { view.setUint32(4 * (i + 1), p.length, true); out.set(p, at); at += p.length; });
  return out;
}

export function recall(b: Uint8Array): Grown & { from: string } {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength), k = view.getUint32(0, true), parts: Uint8Array[] = []; let at = 4 * (k + 1); for (let i = 0; i < k; i++) { const l = view.getUint32(4 * (i + 1), true); parts.push(b.subarray(at, at + l)); at += l; }
  const [text, p, sets, many, near] = parts, { count: n, kept, ends, strands, mass, days, quakes, from, bone, build, mouths, trunk } = JSON.parse(new TextDecoder().decode(text)) as Head, h = p.length / 2, q = near.length / 2, floats = (i: number) => new Float32Array(parts[i].slice().buffer), parent = new Int32Array(parts[7].slice().buffer);
  const moments: Moment[] = []; let o = 0, r = 0, last = new Int32Array(0), rings: number[][] = [], lastSet = new Uint8Array(0);
  const take = (l: number) => { const a = new Array<number>(l); for (let j = 0; j < l; j++, r++) a[j] = (near[r] << 8) | near[q + r]; return a; };
  for (let w = 0; w < kept.length / 2; w++) {
    const count = kept[w * 2 + 1], now = new Int32Array(count * 3), set = new Uint8Array(count), ring = new Array<number[]>(count), from = o;
    for (let v = 0; v < count; v++, o++) { set[v] = sets[o] + (v < lastSet.length ? lastSet[v] : 0); ring[v] = many[o] === 255 ? rings[v] : take(many[o]); }
    // (a new cell is told from the one it was part of, which always comes before it)
    for (let v = 0; v < count; v++) { const b = before(w, v, rings.length, parent), i = (from + v) * 3; for (let c = 0; c < 3; c++) now[v * 3 + c] = ((((p[i + c] << 8) | p[h + i + c]) << 16) >> 16) + (b >= 0 ? last[b * 3 + c] : b < -1 ? now[(-2 - b) * 3 + c] : 0); }
    moments.push({ day: kept[w * 2], count, x: Float32Array.from(now, (v) => v / FINE), set: Float32Array.from(set, (v) => v / 255), ring, ends: ends[w] }); last = now; rings = ring; lastSet = set;
  }
  const ring: number[][] = []; for (let v = 0; v < n; v++) ring.push(take(many[o + v]));
  return { skin: { x: Float64Array.from(floats(5)), born: floats(6), parent, set: floats(8), tformed: floats(9), want: floats(10), dead: parts[11].slice(), ring, count: n }, strands, mass, days, moments, quakes, from, ...(bone ? { bone } : {}), ...(build ? { build, mouths } : {}), ...(trunk ? { trunk: trunkOf(build!.kind, trunk) } : {}) };
}
/** the same out of its file, wherever that lies */
export const brought = async (address: string): Promise<ReturnType<typeof recall>> => { const r = await fetch(address); if (!r.ok || !r.body) throw new Error(`${r.status}`); return recall(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); };
