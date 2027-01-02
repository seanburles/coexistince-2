// The specimens are files in this repository: one to an organism, its recipe and its words together.
// Nothing about a specimen lives anywhere else.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { specimen as grownSpecimen } from './model/grown';
import { design, element, inner, look, reaches, reading, recipe, stuff } from './model/schema';

const specimens = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/specimens' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    /** kept, but left out of every list and of the Exhibition: its own page is still there (see src/model/listed.ts) */
    hidden: z.boolean().default(false),
    /** what in the world it answers to, in a word or two, and which reading that is */
    signal: z.string(),
    reading,
    /** the kind of skeleton it has, where that is one of the Creator's named builds (see `builds` in model/creature.ts), and a place that makes such a one */
    kind: z.string().optional(),
    from: z.string().optional(),
    place: z.string(),
    /** the one thing it does that no other does */
    action: z.string(),
    /** the kind of inner body it has; 'none' while that kind is still to be built */
    inner,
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
    reaches: reaches.default('strand'),
    /** it hunts: it paces about the other and takes what that carries without being offered it, from whoever has no use for what it carries itself */
    hunts: z.boolean().default(false),
    /** the part of itself it leaves on a body it has given to: it takes root on that body's bone */
    gives: element.optional(),
    recipe,
    look,
    /** how large it stands beside the others; left out, full size */
    scale: z.number().optional(),
    /**
     * A second form of its kind, which a few of the bodies grown for visitors have (see `Rare` in model/individual.ts):
     * `share` of them, and `more` of them while the level `when` stands at `over` or above. Its skeleton and its look
     * are its own, and so are the words for those; `says` tells a visitor which bodies are of this form, and why.
     */
    rare: z.object({
      share: z.number().min(0).max(1),
      when: z.enum(['wet', 'damp', 'moon', 'tide', 'warm', 'light', 'wind', 'mist', 'swell', 'haze', 'flow']).optional(),
      over: z.number().min(0).max(1).optional(),
      more: z.number().min(0).max(1).optional(),
      says: z.string(),
      exoskeleton: z.string(),
      innerBody: z.string(),
      view: z.tuple([z.number(), z.number(), z.number()]).optional(),
      recipe,
      look,
    }).optional(),
    /** for a body made in the Creator dashboard: how it was asked for, so it can be opened there again; who made it; and which of the dashboard's bodies it is */
    design: design.optional(),
    maker: z.string().optional(),
    draft: z.string().optional(),
  }),
});

/** The words of the pages that are mostly words, so they can be edited without touching a layout. */
const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string(), lede: z.string() }),
});

/** The grown bodies: each from the days of one real place (see src/grown/made.ts). Those of the six places are written by `npm run pairs`, the others by the Creator. The body itself lies in public/bodies, and its picture in public/stills/grown.
 * A server that is running looks at their shape (model/grown.ts) again only when this file changes, so a change there is noted here: `tide` and `took` came to their days on 29 December 2026, and `from` to `beside`, `skin` to `tint` and `humid` to its days on the 30th */
const grown = defineCollection({ loader: glob({ pattern: '*.json', base: './src/content/grown' }), schema: grownSpecimen });

export const collections = { specimens, pages, grown };
