// The shape of a grown body, as it is written in its file and as the Creator sends one to be kept (see src/grown/made.ts).
// One account of it, so that a body is checked by the same rule its file will be read by.

import { z } from 'astro/zod';
import { LAID } from '../grown/laid.ts';

const reading = z.number().nullable().optional(), date = z.string().regex(/^\d{4}-\d\d-\d\d$/), place = z.string().regex(/^[a-z0-9-]{2,40}$/);
/** a day at a place, as it was read: see `Row` in src/grown/nature.ts */
const row = z.object({ date, air: z.number(), snow: z.number(), rain: z.number(), wet: z.number(), sun: z.number(), wind: z.number(), u: z.number(), v: z.number(), ground: reading, sea: reading, waves: reading, tide: reading, took: reading, humid: reading, river: reading, quakes: z.number(), magnitude: z.number(), off: z.number().optional(), own: reading });
const days = z.array(row).min(20).max(31), by = z.number().min(-1).max(1).optional(), steps = z.array(z.number()).length(11);
/** what makes it one of the seven kinds: see `Made` in src/grown/made.ts. A body from before that has none of it */
const lying = {
  kind: z.enum(LAID).optional(), usual: z.record(z.string().regex(/^\d\d$/), z.object({ wind: steps, air: steps, wet: steps })).optional(), ph: z.number().min(-2).max(14).optional(),
  marks: z.array(z.tuple([z.number().min(0).max(1), z.number().min(-1).max(1), z.number().min(0).max(1)])).max(60).optional(),
};

export const grown = z.object({
  name: z.string().trim().min(1).max(40),
  place,
  /** which of the bodies of its place and its days it is */
  other: z.number().int().min(0).max(9999),
  days, ...lying,
  /** what its maker has moved by hand, each from -1 to 1: see src/grown/hands.ts */
  hands: z.object({ points: by, long: by, curl: by, hang: by, full: by, tall: by, pores: by, bone: by, life: by, fast: by }).default({}),
  /** and what of that is seen at once, with nothing grown anew */
  tint: z.object({ hue: by, ivory: by, sacs: by, threads: by, skin: by }).default({}),
  /** the letters by which the body that is kept is known to be this one: see `stamp` in src/grown/keep.ts */
  from: z.string().regex(/^[0-9a-z]{1,8}$/),
  /** what it has on its last day, and how wide it is to its height in its picture; and where in that its first day lies and where its last, from the left edge to the right, if it lies on its side */
  points: z.number().int().min(0).max(200), pores: z.number().int().min(0).max(100000), wide: z.number().min(0.1).max(10), span: z.tuple([z.number(), z.number()]).optional(),
  /** what its maker says of it, if anything */
  line: z.string().trim().max(240).optional(),
  /** who it meets in the Exhibition: one of the six, with its own readings of the same days; and the letters by which that one's body is known, if it is kept too (public/bodies/….beside.body: it is grown beside this one while one looks on, if it is not) */
  beside: z.object({ place, days, ...lying, from: z.string().regex(/^[0-9a-z]{1,8}$/).optional() }).optional(),
});

/** a file of the site has these beside: where it stands among them, who made it, and which of the dashboard's bodies it is */
export const specimen = grown.extend({ order: z.number(), hidden: z.boolean().default(false), maker: z.string().optional(), draft: z.string().optional() });
