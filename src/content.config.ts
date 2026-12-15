// The specimens are files in this repository: one to an organism, its recipe and its words together.
// Nothing about a specimen lives anywhere else.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const form = z.object({
  stretch: z.tuple([z.number(), z.number(), z.number()]),
  lobes: z.number(), fold: z.number(), bump: z.number(),
  taper: z.number(), twist: z.number(), bend: z.number(), open: z.number(),
});

const recipe = z.object({
  seed: z.number(), cells: z.number(), grade: z.number(),
  rib: z.number(), flat: z.number(), web: z.number(),
  inner: z.number(), ports: z.number(), spikes: z.number(), reach: z.number(), crown: z.number().optional(),
  res: z.number(), form,
});

const specimens = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/specimens' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    /** what in the world it answers to, in a word or two, and which reading that is */
    signal: z.string(),
    reading: z.enum(['rain', 'tide', 'moon', 'humidity', 'quake']),
    place: z.string(),
    /** the one thing it does that no other does */
    action: z.string(),
    /** the kind of inner body it has; 'none' while that kind is still to be built */
    inner: z.enum(['chambers', 'strands', 'mantle', 'core', 'none']),
    /** the side it is best first seen from: the way from its middle to the viewer */
    view: z.tuple([z.number(), z.number(), z.number()]).optional(),
    innerName: z.string(),
    exoskeleton: z.string(),
    innerBody: z.string(),
    response: z.string(),
    encounter: z.string(),
    recipe,
    /** the colours of the inner body, and the smaller things that live on it */
    look: z.object({
      tints: z.array(z.string()).optional(),
      core: z.string().optional(),
      gel: z.string().optional(),
      seam: z.tuple([z.number(), z.number(), z.number()]).optional(),
      elements: z.array(z.object({
        kind: z.enum(['nuclei', 'cilia', 'fungus', 'vines', 'drape', 'mist']),
        on: z.enum(['creases', 'crowns', 'nodes', 'core', 'edge', 'sheet', 'shell', 'wall', 'air']),
        colour: z.string(),
        /** a second colour, for the tips of hairs and vines */
        tip: z.string().optional(),
        count: z.number(),
        /** a nucleus's or cap's width, a hair's length, or a vine's thickness, as a part of the body's size */
        size: z.number(),
        thick: z.number().optional(),
        /** the reading it grows by */
        by: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow']).optional(),
      })).default([]),
    }).default({ elements: [] }),
  }),
});

/** The words of the pages that are mostly words, so they can be edited without touching a layout. */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string(), lede: z.string() }),
});

export const collections = { specimens, pages };
