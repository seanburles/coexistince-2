// The specimens are files in this repository: one to an organism, its recipe and its words together.
// Nothing about a specimen lives anywhere else.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const form = z.object({
  stretch: z.tuple([z.number(), z.number(), z.number()]),
  lobes: z.number(), fold: z.number(), bump: z.number(),
  taper: z.number(), twist: z.number(), bend: z.number(), open: z.number(),
  // (other kinds of body from the same ball: see `Form` in shell.ts)
  base: z.number().optional(), spiral: z.number().optional(), waist: z.number().optional(), waistAt: z.number().optional(),
  beads: z.number().optional(), bead: z.number().optional(), dimple: z.number().optional(),
  arms: z.number().optional(), armReach: z.number().optional(), armSharp: z.number().optional(), sway: z.number().optional(),
  lop: z.number().optional(), coil: z.number().optional(), coilGrow: z.number().optional(), coilRise: z.number().optional(),
  drum: z.number().optional(), sole: z.number().optional(),
});

const recipe = z.object({
  seed: z.number(), cells: z.number(), grade: z.number(),
  rib: z.number(), flat: z.number(), web: z.number(),
  inner: z.number(), ports: z.number(), spikes: z.number(), reach: z.number(), crown: z.number().optional(),
  order: z.number().optional(), mixed: z.number().optional(),
  plan: z.enum(['cells', 'hoops', 'slats', 'plates', 'scales', 'bands', 'blades', 'pleats']).optional(), rows: z.number().optional(), rails: z.number().optional(), needles: z.number().optional(),
  // (walls that are not a net of cells: see `Recipe` in shell.ts)
  gap: z.number().optional(), cover: z.number().optional(), helix: z.number().optional(), solid: z.number().optional(),
  valves: z.number().optional(), petals: z.number().optional(), septa: z.number().optional(), wings: z.number().optional(), span: z.number().optional(),
  res: z.number(), form,
});

/** One of the smaller things that live on a body. */
const element = z.object({
  kind: z.enum(['nuclei', 'cilia', 'fungus', 'vines', 'drape', 'mist', 'suckers']),
  on: z.enum(['creases', 'crowns', 'nodes', 'core', 'edge', 'sheet', 'shell', 'wall', 'air']),
  colour: z.string(),
  /** a second colour, for the tips of hairs and vines */
  tip: z.string().optional(),
  count: z.number(),
  /** a nucleus's or cap's width, a hair's length, or a vine's thickness, as a part of the body's size */
  size: z.number(),
  thick: z.number().optional(),
  /** on a fungus: the kind of fruiting body */
  form: z.enum(['cap', 'parasol', 'bell', 'funnel', 'shelf', 'coral']).optional(),
  /** on a hair: a band of this colour below its tip, a bead at its tip, rings along it */
  band: z.string().optional(),
  bead: z.boolean().optional(),
  ringed: z.boolean().optional(),
  /** the reading it grows by */
  by: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow']).optional(),
});
const stuff = z.enum(['water', 'food', 'charge', 'spores']);

const specimens = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/specimens' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    /** what in the world it answers to, in a word or two, and which reading that is */
    signal: z.string(),
    reading: z.enum(['rain', 'tide', 'moon', 'humidity', 'quake', 'rainWeek', 'sun', 'soil', 'cloud', 'wind', 'gust', 'temperature', 'daylight', 'level']),
    /** the kind of skeleton it has, where that is one of the Creator's named builds (see `builds` in model/creature.ts), and a place that makes such a one */
    kind: z.string().optional(),
    from: z.string().optional(),
    place: z.string(),
    /** the one thing it does that no other does */
    action: z.string(),
    /** the kind of inner body it has; 'none' while that kind is still to be built */
    inner: z.enum(['chambers', 'strands', 'mantle', 'core', 'ferro', 'none']),
    /** the side it is best first seen from: the way from its middle to the viewer */
    view: z.tuple([z.number(), z.number(), z.number()]).optional(),
    innerName: z.string(),
    exoskeleton: z.string(),
    innerBody: z.string(),
    response: z.string(),
    encounter: z.string(),
    /** what it carries, and what it is short of: of moisture, nutrients, charge and spores. Two bodies fit when one needs what the other carries */
    carries: stuff,
    needs: z.array(stuff),
    /** what harms it: taken in, it poisons it for a while */
    harmed: z.array(stuff).default([]),
    /** what it reaches another body with: one strand, filaments that curl round ribs, a drop that closes over part of the other, or a cloud of swimmers */
    reaches: z.enum(['strand', 'vines', 'drop', 'swarm']).default('strand'),
    /** it hunts: it paces about the other and takes what that carries without being offered it, from whoever has no use for what it carries itself */
    hunts: z.boolean().default(false),
    /** the part of itself it leaves on a body it has given to: it takes root on that body's bone */
    gives: element.optional(),
    recipe,
    /** the colours of the inner body, and the smaller things that live on it */
    look: z.object({
      tints: z.array(z.string()).optional(),
      core: z.string().optional(),
      gel: z.string().optional(),
      seam: z.tuple([z.number(), z.number(), z.number()]).optional(),
      /** what its skeleton is made of (see FINISHES in src/body/bone.ts), and the colour that takes */
      // the colour of the soft skin it grows inside: where it is from, or what it holds
      blob: z.string().optional(),
      bone: z.enum(['raw', 'porcelain', 'coiled', 'pearl', 'chitin', 'glazed', 'gilled', 'reef', 'dotted', 'glass', 'lace', 'web', 'blown', 'foam', 'slime', 'opal', 'gristle', 'roe']).optional(),
      boneTint: z.string().optional(),
      /** what its tissue is made of (see SKINS in src/body/skin.ts), and the colour of what is marked on it */
      skin: z.enum(['plain', 'cells', 'muscle', 'veined', 'jelly', 'network', 'spotted', 'banded']).optional(),
      marks: z.string().optional(),
      elements: z.array(element).default([]),
    }).default({ elements: [] }),
  }),
});

/** The words of the pages that are mostly words, so they can be edited without touching a layout. */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string(), lede: z.string() }),
});

export const collections = { specimens, pages };
