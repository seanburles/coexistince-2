// What a maker can move by hand on a grown body.
//
// Its place and its days make it. Each of these goes from where they put it one way or the other, by degrees: nothing in the middle,
// less one at the one end and one at the other. It moves one part of how the body grows (sim.ts) and deals no new chances, so the
// body stays the one it was.

import { CALLED, sendsOf, type Sort } from './kinds.ts';
import type { Laid } from './laid.ts';
import type { Tint } from './palette.ts';
import { clamp, mix, type Habit } from './sim.ts';
import { hasSkin } from './skin.ts';

export type Hand = 'points' | 'long' | 'curl' | 'hang' | 'full' | 'tall' | 'pores' | 'bone' | 'life' | /** (only on one of the seven kinds: the others all lay as much on each of their days) */ 'fast';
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
/** the same on a body of one of the seven kinds. How it grows is the doing of its place's own reading, and nothing here moves that but in its measure */
const LAID_HANDS = (kind: Laid): typeof HANDS => [
  { key: 'points', name: `Its ${CALLED[kind].limb[0]}s`, less: 'Few', more: 'Many', by: CALLED[kind].limb[1] },
  { key: 'long', name: 'Their length', less: 'Short', more: 'Long', by: 'the warmth, and the rain' },
  { key: 'curl', name: 'Their curl', less: 'Straight', more: 'Curled', by: 'its kind, and the wind' },
  { key: 'hang', name: 'Where they point', less: 'Up', more: 'Down', by: 'its kind' },
  { key: 'full', name: 'Its breadth', less: 'Slim', more: 'Broad', by: 'its place’s own reading' },
  { key: 'tall', name: 'Its length', less: 'Short', more: 'Long', by: 'how much there was in all its days' },
  { key: 'pores', name: 'Its pores', less: 'Fine', more: 'Wide', by: 'the rain' },
  { key: 'bone', name: 'Its bone', less: 'Thin', more: 'Stout', by: 'the cold, and how sour its water is' },
  { key: 'life', name: 'The life inside', less: 'Little', more: 'Much', by: 'how damp the air was' },
  { key: 'fast', name: 'Its growth', less: 'Slow', more: 'Fast', by: 'the warmth, the damp, and its water' },
];
/** and what of it is another thing on those that are bars and sheets (raw.ts) */
const RAW_HANDS: Partial<Record<Laid, Partial<Record<Hand, Partial<(typeof HANDS)[0]>>>>> = {
  mantle: { points: { name: 'Its ribs', by: 'the folds of its sheets' }, long: { name: 'Its sheets', less: 'Narrow', more: 'Wide', by: 'the rain' }, curl: { name: 'Their folds', less: 'Few', more: 'Many', by: 'how much warmer than the air its water was' }, hang: { name: 'Where they turn', less: 'To its back', more: 'To its front', by: 'its kind, and the wind' } },
  waist: { points: { by: 'the rain, and how high the river stood' }, long: { name: 'Its streams', by: 'how high the river stood' }, curl: { name: 'Its twist', less: 'Straight', more: 'Wound', by: 'its kind' }, hang: { name: 'How it opens', less: 'Narrow', more: 'Wide', by: 'how high the river stood' }, full: { by: 'its kind' }, tall: { name: 'Its stem', by: 'its kind' }, pores: { name: 'Its islands', less: 'Few, and small', more: 'Many, and large' } },
  rooms: { long: { by: 'how high the water stood, and how hard it blew' }, curl: { name: 'Its spiral', less: 'Wound close', more: 'Wide open', by: 'how far the water moved' }, hang: { name: 'Its necks', less: 'Shallow', more: 'Deep', by: 'how far the water sank' }, full: { by: 'how high the water stood' } },
  basket: { long: { name: 'Their length', by: 'how hard it rained' }, curl: { name: 'Its mouth', less: 'Narrow', more: 'Wide', by: 'its kind' }, hang: { name: 'Its crests', less: 'Low', more: 'High', by: 'the rain of four days' }, full: { by: 'the rain of four days' }, pores: { name: 'Its meshes' } },
  shield: { long: { by: 'its pools, and how hard it blew' }, curl: { name: 'Its bubbles', less: 'Many, and small', more: 'Few, and large', by: 'how much ground its pools covered' }, hang: { name: 'Their borders', less: 'Low', more: 'High', by: 'how large they are' }, life: { by: 'its pools, and how damp the air was' } },
  slit: { long: { by: 'how far its cracks ran' }, curl: { name: 'Its cracks', less: 'Few', more: 'Many', by: 'how far the frost let go' }, hang: { name: 'Its dome', less: 'Flat', more: 'High', by: 'its kind' }, full: { name: 'Its furrows', less: 'Narrow', more: 'Wide', by: 'how far the frost let go' }, tall: { name: 'Its reach', less: 'Near', more: 'Far' } },
  ledges: { points: { name: 'Its salt', less: 'Little', more: 'Much', by: 'how often its shore moved' }, long: { name: 'Its flakes', less: 'Small', more: 'Large', by: 'how far its shore moved' }, curl: { name: 'Its twist', less: 'Straight', more: 'Wound', by: 'how far its shore moved' }, hang: { name: 'Its ridges', less: 'Low', more: 'High', by: 'how far its shore moved' } },
};
export const handsOf = (kind: Laid | undefined): typeof HANDS => (kind ? LAID_HANDS(kind).map((h) => ({ ...h, ...RAW_HANDS[kind]?.[h.key] })) : HANDS);
/** and all that any body has, for a page on which now one stands and now another: what one does not have is hidden there */
export const everyHand = (kind: Laid | undefined): typeof HANDS => (kind ? handsOf(kind) : [...HANDS, ...LAID_HANDS('mantle').filter((h) => !HANDS.some((o) => o.key === h.key))]);
/** those of them that have nothing to act on where nothing stands out of it. (Where one moves something else on this kind, and is called by that, it always has) */
export const NEEDY = (kind: Laid | undefined): Hand[] => (['long', 'curl', 'hang'] as Hand[]).filter((k) => !(kind && RAW_HANDS[kind]?.[k]?.name));
/** and of its colours, which are seen at once: nothing is grown anew for them */
export const TINTS: { key: keyof Tint; name: string; less: string; more: string; by: string }[] = [
  { key: 'hue', name: 'The colour inside', less: 'Toward rose', more: 'Toward gold', by: 'the water there, and its month' },
  { key: 'ivory', name: 'The colour of its bone', less: 'Blue as ice', more: 'Ivory', by: 'how warm and how dry it is there' },
];

/** And of what comes out of it: that is seen at once too. There is less of it, or more, one after another; and what there is stands out further */
export interface Outs { sacs?: number; threads?: number; /** and of what goes from it into the water, if it is one of that sort (drift.ts) */ sends?: number; /** how far its skin is stirred, if it is one that answers to a shock (skin.ts) */ skin?: number }
type Out = { key: 'sacs' | 'threads' | 'skin'; name: string; less: string; more: string; by: string };
const OUTS: Out[] = [
  { key: 'sacs', name: 'Its sacs', less: 'None', more: 'Many, and full', by: 'the rain and the warmth of its month' },
  { key: 'threads', name: 'Its tendrils', less: 'None', more: 'Many, and long', by: 'the water that ran by it' },
];

/** Which of the seven have openings that a sac can come out of: what lives in the others lies between bars, or under clear ice and salt */
const BLOWS: Laid[] = ['basket', 'shield'];
const SKIN: Out = { key: 'skin', name: 'Its skin', less: 'Calm', more: 'Stirred', by: 'the earthquakes there' };
/** One that shares something with the water has that where others have their tendrils */
const SENT: Record<Sort, string> = { brine: 'the iron in the water under its ice', cells: 'the water that carries life away', salt: 'the water that draws back and leaves it', gas: 'the pools that it dried from' };
export const outsFor = (kind?: Laid): Out[] => { const s = sendsOf(kind); return [...OUTS.filter((o) => o.key !== 'sacs' || !kind || BLOWS.includes(kind)).map((o) => (s && o.key === 'threads' ? { key: o.key, name: 'Its wisps', less: 'None', more: 'Many', by: SENT[s] } : o)), ...(hasSkin(kind) ? [SKIN] : [])]; };
/** and all that any of them has, for a page on which now one stands and now another: what a kind does not have is hidden there */
export const EVERY_OUT: Out[] = [...OUTS, SKIN];

const times = (v: number, h: number | undefined, much: number) => v * 2 ** ((h ?? 0) * much);
/** a habit as these hands have moved it */
export function moved(of: Habit, h: Hands): Habit {
  if (of.build) {
    const { points: arms, long, curl, hang, full, tall, life, fast } = h, had: Record<string, number | undefined> = { ...of.build.by }, by = Object.fromEntries(Object.entries({ arms, long, curl, hang, full, tall, life, fast }).map(([k, v]) => [k, clamp((had[k] ?? 0) + (v ?? 0), -1.4, 1.4)]).filter(([, v]) => v));
    return { ...of, ...(h.pores ? { pore: times(of.pore, h.pores, RAW_HANDS[of.build.kind] ? 0.75 : 0.42) } : {}), ...(h.bone ? { bone: 2 ** (1.1 * h.bone) } : {}), build: { ...of.build, ...(Object.keys(by).length ? { by } : {}) } };
  }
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
