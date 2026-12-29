// What a specimen answers to, for the pages that show it.
//
// A body made in the dashboard lives by the weather of the place it was made from, and answers to what its maker bound
// it to there: its body to one reading, its tendrils to another (see stage/bound.ts). One from before the dashboard
// keeps the park's.

import type { CollectionEntry } from 'astro:content';
import { grown } from '../shown';
import { MEASURES } from '../signals/bind';
import { READS } from '../signals/drive';
import world from '../data/places.json';

type Entry = CollectionEntry<'specimens'>;

/** the kinds of thing a body reaches out with */
const REACHERS: readonly string[] = ['arms', 'membranes', 'cilia', 'vines', 'drape'];

/** the place whose weather it lives by, where it was made from one */
export const homeOf = (e: Entry) => { const d = e.data.design; return d && !d.frozen ? world.places.find((p) => p.id === d.place) ?? null : null; };

/** what its maker bound it to: its body, and its tendrils where it has some that are shown */
export const boundOf = (e: Entry) => {
  const reaches = (e.data.look.elements ?? []).some((x) => REACHERS.includes(x.kind) && grown(x));
  return (['mass', 'reach'] as const).flatMap((c) => {
    const b = e.data.design?.[c], m = b ? MEASURES.find((x) => x.id === b.measure) : null;
    return b && m && (c === 'mass' || reaches) ? [{ c, m }] : [];
  });
};

/** the readings to show beside it: which each is, and the mark a page fills it by where it is not the park's own (see `showSignals`) */
export const readingsOf = (e: Entry): { r: string; own?: string }[] => {
  const bound = boundOf(e);
  if (bound.length > 0) return bound.map(({ c, m }) => ({ r: m.id, own: `${e.id}:${c}` }));
  return READS[e.data.reading].map((r) => ({ r, own: homeOf(e) ? `${e.id}:home` : undefined }));
};
