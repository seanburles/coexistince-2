// A published specimen is brought into the dashboard: to be changed where it stands, or as a second body begun from it.

import { getCollection } from 'astro:content';
import { address, json, sent } from '../../../../server/answer';
import { keep, read, Refused, SLUG } from '../../../../server/animals';
import { bodyOf } from '../../../../server/adopt';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const slug = c.params.slug ?? '';
  const e = SLUG.test(slug) ? (await getCollection('specimens')).find((x) => x.id === slug) : null;
  if (!e) throw new Refused('There is no such specimen.', 404);
  const again = (await sent(c.request)).copy === true, d = e.data;
  // (one that is changed where it stands is one body in the dashboard, however often it is opened)
  const id = `s-${slug}`;
  if (!again) { const had = await read(store, id); if (had) return json({ animal: had }); }
  const animal = bodyOf(e, again ? `${d.name} II`.slice(0, 40) : d.name);
  const kept = await keep(store, maker, { animal }, null, again ? { from: slug } : { id, specimen: slug, order: d.order, by: d.maker ?? maker });
  return json({ animal: kept }, 201);
});
