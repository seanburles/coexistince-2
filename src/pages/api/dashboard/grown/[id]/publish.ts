// A kept grown body is published: it becomes a specimen of the site, as three files in the repository, and can be met in the Exhibition.

import { getCollection } from 'astro:content';
import { address, json } from '../../../../../server/answer';
import { Refused, SLUG, slugOf } from '../../../../../server/animals';
import { body, cards, mark, neighbour, read, specimenFile, still } from '../../../../../server/grown';
import { publishGrown } from '../../../../../server/publish';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const d = await read(store, c.params.id ?? ''); if (!d) throw new Refused('There is no such body.', 404);
  // its address is its name's, once and for good: one that is given another name keeps the address it had
  const slug = d.specimen ?? slugOf(d.name); if (!SLUG.test(slug)) throw new Refused('Its name cannot be made into an address. Give it a name with letters in it.');
  const all = await getCollection('grown'), older = await getCollection('specimens'), others = (await cards(store)).filter((o) => o.id !== d.id);
  if (!d.specimen && ([...all, ...older].some((e) => e.id === slug) || slug === 'visitor' || others.some((o) => o.specimen === slug))) throw new Refused(`There is already a specimen called ${d.name}. Give this one another name.`, 409);
  const [picture, itself] = await Promise.all([still(store, d.id), body(store, d.id)]); if (!picture || !itself) throw new Refused('It was not kept whole. Open it in the Creator and keep it again.');
  // (a new one stands after every other; one published before keeps its place)
  const order = d.order ?? Math.max(0, ...all.map((e) => e.data.order)) + 1 + others.filter((o) => o.specimen && !all.some((e) => e.id === o.specimen)).length, had = all.find((e) => e.id === slug)?.data;
  const same = had?.beside && had.place === d.place && had.other === d.other && had.days[0].date === d.days[0].date && had.days.length === d.days.length, beside = same ? had.beside : await neighbour(d), sent = await publishGrown(slug, specimenFile(d, order, beside), picture, itself, `Specimen: ${d.name}\n\nPublished from the Creator dashboard by ${maker}.`);
  return json({ grown: await mark(store, d, { specimen: slug, order }), slug, ...sent });
});
