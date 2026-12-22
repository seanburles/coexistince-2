// What a maker asks for in the Creator, beside what a place gives and what chance settles.
//
// A body is still made from a place: its weather and its ground decide what they always
// decided, and chance throws for its build. A design is laid over that. Its pushes are
// amounts: each adds more of one thing to the body that was thrown, by degrees, and none
// of them throws again. Its nudges move a figure the place gave, a little either way. And
// a few things may be set outright (its shape and its wall by name, the kind of inner
// body, what the bone is made of, its hue). Whatever the maker left alone is the place's
// and chance's, as it was. Every body says which was which.

import type { ArmKind } from '../body/arms';
import type { FinishName } from '../body/bone';
import type { MoveKey, Moves } from '../body/membranes';
import type { PaletteId } from '../body/colour';
import type { By, Inner } from '../stage/stage';
import type { AttrId, GrowthKey } from './layers';

/** How much of each character the skeleton is given, 0 to 1. At 0 it is as its place and chance made it; more is more of the one thing, by degrees. */
export interface Push {
  /** wound as a shell is: bent, then a horn, then a spire */
  shell: number;
  /** wrung about its length as it grew: wall, folds, beads, limbs and sails all turn */
  twist: number;
  /** drawn out */
  long: number;
  /** pressed flat */
  flat: number;
  /** drawn into beads along its length */
  bulbs: number;
  /** limbs standing out from it */
  limbs: number;
  /** spines drawn up from its net, and then needles: fine things */
  spiky: number;
  /** thorns: solid cones on a broad foot, few and short, then many, then long and leaning as horns do */
  thorny: number;
  /** open work: more and smaller cells on finer ribs */
  lacy: number;
  /** closed over: ribs broadened until the cells are pores; seams closed */
  armour: number;
  /** sails standing from it */
  finned: number;
  /** its net in two weights: heavy trunks between wide fields, fine ribs within them */
  veined: number;
  /** its cells closed with fine work, set back behind the ribs */
  veiled: number;
  /** balls standing on its bone: on its junctions, then in rows along its heavier ribs */
  pearled: number;
  /** fans of forking rays standing from it, with lace between the rays */
  fanned: number;
  /** long prongs from its two ends, bowed as the arms of a lyre are */
  horned: number;
  /** thin sheets of its own tissue, held out past its skeleton */
  sheeted: number;
}

/** Figures moved by hand, each from -1 to 1 about what the place gave. At 0 the figure is left where it was. */
export interface Nudge {
  size: number;
  folds: number;
  /** (from before these were pushes of their own: still read, no longer offered) */
  length?: number;
  twist?: number;
  /** how open it is: an open end, more ports */
  open: number;
  /** how heavy its ribs are */
  thick: number;
  /** how tall it stands against its width, and how broad against its height */
  height?: number;
  width?: number;
  /** fewer spines or more than its reading left it; straighter or more turned; its colours dustier or fuller */
  spines?: number;
  lean?: number;
  depth?: number;
}

/** The surface of its skeleton, by hand: each from -1 to 1 about what its finish is. At 0 the finish is left as it is (or where its reading puts it, if it was given one: see `movedTo` in layers.ts). */
export interface Surface {
  /** matte to polished, evenly all over */
  polish: number;
  /** solid to clear */
  clear: number;
  /** dense with pigment to clear as glass: how much pigment is in it */
  glass: number;
  /** clean to slimed: beads of slime standing on it */
  slime: number;
  /** dry to wet: wet in patches and at its edges */
  wet: number;
  /** ivory to coloured */
  colour: number;
}

/**
 * A reading given to one attribute of the body (see layers.ts): which reading, and its weight, -1 to 1. With a weight
 * of nothing, or `from` left empty, no reading moves the attribute at all. An attribute with no tie is moved by its
 * place's own rule.
 */
export interface Tie { attr: AttrId; from: string; much: number }

/**
 * One kind of thing that grows on it, by hand: taken away altogether; fewer or more of it and shorter or longer, each
 * from -1 to 1 and neither moving the other; and what it grows by while it is shown ('always': it is always full grown).
 * (How many hairs, vines and threads there are is `Grow.hairs`, `Grow.vines` and `Grow.threads`, from before this.)
 */
export interface Growth { off?: boolean; many?: number; long?: number; by?: By | 'always' }

/**
 * Its wings, by hand, where it has any: sheets of soft tissue, fans of bone, or sails of bone. Shorter or longer, and
 * fewer or more of the spikes each is drawn out to (on a sail, of the veins that run its length): each from -1 to 1,
 * and neither moves the other. And, of its sheets alone, how they move. Bone does not move.
 */
export interface Wings { long?: number; rays?: number; moves?: Moves<By> }

/** What reaches out from its soft body, by hand: each from -1 (none of what its place gave) through 0 (as given) to 1 (far more). Arms too, for a body whose place gave it some (a shore does); where it gave none, they are added from nothing, and less than nothing does nothing. */
export interface Grow {
  /** its fine hairs */
  hairs: number;
  /** vines that leave through its pores and weave over its ribs */
  vines: number;
  /** threads that hang from its ribs */
  threads: number;
  /** arms from its soft body, out through its skeleton: how many */
  arms: number;
  /** its arms: shorter or longer than their kind is, and finer or fatter. Each from -1 to 1, and neither moves the other */
  armLong: number;
  armThick: number;
}

/** How it carries itself among others, each from -1 to 1. */
export interface Temper {
  /** -1 shy: it keeps off and offers nothing unasked. 1 aggressive: it hunts, and takes */
  bold: number;
  /** -1 fragile: more things harm it. 1 robust: nothing does */
  hardy: number;
}

/** A reading something on the body answers to as it is shown: a measure, at a place. */
export interface Bind { place: string; measure: string }

/** What of a design goes into the making of the body itself. */
export interface Hand {
  push?: Partial<Push>;
  nudge?: Partial<Nudge>;
  /** left out or null: as its place gives */
  inner?: Inner | null;
  bone?: FinishName | null;
  /** degrees round the wheel; null, as the warmth of its month gives */
  hue?: number | null;
  /**
   * Which colours its soft parts wear. 'soft': light ones, as things that live in water have, found on the side of the
   * wheel the air of its place puts it (see creature.ts). 'deep': the saturated ones the first bodies had. Left out or
   * null: what its number gives, which is soft for a body made by the method and deep for one made before it. Its
   * skeleton is the same either way.
   */
  palette?: PaletteId | 'soft' | 'deep' | null;
  grow?: Partial<Grow>;
  /** which kind its arms are. Left out or null: the kind its life grows (see `ARM_OF`) */
  arm?: ArmKind | null;
  /** its shape and its wall, by name, with no throw for either. Left out: as its place threw */
  pick?: { shape?: string; wall?: string };
  /** readings given to its attributes by hand, in place of its place's own rules */
  ties?: Tie[];
  surface?: Partial<Surface>;
  /** the hue its bone takes, degrees round the wheel; null or left out, the colour its finish takes */
  boneHue?: number | null;
  growths?: Partial<Record<GrowthKey, Growth>>;
  wings?: Wings;
}

export interface Design extends Hand {
  /** the place whose weather and ground make it, and which of the bodies that place could make it is */
  place: string;
  turn: number;
  push: Push;
  nudge: Nudge;
  grow: Grow;
  inner: Inner | null;
  bone: FinishName | null;
  hue: number | null;
  temper: Temper;
  ties: Tie[];
  surface: Surface;
  growths: Partial<Record<GrowthKey, Growth>>;
  wings: Wings;
  /** what its body swells and shrinks by, and what its hairs, vines and threads reach out by. Null: nothing */
  mass: Bind | null;
  reach: Bind | null;
  /** its skeleton was made before there was a dashboard: it is kept as it is, and not grown again from the above */
  frozen?: boolean;
  /** the weather it was made from, and when that was read: with the rest, the same body can be made again */
  weather?: Record<string, number | null> | null;
  read?: string;
}

/** The pushes, in the order they are offered: those that move its shape, then those that move its wall. */
export const PUSHES: { key: keyof Push; name: string; of: 'shape' | 'wall'; says: string }[] = [
  { key: 'shell', name: 'Wound', of: 'shape', says: 'Bent, then a horn, then a spire wound round and round' },
  { key: 'twist', name: 'Twisted', of: 'shape', says: 'Wrung as it grew: wall, folds, beads, limbs and sails all turn' },
  { key: 'long', name: 'Long', of: 'shape', says: 'Drawn out along its length' },
  { key: 'flat', name: 'Flat', of: 'shape', says: 'Pressed down toward a disc' },
  { key: 'bulbs', name: 'Bulbed', of: 'shape', says: 'Drawn into beads, with necks between them' },
  { key: 'limbs', name: 'Limbed', of: 'shape', says: 'Limbs stand out from it every way' },
  { key: 'spiky', name: 'Spiky', of: 'wall', says: 'Fine spines drawn up from its net, more and longer; then needles' },
  { key: 'thorny', name: 'Thorny', of: 'wall', says: 'Solid cones on a broad foot: a few thorns, then many, then long leaning horns' },
  { key: 'lacy', name: 'Lacy', of: 'wall', says: 'More and smaller cells on finer ribs' },
  { key: 'armour', name: 'Armoured', of: 'wall', says: 'Closed over: ribs broaden until the cells are pores' },
  { key: 'finned', name: 'Finned', of: 'wall', says: 'Sails grow from it' },
  { key: 'veined', name: 'Veined', of: 'wall', says: 'Its net in two weights: heavy trunks between wide fields, fine ribs within them' },
  { key: 'veiled', name: 'Veiled', of: 'wall', says: 'Its cells close with fine work, set back behind the ribs: a few, then most' },
  { key: 'pearled', name: 'Pearled', of: 'wall', says: 'Pearls on its junctions; then rows of them along its heavier ribs' },
  { key: 'fanned', name: 'Fanned', of: 'wall', says: 'Fans of forking rays stand from it, with lace between the rays' },
  { key: 'horned', name: 'Horned', of: 'wall', says: 'Long prongs from its two ends, bowed out and back as a lyre\'s arms are' },
  { key: 'sheeted', name: 'Sheeted', of: 'wall', says: 'Thin sheets of its own tissue are held out past its skeleton: pleated, pierced and beaded' },
];

export const NUDGES: { key: keyof Nudge; name: string; less: string; more: string }[] = [
  { key: 'size', name: 'Size', less: 'Smaller', more: 'Larger' },
  { key: 'folds', name: 'Folds', less: 'Smooth', more: 'Folded' },
  { key: 'open', name: 'Openness', less: 'Closed', more: 'Open' },
  { key: 'thick', name: 'Thickness', less: 'Fine ribs', more: 'Heavy ribs' },
];

/** The shapes and walls that may be named, with a word for each. A kind of inner body has only some of them: see `Creature.shapes`. */
export const SHAPES: Record<string, string> = {
  plain: 'Plain', spindle: 'Spindle', star: 'Star', disc: 'Disc', cup: 'Cup', gourd: 'Gourd', beads: 'String of beads', crescent: 'Crescent', screw: 'Screw', lump: 'Lump', lopsided: 'Lopsided',
  horn: 'Horn', spire: 'Spire', coil: 'Chambered coil', pleated: 'Pleated fan', pillbox: 'Pillbox', dollar: 'Sand dollar',
  crested: 'Lace fans', sheeted: 'Hung with sheets',
  dome: 'Dome', clover: 'Clover', wheel: 'Wheel', boat: 'Boat', sleeve: 'Sleeve', sickle: 'Sickle', bulb: 'Bulb', wrung: 'Wrung',
};
export const WALLS: Record<string, string> = { net: 'Net', urchin: 'Needles', hooped: 'Hoops', slatted: 'Slats', plated: 'Plates', scaled: 'Scales', banded: 'Bands', winged: 'Sails', bladed: 'Blades', veined: 'Veins', beaded: 'Beads', veiled: 'Veils' };

const PUSH0: Push = { shell: 0, twist: 0, long: 0, flat: 0, bulbs: 0, limbs: 0, spiky: 0, thorny: 0, lacy: 0, armour: 0, finned: 0, veined: 0, veiled: 0, pearled: 0, fanned: 0, horned: 0, sheeted: 0 };
const NUDGE0: Nudge = { size: 0, folds: 0, open: 0, thick: 0, height: 0, width: 0, spines: 0, lean: 0, depth: 0 };
export const SURFACE0: Surface = { polish: 0, clear: 0, glass: 0, slime: 0, wet: 0, colour: 0 };
const GROW0: Grow = { hairs: 0, vines: 0, threads: 0, arms: 0, armLong: 0, armThick: 0 };
/** What its place may have given it, of which a maker asks for more or fewer. */
export const GROWS: { key: 'hairs' | 'vines' | 'threads'; name: string; less: string; more: string; one: string; many: string }[] = [
  { key: 'hairs', name: 'Hairs', less: 'None', more: 'Thick, long', one: 'hair', many: 'hairs' },
  { key: 'vines', name: 'Vines', less: 'None', more: 'Many, heavy', one: 'vine', many: 'vines' },
  { key: 'threads', name: 'Threads', less: 'None', more: 'A curtain', one: 'thread', many: 'threads' },
];
/** How its sheets' movement may be changed: each of these, and the reading it goes by. `own` is what it goes by where no reading is given it. */
export const MOVES: { key: MoveKey; name: string; less: string; more: string; says: string; own: string }[] = [
  { key: 'pace', name: 'Speed', less: 'Slow', more: 'Quick', says: 'How quickly the folds and the ripples go along them', own: 'its own heartbeat' },
  { key: 'sway', name: 'Size of movement', less: 'Still', more: 'Sweeping', says: 'How far they fold over at each beat', own: 'its own heartbeat' },
  { key: 'ripple', name: 'Ripples', less: 'None', more: 'Deep', says: 'Waves that run out from where they are held to their free edge', own: 'the wind' },
];

/** How its arms may be moved from what their kind is. */
export const ARM_WEIGHTS: { key: 'armLong' | 'armThick'; name: string; less: string; more: string }[] = [
  { key: 'armLong', name: 'Length', less: 'Short', more: 'Long' },
  { key: 'armThick', name: 'Thickness', less: 'Fine', more: 'Fat' },
];
/** The kinds of arm, with a word for each. */
export const ARMS: Record<ArmKind, { name: string; one: string; says: string }> = {
  tendril: { name: 'Tendrils', one: 'tendril', says: 'Long and fine, with lit knots along them. They give light of their own, in beats that travel from root to tip' },
  tentacle: { name: 'Tentacles', one: 'tentacle', says: 'Muscle: thick at the root, drawn to a point and curled at the end, with two rows of cups down the inside of the curl' },
  club: { name: 'Clubs', one: 'club', says: 'Fingers that keep their width and end in a knob' },
};
/** The kind of arm each life grows, where the maker has not said: muscle grows tentacles, jelly and a core grow tendrils, a mantle and a ferrofluid grow clubs. */
export const ARM_OF: Record<Inner, ArmKind> = { chambers: 'tentacle', strands: 'tendril', core: 'tendril', mantle: 'club', ferro: 'club', none: 'club' };
/** A design read from where it was kept, with whatever it was kept without (it may be older than a push) at nothing. */
export const whole = (d: Design): Design => ({
  ...d, push: { ...PUSH0, ...d.push }, nudge: { ...NUDGE0, ...d.nudge }, grow: { ...GROW0, ...d.grow },
  // (a body kept before readings could be given to its attributes has none given, no surface moved, and all that grew on it)
  ties: d.ties ?? [], surface: { ...SURFACE0, ...d.surface }, growths: d.growths ?? {}, wings: d.wings ?? {},
  // (a body kept before arms had kinds had clubs, whatever its life: it keeps them)
  arm: d.arm === undefined ? ((d.grow?.arms ?? 0) > 0 ? 'club' : null) : d.arm,
});

export const plain = (place: string, turn: number): Design => ({
  place, turn,
  push: { ...PUSH0 },
  nudge: { ...NUDGE0 },
  grow: { ...GROW0 },
  inner: null, bone: null, hue: null, arm: null,
  temper: { bold: 0, hardy: 0 },
  ties: [], surface: { ...SURFACE0 }, growths: {}, wings: {},
  mass: null, reach: null,
});

/** true where the maker has asked anything of its wings */
export const winged = (w: Wings | undefined): boolean => !!w && (Math.abs(w.long ?? 0) > 0.02 || Math.abs(w.rays ?? 0) > 0.02 || Object.values(w.moves ?? {}).some((m) => !!m && (Math.abs(m.much ?? 0) > 0.02 || !!m.by)));

/** true where the maker has asked anything of the body's making at all */
export const asked = (h: Hand | null | undefined): boolean =>
  !!h && (Object.values(h.push ?? {}).some((v) => (v ?? 0) > 0) || Object.values(h.nudge ?? {}).some((v) => Math.abs(v ?? 0) > 0.02) || !!h.inner || !!h.bone || typeof h.hue === 'number' || !!h.palette || Object.values(h.grow ?? {}).some((v) => Math.abs(v ?? 0) > 0.02) || !!h.pick?.shape || !!h.pick?.wall
    || (h.ties?.length ?? 0) > 0 || Object.values(h.surface ?? {}).some((v) => Math.abs(v ?? 0) > 0.02) || typeof h.boneHue === 'number'
    || Object.values(h.growths ?? {}).some((g) => !!g && (g.off || Math.abs(g.many ?? 0) > 0.02 || Math.abs(g.long ?? 0) > 0.02 || !!g.by))
    || winged(h.wings));
