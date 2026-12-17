// A saved body is published: it becomes a specimen of the site, as files in the repository.

import { getCollection } from 'astro:content';
import { address, json } from '../../../../../server/answer';
import { cards, mark, read, Refused, SLUG, slugOf, specimenFile, still } from '../../../../../server/animals';
import { publish } from '../../../../../server/publish';
import { spotOf } from '../../../../../signals/spots';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const a = await read(store, c.params.id ?? '');
  if (!a) throw new Refused('There is no such body.', 404);
  for (const k of ['signal', 'action', 'exoskeleton', 'innerBody', 'response', 'encounter'] as const) if (!a.words[k]) throw new Refused('It has not all its words yet. A specimen is shown with them: write them, save, and publish again.');

  // its address is its name's, once and for good: a specimen renamed keeps the address it was first given
  const slug = a.specimen ?? slugOf(a.name);
  if (!SLUG.test(slug)) throw new Refused('Its name cannot be made into an address. Give it a name with letters in it.');
  const all = await getCollection('specimens'), others = (await cards(store)).filter((o) => o.id !== a.id);
  if (!a.specimen && (all.some((e) => e.id === slug) || others.some((o) => o.specimen === slug))) throw new Refused(`There is already a specimen called ${a.name}. Give this one another name.`, 409);

  const picture = await still(store, a.id);
  if (!picture && !a.specimen) throw new Refused('It has no picture yet. Open it in the Creator and save it: its picture is taken then.');
  // (a new one stands after every other; one published before keeps its place)
  const order = a.order ?? all.find((e) => e.id === slug)?.data.order ?? Math.max(0, ...all.map((e) => e.data.order)) + 1 + others.filter((o) => o.specimen && !all.some((e) => e.id === o.specimen)).length;
  const at = spotOf(a.design.mass?.place ?? a.design.place);
  const file = specimenFile(a, order, at ? `${at.name}, ${at.region}` : a.design.place);
  const sent = await publish(slug, file, picture, `Specimen: ${a.name}\n\nPublished from the Creator dashboard by ${maker}.`);
  return json({ animal: await mark(store, a, slug, order), slug, ...sent });
});
