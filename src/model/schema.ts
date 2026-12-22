// The shape of a specimen, as it is written in its file and as the dashboard sends one to be kept.
// One account of it, so a body the Creator saves is checked by the same rule its file will be read by.

import { z } from 'astro/zod';

export const form = z.object({
  stretch: z.tuple([z.number(), z.number(), z.number()]),
  lobes: z.number(), fold: z.number(), bump: z.number(),
  taper: z.number(), twist: z.number(), bend: z.number(), open: z.number(),
  // (other kinds of body from the same ball: see `Form` in shell.ts)
  base: z.number().optional(), spiral: z.number().optional(), waist: z.number().optional(), waistAt: z.number().optional(),
  beads: z.number().optional(), bead: z.number().optional(), dimple: z.number().optional(),
  arms: z.number().optional(), armReach: z.number().optional(), armSharp: z.number().optional(), sway: z.number().optional(),
  lop: z.number().optional(), coil: z.number().optional(), coilGrow: z.number().optional(), coilRise: z.number().optional(),
  drum: z.number().optional(), sole: z.number().optional(),
  tube: z.number().optional(), wring: z.number().optional(), swirl: z.number().optional(), even: z.boolean().optional(),
  // (how nearly its two sides are images of one another)
  mirror: z.number().optional(),
});

export const recipe = z.object({
  seed: z.number(), cells: z.number(), grade: z.number(),
  rib: z.number(), flat: z.number(), web: z.number(),
  inner: z.number(), ports: z.number(), spikes: z.number(), reach: z.number(), crown: z.number().optional(),
  order: z.number().optional(), mixed: z.number().optional(),
  plan: z.enum(['cells', 'hoops', 'slats', 'plates', 'scales', 'bands', 'blades', 'pleats']).optional(), rows: z.number().optional(), rails: z.number().optional(), needles: z.number().optional(),
  // (walls that are not a net of cells: see `Recipe` in shell.ts)
  gap: z.number().optional(), cover: z.number().optional(), helix: z.number().optional(), solid: z.number().optional(),
  valves: z.number().optional(), petals: z.number().optional(), septa: z.number().optional(), wings: z.number().optional(), span: z.number().optional(), veins: z.number().optional(),
  furl: z.number().optional(), steady: z.boolean().optional(),
  thorns: z.number().optional(), thorn: z.number().optional(), stout: z.number().optional(), hook: z.number().optional(),
  // (what a net may be made of, and what may stand on it: trunks, veils, pearls, crests, threads and horns)
  veined: z.number().optional(), veil: z.number().optional(), pore: z.number().optional(), sag: z.number().optional(),
  pearls: z.number().optional(), pearl: z.number().optional(),
  crests: z.number().optional(), crest: z.number().optional(), fingers: z.number().optional(), sheet: z.number().optional(), mesh: z.number().optional(),
  curl: z.number().optional(), uneven: z.number().optional(), ruffle: z.number().optional(),
  strings: z.number().optional(), horns: z.number().optional(), horn: z.number().optional(),
  res: z.number(), form,
});

/** a part of how a body's sheets move, by hand: less or more of it, and the reading it moves by (see `Move` in membranes.ts) */
const move = z.object({ much: z.number().min(-1).max(1).optional(), by: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow', 'always']).optional() });
const moves = z.object({ pace: move.optional(), sway: move.optional(), ripple: move.optional() });

/** One of the smaller things that live on a body. */
export const element = z.object({
  kind: z.enum(['nuclei', 'cilia', 'fungus', 'vines', 'drape', 'mist', 'suckers', 'arms', 'membranes']),
  on: z.enum(['creases', 'crowns', 'nodes', 'core', 'edge', 'sheet', 'shell', 'wall', 'air']),
  colour: z.string(),
  /** a second colour, for the tips of hairs and vines */
  tip: z.string().optional(),
  count: z.number(),
  /** a nucleus's or cap's width, a hair's length, or a vine's thickness, as a part of the body's size */
  size: z.number(),
  thick: z.number().optional(),
  /** on membranes: the rest length of a sheet's free edge over the span it crosses, how open its film is, and how many rows of beads follow its free edge */
  slack: z.number().min(1).max(2).optional(),
  pores: z.number().min(0).max(1).optional(),
  rows: z.number().int().min(0).max(14).optional(),
  /** and by hand: how many times as many ribs a sheet has, and how its movement is changed */
  rays: z.number().min(0.2).max(4).optional(),
  moves: moves.optional(),
  /** on arms: which kind they are; and how far out a thing is at the least, however its reading stands */
  arm: z.enum(['tendril', 'tentacle', 'club']).optional(),
  /** on arms rooted in a core: they leave by the skeleton's open cells, and their length is counted from the first bone they pass */
  past: z.boolean().optional(),
  least: z.number().min(0).max(1).optional(),
  /** and how far out it is at the most, where a maker keeps it short */
  most: z.number().min(0).max(1).optional(),
  /** on a fungus: the kind of fruiting body */
  form: z.enum(['cap', 'parasol', 'bell', 'funnel', 'shelf', 'coral']).optional(),
  /** on a hair: a band of this colour below its tip, a bead at its tip, rings along it */
  band: z.string().optional(),
  bead: z.boolean().optional(),
  ringed: z.boolean().optional(),
  /** the reading it grows by */
  by: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow']).optional(),
});
export const stuff = z.enum(['water', 'food', 'charge', 'spores']);

const around0 = () => z.number().min(-1).max(1).default(0);
export const bone = z.enum(['raw', 'porcelain', 'coiled', 'pearl', 'chitin', 'glazed', 'gilled', 'reef', 'dotted', 'glass', 'lace', 'web', 'blown', 'foam', 'slime', 'opal', 'gristle', 'roe', 'ink', 'milk']);

/** The colours of the inner body, and the smaller things that live on it. */
export const look = z.object({
  tints: z.array(z.string()).optional(),
  core: z.string().optional(),
  gel: z.string().optional(),
  seam: z.tuple([z.number(), z.number(), z.number()]).optional(),
  /** what its skeleton is made of (see FINISHES in src/body/bone.ts), and the colour that takes */
  // the colour of the soft skin it grows inside: where it is from, or what it holds
  blob: z.string().optional(),
  bone: bone.optional(),
  boneTint: z.string().optional(),
  /** its finish moved by hand or by a reading: each from -1 to 1 about what the finish is (see `finished` in src/body/bone.ts) */
  surface: z.object({ polish: around0(), clear: around0(), glass: around0(), slime: around0(), wet: around0(), colour: around0() }).optional(),
  /** what its tissue is made of (see SKINS in src/body/skin.ts), and the colour of what is marked on it */
  skin: z.enum(['plain', 'cells', 'muscle', 'veined', 'jelly', 'network', 'spotted', 'banded']).optional(),
  marks: z.string().optional(),
  /** its colours are soft ones: its creases and its thin places are found from its own colours, and not the red of meat (see growTissue) */
  soft: z.boolean().optional(),
  elements: z.array(element).default([]),
}).default({ elements: [] });

export const inner = z.enum(['chambers', 'strands', 'mantle', 'core', 'ferro', 'none']);
export const reading = z.enum(['rain', 'tide', 'moon', 'humidity', 'quake', 'rainWeek', 'sun', 'soil', 'cloud', 'wind', 'gust', 'temperature', 'daylight', 'level']);
export const reaches = z.enum(['strand', 'vines', 'drop', 'swarm']);

// --- what the Creator dashboard adds: how a body was asked for, and the body as a maker keeps it ---

const unit = z.number().min(0).max(1), around = z.number().min(-1).max(1);
/** one kind of thing that grows on a body, by hand (see `Growth` in design.ts) */
const growth = z.object({ off: z.boolean().optional(), many: around.optional(), long: around.optional(), by: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow', 'always']).optional() });
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/);
/** a measure at a place: what something on the body answers to as it is shown */
export const bind = z.object({ place: id, measure: z.string().regex(/^[a-zA-Z]{1,24}$/) });

/** How a body was asked for (see design.ts). Kept in its file, so it can be opened again and changed. */
export const design = z.object({
  place: id,
  turn: z.number().int().min(0).max(1e9),
  // (a body kept before a push was offered has none of it)
  push: z.object({ spiky: unit, lacy: unit, shell: unit, armour: unit, finned: unit, flat: unit, long: unit, twist: unit.default(0), bulbs: unit.default(0), limbs: unit.default(0), thorny: unit.default(0), veined: unit.default(0), veiled: unit.default(0), pearled: unit.default(0), fanned: unit.default(0), horned: unit.default(0), sheeted: unit.default(0) }),
  nudge: z.object({ size: around, folds: around, open: around, thick: around, length: around.optional(), twist: around.optional(), height: around.optional(), width: around.optional(), spines: around.optional(), lean: around.optional(), depth: around.optional() }),
  // readings given to its attributes, the surface of its skeleton, and what grows on it (see layers.ts): a body kept before these has none
  ties: z.array(z.object({ attr: z.enum(['height', 'width', 'thickness', 'spines', 'lean', 'polish', 'clear', 'glass', 'slime', 'wet', 'colour', 'size', 'hue', 'depth']), from: z.string().regex(/^[a-zA-Z]{0,24}$/), much: around })).max(14).default([]),
  // (a body kept before its transparency could be moved has none of that moved)
  surface: z.object({ polish: around, clear: around, glass: around.default(0), slime: around, wet: around, colour: around }).default({ polish: 0, clear: 0, glass: 0, slime: 0, wet: 0, colour: 0 }),
  boneHue: z.number().min(0).max(360).nullable().optional(),
  growths: z.object({ hairs: growth.optional(), polyps: growth.optional(), vines: growth.optional(), threads: growth.optional(), fungi: growth.optional(), cups: growth.optional(), ice: growth.optional(), stores: growth.optional() }).default({}),
  grow: z.object({ hairs: around, vines: around, threads: around, arms: around, armLong: around.default(0), armThick: around.default(0) }).default({ hairs: 0, vines: 0, threads: 0, arms: 0, armLong: 0, armThick: 0 }),
  /** its wings, by hand (see `Wings` in design.ts): a body kept before these has them as they were */
  wings: z.object({ long: around.optional(), rays: around.optional(), moves: moves.optional() }).default({}),
  /** which kind its arms are; null or left out, the kind its life grows */
  arm: z.enum(['tendril', 'tentacle', 'club']).nullable().optional(),
  pick: z.object({ shape: z.string().regex(/^[a-z]{1,16}$/).optional(), wall: z.string().regex(/^[a-z]{1,16}$/).optional() }).optional(),
  inner: inner.nullable(),
  bone: bone.nullable(),
  hue: z.number().min(0).max(360).nullable(),
  /** which colours its soft parts wear, where its maker chose: null or left out, what its number gives */
  palette: z.enum(['soft', 'deep', 'first', 'earth', 'cold', 'reef', 'pastel', 'mineral']).nullable().optional(),
  temper: z.object({ bold: around, hardy: around }),
  mass: bind.nullable(),
  reach: bind.nullable(),
  /** its skeleton was made before there was a dashboard, or by another road: it is kept as it is, and not grown again from the above */
  frozen: z.boolean().optional(),
  /** the weather it was made from, and when that was read: with its place, its turn and the above, the same body can be made again */
  weather: z.record(z.string(), z.number().nullable()).nullable().optional(),
  read: z.string().max(40).optional(),
});

const line = (most: number) => z.string().trim().max(most);
/** A body as the dashboard keeps it while it is worked on: everything its file will need, and how it was asked for. */
export const animal = z.object({
  name: z.string().trim().min(1).max(40),
  design,
  /** the body whole, as it stood when it was saved: this is what is shown and published, whatever the weather does after */
  body: z.object({ recipe, inner, look, scale: z.number().min(0.2).max(2), build: z.string().max(24).regex(/^[a-z]*$/), cross: z.tuple([line(24), line(24)]).optional() }),
  /** how it meets another */
  life: z.object({ carries: stuff, needs: z.array(stuff).max(4), harmed: z.array(stuff).max(4), reaches, hunts: z.boolean(), gives: element.optional() }),
  words: z.object({ signal: line(60), action: line(400), innerName: line(60), exoskeleton: line(1200), innerBody: line(1200), response: line(1200), encounter: line(1200) }),
  /** which of the readings the Exhibition already knows stands for it there */
  reading,
  view: z.tuple([z.number(), z.number(), z.number()]).optional(),
});
