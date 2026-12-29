// What a maker can move by hand on a grown body.
//
// Its place and its days make it. Each of these goes from where they put it one way or the other, by degrees: nothing in the middle,
// less one at the one end and one at the other. It moves one part of how the body grows (sim.ts) and deals no new chances, so the
// body stays the one it was. All of them were tried at both ends for each of Mot's five places: every body came out closed and in one piece.

import type { Tint } from './palette.ts';
import { mix, type Habit } from './sim.ts';

export type Hand = 'points' | 'long' | 'curl' | 'hang' | 'full' | 'tall' | 'pores' | 'bone' | 'life';
export type Hands = Partial<Record<Hand, number>>;
/** what each is called, what it has at its two ends, and what gives it where it is not moved */
export const HANDS: { key: Hand; name: string; less: string; more: string; by: string }[] = [
  { key: 'points', name: 'Points', less: 'Few', more: 'Many', by: 'how far the wind ran' },
  { key: 'long', name: 'Their length', less: 'Short', more: 'Long', by: 'how hard it blew' },
  { key: 'curl', name: 'Their curl', less: 'Straight', more: 'Curled', by: 'how damp its year is' },
  { key: 'hang', name: 'Where they point', less: 'Up', more: 'Down', by: 'how near the sea is' },
  { key: 'full', name: 'Its skin', less: 'Hung like a tent', more: 'Blown like a bubble', by: 'still and wet air' },
  { key: 'tall', name: 'Its height', less: 'Low', more: 'Tall', by: 'the trees about it' },
  { key: 'pores', name: 'Its pores', less: 'Fine', more: 'Wide', by: 'the rain of its year' },
  { key: 'bone', name: 'Its bone', less: 'Thin', more: 'Stout', by: 'its age, and the cold' },
  { key: 'life', name: 'The life inside', less: 'Little', more: 'Much', by: 'warmth and rain together' },
];
/** and of its colours, which are seen at once: nothing is grown anew for them */
export const TINTS: { key: keyof Tint; name: string; less: string; more: string; by: string }[] = [
  { key: 'hue', name: 'The colour inside', less: 'Toward rose', more: 'Toward gold', by: 'the warmth and the rain of its year' },
  { key: 'ivory', name: 'The colour of its bone', less: 'Blue as ice', more: 'Ivory', by: 'the warmth and the rain of its year' },
];

const times = (v: number, h: number | undefined, much: number) => v * 2 ** ((h ?? 0) * much);
/** a habit as these hands have moved it */
export function moved(of: Habit, h: Hands): Habit {
  const k = { ...of }, lean = of.lean ?? [112, 2.9], open = of.open ?? [14, 40], toward = (a: [number, number], up: [number, number], down: [number, number], v: number): [number, number] => [0, 1].map((i) => mix(a[i], (v < 0 ? up : down)[i], Math.abs(v))) as [number, number];
  if (h.points) { if (h.points < 0) k.fewer = -0.85 * h.points; else { k.crowd = (of.crowd ?? 0) + 2 * h.points; k.feeds = Math.round((of.feeds ?? 8) + 8 * h.points); } }
  if (h.long) { k.reach = times(of.reach, h.long, 0.75); k.tail = times(of.tail, h.long, 0.5); }
  if (h.curl) k.bend = h.curl < 0 ? of.bend * (1 + 0.9 * h.curl) : of.bend + 1.7 * h.curl;
  if (h.hang) { k.lean = toward(lean, [68, 2.2], [150, 0.4], h.hang); k.open = toward(open, [5, 10], [138, 6], h.hang); }
  if (h.full) { k.full = Math.max(0.02, of.full + (h.full < 0 ? of.full : 4.5) * h.full); k.flare = times(of.flare, -h.full, h.full < 0 ? 0.9 : 0.25); }
  if (h.tall) k.climb = times(of.climb, h.tall, 1.1);
  // (skin with wider pores than that would tear)
  if (h.pores) k.pore = Math.min(Math.max(of.pore, 0.118), times(of.pore, h.pores, 0.8));
  if (h.bone) k.bone = 2 ** (1.1 * h.bone);
  if (h.life) k.mass = times(of.mass, h.life, 0.85);
  return k;
}
