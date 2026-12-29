// The specimens the public site shows, in their order.
//
// One with `hidden: true` in its file is left out of every list, of the home page and of the Exhibition. Its file, its
// still and its own page all stay, for whoever has the address, so taking that line out again brings it back.

import { getCollection, type CollectionEntry } from 'astro:content';

export const inOrder = (a: CollectionEntry<'specimens'>, b: CollectionEntry<'specimens'>) => a.data.order - b.data.order;

/** the grown bodies, which come first */
export const grownListed = async () => (await getCollection('grown')).filter((e) => !e.data.hidden).sort((a, b) => a.data.order - b.data.order);

export const listed = async () => (await getCollection('specimens')).filter((e) => !e.data.hidden).sort(inOrder);
