// What the middle of a body of bars and sheets can be made as.
//
// It is one of two things: two bars that run side by side, with two more that wind round between them; or strands that weave a tube, as they part and
// run together again. Each place has one of its own. A body that two others have made grows as the one of them does, and has the middle of the other.

import type { Strands } from './bars.ts';
import type { V3 } from './sheets.ts';
import { fullBy } from './raw.ts';
import { clamp, mix, smooth } from './sim.ts';

/** a place along it: the day, how far along it is, half of how broad it is there, and toward which end it grew (1 or -1) */
export interface Spot { t: number; y: number; w: number; up: number }
/** Where a place on its wall is: by the angle from its right side round to its front, and by how far out that is (one is on the wall) */
export type At<P extends Spot> = (p: P, angle: number, out?: number) => V3;
export interface Said<P> { /** how far a place is from the end that grows, in days; and from where its own end came to a stop, if that was before */ ends(p: P): number; shuts?(p: P): number; /** and how far its bars may part there: nothing where it once came to a stop */ whole?(p: P): number; cold(p: P): number; wet(p: P): number; moist(p: P): number; phase: number[] }

/** how far round it each of the six strands of a tube is, at a place along it */
const MANY = 6, round = (i: number, y: number, o: { phase: number[] }, along: number, sways = 0.94) => 2 * Math.PI * i / MANY + (i % 2 ? -1 : 1) * sways * (Math.PI / MANY) * Math.sin(2 * Math.PI * y / along + o.phase[3]);
/** where the one of them is that runs along its right side (1) or its left one (-1): what sets out from there sets out from the strand itself */
export const strand = <P extends Spot>(p: P, s: number, at: At<P>, o: Said<P>, along: number, out = 1): V3 => at(p, round(s > 0 ? 0 : MANY / 2, p.y, o, along), out);
/** six strands round it, each of them in turn nearer to the one of its neighbours and to the other; `along` is after what length it is back at the same one. (Where sheets set out from its sides (`held`) one runs straight along each of these.) They all set out from a first ring round its middle: so none of them hangs in the water before it has come to its neighbour */
export function woven<P extends Spot>(places: P[], at: At<P>, o: Said<P>, along: number, held = false): Strands[] {
  const tip = (p: P) => mix(0.22, 1, smooth(-0.4, 5, o.ends(p)));
  return [{ at: Float32Array.from(Array.from({ length: 49 }, (_, k) => [...at(places[0], 2 * Math.PI * k / 48), 0.0118 * (0.84 + 0.42 * o.cold(places[0])), places[0].t]).flat()) }, ...Array.from({ length: MANY }, (_, i) => ({ at: Float32Array.from(places.flatMap((p) => { const a = round(i, p.y, o, along, held && i % 3 === 0 ? 0 : 0.94), r = 0.0158 * (0.84 + 0.42 * o.cold(p)) * (0.94 + 0.16 * Math.sin(7 * p.y + i * 2.1)); return [...at(p, a), r * tip(p), p.t]; })), axis: Float32Array.from(places.flatMap((p) => at(p, 2 * Math.PI * i / MANY, 0.55))) }))];
}
/** how broad a bar is at a place, out from its middle: the broader the more fell, never so broad that the two of them meet, and nothing where it once came to a stop; and where its middle strand runs between the two outer ones, now nearer to the one of them (-1) and now to the other (1) */
const broad = <P extends Spot>(p: P, o: Said<P>, wider: number) => { const b = (0.068 + 0.052 * o.wet(p)) * wider; return b / Math.cbrt(1 + (b / (0.80 * p.w)) ** 3) * smooth(0.5, 6, (o.shuts ?? o.ends)(p)) * (o.whole?.(p) ?? 1); };
const weaves = <P extends Spot>(p: P, s: number, o: Said<P>) => 0.97 * Math.sin(p.y * 24 + o.phase[1] + 1.9 * s + 1.3 * Math.sin(p.y * 5.3 + o.phase[2] + s));
/** a place on a bar, on the right side (1) or the left one (-1), so many times its breadth out from its middle: it lies a little further out than in, to leave room for what lives there */
const onBar = <P extends Spot>(p: P, s: number, at: At<P>, o: Said<P>, wider: number, out: number): V3 => { const [x, y, z] = at(p, s > 0 ? 0 : Math.PI), k = (0.35 + out) * broad(p, o, wider); return [x + s * k, y, z + 0.42 * k]; };
/** the outer strand of a bar: what is to be held by the bar sets out from there */
export const outer = <P extends Spot>(p: P, s: number, at: At<P>, o: Said<P>, wider: number): V3 => onBar(p, s, at, o, wider, 1);
/** two bars, one along each side; and each of them three strands, of which the middle one runs now along the one of the others and now along the other: so there is one long opening after another in it, on this side and on that, and all three are one where it came to a stop. And two more that wind round between the two bars, one of them always in front while the other is behind (`turn`: how far round they have come): so what lives there has bone on all four sides, and an end that grows is no pair of jaws */
export function paired<P extends Spot>(places: P[], at: At<P>, o: Said<P>, turn: (p: P) => number, wider: number, fine: { stout: number; ring: number }): Strands[] {
  const tip = (p: P) => smooth(-0.3, 3.2, (o.shuts ?? o.ends)(p)), stout = (p: P) => fine.stout * (0.86 + 0.42 * o.cold(p)), all: Strands[] = [];
  for (const s of [1, -1]) for (const q of [1, 0, -1]) all.push({ at: Float32Array.from(places.flatMap((p) => [...onBar(p, s, at, o, wider, q || weaves(p, s, o)), stout(p) * (0.92 + 0.16 * Math.sin(5.1 * p.y + o.phase[0] + 1.7 * q + s)) * mix(1, q ? 0.58 : 0.45, smooth(0.004, 0.045, broad(p, o, wider))) * mix(0.16, 1, tip(p)), p.t])), axis: Float32Array.from(places.flatMap((p) => at(p, s > 0 ? 0 : Math.PI))) });
  for (const other of [0, Math.PI]) all.push({ at: Float32Array.from(places.flatMap((p) => { const a = turn(p) + other, over = Math.sin(a), b = at(p, 0, p.up * over * 0.98), side = Math.cos(a) < 0 ? -1 : 1; return [b[0], b[1], b[2] + fine.ring * Math.cos(Math.asin(clamp(over, -1, 1))) * side, stout(p) * mix(0.52, 0.62, over * over) * mix(0.16, 1, tip(p)), p.t]; })) });
  return all;
}
/** what lives in a tube of strands: three more, that wind round one another and run together here and there, as the arms of a river do. And as those come to the sea they end one after another, each of them in a point of its own, on the last day and on any day before it: where all three ran together at an end they were a head there, with the last of their openings for an eye */
export function braided<P extends Spot>(places: P[], at: At<P>, o: Said<P>, much: number): Strands[] {
  return [0, 1, 2].map((j) => { const ends = 1.2 + 2.7 * j, some = places.filter((p, i) => i < 3 || o.ends(p) > ends - 0.2); return { at: Float32Array.from(some.flatMap((p) => { const a = 2.094 * j + 4.1 * p.y + 0.7 * Math.sin(5.3 * p.y + j), off = 0.64 * (0.74 + 0.26 * Math.sin(6.1 * p.y + 1.9 * j + o.phase[1])) * mix(0.45, 1, smooth(-0.4, 5, o.ends(p))), r = p.w * (0.100 + 0.064 * o.moist(p)) * (0.86 + 0.20 * Math.sin(p.y * 8.3 + o.phase[0] + 2.1 * j)); return [...at(p, a, off), clamp(r, 0.010, 0.034) * much * mix(0.08, 1, smooth(ends - 0.3, ends + 6.5, o.ends(p))), p.t + 0.3 + 1.1 * j * smooth(0, 2, p.t)]; })), axis: Float32Array.from(some.flatMap((p) => at(p, 0, 0))) }; });
}
/** and what lives between two bars: one, as broad as they leave it room, with those that wind round it before and behind. It follows a little after the bone, is a point where it grows, and has a waist wherever it once came to a stop */
export function threaded<P extends Spot>(places: P[], at: At<P>, o: Said<P>, much: number): Strands[] {
  return [{ at: Float32Array.from(places.filter((p, i) => i < 2 || o.ends(p) > 1.1).flatMap((p) => [...at(p, 0, 0.10 * Math.sin(p.y * 5.7 + o.phase[1])), clamp(0.275 * p.w * (0.80 + 0.26 * Math.sin(p.y * 11 + o.phase[2]) + 0.12 * Math.sin(p.y * 23 + o.phase[0])), 0.014, 0.062) * mix(0.42, 1, Math.sqrt(o.whole?.(p) ?? 1)) * much * fullBy(o.moist(p)) * mix(0.25, 1, smooth(-0.3, 4, o.ends(p))), p.t + 0.8])) }];
}
